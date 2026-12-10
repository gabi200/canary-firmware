"use client";

import { useId, useState } from "react";
import type { Dict, Lang } from "@/lib/i18n";
import { RecordingChart, type RunKey } from "../chart/RecordingChart";
import { Segmented } from "../ui/controls";

export function Proof({ t, lang }: { t: Dict; lang: Lang }) {
  const [run, setRun] = useState<RunKey>("smoke");
  const captionId = useId();
  return (
    <section id="proof" data-ground="paper" className="section bg-paper">
      <div className="wrap">
        <h2 className="headline max-w-[16ch]">{t.proof.title}</h2>
        <p className="lead mt-5 max-w-[40rem] text-ink-2">{t.proof.sub}</p>
        <div className="mt-12">
          <Segmented
            label={t.proof.title}
            value={run}
            onChange={setRun}
            options={(["smoke", "cooking", "gas"] as const).map((k) => ({ value: k, label: t.proof.tabs[k] }))}
          />
        </div>
        <p id={captionId} aria-live="polite" className="title mt-10 max-w-[36rem]">
          {t.proof.captions[run]}
        </p>
        <RecordingChart run={run} t={t} lang={lang} describedBy={captionId} />
        <p className="small mt-4 text-ink-2">{t.proof.footnote}</p>
      </div>
    </section>
  );
}
