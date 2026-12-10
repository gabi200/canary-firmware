/**
 * Ranked Rescue Priority Queue for emergency responders (ISU / dispatchers).
 * Elevates zones with explicit needs-help check-ins, unaccounted occupants, active hazards,
 * and the critical signal of a sensor going offline right after detecting presence.
 */
import { useRescuePriority } from "../api/intelligenceHooks";
import { pick, useT, type Lang } from "../i18n";
import { Card } from "./Card";

function formatReason(reason: string, lang: Lang, hasZone: boolean): string {
  const unit = hasZone ? (pick(lang, " (unit)", " (locuință)", " (Wohnung)")) : "";
  if (reason === "node_offline_after_presence") {
    return pick(lang, "Node went offline after presence", "Senzor căzut după detectare prezență", "Knoten nach erkannter Anwesenheit offline");
  }
  if (reason === "recent_presence") return pick(lang, "Recent radar/Wi-Fi presence", "Prezență recentă radar/Wi-Fi", "Kürzliche Anwesenheit (Radar/WLAN)");
  if (reason === "last_known_presence") return pick(lang, "Last known presence", "Ultima prezență cunoscută", "Zuletzt bekannte Anwesenheit");
  if (reason.startsWith("needs_help:")) {
    const n = reason.split(":")[1];
    return pick(lang, `${n} ${n === "1" ? "needs" : "need"} help${unit}`, `${n} solicită ajutor${unit}`, `${n} ${n === "1" ? "braucht" : "brauchen"} Hilfe${unit}`);
  }
  if (reason.startsWith("unaccounted:")) {
    const n = reason.split(":")[1];
    return pick(lang, `${n} without a response${unit}`, `${n} fără răspuns${unit}`, `${n} ohne Antwort${unit}`);
  }
  if (reason.startsWith("hazard:")) {
    return `${pick(lang, "Hazard", "Pericol", "Gefahr")}: ${reason.split(":")[1]}`;
  }
  if (reason.startsWith("spread_eta:")) {
    return `${pick(lang, "Spread ETA", "Propagare estimată", "Geschätzte Ausbreitung")}: ${reason.split(":")[1]}`;
  }
  return reason;
}

export function RescuePriorityCard() {
  const { lang } = useT();
  const q = useRescuePriority(true);
  const items = q.data?.priorities ?? [];

  return (
    <Card title={pick(lang, "Ranked Rescue Priority Queue", "Ordine prioritate salvare (ISU)", "Rangliste der Rettungspriorität")}>
      {q.isError ? (
        <div className="err" role="alert">{pick(lang, "Could not load rescue priorities.", "Nu s-au putut încărca prioritățile.", "Rettungsprioritäten konnten nicht geladen werden.")}</div>
      ) : q.isPending ? (
        <div className="muted small" role="status">{pick(lang, "Loading rescue priorities…", "Se încarcă prioritățile…", "Rettungsprioritäten werden geladen…")}</div>
      ) : items.length === 0 ? (
        <div className="muted small">
          {pick(lang, "No zones currently flagged for rescue prioritization.", "Nicio zonă nu necesită prioritizare de salvare în acest moment.", "Derzeit ist kein Bereich für eine Rettungspriorisierung markiert.")}
        </div>
      ) : (
        <div className="stack-sm">
          {items.map((item) => (
            <div key={item.zone_id ?? "unknown-location"} className={`well rescue-row urgency-${item.urgency}`}>
              <div className="row" style={{ gap: 10, alignItems: "center" }}>
                <span className={`rank-badge urgency-${item.urgency}`}>#{item.rank}</span>
                <div className="grow">
                  <div style={{ fontWeight: 600 }}>
                    {item.zone_id === null ? pick(lang, item.label, "Locație necunoscută", "Unbekannter Ort") : item.label}
                    {item.offline_after_presence && (
                      <span className="pill alarm" style={{ marginLeft: 8 }}>
                        {pick(lang, "OFFLINE AFTER PRESENCE", "OFFLINE DUPĂ PREZENȚĂ", "OFFLINE NACH ANWESENHEIT")}
                      </span>
                    )}
                  </div>
                  <div className="muted small" style={{ marginTop: 2 }}>
                    {item.reasons.map((r) => formatReason(r, lang, item.zone_id !== null)).join(" · ")}
                    {item.occupancy_estimate != null && (
                      <> · {pick(lang, "Estimated occupancy", "Prezență estimată", "Geschätzte Belegung")}: {item.occupancy_estimate}</>
                    )}
                  </div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>
                    {item.zone_id === null ? item.needs_help + item.unaccounted : `${item.priority_score}/100`}
                  </div>
                  <div className="muted small">
                    {item.zone_id === null ? (pick(lang, "People", "Persoane", "Personen")) : item.urgency.toUpperCase()}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
