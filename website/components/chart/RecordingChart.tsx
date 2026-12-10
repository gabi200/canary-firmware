"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import data from "@/data/recordings.json";
import { numberFormat, type Dict, type Lang } from "@/lib/i18n";

export type RunKey = "smoke" | "cooking" | "gas";
type Point = [t: number, value: number, level: number, phase: string];
type Run = { started: string; firmware: string; channel: string; warn: number; danger: number; points: Point[] };
const RUNS = data as unknown as Record<RunKey, Run>;

/* Each run keeps its own vertical scale; where the story is "stayed under it", the warning level is drawn. */
const VIEW: Record<RunKey, { yMax: number; unit: string; warnLine?: boolean }> = {
  smoke: { yMax: 1800, unit: "µg/m³" },
  cooking: { yMax: 100, unit: "µg/m³", warnLine: true },
  gas: { yMax: 2000, unit: "", warnLine: true },
};

type Mark = { t: number; key: "rise" | "sounding" | "gasOn"; side: "left" | "right" } | { from: number; to: number; key: "cooking" };
/* Moments from the recordings: smoke first rises at 34 s, the buzzer sounds at 38 s; cooking and gas event windows. At most two notes per run. */
const MARKS: Record<RunKey, Mark[]> = {
  smoke: [
    { t: 34, key: "rise", side: "left" },
    { t: 38, key: "sounding", side: "right" },
  ],
  cooking: [{ from: 204, to: 638, key: "cooking" }],
  gas: [{ t: 222, key: "gasOn", side: "right" }],
};

const M = { top: 30, right: 12, bottom: 28, left: 12 };

export function RecordingChart({ run, t, lang, describedBy }: { run: RunKey; t: Dict; lang: Lang; describedBy?: string }) {
  const wrap = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0); // measured on mount; the SVG is drawn at its real pixel width
  const [hover, setHover] = useState<number | null>(null);
  const [shownRun, setShownRun] = useState(run);
  if (shownRun !== run) {
    setShownRun(run);
    setHover(null);
  }
  const [tableOpen, setTableOpen] = useState(false);
  const liveId = useId();
  const rec = RUNS[run];
  const view = VIEW[run];
  const pts = rec.points;
  const xMax = pts[pts.length - 1][0];

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const H = width < 560 ? 260 : 340;
  const pw = Math.max(10, width - M.left - M.right);
  const ph = H - M.top - M.bottom;
  const x = (s: number) => M.left + (s / xMax) * pw;
  const y = (v: number) => M.top + ph - (Math.min(v, view.yMax) / view.yMax) * ph;
  const fmt = (v: number) => numberFormat(lang, v);

  const { line, area } = useMemo(() => {
    let line = "";
    pts.forEach((p, i) => {
      const gap = i > 0 && p[0] - pts[i - 1][0] > 5;
      line += `${i === 0 || gap ? "M" : "L"}${x(p[0]).toFixed(1)},${y(p[1]).toFixed(1)}`;
    });
    const area = `${line}L${x(xMax).toFixed(1)},${y(0)}L${x(pts[0][0]).toFixed(1)},${y(0)}Z`;
    return { line, area };
    // x and y are pure functions of these inputs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pts, pw, ph, xMax, view.yMax]);

  const pick = (clientX: number) => {
    const box = wrap.current?.getBoundingClientRect();
    if (!box) return;
    const s = ((clientX - box.left - M.left) / pw) * xMax;
    let lo = 0;
    let hi = pts.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (pts[mid][0] < s) lo = mid;
      else hi = mid;
    }
    setHover(Math.abs(pts[lo][0] - s) <= Math.abs(pts[hi][0] - s) ? lo : hi);
  };
  const onKey = (e: React.KeyboardEvent) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (e.key === "Escape") return setHover(null);
    if (!step) return;
    e.preventDefault();
    const by = e.shiftKey ? 10 : 1;
    setHover((h) => Math.min(pts.length - 1, Math.max(0, (h ?? (step > 0 ? -1 : pts.length)) + step * by)));
  };

  const hp = hover === null ? null : pts[hover];
  const stateName = (level: number) => [t.proof.states.calm, t.proof.states.warning, t.proof.states.sounding][level];
  const reading = (p: Point) => `${fmt(p[1])}${view.unit ? ` ${view.unit}` : ""}`;
  const axisLabel = run === "gas" ? t.proof.axis.gas : t.proof.axis.pm;
  const end = xMax < 120 ? `${fmt(xMax)} ${t.proof.tooltip.s}` : `${fmt(Math.round(xMax / 60))} ${t.proof.axis.min}`;
  // The red dot marks the first second the buzzer sounded, where that moment is annotated.
  const alarm = MARKS[run].some((m) => m.key === "sounding") ? pts.find((p) => p[2] === 2) : undefined;

  return (
    <div className="mt-8">
      <p className="small font-medium text-ink-2">{axisLabel}</p>

      <div
        ref={wrap}
        role="group"
        tabIndex={0}
        aria-label={`${axisLabel}. ${t.proof.table}`}
        aria-describedby={describedBy}
        onKeyDown={onKey}
        onBlur={() => setHover(null)}
        className="relative mt-2 touch-pan-y select-none rounded-[10px] outline-offset-4"
      >
        {width > 0 && (
          <svg width={width} height={H} viewBox={`0 0 ${width} ${H}`} className="block overflow-visible" aria-hidden>
            <line x1={M.left} x2={M.left + pw} y1={y(0)} y2={y(0)} stroke="rgb(0 0 0 / 0.14)" strokeWidth={1} />

            {MARKS[run].map((m) =>
              "from" in m ? (
                <g key={m.key}>
                  <rect x={x(m.from)} y={M.top - 6} width={x(m.to) - x(m.from)} height={ph + 6} fill="rgb(0 0 0 / 0.035)" />
                  <text x={x(m.from)} y={M.top - 10} className="fill-ink text-[13px] font-medium">
                    {t.proof.marks[m.key]}
                  </text>
                </g>
              ) : (
                <g key={m.key}>
                  <line x1={x(m.t)} x2={x(m.t)} y1={M.top - 6} y2={M.top + ph} stroke="rgb(0 0 0 / 0.24)" strokeWidth={1} strokeDasharray="3 3" />
                  <text
                    x={x(m.t) + (m.side === "left" ? -8 : 8)}
                    y={M.top - 10}
                    textAnchor={m.side === "left" ? "end" : "start"}
                    className="fill-ink text-[13px] font-medium"
                  >
                    {t.proof.marks[m.key]}
                  </text>
                </g>
              ),
            )}

            {view.warnLine && (
              <g>
                <line x1={M.left} x2={M.left + pw} y1={y(rec.warn)} y2={y(rec.warn)} stroke="rgb(0 0 0 / 0.3)" strokeWidth={1} strokeDasharray="5 4" />
                <text x={M.left} y={y(rec.warn) - 8} className="fill-ink-2 text-[13px] font-medium">
                  {t.proof.marks.warnLevel}
                </text>
              </g>
            )}

            <path d={area} fill="var(--color-ink)" fillOpacity={0.07} />
            <path d={line} fill="none" stroke="var(--color-ink)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />

            {alarm && <circle cx={x(alarm[0])} cy={y(alarm[1])} r={5.5} fill="var(--color-danger)" stroke="var(--color-paper)" strokeWidth={2} />}

            <text x={M.left} y={H - 6} className="tnum fill-ink-2 text-[12px]">
              0
            </text>
            <text x={M.left + pw} y={H - 6} textAnchor="end" className="tnum fill-ink-2 text-[12px]">
              {end}
            </text>

            {hp && (
              <g>
                <line x1={x(hp[0])} x2={x(hp[0])} y1={M.top} y2={M.top + ph} stroke="var(--color-ink)" strokeOpacity={0.45} strokeWidth={1} />
                <circle cx={x(hp[0])} cy={y(hp[1])} r={4.5} fill="var(--color-ink)" stroke="var(--color-paper)" strokeWidth={2} />
              </g>
            )}
          </svg>
        )}
        {width === 0 && <div style={{ height: H }} />}

        <div
          className="absolute"
          style={{ left: M.left, top: M.top, width: pw, height: ph }}
          onPointerMove={(e) => pick(e.clientX)}
          onPointerDown={(e) => pick(e.clientX)}
          onPointerLeave={() => setHover(null)}
        />

        {hp && (
          <div
            aria-hidden
            className="pointer-events-none absolute z-10 rounded-[10px] bg-white px-3 py-2 shadow-[0_1px_2px_rgb(0_0_0/0.08),0_6px_20px_rgb(0_0_0/0.1)]"
            style={{
              left: Math.min(Math.max(x(hp[0]) - 70, 0), width - 150),
              top: Math.max(0, y(hp[1]) - 74),
              width: 150,
            }}
          >
            <p className="tnum text-[1.0625rem] font-semibold leading-tight">{reading(hp)}</p>
            <p className="small tnum mt-0.5 text-ink-2">
              {fmt(hp[0])} {t.proof.tooltip.s} · {stateName(hp[2])}
            </p>
          </div>
        )}
        <p id={liveId} aria-live="polite" className="sr-only">
          {hp ? `${fmt(hp[0])} ${t.proof.tooltip.s}: ${reading(hp)}, ${stateName(hp[2])}` : ""}
        </p>
      </div>

      <details className="mt-6" onToggle={(e) => setTableOpen((e.target as HTMLDetailsElement).open)}>
        <summary className="small cursor-pointer font-medium text-ink-2 hover:text-ink">{t.proof.table}</summary>
        {tableOpen && (
          <div data-lenis-prevent className="mt-3 max-h-80 overflow-auto rounded-[10px] border border-black/10">
            <table className="small tnum w-full text-left">
              <thead className="sticky top-0 bg-paper">
                <tr className="border-b border-black/10">
                  <th className="px-3 py-2 font-medium">{t.proof.tableHead.t}</th>
                  <th className="px-3 py-2 font-medium">
                    {t.proof.tableHead.v}
                    {view.unit && ` (${view.unit})`}
                  </th>
                  <th className="px-3 py-2 font-medium">{t.proof.tableHead.state}</th>
                </tr>
              </thead>
              <tbody>
                {pts.map((p) => (
                  <tr key={p[0]} className="border-b border-black/5 last:border-0">
                    <td className="px-3 py-1.5">{fmt(p[0])}</td>
                    <td className="px-3 py-1.5">{fmt(p[1])}</td>
                    <td className="px-3 py-1.5">{stateName(p[2])}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </details>
    </div>
  );
}
