# Shot log: footage/booth_smoke_test.mp4

All times are source seconds. Sharpness and motion use the same metrics as the overhead log: `blurdetect` at 640 px (about 4.7-5.2 is sharp, 6.5 or more is soft) and YDIF (below 1 is static, 8 or more is a move).

## Technical

- 1920x1080, H.264 High, 30 fps CFR (1842 frames), bt709. AAC stereo 48 kHz. 61.4 s.
- This is an already edited piece:
  - Burned-in title "Siguranța este prioritatea noastră" from 0 to 2.6 s.
  - "CANARY" end card fades in from about 58.8 s and is a full black card from 59.97 s.
  - Scene changes detected at 1.97, 2.60, 5.77, 12.07 and 59.97 s.
- The earlier edit holds one frame every 19 frames (0.63 s): 49 exact repeats plus near-repeats. It then skips one frame about 9-13 frames later: the frame difference jumps to about 1.8x there in 58 of 77 cycles, a pattern the overhead file does not have. The timeline is still real time (the beeps keep their 2.50 s period), but pans show a slight hold-and-jump judder. The judder is baked in, so the clips are straight cuts that keep it. Dropping the held frames would leave the skips and make the clips run about 5% fast.
- Audio is digital silence from 0 to 20.6 s (muted in the edit).
- Contact sheets: `contact_smoke_*.png` (1 fps). Detail sheets: `detail_smoke_*.png`.

## Shots

| Time (s) | What happens | Framing | Sharpness | Shake | OLED legible? |
|---|---|---|---|---|---|
| 0.0-2.6 | Fire extinguisher and floor under the burned-in title text. **Avoid.** | | Soft | Fast handheld | n/a |
| 2.6-5.8 | Quick move past the table. White air node on the table (OLED on, normal readings) at 3.5-4.8. | Medium | Motion blur (6-9) | Strong | No |
| 5.8-10.3 | Pan right across the poster wall: "Aerul din încăpere, monitorizat continuu.", "Siguranța clădirii, într-un singur sistem.", black air node on its stand, "Detectează apa. Închide alimentarea.", "De la detecție la răspuns.". Ends on the white water node. | Wide, eye level | Fair (5.1-5.7), with horizontal motion smear | Continuous pan (YDIF 8-16) | n/a |
| 10.3-11.7 | White water node (vented lid, red LED) close on the table. | Medium close-up | Soft (6.2-6.7) | Moderate | n/a |
| 11.7-12.4 | Whip pan. | | Blurred | Strong | |
| 12.4-16.5 | Hub poster "3 Raspberry Pi. Un hub coordonat.", then the air-node and water-node breadboards with "Fiecare componentă, la locul ei.". | Medium/wide, high angle | Fair (5.0-6.7) | Moving (YDIF 8-18) | n/a |
| 16.5-19.5 | Black air node on its stand, OLED showing normal readings. | Medium | Soft (6.5-8) | Moving | Partly |
| 19.5-20.5 | Overhead of the table: black node top left, water node, posters, breadboards. Hands enter with a tissue and a lighter. | High-angle wide | Sharp (5.2-5.4) | Steady | OLED small, normal |
| **20.6-23.0** | **Lighter lit and held to the tissue directly under the air node.** | High-angle wide | Sharp (5.0-5.2) | Steady (YDIF 1.5-3) | n/a |
| 23.0-24.6 | Tissue edge catches, small flame. | Same | Sharp | Steady | |
| 24.6-30.0 | Tissue handled, lighter flicked again, no flame. | Same | Sharp | Steady | |
| 30.5-35.5 | Second ignition: lighter flame held to the tissue. | Same | Sharp | Steady | |
| 36-41 | Tissue held, starts to burn. **39.42: buzzer starts.** The OLED alarm is visible but small at the top left. | Same | Sharp | Steady | Barely |
| **41.0-44.5** | **Tissue burning with visible flame under the node.** OLED blinking at the top of frame. | High-angle wide | Sharp (4.7-4.9) | Steady (YDIF 1-2) | DANGER barely readable (small) |
| 44.5-45.9 | Camera tilts up: flame directly below the node (best at 44.87). | Wide to medium | Moderate | Tilt | Inverted at 44.9 |
| **45.9-48.6** | **Close-up of the black node: DANGER blinking.** | Medium close-up | Soft (7-9 on the OLED crop) | Handheld drift | DANGER headline legible in the dark phase (46.23-46.77, 47.40-47.67, 48.30-48.57). Sub-lines not legible. |
| 48.7-49.3 | Tilt down. | | Blurred | | |
| 49.3-55.5 | Charred, smouldering tissue held under the hub poster. Smoke is only faintly visible. Node OLED at the top. | High-angle wide | Sharp (4.8) | Steady (YDIF 1-4) | No |
| 55.7-58.8 | Tilt up to the node OLED, out of focus (7.6-11.5). DANGER only partly readable at 58.25-58.5. | Close-up | Blurry | Handheld | Poor |
| 58.8-61.4 | "CANARY" end card over the OLED, then black. **Avoid.** | | | | |

## Key moments

- 6.73: two posters plus the black node, readable titles (C02 poster).
- 22.13: lighter flame touching the tissue, node directly above (C05 poster).
- 44.87: flame on the tissue right under the node, OLED inverted, alarm on (C06 poster).
- 48.37: sharpest legible DANGER close-up on the black node (C07 poster).
- Smoke itself barely registers on camera. The flame and smouldering tissue under the node carry the "smoke reaches the sensor" beat.

## Audio

- **Buzzer audible: yes, and cleaner than in the overhead file.** Beeps at 39.42, 41.92, 44.41, 46.91, 49.42, 51.92, 54.42, 56.91 and 59.41 s, every 2.5 s, about -30 dBFS RMS. Each is a clean 500 ms tone at 2.67 kHz (harmonics 5.33, 8.0 and 10.67 kHz) with about 0.25 s of ring-down and no crackle. The 51.92 beep is broken into two fragments.
- Cleanest: 39.42 s. Exported as `media/sfx/buzzer_beep_pm_alarm.wav` from 39.32-40.62 s.
- Room/crowd noise from 20.6 s: low. Median -67 dBFS (10 ms RMS), p90 -61, p99 -42 (lighter flicks and handling clicks). No speech: the speech band never goes above -44 dBFS.
- Spectrogram: `audio_spectrogram_smoke_test_0-61s.png`.

## Problems

- Both OLED close-ups (45.9-48.6 and 55.7-58.8) are soft. Only the "DANGER" headline reads, and only in the non-inverted half of each blink.
- The booth pan (5.8-10.3) has horizontal motion smear. Poster titles are readable, body text is not.
- Burned-in titles at both ends.
- The hold-and-skip judder described above is baked into the clips. It is most visible on pans.
