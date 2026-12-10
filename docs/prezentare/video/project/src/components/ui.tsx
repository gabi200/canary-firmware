import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {enter, exit, pop, ramp} from '../anim';
import {C, INTER, MARGIN, MONO} from '../theme';
import {Icon, IconName} from './Icon';
import {Lockup} from './Logo';

/** Continuous backdrop: navy glow from the posters' header, dot grid, vignette. */
export const Background: React.FC = () => {
  const frame = useCurrentFrame();
  const drift = frame * 0.12;
  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(130% 95% at 50% -12% in oklab, oklch(0.27 0.045 228) 0%, ${C.bg} 58%, oklch(0.105 0.015 250) 100%)`,
      }}
    >
      <AbsoluteFill
        style={{
          backgroundImage: 'radial-gradient(rgb(255 255 255 / 0.065) 1.2px, transparent 1.5px)',
          backgroundSize: '36px 36px',
          backgroundPosition: `${drift}px ${drift * 0.5}px`,
          maskImage: 'radial-gradient(85% 75% at 50% 42%, black 25%, transparent 100%)',
        }}
      />
      <AbsoluteFill style={{boxShadow: 'inset 0 0 300px rgb(0 0 0 / 0.55)'}} />
    </AbsoluteFill>
  );
};

/** Scene wrapper: soft enter, faster ease-in exit with blur. */
export const SceneShell: React.FC<{
  readonly children: React.ReactNode;
  readonly inFrames?: number;
  readonly outFrames?: number;
}> = ({children, inFrames = 8, outFrames = 7}) => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const a = inFrames > 0 ? ramp(frame, 0, inFrames) : 1; // 0: hard in, for a scene that continues the last one
  const out = exit(frame, durationInFrames - outFrames, outFrames);
  return (
    <AbsoluteFill
      style={{
        opacity: Math.min(a, out.opacity as number),
        filter: out.filter,
        scale: String(1 + (1 - a) * 0.012),
      }}
    >
      {children}
    </AbsoluteFill>
  );
};

/** Poster-style eyebrow: "02 / AIR SENSOR NODE". */
export const Eyebrow: React.FC<{
  readonly children: React.ReactNode;
  readonly color?: string;
  readonly size?: number;
  readonly style?: React.CSSProperties;
}> = ({children, color = C.cyan, size = 22, style}) => (
  <div
    style={{
      fontFamily: MONO,
      fontWeight: 700,
      fontSize: size,
      letterSpacing: '0.16em',
      textTransform: 'uppercase',
      color,
      ...style,
    }}
  >
    {children}
  </div>
);

/** Top-left section label + top-right Canary lockup, like every poster page. */
export const SceneHeader: React.FC<{
  readonly index: string;
  readonly label: string;
  readonly start?: number;
}> = ({index, label, start = 4}) => {
  const frame = useCurrentFrame();
  return (
    <>
      <div style={{position: 'absolute', left: MARGIN, top: 64, display: 'flex', alignItems: 'center', gap: 16, ...enter(frame, start, 10, 12)}}>
        <div style={{width: 4, height: 26, borderRadius: 2, background: C.cyan}} />
        <Eyebrow>
          {index} / {label}
        </Eyebrow>
      </div>
      <div style={{position: 'absolute', right: MARGIN, top: 51, ...enter(frame, start + 3, 10, 12)}}>
        <Lockup height={44} />
      </div>
    </>
  );
};

type Seg = {readonly t: string; readonly c?: string};

/** Headline with a word-by-word rise (stagger = follow-through, one focus at a time). */
export const Headline: React.FC<{
  readonly segs: readonly Seg[];
  readonly start: number;
  readonly size?: number;
  readonly weight?: number;
  readonly stagger?: number;
  readonly style?: React.CSSProperties;
  readonly lineHeight?: number;
}> = ({segs, start, size = 84, weight = 700, stagger = 2, style, lineHeight = 1.04}) => {
  const frame = useCurrentFrame();
  let i = 0;
  return (
    <div
      style={{
        fontFamily: INTER,
        fontWeight: weight,
        fontSize: size,
        letterSpacing: '-0.035em',
        lineHeight,
        color: C.text,
        ...style,
      }}
    >
      {segs.map((s, si) => (
        <span key={si} style={{color: s.c}}>
          {s.t.split(/(\s+|\n)/).map((w, wi) => {
            if (w === '\n') return <br key={wi} />;
            if (/^\s+$/.test(w)) return w;
            const idx = i++;
            return (
              <span key={wi} style={{display: 'inline-block', ...enter(frame, start + idx * stagger, 12, size * 0.32)}}>
                {w}
              </span>
            );
          })}
        </span>
      ))}
    </div>
  );
};

export const Body: React.FC<{
  readonly children: React.ReactNode;
  readonly size?: number;
  readonly color?: string;
  readonly style?: React.CSSProperties;
}> = ({children, size = 34, color = C.text2, style}) => (
  <div style={{fontFamily: INTER, fontWeight: 400, fontSize: size, lineHeight: 1.35, color, letterSpacing: '-0.01em', ...style}}>
    {children}
  </div>
);

export type Tone = 'neutral' | 'cyan' | 'safe' | 'amber' | 'red' | 'blue' | 'violet' | 'yellow';
const TONE: Record<Tone, readonly [string, string]> = {
  neutral: ['rgb(255 255 255 / 0.5)', C.text2],
  cyan: [C.cyan, '#7fe0ec'],
  safe: [C.safe, C.safeText],
  amber: [C.amber, C.amberText],
  red: [C.red, C.redText],
  blue: [C.blue, C.blueText],
  violet: [C.violet, C.violetText],
  yellow: [C.yellow, '#f7d75a'],
};

/** Mono pill, alpha-tinted border and fill (ui-design-rules 2 + 3). */
export const Chip: React.FC<{
  readonly children: React.ReactNode;
  readonly tone?: Tone;
  readonly icon?: IconName;
  readonly size?: number;
  readonly solid?: boolean;
  readonly style?: React.CSSProperties;
}> = ({children, tone = 'neutral', icon, size = 20, solid, style}) => {
  const [base, text] = TONE[tone];
  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: size * 0.5,
        padding: `${size * 0.42}px ${size * 0.8}px`,
        borderRadius: 999,
        fontFamily: MONO,
        fontWeight: 700,
        fontSize: size,
        letterSpacing: '0.08em',
        textTransform: 'uppercase',
        color: solid ? '#fff' : text,
        background: solid ? base : `color-mix(in oklch, ${base} 16%, transparent)`,
        border: `1.5px solid color-mix(in oklch, ${base} ${solid ? 100 : 42}%, transparent)`,
        whiteSpace: 'nowrap',
        ...style,
      }}
    >
      {icon ? <Icon name={icon} size={size * 1.1} stroke={2.5} /> : null}
      {children}
    </div>
  );
};

/** Surface card: lighter surface for elevation in the dark (ui-design-rules 8). */
export const Card: React.FC<{
  readonly children: React.ReactNode;
  readonly style?: React.CSSProperties;
  readonly radius?: number;
  readonly pad?: number;
  readonly tone?: string;
}> = ({children, style, radius = 24, pad = 28, tone}) => (
  <div
    style={{
      background: C.surface,
      border: `1.5px solid ${tone ? `color-mix(in oklch, ${tone} 45%, transparent)` : C.line}`,
      borderRadius: radius,
      padding: pad,
      boxShadow: '0 1px 0 rgb(255 255 255 / 0.05) inset, 0 24px 60px rgb(0 0 0 / 0.35)',
      ...style,
    }}
  >
    {children}
  </div>
);

/** Icon in a tinted rounded square. */
export const IconTile: React.FC<{
  readonly name: IconName;
  readonly tone?: string;
  readonly size?: number;
  readonly style?: React.CSSProperties;
}> = ({name, tone = C.cyan, size = 64, style}) => (
  <div
    style={{
      width: size,
      height: size,
      borderRadius: size * 0.28,
      display: 'grid',
      placeItems: 'center',
      color: tone,
      background: `color-mix(in oklch, ${tone} 15%, transparent)`,
      border: `1.5px solid color-mix(in oklch, ${tone} 38%, transparent)`,
      flexShrink: 0,
      ...style,
    }}
  >
    <Icon name={name} size={size * 0.5} stroke={2} />
  </div>
);

/** Pop-in wrapper with spring overshoot. */
export const Pop: React.FC<{
  readonly at: number;
  readonly children: React.ReactNode;
  readonly style?: React.CSSProperties;
  readonly from?: number;
}> = ({at, children, style, from = 0.6}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = pop(frame, at, fps);
  return (
    <div style={{opacity: ramp(frame, at, at + 5), scale: String(from + (1 - from) * s), ...style}}>{children}</div>
  );
};
