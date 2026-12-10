/**
 * Printable / PDF-ready Post-Incident Report Modal for ISU & HOA records.
 * Uses native browser print (`window.print()`) with dedicated print styles.
 */
import { useEffect } from "react";

import type { Accounting, Incident, IncidentEvent, Triangulation } from "../api/types";
import type { RescuePriorityItem } from "../api/intelligenceHooks";
import { pick, useT } from "../i18n";
import { hazardLabel, zoneLabel } from "../lib/labels";
import { fmtClock, fmtDateTime } from "../lib/time";

interface Props {
  open: boolean;
  onClose: () => void;
  incident: Incident;
  buildingName: string;
  zoneNames: Map<string, string>;
  accounting?: Accounting;
  triangulation?: Triangulation;
  events: IncidentEvent[];
  priorities: RescuePriorityItem[];
}

export function IncidentReportModal({
  open,
  onClose,
  incident,
  buildingName,
  zoneNames,
  accounting,
  triangulation,
  events,
  priorities,
}: Props) {
  const { t, lang } = useT();
  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const hazard = hazardLabel(incident.hazard_type, t);
  const srcZone = zoneLabel(zoneNames, triangulation?.source_zone_id ?? incident.primary_zone_id);

  return (
    <div
      className="modal-backdrop print-root"
      role="dialog"
      aria-modal="true"
      aria-label="Incident Report"
      onClick={(event) => {
        if (event.currentTarget === event.target) onClose();
      }}
    >
      <div className="modal-card report-sheet">
        <div className="row no-print" style={{ marginBottom: 14, gap: 8 }}>
          <h3 style={{ margin: 0 }}>{pick(lang, "Incident Report (ISU / HOA)", "Raport Incident (ISU / Asociație)", "Vorfallbericht (Feuerwehr / Hausverwaltung)")}</h3>
          <div className="spacer" />
          <button type="button" className="btn primary" onClick={() => window.print()}>
            {pick(lang, "Print / Save PDF", "Printează / Salvează PDF", "Drucken / als PDF speichern")}
          </button>
          <button type="button" className="btn" onClick={onClose}>
            {pick(lang, "Close", "Închide", "Schließen")}
          </button>
        </div>

        <div className="report-header">
          <div>
            <div style={{ fontSize: 20, fontWeight: 700 }}>Canary — {buildingName}</div>
            <div className="muted small">
              ID: {incident.id} · {pick(lang, "Opened", "Deschis", "Geöffnet")}: {fmtDateTime(incident.opened_ts, lang)}
            </div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontWeight: 700 }}>{hazard}</div>
            <div className="muted small">{pick(lang, "State", "Stare", "Status")}: {incident.state} · {incident.severity}</div>
          </div>
        </div>

        <div className="grid cols-3" style={{ margin: "14px 0", gap: 10 }}>
          <div className="well">
            <div className="muted small">{pick(lang, "Estimated source", "Sursă estimată", "Geschätzte Quelle")}</div>
            <div style={{ fontWeight: 700 }}>{srcZone}</div>
            {triangulation?.confidence != null && (
              <div className="muted small">{Math.round(triangulation.confidence * 100)}% {pick(lang, "confidence", "încredere", "Konfidenz")}</div>
            )}
          </div>
          <div className="well">
            <div className="muted small">{pick(lang, "Estimated / Confirmed safe", "Persoane estimate / confirmate", "Geschätzt / bestätigt in Sicherheit")}</div>
            <div style={{ fontWeight: 700 }}>
              {Math.round(accounting?.occupancy_total ?? 0)} / {accounting?.accounted ?? 0}
            </div>
          </div>
          <div className="well">
            <div className="muted small">{pick(lang, "Unaccounted / Needs help", "Neconfirmați / Ajutor", "Nicht gemeldet / braucht Hilfe")}</div>
            <div style={{ fontWeight: 700 }}>
              {accounting?.unaccounted ?? 0} / {accounting?.needs_help ?? 0}
            </div>
          </div>
        </div>

        {priorities.length > 0 && (
          <div style={{ marginBottom: 14 }}>
            <div className="panel-label" style={{ marginBottom: 6 }}>
              {pick(lang, "Rescue Priority", "Prioritate salvare", "Rettungspriorität")}
            </div>
            {priorities.map((p) => {
              const count = p.needs_help + p.unaccounted;
              const people = count === 1 ? (pick(lang, "person", "persoană", "Person")) : (pick(lang, "people", "persoane", "Personen"));
              return (
                <div key={p.zone_id ?? "unknown-location"} className="row small" style={{ padding: "4px 0", borderBottom: "1px solid var(--border)" }}>
                  <strong>#{p.rank} {p.zone_id === null ? pick(lang, p.label, "Locație necunoscută", "Unbekannter Ort") : p.label}</strong>
                  <div className="spacer" />
                  <span>{p.zone_id === null ? `${count} ${people}` : `${p.priority_score}/100 (${p.urgency})`}</span>
                </div>
              );
            })}
          </div>
        )}

        <div>
          <div className="panel-label" style={{ marginBottom: 6 }}>
            {pick(lang, "Incident Timeline", "Cronologie incident", "Vorfallverlauf")}
          </div>
          {events.map((e) => (
            <div key={e.id} className="row small" style={{ padding: "4px 0", borderBottom: "1px solid var(--border)" }}>
              <span className="mono">{fmtClock(e.ts, lang)}</span>
              <strong>{e.to_state}</strong>
              <span className="muted">{e.reason}</span>
            </div>
          ))}
        </div>

        <div className="muted small" style={{ marginTop: 14 }}>
          {pick(lang, "Canary advisory report — does not replace certified life-safety detectors or official emergency evaluation.", "Sistem consultativ Canary — nu înlocuiește detectoarele certificate sau evaluarea oficială ISU.", "Canary-Hinweisbericht — ersetzt weder zertifizierte Brandmelder noch die offizielle Bewertung durch die Einsatzkräfte.")}
        </div>
      </div>
    </div>
  );
}
