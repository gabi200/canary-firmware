import {interpolate, spring} from 'remotion';
import {EASE_IN, EASE_OUT} from './theme';

const CL = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

/** Clamped interpolation between two frames (ease-out by default). */
export const ramp = (
  f: number,
  a: number,
  b: number,
  from = 0,
  to = 1,
  easing: (t: number) => number = EASE_OUT,
): number => interpolate(f, [a, b], [from, to], {...CL, easing});

/** Enter: fade + rise + un-blur (ui-motion-rules: ease-out, transform/opacity/filter only). */
export const enter = (f: number, start: number, dur = 10, dist = 26): React.CSSProperties => {
  const p = ramp(f, start, start + dur);
  return {
    opacity: p,
    translate: `0px ${(1 - p) * dist}px`,
    filter: p < 1 ? `blur(${(1 - p) * 8}px)` : undefined,
  };
};

/** Exit: faster than the enter (≈20%), ease-in. */
export const exit = (f: number, start: number, dur = 8): React.CSSProperties => {
  const p = ramp(f, start, start + dur, 0, 1, EASE_IN);
  return {
    opacity: 1 - p,
    filter: p > 0 ? `blur(${p * 6}px)` : undefined,
  };
};

/** Spring with a small overshoot: follow-through for pops and landings. */
export const pop = (f: number, start: number, fps: number, damping = 13): number =>
  spring({frame: f - start, fps, config: {damping, stiffness: 170, mass: 0.7}});

/** Count-up driven by the frame (deterministic). */
export const countTo = (f: number, start: number, dur: number, from: number, to: number): number =>
  Math.round(ramp(f, start, start + dur, from, to));
