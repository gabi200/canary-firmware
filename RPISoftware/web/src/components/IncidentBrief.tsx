/**
 * Dispatch: streaming, fact-checked incident brief (SSE GET /incidents/{id}/brief/stream).
 * Streams tokens from the local AI HAT+ 2 LLM (EN + RO) and verifies every number, time,
 * and percentage against DB facts; falls back cleanly to the verified template if needed.
 */
import { useEffect, useRef, useState } from "react";

import { streamIncidentBrief, type BriefStreamDone } from "../api/intelligenceHooks";
import { useAuth } from "../auth/AuthContext";
import { useT, type TFn } from "../i18n";
import { piLabel } from "../lib/cluster";
import { fmtClock, fmtDateTime } from "../lib/time";
import { Card } from "./Card";

function sourceLine(b: BriefStreamDone, t: TFn): string {
  if (b.source !== "llm") return t("brief.byTemplate");
  const pi = piLabel(b.node, t);
  return b.model ? t("brief.byLlm", { model: b.model, pi }) : t("brief.byLlmNoModel", { pi });
}

export function IncidentBriefCard({ incidentId }: { incidentId: string }) {
  const { t, lang } = useT();
  const { token } = useAuth();
  const [streamingText, setStreamingText] = useState("");
  const [result, setResult] = useState<BriefStreamDone | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    setResult(null);
    setStreamingText("");
    setError(null);
    return () => abortRef.current?.abort();
  }, [incidentId, lang]);

  async function generate() {
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setBusy(true);
    setError(null);
    setStreamingText("");
    try {
      const done = await streamIncidentBrief(
        incidentId,
        token,
        (chunk) => setStreamingText((prev) => prev + chunk),
        ctrl.signal,
      );
      setResult(done);
      setStreamingText(done.text);
    } catch (e) {
      if ((e as Error)?.name !== "AbortError") {
        setError((e as Error)?.message || "Stream failed");
      }
    } finally {
      setBusy(false);
    }
  }

  const display = streamingText || result?.text || "";

  return (
    <Card title={t("brief.title")}>
      <div aria-live="polite">
        {busy && (
          <div className="brief-status">
            <span className="spinner" aria-hidden="true" />
            {t("brief.generating")}
          </div>
        )}
        {error && !busy && <div className="err">{t("brief.error", { msg: error })}</div>}
        {display ? (
          <div className={`brief ${busy && result ? "stale" : ""}`}>
            <p className="brief-text">{display}</p>
            {result && (
              <div className="row" style={{ gap: 8, flexWrap: "wrap", marginTop: 6 }}>
                <span className="pill ok-badge">
                  {lang === "ro" ? "Verificat factual" : "Fact-checked"}
                </span>
                {result.fallback_reason && (
                  <span className="pill detection" title={result.fallback_reason}>
                    {lang === "ro" ? "Fallback șablon (verificare)" : "Template fallback (guarded)"}
                  </span>
                )}
                <span className="muted small">
                  {sourceLine(result, t)} ·{" "}
                  <span title={fmtDateTime(result.generated_ts, lang)}>
                    {t("brief.generatedAt", { time: fmtClock(result.generated_ts, lang) })}
                  </span>
                </span>
              </div>
            )}
            <div className="muted small" style={{ marginTop: 4 }}>{t("brief.note")}</div>
          </div>
        ) : (
          !busy && <div className="muted small">{t("brief.intro")}</div>
        )}
      </div>
      <div className="brief-actions">
        <button
          type="button"
          className={`btn ${result ? "" : "primary"}`}
          disabled={busy}
          onClick={() => void generate()}
        >
          {result ? t("brief.regenerate") : t("brief.generate")}
        </button>
      </div>
    </Card>
  );
}
