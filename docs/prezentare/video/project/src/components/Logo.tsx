import React from 'react';
import {useCurrentFrame} from 'remotion';
import {ramp} from '../anim';
import {EASE_IO, EASE_OUT} from '../theme';

// Canary lockup, dark-ground variant: brand/lockup-dark.svg (bird #f2c417, shield and wordmark #ffffff).
// Every ground in the film is dark, so the light variant is not used. The paths are the kit's, split in three
// (bird, shield = brand/mark-dark.svg, wordmark = the rest of the lockup) so each part can move on its own.
// If the kit changes, rebuild it (node brand/scripts/build.mjs) and paste the new d attributes here.
const BIRD = 'M72.5 83.2C35.6 229.6 105.8 375.4 242.5 438L28.5 691.3C153.5 727.7 173.2 640.1 231.2 560C411.2 547.5 422.2 384.1 352 323.7ZM450.5 227.4C410.8 233.8 392.2 265.6 367.1 293.2C458.1 367.5 438.6 513.2 334.3 566C429 547.6 492.1 482.6 506 387.4C512.1 345.7 524.6 315.7 569.6 304.9L581.7 300.5C569.7 286.4 555.3 282.7 541.2 273.8C524.2 238.2 488.9 221.2 450.5 227.4Z';
const SHIELD = 'M125 526C91.9 464.3 73 394.9 71.2 322.8C84.8 347.6 101.4 370.3 120.8 390.9C127.7 425.9 139 459.5 154.4 491.2L125 526ZM188.5 139.5L375 22L548 131L548 82L622 82L622 177.6L740 251.9L717.6 287.5L679 263.1L679 311C679 473.6 592.3 623.8 451.5 705L375 749.2L298.5 705C268.4 687.7 240.8 667.2 216 644.1L238.8 607.8C262.8 631 289.8 651.5 319.5 668.7L375 700.7L430.5 668.7C558.3 594.9 637 458.6 637 311L637 236.7L375 71.6L221.8 168.1L188.5 139.5Z';
const WORD = 'M937.7 493.2Q905.8 493.2 880 479.2Q854.3 465.3 839.6 440.6Q825 416 825 385L825 385Q825 354 839.7 329.4Q854.5 304.7 880.2 290.8Q906 276.8 938 276.8L938 276.8Q964.2 276.8 985.8 286Q1007.3 295.2 1022.1 312.6L1022.1 312.6L995 337.9Q972.7 313.3 940 313.3L940 313.3Q919 313.3 902.5 322.4Q885.9 331.6 876.7 347.9Q867.4 364.3 867.4 385L867.4 385Q867.4 405.7 876.7 422.1Q885.9 438.4 902.5 447.6Q919 456.7 940 456.7L940 456.7Q972.7 456.7 995 431.8L995 431.8L1022.1 457.3Q1007.3 474.8 985.6 484Q963.9 493.2 937.7 493.2L937.7 493.2ZM1220.9 490L1200.6 442.5L1098 442.5L1077.9 490L1034.7 490L1129 280L1170.4 280L1264.9 490L1220.9 490ZM1111.9 410L1187 410L1149.4 321.7L1111.9 410ZM1447 280L1488.6 280L1488.6 490L1454.1 490L1341.8 352.4L1341.8 490L1300.2 490L1300.2 280L1334.8 280L1447 417.6L1447 280ZM1710.2 490L1689.9 442.5L1587.3 442.5L1567.2 490L1524 490L1618.2 280L1659.6 280L1754.2 490L1710.2 490ZM1601.2 410L1676.3 410L1638.6 321.7L1601.2 410ZM1970.9 490L1925.7 490L1883.6 429.4Q1881.3 429.6 1877.2 429.6L1877.2 429.6L1831.4 429.6L1831.4 490L1789.4 490L1789.4 280L1877.2 280Q1904.7 280 1925.1 289.1Q1945.4 298.2 1956.3 315.1Q1967.2 332 1967.2 355.2L1967.2 355.2Q1967.2 378.8 1955.8 395.8Q1944.3 412.9 1923 421.5L1923 421.5L1970.9 490ZM1924.8 355.2Q1924.8 335.8 1912.2 325.4Q1899.5 315.1 1875.2 315.1L1875.2 315.1L1831.4 315.1L1831.4 395.5L1875.2 395.5Q1899.5 395.5 1912.2 385Q1924.8 374.4 1924.8 355.2L1924.8 355.2ZM2192 280L2110 415.8L2110 490L2068 490L2068 416L1985.9 280L2030.7 280L2090.5 379.5L2150.7 280L2192 280Z';

const YELLOW = '#f2c417';
const INK = '#ffffff';

// SVG parts transform around their own box, so scale/rotate read like HTML.
const part: React.CSSProperties = {transformBox: 'fill-box', transformOrigin: 'center'};

/**
 * Mark + wordmark at the kit's spacing. `bird`, `shield`, `word` and `mark` take animation styles;
 * `behind` draws extra SVG under the mark (same coordinates), e.g. warning pulses.
 */
export const Lockup: React.FC<{
  readonly height: number;
  readonly bird?: React.CSSProperties;
  readonly shield?: React.CSSProperties;
  readonly mark?: React.CSSProperties;
  readonly word?: React.CSSProperties;
  readonly behind?: React.ReactNode;
  readonly style?: React.CSSProperties;
}> = ({height, bird, shield, mark, word, behind, style}) => {
  const k = height / 728;
  return (
    <div role="img" aria-label="Canary" style={{display: 'flex', gap: 85 * k, ...style}}>
      <svg viewBox="28 22 712 728" width={712 * k} height={height} style={{overflow: 'visible', ...mark}}>
        {behind}
        <path d={SHIELD} fill={INK} style={{...part, ...shield}} />
        <path d={BIRD} fill={YELLOW} style={{...part, ...bird}} />
      </svg>
      <svg viewBox="825 22 1367 728" width={1367 * k} height={height} style={{overflow: 'visible', ...word}}>
        <path d={WORD} fill={INK} />
      </svg>
    </div>
  );
};

/**
 * Brand reveal landing on frame \`at\` (the spoken "Canary"): the shield settles in, the bird flies in on an arc
 * and lands with a small squash, then the wordmark wipes out from behind the mark. Optional shield-shaped
 * warning pulses take the place of the old dot's rings.
 */
export const LockupReveal: React.FC<{
  readonly height: number;
  readonly at: number;
  readonly pulses?: {readonly from: number; readonly count: number; readonly every: number; readonly grow: number};
  readonly style?: React.CSSProperties;
}> = ({height, at, pulses, style}) => {
  const f = useCurrentFrame();
  const fly = ramp(f, at - 9, at + 3, 0, 1, (t) => t);
  const land = f >= at + 3 ? Math.sin(Math.PI * Math.min(1, (f - at - 3) / 6)) : 0;
  const w = ramp(f, at + 2, at + 16);
  return (
    <Lockup
      height={height}
      style={style}
      mark={{filter: `drop-shadow(0 0 ${height * 0.1}px rgb(242 196 23 / ${0.28 * ramp(f, at, at + 12)}))`}}
      shield={{opacity: ramp(f, at - 11, at + 1), scale: String(0.94 + 0.06 * ramp(f, at - 11, at + 3))}}
      // x eases in-out, y eases out: the flight bends into an arc
      bird={{
        opacity: ramp(f, at - 9, at - 4),
        translate: `${-170 * (1 - EASE_IO(fly))}px ${80 * (1 - EASE_OUT(fly))}px`,
        rotate: `${-14 * (1 - EASE_OUT(fly))}deg`,
        scale: `${1 + 0.06 * land} ${1 - 0.06 * land}`,
      }}
      word={{clipPath: `inset(-10% ${(1 - w) * 100}% -10% 0)`, translate: `${(w - 1) * 28}px 0px`, filter: w < 1 ? `blur(${(1 - w) * 6}px)` : undefined}}
      behind={
        pulses
          ? Array.from({length: pulses.count}, (_, k) => {
              const st = pulses.from + k * pulses.every;
              const p = ramp(f, st, st + 44);
              return f < st ? null : <path key={k} d={SHIELD} fill={YELLOW} style={{...part, opacity: (1 - p) * 0.45, scale: String(1 + p * (pulses.grow - 1))}} />;
            })
          : null
      }
    />
  );
};
