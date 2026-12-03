/**
 * Live Dynamic Evacuation Rerouting & Bottleneck Card.
 * Connects active incidents & spread forecast to the building's evacuation graph,
 * showing auto-blocked zones, safest exit paths per unit, and congested stairs/corridors.
 */
import { useLiveEvacuation } from "../api/intelligenceHooks";
import { useT } from "../i18n";
import { Card } from "./Card";

export function LiveEvacuationCard() {
  const { lang } = useT();
  const ro = lang === "ro";
  const q = useLiveEvacuation(true);
  const data = q.data;

  if (!data) {
    return (
      <Card title={ro ? "Rerutare evacuare live" : "Live Evacuation Rerouting"}>
        <div className="muted small">{ro ? "Se calculează rutele..." : "Computing live routes..."}</div>
      </Card>
    );
  }

  return (
    <Card title={ro ? "Rerutare evacuare live & blocaje" : "Live Evacuation Rerouting & Bottlenecks"}>
      <div className="row" style={{ gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
        <span className="pill neutral-pill">
          {ro ? "Zone blocate" : "Blocked"}: {data.blocked_zones.length || 0}
        </span>
        {data.at_risk_zones.length > 0 && (
          <span className="pill detection">
            {ro ? "Risc propagare" : "At-risk"}: {data.at_risk_zones.join(", ")}
          </span>
        )}
        {data.stranded_people > 0 && (
          <span className="pill alarm">
            {ro
              ? `${data.stranded_people} persoane fără cale liberă!`
              : `${data.stranded_people} people stranded!`}
          </span>
        )}
      </div>

      <div className="stack-sm">
        {data.routes.map((r) => (
          <div key={r.room_id} className="well">
            <div className="row" style={{ gap: 8, alignItems: "center" }}>
              <strong>{r.room_label}</strong>
              <span className="muted small">({r.people} {ro ? "pers." : "ppl"})</span>
              <div className="spacer" />
              {r.stranded ? (
                <span className="pill alarm">{ro ? "BLOCAT — necesită salvare" : "STRANDED — rescue needed"}</span>
              ) : (
                <span className={`pill ${r.uses_at_risk_zone ? "detection" : "ok-badge"}`}>
                  → {r.exit_label} ({r.length_m} m)
                </span>
              )}
            </div>
            {!r.stranded && (
              <div className="muted small" style={{ marginTop: 4 }}>
                {r.path.join(" → ")}
              </div>
            )}
          </div>
        ))}
      </div>

      {data.bottlenecks.length > 0 && (
        <div style={{ marginTop: 12 }}>
          <div className="panel-label" style={{ marginBottom: 6 }}>
            {ro ? "Încărcare coridoare / scări" : "Corridor & Stair Load"}
          </div>
          <div className="stack-xs">
            {data.bottlenecks.slice(0, 4).map((b) => (
              <div key={b.edge_id} className="row small" style={{ gap: 8 }}>
                <span className="grow">{b.label}</span>
                <span className="muted">{b.people} {ro ? "pers." : "ppl"}</span>
                <span className={`pill ${b.congested ? "alarm" : "neutral-pill"}`}>
                  ~{b.minutes_to_clear} min
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="muted small" style={{ marginTop: 10 }}>
        {ro
          ? "Estimare orientativă — nu înlocuiește marcajele certificate de evacuare."
          : data.advisory_label}
      </div>
    </Card>
  );
}
