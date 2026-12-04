"""English responses show the building's Romanian place names in English; Romanian ones are untouched."""

from __future__ import annotations

from app.place_names import english
from tests.conftest import auth_token

ZONES = "/api/v1/buildings/bld_007/zones"


def test_english_rewrites_room_and_flat():
    assert english("Bucătărie · Ap. 12") == "Kitchen · Apt. 12"


def test_english_accepts_names_without_diacritics():
    assert english("Centrala termica") == "Boiler room"


def test_english_rewrites_floor_stairs_and_exit_in_a_route():
    assert english("Etaj 3 → scară → ieșire față") == "Floor 3 → stairs → front exit"


def test_bare_living_becomes_living_room_but_living_room_is_kept():
    assert english("Living") == "Living room"
    assert english("Living room") == "Living room"


def test_other_text_is_unchanged():
    assert english("Ana Popescu") == "Ana Popescu"


async def _zone_labels(client, lang: str) -> dict[str, str]:
    headers = {"Authorization": f"Bearer {await auth_token(client, 'mihai')}", "Accept-Language": lang}
    resp = await client.get(ZONES, headers=headers)
    assert resp.status_code == 200, resp.text
    return {z["id"]: z["label"] for z in resp.json()}


async def test_zones_are_in_english_for_en_and_romanian_for_ro(client):
    assert (await _zone_labels(client, "en"))["zone_kitchen"] == "Kitchen"
    assert (await _zone_labels(client, "ro"))["zone_kitchen"] == "Bucătărie"
