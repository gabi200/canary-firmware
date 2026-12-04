# Earthquake detection and precautionary gas shutoff (demo-first)

Date: 2026-12-04

## Intent

Canary should show, in a demo or pitch, that the same sensor network that detects gas, CO,
smoke and water leaks can also detect an earthquake. When it does, the hub alerts everyone
through the web console and the resident app, and shuts off the building's gas as a
precaution. No node has an accelerometer yet. This work builds everything above the sensor:
hub vocabulary and rules, simulated sensors, screens and docs. When a real accelerometer is
added to the air node later, only the firmware needs to change.

Success means one click in the Demo Director, or `toate cutremur` in the building simulator,
plays a believable earthquake from start to finish:
1. the rooms start shaking one after another;
2. one building-wide "Earthquake" incident opens;
3. phones get the alert with earthquake-specific advice;
4. the console shows how hard each room shook and that gas was shut off;
5. the incident stays open until a manager resolves it.

## Goals

- A new hazard, `seismic`, measured as peak ground acceleration (PGA) in g, reported by the
  air node as an optional status-document channel.
- Building-level detection: one node shaking is not enough to alarm. Two or more nodes are needed.
- A latched incident: a seismic incident never clears itself when readings drop. A person
  resolves it.
- A simulated gas valve on the demo air nodes. The node closes it locally on strong shaking,
  the hub sends a backup CLOSE, and the closed state shows on the console and in the app.
- Demo paths: a Demo Director scenario and a `building_sim.py` scenario.
- Web console and Flutter app support in English and Romanian: labels, safety advice and signs,
  an earthquake card on the incident, and seismic readings and gas valve state on node cards.
- Documentation: the hardware contract, the demo script, an as-built note in the architecture
  doc, and a "planned accelerometer" section in the air sensor README.

## Non-goals

- Accelerometer firmware (driver, STA/LTA trigger, mounting calibration). The README gets
  guidance only.
- Driving a real gas valve. No real hardware gets a gas-valve command in this work.
- Early warning. Canary detects shaking that is already happening. Subscribing to an official
  early-warning feed (INFP for Vrancea) is listed as future work only.
- Certified thresholds. The values are illustrative engineering defaults, like every other
  threshold in `thresholds.py`.
- Damage assessment or structural analysis.

## Anti-goals (would make this a failure even if it works)

- A single bumped or knocked node raising a building-wide earthquake alarm.
- A seismic incident that "all clears" itself a few seconds after the shaking stops.
- A remote "reopen gas" that a resident, or anyone outside the demo building, can trigger.
- Any change to how the existing hazards (gas, CO, leak, smoke) are detected or alarmed.
- Real nodes (`bld_live`) receiving a gas-valve command they don't understand.

## Constraints from the existing system

- Incidents are per `(building_id, hazard_type)` and track `distinct_device_ids` and
  `affected_zone_ids` (`backend/app/incidents/service.py`). A quake maps onto this directly.
- "Building-internal alerting is never gated on corroboration" (`detection/engine.py`,
  ARCHITECTURE §7). Seismic is a deliberate, documented exception: below, a single node can
  reach `verification`, never `alarm`. One shaking node is far more likely to have been bumped
  than to be a quake.
- The hardware adapter (`ingestion/hardware.py`) type-checks every field. New status-document
  objects must be optional. Older documents without them must keep working, and a channel
  Device row is created only once the node first reports that channel (as with `gas_detector`).
- Device commands go through `app/commands.py` with a 3 s per-node rate limit, and the per-kind
  command table is `NODE_COMMANDS` in `enums.py`.
- Demo mode only touches `bld_007`, and the demo bridge must never command real nodes from a
  demo incident (`demo_bridge.py`).
- Both languages: web `web/src/i18n.tsx`, and mobile `mobile/lib/l10n/app_en.arb` and
  `app_ro.arb` (then regenerate the localizations).

## Approaches considered

- **A. A seismic channel on the air node (chosen).** Demo air nodes report PGA in their status
  document, as a future accelerometer on the air board would. The hub gains a `seismic` hazard
  with building-level corroboration and latching, and the screens show it. A simulated gas
  valve lives on the demo air node. *Chosen because* it looks the most real on stage (the
  sensor view shows the nodes shaking) and the same plumbing serves real hardware later.
- **B. A separate seismic node kind.** Matches the advice to mount the sensor on a structural
  wall, but needs a new node kind across registration, node cards and commands, with no
  visible benefit in a pitch. Rejected for now. The air-node channel can move to its own node
  kind later, because the hub keys on `sensor_type`, not on the node kind.
- **C. A scripted Demo Director scenario only.** Cheapest, but nothing carries over to
  hardware and the sensor view stays still. Rejected.

## Design

### Vocabulary (`backend/app/enums.py`)

- `SensorType.seismic` and `HazardType.seismic`, added to `HAZARD_SENSOR_TYPES`. **Not** in
  `AUTO_EVAC_HAZARDS`: whether to evacuate after a quake is a judgment call (depends on damage),
  so the manager orders it with the existing "Order evacuation" action.
- `NODE_CHANNELS[air]` gains `("seismic", SensorType.seismic)`.
- `NODE_COMMANDS["air"]` gains `"CLOSE": "gas-valve/set"` and `"OPEN": "gas-valve/set"`.
  Command names are already per node kind, so `CLOSE` on an air node is unambiguous. This keeps
  `commands.send` unchanged: the payload is the command name (`CLOSE`/`OPEN`), and the node
  answers on `command/result` with `"command":"CLOSE"` (or `"OPEN"`), exactly as the water
  valve does. *(Builder check, my call.)* The API and UI label them "Close gas" / "Reopen gas".
- New constant `LATCHED_HAZARDS = {HazardType.seismic}`.

### Thresholds (`detection/thresholds.py`)

`SensorType.seismic: Thresholds(detection=0.05, critical=0.15, clear=0.02, units="g")`.
In plain words: 0.05 g is light shaking that everyone notices, and 0.15 g is strong shaking
that can damage weak buildings. These are illustrative defaults and are documented as such. A
node that sends its own `warn_g` / `danger_g` overrides them, as with the other channels.

### Detection rules (`detection/engine.py`)

For `seismic` only:
- **One node over detection, even critical, even with `edge_state=alarm`** →
  `verification`, severity warning, reason `seismic_single_node`. It never reaches `alarm` alone.
- **Two or more distinct devices over detection** (`ctx.distinct_devices_over >= 2`) → `alarm`.
  Severity is critical if any reading in the incident reached critical, otherwise warning.
  Reason `seismic_corroborated`.
- **Escalation (decided: yes).** A corroborated seismic incident at critical level targets
  `escalation`, not just `alarm`. `forward_chain` only climbs to the target, so the target
  itself must be `escalation` (alarm → escalation) for external partners to be notified.
  Escalation notifies the ARC, the gas distributor and, where a signed agreement exists, the
  ISU webhook, as `notify/service.py` already does for `_EXTERNAL_STATES`. The external
  notification text gets earthquake wording: peak PGA, how many nodes and rooms felt it, and
  the gas shutoff state. A warning-level corroborated quake stays at `alarm`, and the existing
  unaccounted-occupants rule still escalates it later. Seismic never auto-evacuates.
- `samples_over_threshold >= 3` from the **same** device does **not** count as corroboration
  for seismic. It does for the other hazards, but one node vibrating for a long time is still
  one node.

The rest of `evaluate()` is unchanged for every other hazard. Tests pin this.

The engine only sees the current reading's level. "Any reading reached critical" therefore
needs the incident's peak: add `peak_value` to the `Incident` (nullable float, kept as the max
of `last_value`), or pass `peak_level_critical` in `DetectionContext`. The builder picks one.

### Latching (`incidents/service.py`)

Latching starts only once the incident has reached `alarm` (any state in `ALARMED_STATES`).
From then on, for hazards in `LATCHED_HAZARDS`, readings below the clear level never increment
`clear_count` or close the incident. It ends only through the existing manual `resolve` or
`dismiss` actions. *(Builder check, my call.)*
Before `alarm`, a seismic `detection`/`verification` incident clears the normal way: three
consecutive readings below clear from the reporting device close it as `false_alarm`.
So a single bump opens a short-lived verification incident that closes itself seconds later.
It can't sit open for days and later combine with a second bump into a building-wide alarm.
A seismic reading below clear while no incident is open does nothing, and the micro-leak
trend check is skipped for seismic.

Corroboration window: because sub-alarm incidents clear within seconds, the incident's device
set already acts as a short window for the demo. The real time-window coincidence vote (for
example, 3 nodes within 2 s) is documented as what the hub should do once accelerometers
exist, and is not built now.

The false-alarm classifier, signature classifier and triangulation are skipped for seismic:
they are trained on gas, CO and smoke shapes. Triangulation is already limited to
`AUTO_EVAC_HAZARDS`. The `_assess_false_alarm` and `_classify_signature` calls must not hold a
seismic incident.

### Air status document: new optional objects (contract in `docs/HARDWARE.md`)

```json
"seismic":{"pga_g":0.004,"peak_pga_g":0.011,"state":"ok","warn_g":0.05,"danger_g":0.15,"valid":true},
"gas_valve":{"state":"open","reason":"none"}
```

- `seismic.state` uses the channel vocabulary `ok|warning|danger|fault` (no warm-up).
  `pga_g` is the PGA over the last reporting interval; `peak_pga_g` is the peak since boot.
- `gas_valve.state` is `open|closed`. `gas_valve.reason` is `none|seismic|command`.
- Both objects are optional. A node without `seismic` has no seismic Device row. A node without
  `gas_valve` never receives gas-valve commands.
- Hardware adapter: the `seismic` channel maps to `pga_g` (units `g`, thresholds from
  `warn_g`/`danger_g`, edge state from `state`), alongside `co`, `gas` and `particulate` in
  `_AIR_HAZARDS`. `fault` / `valid:false` produce no reading, as for the others. `gas_valve` is
  stored with the raw status (already true for the whole document) and exposed in the node API
  as `gas_valve: {state, reason} | null`.
- Command: `<base>/gas-valve/set`, payload `CLOSE` or `OPEN`, answered on
  `<base>/command/result` like the other commands.

### Gas shutoff behaviour

1. **Local first (the node).** A demo air node whose seismic channel reaches `danger` closes its
   own valve (`reason: seismic`) without waiting for the hub. This is the behaviour real
   firmware must have, and the simulator models it.
2. **Hub backup.** When a seismic incident first enters `alarm`, the hub sends `CLOSE` (gas valve) to
   every **online** node in that building whose latest status has a `gas_valve` object in state
   `open`. It reuses `commands.send` with actor `system`, and the 3 s rate limit applies: a node
   commanded in the last 3 s is skipped and logged, because its local close already covers it.
   It appends an `IncidentEvent` with reason `gas_shutoff_requested` and payload
   `{"node_ids": [...], "skipped": [...]}`. This applies in Demo and Real alike. In Real, no
   node reports `gas_valve` today, so nothing is sent.
3. **The demo bridge is unchanged.** A demo incident still mirrors TEST and CLOSE to the real
   live nodes as today, and does **not** mirror gas commands to real nodes.
4. **Reopening.** `OPEN` (gas valve) is accepted only from staff roles (`system_admin`, `hoa_manager`,
   `technician`), only for nodes in the Demo building (`bld_007`), and never from the resident
   app. Anywhere else the API refuses it with a clear error: "Reopening gas requires an on-site
   check and reset". The docs say real hardware must use a manual, on-site reset.
5. **The gas supply summary on the incident.** A new endpoint
   `GET /api/v1/incidents/{id}/gas-supply` returns
   `{"state": "closed"|"partly_closed"|"open"|"no_valves", "nodes": [{node_id, zone_id, label, state, reason}]}`
   for the incident's building, computed from each node's latest `gas_valve`. The web and the
   app poll it on seismic incidents (or add it to the existing incident detail response; the
   builder picks whichever matches how the water-impact card is served).

### Demo Director scenario (`api/demo_director.py`)

New scenario `earthquake`: "Earthquake (building-wide shaking + gas shutoff)" /
"Cutremur (seism în toată clădirea + închiderea gazului)", severity `alarm`.

**Decided: drive the simulator first, fall back to a script.**

- **Simulator path (preferred).** The hub publishes
  `{"scenario":"earthquake","rooms":"all","request_id":"<uuid>"}` to the MQTT topic
  `canary/demo-sim/control`. `building_sim.py` subscribes to it (only when started with
  `BASE_PREFIX`/demo config, which the `demo-sim` service is) and plays `toate cutremur`. It
  acknowledges on `canary/demo-sim/control/ack` with the same `request_id`. Shaking, incident,
  local valve closes and the hub's backup close then all happen for real through the normal
  pipeline. The scenario endpoint returns `{"ok": true, "mode": "simulator"}` as soon as the
  ack arrives.
- **Script fallback.** If no ack arrives within about 2 s, it falls back to scripted readings on
  three seeded devices that `seed.py` adds: `dev_seismic_kitchen` (zone_kitchen, unit_0312),
  `dev_seismic_hallway` (zone_hallway, common) and `dev_seismic_boiler` (zone_boiler, common).
  Sequence, with backdated timestamps in one request like the existing scenarios: a weak reading
  on the first device (0.03 g, ok), detection on the first (0.08 g, warn), then critical on all of
  them (0.18–0.24 g, alarm), staggered 1–2 s apart. Result: one critical incident in
  `escalation`. Gas shows "No remote gas valves installed". It returns
  `{"ok": true, "mode": "script"}`, and the Director UI shows a small note that the demo
  simulator isn't running.
- The control topic is a trust boundary like every other topic. The simulator accepts only the
  known scenario names and `rooms:"all"` or a room id, and ignores anything else. Only the hub
  publishes it, and only in Demo mode.
- The gas-shutoff backup runs from the incident transition (shared function), not from the
  Director, so it behaves identically on both paths.
- `reset_demo` already resolves open demo incidents. It also sends `OPEN` (gas valve) to the demo nodes
  whose valves are closed, which is allowed because they are in `bld_007`.

### Building simulator (`simulator/hw_sim.py`, `simulator/building_sim.py`)

- `AirNode` reports `seismic` and `gas_valve` (on by default in the simulator; a flag such as
  `--no-seismic` turns them off, to imitate today's firmware). Quiet PGA is noise around
  0.002–0.006 g.
- New scenario `earthquake` (aliases `cutremur`, `seism`) needs `{"air"}`. PGA rises over about
  3 s, holds strong shaking (about 0.12–0.25 g, per-room jitter) for about 15 s, then decays over
  about 10 s. In `--fast` mode, scale like the other scenarios. Channel state is graded from
  `warn_g`/`danger_g`. On `danger` the node closes its gas valve locally, and the air alarm
  sounds with `alarm.hazard: "seismic"` (a new hazard value in the simulator only; the
  firmware's vocabulary gets `seismic` in the docs as planned).
- `toate cutremur` starts each room with a random 0–2 s delay, so the shaking visibly moves
  through the building.
- Command handling: `gas-valve/set` with `CLOSE`/`OPEN` and a command result, like the water
  valve. After shaking ends, the valve stays closed until `OPEN` is sent (latched). New console
  actions `gaz-inchide` / `gas-close` and `gaz-deschide` / `gas-open` (`ACTIONS` +
  `ACTION_ALIASES`), and `list` shows each room's valve state.
- Subscribes to `canary/demo-sim/control` and acknowledges it (see Demo Director above).
- `reset_demo` also publishes `{"scenario":"normal","rooms":"all"}` on the control topic, so
  the shaking stops, and then reopens the demo valves.
- `test_building_sim.py` covers the scenario, the local close on danger, the latch and the
  control-topic handling (valid, unknown scenario, malformed JSON).

### Web console (`RPISoftware/web/src`)

- `i18n.tsx` (EN + RO): `hazard.seismic` "Earthquake" / "Cutremur", `sensor.seismic`
  "Seismic (PGA)" / "Seismic (PGA)", `short.seismic` "Quake" / "Seism", the card strings and
  the gas strings.
- `SafetySigns.tsx`: a seismic case with existing sign styles. Do: drop, cover, hold on; stay
  away from windows; once the shaking stops, use the stairs, not the lift. Don't: use the lift;
  use open flames or switch on appliances (possible gas leak); re-enter if there is visible
  damage.
- A new `SeismicCard` on seismic incidents, in `DispatchView` and `ManagerView` where
  `WaterImpactCard` appears for leaks. It shows:
  - the peak PGA per room, highest first, with a plain intensity word: "light" (<0.05 g),
    "moderate" (0.05–0.15), "strong" (0.15–0.3), "severe" (>0.3);
  - the number of nodes and rooms that felt it;
  - the gas supply state from the gas-supply endpoint ("Gas shut off in 4 of 4 rooms" or
    "No remote gas valves installed");
  - a fixed note: "Expect aftershocks. Check for gas smell and structural damage before reopening
    gas."
- Node cards and the sensors view show the seismic reading in g and a gas valve chip
  (open/closed) when present. Staff in Demo mode see a "Reopen gas" button on closed valves.
- `npm run build` passes. Look and layout follow `RPISoftware/DESIGN.md`.

### Mobile app (`RPISoftware/mobile`)

- `app_en.arb` / `app_ro.arb`: `hazardSeismic`, `dontSeismic`, earthquake do's, the
  gas-closed banner text. Regenerate the localizations.
- `hazard_advice.dart`: `'seismic' => l10n.dontSeismic`. `safety_signs.dart`: the seismic signs.
- Alarm screen: on a seismic incident, show the earthquake advice and a "Gas supply closed as a
  precaution" banner when the gas-supply state is `closed`/`partly_closed`. The existing
  check-in flow is unchanged and is the main call to action.
- Wherever a hazard name or icon maps per type, `seismic` gets one (Material icon of the
  builder's choice that matches the app's icon set).
- `flutter test` and `flutter analyze` pass. Add a unit test for the advice mapping.

### Docs

- `RPISoftware/docs/HARDWARE.md`: the `seismic` and `gas_valve` objects in the air document, a
  channel table row, the command, and the safety rules (single node never alarms, latched,
  gas reopen restricted).
- `RPISoftware/docs/DEMO.md`: an "Earthquake" section with the Director click path and the
  simulator command, what each screen should show, and the reset.
- `RPISoftware/ARCHITECTURE.md`: an as-built note that the seismic hazard exists, the
  corroboration exception, and that it is simulated only.
- `air_sensor/README.md`: a "Planned: accelerometer" section. Recommended part (ADXL355 for low
  noise; LIS3DH-class parts are only good for strong shaking), rigid mounting on a structural
  wall or slab, an on-device STA/LTA trigger plus PGA, the status-document fields above, a local
  gas-valve close on danger, a fail-closed (normally-closed or certified seismic) valve, a manual
  on-site reset, an ANRE-authorized installer downstream of the meter, and future integration of
  an official early-warning feed.
- Top-level `README.md`: one line mentioning simulated earthquake support.

### Tests (backend, pytest)

- Engine: a single seismic node never reaches alarm, including critical and edge alarm; two
  devices → alarm; corroborated critical → `escalation` state (external notification sent, with earthquake wording); the same device repeated 3+ times does
  not corroborate; the other hazards' behaviour is unchanged (the existing tests stay green).
- Service: a seismic incident does not clear on low readings, and resolve closes it.
- Hardware adapter: a document with `seismic` creates the Device row and readings; a document
  without it doesn't; malformed `seismic`/`gas_valve` objects are dropped safely.
- Gas shutoff: alarm sends `CLOSE` (gas valve) only to online nodes with an open `gas_valve` in that
  building, records the event, and skips rate-limited nodes; `OPEN` (gas valve) is refused outside
  `bld_007` and for residents.
- Director: with no simulator answering, the `earthquake` scenario falls back to the script and yields one critical incident in `escalation` with 3 devices; with a simulator ack it returns `mode: simulator` (mock the MQTT ack in tests).
- `bash RPISoftware/scripts/smoke.sh` passes.

## Calls left to the builder

- Peak-tracking mechanism (an `Incident.peak_value` column or a context flag). If it's a
  column, follow the existing schema and migration approach in `db.py`.
- Whether gas-supply data is its own endpoint or part of incident detail.
- Exact icons, card layout and copy polish, within DESIGN.md.
- Simulator timing constants and noise shape.
