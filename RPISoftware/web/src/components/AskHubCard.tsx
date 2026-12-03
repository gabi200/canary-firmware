/**
 * Grounded "Ask the Hub" Q&A card for dispatchers and HOA managers.
 * Queries live DB facts (offline sensors, hazard source, occupancy, peak readings)
 * with clickable citations and zero hallucinated values.
 */
import { useState, type FormEvent } from "react";

import { useAskHub } from "../api/intelligenceHooks";
import { useT } from "../i18n";
import { Card } from "./Card";

const DEFAULT_SUGGESTIONS = {
  en: [
    "Which sensors are offline or stale right now?",
    "Where is the estimated hazard source and why?",
    "How many people are unaccounted for?",
    "What are the highest gas, CO, and smoke readings?",
  ],
  ro: [
    "Ce senzori sunt offline sau neactualizați acum?",
    "Unde este sursa estimată a incidentului și de ce?",
    "Câte persoane sunt încă neconfirmate?",
    "Care sunt cele mai mari valori de gaz, CO și fum?",
  ],
};

export function AskHubCard({ incidentId }: { incidentId?: string | null }) {
  const { lang } = useT();
  const [question, setQuestion] = useState("");
  const ask = useAskHub();

  const suggestions = ask.data?.suggested_questions ?? DEFAULT_SUGGESTIONS[lang === "ro" ? "ro" : "en"];

  function submit(q: string) {
    const trimmed = q.trim();
    if (trimmed.length < 2) return;
    setQuestion(trimmed);
    ask.mutate({ question: trimmed, incident_id: incidentId ?? null });
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    submit(question);
  }

  return (
    <Card title={lang === "ro" ? "Întreabă Hub-ul (AI local verificat)" : "Ask the Hub (Grounded Local AI)"}>
      <form onSubmit={onSubmit} className="row" style={{ gap: 8 }}>
        <input
          type="text"
          className="input grow"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder={
            lang === "ro"
              ? "Ex: Ce senzori sunt offline? Unde e sursa?"
              : "e.g. Which sensors are offline? Why Apt 12?"
          }
          aria-label="Ask the Hub"
        />
        <button type="submit" className="btn primary" disabled={ask.isPending || question.trim().length < 2}>
          {ask.isPending ? (lang === "ro" ? "Caut..." : "Asking...") : (lang === "ro" ? "Întreabă" : "Ask")}
        </button>
      </form>

      <div className="chip-row" style={{ marginTop: 10 }}>
        {suggestions.map((s) => (
          <button
            key={s}
            type="button"
            className="btn small-btn chip-btn"
            disabled={ask.isPending}
            onClick={() => submit(s)}
          >
            {s}
          </button>
        ))}
      </div>

      {ask.isError && (
        <div className="err" style={{ marginTop: 10 }}>
          {(ask.error as Error)?.message}
        </div>
      )}

      {ask.data && (
        <div className="well" style={{ marginTop: 12 }}>
          <div style={{ fontWeight: 500, lineHeight: 1.45 }}>{ask.data.answer}</div>
          <div className="row" style={{ gap: 6, flexWrap: "wrap", marginTop: 8 }}>
            <span className="pill ok-badge">
              {ask.data.source === "llm"
                ? (lang === "ro" ? "LLM local · Verificat" : "Local LLM · Verified")
                : (lang === "ro" ? "Date directe din Hub" : "Direct Hub Facts")}
            </span>
            {ask.data.citations.map((c, idx) => (
              <span key={`${c.kind}-${c.id}-${idx}`} className="pill neutral-pill">
                {c.label}: {c.detail}
              </span>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
}
