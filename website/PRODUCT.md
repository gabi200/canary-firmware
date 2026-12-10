# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Delegated (owner, 2026-12-10: "Nuxt with framer motion … if you think next js is better
… we can also use that"). Chosen: Next.js 16 App Router as a static export (`output:
'export'`), Motion (`motion/react`) for scroll and UI motion, three.js through React Three
Fiber + drei for the 3D sensors. Reason: Motion is React-first, R3F/drei is the most mature
3D stack for scroll-driven scenes, and a static export runs on any host and offline at a
booth. Fonts and media are self-hosted.

## Users

Confirmed by the owner, 2026-12-10:

1. **HOA boards and building managers** (Romanian *asociație de proprietari*). They decide
   and pay for building-wide safety equipment (in new buildings, the developer). They
   visit the site to judge whether Canary is worth piloting in their block.
2. Residents of multi-unit buildings, who influence the HOA vote and live with the devices.

The page succeeds when a board member requests a pilot.

## Product Purpose

Canary is a building-safety prototype for multi-unit residential buildings: small sensor
nodes in each flat, a hub inside the building, and people kept in the loop. It drives one
path: **detection → alert → evacuation → everyone accounted for.**

This website presents the two sensor nodes:

- **Air node** (ESP32-S3): carbon monoxide (ZE03-CO, ppm), combustible gas (MQ-5, raw ADC
  count, not ppm), smoke/particulates plus temperature and humidity (Plantower PMS5003T),
  and presence (HLK-LD2410 24 GHz radar). OLED with live readings, RGB LED and buzzer.
  Alarms locally without Wi-Fi.
- **Water node** (ESP32-C3): resistive floor probe, relay-driven valve shutoff that latches
  closed, buzzer. Works without Wi-Fi.

## Positioning

- Ordinary detectors (60–140 lei at Altex/Datafox) sound in one room only. Canary tells
  the building: the hub sees every node, so an incident is located, followed and closed
  with everyone accounted for.
- The water node does not just beep: it closes the supply and keeps it closed until the
  probe is dry and someone resets it.
- Local-first: each node alarms on its own; the hub, Wi-Fi and the internet are optional
  for the alarm itself.

## Operating Context

- Competition prototype (stage confirmed 2026-11-10). Shown with simulators and a few real
  ESP32 sensors; not validated on a physical Pi with the real sensors.
- Enclosures are 3D-printed PLA. **Any PLA colour can be printed to order** (owner,
  2026-12-10). Photos show cold-white units; the booth also had a black air node.
- CAD exists as SolidWorks assemblies (`cad/*.SLDASM`) that cannot be opened on the web;
  the site models the enclosures from the CAD screenshots and product photos.
- The hub (three Raspberry Pi 5 boards) runs the incident engine, the operations console
  and the resident app; it is out of the site's main scope but may be shown as context.

## Capabilities and Constraints

- **Bilingual: English and Romanian, with a switch** (owner, 2026-12-10). Romanian uses
  full diacritics (ă, â, î, ș, ț).
- Advisory system only. Detection thresholds are illustrative engineering defaults, not
  certified life-safety setpoints. Nothing may read as a certified alarm or a guarantee.
  The page carries the line: "Advisory monitoring & warning prototype. Does not replace
  certified life-safety alarms or emergency services."
- The MQ-5 value is a raw 12-bit ADC count, never ppm; two units never share a chart axis.
- Firmware facts usable as claims: air alarm needs a hazard to hold 3 s before it sounds
  (`ALARM_TRIGGER_HOLD_MS = 3000`) and 30 s of clear air before it stops
  (`ALARM_CLEAR_HOLD_MS = 30000`); default thresholds CO 50/100 ppm, PM2.5 35/150 µg/m³,
  PM10 100/250 µg/m³, gas 1200/1760 ADC (warning/danger). Water node samples every 50 ms
  and closes the valve after 1 s of stable wet reading (default debounce 1000 ms); the
  valve stays closed until a stable dry state plus an authenticated reset.
- Whether a valve stays closed through a power cut depends on the valve type chosen.
- No price has been set. The site shows no price.
- Pilot requests go to a contact address the owner has not supplied yet.

## Brand Commitments

- Name: **Canary**, wordmark with a yellow dot (`#f2c417`).
- Look pinned by the owner for this site, 2026-12-10: "apple design stuff with maybe scroll
  animations that show the product … firstly I want the hero section to have someway a
  title, then to show the products". Also requested: 3D from the CAD, a colour picker that
  recolours the sensors, and a scroll scene where the parts float apart and then close
  into the finished sensor.
- Shared hazard vocabulary with the console and app: normal / warning / alarm (danger) /
  evacuation; green / amber / red keep their meaning.

## Evidence on Hand

- Real air-node recordings at 1 sample/s, firmware 1.1.0 (`air_sensor/recordings/`):
  - Smoke, 2026-10-28: PM2.5 rose from 44 to 244 µg/m³ in about 2 s once smoke reached
    the node; the buzzer was sounding 4 s after the first rise (3 s hold by design); peak
    PM2.5 1,689 µg/m³, PM10 3,139 µg/m³.
  - Cooking, 2026-10-28: about 7 min of cooking, PM2.5 peaked at 20 µg/m³ (warning 35);
    no alarm.
  - Natural gas, 2026-11-01: MQ-5 rose from ~414 to 1,331 ADC; warning at 1,200 for 32 s.
  - Aerosol, 2026-11-01: the node restarted mid-test (warm-up); not used as evidence.
- Booth footage and shot logs (`docs/prezentare/video/source/`): OLED WARNING → DANGER,
  buzzer every 2.5 s.
- Product photos, CAD screenshots, posters (`docs/prezentare/video/source/`), real web
  console and mobile app captures (`docs/prezentare/video/project/public/captures/`).
- Public statistics the team cites: IGSU 2025 (Romania) home fires, deaths and injuries
  (deck "Think like a designer"); detector prices from Altex and Datafox. Every public
  number on the site carries its source.

There are no customers, deployments, testimonials, certifications or field results. The
site must not invent any. Savings are shown only as an estimate the visitor drives with
their own inputs, labelled as an estimate, next to cited public figures.

## Product Principles

1. **Prove with real readings.** Charts come from recorded sensor data, firmware facts or
   cited public sources; illustrative or estimated figures say so on their face.
2. **The building, not the room.** Canary's difference is the whole-building picture;
   every section should point back to it.
3. **Advisory, not certified.** Never imply certification, guaranteed detection or
   guaranteed savings.
4. **Show the object.** The two sensors are the heroes; let them be seen, opened and
   recoloured.

## Accessibility & Inclusion

- English and Romanian.
- Hazard colours always paired with words or shape, never colour alone.
- Respect reduced motion: scroll scenes degrade to static assembled products with fades.
