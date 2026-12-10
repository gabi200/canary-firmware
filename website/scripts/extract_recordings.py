"""Builds website/data/recordings.json from the real air-node recordings.

Source: air_sensor/recordings/<run>/samples.jsonl (1 sample/s, firmware 1.1.0).
Run from the repository root:  python3 website/scripts/extract_recordings.py
"""

import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parents[2]
SRC = ROOT / "air_sensor" / "recordings"
OUT = ROOT / "website" / "data" / "recordings.json"

# run folder, channel, window start/end in seconds from the first sample (None = whole run)
RUNS = {
    "smoke": ("20261028-201250_smoke", "pm2_5", 560, 683),
    "cooking": ("20261028-183640_cooking", "pm2_5", None, None),
    "gas": ("20261101-222123_natural_gas", "gas", None, None),
}


def alarm_level(doc):
    """0 calm, 1 warning, 2 sounding: what the node itself showed."""
    state = doc["alarm"]["state"]
    if doc["alarm"]["sounding"] or state == "sounding":
        return 2
    return 1 if state == "warning" else 0


def value(doc, channel):
    return doc["particulate"]["pm2_5"] if channel == "pm2_5" else doc["gas"]["adc"]


def thresholds(doc, channel):
    if channel == "pm2_5":
        return doc["particulate"]["warn_pm2_5"], doc["particulate"]["danger_pm2_5"]
    return doc["gas"]["warn_adc"], doc["gas"]["danger_adc"]


def build(folder, channel, start, end):
    rows = [json.loads(line) for line in (SRC / folder / "samples.jsonl").open()]
    meta = json.loads((SRC / folder / "meta.json").read_text())
    t0 = rows[0]["ts"]
    window = [r for r in rows if (start is None or r["ts"] - t0 >= start) and (end is None or r["ts"] - t0 <= end)]
    w0 = window[0]["ts"]
    points, seen = [], set()
    for r in window:
        t = round(r["ts"] - w0)
        if t in seen:  # the logger occasionally writes one second twice
            continue
        seen.add(t)
        points.append([t, value(r["doc"], channel), alarm_level(r["doc"]), r["phase"]])
    warn, danger = thresholds(window[0]["doc"], channel)
    return {
        "started": meta["started"],
        "firmware": meta["device"]["firmware"],
        "channel": channel,
        "warn": warn,
        "danger": danger,
        "points": points,
    }


def main():
    data = {name: build(*spec) for name, spec in RUNS.items()}
    # self-check: the smoke run must contain the recorded rise and the sounding alarm
    smoke = data["smoke"]["points"]
    assert max(p[1] for p in smoke) == 1689, "smoke peak changed"
    assert any(p[2] == 2 for p in smoke), "smoke alarm never sounded"
    assert max(p[1] for p in data["cooking"]["points"]) < data["cooking"]["warn"], "cooking crossed warning"
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(data, separators=(",", ":")))
    print(f"wrote {OUT.relative_to(ROOT)}: " + ", ".join(f"{k} {len(v['points'])} pts" for k, v in data.items()))


if __name__ == "__main__":
    main()
