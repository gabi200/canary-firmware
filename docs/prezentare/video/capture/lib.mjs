// Shared helpers for the Canary web-console captures (Playwright + hub API).
// Hub: the RPISoftware docker compose stack, dashboard at CANARY_URL (default http://localhost:8088).
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

export const BASE = (process.env.CANARY_URL ?? "http://localhost:8088").replace(/\/+$/, "");
export const HERE = path.dirname(fileURLToPath(import.meta.url));
export const OUT = path.resolve(HERE, "../project/public/captures/web");
export const VIEWPORT = { width: 1920, height: 1080 };
export const DEMO = "bld_007";

// Stable, language-independent names for cards, keyed by their <h3> title (EN | RO).
const CARD_NAMES = [
  ["hazard_map_card", /^Hazard localization|^Localizarea pericolului/],
  ["floor_plan_card", /^Floor plan|^Plan etaj/],
  ["spread", /spread|propagare|Spread|Propagare/i],
  ["live_evacuation", /Live Evacuation|Rerutare evacuare/],
  ["rescue_priority", /Rescue Priority|prioritate salvare/],
  ["evacuation_progress", /^Evacuation progress|^Progresul evacuării/],
  ["incident_brief", /^Incident brief|^Rezumatul incidentului/],
  ["ask_hub", /^Ask the Hub|^Întreabă Hub-ul/],
  ["accountability", /^Resident accountability|^Situația locatarilor/],
  ["hazard_source", /^Hazard source|^Sursa pericolului/],
  ["fusion", /^Fusion explanation|^Explicația fuziunii/],
  ["timeline", /^Incident timeline|^Cronologia incidentului/],
  ["active_incidents", /^Active incidents|^Incidente active/],
  ["environment", /^Environment|^Mediu/],
  ["device_health", /^Device health|^Starea dispozitivelor/],
  ["motion", /^Motion|^Mișcare/],
  ["usual_for_room", /^Usual for this room|^Obișnuit pentru/],
  ["comfort", /omfort/],
  ["residents", /^Residents|^Locatari/],
  ["gas_trend", /^Combustible gas|^Gaz combustibil|^Gaz/],
  ["co_trend", /^Carbon monoxide|^Monoxid de carbon|^CO/],
  ["demo_card", /^Demo$/],
  ["earthquake", /^Earthquake|^Cutremur/],
  ["water_impact", /^Potentially affected units|^Apartamente posibil afectate/],
  ["what_if", /^Evacuation what-if|^Simulare de evacuare/],
  ["occupied_zones", /ccupied|ocupate|Ocupate/],
];

// Structural regions present on several pages.
const STRUCT = {
  rail: ".rail",
  topbar: ".topbar",
  mode_switch: ".topbar .mode-switch",
  demo_badge: ".topbar .mode-badge",
  incident_banner: ".sitrep",
  incident_banner_advice: ".sitrep .sitrep-advice",
  metrics_row: ".metric-row",
  hazard_map: ".hazard-map",
  replay: ".replay",
  observed_sequence: ".observed",
  scenario_banner: ".scenario-banner",
  director_popover: ".director-popover",
  report_modal: "[role=dialog].modal, .modal, .report-modal",
  login_card: ".login .card, .login form",
  classification_alerts: ".classification-alerts, .class-alerts",
};

const slug = (s) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 40);

// ---------------------------------------------------------------- hub API
const tokens = new Map();

export async function token(username) {
  if (tokens.has(username)) return tokens.get(username);
  const res = await fetch(`${BASE}/api/v1/auth/token`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ username }),
  });
  if (!res.ok) throw new Error(`token for ${username}: HTTP ${res.status}`);
  const tok = await res.json();
  const session = { token: tok.access_token, role: tok.role, userId: tok.user_id, username };
  tokens.set(username, session);
  return session;
}

export async function call(method, p, user, body) {
  const headers = { "content-type": "application/json" };
  if (user) headers.Authorization = `Bearer ${(await token(user)).token}`;
  const res = await fetch(`${BASE}${p}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await res.text();
  let data;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  if (!res.ok) throw new Error(`${method} ${p} as ${user}: HTTP ${res.status} ${text.slice(0, 200)}`);
  return data;
}

export const openIncidents = () => call("GET", `/api/v1/buildings/${DEMO}/incidents?active=true`, "mihai");

export async function ensureDemoMode() {
  const m = await call("GET", "/api/v1/mode", "mihai");
  if (m.mode !== "demo") await call("PUT", "/api/v1/mode", "mihai", { mode: "demo" });
}

/** Demo Director scenario (reset_demo, gas_leak_corroborated, earthquake, ...). */
export const runScenario = (id, user = "mihai") => call("POST", `/api/v1/demo/scenarios/${id}`, user);

/** Resolves every open demo incident and reopens the demo gas valves; waits until none is open. */
export async function resetDemo() {
  await ensureDemoMode();
  for (let i = 0; i < 20; i++) {
    await runScenario("reset_demo");
    await sleep(1500);
    if ((await openIncidents()).length === 0) return;
  }
  throw new Error("demo reset: incidents still open");
}

/** Resident check-in: safe_outside ("I'm safe"), needs_help, safe_inside. */
export const checkin = (user, incidentId, status) =>
  call("POST", `/api/v1/incidents/${incidentId}/checkin`, user, { status });

export async function waitForIncident(pred = () => true, timeoutMs = 20000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeoutMs) {
    const inc = (await openIncidents()).find(pred);
    if (inc) return inc;
    await sleep(500);
  }
  throw new Error("no matching incident opened");
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------------------------------------------------------------- browser
export const launch = () => chromium.launch({ headless: true });

const HIDE_CSS = `*, *::before, *::after { cursor: none !important; }
input, textarea, [contenteditable] { caret-color: transparent !important; }`;

/** A 1920x1080 context signed in as `user` (null: signed out) with theme and language preset. */
export async function newContext(browser, { user = null, theme = "dark", lang = "en", dpr = 2, recordVideo } = {}) {
  const session = user ? await token(user) : null;
  const ctx = await browser.newContext({
    viewport: VIEWPORT,
    deviceScaleFactor: dpr,
    colorScheme: theme,
    locale: lang === "ro" ? "ro-RO" : "en-GB",
    timezoneId: "Europe/Bucharest",
    reducedMotion: "no-preference",
    recordVideo,
  });
  await ctx.addInitScript(
    ({ session, theme, lang, css }) => {
      try {
        if (session) localStorage.setItem("canary.session", JSON.stringify(session));
        else localStorage.removeItem("canary.session");
        localStorage.setItem("canary.theme", theme);
        localStorage.setItem("canary.lang", lang);
      } catch {}
      const add = () => {
        const s = document.createElement("style");
        s.dataset.capture = "1";
        s.textContent = css;
        document.head.appendChild(s);
      };
      if (document.head) add();
      else document.addEventListener("DOMContentLoaded", add, { once: true });
    },
    { session, theme, lang, css: HIDE_CSS },
  );
  return ctx;
}

/** Network quiet, fonts loaded, then a pause for charts and transitions. */
export async function settle(page, ms = 1500) {
  await page.waitForLoadState("networkidle", { timeout: 15000 }).catch(() => {});
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(ms);
}

/** Park the pointer where it hovers nothing (no hover states in shots). */
export const parkMouse = (page) => page.mouse.move(VIEWPORT.width - 2, VIEWPORT.height - 2);

export async function goto(page, route, ms = 2500) {
  await page.goto(`${BASE}${route}`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".app, .login", { timeout: 20000 });
  await parkMouse(page);
  await settle(page, ms);
}

// ---------------------------------------------------------------- regions
function clipBox(b, area) {
  if (!b) return null;
  const x0 = Math.max(b.x, area.x), y0 = Math.max(b.y, area.y);
  const x1 = Math.min(b.x + b.width, area.x + area.w), y1 = Math.min(b.y + b.height, area.y + area.h);
  if (x1 - x0 < 4 || y1 - y0 < 4) return null;
  const r = (v) => Math.round(v * 10) / 10;
  return { x: r(x0 - area.x), y: r(y0 - area.y), w: r(x1 - x0), h: r(y1 - y0) };
}

/**
 * Bounding boxes (CSS px, relative to the saved image) of the cards and structural regions.
 * fullPage: boxes are page coordinates (scrollY added); else viewport coordinates.
 */
export async function regions(page, { fullPage = false, extra = {} } = {}) {
  const { sy, sw, sh } = await page.evaluate(() => ({
    sy: window.scrollY,
    sw: document.documentElement.scrollWidth,
    sh: document.documentElement.scrollHeight,
  }));
  const area = fullPage ? { x: 0, y: 0, w: sw, h: sh } : { x: 0, y: 0, w: VIEWPORT.width, h: VIEWPORT.height };
  const shift = (b) => (b && fullPage ? { ...b, y: b.y + sy } : b);
  const out = {};
  const put = (name, box) => {
    const c = clipBox(shift(box), area);
    if (!c) return;
    let key = name, n = 2;
    while (out[key]) key = `${name}_${n++}`;
    out[key] = c;
  };
  for (const [name, sel] of Object.entries(STRUCT)) {
    const loc = page.locator(sel).first();
    if (await loc.count()) put(name, await loc.boundingBox());
  }
  for (const card of await page.locator(".card").all()) {
    const h3 = card.locator(":scope > h3");
    const title = (await h3.count()) ? (await h3.first().innerText()).trim() : "";
    if (!title) continue;
    const known = CARD_NAMES.find(([, re]) => re.test(title));
    put(known ? known[0] : `card_${slug(title)}`, await card.boundingBox());
  }
  for (const [name, loc] of Object.entries(extra)) {
    if (await loc.count()) put(name, await loc.first().boundingBox());
  }
  return out;
}

// ---------------------------------------------------------------- manifest
export async function readManifest(dir = OUT) {
  try {
    return JSON.parse(await fs.readFile(path.join(dir, "manifest.json"), "utf8"));
  } catch {
    return [];
  }
}

/** Upsert one entry by file name into dir/manifest.json (default: the web captures). */
export async function record(entry, dir = OUT) {
  await fs.mkdir(dir, { recursive: true });
  const list = (await readManifest(dir)).filter((e) => e.file !== entry.file);
  list.push(entry);
  list.sort((a, b) => a.file.localeCompare(b.file));
  await fs.writeFile(path.join(dir, "manifest.json"), JSON.stringify(list, null, 2) + "\n");
}

/** Viewport (or full-page) PNG at the context's DPR, plus its manifest entry with regions. */
export async function still(page, file, { description, theme = "dark", lang = "en", dpr = 2, fullPage = false, extra, notes } = {}) {
  await fs.mkdir(OUT, { recursive: true });
  await parkMouse(page);
  const regs = await regions(page, { fullPage, extra });
  await page.screenshot({ path: path.join(OUT, file), fullPage, animations: "disabled", caret: "hide", scale: "device" });
  const size = fullPage
    ? await page.evaluate(() => ({ width: document.documentElement.scrollWidth, height: document.documentElement.scrollHeight }))
    : VIEWPORT;
  const entry = { file, kind: "still", description, viewport: size, dpr, theme, lang, regions: regs };
  if (notes) entry.notes = notes;
  await record(entry);
  console.log(`still ${file} (${Object.keys(regs).length} regions)`);
  return entry;
}

// ---------------------------------------------------------------- clips (CDP screencast)
const FFMPEG = process.env.FFMPEG ?? "/opt/homebrew/bin/ffmpeg";

/**
 * Starts a CDP screencast of `page` (PNG frames, every frame). Chrome only sends a frame when the
 * page repaints, so each frame keeps its own timestamp; `stop()` returns them for CFR assembly.
 */
export async function startScreencast(page, framesDir, { format = "png", quality = 95 } = {}) {
  await fs.rm(framesDir, { recursive: true, force: true });
  await fs.mkdir(framesDir, { recursive: true });
  const cdp = await page.context().newCDPSession(page);
  const frames = [];
  const writes = [];
  cdp.on("Page.screencastFrame", ({ data, metadata, sessionId }) => {
    cdp.send("Page.screencastFrameAck", { sessionId }).catch(() => {});
    const file = path.join(framesDir, `f${String(frames.length).padStart(5, "0")}.${format === "png" ? "png" : "jpg"}`);
    frames.push({ file, t: metadata.timestamp });
    writes.push(fs.writeFile(file, Buffer.from(data, "base64")));
  });
  const t0 = Date.now() / 1000;
  await cdp.send("Page.startScreencast", {
    format,
    ...(format === "jpeg" ? { quality } : {}),
    maxWidth: VIEWPORT.width,
    maxHeight: VIEWPORT.height,
    everyNthFrame: 1,
  });
  return {
    t0,
    async stop() {
      const t1 = Date.now() / 1000;
      await cdp.send("Page.stopScreencast");
      await Promise.all(writes);
      await cdp.detach().catch(() => {});
      return { frames, t0, t1 };
    },
  };
}

/** Screencast frames -> 30 fps CFR H.264 (yuv420p, crf 14), each frame held until the next one. */
export async function assemble({ frames, t0, t1 }, outFile, { fps = 30 } = {}) {
  if (!frames.length) throw new Error("no screencast frames");
  const { execFileSync } = await import("node:child_process");
  const list = path.join(path.dirname(frames[0].file), "frames.ffconcat");
  const lines = ["ffconcat version 1.0"];
  // the page before the first repaint looked like the first frame: hold it from t0
  const times = frames.map((f, i) => (i === 0 ? Math.min(f.t, t0) : f.t));
  frames.forEach((f, i) => {
    const next = i + 1 < frames.length ? times[i + 1] : t1;
    lines.push(`file '${f.file}'`, `duration ${Math.max(0.001, next - times[i]).toFixed(6)}`);
  });
  lines.push(`file '${frames[frames.length - 1].file}'`); // concat demuxer: the last duration needs a repeat
  await fs.writeFile(list, lines.join("\n") + "\n");
  await fs.mkdir(path.dirname(outFile), { recursive: true });
  execFileSync(FFMPEG, [
    "-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i", list,
    "-vf", `fps=${fps},scale=${VIEWPORT.width}:${VIEWPORT.height}:flags=lanczos,format=yuv420p`,
    "-c:v", "libx264", "-preset", "slow", "-crf", "14", "-r", String(fps), "-movflags", "+faststart",
    "-t", (t1 - Math.min(times[0], t0)).toFixed(3), outFile,
  ]);
  return t1 - Math.min(times[0], t0);
}

/**
 * Records `page` while `script(page)` runs, then writes the clip and its manifest entry.
 * Regions are measured at the end of the clip (the final layout).
 */
export async function clip(page, file, script, { description, theme = "dark", lang = "en", notes, framesRoot } = {}) {
  await parkMouse(page);
  const dir = path.join(framesRoot ?? path.join(HERE, "out", "frames"), path.basename(file, path.extname(file)));
  const rec = await startScreencast(page, dir);
  await script(page, rec.t0); // t0: recording start (s since epoch), for event times in the clip
  const res = await rec.stop();
  const duration = await assemble(res, path.join(OUT, file));
  const regs = await regions(page);
  const entry = {
    file, kind: "clip", description, viewport: VIEWPORT, dpr: 1, theme, lang,
    duration_s: Math.round(duration * 100) / 100, fps: 30, source_frames: res.frames.length, regions: regs,
  };
  if (notes) entry.notes = typeof notes === "function" ? notes() : notes;
  await record(entry);
  const lag = res.frames[0].t - res.t0;
  console.log(`clip ${file}: ${entry.duration_s}s from ${res.frames.length} screencast frames; first frame ${lag.toFixed(3)} s after start${lag > 0.3 ? "  WARNING: late first frame" : ""}`);
  return entry;
}
