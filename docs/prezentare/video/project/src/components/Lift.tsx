import React from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {exit, pop, ramp} from '../anim';
import {C, EASE_IO, INTER} from '../theme';
import {Crop, Region} from './Frames';

export type Rect = {readonly x: number; readonly y: number; readonly s: number};

/**
 * A UI card lifted out of a capture: it grows from where it sits in the frame (`from`)
 * to a magnified spot (`to`), labelled, then leaves with a fast ease-in blur at `tOut`.
 */
export const Lift: React.FC<{
  readonly src: string;
  readonly region: Region;
  readonly from?: Rect; // omit to rise in place at `to`
  readonly to: Rect;
  readonly tIn: number;
  readonly tOut?: number;
  readonly label?: string;
  readonly color?: string;
  readonly dur?: number;
  readonly natural?: readonly [number, number];
}> = ({src, region, from, to, tIn, tOut, label, color = C.yellow, dur = 14, natural}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (f < tIn) return null;
  if (tOut !== undefined && f > tOut + 10) return null;
  const p = ramp(f, tIn, tIn + dur, 0, 1, EASE_IO);
  const a = from ?? {x: to.x, y: to.y + 40, s: to.s * 0.94};
  const x = a.x + (to.x - a.x) * p;
  const y = a.y + (to.y - a.y) * p;
  const s = a.s + (to.s - a.s) * p;
  const out = tOut !== undefined ? exit(f, tOut, 8) : {};
  const labelIn = ramp(f, tIn + dur - 4, tIn + dur + 4);
  return (
    <div style={{position: 'absolute', left: x, top: y, opacity: ramp(f, tIn, tIn + 5) * ((out.opacity as number) ?? 1), filter: out.filter}}>
      {label ? <div
        style={{
          position: 'absolute',
          left: 0,
          bottom: region.h * s + 14,
          padding: '8px 16px',
          borderRadius: 10,
          background: color,
          color: '#0b0f14',
          fontFamily: INTER,
          fontWeight: 700,
          fontSize: 26,
          letterSpacing: '-0.01em',
          whiteSpace: 'nowrap',
          opacity: labelIn,
          translate: `0px ${(1 - labelIn) * 8}px`,
          scale: String(0.9 + 0.1 * pop(f, tIn + dur - 4, fps)),
          transformOrigin: 'left bottom',
        }}
      >
        {label}
      </div> : null}
      <Crop
        src={src}
        region={region}
        scale={s}
        natural={natural}
        radius={16}
        style={{
          border: `2px solid color-mix(in oklch, ${color} ${Math.round(30 + 40 * p)}%, transparent)`,
          boxShadow: `0 ${30 * p}px ${90 * p}px rgb(0 0 0 / ${0.6 * p}), 0 0 ${50 * p}px color-mix(in oklch, ${color} 22%, transparent)`,
        }}
      />
    </div>
  );
};

/** A highlight ring around a screen-space rect, popping in at `t`. */
export const Ring: React.FC<{
  readonly r: {readonly x: number; readonly y: number; readonly w: number; readonly h: number};
  readonly t: number;
  readonly color: string;
}> = ({r, t, color}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (f < t) return null;
  return (
    <div
      style={{
        position: 'absolute',
        left: r.x - 6,
        top: r.y - 6,
        width: r.w + 12,
        height: r.h + 12,
        borderRadius: 14,
        border: `3px solid ${color}`,
        boxShadow: `0 0 0 6px color-mix(in oklch, ${color} 20%, transparent), 0 0 40px color-mix(in oklch, ${color} 35%, transparent)`,
        opacity: ramp(f, t, t + 8),
        scale: String(1.05 - 0.05 * pop(f, t, fps, 12)),
      }}
    />
  );
};
