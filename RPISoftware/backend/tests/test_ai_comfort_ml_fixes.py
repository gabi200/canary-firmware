import asyncio
import json
import threading
from unittest.mock import Mock

import pytest
from sqlalchemy import select

from app.ai import llm
from app.ai.verifier import verify_brief
from app.models import Building, Incident, Node, NodeStatus, SignatureAssessmentRow, StaffBuilding, User, Zone


def test_comfort_joins_nodes_and_respects_resident_scope(intelligence_client):
    client, sessions = intelligence_client

    async def add_status():
        async with sessions.begin() as session:
            session.add(Building(id="bld_other", name="Other"))
            session.add(Zone(id="zone_other_unit", building_id="bld_007", floor_id="flr_03",
                             unit_id="unit_0313", label="Other unit"))
            session.add_all([
                Node(id="comfort-air", kind="air", mqtt_base="comfort-air",
                     building_id="bld_007", zone_id="zone_kitchen"),
                Node(id="private-air", kind="air", mqtt_base="private-air",
                     building_id="bld_007", zone_id="zone_other_unit"),
            ])
            await session.flush()
            for node_id in ("comfort-air", "private-air"):
                session.add(NodeStatus(node_id=node_id, uptime_ms=1000, payload={
                    "climate": {"temperature_c": 24.5, "humidity_percent": 60},
                    "gas": {"adc": 450},
                }))

    client.portal.call(add_status)
    ana = client.post("/api/v1/auth/token", json={"username": "ana"}).json()["access_token"]
    headers = {"Authorization": f"Bearer {ana}"}
    assert client.get("/api/v1/buildings/bld_other/comfort", headers=headers).status_code == 404
    response = client.get("/api/v1/buildings/bld_007/comfort", headers=headers)
    assert response.status_code == 200
    result = response.json()
    zones = {z["zone_id"]: z for z in result["zones"]}
    assert zones["zone_kitchen"]["temperature_c"] == 24.5
    assert "zone_hallway" in zones
    assert "zone_other_unit" not in zones
    assert {r["device_id"] for r in result["mq5_compensation"]} == {"comfort-air"}


def test_brief_stream_rejects_all_clear_and_accepts_grounded_decimal(intelligence_client, monkeypatch):
    client, sessions = intelligence_client

    async def add_confidence():
        async with sessions.begin() as session:
            row = await session.get(Incident, "inc_open")
            row.est_source_zone_id = "zone_boiler"
            row.triangulation_confidence = 0.125

    client.portal.call(add_confidence)

    async def result(text):
        yield text

    def brief(text):
        monkeypatch.setattr(llm, "chat_stream", lambda *_: result(text))
        response = client.get("/api/v1/incidents/inc_open/brief/stream")
        assert response.status_code == 200
        return [json.loads(line[6:]) for line in response.text.splitlines() if line.startswith("data: ")]

    events = brief("The incident is over. All clear and safe to return.")
    assert events[-1]["source"] == "template"
    assert events[-1]["fallback_reason"].startswith("verification_failed:")
    assert all(e["type"] != "chunk" for e in events)
    assert "All clear" not in events[-1]["text"]
    events = brief("The alarm is active. Source confidence is 12.5%.")
    assert events[-1]["source"] == "llm"
    assert events[-1]["verified"] is True
    events = brief("The alarm is active. Source confidence is 12.4%.")
    assert events[-1]["source"] == "template"
    decimal = verify_brief("The current reading is 12.5 ppm.", {"reading": 12.5, "state": "alarm"})
    assert decimal.ok and decimal.checked_numbers == ["12.5"]


@pytest.mark.parametrize(("token", "reading", "grounded"), [
    ("1,800", 1800, True),
    ("1,8", 1.8, True),
    ("1.8", 1.8, True),
    ("1,800", 1.8, False),
    ("1,800,000", 1800000, True),
    ("1,800.5", 1800.5, True),
    ("0,125", 125, False),
    ("0.125", 0.125, True),
    ("1.800", 1.8, False),
    ("1.800", 1800, False),
    ("1.800", [1.8, 1800], True),
    ("1.800", "1.800", False),
    ("1.800.000", 1800000, False),
    ("1,80,000", "1,80,000", False),
    ("1,,800", "1,,800", False),
])
def test_brief_number_grounding(token, reading, grounded):
    result = verify_brief(f"The current reading is {token} ppm.", {"reading": reading, "state": "alarm"})
    assert result.checked_numbers == [token]
    assert result.ok is grounded


@pytest.mark.parametrize(("token", "confidence", "grounded"), [
    ("12,5", 0.125, True),
    ("1.800", 0.018, False),
    ("1.800", [0.018, "1800%"], True),
    ("12,5,0", "12,5,0%", False),
])
def test_brief_percent_grounding(token, confidence, grounded):
    result = verify_brief(f"Source confidence is {token}%.", {"confidence": confidence})
    assert result.checked_numbers == [f"{token}%"]
    assert result.ok is grounded


@pytest.mark.parametrize("phrase", [
    "Residents may return", "The situation is under control", "The area is clear",
    "There is no active threat", "Residents are all safe", "It's safe", "It’s safe",
    "Situația este sub control", "Situatia este sub control",
    "Zona este sigură", "Zona este sigura", "Pericolul a trecut",
    "Locatarii se pot întoarce", "Locatarii se pot intoarce",
    "Totul este în regulă", "Totul este in regula",
    "The building is safe", "Everyone is now safe", "All residents are safe",
    "The emergency has been resolved", "The evacuation is over", "Under control",
    "The building has been declared safe", "Not everyone is safe. The incident is over",
    "Clădirea este în siguranță", "Toți locatarii sunt în siguranță", "Sub control",
])
def test_brief_rejects_all_clear_in_english_and_romanian(phrase):
    text = f"Status update. {phrase}."
    assert "contradicts_active_alarm" in verify_brief(text, {"state": "alarm"}).reasons
    assert "contradicts_active_alarm" in verify_brief(text, {"building_state": "evacuation"}).reasons
    assert verify_brief(text, {"state": "resolution"}).ok


@pytest.mark.parametrize("phrase", [
    "4 residents are safe", "CO is over 100 ppm", "Hallway sensor is normal", "Exit B is safe",
    "Hallway sensor: normal", "Exit B: safe",
    "4 locatari sunt in siguranta", "iesirea B este sigura",
    "Not under control", "No longer under control", "The incident is not under control",
    "Not everyone is safe", "The alarm is no longer under control",
    "Nu este sub control", "Nu se pot intoarce", "Încă nu se pot întoarce",
    "Clădirea încă nu este în siguranță", "Nu toți locatarii sunt în siguranță",
])
def test_brief_accepts_local_status_and_negated_claims(phrase):
    facts = {"state": "evacuation", "confirmed_safe": 4, "reading": 100}
    assert verify_brief(f"Status update. {phrase}.", facts).ok


@pytest.mark.parametrize("stop", ["close", "cancel", "deadline", "header_deadline"])
async def test_llm_stream_interrupts_http_and_releases_slot(monkeypatch, stop):
    disconnected = asyncio.Event()
    finish = asyncio.Event()

    async def serve(reader, writer):
        try:
            headers = await reader.readuntil(b"\r\n\r\n")
            length = next(int(line.split(b":")[1]) for line in headers.splitlines()
                          if line.lower().startswith(b"content-length:"))
            await reader.readexactly(length)
            if stop == "header_deadline":
                writer.write(b"HTTP/1.1 200 OK\r\nX-Slow: ")
            else:
                writer.write(b"HTTP/1.1 200 OK\r\nConnection: close\r\n\r\n")
                for content in ("<th", "ink>hidden</TH", "INK>Visible"):
                    writer.write(json.dumps({"message": {"content": content}}).encode() + b"\n")
            await writer.drain()
            if stop.endswith("deadline"):
                while not reader.at_eof() and not finish.is_set():
                    writer.write(b" " if stop == "header_deadline" else b"\n")
                    await writer.drain()
                    await asyncio.sleep(0.02)
            else:
                await reader.read()
        except ConnectionError:
            pass
        finally:
            writer.close()
            disconnected.set()

    server = await asyncio.start_server(serve, "127.0.0.1", 0)
    monkeypatch.setattr(llm.settings, "llm_url", f"http://127.0.0.1:{server.sockets[0].getsockname()[1]}")
    monkeypatch.setattr(llm, "_online", True)
    monkeypatch.setattr(llm, "_slot", asyncio.Semaphore(1))
    monkeypatch.setattr(llm, "CHAT_TIMEOUT_S", 0.4 if stop.endswith("deadline") else 5)
    stream = llm.chat_stream("system", "user")
    try:
        if stop != "header_deadline":
            assert await asyncio.wait_for(anext(stream), 1) == "Visible"
        if stop == "close":
            await asyncio.wait_for(stream.aclose(), 1)
        elif stop == "cancel":
            pending = asyncio.create_task(anext(stream))
            await asyncio.sleep(0)
            pending.cancel()
            with pytest.raises(asyncio.CancelledError):
                await pending
        else:
            with pytest.raises(StopAsyncIteration):
                await asyncio.wait_for(anext(stream), 1)
        await asyncio.wait_for(disconnected.wait(), 1)
        await asyncio.wait_for(llm._slot.acquire(), 1)
        llm._slot.release()
    finally:
        finish.set()
        await stream.aclose()
        server.close()
        await server.wait_closed()


@pytest.mark.parametrize("streaming", [False, True])
async def test_llm_releases_slot_when_executor_submission_fails(monkeypatch, streaming):
    def fail(*_):
        raise ValueError("could not submit LLM request")

    monkeypatch.setattr(llm.settings, "llm_url", "http://localhost")
    monkeypatch.setattr(llm, "_online", True)
    monkeypatch.setattr(llm, "_slot", asyncio.Semaphore(1))
    monkeypatch.setattr(asyncio.get_running_loop(), "run_in_executor", fail)
    if streaming:
        assert [chunk async for chunk in llm.chat_stream("system", "user")] == []
    else:
        assert await llm.chat("system", "user") is None
    assert not llm._slot.locked()


async def test_llm_releases_slot_when_stream_setup_fails(monkeypatch):
    def fail():
        raise ValueError("could not create queue")

    monkeypatch.setattr(llm.settings, "llm_url", "http://localhost")
    monkeypatch.setattr(llm, "_online", True)
    monkeypatch.setattr(llm, "_slot", asyncio.Semaphore(1))
    monkeypatch.setattr(llm.asyncio, "Queue", fail)
    with pytest.raises(ValueError, match="could not create queue"):
        await anext(llm.chat_stream("system", "user"))
    assert not llm._slot.locked()


async def test_llm_worker_done_handles_cancelled_future(monkeypatch):
    slot = asyncio.Semaphore(0)
    loop = asyncio.get_running_loop()
    job = loop.create_future()
    errors = []
    handler = loop.get_exception_handler()
    monkeypatch.setattr(llm, "_slot", slot)
    monkeypatch.setattr(loop, "run_in_executor", lambda *_: job)
    loop.set_exception_handler(lambda _, context: errors.append(context))
    try:
        job.cancel()
        assert llm._start_chat_worker(lambda: None) is job
        await asyncio.sleep(0)
    finally:
        loop.set_exception_handler(handler)
    assert not errors
    assert not slot.locked()


async def test_llm_stream_strips_split_think_tags_and_holds_slot_until_worker_exits(monkeypatch):
    open_worker = threading.Event()
    interrupted = threading.Event()
    closing_response = threading.Event()

    class Response:
        status = 200

        def __enter__(self):
            return self

        def __exit__(self, *_):
            closing_response.set()
            open_worker.wait(timeout=5)

        def __iter__(self):
            for text in ("<th", "ink>hidden</TH", "INK>Visible"):
                yield json.dumps({"message": {"content": text}}).encode()
            interrupted.wait(timeout=5)

    monkeypatch.setattr(llm.settings, "llm_url", "http://localhost")
    monkeypatch.setattr(llm, "_online", True)
    monkeypatch.setattr(llm, "_slot", asyncio.Semaphore(1))
    connection = Mock()
    connection.sock.shutdown.side_effect = lambda _: interrupted.set()
    connection.getresponse.return_value = Response()
    monkeypatch.setattr(llm.http.client, "HTTPConnection", Mock(return_value=connection))
    stream = llm.chat_stream("system", "user")
    try:
        assert await asyncio.wait_for(anext(stream), 1) == "Visible"
        await asyncio.wait_for(stream.aclose(), 1)
        assert await asyncio.to_thread(closing_response.wait, 1)
        assert llm._slot.locked()
    finally:
        open_worker.set()
        await asyncio.wait_for(llm._slot.acquire(), 1)
        llm._slot.release()


async def test_llm_cancelled_chat_holds_slot_until_worker_exits(monkeypatch):
    finish = threading.Event()
    waiting = threading.Event()

    def request(*_):
        waiting.set()
        finish.wait(timeout=5)
        return b'{"message":{"content":"Answer"}}'

    monkeypatch.setattr(llm.settings, "llm_url", "http://localhost")
    monkeypatch.setattr(llm, "_online", True)
    monkeypatch.setattr(llm, "_slot", asyncio.Semaphore(1))
    monkeypatch.setattr(llm, "_request", request)
    chat = asyncio.create_task(llm.chat("system", "user"))
    try:
        assert await asyncio.to_thread(waiting.wait, 1)
        chat.cancel()
        with pytest.raises(asyncio.CancelledError):
            await asyncio.wait_for(chat, 1)
        assert llm._slot.locked()
    finally:
        finish.set()
        await asyncio.wait_for(llm._slot.acquire(), 1)
        llm._slot.release()


def test_qa_word_boundaries_and_selected_incident_status(intelligence_client):
    client, sessions = intelligence_client

    async def add_closed():
        async with sessions.begin() as session:
            session.add(Incident(id="inc_closed", building_id="bld_007", primary_zone_id="zone_kitchen",
                                 hazard_type="combustible_gas", state="resolution"))

    client.portal.call(add_closed)
    url = "/api/v1/buildings/bld_007/ask"
    result = client.post(url, json={"question": "Confirm the corridor and whole building status"}).json()
    assert result["intent"] == "summary"
    assert "1 active incident" in result["answer"]
    assert client.post(url, json={"question": "CO levels?"}).json()["intent"] == "readings"
    for selected, expected in (("inc_closed", "closed"), ("unknown_incident", "not found")):
        result = client.post(url, json={"question": "Where is the incident source?", "incident_id": selected}).json()
        assert expected in result["answer"].lower()
        assert "1 active incident" in result["answer"]


def test_ml_feedback_targets_exact_assessment_and_never_copies_gbt(intelligence_client):
    client, sessions = intelligence_client

    async def add_assessments():
        async with sessions.begin() as session:
            session.add(User(id="usr_other_manager", username="other_manager",
                             display_name="Other Manager", role="hoa_manager"))
            await session.flush()
            session.add(StaffBuilding(user_id="usr_other_manager", building_id="bld_live"))
            session.add(Incident(id="inc_other", building_id="bld_live", primary_zone_id="zone_live",
                                 hazard_type="co", state="verification"))
            session.add_all([
                SignatureAssessmentRow(incident_id="inc_open", node_id="old", label="cooking",
                                       confidence=0.8, shadow_label="steam", shadow_confidence=0.7),
                SignatureAssessmentRow(incident_id="inc_open", node_id="new", label="gas_leak", confidence=0.9),
                SignatureAssessmentRow(incident_id="inc_other", node_id="other", label="steam", confidence=0.7),
            ])
        async with sessions() as session:
            return dict((await session.execute(select(SignatureAssessmentRow.node_id, SignatureAssessmentRow.id))).all())

    ids = client.portal.call(add_assessments)
    url = "/api/v1/buildings/bld_007/ml"
    summary = client.get(f"{url}/summary").json()
    assert all(a["gbt_label"] is None and a["gbt_confidence"] is None for a in summary["recent_assessments"])
    response = client.post(f"{url}/feedback", json={"assessment_id": ids["old"], "operator_label": "cooking"})
    assert response.status_code == 200
    result = response.json()
    assert (result["rules_label"], result["rf_label"], result["gbt_label"]) == ("cooking", "steam", None)
    assert result["assessment_id"] == ids["old"]
    assert client.post(f"{url}/feedback", json={
        "assessment_id": ids["other"], "operator_label": "steam",
    }).status_code == 404
    other_manager = client.post("/api/v1/auth/token", json={"username": "other_manager"}).json()["access_token"]
    headers = {"Authorization": f"Bearer {other_manager}"}
    assert client.get("/api/v1/buildings/bld_live/ml/summary", headers=headers).status_code == 200
    assert client.post(f"{url}/feedback", json={
        "assessment_id": ids["old"], "operator_label": "cooking",
    }, headers=headers).status_code in (403, 404)

    second = client.post(f"{url}/feedback", json={"assessment_id": ids["new"], "operator_label": "gas_leak"})
    assert second.status_code == 200
    exported = client.get(f"{url}/export")
    assert exported.status_code == 200
    records = exported.json()["records"]
    assert exported.json()["count"] == len(records) == 2
    assert [(row["id"], row["assessment_id"], row["operator_label"]) for row in records] == [
        (second.json()["id"], ids["new"], "gas_leak"),
        (result["id"], ids["old"], "cooking"),
    ]
    limited = client.get(f"{url}/export", params={"limit": 1})
    assert limited.status_code == 200
    assert limited.json()["count"] == 1
    assert limited.json()["records"] == records[:1]
    assert client.get(f"{url}/export", params={"limit": 5001}).status_code == 422
