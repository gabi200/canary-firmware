/**
 * Daily Comfort, Condensation / Mould Risk (Dew Point), IAQ Digest & MQ5 Drift Compensation.
 * Gives HOA managers and residents everyday health & maintenance value outside emergencies.
 */
import { useComfortDigest } from "../api/intelligenceHooks";
import { pick, useT } from "../i18n";
import { Card } from "./Card";

export function ComfortDigestCard() {
  const { lang } = useT();
  const q = useComfortDigest();
  const data = q.data;

  if (!data) return null;

  return (
    <Card title={pick(lang, "Daily Comfort, Mould Risk & IAQ Digest", "Confort zilnic, Risc mucegai & IAQ", "Täglicher Komfort, Schimmelrisiko & IAQ")}>
      <div className="row" style={{ gap: 12, flexWrap: "wrap", marginBottom: 12 }}>
        <div className="well" style={{ minWidth: 130 }}>
          <div className="muted small">{pick(lang, "Building Avg IAQ", "Scor IAQ mediu", "Mittlerer IAQ-Wert")}</div>
          <div style={{ fontSize: 22, fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>
            {data.average_iaq != null ? `${data.average_iaq}/100` : "—"}
          </div>
        </div>
        {data.high_mould_zones.length > 0 && (
          <div className="well grow">
            <div className="muted small">{pick(lang, "High Mould Risk", "Atenție condens / mucegai", "Hohes Schimmelrisiko")}</div>
            <div style={{ fontWeight: 600, color: "var(--amber-fg)" }}>{data.high_mould_zones.join(", ")}</div>
          </div>
        )}
      </div>

      <div className="stack-xs">
        {data.zones.map((z) => (
          <div key={z.zone_id} className="well">
            <div className="row" style={{ gap: 8, alignItems: "center", flexWrap: "wrap" }}>
              <strong>{z.label}</strong>
              {z.iaq_score != null && (
                <span className={`pill ${z.iaq_score >= 70 ? "ok-badge" : z.iaq_score >= 45 ? "detection" : "alarm"}`}>
                  IAQ {z.iaq_score}
                </span>
              )}
              {z.mould_risk !== "unknown" && (
                <span className={`pill ${z.mould_risk === "high" ? "alarm" : z.mould_risk === "moderate" ? "detection" : "neutral-pill"}`}>
                  {pick(lang, "Mould", "Mucegai", "Schimmel")}: {z.mould_risk}
                </span>
              )}
              <div className="spacer" />
              <span className="muted small mono">
                {z.temperature_c != null ? `${z.temperature_c}°C` : "—"} ·{" "}
                {z.humidity_pct != null ? `${z.humidity_pct}% RH` : "—"}
                {z.dew_point_c != null ? ` · DP ${z.dew_point_c}°C` : ""}
              </span>
            </div>
            <div className="muted small" style={{ marginTop: 4 }}>{z.advice}</div>
          </div>
        ))}
      </div>

      {data.mq5_compensation.length > 0 && (
        <div style={{ marginTop: 12 }}>
          <div className="panel-label" style={{ marginBottom: 6 }}>
            {pick(lang, "MQ5 Temp/RH Drift Compensation", "Compensare derivă MQ5 (Temp / Umiditate)", "MQ5-Driftkompensation (Temp. / Feuchte)")}
          </div>
          {data.mq5_compensation.map((m) => (
            <div key={m.device_id} className="row small" style={{ gap: 8 }}>
              <span className="mono">{m.device_id}</span>
              <span className="muted">
                raw {m.raw_adc} → exp {m.expected_adc} (Δ {m.compensated_residual >= 0 ? "+" : ""}
                {m.compensated_residual})
              </span>
              <div className="spacer" />
              <span className="pill neutral-pill">
                {m.calibrated ? `R² ${m.drift_explained_pct}%` : (pick(lang, "Learning", "Calibrare", "Lernt"))}
              </span>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
