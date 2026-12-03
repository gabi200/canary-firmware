/**
 * Ranked Rescue Priority Queue for emergency responders (ISU / dispatchers).
 * Elevates zones with explicit needs-help check-ins, unaccounted occupants, active hazards,
 * and the critical signal of a sensor going offline right after detecting presence.
 */
import { useRescuePriority } from "../api/intelligenceHooks";
import { useT } from "../i18n";
import { Card } from "./Card";

function formatReason(reason: string, ro: boolean): string {
  if (reason === "node_offline_after_presence") {
    return ro ? "Senzor căzut după detectare prezență" : "Node went offline after presence";
  }
  if (reason === "recent_presence") return ro ? "Prezență recentă radar/Wi-Fi" : "Recent radar/Wi-Fi presence";
  if (reason === "last_known_presence") return ro ? "Ultima prezență cunoscută" : "Last known presence";
  if (reason.startsWith("needs_help:")) {
    const n = reason.split(":")[1];
    return ro ? `${n} solicită ajutor` : `${n} needs help`;
  }
  if (reason.startsWith("unaccounted:")) {
    const n = reason.split(":")[1];
    return ro ? `${n} neconfirmați` : `${n} unaccounted`;
  }
  if (reason.startsWith("hazard:")) {
    return `${ro ? "Pericol" : "Hazard"}: ${reason.split(":")[1]}`;
  }
  if (reason.startsWith("spread_eta:")) {
    return `${ro ? "Propagare estimată" : "Spread ETA"}: ${reason.split(":")[1]}`;
  }
  return reason;
}

export function RescuePriorityCard() {
  const { lang } = useT();
  const ro = lang === "ro";
  const q = useRescuePriority(true);
  const items = q.data?.priorities ?? [];

  return (
    <Card title={ro ? "Ordine prioritate salvare (ISU)" : "Ranked Rescue Priority Queue"}>
      {items.length === 0 ? (
        <div className="muted small">
          {ro
            ? "Nicio zonă nu necesită prioritizare de salvare în acest moment."
            : "No zones currently flagged for rescue prioritization."}
        </div>
      ) : (
        <div className="stack-sm">
          {items.map((item) => (
            <div key={item.zone_id} className={`well rescue-row urgency-${item.urgency}`}>
              <div className="row" style={{ gap: 10, alignItems: "center" }}>
                <span className={`rank-badge urgency-${item.urgency}`}>#{item.rank}</span>
                <div className="grow">
                  <div style={{ fontWeight: 600 }}>
                    {item.label}
                    {item.offline_after_presence && (
                      <span className="pill alarm" style={{ marginLeft: 8 }}>
                        {ro ? "OFFLINE DUPĂ PREZENȚĂ" : "OFFLINE AFTER PRESENCE"}
                      </span>
                    )}
                  </div>
                  <div className="muted small" style={{ marginTop: 2 }}>
                    {item.reasons.map((r) => formatReason(r, ro)).join(" · ")}
                  </div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>
                    {item.priority_score}/100
                  </div>
                  <div className="muted small">{item.urgency.toUpperCase()}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
