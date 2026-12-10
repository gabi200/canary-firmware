// Canary web console captures for the product video.
//
//   node capture.mjs <scene> [<scene> ...] [--theme dark|light] [--lang en|ro]
//
// Scenes (each one sets the hub state it needs through the hub API):
//   login whatif smoulder gas_clip gas checkins_clip after_checkins quake quake_stills water
//   sensors ml calm reset verify
// The observed-sequence card looks back 10 min, so trigger the gas leak >= 10 min after any other scenario.
// Resident app + console (hero) shots: mobile.mjs.
// Stills: 1920x1080 CSS px at DPR 2 (3840x2160 PNG). Clips: CDP screencast -> 30 fps H.264.
// Output and manifest.json: ../project/public/captures/web/
import {
  call, checkin, clip, goto, launch, newContext, openIncidents, resetDemo, runScenario, settle, sleep, still,
  token, waitForIncident, DEMO,
} from "./lib.mjs";

const args = process.argv.slice(2);
const opt = (flag, dflt) => {
  const i = args.indexOf(flag);
  return i >= 0 ? args[i + 1] : dflt;
};
const THEME = opt("--theme", "dark");
const LANG = opt("--lang", "en");
const SCENES = args.filter((a, i) => !a.startsWith("--") && !args[i - 1]?.startsWith("--"));
const sfx = (theme = THEME, lang = LANG) => `${theme}${lang === "en" ? "" : `_${lang}`}`;

// ---------------------------------------------------------------- page helpers
/** Scrolls so `loc` starts just under the sticky top bar. */
async function scrollTo(page, loc, offset = 68) {
  await loc.first().evaluate((el, off) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - off), offset);
  await page.waitForTimeout(600);
}
const top = (page) => page.evaluate(() => window.scrollTo(0, 0)).then(() => page.waitForTimeout(400));
const card = (page, re) => page.locator(".card").filter({ has: page.locator(":scope > h3", { hasText: re }) }).first();

const DISPATCH_EXTRA = (page) => ({
  occupants_tile: page.locator(".metric-row > .card").nth(0),
  accounted_tile: page.locator(".metric-row > .card").nth(1),
  unaccounted_tile: page.locator(".metric-row > .card").nth(2),
  evacuate_sign: page.locator(".sitrep .safety-sign.pulse"),
  source_marker: page.locator(".hazard-map svg .fp-pulse"),
  confidence_pill: card(page, /Hazard source|Sursa pericolului/).locator(".pill"),
  progress_bar: page.locator(".dispatch-actions .progress"),
  incident_actions: page.locator(".dispatch-actions .btn-row, .dispatch-actions button").first(),
  brief_text: page.locator(".brief-text"),
  ask_answer: card(page, /Ask the Hub|Întreabă/).locator(".well"),
  rescue_top_item: card(page, /Rescue Priority|prioritate salvare/).locator(".stack-sm > div").first(),
  report_button: page.locator("button", { hasText: /ISU \/ PDF|Raport ISU/ }),
  focus_button: page.locator("button", { hasText: /Focus/ }),
  director_button: page.locator(".topbar button", { hasText: /Demo Director|Regizor Demo/ }),
  classification_alert: page.locator(".classification-alert"),
});

async function generateBrief(page) {
  const c = card(page, /Incident brief|Rezumatul incidentului/);
  await c.locator(".brief-actions button").first().click();
  await c.locator(".brief-text").waitFor({ timeout: 90000 });
  await page.waitForFunction(() => !document.querySelector(".brief-status"), null, { timeout: 90000 });
  return (await c.locator(".brief .row").first().innerText().catch(() => "")).replace(/\s+/g, " ").trim();
}

async function askHub(page, chipIndex = 1) {
  const c = card(page, /Ask the Hub|Întreabă/);
  await c.locator(".chip-btn").nth(chipIndex).click();
  await c.locator(".well").waitFor({ timeout: 60000 });
  return (await c.locator(".well .pill").first().innerText()).trim();
}

// ---------------------------------------------------------------- scenes
/** Director 'earthquake': waits for the seismic incident to escalate, then lets the shaking spread and valves report. */
async function startQuake() {
  const res = await runScenario("earthquake");
  console.log("earthquake mode:", res.mode);
  const inc = await waitForIncident((i) => i.hazard_type === "seismic", 30000);
  for (let i = 0; i < 40; i++) {
    const cur = (await openIncidents()).find((x) => x.id === inc.id);
    if (cur && cur.state === "escalation") break;
    await sleep(1000);
  }
  await sleep(8000);
  return inc;
}

const scenes = {
  /** 1. Login page (signed out). */
  async login(browser) {
    const ctx = await newContext(browser, { theme: THEME, lang: LANG });
    const page = await ctx.newPage();
    await goto(page, "/login", 1500);
    await still(page, `web_login_${sfx()}.png`, {
      description: "Login page: username-only demo sign-in with the demo account buttons",
      theme: THEME, lang: LANG,
      extra: { username_input: page.locator("#login-username"), demo_accounts: page.locator("[role=group]").first() },
    });
    await ctx.close();
  },

  /** 8. Administration -> What-if: nothing blocked, then Stair A blocked. */
  async whatif(browser) {
    const ctx = await newContext(browser, { user: "mihai", theme: THEME, lang: LANG });
    const page = await ctx.newPage();
    await goto(page, "/admin/whatif", 2500);
    const c = card(page, /Evacuation what-if|Simulare de evacuare/);
    const extra = {
      block_list: c.locator(".grid.cols-even > div").nth(0),
      busiest_passages: c.locator(".grid.cols-even > div").nth(1),
      stair_a_toggle: c.locator("label", { hasText: /Stair A|Scara A/ }),
      first_bottleneck: c.locator(".grid.cols-even > div").nth(1).locator(".row").first(),
    };
    await still(page, `web_admin_whatif_none_blocked_${sfx()}.png`, {
      description: "Administration > What-if (simulated floor graph): nothing blocked, every flat exits via Stair A; busiest passage Stair A <-> lobby",
      theme: THEME, lang: LANG, extra,
    });
    const rerouted = page.waitForResponse((r) => r.url().includes("/api/v1/scenarios/evacuation") && /stair/.test(r.request().postData() ?? ""));
    await c.locator("label", { hasText: /Stair A|Scara A/ }).locator("input").check();
    await rerouted;
    await settle(page, 1500);
    await still(page, `web_admin_whatif_stairA_blocked_${sfx()}.png`, {
      description: "What-if with Stair A blocked: paths reroute via Stair B to the back door; busiest passage becomes Stair B <-> back door",
      theme: THEME, lang: LANG, extra,
    });
    await ctx.close();
  },

  /** 12. Smouldering fire scenario: classification alert (rules + shadow model) and rescue priority. */
  async smoulder(browser) {
    await resetDemo();
    await runScenario("smouldering_fire_spread");
    const inc = await waitForIncident((i) => i.hazard_type === "co");
    console.log("smoulder incident", inc.id, inc.state);
    const ctx = await newContext(browser, { user: "dispecer", theme: THEME, lang: LANG });
    const page = await ctx.newPage();
    await goto(page, "/dispatch", 5000);
    await page.locator(".classification-alert").first().waitFor({ timeout: 20000 });
    await settle(page, 2000);
    await still(page, `web_dispatch_smoulder_classification_${sfx()}.png`, {
      description: "Demo Director 'Smouldering Fire + Spread + Offline Node': classification alert (rules: smouldering fire 89%, shadow model 86%) above the CO incident banner",
      theme: THEME, lang: LANG, extra: DISPATCH_EXTRA(page),
    });
    await scrollTo(page, card(page, /Rescue Priority|prioritate salvare/));
    await still(page, `web_dispatch_smoulder_rescue_${sfx()}.png`, {
      description: "Smouldering fire: ranked rescue priority queue (0-100) with the offline bedroom presence node, spread ETAs and hazard map",
      theme: THEME, lang: LANG, extra: DISPATCH_EXTRA(page),
    });
    await ctx.close();
    await resetDemo();
  },

  /** 5. CLIP: Dispatch calm -> evacuation when the corroborated gas leak starts (1.5 s of calm first). */
  async gas_clip(browser) {
    await resetDemo();
    const ctx = await newContext(browser, { user: "dispecer", theme: THEME, lang: LANG, dpr: 1 });
    const page = await ctx.newPage();
    await goto(page, "/dispatch", 3000);
    await clip(page, `web_clip_dispatch_calm_to_alarm_${sfx()}.mp4`, async (p) => {
      await p.waitForTimeout(1500);
      await runScenario("gas_leak_corroborated", "dispecer");
      await p.locator(".sitrep").waitFor({ timeout: 15000 });
      await p.waitForTimeout(6500);
    }, {
      description: "Dispatch (dispecer) goes from 'All clear' to the striped EVACUATE NOW banner when the Demo Director's corroborated gas leak (kitchen 6200 ppm + boiler 2600 ppm) starts at ~1.5 s",
      theme: THEME, lang: LANG,
      notes: "Trigger: POST /api/v1/demo/scenarios/gas_leak_corroborated at ~1.5 s. Simulated demo data.",
    });
    await ctx.close();
  },

  /** 4 / 10 / 11. The open gas incident on Dispatch (dispecer) and Manager (mihai). */
  async gas(browser) {
    let inc = (await openIncidents()).find((i) => i.hazard_type === "combustible_gas");
    if (!inc) {
      await runScenario("gas_leak_corroborated", "dispecer");
      inc = await waitForIncident((i) => i.hazard_type === "combustible_gas" && i.state === "evacuation");
      await sleep(4000);
    }
    const s = sfx();
    const notes = [];
    const ctx = await newContext(browser, { user: "dispecer", theme: THEME, lang: LANG });
    const page = await ctx.newPage();
    await goto(page, "/dispatch", 5000);
    const X = DISPATCH_EXTRA(page);
    const meta = { theme: THEME, lang: LANG, extra: X };

    await still(page, `web_dispatch_gas_top_${s}.png`, {
      description: "Dispatch during the gas leak: striped EVACUATE NOW banner with ISO signs, occupants / accounted / unaccounted tiles, hazard map and ranked rescue priority queue",
      ...meta,
    });
    await scrollTo(page, card(page, /Hazard localization|Localizarea pericolului/));
    await still(page, `web_dispatch_gas_map_${s}.png`, {
      description: "Hazard map: kitchen (Ap. 12) as the triangulated source with uncertainty halo, boiler room as the second contributing sensor; ranked rescue priority queue on the right",
      ...meta,
    });

    const apiBrief = await call("GET", `/api/v1/incidents/${inc.id}/brief`, "dispecer");
    const apiAsk = await call("POST", `/api/v1/buildings/${DEMO}/ask`, "dispecer", { question: "Where is the estimated hazard source and why?", incident_id: inc.id });
    console.log(`API brief source=${apiBrief.source} model=${apiBrief.model} | API ask source=${apiAsk.source} verified=${apiAsk.verified}`);
    notes.push(`API brief source=${apiBrief.source}`, `API ask source=${apiAsk.source}`);
    const briefSource = await generateBrief(page);
    const askSource = await askHub(page, 1);
    notes.push(`brief: ${briefSource}`, `ask: ${askSource}`);
    console.log("brief source line:", briefSource, "| ask pill:", askSource);
    await scrollTo(page, card(page, /Incident brief|Rezumatul incidentului/));
    await settle(page, 1000);
    await still(page, `web_dispatch_gas_brief_ask_${s}.png`, {
      description: "Incident brief (generated; fact-checked template, no LLM on this hub) and Ask the Hub answering 'Where is the estimated hazard source and why?' from direct hub facts; observed sequence end, rooms at a glance and source halo on the left",
      ...meta, notes: `On-screen source labels: ${notes.join(" | ")}`,
    });
    await scrollTo(page, card(page, /Resident accountability|Situația locatarilor/), 120);
    await still(page, `web_dispatch_gas_roster_source_${s}.png`, {
      description: "Resident accountability roster (named residents, awaiting / safe / need help), hazard source card with confidence and the start of the fusion explanation; Bayesian source halo, zone spread ETAs and the incident replay scrubber (raw zone ids) on the left",
      ...meta,
    });
    await scrollTo(page, card(page, /Fusion explanation|Explicația fuziunii/));
    await still(page, `web_dispatch_gas_fusion_${s}.png`, {
      notes: "Live Evacuation Rerouting shows 'Routing unavailable': the live router maps only the 4 seeded zones, and the demo simulator's extra rooms in Ap. 12 are in the spread forecast.",
      description: "Fusion explanation (benign score as heuristic, supporting / contradicting evidence, overrides, room evidence); replay scrubber values (raw zone ids) and the Live Evacuation Rerouting card (routing unavailable, see notes) on the left",
      ...meta,
    });
    await scrollTo(page, card(page, /Incident timeline|Cronologia incidentului/), 360);
    await still(page, `web_dispatch_gas_timeline_${s}.png`, {
      description: "Incident timeline (detection -> alarm -> escalation -> evacuation), input age and last-known occupied zones (people per room); the left column has ended at this depth (empty)",
      ...meta,
    });

    // replay: play the stored history for a few seconds, then pause mid-way
    await scrollTo(page, page.locator(".replay"), 420);
    await page.locator(".replay .btn").first().click();
    await page.waitForTimeout(4500);
    await page.locator(".replay .btn").first().click();
    await settle(page, 800);
    await still(page, `web_dispatch_gas_replay_${s}.png`, {
      description: "Incident replay paused mid-way: map re-coloured from node history, source estimate at that time, observed sequence ranks sensors by first threshold crossing",
      ...meta,
    });
    await page.locator(".replay .btn").nth(1).click().catch(() => {});

    await top(page);
    await page.locator("button", { hasText: /ISU \/ PDF|Raport ISU/ }).click();
    await page.locator(".modal-card.report-sheet").waitFor({ timeout: 10000 });
    await settle(page, 1200);
    await still(page, `web_dispatch_gas_report_modal_${s}.png`, {
      description: "ISU / PDF incident report modal (printable summary: incident, accounting, source, rescue priorities, timeline)",
      ...meta, extra: { ...X, report_sheet: page.locator(".modal-card.report-sheet") },
    });
    await page.keyboard.press("Escape");
    await page.locator(".modal-card.report-sheet").waitFor({ state: "detached", timeout: 5000 });

    await top(page);
    await X.director_button.click();
    await page.locator(".director-item").first().waitFor({ timeout: 10000 });
    await settle(page, 800);
    await still(page, `web_dispatch_gas_director_open_${s}.png`, {
      description: "Demo Director drawer (Demo mode only): 1-click scenarios incl. corroborated gas leak, smouldering fire, water leak, earthquake and reset",
      ...meta, extra: { ...X, director_items: page.locator(".director-popover .stack-sm") },
    });
    await X.director_button.click();
    await page.waitForTimeout(400);
    if (THEME === "dark" && LANG === "en") {
      await top(page);
      await still(page, `web_dispatch_gas_fullpage_${s}.png`, {
        description: "Whole Dispatch page during the gas leak (tall image for pans): every incident card from the banner to the timeline",
        ...meta, fullPage: true,
      });
    }
    await ctx.close();

    const mctx = await newContext(browser, { user: "mihai", theme: THEME, lang: LANG });
    const m = await mctx.newPage();
    await goto(m, "/manager", 5000);
    const mx = {
      evacuate_sign: m.locator(".sitrep .safety-sign.pulse"),
      source_marker: m.locator(".hazard-map svg .fp-pulse"),
      status_pill: m.locator("div:has(> h2) > .pill").first(),
    };
    await still(m, `web_manager_gas_top_${s}.png`, {
      description: "Manager during the gas leak: EVACUATE NOW banner, active incident card with escalation line and actions, live floor plan",
      theme: THEME, lang: LANG, extra: mx,
    });
    await scrollTo(m, card(m, /Floor plan|Plan etaj/));
    await still(m, `web_manager_gas_plan_${s}.png`, {
      description: "Manager floor plan during the gas leak: Ap. 12 kitchen in danger with the estimated source marker, boiler room in attention, people estimates",
      theme: THEME, lang: LANG, extra: mx,
    });
    await mctx.close();
  },

  /** 6. CLIP: residents check in while Dispatch is open; the unaccounted tile counts down. */
  async checkins_clip(browser) {
    const inc = (await openIncidents()).find((i) => i.hazard_type === "combustible_gas");
    if (!inc) throw new Error("checkins_clip needs the open gas incident (run gas first)");
    const acc0 = await call("GET", `/api/v1/incidents/${inc.id}/accounting`, "dispecer");
    console.log("accounting before", JSON.stringify(acc0));
    const ctx = await newContext(browser, { user: "dispecer", theme: THEME, lang: LANG, dpr: 1 });
    const page = await ctx.newPage();
    await goto(page, "/dispatch", 5000);
    await page.evaluate(() => window.scrollTo(0, 130));
    await settle(page, 800);
    const steps = [
      ["ana", "safe_outside"], ["radu", "safe_outside"], ["elena", "safe_outside"], ["ioana", "needs_help"],
    ];
    await clip(page, `web_clip_dispatch_checkins_${sfx()}.mp4`, async (p) => {
      await p.waitForTimeout(1200);
      for (const [user, status] of steps) {
        await checkin(user, inc.id, status);
        await p.waitForTimeout(1900);
      }
      await p.waitForTimeout(800);
    }, {
      description: "Dispatch during the gas leak: residents check in through the API (ana, radu, elena 'I'm safe' = safe_outside, then ioana 'Need help'); Accounted for rises 0 -> 3 and Unaccounted drops by one per safe check-in",
      theme: THEME, lang: LANG,
      notes: `Check-ins at ~1.2 s, ~3.1 s, ~5.0 s, ~6.9 s ('needs_help' does not count as accounted). Occupants (est.) comes from one radar presence per room (demo simulator), while only 4 resident accounts exist, so Unaccounted cannot reach 0. Accounting before: ${JSON.stringify(acc0)}`,
    });
    console.log("accounting after", JSON.stringify(await call("GET", `/api/v1/incidents/${inc.id}/accounting`, "dispecer")));
    await ctx.close();
  },

  /** After the check-ins: roster with statuses and the counters. */
  async after_checkins(browser) {
    const ctx = await newContext(browser, { user: "dispecer", theme: THEME, lang: LANG });
    const page = await ctx.newPage();
    await goto(page, "/dispatch", 5000);
    const X = DISPATCH_EXTRA(page);
    await still(page, `web_dispatch_gas_after_checkins_top_${sfx()}.png`, {
      description: "Dispatch after the check-ins: 14 occupants (est.), 3 accounted for, 11 unaccounted; the rescue queue now ranks Ap. 12 rooms critical because Ioana needs help",
      theme: THEME, lang: LANG, extra: X,
    });
    await scrollTo(page, card(page, /Resident accountability|Situația locatarilor/), 120);
    await still(page, `web_dispatch_gas_after_checkins_roster_${sfx()}.png`, {
      description: "Resident accountability after the check-ins: Ana, Radu, Elena safe; Ioana needs help",
      theme: THEME, lang: LANG, extra: X,
    });
    await ctx.close();
  },

  /** 7. Earthquake (simulated): trigger, the stills below, reset. */
  async quake(browser) {
    await resetDemo();
    await startQuake();
    await scenes.quake_stills(browser);
    await resetDemo();
  },

  /** Earthquake stills on the open seismic incident: seismic card, gas supply shut off, node seismic + valve chips. */
  async quake_stills(browser) {
    const inc = (await openIncidents()).find((i) => i.hazard_type === "seismic");
    if (!inc) throw new Error("quake_stills needs an open seismic incident (Director 'earthquake')");
    const gs = await call("GET", `/api/v1/incidents/${inc.id}/gas-supply`, "dispecer");
    console.log("gas supply", JSON.stringify(gs).slice(0, 300));
    const note = "SIMULATED earthquake (Demo Director scenario): the shaking readings and the gas valve closures come from the demo simulator, not from real hardware.";
    const ctx = await newContext(browser, { user: "dispecer", theme: THEME, lang: LANG });
    const page = await ctx.newPage();
    await goto(page, "/dispatch", 5000);
    const X = DISPATCH_EXTRA(page);
    await still(page, `web_dispatch_quake_top_${sfx()}.png`, {
      description: "Dispatch during the simulated earthquake: Earthquake incident banner with ISO 7010 signs, occupant tiles, floor plan with peak shaking (g) in every room, rescue queue",
      theme: THEME, lang: LANG, extra: X, notes: note,
    });
    const quakeCard = card(page, /^Earthquake|^Cutremur/);
    await scrollTo(page, quakeCard, 200);
    await still(page, `web_dispatch_quake_card_${sfx()}.png`, {
      description: "Earthquake card: peak shaking in g with intensity word, rooms that felt it, gas supply shut off in all rooms, aftershock advice",
      theme: THEME, lang: LANG, extra: { ...X, earthquake_card: quakeCard }, notes: note,
    });
    await ctx.close();

    const mctx = await newContext(browser, { user: "mihai", theme: THEME, lang: LANG });
    const m = await mctx.newPage();
    await goto(m, "/manager", 5000);
    await still(m, `web_manager_quake_top_${sfx()}.png`, {
      description: "Manager during the simulated earthquake: active Earthquake incident with the inline seismic card and gas shut-off line",
      theme: THEME, lang: LANG, notes: note,
    });
    await goto(m, "/sensors", 5000);
    const node = m.locator(".node-card").first();
    await scrollTo(m, node, 196);
    await still(m, `web_sensors_quake_node_${sfx()}.png`, {
      description: "Sensors during the simulated earthquake: air node with the seismic reading (g) and the gas valve chip Closed with 'Reopen gas'",
      theme: THEME, lang: LANG, notes: note,
      extra: {
        node_card: node, gas_valve: node.locator(".ncmd.compact").first(), trust_line: node.locator(".trust-line"),
        tiles: node.locator(".node-monitor").first(),
      },
    });
    await mctx.close();
  },

  /** 9. Water-leak impact map (F5), via CANARY_WATER_TOPOLOGY_FILE. */
  async water(browser) {
    await resetDemo();
    await runScenario("water_leak_cascade");
    const inc = await waitForIncident((i) => i.hazard_type === "water_leak");
    const wi = await call("GET", `/api/v1/incidents/${inc.id}/water-impact`, "dispecer");
    console.log("water impact", JSON.stringify(wi));
    if (wi.topology !== "configured") throw new Error(`water topology is '${wi.topology}', not configured`);
    const ctx = await newContext(browser, { user: "dispecer", theme: THEME, lang: LANG });
    const page = await ctx.newPage();
    await goto(page, "/dispatch", 5000);
    const wcard = card(page, /Potentially affected units|Apartamente posibil afectate/);
    await scrollTo(page, wcard, 200);
    await still(page, `web_dispatch_water_impact_${sfx()}.png`, {
      description: "Water-leak impact map (Dispatch): leak in Ap. 12; unit_0212 directly below, unit_0112 two floors below, unit_0412 on the same riser",
      theme: THEME, lang: LANG, extra: { water_card: wcard },
      notes: "Topology from docs/water_topology.example.json (CANARY_WATER_TOPOLOGY_FILE). Units missing from the demo seed show their ids.",
    });
    await ctx.close();
    const mctx = await newContext(browser, { user: "mihai", theme: THEME, lang: LANG });
    const m = await mctx.newPage();
    await goto(m, "/manager", 5000);
    await still(m, `web_manager_water_impact_${sfx()}.png`, {
      description: "Manager: water-leak incident with the inline 'Potentially affected units' list",
      theme: THEME, lang: LANG,
    });
    await mctx.close();
    await resetDemo();
  },

  /** 3. Sensors view: analysis, node card, raw status and history (best after the hub has run an hour). */
  async sensors(browser) {
    const trust = await call("GET", `/api/v1/buildings/${DEMO}/sensor-trust`, "mihai");
    const states = {};
    for (const n of trust) states[n.state ?? n.status ?? "?"] = (states[n.state ?? n.status ?? "?"] ?? 0) + 1;
    console.log("sensor trust", JSON.stringify(states));
    const ctx = await newContext(browser, { user: "mihai", theme: THEME, lang: LANG });
    const page = await ctx.newPage();
    await goto(page, "/sensors", 5000);
    const node = page.locator(".node-card").first();
    const extra = {
      scope_bar: page.locator(".scope-bar"), building_banner: page.locator(".env-banner"),
      zone_cards: page.locator(".zone-grid"), node_card: node, trust_line: node.locator(".trust-line"),
      live_tiles: node.locator(".node-monitor"), raw_status: node.locator(".raw-groups"),
      node_analysis: node.locator(".analysis-panel"),
    };
    await still(page, `web_sensors_overview_${sfx()}.png`, {
      description: "Sensors: scope bar (floor / apartment / room), building analysis banner and per-room analysis cards for Ap. 12",
      theme: THEME, lang: LANG, extra,
    });
    await scrollTo(page, node, 196); // below the sticky topbar (52) + scope bar (129)
    await still(page, `web_sensors_node_live_${sfx()}.png`, {
      description: "Air node card: firmware, uptime, Wi-Fi, sensor trust line, hardware test buttons, live metric tiles and 1 h history charts with warn / danger thresholds",
      theme: THEME, lang: LANG, extra,
    });
    await scrollTo(page, node.locator(".raw-groups"), 200);
    await still(page, `web_sensors_node_raw_${sfx()}.png`, {
      description: "Raw latest status document of an air node (CO, MQ5 ADC, particulates, climate, LD2410 presence, alarm, Wi-Fi/MQTT) beside the hub's analysis",
      theme: THEME, lang: LANG, extra,
    });
    await ctx.close();
  },

  /** 2 / 10. Calm state: Manager sections and Dispatch all-clear. */
  async calm(browser) {
    if ((await openIncidents()).length) await resetDemo();
    const ctx = await newContext(browser, { user: "mihai", theme: THEME, lang: LANG });
    const page = await ctx.newPage();
    await goto(page, "/manager", 6000);
    await still(page, `web_manager_calm_top_${sfx()}.png`, {
      description: "Manager, calm: building header with All clear, live floor plan of Ap. 12-14 and common areas, rooms at a glance",
      theme: THEME, lang: LANG,
      extra: { all_clear_pill: page.locator("div:has(> h2) > .pill").first(), rooms_at_a_glance: page.locator(".room-index").first() },
    });
    await scrollTo(page, card(page, /^Environment|^Mediu/));
    await still(page, `web_manager_calm_env_health_${sfx()}.png`, {
      description: "Manager, calm: Environment per apartment (temperature, humidity, AQI, CO, gas % of threshold, water) and Device health (online, Wi-Fi, trust)",
      theme: THEME, lang: LANG,
    });
    await scrollTo(page, card(page, /^Motion|^Mișcare/));
    await still(page, `web_manager_calm_usual_comfort_${sfx()}.png`, {
      description: "Manager, calm: Motion (Wi-Fi sensing), 'Usual for this room?' (learned normal; still learning on this fresh hub), comfort / mould risk / IAQ digest and Ask the Hub",
      theme: THEME, lang: LANG,
    });
    await scrollTo(page, card(page, /^Demo$/), 700);
    await still(page, `web_manager_calm_trends_simulate_${sfx()}.png`, {
      description: "Manager, calm: residents list, gas (raw ADC) and CO trend charts per apartment, and the Demo card with the 'Simulate gas leak' button",
      theme: THEME, lang: LANG, extra: { simulate_button: page.locator("button.btn.danger") },
    });
    await ctx.close();
    if (THEME === "dark") {
      const d = await newContext(browser, { user: "dispecer", theme: THEME, lang: LANG });
      const dp = await d.newPage();
      await goto(dp, "/dispatch", 3000);
      await still(dp, `web_dispatch_calm_${sfx()}.png`, {
        description: "Dispatch, calm: All clear, no active incidents, Ask the Hub ready",
        theme: THEME, lang: LANG,
      });
      await d.close();
    }
  },

  /** Close every open demo incident (Director reset_demo) and print the time. */
  async reset() {
    await resetDemo();
    console.log("demo reset at", new Date().toTimeString().slice(0, 8));
  },

  /** 12. Administration > AI / ML: shadow-model agreement and the dispatcher feedback panel. */
  async ml(browser) {
    const ctx = await newContext(browser, { user: "mihai", theme: THEME, lang: LANG });
    const page = await ctx.newPage();
    await goto(page, "/admin/ml", 3500);
    await still(page, `web_admin_ml_${sfx()}.png`, {
      description: "Administration > AI / ML: rule engine vs shadow model agreement and the labelled feedback that trains the classifier",
      theme: THEME, lang: LANG,
    });
    await ctx.close();
  },

  /** Hand-back state: Demo mode, no open incident, demo nodes online, gas valves open. */
  async verify() {
    await resetDemo();
    for (let i = 0; i < 10; i++) {
      const nodes = await call("GET", `/api/v1/buildings/${DEMO}/nodes`, "mihai");
      const closed = nodes.filter((n) => n.kind === "air" && /closed/i.test(JSON.stringify(n.last_status?.gas_valve ?? "")));
      if (!closed.length) break;
      console.log("valves still closed:", closed.map((n) => n.id).join(", "));
      await runScenario("reset_demo");
      await sleep(4000);
    }
    await sleep(45000);
    const mode = await call("GET", "/api/v1/mode", "mihai");
    const open = await openIncidents();
    const nodes = await call("GET", `/api/v1/buildings/${DEMO}/nodes`, "mihai");
    const closed = nodes.filter((n) => n.kind === "air" && /closed/i.test(JSON.stringify(n.last_status?.gas_valve ?? "")));
    console.log(JSON.stringify({ mode: mode.mode, open: open.length, nodes: nodes.length, online: nodes.filter((n) => n.online).length, valvesClosed: closed.length }));
  },
};

const unknown = SCENES.filter((s) => !scenes[s]);
if (!SCENES.length || unknown.length) {
  console.error(`usage: node capture.mjs <${Object.keys(scenes).join("|")}> ... [--theme dark|light] [--lang en|ro]`);
  process.exit(2);
}
await token("mihai");
const browser = await launch();
try {
  for (const s of SCENES) {
    console.log(`== ${s} (${THEME}, ${LANG})`);
    await scenes[s](browser);
  }
} finally {
  await browser.close();
}
