# Script: Canary (90.0 s, 171 words)

Voice: ElevenLabs `eleven_v4`, voice "Russ" (`HKFOb9iktHA85uKXydRT`), one continuous take
(67.1 s of speech), cut into cues at its own pauses (`ffmpeg silencedetect -38 dB / 0.35 s`).
Music: ElevenLabs `eleven_music_v2_5`, 92 s instrumental, started 1.5 s in so its lift
(music 15.0 s) lands on "Meet Canary" (film 13.5 s). ElevenLabs flow: "Canary product video (90 s)".

`src` = position in `public/audio/vo_raw.mp3`; `film` = where the cue starts in the video.
The same table drives the scene cuts, the captions and the music ducking (`src/timing.ts`).

The take's hub line (row 10, `src` 34.01–36.36) is not used: it named the hub's boards, and the film calls it the
Canary hub. The line has no pause inside it, so the whole cue is cut. The S7 headline ("Three small computers. One
coordinated hub.") carries the number, and c11 moved from 47.30 to 46.60 to close the gap.

| # | Scene | Beat | VO cue | src (s) | film (s) | Visual |
|---|---|---|---|---|---|---|
| 1 | S1 Hook 0.0–6.4 | Hook | When smoke starts in one flat, an alarm goes off. | 0.00–3.30 | 2.20 | Real smoke test: tissue lit by the air node, OLED WARNING → DANGER, real buzzer |
| 2 | S2 Problem 6.4–12.6 | Problem | But it can't tell anyone where it started, how fast it's spreading, or who's still inside. | 3.80–8.82 | 6.70 | Building section, one flat red; three questions appear |
| 3 | S3 Brand 12.6–20.8 | Solution | Meet Canary. | 9.30–10.27 | 13.50 | Canary lockup: the shield settles, the bird lands, the wordmark wipes in; music lift |
| 4 | | | Like the canary miners once carried, it warns early — then helps get everyone out. | 10.66–15.68 | 15.00 | Shield-shaped warning pulses; the steps Detect → Alert → Evacuate → Account for everyone |
| 5 | S4 System 20.8–27.0 | How | Sensors in every flat. | 16.05–17.61 | 21.10 | Poster-1 flow: nodes in the building light up |
| 6 | | | A hub inside the building. And everyone kept in the loop. | 17.92–21.21 | 23.00 | MQTT packets to the Canary hub (three roles), then to phone + console |
| 7 | S5 Air node 27.0–36.4 | How | Each air node tracks carbon monoxide, gas, smoke and presence, and sounds its own alarm, even offline. | 21.54–28.00 | 27.60 | CAD → enclosure photo; ZE03-CO, MQ-5, PMS5003T, LD2410; OLED WARNING photo |
| 8 | S6 Water node 36.4–43.6 | How | The water node shuts the valve the moment it's wet. | 28.36–30.84 | 37.00 | CAD → photo; probe → ESP32-C3 → relay → valve |
| 9 | | | It stays shut until it's dry and reset. | 31.17–33.65 | 40.00 | "The valve stays closed." latching |
| 10 | S7 Hub 43.6–50.6 | How | *(cut: no voice-over)* | — | — | "Three small computers. One coordinated hub."; canary3 / canary2 / canary1 roles land at 44.10 |
| 11 | | | If one fails, the others take over. | 36.67–38.73 | 46.60 | canary3 goes offline, the floating IP moves; replicated PostgreSQL |
| 12 | S8 Local AI 50.6–56.8 | How | A local AI drafts each incident brief, and a verifier checks every number. | 39.06–43.54 | 51.10 | facts → Hailo-10H LLM → verifier; brief with checked numbers |
| 13 | S9 Dispatch 56.8–63.6 | Proof | Dispatchers see the source, how it's spreading, and who to reach first. | 43.88–47.56 | 58.40 | Real console: incident arrives; source, spread, rescue queue |
| 14 | S10 Resident 63.6–69.2 | Proof | Residents get evacuation steps that avoid the danger. | 47.87–50.72 | 64.60 | Real app: EVACUATE screen, then the route with "Avoid: Kitchen". The take's "read aloud if needed" is cut: the app has no text-to-speech yet. |
| 15 | S11 Accounted 69.2–75.6 | Proof | One tap says "I'm safe", and the unaccounted count drops in real time. | 52.33–56.78 | 69.50 | Phone check-in + console unaccounted count dropping |
| 16 | S12 More 75.6–82.6 | Payoff | Plus replays, reports and daily air-quality digests, in English and Romanian. | 57.07–62.25 | 76.00 | Grid of real screens: replay, report, IAQ, RO, light theme, what-if |
| 17 | S13 End 82.6–90.0 | CTA | Canary. | 62.59–63.21 | 83.60 | Canary lockup, same reveal as S3, two pulses |
| 18 | | | From the first reading to the last resident, accounted for. | 63.55–67.12 | 84.80 | Tagline + advisory line |

## German (Deutsch)

`renders/canary-90s-de.mp4` (`CanaryPromoDe`) carries German captions over the English voice. No German voice was
generated: the English take came from ElevenLabs, and a German take there spends credits. The German narration is
below, ready for a German take; the caption cards read it from `project/src/captions-de.ts`. Terms follow the
website's German (`website/lib/i18n.ts`): Luftsensor, Wassersensor, Hub, WLAN, Leitstelle, Bewohner.

| # | German (caption and narration) |
|---|---|
| 1 | Wenn in einer Wohnung Rauch entsteht, geht ein Alarm los. |
| 2 | Aber er kann niemandem sagen, wo es angefangen hat, wie schnell es sich ausbreitet oder wer noch drinnen ist. |
| 3 | Das ist Canary. |
| 4 | Wie einst der Kanarienvogel im Bergwerk warnt Canary früh – und hilft dann, alle hinauszubringen. |
| 5 | Sensoren in jeder Wohnung. |
| 6 | Ein Hub im Gebäude. Und alle bleiben auf dem Laufenden. |
| 7 | Jeder Luftsensor überwacht Kohlenmonoxid, Gas, Rauch und Anwesenheit und schlägt selbst Alarm, auch ohne WLAN. |
| 8 | Bei Nässe schließt der Wassersensor sofort das Ventil. |
| 9 | Es bleibt zu, bis alles trocken ist und jemand es zurücksetzt. |
| 11 | Fällt einer aus, übernehmen die anderen. |
| 12 | Eine lokale KI entwirft zu jedem Vorfall einen Bericht, und ein Prüfprogramm kontrolliert jede Zahl. |
| 13 | Die Leitstelle sieht die Quelle, die Ausbreitung und wen sie zuerst erreichen muss. |
| 14 | Die Bewohner bekommen Evakuierungsschritte, die an der Gefahr vorbeiführen. |
| 15 | Ein Tippen meldet „Ich bin in Sicherheit“, und die Zahl der Bewohner ohne Rückmeldung sinkt in Echtzeit. |
| 16 | Dazu Wiedergaben, Berichte und tägliche Übersichten zur Luftqualität, auf Englisch und Rumänisch. |
| 17 | Canary. (no caption: the end card shows the lockup) |
| 18 | Vom ersten Messwert bis zum letzten Bewohner: niemand wird vergessen. |
