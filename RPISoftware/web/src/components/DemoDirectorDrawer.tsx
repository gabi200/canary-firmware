/**
 * Demo Director Drawer (Demo mode only): 1-click multi-stage competition scenarios
 * right from the Topbar, without needing terminal simulator commands.
 */
import { useEffect, useRef, useState } from "react";

import { useDemoScenarios, useRunDemoScenario } from "../api/intelligenceHooks";
import { useAuth } from "../auth/AuthContext";
import { pick, useT } from "../i18n";

export function DemoDirectorDrawer() {
  const { hubMode, session } = useAuth();
  const { lang, t } = useT();
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);

  const allowed =
    hubMode?.mode === "demo" &&
    (session?.role === "hoa_manager" || session?.role === "dispatcher_external" || session?.role === "system_admin");

  const scenarios = useDemoScenarios(allowed && open);
  const run = useRunDemoScenario();

  useEffect(() => {
    if (!allowed || !open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        trigger.current?.focus();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [allowed, open]);

  if (!allowed) return null;

  return (
    <div style={{ position: "relative" }}>
      <button
        ref={trigger}
        type="button"
        className={`btn small-btn ${open ? "primary" : ""}`}
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
      >
        {pick(lang, "Demo Director", "Regizor Demo", "Demo-Regie")}
      </button>

      {open && (
        <div className="director-popover" role="dialog" aria-label="Demo Director">
          <div className="row" style={{ marginBottom: 8 }}>
            <strong>{pick(lang, "Demo Scenarios (1-click)", "Scenarii Demo (1-click)", "Demo-Szenarien (1 Klick)")}</strong>
            <div className="spacer" />
            <button type="button" className="btn small-btn" onClick={() => setOpen(false)}>
              ×
            </button>
          </div>
          <div className="stack-sm">
            {scenarios.isPending && (
              <div className="muted small" role="status">{pick(lang, "Loading scenarios…", "Se încarcă scenariile…", "Szenarien werden geladen…")}</div>
            )}
            {scenarios.isError && (
              <div className="err" role="alert">{pick(lang, "Could not load scenarios.", "Scenariile nu s-au putut încărca.", "Szenarien konnten nicht geladen werden.")}</div>
            )}
            {(scenarios.data?.scenarios ?? []).map((s) => (
              <div key={s.id}>
                <button
                  type="button"
                  className="director-item"
                  disabled={run.isPending}
                  onClick={() => run.mutate(s.id)}
                >
                  <div className="row" style={{ gap: 8, alignItems: "center" }}>
                    <strong className="grow" style={{ textAlign: "left" }}>
                      {pick(lang, s.title_en, s.title_ro, s.title_de)}
                    </strong>
                    <span className={`pill ${s.severity === "normal" ? "ok-badge" : s.severity}`}>
                      {s.severity}
                    </span>
                  </div>
                  <div className="muted small" style={{ textAlign: "left", marginTop: 3 }}>
                    {pick(lang, s.summary_en, s.summary_ro, s.summary_de)}
                  </div>
                </button>
                {run.variables === s.id && run.isPending && (
                  <div className="muted small" role="status">{pick(lang, "Running scenario…", "Scenariul rulează…", "Szenario läuft…")}</div>
                )}
                {run.variables === s.id && run.data?.mode === "script" && (
                  <div className="muted small">{t("director.scriptMode")}</div>
                )}
                {run.variables === s.id && run.isError && (
                  <div className="err" role="alert">{pick(lang, "Could not run scenario.", "Scenariul nu a putut rula.", "Szenario konnte nicht ausgeführt werden.")}</div>
                )}
              </div>
            ))}
          </div>
          {run.isSuccess && (
            <div className="muted small" style={{ marginTop: 8 }}>
              {pick(lang, "Scenario triggered — dashboard updating live.", "Scenariu declanșat — dashboard-ul se actualizează live.", "Szenario ausgelöst — der Leitstand aktualisiert sich live.")}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
