"use client";

import { animate, motion, useMotionValue, useTransform, type MotionValue } from "motion/react";
import Image from "next/image";
import { Fragment, useMemo, useRef, useState, type ReactElement, type ReactNode } from "react";
import { numberFormat, type Dict, type Lang } from "@/lib/i18n";
import { WHY_FIGURES, WHY_SOURCE, footnote } from "@/lib/site";
import dynamic from "next/dynamic";
import { Chevron, MoreLink, Pill, Ref } from "../ui/controls";
import { Scene3D } from "../ui/Scene3D";
import { WORDS, useEntrance } from "../ui/entrance";

const ProductScene = dynamic(() => import("../three/scenes").then((m) => m.ProductScene), { ssr: false });

type Node = "air" | "water";

export function Hero({ t, lang, gl, calm }: { t: Dict; lang: Lang; gl: boolean | null; calm: boolean }) {
  const [hot, setHot] = useState<Node | null>(null);
  const cards = [
    { node: "air", href: "#air", name: t.hero.air, line: t.hero.airLine, photo: { src: "/media/air-photo.webp", w: 1200, h: 706 } },
    { node: "water", href: "#water", name: t.hero.water, line: t.hero.waterLine, photo: { src: "/media/water-photo.webp", w: 1000, h: 915 } },
  ] as const;
  return (
    // One screen: the promise on top, both sensors standing on the page below it, sized by whatever height is left.
    <section
      data-ground="paper"
      className="relative flex min-h-[max(100dvh,36rem)] flex-col bg-paper pb-[clamp(1.5rem,4dvh,3rem)] pt-[calc(3.25rem+clamp(1.75rem,6dvh,4rem))]"
    >
      <div className="wrap text-center">
        {/* Sized by height as well as width, so a short laptop screen keeps room for the sensors. Romanian runs longer. */}
        <h1
          className={`display mx-auto ${
            lang === "ro" ? "text-[clamp(2.5rem,min(6vw,9.5dvh),5.25rem)]" : "text-[clamp(2.75rem,min(7.2vw,10.5dvh),6rem)]"
          }`}
        >
          {t.hero.title[0]}
          <br className="hidden md:inline" /> {t.hero.title[1]}
        </h1>
        <p className="mx-auto mt-4 max-w-[46rem] text-balance text-[clamp(1.125rem,min(1.7vw,3dvh),1.5rem)] leading-[1.35] tracking-[-0.015em]">
          {t.hero.sub}
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-x-8 gap-y-4">
          <Pill href="#pilot">{t.nav.pilot}</Pill>
          <MoreLink href="#air">{t.hero.more}</MoreLink>
        </div>
      </div>

      {/* The lineup: the two sensors side by side on the page, each a way into its own story. */}
      <ul className="wrap mt-[clamp(1rem,4dvh,3rem)] grid flex-1 grid-cols-2 gap-4 md:gap-10">
        {cards.map((c) => (
          <li key={c.node} className="flex">
            <a
              href={c.href}
              onPointerEnter={() => setHot(c.node)}
              onPointerLeave={() => setHot(null)}
              onFocus={() => setHot(c.node)}
              onBlur={() => setHot(null)}
              className="group flex w-full flex-col items-center rounded-[1.5rem] text-center no-underline outline-offset-4"
            >
              <Scene3D
                gl={gl}
                label={c.name}
                className="min-h-[9rem] w-full flex-1 transition-[scale] duration-150 ease-out group-active:scale-[0.98]"
                fallback={
                  <div className="relative min-h-[9rem] w-full flex-1">
                    <Image src={c.photo.src} alt={c.name} fill sizes="50vw" className="object-contain mix-blend-multiply" priority />
                  </div>
                }
              >
                <ProductScene node={c.node} calm={calm} turn={hot === c.node} />
              </Scene3D>
              <span className="mt-3 inline-flex items-center gap-1 text-[clamp(1.125rem,1.9vw,1.625rem)] font-semibold leading-[1.15] tracking-[-0.022em] text-ink">
                {c.name}
                <Chevron className="transition-transform duration-150 ease-out group-hover:translate-x-0.5" />
              </span>
              <span className="mt-1 block max-w-[22rem] text-[0.9375rem] leading-[1.4] text-ink-2 md:text-[1.0625rem]">{c.line}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Splits copy into words that can rise one by one; a number or footnote stays glued to its punctuation. */
function words(bits: (string | ReactElement)[]) {
  const out: ReactNode[] = [];
  let word: ReactNode[] = [];
  const flush = () => {
    if (!word.length) return;
    out.push(
      <span key={out.length} data-w className="inline-block">
        {word}
      </span>,
    );
    word = [];
  };
  bits.forEach((bit, i) => {
    if (typeof bit !== "string") {
      word.push(<Fragment key={`b${i}`}>{bit}</Fragment>);
      return;
    }
    bit.split(/(\s+)/).forEach((tok, j) => {
      if (!tok) return;
      if (/^\s+$/.test(tok)) {
        flush();
        out.push(" ");
      } else word.push(<Fragment key={`${i}-${j}`}>{tok}</Fragment>);
    });
  });
  flush();
  return out;
}

/** A paragraph whose words rise out of a blur the first time it scrolls into view. */
function Rise({ className, bits, hooks }: { className: string; bits: (string | ReactElement)[]; hooks?: { arm?: () => void; play?: () => void } }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useEntrance(ref, WORDS, hooks);
  return (
    <p ref={ref} className={className}>
      {words(bits)}
    </p>
  );
}

/** A figure that counts up with its sentence. The final value holds the width, so nothing reflows. */
function Tally({ value, lang, progress }: { value: number; lang: Lang; progress: MotionValue<number> }) {
  const final = numberFormat(lang, value);
  const shown = useTransform(progress, (p) => numberFormat(lang, Math.round(value * p)));
  return (
    <span className="tnum relative inline-block text-snow">
      <span className="sr-only">{final}</span>
      <span aria-hidden className="invisible">
        {final}
      </span>
      <motion.span aria-hidden className="absolute inset-0 text-right">
        {shown}
      </motion.span>
    </span>
  );
}

const big = "text-[clamp(1.75rem,3.7vw,3.25rem)] font-semibold leading-[1.12] tracking-[-0.03em] text-snow-2";

/** The case for a building-wide alarm, in IGSU's own terms. */
export function Why({ t, lang }: { t: Dict; lang: Lang }) {
  const progress = useMotionValue(1);
  const count = useMemo(
    () => ({
      arm: () => progress.set(0),
      play: () => {
        animate(progress, 1, { duration: 2.6, delay: 0.35, ease: [0.16, 1, 0.3, 1] });
      },
    }),
    [progress],
  );
  const parts = t.why.lead.split("{n}");
  const lead: (string | ReactElement)[] = [];
  parts.forEach((part, i) => {
    lead.push(part);
    if (i < WHY_FIGURES.length) lead.push(<Tally key={`n${i}-${lang}`} value={WHY_FIGURES[i]} lang={lang} progress={progress} />);
  });
  lead.push(<Ref key="ref" n={footnote(WHY_SOURCE)} label={t.footer.source} />);
  return (
    <section data-ground="night" className="section bg-night text-snow">
      <div className="wrap max-w-[64rem]">
        <Rise key={`lead-${lang}`} className={big} bits={lead} hooks={count} />
        <Rise key={`turn-${lang}`} className={`mt-10 ${big}`} bits={[t.why.turn]} />
        <Rise key={`punch-${lang}`} className="headline mt-12 text-snow" bits={[t.why.punch]} />
      </div>
    </section>
  );
}
