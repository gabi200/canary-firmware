import React from 'react';
import {C, MONO} from '../theme';

// Poster 1's building section: three floors, two flats each, the entrance below.
export type UnitState = 'calm' | 'alarm' | 'warn' | 'safe' | 'dim';
export type Unit = {
  readonly state?: UnitState;
  readonly glow?: number; // 0..1 hazard glow strength
  readonly people?: number;
  readonly peopleQ?: number; // 0..1 "?" badges over people
  readonly check?: number; // 0..1 safe check badge
};
export type BuildingChip = {readonly unit: number; readonly label: string; readonly color: string; readonly p: number};

const BW = 520;
const BH = 640;
const UNIT_W = 196;
const UNIT_H = 128;
const COLS = [44, 280];
const ROWS = [70, 238, 406]; // F3, F2, F1
export const unitRect = (i: number) => ({x: COLS[i % 2], y: ROWS[Math.floor(i / 2)], w: UNIT_W, h: UNIT_H});

const stateFill = (s: UnitState | undefined) => {
  switch (s) {
    case 'alarm':
      return 'color-mix(in oklab, #d93a40 38%, oklch(0.24 0.02 240))';
    case 'warn':
      return 'color-mix(in oklab, #d4a11e 30%, oklch(0.24 0.02 240))';
    case 'safe':
      return 'color-mix(in oklab, #2fa84f 28%, oklch(0.24 0.02 240))';
    case 'dim':
      return 'oklch(0.2 0.015 240)';
    default:
      return 'oklch(0.255 0.022 235)';
  }
};
const stateStroke = (s: UnitState | undefined) =>
  s === 'alarm' ? 'rgb(255 123 114 / 0.75)' : s === 'warn' ? 'rgb(227 181 74 / 0.7)' : s === 'safe' ? 'rgb(86 200 120 / 0.7)' : 'rgb(255 255 255 / 0.12)';

export const Building: React.FC<{
  readonly units: readonly Unit[];
  readonly chips?: readonly BuildingChip[];
  readonly width?: number;
  readonly pulse?: number; // frame-driven 0..1 for alarm breathing
  readonly roof?: string;
  readonly style?: React.CSSProperties;
  readonly labels?: boolean;
}> = ({units, chips = [], width = 520, pulse = 0, roof = C.cyan, style, labels = true}) => {
  const s = width / BW;
  return (
    <div style={{width: BW * s, height: BH * s, position: 'relative', ...style}}>
      <svg width={BW * s} height={BH * s} viewBox={`0 0 ${BW} ${BH}`} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
        <defs>
          <radialGradient id="hz" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ff5a4f" stopOpacity="0.85" />
            <stop offset="60%" stopColor="#d93a40" stopOpacity="0.25" />
            <stop offset="100%" stopColor="#d93a40" stopOpacity="0" />
          </radialGradient>
          <clipPath id="body">
            <rect x="0" y="30" width={BW} height={BH - 30} rx="18" />
          </clipPath>
        </defs>
        {/* body */}
        <rect x="0" y="30" width={BW} height={BH - 30} rx="18" fill="oklch(0.19 0.022 240)" stroke="rgb(255 255 255 / 0.14)" strokeWidth="2" />
        <rect x="-8" y="16" width={BW + 16} height="22" rx="6" fill={roof} />
        {/* hazard glows under the flats, clipped to the building */}
        <g clipPath="url(#body)">
          {units.map((u, i) => {
            const r = unitRect(i);
            const g = u.glow ?? 0;
            if (g <= 0) return null;
            const rr = 120 + 150 * g + pulse * 18;
            return <circle key={`g${i}`} cx={r.x + r.w / 2} cy={r.y + r.h / 2} r={rr} fill="url(#hz)" opacity={Math.min(1, g * 1.2)} />;
          })}
        </g>
        {units.map((u, i) => {
          const r = unitRect(i);
          return (
            <g key={i}>
              <rect x={r.x} y={r.y} width={r.w} height={r.h} rx="10" fill={stateFill(u.state)} stroke={stateStroke(u.state)} strokeWidth="2" />
              {/* window grid */}
              {[1, 2, 3].map((k) => (
                <line key={`v${k}`} x1={r.x + (r.w / 4) * k} y1={r.y + 10} x2={r.x + (r.w / 4) * k} y2={r.y + r.h - 10} stroke="rgb(255 255 255 / 0.08)" strokeWidth="2" />
              ))}
              {[1, 2].map((k) => (
                <line key={`h${k}`} x1={r.x + 10} y1={r.y + (r.h / 3) * k} x2={r.x + r.w - 10} y2={r.y + (r.h / 3) * k} stroke="rgb(255 255 255 / 0.08)" strokeWidth="2" />
              ))}
            </g>
          );
        })}
        {/* entrance */}
        <rect x={BW / 2 - 42} y={BH - 70} width="84" height="70" rx="8" fill="oklch(0.32 0.03 200)" stroke="rgb(255 255 255 / 0.16)" strokeWidth="2" />
        {labels
          ? ['F3', 'F2', 'F1'].map((l, k) => (
              <text key={l} x={-40} y={ROWS[k] + UNIT_H / 2 + 8} fill="rgb(255 255 255 / 0.45)" fontFamily={MONO} fontWeight={700} fontSize="22">
                {l}
              </text>
            ))
          : null}
      </svg>
      {/* people, badges, chips as HTML on top */}
      {units.map((u, i) => {
        const r = unitRect(i);
        const n = u.people ?? 0;
        return (
          <React.Fragment key={`p${i}`}>
            {Array.from({length: n}).map((_, k) => {
              const cx = r.x + r.w * (0.3 + 0.2 * k);
              const cy = r.y + r.h * 0.62;
              return (
                <div key={k} style={{position: 'absolute', left: (cx - 9) * s, top: (cy - 22) * s, width: 18 * s, height: 44 * s}}>
                  <div style={{width: 16 * s, height: 16 * s, borderRadius: '50%', background: 'rgb(255 255 255 / 0.9)', margin: '0 auto'}} />
                  <div style={{width: 18 * s, height: 22 * s, borderRadius: `${9 * s}px ${9 * s}px ${4 * s}px ${4 * s}px`, background: 'rgb(255 255 255 / 0.9)', marginTop: 3 * s}} />
                  {(u.peopleQ ?? 0) > 0 ? (
                    <div
                      style={{
                        position: 'absolute',
                        left: 6 * s,
                        top: -34 * s,
                        width: 30 * s,
                        height: 30 * s,
                        borderRadius: '50%',
                        background: C.amber,
                        color: '#1c1503',
                        fontFamily: MONO,
                        fontWeight: 700,
                        fontSize: 20 * s,
                        display: 'grid',
                        placeItems: 'center',
                        opacity: u.peopleQ,
                        scale: String(0.6 + 0.4 * (u.peopleQ ?? 0)),
                      }}
                    >
                      ?
                    </div>
                  ) : null}
                </div>
              );
            })}
            {(u.check ?? 0) > 0 ? (
              <div
                style={{
                  position: 'absolute',
                  left: (r.x + r.w - 46) * s,
                  top: (r.y + 12) * s,
                  width: 34 * s,
                  height: 34 * s,
                  borderRadius: '50%',
                  background: C.safe,
                  display: 'grid',
                  placeItems: 'center',
                  opacity: u.check,
                  scale: String(0.5 + 0.5 * (u.check ?? 0)),
                }}
              >
                <svg width={20 * s} height={20 * s} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 6 9 17l-5-5" />
                </svg>
              </div>
            ) : null}
          </React.Fragment>
        );
      })}
      {chips.map((c, k) => {
        const r = unitRect(c.unit);
        return (
          <div
            key={k}
            style={{
              position: 'absolute',
              left: (r.x + 12) * s,
              top: (r.y + 12) * s,
              padding: `${5 * s}px ${12 * s}px`,
              borderRadius: 8 * s,
              fontFamily: MONO,
              fontWeight: 700,
              fontSize: 19 * s,
              letterSpacing: '0.06em',
              color: c.color,
              background: `color-mix(in oklab, ${c.color} 18%, oklch(0.16 0.02 240))`,
              border: `2px solid ${c.color}`,
              opacity: c.p,
              translate: `0px ${(1 - c.p) * 10 * s}px`,
              scale: String(0.85 + 0.15 * c.p),
              transformOrigin: 'left top',
              whiteSpace: 'nowrap',
            }}
          >
            {c.label}
          </div>
        );
      })}
    </div>
  );
};
