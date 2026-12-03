/**
 * Rules vs Shadow Random Forest vs Shadow GBT comparison & Active Learning Feedback Panel.
 * Allows managers/technicians to label incidents/events for offline retraining and inspect
 * live model agreement metrics.
 */
import { useState } from "react";

import { useMlSummary, useSubmitMlFeedback, type MlAssessmentComparison } from "../api/intelligenceHooks";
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
  const [selection, setSelection] = useState<{ buildingId: string; assessment: MlAssessmentComparison } | null>(null);
  const [exportStatus, setExportStatus] = useState<"pending" | "success" | "error" | null>(null);
  const selected = selection?.buildingId === buildingId ? selection.assessment : null;

  const data = q.data;
  const stats = data?.stats;

  async function downloadDataset() {
    setExportStatus("pending");
    try {
      const res = await fetch(`${config.apiBase}/api/v1/buildings/${buildingId}/ml/export`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const url = URL.createObjectURL(await res.blob());
      const a = document.createElement("a");
      a.href = url;
      a.download = `canary-ml-dataset-${buildingId}.json`;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setExportStatus("success");
    } catch {
      setExportStatus("error");
    }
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
            <div className="muted small">{ro ? "Modele disponibile" : "Available Models"}</div>
            <div className="small mono" style={{ marginTop: 4 }}>
              RF: {data?.models.rf ?? "off"} · GBT: {data?.models.gbt ?? "off"}
            </div>
          </div>
        </div>

        {q.isError ? (
          <div className="err" role="alert">{ro ? "Evaluările nu s-au putut încărca." : "Could not load assessments."}</div>
        ) : q.isPending ? (
          <div className="muted small" role="status">{ro ? "Se încarcă evaluările…" : "Loading assessments…"}</div>
        ) : (data?.recent_assessments.length ?? 0) > 0 ? (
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
                  disabled={submit.isPending}
                  aria-pressed={selected?.id === a.id}
                  onClick={() => {
                    if (!buildingId) return;
                    submit.reset();
                    setSelection({ buildingId, assessment: a });
                  }}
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
        <div className="muted small" style={{ marginBottom: 8 }}>
          {selected
            ? <>{ro ? "Incident selectat" : "Selected incident"}: <span className="mono">{selected.incident_id}</span> · #{selected.id}</>
            : ro ? "Selectează o evaluare pentru a adăuga o etichetă." : "Select an assessment to add a label."}
        </div>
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
            disabled={!selected || submit.isPending}
            onClick={() => {
              if (!selected) return;
              submit.mutate(
                {
                  assessment_id: selected.id,
                  operator_label: selectedLabel,
                  operator_note: note,
                },
                { onSuccess: () => setNote("") },
              );
            }}
          >
            {ro ? "Salvează eticheta" : "Save Label"}
          </button>
          <button type="button" className="btn" disabled={exportStatus === "pending"} onClick={() => void downloadDataset()}>
            {ro ? "Exportă dataset JSON" : "Export JSON Dataset"}
          </button>
        </div>
        {selected && submit.isError && (
          <div className="err" role="alert">{ro ? "Eticheta nu a putut fi salvată." : "Could not save the label."}</div>
        )}
        {selected && submit.isSuccess && (
          <div className="muted small" role="status">{ro ? "Etichetă salvată." : "Label saved."}</div>
        )}
        {exportStatus === "error" && (
          <div className="err" role="alert">{ro ? "Exportul nu a reușit." : "Dataset export failed."}</div>
        )}
        {exportStatus === "success" && (
          <div className="muted small" role="status">{ro ? "Descărcarea a început." : "Dataset download started."}</div>
        )}
      </Card>
    </div>
  );
}
