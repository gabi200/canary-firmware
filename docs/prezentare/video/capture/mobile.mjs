// Resident app (Flutter web build, driven with mobile_helpers.mjs) together with the console, for the video.
// Serve the app first:  python3 -m http.server 8090 --bind 127.0.0.1 --directory mobile_web
// Usage: node mobile.mjs <scene> ...   scenes: explore home alarm_hero quake ro restore
// Phone shots: ../project/public/captures/mobile (+ manifest.json); console shots: ../project/public/captures/web.
// Hub side effects: signing in PATCHes ana's language (en for the EN shots); `restore` puts back ANA_LANG.
import { execFileSync } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import { labels, openApp, signIn, tapByLabel } from "./mobile_helpers.mjs";
import {
  call, clip, goto, launch, newContext, openIncidents, readManifest, record, resetDemo, runScenario, settle, sleep,
  still, waitForIncident, HERE,
} from "./lib.mjs";

const MOBILE_OUT = path.resolve(HERE, "../project/public/captures/mobile");
const PHONE_VIEW = { width: 393, height: 852 };
const ANA_LANG = process.env.ANA_LANG ?? "ro"; // ana's hub language before these captures (GET /api/v1/me)
const SAFE = ["I'm out and safe", "Am ieșit, sunt în siguranță"];

// Regions per phone file, from the semantics labels: a RegExp takes the smallest matching node,
// an array takes the union of each one's smallest match. `node mobile.mjs reregion` re-applies them to the saved dumps.
const HEADER_EN = [/^Live$/, /^Minimize$/, /^EVACUATE NOW$/, /^You: /, /^Leave now by the stairs/];
const WANTED = {
  "mobile_home_en.png": {
    status_card: /^Live All is well/, emergency_profile: /^Emergency profile/,
    rooms_grid: /^Kitchen, All clear.*Show sensors.*Boiler room/, building_status: /^No active incidents$/, bottom_nav: /^Home$/,
  },
  "mobile_alarm_en_top.png": {
    alarm_header: HEADER_EN, evacuate_title: /^EVACUATE NOW$/, hazard_sign: /^Flammable material$/,
    hazard_location: /^In your home: /, safety_advice: [/^Do not use lift/, /^Leave now by the stairs/],
    where_are_you: [/^Your answer goes to the building manager/, /^Outside$/], danger_sketch_title: /^Where the danger is$/,
    checkin_bar: /^I'm out and safeI need help/, safe_button: /^I'm out and safe$/, need_help_button: /^I need help$/,
    call_112_button: /^Call 112$/, safe_inside_button: /^I'm safe but still inside$/, minimize: /^Minimize$/,
  },
  "mobile_alarm_en_steps.png": {
    affected_rooms: [/^Affected rooms$/, /^Boiler room$/], route: [/^Evacuation route$/, /: Assembly point/],
    steps: [/^Step 1 of/, /: Assembly point/], avoid_hazard_step: /^Avoid: /, checkin_bar: /^I'm out and safeI need help/,
    safe_button: /^I'm out and safe$/,
  },
  "mobile_after_safe_en.png": {
    alarm_header: HEADER_EN, you_are_outside: [/^You are: /, /^Stay outside and go to the assembly point/],
    checked_in_bar: /^Checked in: .*Change$/, checked_in: /^Checked in: /, danger_sketch_title: /^Where the danger is$/,
  },
  "mobile_quake_en.png": {
    alarm_header: [/^Live$/, /^Minimize$/, /^Earthquake$/, /^You: /, /^Don't use the lift, open flames or electrical switches/],
    hazard_title: /^Earthquake$/, hazard_sign: /^Warning$/, hazard_location: /^In your home: /,
    quake_advice: [/^Drop, cover and hold on/, /^Don't use the lift, open flames or electrical switches/],
    gas_closed_banner: /^Gas supply closed as a precaution$/, checkin_bar: /^I'm out and safeI need help/,
    safe_button: /^I'm out and safe$/,
  },
  "mobile_alarm_ro_top.png": {
    alarm_header: [/^Live$/, /^Minimizează$/, /^EVACUAȚI ACUM$/, /^Tu: /, /^Ieși acum pe scări/],
    evacuate_title: /^EVACUAȚI ACUM$/, hazard_sign: /^Atenție, materiale inflamabile$/, hazard_location: /^În locuința ta: /,
    safety_advice: [/^Nu folosiți liftul în caz de incendiu$/, /^Ieși acum pe scări/],
    where_are_you: [/^Răspunsul tău ajunge/, /^Afară$/], danger_sketch_title: /^Unde e pericolul$/,
    checkin_bar: /^Am ieșit, sunt în siguranțăAm nevoie/, safe_button: /^Am ieșit, sunt în siguranță$/,
    need_help_button: /^Am nevoie de ajutor$/, call_112_button: /^Sună la 112$/,
    safe_inside_button: /^Sunt bine, dar încă înăuntru$/, minimize: /^Minimizează$/,
  },
};

// ---------------------------------------------------------------- phone
async function openPhone(browser, lang = "en") {
  const { context, page } = await openApp(browser, {
    locale: lang === "ro" ? "ro-RO" : "en-US", colorScheme: "dark", timezoneId: "Europe/Bucharest",
  });
  await signIn(page, "ana");
  await page.waitForTimeout(3000); // first data after sign-in
  return { context, page };
}

/** Every semantics node on screen: { label, role, x, y, w, h } in CSS px (label = aria-label, else its text). */
const semantics = (page) => page.evaluate(() => [...document.querySelectorAll("flt-semantics, flt-semantics input")].flatMap((el) => {
  const b = el.getBoundingClientRect();
  const label = (el.getAttribute("aria-label") || el.textContent || "").replace(/\s+/g, " ").trim();
  if (!label || !b.width || !b.height || b.bottom <= 0 || b.top >= innerHeight) return [];
  return [{ label, role: el.getAttribute("role") || el.tagName.toLowerCase(), x: b.x, y: b.y, w: b.width, h: b.height }];
}));

/** Regions (see WANTED): smallest matching node, or the union of several; clipped to the viewport. */
function pick(nodes, wanted) {
  const out = {};
  const r1 = (v) => Math.round(v * 10) / 10;
  const smallest = (re) => nodes.filter((n) => re.test(n.label)).sort((a, b) => a.w * a.h - b.w * b.h)[0];
  for (const [name, spec] of Object.entries(wanted)) {
    const hits = [spec].flat().map(smallest);
    if (!hits.length || hits.some((h) => !h)) continue;
    const x0 = Math.min(...hits.map((h) => h.x)), x1 = Math.max(...hits.map((h) => h.x + h.w));
    const y0 = Math.max(0, Math.min(...hits.map((h) => h.y))), y1 = Math.min(PHONE_VIEW.height, Math.max(...hits.map((h) => h.y + h.h)));
    out[name] = { x: r1(x0), y: r1(y0), w: r1(x1 - x0), h: r1(y1 - y0) };
  }
  return out;
}

async function phoneStill(page, file, { description, lang = "en", wanted = WANTED[file] ?? {}, notes } = {}) {
  const nodes = await semantics(page);
  await fs.mkdir(path.join(HERE, "out", "sem"), { recursive: true });
  await fs.writeFile(path.join(HERE, "out", "sem", `${file}.json`), JSON.stringify(nodes, null, 1));
  const regions = pick(nodes, wanted);
  await page.screenshot({ path: path.join(MOBILE_OUT, file) });
  const entry = { file, kind: "still", description, viewport: PHONE_VIEW, dpr: 3, theme: "dark", lang, regions };
  if (notes) entry.notes = notes;
  await record(entry, MOBILE_OUT);
  const missing = Object.keys(wanted).filter((k) => !regions[k]);
  console.log(`phone ${file}: ${Object.keys(regions).length} regions${missing.length ? `, missing: ${missing.join(", ")}` : ""}`);
}

/** Scrolls the phone list until a node matching `re` sits near `top` (mouse wheel; Flutter ignores drags). */
async function scrollPhoneTo(page, re, top = 110) {
  await page.mouse.move(196, 560);
  for (let i = 0; i < 8; i++) {
    const all = await page.evaluate(() => [...document.querySelectorAll("flt-semantics")].map((el) => {
      const b = el.getBoundingClientRect();
      return { label: (el.getAttribute("aria-label") || el.textContent || "").replace(/\s+/g, " ").trim(), y: b.y, h: b.height };
    }));
    const hit = all.filter((n) => re.test(n.label)).sort((a, b) => a.h - b.h)[0];
    if (!hit) { await page.mouse.wheel(0, 400); await page.waitForTimeout(700); continue; }
    const dy = hit.y - top;
    if (Math.abs(dy) < 12) return;
    await page.mouse.wheel(0, dy);
    await page.waitForTimeout(700);
  }
}

async function scrollPhoneTop(page) {
  await page.mouse.move(196, 560);
  for (let i = 0; i < 4; i++) { await page.mouse.wheel(0, -3000); await page.waitForTimeout(400); }
  await page.waitForTimeout(600);
}

// ---------------------------------------------------------------- console
const tiles = (page) => ({
  occupants_tile: page.locator(".metric-row > .card").nth(0),
  accounted_tile: page.locator(".metric-row > .card").nth(1),
  unaccounted_tile: page.locator(".metric-row > .card").nth(2),
  evacuate_banner: page.locator(".sitrep"),
});
const rosterCard = (page) => page.locator(".card.dispatch-roster");
const anaRow = (page) => rosterCard(page).locator(".row", { hasText: "Ana Popescu" }).first();
async function scrollConsoleTo(page, loc, offset = 120) {
  await loc.first().evaluate((el, off) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - off), offset);
  await page.waitForTimeout(600);
}

async function startGas() {
  await resetDemo();
  await runScenario("gas_leak_corroborated", "dispecer");
  const inc = await waitForIncident((i) => i.hazard_type === "combustible_gas" && i.state === "evacuation", 30000);
  console.log("gas incident", inc.id, new Date().toTimeString().slice(0, 8));
  return inc;
}

// ---------------------------------------------------------------- scenes
const scenes = {
  /** Prints what the phone shows (tappables and every semantics label), for finding names. */
  async explore(browser) {
    const { context, page } = await openPhone(browser, "en");
    console.log(JSON.stringify(await labels(page)));
    console.log(JSON.stringify((await semantics(page)).map((n) => `${n.role}:${n.label.slice(0, 80)}@${Math.round(n.y)}`)));
    await page.screenshot({ path: path.join(HERE, "out", "explore_phone.png") });
    await context.close();
  },

  /** 1. Home tab, calm. */
  async home(browser) {
    if ((await openIncidents()).length) await resetDemo();
    const { context, page } = await openPhone(browser, "en");
    await phoneStill(page, "mobile_home_en.png", {
      description: "Resident app (ana, Ap. 12), Home tab, calm: 'All is well', her rooms with live state and temperature, building with no active incidents",
    });
    await context.close();
  },

  /** 2 + 3. Gas leak: phone alarm (top, steps), console before, the hero clip with a real phone tap, after shots. */
  async alarm_hero(browser) {
    const inc = await startGas();
    const { context: pctx, page: phone } = await openPhone(browser, "en");
    await phoneStill(phone, "mobile_alarm_en_top.png", {
      description: "Resident app during the corroborated gas leak (Demo Director, simulated): full-screen EVACUATE NOW alarm as it first appears; flammable-gas sign (ISO 7010 W021), 'In your home: Kitchen', ISO do/don't signs with advice, 'Where are you now?' (Home / Elsewhere / Outside), pinned check-in bar (I'm out and safe, I need help, Call 112, I'm safe but still inside)",
      notes: "No read-aloud control exists in this app build (no text-to-speech in RPISoftware/mobile/lib).",
    });
    await scrollPhoneTo(phone, /Evacuation route|Step 1 of|Use the nearest marked exit/);
    await phoneStill(phone, "mobile_alarm_en_steps.png", {
      description: "Resident alarm scrolled to 'Affected rooms' and the evacuation route: 5 steps from Ap. 12 via the stair hall and main staircase to the assembly point, with 'Avoid: Kitchen'; check-in bar pinned at the bottom",
      notes: "Step hints (Stair hall, Main staircase, Front exit) come from the hub's evacuation plan in Romanian, also in the English app. No read-aloud control exists in this app build.",
    });
    await scrollPhoneTop(phone);

    const c2 = await newContext(browser, { user: "dispecer" });
    const web = await c2.newPage();
    await goto(web, "/dispatch", 5000);
    await still(web, "web_hero_before_top.png", {
      description: "Hero, before: Dispatch during the gas leak with occupants / accounted / unaccounted tiles (Ana not yet checked in)",
      extra: tiles(web),
    });
    await scrollConsoleTo(web, rosterCard(web));
    await still(web, "web_hero_before_roster.png", {
      description: "Hero, before: resident accountability roster, Ana Popescu = Awaiting",
      extra: { roster: rosterCard(web), ana_row: anaRow(web) },
    });

    const c1 = await newContext(browser, { user: "dispecer", dpr: 1 });
    const rec = await c1.newPage();
    await goto(rec, "/dispatch", 5000);
    let tap = null, change = null;
    const before = await rec.locator(".metric-row > .card").nth(1).locator(".n").innerText();
    await clip(rec, "web_clip_hero_checkin_dark.mp4", async (p, t0) => {
      await p.waitForTimeout(1500);
      await tapByLabel(phone, SAFE);
      tap = Date.now() / 1000 - t0;
      for (let i = 0; i < 40 && change === null; i++) {
        if ((await p.locator(".metric-row > .card").nth(1).locator(".n").innerText()) !== before) change = Date.now() / 1000 - t0;
        else await p.waitForTimeout(100);
      }
      await p.waitForTimeout(Math.max(0, (tap + 3.2 - (Date.now() / 1000 - t0)) * 1000));
    }, {
      description: "Hero clip: Dispatch top while Ana taps 'I'm out and safe' on her phone (real tap in the resident app, not the API); Accounted for +1, Unaccounted -1",
      notes: () => `Phone tap at ${tap?.toFixed(2)} s; the console tiles change at ${change === null ? "n/a" : change.toFixed(2)} s (WebSocket check-in event). Accounted before: ${before}.`,
    });
    const entry = (await readManifest()).find((e) => e.file === "web_clip_hero_checkin_dark.mp4");
    entry.tap_s = Math.round(tap * 100) / 100;
    if (change !== null) entry.tiles_change_s = Math.round(change * 100) / 100;
    await record(entry);
    console.log(`hero clip: tap at ${tap?.toFixed(2)} s, tiles change at ${change?.toFixed(2)} s`);
    await c1.close();

    await phone.waitForTimeout(1500);
    await phoneStill(phone, "mobile_after_safe_en.png", {
      description: "Resident app right after tapping 'I'm out and safe': 'Checked in: I'm out and safe', location set to Outside with the assembly-point advice, floor sketch of where the danger is",
    });
    await goto(web, "/dispatch", 5000);
    await still(web, "web_hero_after_top.png", {
      description: "Hero, after: Dispatch tiles after Ana's phone check-in (Accounted for +1, Unaccounted -1)",
      extra: tiles(web),
    });
    await scrollConsoleTo(web, rosterCard(web));
    await still(web, "web_hero_after_roster.png", {
      description: "Hero, after: resident accountability roster, Ana Popescu = Safe (outside), with check-in time",
      extra: { roster: rosterCard(web), ana_row: anaRow(web) },
    });
    await c2.close();
    await pctx.close();
    console.log("accounting", JSON.stringify(await call("GET", `/api/v1/incidents/${inc.id}/accounting`, "dispecer")).slice(0, 160));
  },

  /** 4. Simulated earthquake: phone alarm, then the console earthquake stills (capture.mjs quake_stills), reset. */
  async quake(browser) {
    await resetDemo();
    const res = await runScenario("earthquake");
    console.log("earthquake mode:", res.mode);
    const inc = await waitForIncident((i) => i.hazard_type === "seismic", 30000);
    for (let i = 0; i < 40 && (await openIncidents()).find((x) => x.id === inc.id)?.state !== "escalation"; i++) await sleep(1000);
    await sleep(8000);
    const { context, page } = await openPhone(browser, "en");
    await phoneStill(page, "mobile_quake_en.png", {
      description: "Resident app during the SIMULATED earthquake (Demo Director): drop / cover / hold on advice and the 'Gas supply closed as a precaution' banner",
      notes: `SIMULATED earthquake: Demo Director scenario (mode '${res.mode}'); shaking readings and valve closures come from the demo simulator.`,
    });
    await context.close();
    execFileSync(process.execPath, ["capture.mjs", "quake_stills"], { cwd: HERE, stdio: "inherit" });
    await resetDemo();
  },

  /** 5. Romanian set: phone alarm and the console top, both in RO, on a fresh gas leak. */
  async ro(browser) {
    await startGas();
    const { context, page } = await openPhone(browser, "ro");
    await phoneStill(page, "mobile_alarm_ro_top.png", {
      description: "Resident app in Romanian during the corroborated gas leak (simulated): EVACUAȚI ACUM alarm with check-in buttons",
      lang: "ro",
    });
    await context.close();
    const c = await newContext(browser, { user: "dispecer", lang: "ro" });
    const web = await c.newPage();
    await goto(web, "/dispatch", 5000);
    await still(web, "web_dispatch_gas_top_ro_dark.png", {
      description: "Dispatch in Romanian during the gas leak: EVACUAȚI ACUM banner, occupants / confirmed / unconfirmed tiles, hazard map, rescue queue",
      lang: "ro", extra: tiles(web),
    });
    await c.close();
  },

  /** Re-applies WANTED to the saved semantics dumps (out/sem) and rewrites those regions in the phone manifest. */
  async reregion() {
    for (const entry of await readManifest(MOBILE_OUT)) {
      const dump = path.join(HERE, "out", "sem", `${entry.file}.json`);
      if (!WANTED[entry.file] || !(await fs.stat(dump).catch(() => null))) continue;
      entry.regions = pick(JSON.parse(await fs.readFile(dump, "utf8")), WANTED[entry.file]);
      await record(entry, MOBILE_OUT);
      const missing = Object.keys(WANTED[entry.file]).filter((k) => !entry.regions[k]);
      console.log(`${entry.file}: ${Object.keys(entry.regions).length} regions${missing.length ? `, missing: ${missing.join(", ")}` : ""}`);
    }
  },

  /** 6. Reset the demo and put ana's hub language back. */
  async restore() {
    await resetDemo();
    const me = await call("PATCH", "/api/v1/me", "ana", { language: ANA_LANG });
    console.log("ana language:", me.language, "| open incidents:", (await openIncidents()).length);
  },
};

const args = process.argv.slice(2);
const unknown = args.filter((s) => !scenes[s]);
if (!args.length || unknown.length) {
  console.error(`usage: node mobile.mjs <${Object.keys(scenes).join("|")}> ...`);
  process.exit(2);
}
const browser = await launch();
try {
  for (const s of args) {
    console.log(`== ${s}`);
    await scenes[s](browser);
  }
} finally {
  await browser.close();
}
