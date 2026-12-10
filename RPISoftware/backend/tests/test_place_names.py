"""English and German responses show the building's Romanian place names in that language;
Romanian ones are untouched."""

from __future__ import annotations

from app.i18n import DE, RO, language, translate
from app.place_names import english, german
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
    assert german("Ana Popescu") == "Ana Popescu"


def test_german_rewrites_rooms_flats_floors_and_routes():
    assert german("Bucătărie · Ap. 12") == "Küche · Whg. 12"
    assert german("Centrala termica") == "Heizraum"
    assert german("Etaj 3 → scară → ieșire față") == "Etage 3 → Treppe → Vorderausgang"
    assert german("Living") == german("Living room") == german("Sufragerie") == "Wohnzimmer"
    assert german("Hol · apă") == "Flur · Wasser"


def test_german_catalog_covers_every_romanian_entry():
    assert set(DE) == set(RO)


def test_german_language_and_translated_template():
    assert language("de-DE,en;q=0.5") == "de"
    assert translate("de", "Estimated source: {zone}, confidence {confidence}%.",
                     zone="Bucătărie", confidence=80) == "Geschätzte Quelle: Küche, Konfidenz 80 %."


async def _zone_labels(client, lang: str) -> dict[str, str]:
    headers = {"Authorization": f"Bearer {await auth_token(client, 'mihai')}", "Accept-Language": lang}
    resp = await client.get(ZONES, headers=headers)
    assert resp.status_code == 200, resp.text
    return {z["id"]: z["label"] for z in resp.json()}


async def test_zones_are_in_english_for_en_german_for_de_and_romanian_for_ro(client):
    assert (await _zone_labels(client, "en"))["zone_kitchen"] == "Kitchen"
    assert (await _zone_labels(client, "de"))["zone_kitchen"] == "Küche"
    assert (await _zone_labels(client, "ro"))["zone_kitchen"] == "Bucătărie"
