/**
 * Incident Replay Scrubber: scrubs second-by-second through an incident's timeline,
 * animating zone states, triangulation confidence, uncertainty radius, and sensor readings.
 */
import { useEffect, useState } from "react";

import { useIncidentReplay } from "../api/intelligenceHooks";
import { pick, useT } from "../i18n";
import { fmtClock } from "../lib/time";
import { Card } from "./Card";

export function IncidentReplayScrubber({
  incidentId,
  zoneNames,
}: {
  incidentId: string;
  zoneNames: Map<string, string>;
}) {
  const { lang } = useT();
  const q = useIncidentReplay(incidentId);
  const frames = q.data?.frames ?? [];
  const [idx, setIdx] = useState(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    setIdx(0);
    setPlaying(false);
  }, [incidentId]);

  useEffect(() => {
    if (!playing || frames.length <= 1) return;
    const timer = window.setInterval(() => {
      setIdx((prev) => {
        if (prev >= frames.length - 1) {
          setPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 650);
    return () => window.clearInterval(timer);
  }, [playing, frames.length]);

  if (frames.length === 0) return null;
  const frame = frames[Math.min(idx, frames.length - 1)];

  return (
    <Card title={pick(lang, "Incident Replay Scrubber", "Reluare incident (Scrubber cronologic)", "Vorfallwiedergabe (Zeitleiste)")}>
      <div className="row" style={{ gap: 10, alignItems: "center", marginBottom: 10 }}>
        <button
          type="button"
          className="btn small-btn primary"
          onClick={() => {
            if (!playing && idx >= frames.length - 1) setIdx(0);
            setPlaying((p) => !p);
          }}
        >
          {playing ? (pick(lang, "Pause", "Pauză", "Pause")) : (pick(lang, "Play", "Redă", "Abspielen"))}
        </button>
        <input
          type="range"
          min={0}
          max={Math.max(0, frames.length - 1)}
          value={Math.min(idx, frames.length - 1)}
          onChange={(e) => {
            setPlaying(false);
            setIdx(Number(e.target.value));
          }}
          className="grow"
          aria-label="Replay timeline"
        />
        <span className="mono small">
          +{frame.elapsed_s}s ({fmtClock(frame.ts, lang)})
        </span>
      </div>

      <div className="well">
        <div className="row" style={{ gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <span className={`pill ${frame.incident_state}`}>{frame.incident_state}</span>
          {frame.source_zone_id && (
            <span className="small">
              {pick(lang, "Source", "Sursă", "Quelle")}:{" "}
              <strong>{zoneNames.get(frame.source_zone_id) ?? frame.source_zone_id}</strong> (
              {Math.round(frame.confidence * 100)}%, ±{frame.uncertainty_radius_m} m)
            </span>
          )}
          <div className="spacer" />
          {frame.event_reason && <span className="muted small mono">{frame.event_reason}</span>}
        </div>

        {Object.keys(frame.sensor_values).length > 0 && (
          <div className="chip-row" style={{ marginTop: 8 }}>
            {Object.entries(frame.sensor_values).map(([k, v]) => (
              <span key={k} className="pill neutral-pill mono">
                {k}: {v}
              </span>
            ))}
          </div>
        )}
      </div>
    </Card>
  );
}
