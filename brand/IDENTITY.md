# Canary brand identity

This file describes the brand as the presentation website expresses it. Sources:

- the site in [`website/`](../website/), mainly the copy in [`website/lib/i18n.ts`](../website/lib/i18n.ts) and the facts in [`website/lib/site.ts`](../website/lib/site.ts);
- the logo kit in this folder ([`README.md`](README.md)).

If the site and this file disagree, the site is right and this file needs an update. For tokens, components and motion values, see [`DESIGN.md`](DESIGN.md).

## What Canary is

Canary is two small sensors for apartment blocks:

- the **air sensor** sounds its own alarm for carbon monoxide, combustible gas and smoke, and notices presence;
- the **water sensor** finds a leak on the floor and shuts the water.

Each sensor acts on its own. Both report to a small **hub** inside the building, so the whole building knows. Both sensors are working prototypes. The site asks building owners for a pilot.

## Audience

| Who | Why they visit | What they need from the page |
| --- | --- | --- |
| HOA boards and building managers (RO: *asociație de proprietari*; DE: *Eigentümergemeinschaft*) | They decide on, and pay for, building-wide safety equipment. | Enough proof to request a pilot. |
| Residents of multi-unit buildings | They influence the vote and live with the sensors. | What the sensors do in their flat, and that they work without Wi-Fi. |

The page succeeds when a board member presses **Request a pilot**.

## The promise, in one line

> Early warning for every flat in the block.

This is the hero title. In Romanian: "Avertizare timpurie pentru fiecare apartament din bloc." In German: "Frühwarnung für jede Wohnung im Haus."

## Positioning

The site makes one comparison and builds everything on it:

> A detector warns the room it hangs in. Everyone else finds out from the smoke.
>
> Canary warns the building.

| Without Canary | With Canary | Where the site says it |
| --- | --- | --- |
| A detector warns the room it hangs in. | The sensor warns the room, and the hub tells the whole building. | "Why" section, "Bigger than one room." |
| A leak runs until someone finds it ("Without automatic shutoff"). | The water sensor closes the valve after 1 second of steady wet readings and keeps it closed until the floor is dry and someone confirms a reset. | Water story, savings |
| Each flat finds out on its own. | Detect, Alert, Evacuate, Find who’s missing: four steps for the whole building. | "Bigger than one room." |

Two more points hold the position:

- **Local first.** Each sensor decides and sounds its own alarm. The hub, the Wi-Fi and the internet are not needed for the alarm itself ("No Wi-Fi? Still loud.").
- **Advisory, not certified.** The footer carries this line in every language: "Advisory monitoring & warning prototype. Does not replace certified life-safety alarms or emergency services."

Not decided yet: price, contact address for pilot requests, production domain.

## Personality

| Trait | This | Not that |
| --- | --- | --- |
| Plain-spoken | Says what happens, in everyday words: "Finds the leak. Shuts the water." | Jargon or marketing adjectives. Part numbers stay in the spec table. |
| Honest | Shows its own recorded readings and cites every public number. Says what it assumes and what it doesn't know. | Hype, guarantees, invented customers, numbers without a source. |
| Calm | Waits to be sure, then acts: "Sure before it sounds." Explains a hazard without fear. | Alarmist copy, red everywhere, urgency tricks. |
| Building-minded | Talks about the block, the neighbours and the hub: "Canary warns the building." | A gadget for one room or one person. |

## Voice and tone

Every "Do" below is quoted from the site. Every "Don't" was written for this guide as a counter-example; it is not site copy.

### 1. Short sentences. Titles end with a full stop.

Section headlines and story captions end with a period. Buttons, tabs, nav links and list-item titles do not ("Request a pilot", "Watch the film", "Alarm built in").

- Do: "Tested with real smoke."
- Do: "Stays shut."
- Do (RO): "Rămâne închisă."
- Don't (written for this guide): "Industry-Leading Leak Protection For Your Building"

### 2. Say what it does, not what it is.

Name the effect first. The part number goes in the specs or in the "Look inside" view.

- Do: "A laser counts smoke and dust particles in the air. It also measures temperature and humidity."
- Do: "A 24 GHz radar notices a person in the room, even one sitting still. It never identifies who."
- Don't (written for this guide): "Equipped with a PMS5003T optical particulate sensor for advanced air-quality monitoring."

### 3. Give exact numbers, with units, from a source.

Firmware facts and recorded tests are stated as they are. Public figures carry a footnote. Estimates say they are estimates.

- Do: "A dedicated cell measures the gas you can’t smell. It warns at 50 ppm and sounds the alarm at 100."
- Do: "A hazard must hold for 3 seconds before the buzzer sounds, so one puff of burnt toast doesn’t wake the block. It stops after 30 seconds of clean air."
- Do: "Estimate at {n} litres a minute, a published flow rate." (`{n}` is filled with the flow rate, followed by a footnote.)
- Don't (written for this guide): "Detects gas leaks instantly and saves thousands on repairs."

### 4. Name the limit in the same breath.

- Do: "Whether the valve stays shut during a power cut depends on the valve model you fit."
- Do: "With Canary, the leak is confirmed in 1 second. We assume the valve takes 15 more to close."
- Do: "Product film, in English, with captions."
- Don't (written for this guide): "Works in every situation, even without power."

### 5. Say how we tested, as "we".

- Do: "We burned a tissue under the sensor, in a room already at warning level. The alarm sounded 4 seconds after the smoke reached it."
- Do: "Seven minutes of cooking. The sensor stayed calm, with no false alarm."
- Do: "These are the sensor’s own readings, recorded during our tests."
- Don't (written for this guide): "Lab-proven to stop false alarms."

### 6. Never claim certification, guaranteed detection or guaranteed savings.

The advisory line sits in the footer, in the page's language:

- EN: "Advisory monitoring & warning prototype. Does not replace certified life-safety alarms or emergency services."
- RO: "Prototip de monitorizare și avertizare, cu rol consultativ. Nu înlocuiește alarmele certificate și nici serviciile de urgență."
- DE: "Prototyp zur Überwachung und Warnung mit Hinweischarakter. Ersetzt weder zertifizierte Melder noch Feuerwehr und Rettungsdienst."

### 7. Talk to the reader. Match the language's register.

- EN uses "you": "Any colour you like."
- RO uses the informal *tu*: "Adu Canary în blocul tău." / "Spune-ne despre clădirea ta."
- DE uses the formal *Sie*: "Holen Sie Canary in Ihr Haus." / "Wählen Sie ein Leck und wie lange es läuft, bis jemand es bemerkt."

### 8. Translate the idea, not the words.

Headlines are rewritten in each language so they stay short and keep their rhythm.

| EN | RO | DE |
| --- | --- | --- |
| "No Wi-Fi? Still loud." | "Fără Wi-Fi? Sună oricum." | "Kein WLAN? Trotzdem laut." |
| "Sure before it sounds." | "Sigur, înainte să sune." | "Erst sicher, dann laut." |
| "Canary warns the building." | "Canary avertizează tot blocul." | "Canary warnt das ganze Haus." |

### 9. English is British English.

Use "colour", "litres", "flat", "cooker", "favourites". Numbers are formatted for `en-GB`, `ro-RO` and `de-DE`.

## Product names

| Thing | Write | In a sentence | RO | DE | Don't write |
| --- | --- | --- | --- | --- | --- |
| The brand | Canary | Canary | Canary | Canary | CANARY (except in the logo), canary, Canary™ |
| Air sensor | Air sensor | the air sensor | Senzorul de aer | Luftsensor | air node, Canary Air, device |
| Water sensor | Water sensor | the water sensor | Senzorul de apă | Wassersensor | water node, leak detector |
| Hub | the hub; the Canary hub; the building's hub | the hub | hubul | der Hub | gateway, base station |
| Resident app | Resident app | the resident app | Aplicația pentru locatari | Bewohner-App | |
| Operations console | Operations console | the operations console | Consola de operațiuni | Betriebskonsole | |
| Colour name | Canary yellow | | Galben Canary | Kanariengelb | |
| Wireless network | Wi-Fi | Wi-Fi | Wi-Fi | WLAN | WiFi, wifi |

Notes:

- "Node" is the engineering word in the code and firmware. Visitors read "sensor".
- "Detector" means an ordinary single-room detector, or the household gas detector the air sensor can take as an input. Canary's own devices are "sensors".
- Model numbers (ESP32-S3, ZE03-CO, MQ-5, PMS5003T, HLK-LD2410) appear only in the specs table and the "Look inside" view.
- The German terms (Luftsensor, Wassersensor, Hub, WLAN, Leitstelle, Warnschwelle) are fixed in a comment at the top of the `de` dictionary in `i18n.ts`.

## Logo

The logo is a yellow canary in flight crossing a house-roofed shield, with the wordmark CANARY to its right. Full construction, file list and rebuild steps: [`README.md`](README.md).

### Which file for which ground

| Ground | Lockup | Mark only |
| --- | --- | --- |
| Light (paper, mist, white) | `lockup-light.svg` (outline and wordmark `#16181e`) | `mark-light.svg` |
| Dark (night, black) | `lockup-dark.svg` (outline and wordmark `#ffffff`) | `mark-dark.svg` |
| One colour only | `lockup-mono.svg` (`currentColor`) | `mark-mono.svg` |
| Under 24 px tall | | `favicon.svg` (small-size mark), down to 16 px |
| App icon, store icon | | `app-icon.svg`, `png/app-icon-1024.png` |

On the website, the logo is inline (`website/components/ui/Logo.tsx`). The bird is filled with `var(--color-canary)`. The shield and the wordmark use `currentColor`, so they follow the text colour: ink on paper, snow on night. The nav and the footer show it 32 px tall (`h-8`).

### Clear space and minimum sizes

Let **x** be the cap height of the wordmark: 29% of the logo's height. Keep at least **x** of empty space on every side. A lockup 32 px tall needs about 9 px all round. The SVGs have tight viewBoxes with no padding, so add the clear space yourself.

| Use | Minimum |
| --- | --- |
| Lockup, on screen | 24 px tall (about 72 px wide) |
| Lockup, in print | 25 mm wide |
| Full mark, on screen | 24 px tall |
| Below that | The small-size mark (`favicon.svg`), down to 16 px |

### Don'ts

From `brand/README.md` and the site's CSS:

- Don't edit the SVGs or PNGs by hand. Change `scripts/geometry.mjs` and rebuild.
- Don't recolour the bird. It is always canary yellow `#f2c417`, except in the mono files.
- Don't darken the bird to get more contrast on a light ground. The ink outline and wordmark carry the logo there. If you need one dark colour, use the mono files.
- Don't go below the minimum sizes. Switch to the small-size mark instead.
- Don't put anything inside the clear space.
- Don't retype the wordmark. It is Montserrat at a custom weight (about 631), outlined into paths so its stems match the shield stroke. Use the files.
- Don't animate the whole logo. On the site only the bird moves: it hops when its link is hovered or focused, and the shield and wordmark stay put. Under reduced motion it doesn't move at all.

## Colour roles

Values and tokens are in [`DESIGN.md`](DESIGN.md#colour-tokens).

| Role | Colour | Rule |
| --- | --- | --- |
| Brand and action | Canary yellow `#f2c417` | The bird, the "Request a pilot" pill, the lit steps of the water chain, the "With Canary" bar, the icons in the offline story. Text and icons on canary are ink. Never use canary as text on a light ground (1.6:1). |
| Text and outline | Ink `#16181e`, secondary ink `#60636a` | Ink for headlines and key text; secondary ink for leads, labels and notes. |
| Grounds | Paper `#f9fafb`, mist `#eff1f4`, night `#0b0c10` | Paper is the page. Mist sits behind the scroll stories, the film and the colour picker. Night carries the fire figures, the offline story, the system, the call to action and the footer. |
| Text on night | Snow `#f2f3f5`, secondary snow `#a1a5ab` | |
| Focus | Deep canary `#9d7200` on light grounds, canary on night | Focus ring and text caret. |
| Device states | Calm, warning, alarm | Always paired with a word. Colour alone never carries a state. |
| Enclosure colours | Six PLA swatches | Product colours only, never UI colours. |

## Typography

- **Inter** for all site text, self-hosted through `next/font`, with the optical-size axis on. Weights: 400 for body, 500 for labels and controls, 600 for headlines and the pill.
- **Montserrat** only inside the logo, outlined. It is never set as live text.
- Large type is tight (negative tracking), and gets tighter as it gets bigger.
- Numbers that change or line up use tabular figures (`.tnum`).

Scale and values: [`DESIGN.md`](DESIGN.md#type-scale).

## Imagery

The site shows only real things, or models of real things. Each kind of image has a rule.

| Kind | What it is on the site | Rule |
| --- | --- | --- |
| Real hardware | Team photos of the air and water prototypes (`website/public/media/air-photo.webp`, `water-photo.webp`). They are the fallback wherever 3D is not available. | Photos are sourced, not generated. Shown with `mix-blend-mode: multiply` on light grounds so the white backdrop disappears. When a photo replaces 3D, a line says so: "3D view unavailable on this device. Showing a photo of the real prototype." |
| Recorded test data | Air-sensor recordings at 1 sample a second, firmware 1.1.0: smoke and cooking on 28 October 2026, natural gas on 1 November 2026 (`website/data/recordings.json`). | Plot the sensor's own values. Each run keeps its own vertical scale, and two units never share an axis. The gas sensor's value is a raw reading with no unit, never ppm. The readings are also available as a table. |
| Product renders | Live 3D models of both enclosures and their parts. They can be turned, opened and recoloured. | The parts shown are the real components, named with their model numbers. Recolour only with the six PLA swatches. Neutral tone mapping keeps the base colours true. |
| Software screens | Real resident-app and operations-console screenshots, captioned "during a simulated gas alarm". | Say "simulated" when the incident was. If a screenshot is not in the page's language, say so (the German page does). |
| Film | The 90-second product film and its muted preview loop. | English with captions, and the caption says so. |

The site's still images are product photos and software screenshots only. It uses no stock photography.

## Motion character

Calm, physical, purposeful. Things settle into place; they don't bounce.

- **Assembly, not decoration.** The scroll stories take each sensor apart and put it back together, part by part, along a curved path. Motion explains how the object is built.
- **Words arrive, then rest.** Key sentences rise out of a blur, word by word, once. Figures count up to their real value.
- **Fast where it is frequent.** Buttons, tabs and swatches respond in 100 to 150 ms, and buttons and swatches shrink slightly when pressed. Big motion happens once per visit, or only when the visitor scrolls.
- **One playful moment.** The bird in the logo hops when you point at it.
- **Reduced motion is a full design, not a broken one.** Everything shows its finished state, with short fades.

Values: [`DESIGN.md`](DESIGN.md#motion).

## Words we use, words we avoid

The "Instead of" column below, and the "Don't write" column under [Product names](#product-names), were written for this guide. They are not site copy.

| Use | Instead of | Why |
| --- | --- | --- |
| block, building, flat | unit, property, premises | The audience lives in and runs apartment blocks. |
| sensor | node, device, gadget | "Node" is engineering language. |
| warns; the alarm sounds | notifies, triggers an event | Describe what a person hears and sees. |
| shuts the water; stays shut | protects your home | Say the action, not the benefit. |
| hub | gateway, cloud, platform | The hub is a box inside the building. |
| prototype; working prototype | product launch, solution | That is the stage. |
| pilot; request a pilot | buy, sign up | That is the offer. No price is set. |
| estimate | savings guaranteed | The leak calculator is an estimate, driven by the visitor. |
| recorded; readings; tested | lab-proven, certified | The evidence is our own test recordings. |
| homeowners’ association | customers, clients | No customers exist yet. |
| Wi-Fi | WiFi, wifi | Spelling (DE: WLAN). |

Words the English copy avoids entirely:

- smart, IoT, AI-powered (AI appears only in a part name, "AI HAT+ 2", in the specs);
- guarantee, guaranteed, never fails, 100%;
- certified, compliant, approved (as a claim about Canary; "certified" appears only in the advisory line, which says Canary does not replace certified alarms);
- revolutionary, cutting-edge, seamless, state-of-the-art, peace of mind;
- life-saving, protects;
- trusted by, customers, testimonials.
