"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { BoxOpenIcon } from "../ui/icons";
import { AnimatePresence, motion } from "motion/react";
import type { Dict } from "@/lib/i18n";
import { Segmented, Swatches } from "../ui/controls";
import { Scene3D } from "../ui/Scene3D";

const ColourScene = dynamic(() => import("../three/scenes").then((m) => m.ColourScene), { ssr: false });

/* Six PLA favourites. Hex values approximate the filament under daylight. */
const PLA = [
  { value: "white", hex: "#f3f2ee" },
  { value: "graphite", hex: "#3b3e44" },
  { value: "canary", hex: "#f2c417" },
  { value: "sky", hex: "#8ec5e8" },
  { value: "sage", hex: "#9fb59a" },
  { value: "coral", hex: "#ef7f6a" },
] as const;
type Swatch = (typeof PLA)[number]["value"];

type Part = { name: string; model: string; body: string };

// How far the model can be brought closer or pushed away; 1 is the framing that fits the stage.
const ZOOM = { min: 0.75, max: 3, step: 1.4 };

// The parts each sensor shows when opened, in the order a visitor would ask about them.
const ORDER = {
  air: ["pm", "co", "gas", "radar", "oled", "alarm", "esp"],
  water: ["esp", "relay", "buzzer", "switch"],
} as const;

const swap = {
  initial: { opacity: 0, y: 6 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.2, ease: [0.2, 0.8, 0.2, 1] } },
  exit: { opacity: 0, y: -4, transition: { duration: 0.14, ease: [0.4, 0, 1, 1] } },
} as const;

/**
 * The section's own words double as the explainer: opened, the title names the picked part and the line under it says what it does.
 * Every version sits in the same grid cell, so the block is always as tall as its longest version and nothing below it moves.
 */
function Heading({ versions, shown }: { versions: { key: string; title: string; body: ReactNode; h2?: boolean }[]; shown: string }) {
  return (
    <div className="wrap grid text-center">
      {versions.map((v) => {
        const on = v.key === shown;
        const Title = v.h2 ? "h2" : "p";
        return (
          <div
            key={v.key}
            aria-hidden={!on}
            className={`[grid-area:1/1] self-end transition-[opacity,filter,visibility] motion-reduce:blur-none ${
              on ? "visible opacity-100 blur-none delay-[90ms] duration-200 ease-out" : "invisible opacity-0 blur-[4px] duration-[140ms] ease-in"
            }`}
          >
            <Title className="headline mx-auto max-w-[18ch] text-balance">{v.title}</Title>
            <p className="lead mx-auto mt-4 max-w-[42rem] text-ink-2">{v.body}</p>
          </div>
        );
      })}
    </div>
  );
}

export function Colours({ t, gl, calm }: { t: Dict; gl: boolean | null; calm: boolean }) {
  const c = t.colours;
  const [node, setNode] = useState<"air" | "water">("air");
  const [swatch, setSwatch] = useState<Swatch>("white");
  const [stage, setStage] = useState<HTMLElement | null>(null);
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  // Bumped by the reset button; `moved` says whether there is anything to reset.
  const [home, setHome] = useState(0);
  const [moved, setMoved] = useState(false);
  const turned = useCallback(() => setMoved(true), []);
  const zoomBy = useCallback((f: number) => setZoom((z) => Math.min(ZOOM.max, Math.max(ZOOM.min, z * f))), []);
  const strip = useRef<HTMLDivElement>(null);
  const hex = PLA.find((p) => p.value === swatch)!.hex;
  const parts = c.parts[node] as Record<string, Part>;
  const inside = open && !!gl;
  const part = inside && picked ? (parts[picked] ?? null) : null;

  // Pinching zooms: a trackpad pinch arrives as ctrl + wheel (Chrome, Firefox) or as gesture events (Safari), and
  // two fingers on a touch screen as two pointers. A plain wheel keeps scrolling the page.
  useEffect(() => {
    if (!stage) return;
    const wheel = (e: WheelEvent) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      zoomBy(Math.exp(-e.deltaY * 0.01));
    };
    let scale = 1;
    const gestureStart = (e: Event) => {
      e.preventDefault();
      scale = 1;
    };
    const gestureChange = (e: Event) => {
      e.preventDefault();
      const next = (e as Event & { scale: number }).scale;
      zoomBy(next / scale);
      scale = next;
    };
    const fingers = new Map<number, [number, number]>();
    let spread = 0;
    const apart = () => {
      const [a, b] = [...fingers.values()];
      return Math.hypot(a[0] - b[0], a[1] - b[1]);
    };
    const down = (e: PointerEvent) => {
      if (e.pointerType !== "touch") return;
      fingers.set(e.pointerId, [e.clientX, e.clientY]);
      spread = fingers.size === 2 ? apart() : 0;
    };
    const move = (e: PointerEvent) => {
      if (!fingers.has(e.pointerId)) return;
      fingers.set(e.pointerId, [e.clientX, e.clientY]);
      if (fingers.size !== 2 || !spread) return;
      const now = apart();
      zoomBy(now / spread);
      spread = now;
    };
    const up = (e: PointerEvent) => {
      fingers.delete(e.pointerId);
      spread = 0;
    };
    stage.addEventListener("wheel", wheel, { passive: false });
    stage.addEventListener("gesturestart", gestureStart);
    stage.addEventListener("gesturechange", gestureChange);
    stage.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      stage.removeEventListener("wheel", wheel);
      stage.removeEventListener("gesturestart", gestureStart);
      stage.removeEventListener("gesturechange", gestureChange);
      stage.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [stage, zoomBy]);

  // A part picked on the model brings its button into view when the row is wider than the screen.
  useEffect(() => {
    const box = strip.current;
    const on = box?.querySelector<HTMLElement>('[aria-checked="true"]');
    if (!box || !on) return;
    box.scrollTo({ left: on.offsetLeft - (box.clientWidth - on.offsetWidth) / 2, behavior: calm ? "auto" : "smooth" });
  }, [picked, calm]);

  const versions = [
    { key: "closed", title: c.title, body: c.sub, h2: true },
    { key: "open", title: c.insideTitle, body: c.pick },
    ...ORDER[node].map((k) => ({
      key: k,
      title: parts[k].name,
      body: (
        <>
          <span className="font-semibold text-ink">{parts[k].model}.</span> {parts[k].body}
        </>
      ),
    })),
  ];

  return (
    <section id="colours" data-ground="paper" className="section bg-mist">
      <Heading versions={versions} shown={!inside ? "closed" : (picked ?? "open")} />
      <p className="sr-only" aria-live="polite">
        {part ? `${part.name}. ${part.model}. ${part.body}` : inside ? c.pick : c.swatches[swatch]}
      </p>

      <div className="relative mx-auto mt-4 w-full max-w-[72rem]">
        <Scene3D
          gl={gl}
          label={`${c.nodes[node]}, ${c.swatches[swatch]}`}
          onElement={setStage}
          className="h-[clamp(15rem,calc(100dvh-28rem),46rem)] w-full cursor-grab touch-pan-y active:cursor-grabbing"
          fallback={
            <div className="wrap mt-8 flex justify-center">
              <Image
                src={node === "air" ? "/media/air-photo.webp" : "/media/water-photo.webp"}
                alt={c.nodes[node]}
                width={node === "air" ? 1200 : 1000}
                height={node === "air" ? 706 : 915}
                className="max-h-[26rem] w-auto mix-blend-multiply"
              />
            </div>
          }
        >
          <ColourScene node={node} color={hex} open={open} calm={calm} zoom={zoom} home={home} onTurn={turned} domElement={stage} picked={picked} onPick={setPicked} />
        </Scene3D>
        {gl && (
          <div className="absolute bottom-2 right-5 flex gap-2 md:right-8">
            <button
              type="button"
              aria-label={c.home}
              title={c.home}
              disabled={!moved && zoom === 1}
              onClick={() => {
                setHome((h) => h + 1);
                setZoom(1);
                setMoved(false);
              }}
              className="relative mr-2 grid size-10 place-items-center rounded-full bg-black/[0.055] text-ink transition-[background-color,scale,opacity] duration-150 before:absolute before:-inset-1 hover:bg-black/[0.09] active:scale-[0.94] disabled:pointer-events-none disabled:opacity-35"
            >
              <svg viewBox="0 0 24 24" className="size-[1.125rem]" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                <path d="M3 3v5h5" />
              </svg>
            </button>
            {(
              [
                { label: c.zoomOut, f: 1 / ZOOM.step, off: zoom <= ZOOM.min, d: "M5 12h14" },
                { label: c.zoomIn, f: ZOOM.step, off: zoom >= ZOOM.max, d: "M5 12h14M12 5v14" },
              ] as const
            ).map((b) => (
              <button
                key={b.label}
                type="button"
                aria-label={b.label}
                title={b.label}
                disabled={b.off}
                onClick={() => zoomBy(b.f)}
                className="relative grid size-10 place-items-center rounded-full bg-black/[0.055] text-ink transition-[background-color,scale,opacity] duration-150 before:absolute before:-inset-1 hover:bg-black/[0.09] active:scale-[0.94] disabled:pointer-events-none disabled:opacity-35"
              >
                <svg viewBox="0 0 24 24" className="size-[1.125rem]" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" aria-hidden>
                  <path d={b.d} />
                </svg>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="mt-4 flex flex-col items-center gap-5">
        <div className="wrap flex flex-wrap items-center justify-center gap-3">
          <Segmented
            label={c.nodes.air + " / " + c.nodes.water}
            value={node}
            onChange={(v) => {
              setNode(v);
              setPicked(null);
              setZoom(1);
              setMoved(false);
            }}
            options={[
              { value: "air", label: c.nodes.air },
              { value: "water", label: c.nodes.water },
            ]}
          />
          {gl && (
            <button
              type="button"
              aria-pressed={open}
              onClick={() => {
                setOpen((o) => !o);
                setPicked(null);
              }}
              className={`inline-flex h-11 items-center gap-2 rounded-full px-4 text-[0.9375rem] font-medium transition-[background-color,color,scale] duration-150 active:scale-[0.97] ${
                open ? "bg-ink text-paper" : "bg-black/[0.055] text-ink hover:bg-black/[0.09]"
              }`}
            >
              <BoxOpenIcon className="size-[1.125rem]" strokeWidth={1.75} />
              {open ? c.close : c.inside}
            </button>
          )}
        </div>
        {/* One slot, one job per mode: the colours when closed, the parts when opened. */}
        <div className="grid min-h-[2.625rem] w-full place-items-center">
          <AnimatePresence mode="wait" initial={false}>
            {inside ? (
              <motion.div
                key={`parts-${node}`}
                {...swap}
                ref={strip}
                data-lenis-prevent-horizontal
                // Centred when the row fits; narrower screens scroll it, its edges fading out.
                className="relative w-full overflow-x-auto [mask-image:linear-gradient(90deg,transparent,black_1.25rem,black_calc(100%-1.25rem),transparent)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                <div className="mx-auto w-max px-5">
                  <Segmented
                    label={c.partsLabel}
                    value={picked}
                    onChange={setPicked}
                    options={ORDER[node].map((k) => ({ value: k as string, label: parts[k].name }))}
                  />
                </div>
              </motion.div>
            ) : (
              <motion.div key="swatches" {...swap} className="wrap">
                <Swatches label={c.title} value={swatch} onChange={setSwatch} options={PLA.map((p) => ({ ...p, name: c.swatches[p.value] }))} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
