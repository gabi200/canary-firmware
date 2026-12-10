# Brief: Canary — it follows an incident past the alarm, to the last resident accounted for

- **Audience**: competition jury and the people Canary serves: emergency dispatchers, HOA
  managers (asociație de proprietari), residents of multi-unit buildings.
- **Problem / stakes**: a building alarm says *something* is wrong; it does not say where it
  started, how fast it spreads, or who is still inside. Those are the questions responders
  lose minutes on.
- **Proof**: real hardware on video (smoke test: the air node's OLED goes WARNING → DANGER and
  the alarm sounds) plus the real software (operations console and resident app, captured
  from the running hub in Demo mode). No invented numbers (PRODUCT.md forbids them).
- **Analogy**: the canary in the coal mine — it warns early. Canary then goes further:
  detection → alert → evacuation → victim accounting.
- **Runtime**: 90 s master, 1920×1080, 30 fps, H.264. **Variants**: none ordered.
- **Style**: dark console look from `RPISoftware/DESIGN.md` + the poster set
  (navy `#0f2432`, cyan `#2fc3d6`, wordmark yellow `#f2c417`, state colours green / amber /
  red / evacuation stripes; Inter + mono eyebrow labels like the posters' "01 / OVERVIEW").
  Motion per `ui-motion-rules`. **CTA**: brand end card with the advisory line.
- **Audio**: ElevenLabs voice-over (English, eleven_v4) + ElevenLabs instrumental music
  (eleven_music_v2_5), music ducked under the voice; the real buzzer from the booth
  footage as the opening sound if usable. Approved by the owner on 2026-12-06.
- **Voice examples**: none; plain-spoken default (confident, concrete, no jargon).
- **Language**: English.
- **Must-say**: "Advisory monitoring & warning prototype. Does not replace certified
  life-safety alarms or emergency services." (end card, on screen).

## Coverage checklist (from the 8 posters)

| # | Poster | Feature | Where in the film | Status |
|---|---|---|---|---|
| 1 | Overview | Local sensor nodes, three-computer hub, people informed; GAS / CO / PM / WATER; local-first & redundant | S2, S4 | Shown |
| 2 | Air node | ESP32-S3; ZE03-CO, MQ-5, PMS5003T, LD2410 radar; OLED live readings; RGB LED + buzzer; offline local alarm | S1, S5 | Shown (RGB LED not named) |
| 3 | Water node | probe → ESP32-C3 → relay → solenoid valve; latching shutoff; local-first | S6 | Shown |
| 4 | Hub | 3 hub computers' roles (interface, incidents & analytics, verified local AI); Patroni replication; VIP failover | S7 | Shown; the film calls it the Canary hub and does not name the boards (owner request, 2026-12-10) |
| 5 | Incident workflow | on-device Measure → Evaluate → Signal; fusion evidence; dynamic evacuation; spread & rescue priority; resident accountability; auto-evacuation for critical CO / gas | S5, S9–S11 | Shown |
| 6 | AI & analytics | Hailo-10H LLM + deterministic verifier; Ask the Hub EN/RO; Bayesian spread; rescue queue 0–100; MQ-5 drift comp; GBT shadow ML; IAQ digest; mould risk; advisory boundary | S5, S7, S8, S9, S12 | Shown; the brief on screen is the fact-checked template (demo hub has no AI accelerator), labelled |
| 7 | Resilience & interfaces | ESP-NOW fallback; console (two themes, EN/RO, role-gated views, replay, reports, Demo Director); resident app (offline route, read-aloud, I'm safe, privacy); shared vocabulary | S4, S9–S12 | Shown, except read-aloud (not in the app: HANDOFF.md to-do 6) and the offline cached route (to-do 5): not claimed. Live rerouting reads "Routing unavailable" with the demo simulator, so rerouting is shown in the What-if tab, labelled simulated |
| 8 | Hardware | real assembly, components 1–10 | S1, S5, S6 | Shown: booth footage and enclosures. The breadboard builds are left out (owner request, 2026-12-10) |
