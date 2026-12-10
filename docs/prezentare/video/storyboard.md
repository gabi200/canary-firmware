# Canary — 90 s presentation video: storyboard

The master timing array is `project/src/timing.ts`: `SCENES` (cuts), `CUES` (voice-over placement),
`W_` (word onsets). Scene cuts, word-synced reveals, captions and music ducking all derive from it.
Change a time there, never downstream. Each scene after the first starts 6 frames early (`OVERLAP`), so cuts crossfade.

Format: 1920×1080, 30 fps, 2700 frames, H.264 + AAC. Compositions: `CanaryPromo` (burned-in captions),
`CanaryPromoClean` (no captions) and `CanaryPromoDe` (German captions over the English voice).

The film shows only the finished enclosures, never the breadboard builds (owner request, 2026-12-10).

Logo: the Canary lockup from `brand/lockup-dark.svg` (bird `#f2c417`, shield and wordmark white; every ground in the
film is dark), drawn from the kit's paths in `project/src/components/Logo.tsx`. It opens on "Meet Canary" (S03),
closes the film (S13) and sits small in the top-right corner of every scene header (S02, S04–S12). The film never names
the hub's hardware: it is "the Canary hub".

## Shot grid

| Scene | Film s | Voice-over (cue, film s) | Picture | Assets | Labels on screen |
|---|---|---|---|---|---|
| S01 Hook | 0.0–6.4 | c1 2.2 "When smoke starts in one flat, an alarm goes off." | Real booth test: tissue burning under the air node, OLED flips WARNING → DANGER at 4.3 s, white node DANGER close-up. Red "Danger" chip blinks. c06 (1.8×) and c04 (1.4×) are cropped to the top of the frame, so the breadboards on the table below the node stay out of shot. One poster line that names the hub's boards is softly blurred (c06, from 1.3 s). | Footage c06, c04, c08 (supplied MOV + MP4); real buzzer beep | "Real test · prototype air node" |
| S02 Problem | 6.4–12.6 | c2 6.7 "…where it started, how fast it's spreading, or who's still inside." | Building cut-away: alarm spreads flat to flat; the three questions appear on their words. | Building SVG (poster 1) | — |
| S03 Brand | 12.6–20.8 | c3 13.5 "Meet Canary." · c4 15.0 "Like the canary miners once carried…" | Lockup reveal (open card): the shield settles, the bird flies in on an arc and lands with a small squash, the wordmark wipes out from behind the mark; on "Like the canary…" it lifts and shrinks, shield-shaped warning pulses; steps Detect → Alert → Evacuate → Account for everyone. | `brand/lockup-dark.svg` paths | — |
| S04 System | 20.8–27.0 | c5 21.1 · c6 23.0 | Building with sensor chips → MQTT packets (ESP-NOW fallback) → the Canary hub (three roles, icon tiles) → console + resident app. | — | "02 · The Canary hub"; "Local-first: on-device alarms keep working…" |
| S05 Air node | 27.0–36.4 | c7 27.6 "…carbon monoxide, gas, smoke and presence, and sounds its own alarm, even offline." | CAD → enclosure photo, held to the end of the scene; sensor rows on their words; real OLED WARNING inset on "sounds its own alarm". | Air CAD, air_node photo, OLED photo (supplied JPG) | Part numbers ZE03-CO, MQ-5, PMS5003T, LD2410; "No Wi-Fi needed" |
| S06 Water node | 36.4–43.6 | c8 37.0 · c9 40.0 | CAD → water node photo; probe → ESP32-C3 → relay → solenoid valve chain with a travelling droplet; latch card. | Water CAD, water_node photo | "Works without Wi-Fi", "Startup beep check", "Separate valve power" |
| S07 Hub | 43.6–50.6 | c11 46.6 (no c10: cut) | "Three small computers. One coordinated hub."; three hub cards (`HUB · CANARY3/2/1`) land at 44.1; canary3 fails, the floating hub IP arcs to canary2. | — | "Hailo-10H AI accelerator"; "PostgreSQL replicated on all three…" |
| S08 Local AI | 50.6–56.8 | c12 51.1 | Hub facts → Hailo-10H LLM → deterministic verifier; the brief's numbers get checked one by one. | Brief text from the demo hub | "Incident brief · demo data"; footnote: template shown, demo hub has no AI accelerator; "Isolated from the alarm path" |
| S09 Dispatch | 56.8–63.6 | c13 58.4 "Dispatchers see the source, how it's spreading, and who to reach first." | Real console clip: calm → gas alarm banner; source, spread forecast and rescue priority lifted out on their words. | `web_clip_dispatch_calm_to_alarm_dark.mp4`, gas stills | "Demo Director · simulated gas leak" |
| S10 Resident app | 63.6–69.2 | c14 64.6 "Residents get evacuation steps that avoid the danger." | Phone rises with EVACUATE NOW; alarm header magnified during the silent beat; phone scrolls to the route; route card lifted, "Avoid: Kitchen" and the assembly point ringed. | `mobile_alarm_en_top`, `mobile_alarm_en_steps` | "Flags the hazard zone"; "Step text comes from the building's own plan, here in Romanian." |
| S11 Accounted for | 69.2–75.6 | c15 69.5 "One tap says 'I'm safe', and the unaccounted count drops in real time." | Same phone (seamless cut): tap on "I'm out and safe" → console tiles 0/14 → 1/13 after the real 0.31 s latency; roster card with Ana Popescu "Safe — outside", ringed. | `web_clip_hero_checkin_dark.mp4` (real tap), hero before/after stills, `mobile_after_safe_en` | "Checked in from the phone", "Live over WebSocket" |
| S12 Beyond the alarm | 75.6–82.6 | c16 76.0 "Plus replays, reports and daily air-quality digests, in English and Romanian." | 4×2 grid of real screens: replay, reports and air-quality digest on their words, then the Romanian console on "English" and a quick cascade of light theme, sensor trust, earthquake and what-if. | Web + mobile captures | "Earthquake · simulated", "What-if · simulated" |
| S13 End | 82.6–90.0 | c17 83.6 "Canary." · c18 84.8 "From the first reading to the last resident, accounted for." | Lockup reveal as in S03 (end card), two shield pulses, tagline (green on "accounted for"). | `brand/lockup-dark.svg` paths | "Advisory monitoring & warning prototype. Does not replace certified life-safety alarms or emergency services." |

## Audio

- Voice-over: one ElevenLabs take (`project/public/audio/vo.wav`), cut into cues by `CUES[].src`. c14 ends at
  "danger": the take's "read aloud if needed" is cut, because the app has no text-to-speech yet (HANDOFF.md to-do 6).
  The take's hub line (`vo.wav` 34.01–36.36, once c10 at film 44.1) is cut whole, because it named the hub's boards:
  the hub scene opens on music and the headline, and c11 starts at 46.6.
- Music: instrumental bed from 1.5 s into the track, fade-in 0.8 s, fade-out over the last 1.4 s, ducked under each cue.
- Sound effects: real buzzer beep at the DANGER flip; chime on "Meet Canary" and on the end card; ticks on the four
  air-node hazards; beeps when the console and then the phone alarm; pop on "I'm safe".
- Post: loudness normalised to −16 LUFS integrated, −1.5 dBTP, 48 kHz (video stream copied).

## Captions

`project/src/components/Captions.tsx` builds cards from `CUES`: at most 2 lines of 42 characters, at least 1 s
each, balanced line breaks. c17 and c18 have no caption card, because the end card shows the same words.
Check: `node scripts/check-captions.mjs` (both languages).

German (`CanaryPromoDe`): the text is in `project/src/captions-de.ts`, with terms from the website's German
(`website/lib/i18n.ts`). The voice, the cues and the on-screen text stay English. German runs longer, so a German card
may run on into the pause after its cue (about 15 characters a second, stopping 0.2 s before the next cue); every card
is on screen at least 1 s and under 20 characters a second. c18 is captioned in German, raised above the disclaimer,
because the end card's tagline is English.
