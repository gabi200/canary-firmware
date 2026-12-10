/**
 * Live Dynamic Evacuation Rerouting & Bottleneck Card.
 * Connects active incidents & spread forecast to the building's evacuation graph,
 * showing auto-blocked zones, safest exit paths per unit, and congested stairs/corridors.
 */
import { useLiveEvacuation } from "../api/intelligenceHooks";
import { pick, useT } from "../i18n";
import { Card } from "./Card";

export function LiveEvacuationCard() {
  const { lang } = useT();
  const q = useLiveEvacuation(true);
  const data = q.data;

  if (q.isError || !data || data.routing_status === "unavailable") {
    return (
      <Card title={pick(lang, "Live Evacuation Rerouting", "Rerutare evacuare live", "Live-Umleitung der Evakuierung")}>
        {q.isError ? (
          <div className="err" role="alert">{pick(lang, "Could not load evacuation routes.", "Nu s-au putut încărca rutele.", "Evakuierungswege konnten nicht geladen werden.")}</div>
        ) : !data ? (
          <div className="muted small" role="status">{pick(lang, "Computing live routes…", "Se calculează rutele…", "Live-Wege werden berechnet…")}</div>
        ) : (
          <div className="muted small" role="status">
            {pick(lang, "Routing unavailable. A verified evacuation map or zone mapping is missing.", "Rute indisponibile. Lipsește o hartă de evacuare verificată sau o corespondență a zonelor.", "Wegeführung nicht verfügbar. Es fehlt ein geprüfter Evakuierungsplan oder eine Bereichszuordnung.")}
            {data.unmapped_hazard_zones.length > 0 && (
              <div>{pick(lang, "Unmapped hazard zones", "Zone de risc nemapate", "Nicht zugeordnete Gefahrenbereiche")}: {data.unmapped_hazard_zones.join(", ")}</div>
            )}
          </div>
        )}
      </Card>
    );
  }

  return (
    <Card title={pick(lang, "Live Evacuation Rerouting & Bottlenecks", "Rerutare evacuare live & blocaje", "Live-Umleitung der Evakuierung & Engpässe")}>
      <div className="row" style={{ gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
        <span className="pill neutral-pill">
          {pick(lang, "Blocked", "Zone blocate", "Blockiert")}: {data.blocked_zones.length || 0}
        </span>
        {data.at_risk_zones.length > 0 && (
          <span className="pill detection">
            {pick(lang, "At-risk", "Risc propagare", "Gefährdet")}: {data.at_risk_zones.join(", ")}
          </span>
        )}
        {data.stranded_people != null && data.stranded_people > 0 && (
          <span className="pill alarm">
            {pick(lang, `${data.stranded_people} people stranded!`, `${data.stranded_people} persoane fără cale liberă!`, `${data.stranded_people} Personen ohne freien Weg!`)}
          </span>
        )}
      </div>

      <div className="stack-sm">
        {data.routes.map((r) => (
          <div key={r.room_id} className="well">
            <div className="row" style={{ gap: 8, alignItems: "center" }}>
              <strong>{r.room_label}</strong>
              <span className="muted small">({r.people} {pick(lang, "ppl", "pers.", "Pers.")})</span>
              <div className="spacer" />
              {r.stranded ? (
                <span className="pill alarm">{pick(lang, "STRANDED — rescue needed", "BLOCAT — necesită salvare", "EINGESCHLOSSEN — Rettung nötig")}</span>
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
            {pick(lang, "Corridor & Stair Load", "Încărcare coridoare / scări", "Auslastung von Fluren & Treppen")}
          </div>
          <div className="stack-xs">
            {data.bottlenecks.slice(0, 4).map((b) => (
              <div key={b.edge_id} className="row small" style={{ gap: 8 }}>
                <span className="grow">{b.label}</span>
                <span className="muted">{b.people} {pick(lang, "ppl", "pers.", "Pers.")}</span>
                <span className={`pill ${b.congested ? "alarm" : "neutral-pill"}`}>
                  ~{b.minutes_to_clear} min
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="muted small" style={{ marginTop: 10 }}>
        {pick(
          lang,
          data.advisory_label,
          "Simulare demo cu rute și număr de persoane ilustrative.",
          "Demo-Simulation mit beispielhaften Wegen und Personenzahlen.",
        )}
      </div>
    </Card>
  );
}
