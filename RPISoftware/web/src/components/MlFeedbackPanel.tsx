/**
 * Rules vs Shadow Random Forest vs Shadow GBT comparison & Active Learning Feedback Panel.
 * Allows managers/technicians to label incidents/events for offline retraining and inspect
 * live model agreement metrics.
 */
import { useState } from "react";

import { useMlSummary, useSubmitMlFeedback } from "../api/intelligenceHooks";
import { useAuth } from "../auth/AuthContext";
import { config } from "../config";
import { useT } from "../i18n";
import { Card } from "./Card";

export function MlFeedbackPanel() {
  const { lang } = useT();
  const ro = lang === "ro";
  const { buildingId, token } = useAuth();
  const q = useMlSummary();
  const submit = useSubmitMlFeedback();
  const [selectedLabel, setSelectedLabel] = useState("cooking");
  const [note, setNote] = useState("");
  const [incidentId, setIncidentId] = useState("");

  const data = q.data;
  const stats = data?.stats;

  async function downloadDataset() {
    const res = await fetch(`${config.apiBase}/api/v1/buildings/${buildingId}/ml/export`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) return;
    const blob = new Blob([await res.text()], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `canary-ml-dataset-${buildingId}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="stack-md">
      <Card title={ro ? "Modele ML în paralel (Reguli vs RF vs GBT)" : "Shadow ML Models (Rules vs Random Forest vs GBT)"}>
        <div className="grid cols-3" style={{ gap: 10, marginBottom: 12 }}>
          <div className="well">
            <div className="muted small">{ro ? "Etichete colectate" : "Labeled Feedback"}</div>
            <div style={{ fontSize: 22, fontWeight: 700 }}>{stats?.total_feedback ?? 0}</div>
          </div>
          <div className="well">
            <div className="muted small">{ro ? "Acord Reguli ↔ ML" : "Rules ↔ ML Agreement"}</div>
            <div style={{ fontSize: 22, fontWeight: 700 }}>
              {stats?.rules_vs_ml_agreement != null ? `${Math.round(stats.rules_vs_ml_agreement * 100)}%` : "—"}
            </div>
          </div>
          <div className="well">
            <div className="muted small">{ro ? "Modele active (shadow)" : "Active Shadow Models"}</div>
            <div className="small mono" style={{ marginTop: 4 }}>
              RF: {data?.models.rf ?? "off"} · GBT: {data?.models.gbt ?? "off"}
            </div>
          </div>
        </div>

        {(data?.recent_assessments.length ?? 0) > 0 ? (
          <div className="stack-xs">
            {data!.recent_assessments.map((a) => (
              <div key={a.id} className="row small well" style={{ gap: 8, flexWrap: "wrap" }}>
                <span className="mono">{a.node_id}</span>
                <span className="pill neutral-pill">Rules: {a.rules_label}</span>
                <span className="pill neutral-pill">RF: {a.rf_label ?? "—"}</span>
                <span className="pill ok-badge">GBT: {a.gbt_label ?? "—"}</span>
                <div className="spacer" />
                <button
                  type="button"
                  className="btn small-btn"
                  onClick={() => setIncidentId(a.incident_id)}
                >
                  {ro ? "Etichetează" : "Label"}
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="muted small">
            {ro
              ? "Nicio evaluare de semnătură recentă. Declanșează un scenariu din Regizorul Demo pentru a compara modelele."
              : "No recent signature assessments yet. Trigger a Demo Director scenario to compare Rules vs RF vs GBT."}
          </div>
        )}
      </Card>

      <Card title={ro ? "Învățare activă (Feedback operator)" : "Active Learning (Operator Ground-Truth Label)"}>
        <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
          <select
            className="input"
            value={selectedLabel}
            onChange={(e) => setSelectedLabel(e.target.value)}
            aria-label="Ground truth label"
          >
            {(data?.valid_labels ?? ["cooking", "steam", "aerosol", "gas_leak", "smouldering_fire", "flaming_fire", "false_alarm", "genuine", "drill"]).map(
              (lbl) => (
                <option key={lbl} value={lbl}>
                  {lbl}
                </option>
              ),
            )}
          </select>
          <input
            type="text"
            className="input grow"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={ro ? "Notă opțională (ex: pâine prăjită în Ap. 12)" : "Optional note (e.g. burnt toast in Ap. 12)"}
          />
          <button
            type="button"
            className="btn primary"
            disabled={submit.isPending}
            onClick={() => {
              submit.mutate(
                {
                  incident_id: incidentId || null,
                  operator_label: selectedLabel,
                  operator_note: note,
                },
                { onSuccess: () => setNote("") },
              );
            }}
          >
            {ro ? "Salvează eticheta" : "Save Label"}
          </button>
          <button type="button" className="btn" onClick={() => void downloadDataset()}>
            {ro ? "Exportă dataset JSON" : "Export JSON Dataset"}
          </button>
        </div>
      </Card>
    </div>
  );
}
