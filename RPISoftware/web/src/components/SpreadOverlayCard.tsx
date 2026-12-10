/**
 * Graph-aware Bayesian Source Uncertainty Halo & Spread ETA Forecast Card.
 * Displays posterior source probabilities per zone, the shrinking uncertainty radius (m),
 * and estimated arrival times (ETA) for neighboring clear zones.
 */
import { useBuildingSpread } from "../api/intelligenceHooks";
import { pick, useT, type Lang } from "../i18n";
import { Card } from "./Card";

function fmtEta(seconds: number | null, lang: Lang): string {
  if (seconds == null) return "—";
  if (seconds === 0) return pick(lang, "Compromised", "Compromisă", "Beeinträchtigt");
  if (seconds < 60) return `~${seconds}s`;
  const m = Math.round(seconds / 60);
  return `~${m} min`;
}

export function SpreadOverlayCard() {
  const { lang } = useT();
  const q = useBuildingSpread(true);
  const data = q.data;

  const title = pick(lang, "Bayesian Source Halo & Spread Forecast", "Localizare Bayesiană & Prognoză Propagare", "Bayes-Quellenhalo & Ausbreitungsprognose");
  if (q.isError || q.isPending) {
    return (
      <Card title={title}>
        {q.isError ? (
          <div className="err" role="alert">{pick(lang, "Could not load the spread forecast.", "Nu s-a putut încărca prognoza.", "Die Ausbreitungsprognose konnte nicht geladen werden.")}</div>
        ) : (
          <div className="muted small" role="status">{pick(lang, "Loading spread forecast…", "Se încarcă prognoza…", "Ausbreitungsprognose wird geladen…")}</div>
        )}
      </Card>
    );
  }
  if (!data?.incident_id) {
    return null;
  }

  const loc = data.localization?.source_zone_id ? data.localization : null;
  // Scale halo SVG radius visually from uncertainty_radius_m (1.8m..7.5m -> 18px..52px)
  const haloR = Math.max(16, Math.min(52, (loc?.uncertainty_radius_m ?? 0) * 7));

  return (
    <Card title={title}>
      {loc ? (
        <div className="row" style={{ gap: 16, alignItems: "center", flexWrap: "wrap" }}>
          <svg
            width="116"
            height="116"
            viewBox="0 0 116 116"
            role="img"
            aria-label={`Uncertainty halo ${loc.uncertainty_radius_m}m`}
            style={{ flexShrink: 0 }}
          >
            <circle cx="58" cy="58" r="52" fill="none" stroke="var(--border)" strokeDasharray="3 3" />
            <circle
              cx="58"
              cy="58"
              r={haloR}
              fill="var(--red)"
              fillOpacity="0.16"
              stroke="var(--red)"
              strokeWidth="1.5"
              strokeDasharray="4 3"
            />
            <circle cx="58" cy="58" r="6" fill="var(--red)" />
            <text x="58" y="108" textAnchor="middle" fontSize="11" fill="var(--muted)">
              ±{loc.uncertainty_radius_m} m
            </text>
          </svg>

          <div className="grow" style={{ minWidth: 200 }}>
            <div style={{ fontWeight: 700, fontSize: 16 }}>
              {loc.source_label} · {Math.round(loc.confidence * 100)}%
            </div>
            <div className="muted small" style={{ marginBottom: 8 }}>
              {pick(lang, `${loc.n_contributors} corroborating sensor(s) · Spread ~${(data.speed_mps * 60).toFixed(1)} m/min`, `${loc.n_contributors} senzor(i) coroborați · Viteză propagare ~${(data.speed_mps * 60).toFixed(1)} m/min`, `${loc.n_contributors} bestätigende(r) Sensor(en) · Ausbreitung ~${(data.speed_mps * 60).toFixed(1)} m/min`)}
            </div>

            <div className="stack-xs">
              {loc.posteriors.slice(0, 4).map((p) => (
                <div key={p.zone_id} className="row small" style={{ gap: 8, alignItems: "center" }}>
                  <span style={{ width: 120, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {p.label}
                  </span>
                  <div className="mini-bar grow">
                    <div style={{ width: `${Math.round(p.probability * 100)}%` }} />
                  </div>
                  <span className="mono" style={{ width: 38, textAlign: "right" }}>
                    {Math.round(p.probability * 100)}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="muted small">{pick(lang, "Source estimate unavailable.", "Sursa nu poate fi estimată.", "Quellenschätzung nicht verfügbar.")}</div>
      )}

      {data.forecast.length > 0 && (
        <div style={{ marginTop: 12 }}>
          <div className="panel-label" style={{ marginBottom: 6 }}>
            {pick(lang, "Zone Spread ETA", "Prognoză propagare pe zone", "Ausbreitungsprognose je Bereich")}
          </div>
          <div className="chip-row">
            {data.forecast.map((f) => (
              <span
                key={f.zone_id}
                className={`pill ${
                  f.risk === "compromised"
                    ? "alarm"
                    : f.risk === "imminent"
                      ? "detection"
                      : "neutral-pill"
                }`}
              >
                {f.label}: {fmtEta(f.eta_seconds, lang)}
              </span>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
}
