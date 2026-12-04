"""Test config: SQLite-backed app, no MQTT. Env is set BEFORE importing app modules
so the cached Settings pick up the test database. A CANARY_DATABASE_URL of
postgresql+asyncpg://... runs the same suite against Postgres."""

from __future__ import annotations

import os
import pathlib
from contextlib import asynccontextmanager
from datetime import datetime, timezone

os.environ.setdefault("CANARY_DATABASE_URL", "sqlite+aiosqlite:///./test_canary.db")
os.environ["CANARY_MQTT_ENABLED"] = "false"
os.environ["CANARY_AUTO_CREATE_SCHEMA"] = "false"
os.environ["CANARY_AUTO_SEED"] = "false"
os.environ.setdefault("CANARY_DEFAULT_BUILDING_ID", "bld_007")  # hardware tests land here
os.environ.setdefault("CANARY_DEFAULT_ZONE_ID", "zone_hallway")
os.environ["CANARY_JWT_SECRET"] = "test-secret"
os.environ["CANARY_CARE_KEY"] = "dGVzdC1vbmx5LWNhcmUta2V5LTMyLWJ5dGVzLWxvbmc="  # Fernet test key

import pytest  # noqa: E402
import pytest_asyncio  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402
from httpx import ASGITransport, AsyncClient  # noqa: E402
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine  # noqa: E402

from app import demo_bridge, seismic  # noqa: E402
from app.config import settings  # noqa: E402
from app.db import Base, SessionLocal, engine, get_session, init_db  # noqa: E402
from app.main import app  # noqa: E402
from app.models import Incident  # noqa: E402
from app.notify import escalation  # noqa: E402
from app.seed import seed  # noqa: E402

# the database file plus its WAL side files (SQLite runs in WAL mode)
_DB_FILES = [pathlib.Path(f"./test_canary.db{suffix}") for suffix in ("", "-wal", "-shm")]


def _remove_db_files() -> None:
    for path in _DB_FILES:
        path.unlink(missing_ok=True)


async def _drop_tables() -> None:
    """Postgres has no file to delete: drop every table, init_db then creates them afresh."""
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)


@pytest_asyncio.fixture
async def client() -> AsyncClient:
    if settings.is_postgres:
        await _drop_tables()
    else:
        _remove_db_files()
    await init_db()
    async with SessionLocal() as session:
        await seed(session)

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as c:
        yield c

    await demo_bridge.drain()
    await seismic.drain()
    await engine.dispose()
    _remove_db_files()


async def auth_token(client: AsyncClient, username: str) -> str:
    resp = await client.post("/api/v1/auth/token", json={"username": username})
    assert resp.status_code == 200, resp.text
    return resp.json()["access_token"]


def telemetry(device_id: str, sensor_type: str, value: float, *, zone_id: str, unit_id: str,
              epoch: int = 1, seq: int = 1, units: str = "ppm", edge_state: str = "normal") -> dict:
    return {
        "schema": "canary.telemetry.v1",
        "device_id": device_id,
        "sensor_type": sensor_type,
        "location": {"building_id": "bld_007", "floor_id": "flr_03", "unit_id": unit_id, "zone_id": zone_id},
        "value": value,
        "units": units,
        "edge_state": edge_state,
        "epoch": epoch,
        "seq": seq,
    }


@pytest.fixture
def intelligence_client(tmp_path, monkeypatch):
    test_engine = create_async_engine(f"sqlite+aiosqlite:///{tmp_path / 'intelligence.db'}")
    sessions = async_sessionmaker(test_engine, expire_on_commit=False)

    @asynccontextmanager
    async def lifespan(_app):
        async with test_engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
        async with sessions() as session:
            await seed(session)
            session.add(Incident(
                id="inc_open", building_id="bld_007", primary_zone_id="zone_boiler",
                hazard_type="co", state="escalation", severity="critical",
                opened_ts=datetime.now(timezone.utc),
            ))
            await session.commit()
        try:
            yield
        finally:
            await demo_bridge.drain()
            await seismic.drain()
            await escalation.stop()
            await test_engine.dispose()

    async def test_session():
        async with sessions() as session:
            yield session

    monkeypatch.setattr(app.router, "lifespan_context", lifespan)
    monkeypatch.setitem(app.dependency_overrides, get_session, test_session)
    monkeypatch.setattr(escalation, "SessionLocal", sessions)
    monkeypatch.setattr(demo_bridge, "SessionLocal", sessions)
    monkeypatch.setattr(seismic, "SessionLocal", sessions)
    with TestClient(app, headers={"Accept-Language": "en"}) as client:
        token = client.post("/api/v1/auth/token", json={"username": "mihai"}).json()["access_token"]
        client.headers["Authorization"] = f"Bearer {token}"
        yield client, sessions
