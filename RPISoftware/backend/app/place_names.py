"""English and German names for the Romanian room, floor and flat names of the demo buildings.

Place names are building data, stored as the installer typed them ("Bucătărie", "Etaj 3").
A client that asks for English or German (`Accept-Language: en` / `de`) gets them in that
language: `localize()` rewrites the known names, with or without diacritics, and leaves every
other text alone.
Only the display changes; the stored names stay Romanian.
"""

from __future__ import annotations

import re
import unicodedata

# Romanian -> (English, German). Longer names first where one contains another ("Hol scară" / "Hol").
_NAMES: dict[str, tuple[str, str]] = {
    "Centrală termică": ("Boiler room", "Heizraum"),
    "Spații comune": ("Common areas", "Gemeinschaftsbereiche"),
    "Casa scării": ("Stairwell", "Treppenhaus"),
    "Hol scară": ("Stair hall", "Treppenflur"),
    "Scara principală": ("Main staircase", "Haupttreppe"),
    "Ieșirea din față": ("Front exit", "Vorderausgang"),
    "ieșire față": ("front exit", "Vorderausgang"),
    "Punct adunare": ("Assembly point", "Sammelstelle"),
    "parcare față": ("front car park", "vorderer Parkplatz"),
    "Altă cameră": ("Other room", "Anderer Raum"),
    "Baie mare": ("Large bathroom", "Großes Bad"),
    "Baie mică": ("Small bathroom", "Kleines Bad"),
    "Dormitor mare": ("Large bedroom", "Großes Schlafzimmer"),
    "Dormitor mic": ("Small bedroom", "Kleines Schlafzimmer"),
    "Bucătărie": ("Kitchen", "Küche"),
    "Dormitor": ("Bedroom", "Schlafzimmer"),
    "Sufragerie": ("Living room", "Wohnzimmer"),
    "Baie": ("Bathroom", "Badezimmer"),
    "Hol": ("Hallway", "Flur"),
    "Debara": ("Storage room", "Abstellraum"),
    "Balcon": ("Balcony", "Balkon"),
    "Garaj": ("Garage", "Garage"),
    "Subsol": ("Basement", "Keller"),
    "Mansardă": ("Attic", "Dachgeschoss"),
    "Parter": ("Ground floor", "Erdgeschoss"),
    "scară": ("stairs", "Treppe"),
}
_COLUMN = {"en": 0, "de": 1}
LANGUAGES = tuple(_COLUMN)  # the languages place names are shown in; Romanian is the stored text
# "Living" is the Romanian name too; English keeps "Living room" as it is, German translates both
_LIVING = {"en": (re.compile(r"(?<!\w)Living(?!\w)(?! room)"), "Living room"),
           "de": (re.compile(r"(?<!\w)Living(?: room)?(?!\w)"), "Wohnzimmer")}
_FLAT = re.compile(r"(?<!\w)Ap\. ?(\d+)")
_FLAT_WORD = {"en": "Apt.", "de": "Whg."}
_FLOOR = re.compile(r"(?<!\w)Etaj (\d+)")
_FLOOR_WORD = {"en": "Floor", "de": "Etage"}
_NODE_KIND = re.compile(r"· (aer|apă|apa)(?!\w)")
_KINDS = {"en": {"aer": "air", "apă": "water", "apa": "water"},
          "de": {"aer": "Luft", "apă": "Wasser", "apa": "Wasser"}}


def _plain(text: str) -> str:
    """Without diacritics: "Centrală termică" -> "Centrala termica"."""
    return "".join(c for c in unicodedata.normalize("NFD", text) if not unicodedata.combining(c))


def _table(column: int) -> dict[str, str]:
    table = {ro: names[column] for ro, names in _NAMES.items()}
    for ro, names in _NAMES.items():
        table.setdefault(_plain(ro), names[column])  # names typed without diacritics
    return table


_TABLES = {lang: _table(column) for lang, column in _COLUMN.items()}
_WORDS = re.compile(
    r"(?<!\w)(" + "|".join(re.escape(ro) for ro in sorted(_TABLES["en"], key=len, reverse=True)) + r")(?!\w)"
)


def localize(text: str, lang: str) -> str:
    """`text` with the known Romanian place names in `lang` (en | de; anything else returns `text`):
    "Bucătărie · Ap. 12" -> "Kitchen · Apt. 12" / "Küche · Whg. 12". Other text comes back unchanged."""
    if lang not in _COLUMN:
        return text
    table = _TABLES[lang]
    text = _WORDS.sub(lambda m: table[m.group(1)], text)
    living, name = _LIVING[lang]
    text = living.sub(name, text)
    text = _FLAT.sub(_FLAT_WORD[lang] + r" \1", text)
    text = _FLOOR.sub(_FLOOR_WORD[lang] + r" \1", text)
    return _NODE_KIND.sub(lambda m: "· " + _KINDS[lang][m.group(1)], text)


def english(text: str) -> str:
    """`text` with the known Romanian place names in English (localize(text, "en"))."""
    return localize(text, "en")


def german(text: str) -> str:
    """`text` with the known Romanian place names in German (localize(text, "de"))."""
    return localize(text, "de")
