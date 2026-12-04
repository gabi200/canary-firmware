"""English names for the Romanian room, floor and flat names of the demo buildings.

Place names are building data, stored as the installer typed them ("Bucătărie", "Etaj 3").
A client that asks for English (`Accept-Language: en`) gets them in English: `english()`
rewrites the known names, with or without diacritics, and leaves every other text alone.
Only the display changes; the stored names stay Romanian.
"""

from __future__ import annotations

import re
import unicodedata

# Romanian -> English. Longer names first where one contains another ("Hol scară" / "Hol").
_NAMES: dict[str, str] = {
    "Centrală termică": "Boiler room",
    "Spații comune": "Common areas",
    "Casa scării": "Stairwell",
    "Hol scară": "Stair hall",
    "Scara principală": "Main staircase",
    "Ieșirea din față": "Front exit",
    "ieșire față": "front exit",
    "Punct adunare": "Assembly point",
    "parcare față": "front car park",
    "Altă cameră": "Other room",
    "Baie mare": "Large bathroom",
    "Baie mică": "Small bathroom",
    "Dormitor mare": "Large bedroom",
    "Dormitor mic": "Small bedroom",
    "Bucătărie": "Kitchen",
    "Dormitor": "Bedroom",
    "Sufragerie": "Living room",
    "Baie": "Bathroom",
    "Hol": "Hallway",
    "Debara": "Storage room",
    "Balcon": "Balcony",
    "Garaj": "Garage",
    "Subsol": "Basement",
    "Mansardă": "Attic",
    "Parter": "Ground floor",
    "scară": "stairs",
}


def _plain(text: str) -> str:
    """Without diacritics: "Centrală termică" -> "Centrala termica"."""
    return "".join(c for c in unicodedata.normalize("NFD", text) if not unicodedata.combining(c))


def _table() -> dict[str, str]:
    table = dict(_NAMES)
    for ro, en in _NAMES.items():
        table.setdefault(_plain(ro), en)  # names typed without diacritics
    return table


_TABLE = _table()
_WORDS = re.compile(
    r"(?<!\w)(" + "|".join(re.escape(ro) for ro in sorted(_TABLE, key=len, reverse=True)) + r")(?!\w)"
)
# "Living" is the Romanian name too; only the bare word becomes "Living room"
_LIVING = re.compile(r"(?<!\w)Living(?!\w)(?! room)")
_FLAT = re.compile(r"(?<!\w)Ap\. ?(\d+)")
_FLOOR = re.compile(r"(?<!\w)Etaj (\d+)")
_NODE_KIND = re.compile(r"· (aer|apă|apa)(?!\w)")
_KINDS = {"aer": "air", "apă": "water", "apa": "water"}


def english(text: str) -> str:
    """`text` with the known Romanian place names in English ("Bucătărie · Ap. 12" ->
    "Kitchen · Apt. 12"). Text without them comes back unchanged."""
    text = _WORDS.sub(lambda m: _TABLE[m.group(1)], text)
    text = _LIVING.sub("Living room", text)
    text = _FLAT.sub(r"Apt. \1", text)
    text = _FLOOR.sub(r"Floor \1", text)
    return _NODE_KIND.sub(lambda m: "· " + _KINDS[m.group(1)], text)
