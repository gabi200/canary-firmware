"use client";

import {
  AnimatePresence,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react";
import Image from "next/image";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Dict } from "@/lib/i18n";
import { AIR_STEPS, WATER_STEPS, stepOf } from "@/lib/story";
import dynamic from "next/dynamic";
import { Scene3D } from "../ui/Scene3D";
import { ChipIcon, DropletIcon, SwitchIcon, ValveIcon } from "../ui/icons";

const AirScene = dynamic(() => import("../three/scenes").then((m) => m.AirScene), { ssr: false });
const WaterScene = dynamic(() => import("../three/scenes").then((m) => m.WaterScene), { ssr: false });

type Item = { title: string; body: string };

/** The caption for the current step. Already visible on load; later steps blur in as the scroll reaches them. */
function Caption({ item, k, calm }: { item: Item; k: number; calm: boolean }) {
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={k}
        initial={calm ? { opacity: 0 } : { opacity: 0, y: 14, filter: "blur(6px)" }}
        animate={{ opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.65, ease: [0.16, 1, 0.3, 1] } }}
        exit={
          calm
            ? { opacity: 0, transition: { duration: 0.15 } }
            : { opacity: 0, y: -10, filter: "blur(4px)", transition: { duration: 0.22, ease: [0.4, 0, 1, 1] } }
        }
      >
        <h3 className="headline">{item.title}</h3>
        <p className="lead mt-4 text-ink-2">{item.body}</p>
      </motion.div>
    </AnimatePresence>
  );
}

/**
 * A pinned stage: the section is several screens tall, the 3D view and caption stay put,
 * and the scroll position inside the section drives the scene.
 */
function Story({
  id,
  name,
  items,
  scene,
  fallback,
  calm,
  gl,
}: {
  id: string;
  name: string;
  items: Item[];
  scene: (progress: ReturnType<typeof useScroll>["scrollYProgress"]) => ReactNode;
  fallback: ReactNode;
  calm: boolean;
  gl: boolean | null;
}) {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const [step, setStep] = useState(0);
  useMotionValueEvent(scrollYProgress, "change", (v) => {
    const next = stepOf(v, items.length).step;
    setStep((s) => (s === next ? s : next));
  });
  return (
    <section
      id={id}
      ref={ref}
      data-ground="paper"
      className="relative bg-mist"
      // About a screen of scrolling per step, so each part has time to land before the next one starts.
      style={{ height: `calc(100dvh + ${items.length * 95}dvh)` }}
    >
      <h2 className="sr-only">{name}</h2>
      <ol className="sr-only">
        {items.map((item) => (
          <li key={item.title}>
            {item.title} {item.body}
          </li>
        ))}
      </ol>
      {/* Caption and scene get their own cells, so the canvas never draws over the words. */}
      <div className="sticky top-0 h-dvh overflow-hidden" aria-hidden>
        <div className="wrap grid h-full grid-rows-[minmax(0,1fr)_19rem] pt-[3.25rem] lg:grid-cols-[minmax(0,23rem)_minmax(0,1fr)] lg:grid-rows-1 lg:gap-12 lg:pt-0">
          <Scene3D gl={gl} label={name} className="min-h-0 lg:order-2" fallback={<div className="relative min-h-0 lg:order-2">{fallback}</div>}>
            {scene(scrollYProgress)}
          </Scene3D>
          <div className="pt-4 lg:order-1 lg:self-center lg:pt-0">
            <Caption item={items[step]} k={step} calm={calm} />
          </div>
        </div>
      </div>
    </section>
  );
}

const photo = (src: string, alt: string, w: number, h: number) => (
  <div className="flex h-full items-center justify-center p-6">
    <Image src={src} alt={alt} width={w} height={h} className="max-h-full w-auto object-contain mix-blend-multiply" />
  </div>
);

export function AirStory({ t, gl, calm }: { t: Dict; gl: boolean | null; calm: boolean }) {
  const [co, gas, pm, radar, alarm] = t.air.features;
  const items: Item[] = [t.air.scenes[0], co, gas, pm, radar, t.air.scenes[1], t.air.scenes[2], alarm];
  if (items.length !== AIR_STEPS.length) throw new Error("air story steps out of sync");
  return (
    <Story
      id="air"
      name={t.hero.air}
      items={items}
      calm={calm}
      gl={gl}
      scene={(p) => <AirScene progress={p} calm={calm} />}
      fallback={
        <>
          {photo("/media/air-photo.webp", t.hero.air, 1200, 706)}
          <p className="small absolute inset-x-0 bottom-2 text-center text-ink-2">{t.fallback}</p>
        </>
      }
    />
  );
}

export function WaterStory({ t, gl, calm }: { t: Dict; gl: boolean | null; calm: boolean }) {
  if (t.water.scenes.length !== WATER_STEPS.length) throw new Error("water story steps out of sync");
  return (
    <>
      <Story
        id="water"
        name={t.hero.water}
        items={t.water.scenes}
        calm={calm}
        gl={gl}
        scene={(p) => <WaterScene progress={p} calm={calm} />}
        fallback={
          <>
            {photo("/media/water-photo.webp", t.hero.water, 1000, 915)}
            <p className="small absolute inset-x-0 bottom-2 text-center text-ink-2">{t.fallback}</p>
          </>
        }
      />
      <Chain t={t} />
    </>
  );
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** Probe to valve, left to right: the whole shutoff path, with nothing in it that needs the network. */
function Chain({ t }: { t: Dict }) {
  const c = t.water.chain;
  const n = c.steps.length;
  const list = useRef<HTMLOListElement>(null);
  const reduce = useReducedMotion();
  // The line draws itself as the list scrolls up the screen; each stop lights when the line reaches it.
  const { scrollYProgress } = useScroll({ target: list, offset: ["start 0.85", "end 0.45"] });
  const smooth = useSpring(scrollYProgress, { stiffness: 120, damping: 28, restDelta: 0.001 });
  // Set after hydration, so the server and the first client render agree on an unlit chain.
  const still = useMotionValue(0);
  useEffect(() => still.set(reduce ? 1 : 0), [reduce, still]);
  const head = useTransform([smooth, still], ([p, s]: number[]) => (s ? n - 1 : p * (n - 0.6) - 0.4));
  return (
    <section data-ground="paper" className="section bg-paper">
      <div className="wrap">
        <h2 className="headline max-w-[18ch]">{c.title}</h2>
        <ol ref={list} className="mt-14 grid gap-y-12 md:mt-20 md:grid-cols-4 md:gap-x-6">
          {c.steps.map((s, i) => (
            <ChainStep key={s.name} i={i} last={i === n - 1} head={head} name={s.name} body={s.body} />
          ))}
        </ol>
        <p className="small mt-14 max-w-[40rem] text-ink-2">{c.note}</p>
      </div>
    </section>
  );
}

function ChainStep({ i, last, head, name, body }: { i: number; last: boolean; head: MotionValue<number>; name: string; body: string }) {
  const lit = useTransform(head, (h) => clamp01((h - i) * 4 + 1));
  const grow = useTransform(head, (h) => clamp01(h - i));
  const pop = useTransform(lit, (l) => 0.5 + 0.5 * l);
  const knob = useTransform(lit, (l) => 8 + l * 8);
  // The lever swings a quarter turn about its pivot; drawn as a path so it stays an SVG attribute, not a CSS transform.
  const lever = useTransform(lit, (l) => {
    const a = (-Math.PI / 2) * l;
    return `M12 9L${(12 + 6 * Math.cos(a)).toFixed(2)} ${(9 + 6 * Math.sin(a)).toFixed(2)}`;
  });
  const glyph = "size-[1.375rem]";
  const icon = (live: boolean) =>
    [
      <DropletIcon key="d" className={glyph} />,
      <ChipIcon key="c" className={glyph} />,
      <SwitchIcon key="s" className={glyph} knob={live ? <motion.circle cx={knob} cy={12} r={3} /> : undefined} />,
      <ValveIcon
        key="v"
        className={glyph}
        lever={live ? <motion.path d={lever} /> : undefined}
      />,
    ][i];
  return (
    <li className="relative min-h-12 pl-16 md:pl-0">
      {!last && (
        <div
          aria-hidden
          className="absolute bottom-[-2.25rem] left-6 top-[3.75rem] w-px bg-black/10 md:bottom-auto md:left-[3.75rem] md:right-[-0.75rem] md:top-6 md:h-px md:w-auto"
        >
          <motion.div
            className="size-full origin-top bg-ink [transform:scaleY(var(--g))] md:origin-left md:[transform:scaleX(var(--g))]"
            style={{ "--g": grow } as never}
          />
        </div>
      )}
      <div aria-hidden className="absolute left-0 top-0 size-12 md:relative">
        <span className="absolute inset-0 grid place-items-center rounded-full border border-black/12 bg-paper text-ink-2">{icon(false)}</span>
        <motion.span className="absolute inset-0 grid place-items-center rounded-full bg-canary text-ink" style={{ opacity: lit, scale: pop }}>
          {icon(true)}
        </motion.span>
      </div>
      <h3 className="title pt-2 md:mt-7 md:pt-0">{name}</h3>
      <p className="mt-2 max-w-[17rem] text-ink-2">{body}</p>
    </li>
  );
}
