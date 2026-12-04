# Earthquake Detection (demo-first) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a `seismic` hazard to the Canary hub (simulated air-node accelerometer channel, building-level corroboration, latched incidents, external escalation, precautionary gas shutoff on simulated valves) with web, mobile, demo and docs support.

**Architecture:** The air node's status document gains two optional objects, `seismic` and `gas_valve`. The hardware adapter turns `seismic` into readings on a `{node}:seismic` Device, and they flow through the existing detection engine and incident service. Both gain seismic-specific rules: no single-node alarm, critical escalates, latch once alarmed. A new `app/seismic.py` holds the gas-supply summary and the after-commit gas shutoff (same pattern as `app/demo_bridge.py`). The demo simulator models the sensor and valve and listens for a Director control topic.

**Tech Stack:** Python 3.12 / FastAPI / SQLAlchemy async / pytest (backend); stdlib + paho-mqtt (simulator, unittest); React + TanStack Query + TypeScript (web); Flutter + Riverpod (mobile).

**Spec:** `docs/superpowers/specs/2026-12-04-earthquake-detection-design.md`

## Global Constraints

- Wire tokens: `SensorType.seismic` / `HazardType.seismic` = `"seismic"`; units `"g"`.
- Default thresholds: `detection=0.05`, `critical=0.15`, `clear=0.02`, units `g`, labelled as illustrative, not certified.
- Status-document objects (both optional): `"seismic":{"pga_g","peak_pga_g","state","warn_g","danger_g","valid"}`, `"gas_valve":{"state":"open"|"closed","reason":"none"|"seismic"|"command"}`.
- Gas valve command topic `<base>/gas-valve/set`, payload `CLOSE` | `OPEN`; result on `<base>/command/result` with `"command":"CLOSE"|"OPEN"`.
- Gas reopen (`OPEN` on an air node): staff only (`system_admin`, `hoa_manager`, `technician`), only for nodes in `settings.demo_building_id`; refusal text exactly: `Reopening gas requires an on-site check and reset`.
- Demo control topic `canary/demo-sim/control`, JSON `{"scenario": "<name>", "rooms": "all" | "<room id>", "request_id": "<uuid>"}`.
- Seismic is never in `AUTO_EVAC_HAZARDS`. Other hazards' behaviour must not change: the existing test suite stays green.
- Every user-facing string exists in English and Romanian (backend `app/i18n.py` RO table, web `web/src/i18n.tsx`, mobile `app_en.arb` + `app_ro.arb`).
- Backend tests run from `RPISoftware/backend`: `.venv/Scripts/python -m pytest <path> -q`. Simulator tests: `cd RPISoftware/simulator && python -m unittest test_building_sim -v`.

## Review Focus

1. **Real hub, real firmware (no `seismic` object):** nothing changes. There's no seismic Device row, no seismic indicator, no gas command sent on a seismic incident, and the node's air command buttons are unchanged. Covered in Task 3 (`test_real_doc_has_no_seismic_device`) and Task 4 (`test_shutoff_skips_nodes_without_valve`).
2. **Aftershock after a manual resolve:** a new seismic reading after the incident was resolved opens a **new** incident. It doesn't reopen the old one, and gas shutoff runs again for the new one. Task 2: `test_aftershock_after_resolve_opens_new_incident`.
3. **Director clicked twice:** the second click while the incident is open creates no second incident, and gas shutoff isn't re-sent (it runs only on the first entry into an alarmed state). Task 6: `test_director_twice_one_incident`.
4. **Broker down while a simulator is registered:** the Director falls back to the script and still returns `ok`. Task 6: `test_director_falls_back_when_broker_down`.
5. **Malformed `gas_valve`** (`{"state":"banana"}`, a string, missing `state`): it's treated as no valve everywhere (gas-supply summary, shutoff target selection, indicators) and never crashes ingestion. Task 3: `test_malformed_seismic_and_gas_valve_dropped`. Task 4: `test_gas_supply_ignores_malformed_valve`.

---

### Task 1: Vocabulary, thresholds and engine rules

**Files:**
- Modify: `RPISoftware/backend/app/enums.py`
- Modify: `RPISoftware/backend/app/detection/thresholds.py`
- Modify: `RPISoftware/backend/app/detection/engine.py`
- Test: `RPISoftware/backend/tests/test_seismic_detection.py` (new)

**Interfaces:**
- Produces: `SensorType.seismic`, `HazardType.seismic`, `LATCHED_HAZARDS: frozenset[HazardType]`, `OPTIONAL_AIR_CHANNELS: frozenset[str] = {"seismic"}`; `NODE_CHANNELS[air]` gains `("seismic", SensorType.seismic)` (last); `NODE_COMMANDS["air"]` gains `"CLOSE": "gas-valve/set"`, `"OPEN": "gas-valve/set"`; `DetectionContext.peak_critical: bool = False` (new field with default, so existing callers keep working).

- [ ] **Step 1: Write the failing tests** in `test_seismic_detection.py` (pure, no fixtures), using a helper `ctx(devices=1, samples=1, peak_critical=False, state=IncidentState.normal)`:
  - `test_single_node_critical_only_verification`: `evaluate(SensorType.seismic, 0.3, EdgeState.alarm, ctx(devices=1, samples=5, peak_critical=True))` → `target_state == IncidentState.verification`, `reason == "seismic_single_node"`, `fast_path is False`.
  - `test_same_device_repeats_do_not_corroborate`: devices=1, samples=10, value 0.08, warn → verification.
  - `test_two_nodes_warning_alarm`: devices=2, value 0.08, warn, peak_critical False → `alarm`, severity `warning`, reason `seismic_corroborated`, `escalation_warranted is False`.
  - `test_two_nodes_critical_escalation`: devices=2, value 0.08, peak_critical True → target `escalation`, severity `critical`, `escalation_warranted is True`.
  - `test_below_detection_no_signal`: 0.03, normal → `target_state is None`.
  - `test_seismic_not_auto_evac`: `HazardType.seismic not in AUTO_EVAC_HAZARDS` and `in LATCHED_HAZARDS`; `THRESHOLDS[SensorType.seismic] == Thresholds(0.05, 0.15, 0.02, "g")`.
  - `test_gas_single_node_critical_unchanged`: `evaluate(SensorType.combustible_gas, 6000, EdgeState.alarm, ctx())` still → `evacuation`.

- [ ] **Step 2: Run:** `.venv/Scripts/python -m pytest tests/test_seismic_detection.py -q`. Expected: FAIL (`AttributeError: seismic`).

- [ ] **Step 3: Implement.** Add the enum values and constants above, the threshold entry and the `peak_critical` field. In `evaluate()`, branch for `hazard == HazardType.seismic` after the `NORMAL` check: `corroborated = ctx.distinct_devices_over >= 2`. If not corroborated → `Decision(verification, warning, "seismic_single_node", False, False)`. If corroborated and (`level == CRITICAL or ctx.peak_critical`) → `Decision(escalation, critical, "seismic_corroborated", True, True)`. Otherwise → `Decision(alarm, warning, "seismic_corroborated", True, ctx.unaccounted_gt0)`. Update the module docstring: seismic is the documented exception to "never gated on corroboration".

- [ ] **Step 4: Run** the new tests plus `tests/test_detection.py tests/test_state_machine.py`. Expected: PASS.

- [ ] **Step 5: Commit** `feat(hub): seismic hazard vocabulary and detection rules`.

---

### Task 2: Incident service — peak, latch, classifier skip

**Files:**
- Modify: `RPISoftware/backend/app/models.py` (`Incident.peak_value: Mapped[float | None]`, nullable Float)
- Modify: `RPISoftware/backend/app/db.py` (add the `incidents.peak_value` column on existing databases; generalise the `signature_feedback.assessment_id` block into `_add_column_if_missing(conn, table, column, ddl_type)` and call it for both)
- Modify: `RPISoftware/backend/app/incidents/service.py`
- Test: `RPISoftware/backend/tests/test_seismic_incident.py` (new)

**Interfaces:**
- Consumes: Task 1 (`LATCHED_HAZARDS`, `DetectionContext.peak_critical`).
- Produces: `Incident.peak_value` (max over-threshold value seen); latching behaviour.

- [ ] **Step 1: Write failing tests** (async, the `client` fixture for DB + seed; call `IncidentService(session).handle_hazard_reading(...)` directly with `building_id="bld_007"`, zones `zone_kitchen` / `zone_hallway`, device ids `t1:seismic` / `t2:seismic`):
  - `test_single_bump_clears_itself`: t1 0.2 alarm → state `verification`; then three readings of t1 at 0.005 normal → state `false_alarm`.
  - `test_two_nodes_escalate_and_latch`: t1 0.2 alarm, t2 0.2 alarm → state `escalation`, `severity == "critical"`, `peak_value == 0.2`. Then 10 low readings from both → still `escalation`, `clear_count == 0`.
  - `test_peak_carries_escalation`: t1 0.2 alarm (verification), t2 0.08 warn → `escalation` (because the peak is critical).
  - `test_aftershock_after_resolve_opens_new_incident`: escalate as above, `resolve(id, "usr_mihai")`, then t1 0.2 + t2 0.2 again → a different incident id in `escalation`.
  - `test_gas_incident_still_clears`: regression. A gas incident from `dev_gas_kitchen` closes after `clear_hold_samples` low readings (copy the shape of the existing clearing test in `tests/test_incident_flow.py`).

- [ ] **Step 2: Run** and expect FAIL.

- [ ] **Step 3: Implement** in `handle_hazard_reading`:
  - Clearing path: if `hazard in LATCHED_HAZARDS` and the incident's state is in `ALARMED_STATES`, return without counting.
  - `level == NORMAL`: skip `_maybe_micro_leak` for seismic.
  - Over-threshold: `incident.peak_value = max(incident.peak_value or 0.0, value)`. Pass `peak_critical=incident.peak_value >= th.critical` into `DetectionContext`.
  - Skip `_assess_false_alarm` and `_classify_signature` when `hazard == HazardType.seismic`: use a neutral assessment that sets no false-alarm fields, and `signature = None`.

- [ ] **Step 4: Run** the new tests plus `tests/test_incident_flow.py tests/test_false_alarm_flow.py tests/test_signature_flow.py`. Expected: PASS.

- [ ] **Step 5: Commit** `feat(hub): seismic incidents latch once alarmed and track peak`.

---

### Task 3: Hardware adapter and node analysis

**Files:**
- Modify: `RPISoftware/backend/app/ingestion/hardware.py`
- Modify: `RPISoftware/backend/app/analytics/nodes.py` (`device_ids` must not list `seismic` for nodes without it; `DEFAULT_HISTORY_FIELDS["air"]` += `"seismic.pga_g"`; `_MAX_PREFIXES` += `"seismic."`; `RESIDENT_HISTORY_FIELDS["air"]` += `"seismic.pga_g"`, `"seismic.warn_g"`, `"seismic.danger_g"`)
- Modify: `RPISoftware/backend/app/analytics/environment.py` (indicators)
- Modify: `RPISoftware/backend/app/i18n.py` (new RO strings)
- Modify: `RPISoftware/backend/tests/hardware_docs.py` (add `SEISMIC_SECTION` and `GAS_VALVE_SECTION` constants; `air_doc(...)` stays unchanged, and tests pass `seismic=..., gas_valve=...` as sections)
- Test: `RPISoftware/backend/tests/test_seismic_hardware.py` (new)

**Interfaces:**
- Produces: readings on `{node_id}:seismic` (sensor_type `seismic`, units `g`, device thresholds from `warn_g`/`danger_g`); `gas_valve_state(status: dict | None) -> str | None` in `hardware.py` (`"open"`, `"closed"`, or `None` for absent or malformed), used by Task 4; node analysis indicators `seismic` and `gas_valve`, present only when the doc has the object.

- [ ] **Step 1: Write failing tests** (use the `handle_hardware_message` flow like `tests/test_hardware_ingest.py`):
  - `test_seismic_doc_creates_device_and_reading`: an air doc with `seismic={"pga_g":0.004,...,"state":"ok","warn_g":0.05,"danger_g":0.15,"valid":True}` → Device `<node>:seismic` exists with `sensor_type == "seismic"`, and the latest SensorReading value is `0.004`, units `"g"`.
  - `test_real_doc_has_no_seismic_device`: the `AIR_SAMPLE` doc → no `<node>:seismic` Device, and `analyze_node` has no `seismic` / `gas_valve` indicator.
  - `test_seismic_added_later`: the first doc lacks `seismic` and the second has it → the Device exists after the second (the `_channels_checked` cache must not block it; key the cache on `(node_id, has_seismic)`).
  - `test_seismic_danger_opens_incident_path`: two air nodes in different zones with state `danger`, `pga_g` 0.2 → one `seismic` incident in `escalation`.
  - `test_malformed_seismic_and_gas_valve_dropped`: `seismic="x"`, `seismic={"pga_g":"high","state":"ok",...}`, `gas_valve={"state":"banana"}`, `gas_valve=3` → no exception, no seismic reading; `gas_valve_state(...) is None`.
  - `test_indicators`: `gas_valve={"state":"closed","reason":"seismic"}` → indicator `gas_valve` level `attention`, value `tr("Closed")`. `seismic` with pga 0.2 and state `danger` → indicator `seismic` level `danger`.

- [ ] **Step 2: Run** and expect FAIL.

- [ ] **Step 3: Implement.** `_AIR_HAZARDS["seismic"] = ("pga_g", "g", "warn_g", "danger_g")`. In `status_to_payloads`, the generic `_air_hazard` path handles it. In registration and `_add_missing_devices`, skip channels in `OPTIONAL_AIR_CHANNELS` unless `doc` contains a dict for them (pass `doc` through). `gas_valve_state` returns the state only for `isinstance(dict)` with state in `{"open","closed"}`. In `environment.py`, add `_seismic(obj, fresh)`: label `tr("Shaking")`, value formatted like `"0.004 g"`, level from `state` (ok→OK, warning→ATTENTION, danger→DANGER). Add `_gas_valve(doc)`: label `tr("Gas valve")`, Open→OK, Closed→ATTENTION. Append each only when the doc has the object. Add `"seismic"` to the `_air_findings` priority, after CO and gas, with headline `tr("Earthquake shaking detected")` and advice `tr("Drop, cover and hold on. When the shaking stops, check for gas smell and damage.")`. Add the RO strings: "Shaking" → "Seism", "Gas valve" → "Robinet gaz", "Earthquake shaking detected" → "Seism detectat", and the advice → "Aplecați-vă, adăpostiți-vă și țineți-vă bine. După ce se oprește, verificați mirosul de gaz și avariile.".

- [ ] **Step 4: Run** the new tests plus `tests/test_hardware_ingest.py tests/test_hardware_translation.py tests/test_dashboard_endpoints.py`. Expected: PASS.

- [ ] **Step 5: Commit** `feat(hub): ingest seismic channel and gas valve state from air nodes`.

---

### Task 4: Gas shutoff, gas-supply endpoint, gas command rules

**Files:**
- Create: `RPISoftware/backend/app/seismic.py`
- Create: `RPISoftware/backend/app/api/gas_supply.py` (router registered in `app/main.py` like `water_impact`)
- Modify: `RPISoftware/backend/app/incidents/service.py` (`_transition` calls `seismic.queue_shutoff(...)` next to `demo_bridge.queue`)
- Modify: `RPISoftware/backend/app/api/device_commands.py`
- Modify: `RPISoftware/backend/app/schemas.py` (`GasSupplyNodeOut`, `GasSupplyOut`)
- Modify: `RPISoftware/backend/tests/conftest.py` (drain `seismic` tasks where `demo_bridge.drain()` is drained)
- Test: `RPISoftware/backend/tests/test_gas_shutoff.py` (new)

**Interfaces:**
- Consumes: `hardware.gas_valve_state`, `commands.send`, `commands.too_soon`.
- Produces:
  - `ACTOR = "system:seismic"`
  - `should_shutoff(incident, from_state, to_state) -> bool`: hazard seismic, `to_state in ALARMED_STATES`, `from_state not in ALARMED_STATES`.
  - `queue_shutoff(session, incident, from_state, to_state) -> None`: the after-commit hook, a copy of the `demo_bridge.queue` / `_after_commit` / `_after_rollback` mechanics, with its own session-info keys.
  - `async shutoff(session, incident_id: str) -> dict` returns `{"node_ids": [...], "skipped": [...]}`. It targets online nodes of the incident's building where `gas_valve_state(node.last_status) == "open"` and sends `CLOSE`. Nodes that are `too_soon` go to `skipped`. Errors are per-node: log and roll back, like `demo_bridge.mirror`. It then adds `IncidentEvent(from_state=to_state=incident.state, reason="gas_shutoff_requested", actor=ACTOR, payload=result)` and commits. Never raises.
  - `async drain() -> None`.
  - `async gas_supply(session, building_id: str) -> GasSupplyOut`: state `"no_valves"` if no node has a valid valve; else `"closed"` (all closed), `"open"` (all open) or `"partly_closed"`. `nodes` is sorted by zone label: `{node_id, zone_id, label (zone label), state, reason}`.
  - `GET /api/v1/incidents/{incident_id}/gas-supply` → `GasSupplyOut` with an extra `applicable: bool` (False for non-seismic incidents, with `nodes=[]` and `state="no_valves"`), behind the `incident_reader` dependency (import it from `app.api.routes`). 404 for an unknown incident.

- [ ] **Step 1: Write failing tests** (reuse `FakeMqtt` and the autouse `mqtt` fixture shape from `tests/test_commands.py`; create air nodes via `handle_hardware_message` with `gas_valve={"state":"open","reason":"none"}`):
  - `test_shutoff_on_first_alarm`: two valve nodes → a seismic escalation → after `await seismic.drain()`, `FakeMqtt.published` contains `(f"{base}/gas-valve/set", "CLOSE", 1, False)` for both, plus one `IncidentEvent` with reason `gas_shutoff_requested` and both node ids.
  - `test_shutoff_skips_nodes_without_valve`: an `AIR_SAMPLE` node in the same building gets nothing.
  - `test_shutoff_skips_offline_and_closed`: an offline node and a node already `closed` → nothing published to them.
  - `test_no_second_shutoff_on_escalation_to_evacuation`: an `order_evacuation` on the already-escalated incident publishes nothing new.
  - `test_gas_supply_states`: open/open → `open`; closed/open → `partly_closed`; closed/closed → `closed`; none → `no_valves`; leak incident → `applicable False`.
  - `test_gas_supply_ignores_malformed_valve`: `gas_valve={"state":"banana"}` → `no_valves`.
  - `test_gas_open_rules`: POST `/nodes/{id}/commands {"command":"OPEN"}` on an air node in `bld_007` as `mihai` → 202; as a resident → 403; an air node moved to another building (as `admin`) → 403 with detail exactly `Reopening gas requires an on-site check and reset`; `CLOSE` on an air node without `gas_valve` → 409; `OPEN` / `CLOSE` on a water node behave exactly as before (existing `tests/test_commands.py` green).

- [ ] **Step 2: Run** and expect FAIL.

- [ ] **Step 3: Implement** the module and endpoint as specified above. In `send_command`: for `node.kind == "air"` and `req.command in ("OPEN","CLOSE")`, run these checks in order. Staff role, else 403 `insufficient role`. A node without a valid `gas_valve` → 409 `node has no gas valve`. For `OPEN` with `node.building_id != settings.demo_building_id` → 403 with the exact refusal text.

- [ ] **Step 4: Run** the new tests plus `tests/test_commands.py tests/test_demo_bridge.py tests/test_incident_flow.py`. Expected: PASS.

- [ ] **Step 5: Commit** `feat(hub): precautionary gas shutoff and gas-supply summary for earthquakes`.

---

### Task 5: Notifications and escalation payload

**Files:**
- Modify: `RPISoftware/backend/app/notify/service.py`
- Modify: `RPISoftware/backend/app/notify/escalation.py`
- Modify: `RPISoftware/backend/app/i18n.py`
- Test: `RPISoftware/backend/tests/test_seismic_notify.py` (new)

**Interfaces:**
- Consumes: `seismic.gas_supply` (Task 4).
- Produces: `canary.escalation.v1` body gains `"seismic": {"peak_pga_g": float | None, "nodes": int, "zones": int, "gas_supply": "<state>"} | None`. It is `None` for other hazards (an additive field; the schema name is unchanged).

- [ ] **Step 1: Write failing tests:**
  - `test_seismic_labels`: `_message(incident(hazard_type="seismic"), IncidentState.alarm)` → title `"Earthquake ALARM"`, and the body equals `_ALARM_BODY["seismic"]`. With the RO translator, the title is `"Cutremur ALARMĂ"` (match the existing RO pattern for "{hazard} ALARM" in `i18n.py`).
  - `test_seismic_clear_body`: resolution → the body equals `_CLEAR_BODY["seismic"]`.
  - `test_escalation_payload_seismic`: build the payload for an escalated seismic incident with peak 0.2, 2 devices and 2 zones → `body["seismic"] == {"peak_pga_g": 0.2, "nodes": 2, "zones": 2, "gas_supply": "no_valves"}`. A gas incident → `body["seismic"] is None`.

- [ ] **Step 2: Run** and expect FAIL.

- [ ] **Step 3: Implement** the exact copy:
  - `_HAZARD_LABEL["seismic"] = "Earthquake"`.
  - `_ALARM_BODY["seismic"] = "Earthquake shaking detected across the building. Drop, cover and hold on. When the shaking stops, use the stairs, not the lift, and leave if there is damage. Gas may have been shut off as a precaution."`
  - `_CLEAR_BODY["seismic"] = "The earthquake incident was closed by the building manager. Gas stays off until it is checked and reopened on site."`
  - RO: `"Earthquake"` → `"Cutremur"`. The alarm body → `"Seism detectat în toată clădirea. Aplecați-vă, adăpostiți-vă și țineți-vă bine. După ce se oprește, folosiți scările, nu liftul, și ieșiți dacă există avarii. Gazul poate fi oprit ca măsură de precauție."`. The clear body → `"Incidentul seismic a fost închis de administrator. Gazul rămâne oprit până este verificat și redeschis la fața locului."`.

- [ ] **Step 4: Run** the new tests plus `tests/test_escalation.py tests/test_language_prefs.py`. Expected: PASS.

- [ ] **Step 5: Commit** `feat(hub): earthquake notification copy and escalation details`.

---

### Task 6: Seed devices and the Demo Director scenario

**Files:**
- Modify: `RPISoftware/backend/app/seed.py` (three seismic Devices in `seed()`, plus `ensure_seismic_devices(session)` called from `seed_if_empty()` so already-seeded hubs get them)
- Modify: `RPISoftware/backend/app/api/demo_director.py`
- Test: `RPISoftware/backend/tests/test_demo_earthquake.py` (new)

**Interfaces:**
- Consumes: `broker.publish`, Tasks 1–4.
- Produces: scenario id `earthquake`; `CONTROL_TOPIC = "canary/demo-sim/control"`. Response `{"ok": True, "scenario_id": "earthquake", "mode": "simulator" | "script"}`.

**Simplification of the spec's ack (my call, recorded here):** the hub decides "simulator" from state it already has, with no ack round trip. That state is at least one **online** node in the demo building whose `mqtt_base` starts with `settings.demo_base_prefix` and whose `last_status` has a `seismic` dict. It publishes the control message (QoS 1) and returns `mode: simulator`. If there is no such node, or `broker.publish` raises `BrokerUnavailable`, it runs the script. The simulator still publishes an ack on `canary/demo-sim/control/ack` (Task 7) for logs and debugging. The hub doesn't wait for it.

- [ ] **Step 1: Write failing tests:**
  - `test_earthquake_listed`: GET `/api/v1/demo/scenarios` includes id `earthquake` with titles `"Earthquake (building-wide shaking + gas shutoff)"` / `"Cutremur (seism în toată clădirea + închiderea gazului)"`.
  - `test_director_script_mode`: Demo mode, no sim nodes → `mode == "script"`; exactly one open `seismic` incident in `bld_007`, state `escalation`, severity `critical`, with `distinct_device_ids == ["dev_seismic_boiler", "dev_seismic_hallway", "dev_seismic_kitchen"]`.
  - `test_director_simulator_mode`: register a `demo-air-kitchen` node with a `seismic` doc (online), FakeMqtt → `mode == "simulator"`; published `("canary/demo-sim/control", <json with scenario "earthquake", rooms "all", a request_id>, 1, False)`; no seismic incident was created by the hub itself.
  - `test_director_falls_back_when_broker_down`: a sim node present, `broker.client = None` → `mode == "script"`, `ok` true.
  - `test_director_twice_one_incident`: run the script twice → still one open seismic incident, and only one `gas_shutoff_requested` event.
  - `test_reset_reopens_demo_valves`: a demo air node with `gas_valve` closed → `reset_demo` publishes `OPEN` on its `gas-valve/set` (and no `CLOSE`), plus `{"scenario":"normal","rooms":"all"}` on the control topic.
  - `test_earthquake_requires_demo_mode`: Real mode → 409 (existing guard).

- [ ] **Step 2: Run** and expect FAIL.

- [ ] **Step 3: Implement.** Add the `SCENARIOS` entry (summary EN: `"Shakes every room of the demo building: one building-wide earthquake incident, alerts to phones, the monitoring centre notified and gas shut off on the simulated valves."`, RO: `"Scutură toate camerele clădirii demo: un singur incident seismic, alerte pe telefoane, dispeceratul anunțat și gazul oprit pe robinetele simulate."`, severity `"alarm"`). The script sequence, with `_push` and `units="g"`: kitchen 0.03 normal at `now-6s`, kitchen 0.08 warn at `now-5s`, kitchen 0.22 alarm at `now-4s`, hallway 0.19 alarm at `now-3s`, boiler 0.24 alarm at `now-2s`. `reset_demo`: also publish the normal control message (ignore `BrokerUnavailable`), and send `OPEN` via `commands.send(..., "system:demo")` to online demo-building air nodes whose `gas_valve_state == "closed"`, skipping `too_soon`.

- [ ] **Step 4: Run** the new tests plus `tests/test_mode.py tests/test_demo_bridge.py`. Expected: PASS.

- [ ] **Step 5: Commit** `feat(demo): earthquake scenario in the Demo Director`.

---

### Task 7: Simulator — seismic sensor, gas valve, earthquake scenario, control topic

**Files:**
- Modify: `RPISoftware/simulator/hw_sim.py`
- Modify: `RPISoftware/simulator/building_sim.py`
- Modify: `RPISoftware/docker-compose.yml` (`demo-sim` command adds `"--mqtt-control"`)
- Test: `RPISoftware/simulator/test_building_sim.py`

**Interfaces:**
- Produces: `AirNode.set_pga(v: float)`, `AirNode.gas_valve: str` (`"open"`/`"closed"`), `AirNode.gas_valve_reason: str`. Constants `SEISMIC_WARN = 0.05`, `SEISMIC_DANGER = 0.15`. `hw_sim.SCENARIOS["earthquake"]`. `--no-seismic` flag (both scripts' argparse): the node omits `seismic` and `gas_valve` and ignores `gas-valve/set` (`UNKNOWN`/`invalid_command`). `--mqtt-control` (building_sim) enables the control subscriber. `building_sim.CONTROL_TOPIC = "canary/demo-sim/control"`. `Building.handle_control(payload: bytes) -> dict | None` (the ack dict, or `None` when ignored).

- [ ] **Step 1: Write failing tests:**
  - `test_air_status_has_seismic_and_valve`: the default `AirNode.status()` has `seismic` with keys `{"pga_g","peak_pga_g","state","warn_g","danger_g","valid"}` (`0.002 <= pga_g <= 0.006`, state `ok`) and `gas_valve == {"state":"open","reason":"none"}`. With `--no-seismic`, neither key is present.
  - `test_danger_closes_valve_locally_and_latches`: `set_pga(0.2)` and step past `TRIGGER_HOLD_S` → seismic `danger`, `alarm.hazard == "seismic"`, `gas_valve == {"state":"closed","reason":"seismic"}`. Then `set_pga(0.003)` and step past `CLEAR_HOLD_S` → the alarm is inactive and the valve **still closed**. `command("gas-valve/set","OPEN")` → `("OPEN", True, "open")`, valve open with reason `command`; `CLOSE` → `("CLOSE", True, "closed")`.
  - `test_earthquake_scenario_runs_offline`: add `"earthquake"` to the scripts already run in `test_scripts_run_offline`. Over the run, the peak PGA reaches ≥ 0.15 and the valve ends closed.
  - `test_scenario_tables_match_hw_sim` stays green: `SCENARIO_NEEDS["earthquake"] = {"air"}`, and `SCENARIO_ALIASES` gets `"cutremur"`, `"seism"`.
  - `test_gas_console_actions`: `ACTIONS["gas-close"] == (("air","gas-valve/set","CLOSE"),)`, `ACTIONS["gas-open"] == (("air","gas-valve/set","OPEN"),)`; `ACTION_ALIASES` maps `gaz-inchide`→`gas-close` and `gaz-deschide`→`gas-open` (`norm()` turns `-` into a space, so store the aliases in normalised form and match on `norm(word)`).
  - `test_control_message`: `handle_control(b'{"scenario":"earthquake","rooms":"all","request_id":"r1"}')` → every air room's scenario is `earthquake`, and it returns `{"request_id":"r1","ok":True,...}`. `{"scenario":"rm -rf"}` → `{"ok": False, ...}` and nothing changes. `b"not json"` → `None`, nothing changes.
  - `test_toate_cutremur_staggers`: after `command("toate","cutremur")`, each air room starts its shaking with a 0–2 s per-room offset. Assert the per-room start delays are all in `[0, 2]` and not all equal (seed `random`).

- [ ] **Step 2: Run** `cd RPISoftware/simulator && python -m unittest test_building_sim -v`. Expected: FAIL.

- [ ] **Step 3: Implement.** The `seismic` channel goes into `self.channels` with `observe` grading `pga` against the constants, `worst_at` priority `("co","gas","seismic","particulate")`, and `HAZARD_LED["seismic"] = "white"`. On the first `danger`, close the valve with reason `seismic`. Status key order: `seismic` and `gas_valve` go after `gas_detector` / `presence`, before `alarm`. `command_topics` gains `"gas-valve/set"` unless `--no-seismic`. `run_earthquake(sim)`: wait a random 0–2 s, ramp pga 0.004→0.2 over 3 s, hold with per-tick jitter in [0.12, 0.25] for 15 s, ramp to 0.004 over 10 s, then `wait(AirNode.CLEAR_HOLD_S + AirNode.heartbeat_s)`. The control subscriber is one paho client (same credentials as the nodes) started in `main()` when `--mqtt-control` is set. Its `on_message` takes `building.lock`, calls `handle_control`, and publishes the ack JSON to `CONTROL_TOPIC + "/ack"`. Only the names in `hw_sim.SCENARIOS` are accepted, and `rooms` must be `"all"` or a room `match_rooms` resolves. `list` shows `gas open|closed` for air rooms. HELP text: add `cutremur/earthquake` and `gaz-inchide/gaz-deschide`. Module docstrings: document the scenario and the control topic.

- [ ] **Step 4: Run** the simulator tests. Expected: PASS.

- [ ] **Step 5: Commit** `feat(sim): simulated accelerometer, gas valve and earthquake scenario`.

---

### Task 8: Web console

**Files:**
- Modify: `RPISoftware/web/src/i18n.tsx`, `web/src/api/types.ts`, `web/src/api/hooks.ts`, `web/src/components/SafetySigns.tsx`, `web/src/views/DispatchView.tsx`, `web/src/views/ManagerView.tsx`, `web/src/components/NodeCard.tsx` (or wherever node indicators and commands render; follow `ExternalDetectorSetting.tsx` for a status-conditional control), `web/src/components/DemoDirectorDrawer.tsx`
- Create: `RPISoftware/web/src/components/SeismicCard.tsx`, `RPISoftware/web/src/components/GasValveControl.tsx`

**Interfaces:**
- Consumes: `GET /api/v1/incidents/{id}/gas-supply` (Task 4); NodeOut `status.seismic` / `status.gas_valve`; the analysis indicators `seismic` / `gas_valve` (Task 3); the Director response `mode` (Task 6).
- Produces: `useGasSupply(incidentId)` (TanStack Query, key `["gas-supply", id]`, refetch every 5 s while the incident is open); type `GasSupply`; `intensityWord(g: number): "light"|"moderate"|"strong"|"severe"` exported from `SeismicCard.tsx` (<0.05, <0.15, <0.3, else).

- [ ] **Step 1: i18n keys (EN / RO):**
  - `hazard.seismic` Earthquake / Cutremur; `sensor.seismic` Seismic (PGA) / Seismic (PGA); `short.seismic` Quake / Seism.
  - `seismic.title` Earthquake / Cutremur.
  - `seismic.felt` "Felt by {nodes} sensors in {rooms} rooms" / "Resimțit de {nodes} senzori în {rooms} camere".
  - `seismic.light|moderate|strong|severe` light/moderate/strong/severe / ușor/moderat/puternic/sever.
  - `seismic.aftershocks` "Expect aftershocks. Check for gas smell and structural damage before reopening gas." / "Pot urma replici. Verificați mirosul de gaz și avariile înainte de a redeschide gazul."
  - `gas.closedAll` "Gas shut off in all {n} rooms" / "Gaz oprit în toate cele {n} camere".
  - `gas.partly` "Gas shut off in {closed} of {n} rooms" / "Gaz oprit în {closed} din {n} camere".
  - `gas.open` "Gas still open in {n} rooms" / "Gaz încă deschis în {n} camere".
  - `gas.noValves` "No remote gas valves installed" / "Nu sunt instalate robinete de gaz comandate".
  - `gas.close` Close gas / Închide gazul; `gas.reopen` Reopen gas / Redeschide gazul; `gas.closed` Closed / Închis; `gas.openState` Open / Deschis.
  - `gas.confirmClose` "Close the gas valve in {room}?" / "Închideți robinetul de gaz din {room}?".
  - `director.scriptMode` "Demo simulator not running: scripted readings, no gas valves" / "Simulatorul demo nu rulează: citiri scriptate, fără robinete de gaz".
- [ ] **Step 2: Safety signs.** `hazardSign("seismic")` → `"W001"`. `hazardAdviceSigns("seismic")` → `["P020", "P003", "E002"]`.
- [ ] **Step 3: `SeismicCard({ incidentId, inline })`**, mirroring `WaterImpactCard`'s inline/card shape. It renders only when `incident.hazard_type === "seismic"` at the two call sites next to `WaterImpactCard`. Content: a per-room peak list from the incident's devices' latest readings (use the existing incident readings or zone data the views already load; if no per-device peak is available client-side, show `incident.peak_value` once as "Peak"), the felt line, the gas-supply line from `useGasSupply`, and the aftershock note.
- [ ] **Step 4: `GasValveControl({ node })`**: renders only for air nodes with a valid `status.gas_valve`. It shows a state pill (Closed = attention tone). If `canCommand(role)`, it shows "Close gas" (`ConfirmDialog` with `gas.confirmClose`) when open, and "Reopen gas" when closed, but only when the hub mode is demo (use the existing mode hook the top bar uses). It sends via `sendNodeCommand(node.id, "CLOSE" | "OPEN")` and shows `CommandChip`. `KIND_COMMANDS.air` stays `["TEST","SILENCE"]`.
- [ ] **Step 5: Director drawer:** when the run response has `mode === "script"`, show `director.scriptMode` as a muted note under the scenario.
- [ ] **Step 6: Verify** with `cd RPISoftware/web && npm run build`. Expected: exit 0, no type errors. Then start the stack per `RUNME.md` (or `npm run dev` against a running backend), run the Director earthquake in Demo mode, and check that the SeismicCard, gas line and signs render in EN and RO. Follow `RPISoftware/DESIGN.md` for tokens and spacing.
- [ ] **Step 7: Commit** `feat(web): earthquake incident card, gas valve control and labels`.

---

### Task 9: Mobile app

**Files:**
- Modify: `RPISoftware/mobile/lib/l10n/app_en.arb`, `app_ro.arb` (then `flutter gen-l10n`, or `flutter pub get`, which regenerates per the project's l10n config)
- Modify: `mobile/lib/src/i18n.dart` (`hazardName` and `notifAlarmBody` switches), `mobile/lib/src/logic/hazard_advice.dart`, `mobile/lib/src/logic/safety_signs.dart`, `mobile/lib/src/services/api_client.dart`, `mobile/lib/src/ui/alarm_screen.dart`
- Create: `mobile/lib/src/models/gas_supply.dart`
- Test: `mobile/test/safety_signs_test.dart`, `mobile/test/l10n_test.dart` (extend), `mobile/test/gas_supply_test.dart` (new)

**Interfaces:**
- Consumes: `GET /api/v1/incidents/{id}/gas-supply`.
- Produces: `GasSupply.fromJson(Map<String, dynamic>)` with `applicable`, `state` (String), `nodes.length`, and `bool get anyClosed => state == 'closed' || state == 'partly_closed'`; `ApiClient.gasSupply(String incidentId) -> Future<GasSupply>`.

- [ ] **Step 1: Write failing tests:**
  - `hazardSign('seismic') == SafetySign.w001`, `hazardAdviceSigns('seismic') == [p020, p003, e002]`.
  - `hazardDont(en, 'seismic') == "Don't use the lift, open flames or electrical switches until gas and damage are checked."`
  - `GasSupply.fromJson({"applicable":true,"state":"partly_closed","nodes":[]}).anyClosed == true`; for `no_valves`, `anyClosed == false`.
- [ ] **Step 2: Run** `cd RPISoftware/mobile && flutter test`. Expected: FAIL.
- [ ] **Step 3: Implement.** ARB keys (EN / RO):
  - `hazardSeismic` Earthquake / Cutremur.
  - `dontSeismic`: the EN text above / "Nu folosiți liftul, flacăra deschisă sau întrerupătoarele până nu sunt verificate gazul și avariile."
  - `doSeismic` "Drop, cover and hold on. Stay away from windows. When the shaking stops, take the stairs out if there is damage." / "Aplecați-vă, adăpostiți-vă și țineți-vă bine. Stați departe de ferestre. După ce se oprește, ieșiți pe scări dacă există avarii."
  - `gasClosedBanner` "Gas supply closed as a precaution" / "Gazul a fost oprit ca măsură de precauție".
  - `notifAlarmBodySeismic`: same text as the backend `_ALARM_BODY["seismic"]` and its RO.

  On `alarm_screen.dart` for `hazardType == 'seismic'`: show `doSeismic` above the existing don't line. Fetch `gasSupply` once on open and every 10 s while the incident is open (a `FutureProvider.family` / auto-refresh in the incident's existing provider style). When `anyClosed`, show a banner with `gasClosedBanner`, styled like the app's existing info banners. The check-in buttons stay the primary action, unchanged.
- [ ] **Step 4: Run** `flutter test && flutter analyze`. Expected: all pass, `No issues found!`.
- [ ] **Step 5: Commit** `feat(mobile): earthquake alarm advice and gas shutoff banner`.

---

### Task 10: Documentation and final verification

**Files:**
- Modify: `RPISoftware/docs/HARDWARE.md` (§1 air document: the two optional objects and the vocabularies, `alarm.hazard` gains `seismic` (planned); §2 channel table row `air | seismic | seismic | seismic.pga_g | g`, created only when the document has the object; §4 the gas-valve command and the reopen rule; the safety rules section: single node never alarms, latched once alarmed, critical escalates, never auto-evacuates; the `gas-supply` endpoint)
- Modify: `RPISoftware/docs/DEMO.md` (an "Earthquake" section: Director click path, simulator `toate cutremur` / `gaz-deschide`, what each screen shows, script vs simulator mode, reset)
- Modify: `RPISoftware/ARCHITECTURE.md` (as-built note under the existing "As built" style: the seismic hazard is simulated only, the corroboration exception, the latch, gas shutoff on simulated valves)
- Modify: `air_sensor/README.md` ("Planned: accelerometer" section with the spec's guidance: ADXL355 vs LIS3DH-class, rigid structural mounting, on-device STA/LTA + PGA, status fields, local valve close on danger, fail-closed or certified seismic valve, manual on-site reset, ANRE-authorised installer downstream of the meter, a future official early-warning feed (INFP))
- Modify: `README.md` (one line: simulated earthquake detection and precautionary gas shutoff; hardware pending)

- [ ] **Step 1: Write the docs** above. Copy the field names and values from Global Constraints. Don't invent new ones.
- [ ] **Step 2: Run full verification:**
  - `bash RPISoftware/scripts/smoke.sh`, expected to end with its success line;
  - `cd RPISoftware/simulator && python -m unittest -v`, expected `OK`;
  - `cd RPISoftware/mobile && flutter test && flutter analyze`, expected pass with no issues.
- [ ] **Step 3: Commit** `docs: earthquake detection, demo script and planned accelerometer`.
