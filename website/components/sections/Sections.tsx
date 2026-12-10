"use client";

import { type MotionValue, animate, motion, useInView, useMotionValue, useTransform } from "motion/react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { fill, numberFormat, type Dict, type Lang } from "@/lib/i18n";
import { BATHTUB_LITRES, CONTACT_EMAIL, DURATIONS, LEAKS, SHUTOFF_SECONDS, SOURCES, footnote } from "@/lib/site";
import { OLED_H, OLED_W, drawOled } from "../three/oledDraw";
import { Chevron, Pill, Ref, Segmented } from "../ui/controls";
import { type Entrance, useEntrance } from "../ui/entrance";
import { BellIcon, RadioIcon, ServerIcon } from "../ui/icons";
import { Logo } from "../ui/Logo";
import { LangSwitch } from "./Nav";

/** The air node's own screen when the network is gone, drawn from the firmware's layout at true pixel scale. */
function OledPanel({ calm, label }: { calm: boolean; label: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = canvas.current?.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;
    let inverted = false;
    const draw = () => drawOled(ctx, "danger", inverted, ["No WiFi", "Hub lost"]);
    draw();
    if (calm) return;
    const id = window.setInterval(() => {
      inverted = !inverted;
      draw();
    }, 500);
    return () => window.clearInterval(id);
  }, [calm]);
  return (
    <div className="rounded-[28px] bg-[#050507] p-[clamp(1rem,3vw,2rem)] shadow-[0_0_0_1px_rgb(255_255_255/0.06),0_40px_100px_rgb(0_0_0/0.6)]">
      <canvas
        ref={canvas}
        width={OLED_W}
        height={OLED_H}
        role="img"
        aria-label={label}
        className="block aspect-[2/1] w-full rounded-[6px] [image-rendering:pixelated] shadow-[0_0_60px_rgb(98_205_255/0.18)]"
      />
    </div>
  );
}

const OFFLINE_ICONS = [BellIcon, RadioIcon, ServerIcon];
const STEPS: Entrance = {
  items: "[data-step]",
  from: { opacity: 0, x: -16, filter: "blur(8px)" },
  to: { opacity: 1, x: 0, filter: "blur(0px)" },
  duration: 0.9,
  gap: 0.35,
};
const LINE: Entrance = { items: "[data-line]", from: { scaleY: 0 }, to: { scaleY: 1 }, duration: 1.6, gap: 0 };

export function Offline({ t, calm }: { t: Dict; calm: boolean }) {
  const steps = useRef<HTMLDivElement>(null);
  useEntrance(steps, STEPS);
  useEntrance(steps, LINE);
  return (
    <section data-ground="night" className="section bg-night text-snow">
      <div className="wrap grid items-center gap-14 md:grid-cols-[1fr_1.1fr] md:gap-16">
        <div>
          <h2 className="headline max-w-[12ch]">{t.offline.title}</h2>
          <p className="lead mt-5 max-w-[34rem] text-snow-2">{t.offline.body}</p>
          <div ref={steps} className="relative mt-8">
            <span aria-hidden data-line className="absolute bottom-6 left-[1.375rem] top-6 w-px origin-top bg-white/14" />
            <ol className="relative grid gap-6">
            {t.offline.points.map((p, i) => {
              const Glyph = OFFLINE_ICONS[i];
              return (
                <li key={p.title} data-step className="relative grid grid-cols-[2.75rem_1fr] items-start gap-x-5">
                  <span aria-hidden className="grid size-11 place-items-center rounded-full border border-white/14 bg-night text-canary">
                    <Glyph className="size-5" />
                  </span>
                  <span className="pt-2.5">
                    <span className="block font-semibold">{p.title}</span>
                    <span className="mt-1 block text-snow-2">{p.body}</span>
                  </span>
                </li>
              );
            })}
            </ol>
          </div>
        </div>
        <OledPanel calm={calm} label="No WiFi · Hub lost · DANGER · Smoke or dust (PM) · Alarm sounding" />
      </div>
    </section>
  );
}

/**
 * One result: the litres count up while the bar fills, both driven by the same progress, like water running
 * until it is found. `share` is this result's size against the larger one.
 */
function Result({ label, litres, sub, share, bar, unit, lang, progress }: {
  label: string; litres: number; sub: string; share: number; bar: string; unit: string; lang: Lang; progress: MotionValue<number>;
}) {
  const text = useTransform(progress, (p) => numberFormat(lang, litres * p, litres < 10 ? 1 : 0));
  // A sliver stays visible at the end, so a tiny result still reads as a bar.
  const scaleX = useTransform(progress, (p) => Math.max(share, 0.008) * p);
  return (
    <div>
      <p className="small font-medium text-ink-2">{label}</p>
      <p className="mt-2 flex flex-wrap items-baseline gap-x-3">
        <motion.span className="tnum text-[clamp(3rem,min(7vw,11dvh),5.5rem)] font-semibold leading-none tracking-[-0.04em]">
          {text}
        </motion.span>
        <span className="title text-ink-2">{unit}</span>
      </p>
      <p className="mt-2 text-ink-2">{sub}</p>
      <div className="mt-5 h-2 overflow-hidden rounded-full bg-black/[0.07]">
        <motion.div className={`h-full origin-left rounded-full ${bar}`} style={{ scaleX }} />
      </div>
    </div>
  );
}

export function Savings({ t, lang, calm }: { t: Dict; lang: Lang; calm: boolean }) {
  const s = t.savings;
  const [leak, setLeak] = useState<keyof typeof LEAKS>("tap");
  const [time, setTime] = useState<keyof typeof DURATIONS>("night");
  const { lpm, source } = LEAKS[leak];
  const without = lpm * DURATIONS[time];
  const saved = (lpm * SHUTOFF_SECONDS) / 60;
  const tubs = Math.round(without / BATHTUB_LITRES);
  const rows = [
    { label: s.without, litres: without, sub: tubs >= 1 ? fill(s.bathtubs, [numberFormat(lang, tubs)]) : s.lessThanTub, share: 1, bar: "bg-ink" },
    { label: s.with, litres: saved, sub: s.lessThanTub, share: saved / without, bar: "bg-canary" },
  ];
  // Both results fill from empty when they first come into view and again on every new pick.
  // Full from the start on the server and with reduced motion, so the numbers never read as zero there.
  const results = useRef<HTMLDivElement>(null);
  const seen = useInView(results, { once: true, amount: 0.35 });
  const progress = useMotionValue(1);
  useEffect(() => {
    if (calm) return progress.set(1);
    progress.set(0);
    if (!seen) return;
    const run = animate(progress, 1, { duration: 1.1, ease: [0.25, 0.8, 0.3, 1] });
    return () => run.stop();
  }, [seen, calm, leak, time, progress]);
  return (
    <section id="savings" data-ground="paper" className="section bg-paper">
      <div className="wrap">
        <h2 className="headline max-w-[16ch]">{s.title}</h2>
        <p className="lead mt-5 max-w-[40rem] text-ink-2">{s.sub}</p>

        <div className="mt-10 flex flex-wrap gap-x-10 gap-y-6">
          <div>
            <p className="small mb-2.5 font-medium text-ink-2">{s.leak}</p>
            <Segmented label={s.leak} value={leak} onChange={setLeak} options={(["tap", "washer"] as const).map((k) => ({ value: k, label: s.leaks[k] }))} />
          </div>
          <div>
            <p className="small mb-2.5 font-medium text-ink-2">{s.noticed}</p>
            <Segmented
              label={s.noticed}
              value={time}
              onChange={setTime}
              options={(["hour", "night", "weekend"] as const).map((k) => ({ value: k, label: s.presets[k] }))}
            />
          </div>
        </div>

        <div ref={results} className="mt-10 grid gap-10 md:mt-12 md:grid-cols-2 md:gap-16">
          {rows.map((r) => (
            <Result key={r.label} {...r} unit={s.litres} lang={lang} progress={progress} />
          ))}
        </div>
        {/* The counting figures would be read out mid-count; this says the final ones once. */}
        <p className="sr-only" aria-live="polite">
          {rows.map((r) => `${r.label}: ${numberFormat(lang, r.litres, r.litres < 10 ? 1 : 0)} ${s.litres}. ${r.sub}.`).join(" ")}
        </p>
        <p className="small mt-8 max-w-[44rem] text-ink-2">
          {fill(s.note, [numberFormat(lang, lpm)])}
          <Ref n={footnote(source)} label={t.footer.source} /> {s.shutoff}
        </p>

        <ul className="mt-12 grid gap-8 border-t border-black/10 pt-8 md:mt-14 md:grid-cols-2 md:gap-16">
          {s.facts.map((f) => (
            <li key={f.source} className="max-w-[32rem] text-[1.0625rem] font-medium leading-[1.45] tracking-[-0.01em] text-ink">
              {f.text}
              <Ref n={footnote(f.source as (typeof SOURCES)[number]["id"])} label={t.footer.source} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function System({ t, lang }: { t: Dict; lang: Lang }) {
  // Screenshots exist in English and Romanian only; other languages show the English ones (t.system.shots says so).
  const shot = lang === "ro" ? "ro" : "en";
  return (
    <section data-ground="night" className="section overflow-hidden bg-night text-snow">
      <div className="wrap">
        <h2 className="headline max-w-[14ch]">{t.system.title}</h2>
        <p className="lead mt-5 max-w-[40rem] text-snow-2">{t.system.sub}</p>
        <figure className="relative mt-16 pb-10 md:mt-20 md:pr-[10%] md:pb-16">
          <Image
            src={`/media/console-${shot}.webp`}
            alt={t.system.console}
            width={1920}
            height={1080}
            className="w-full rounded-[14px] shadow-[0_0_0_1px_rgb(255_255_255/0.1),0_30px_90px_rgb(0_0_0/0.55)]"
          />
          <Image
            src={`/media/app-${shot}.webp`}
            alt={t.system.app}
            width={590}
            height={1280}
            className="absolute bottom-0 right-0 w-[27%] max-w-[16.5rem] rounded-[clamp(14px,2.4vw,30px)] shadow-[0_0_0_1px_rgb(255_255_255/0.14),0_30px_80px_rgb(0_0_0/0.6)]"
          />
          <figcaption className="small mt-5 max-w-[60%] text-snow-2">
            {t.system.console}. {t.system.app}.{t.system.shots && ` ${t.system.shots}`}
          </figcaption>
        </figure>
        <ol className="mt-20 grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {t.system.steps.map((s) => (
            <li key={s.title} className="border-t border-white/12 pt-6">
              <h3 className="title">{s.title}</h3>
              <p className="mt-2 text-snow-2">{s.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function Specs({ t }: { t: Dict }) {
  const sp = t.specs;
  return (
    <section data-ground="paper" className="section bg-paper">
      <div className="wrap">
        <h2 className="headline">{sp.title}</h2>
        <div role="table" aria-label={sp.title} className="mt-10">
          <div role="row" className="hidden grid-cols-[12rem_1fr_1fr] gap-x-10 border-b border-black/10 pb-3 md:grid">
            <span role="columnheader">
              <span className="sr-only">{sp.title}</span>
            </span>
            <span role="columnheader" className="title">
              {sp.cols.air}
            </span>
            <span role="columnheader" className="title">
              {sp.cols.water}
            </span>
          </div>
          {sp.rows.map((r) => (
            <div key={r.label} role="row" className="grid gap-x-10 gap-y-2 border-b border-black/10 py-4 text-[0.9375rem] leading-[1.45] md:grid-cols-[12rem_1fr_1fr] md:py-3.5">
              <span role="rowheader" className="font-semibold">
                {r.label}
              </span>
              {(["air", "water"] as const).map((k) => (
                <span key={k} role="cell" className="text-ink-2">
                  <span className="small block font-medium text-ink md:hidden">{sp.cols[k]}</span>
                  {r[k]}
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Cta({ t }: { t: Dict }) {
  const href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(t.cta.mailSubject)}&body=${encodeURIComponent(t.cta.mailBody)}`;
  return (
    <section id="pilot" data-ground="night" className="section bg-night text-center text-snow">
      <div className="wrap">
        <h2 className="display mx-auto max-w-[14ch]">{t.cta.title}</h2>
        <p className="lead mx-auto mt-6 max-w-[34rem] text-snow-2">{t.cta.sub}</p>
        <Pill href={href} className="mt-10">
          {t.cta.button}
        </Pill>
      </div>
    </section>
  );
}

export function Footer({ t, lang, onLang }: { t: Dict; lang: Lang; onLang: (l: Lang) => void }) {
  return (
    <footer data-ground="night" className="bg-night pb-16 text-snow">
      <div className="wrap border-t border-white/12 pt-12">
        <div className="flex flex-wrap items-center justify-between gap-6">
          <a href="#top" aria-label={t.nav.home} className="hit no-underline">
            <Logo className="block h-8 w-auto" />
          </a>
          <LangSwitch t={t} lang={lang} onLang={onLang} night />
        </div>
        <p className="mt-12 max-w-[40rem] font-medium text-snow">{t.footer.advisory}</p>
        {/* Kept closed: the sources back the numbers above; a footnote opens it (see Ref). */}
        <details className="group mt-6">
          <summary className="small hit inline-flex cursor-pointer list-none items-center gap-1.5 font-medium text-snow-2 transition-colors duration-150 hover:text-snow [&::-webkit-details-marker]:hidden">
            {t.footer.sources}
            <Chevron className="transition-transform duration-200 group-open:rotate-90" />
          </summary>
          <ol className="small mt-4 max-w-[52rem] list-decimal space-y-2 pl-5 text-snow-2 marker:text-snow-2">
            {SOURCES.map((src, i) => (
              <li key={src.id} id={`source-${i + 1}`} className="scroll-mt-20">
                <a href={src.url} target="_blank" rel="noreferrer" className="underline decoration-white/30 hover:decoration-white">
                  {src.label}
                </a>
              </li>
            ))}
          </ol>
        </details>
      </div>
    </footer>
  );
}
