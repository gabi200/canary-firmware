# Shot log: footage/booth_overhead.mov

All times are source seconds. Sharpness is the ffmpeg `blurdetect` score at 640 px wide (lower is sharper: about 4.7-5.2 is sharp, 6.5 or more is soft). Motion is the mean frame-to-frame luma difference (`signalstats` YDIF): below 1 is near-static, 2-4 is handheld drift, 8 or more is a deliberate move or a pan.

## Technical

- 1024x576, H.264 Baseline, bt709. AAC stereo 44.1 kHz. 91.71 s.
- The 600/19 fps (31.58) in the brief is only the timestamp grid. The file has 2751 frames, which is 30.00 fps on average. Timestamps step by 19 ticks (1/600 s), with a 38-tick gap every 20th frame (145 gaps). Motion across a gap is 1.03x normal, and frame differences show no skip anywhere in the 20-frame cycle, so no frame is missing: the content is uniform 30 fps. Clips were therefore retimed 1:1 to 30 fps CFR, with no duplicated or dropped frames. A plain `fps=30` would have produced 145 duplicates and 145 drops.
- Contact sheets: `contact_overhead_*.png` (1 fps). Detail sheets: `detail_overhead_*.png`.

## Shots

| Time (s) | What happens | Framing | Sharpness | Shake | OLED legible? |
|---|---|---|---|---|---|
| 0.0-3.6 | Wide overhead of the booth table: posters ("Siguranța clădirii, într-un singur sistem.", "Detectează apa. Închide alimentarea.", "Fiecare componentă, la locul ei.", Raspberry Pi hub sheet), black air node on its acrylic stand (OLED on, normal readings), white water node (vents, red LED), air-node and water-node breadboards. | High-angle wide | Sharp (4.7-4.9) | Gentle handheld drift (YDIF 2-8) | No, too small |
| 3.75-4.75 | A hand holding an aerosol can enters bottom right, then leaves. | Same | Sharp | Mild drift | No |
| 6.5-8.3 | The hand shows the aerosol can (green/black spray) to camera. The node with its OLED is visible at the top. | High-angle wide | Sharp (4.8-4.9) | Steady (YDIF 1-3) | No |
| 8.3-10.5 | The can moves up toward the node. The camera tilts and pushes in on the black air node. | Wide to medium | Softening | Moderate move (YDIF 5-9) | No |
| 10.5-14.0 | Medium close-up of the black air node from below. OLED: "WARNING / Smoke or dust (PM) / PM2.5 … PM10 … / Alarm if it rises". At 13.25-13.9 the can comes in bottom right and is sprayed under the node. | Medium close-up | Soft focus (6.6-7.0) | Steady (YDIF 1-3) | WARNING headline yes; sub-lines readable at full size but soft |
| **14.03** | **OLED flips WARNING to DANGER.** The inverted blink starts at 14.27 (alert area inverts every 500 ms while sounding). | | | | |
| 14.0-28.5 | Hold on the black node in DANGER: "DANGER / Smoke or dust (PM) / PM2.5 … PM10 … / Alarm sounding". | Medium close-up | Soft (6.7-7.0) | Very steady (YDIF 0.6-1.3) | Headline yes in the dark phase. Sub-lines readable but soft. Washed out in the inverted (cyan) phase. |
| 28.5-30.5 | Whip pan down to the table. | | Motion blur (11) | Strong | No |
| 30.5-34.0 | White air node on the wooden table at eye level. Focus hunts (30-33). | Medium, low angle | Soft, sharp by 34 | Small | Partial |
| 34.0-91.7 | Static hold on the white air node in DANGER, blinking. Dark phase reads "WiFi -39dBm  Hub OK / DANGER / Smoke or dust (PM) / PM2.5 767 PM10 1118 / Alarm sounding" (at 39.0). The PM values fall over time: 701/991 at 39.8, 673/753 at 40.9, about 508/641 at 43.8. WiFi reads -39 to -43 dBm. Small reframe at 65-66. | Medium, eye level | Sharp (5.0-5.4) | Near-static (YDIF 0.3-0.6) | Fully legible in the dark phase (about 0.5 s of every 1 s): 38.67-39.14, 39.52-40.03, 40.69-41.20, 41.58-42.09, 42.75-42.97, 43.61-44.0 … |

## Key moments

- 0.0-3.5: best wide establishing shot of posters plus hardware (used as C01).
- 7.28: hand presenting the aerosol can, with the node in frame (C03 poster).
- 13.25-13.9: can sprayed under the node. 14.03: WARNING to DANGER (C04).
- 14.98: sharpest legible DANGER frame on the black node (C04 poster).
- 40.95: sharpest fully legible DANGER on the white node (C08 poster).

## Audio

- **Buzzer audible: yes.** The tone is 2.67 kHz with harmonics at 5.33, 8.0 and 10.67 kHz. Beeps repeat every 2.5 s from 13.64 s to the end (about 31 beeps), at about -25 dBFS RMS. This matches the firmware particulate pattern (500 ms on, 2000 ms off). In this recording each tone lasts 0.6-0.8 s and ends in a short (about 0.2 s) broadband crackle. The crackle is absent from the smoke-test recording of the same alarm, so it is probably this phone's audio processing. For that reason the SFX was taken from booth_smoke_test.mp4.
- Speech close to the mic, probably the operator: 0-6, 27-28.5, 41.5-46.5, 63-75, 78-84 and 89.5-91.7 s. Median -35 to -48 dBFS, peaks -21 dBFS, so it is only 10-15 dB under the beeps.
- Room and crowd floor: quiet, -62 to -70 dBFS (10 ms RMS) between beeps when nobody talks. The cleanest gaps are 20.8-24.7 and 48-62 s.
- Spectrogram: `audio_spectrogram_overhead_0-91s.png`.

## Problems

- The black-node section (11-28 s) is consistently soft (focus slightly off). The upscaled 1080p version of it is soft.
- The OLED blinks (inverted every 500 ms). In the inverted phase the camera clips the cyan and the small text disappears, so only about half the frames are fully legible.
- Native 1024x576: use it as an inset. The 1080p lanczos upscales are clean but visibly soft at full bleed.
- The whip pan (28.5-30.5) and the focus hunting (30-33) are not usable.
