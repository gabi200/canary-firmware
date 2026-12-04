/**
 * An earthquake incident: its peak shaking with an intensity word, how many rooms felt it, the
 * state of the building's remote gas valves and the aftershock advice. Gas is never reopened
 * automatically; the note says what to check first.
 */
import { useGasSupply } from "../api/hooks";
import type { Incident } from "../api/types";
import { useT } from "../i18n";
import { fmtNumber } from "../lib/format";
import { gasSupplyLine, intensityWord, type Intensity } from "../lib/seismic";
import { Card } from "./Card";

export { intensityWord };

const INTENSITY_TONE: Record<Intensity, string> = {
  light: "unknown",
  moderate: "attention",
  strong: "danger",
  severe: "danger",
};

export function SeismicCard({ incident, inline = false }: { incident: Incident; inline?: boolean }) {
  const { t, lang } = useT();
  const gas = useGasSupply(incident.id, !incident.resolved_ts);
  const peak = incident.peak_value;
  const word = peak != null ? intensityWord(peak) : null;
  const line = gas.data ? gasSupplyLine(gas.data) : null;
  const body = (
    <>
      {peak != null && word && (
        <div className="row" style={{ marginBottom: 6 }}>
          <div className="grow">{t("seismic.peak")}</div>
          <span className={`pill ${INTENSITY_TONE[word]}`}>
            {fmtNumber(peak, lang, 2)} g · {t(`seismic.${word}`)}
          </span>
        </div>
      )}
      <div className="small" style={{ marginBottom: 6 }}>
        {t("seismic.felt", { rooms: incident.affected_zone_ids.length })}
      </div>
      {line && <div className={`small ${line.tone}`} style={{ marginBottom: 6 }}>{t(line.key, line.vars)}</div>}
      <div className="muted small">{t("seismic.aftershocks")}</div>
    </>
  );
  return inline ? (
    <div style={{ marginTop: 8 }}>
      <div className="panel-label">{t("seismic.title")}</div>
      {body}
    </div>
  ) : (
    <Card title={t("seismic.title")}>{body}</Card>
  );
}
