import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {enter, ramp} from '../anim';
import {Building, Unit, unitRect} from '../components/Building';
import {SceneHeader, SceneShell} from '../components/ui';
import {C, INTER, MONO} from '../theme';
import {wordAt, W_} from '../timing';

const QUESTIONS = ['Where did it start?', 'How fast is it spreading?', "Who's still inside?"];

export const S02Problem: React.FC = () => {
  const f = useCurrentFrame();
  const tWhere = wordAt('problem', 'c2', W_.c2_where) - 4;
  const tFast = wordAt('problem', 'c2', W_.c2_howFast) - 4;
  const tWho = wordAt('problem', 'c2', W_.c2_who) - 4;
  const starts = [tWhere, tFast, tWho];

  const pulse = (Math.sin(f / 5) + 1) / 2;
  const spread = ramp(f, tFast, tFast + 40);
  const origin = ramp(f, 0, 18);
  const q = ramp(f, tWho, tWho + 10);
  const units: Unit[] = [
    {state: spread > 0.5 ? 'alarm' : 'calm', glow: spread * 0.7, people: 1, peopleQ: q},
    {state: 'calm', people: 2, peopleQ: q},
    {state: 'alarm', glow: 0.35 + 0.65 * origin, people: 1, peopleQ: q},
    {state: spread > 0.6 ? 'warn' : 'calm', glow: spread * 0.45},
    {state: 'calm', people: 2, peopleQ: q},
    {state: 'calm', people: 1, peopleQ: q},
  ];
  const ring = ramp(f, tWhere, tWhere + 12);
  const BW = 540;
  const s = BW / 520;
  const o = unitRect(2);

  return (
    <SceneShell>
      <AbsoluteFill>
        <SceneHeader index="01" label="The problem" />
        <div style={{position: 'absolute', left: 230, top: 210, ...enter(f, 0, 12, 20)}}>
          <Building units={units} width={BW} pulse={pulse} />
          {/* "where did it start?" marker on the origin flat */}
          <div
            style={{
              position: 'absolute',
              left: (o.x - 10) * s,
              top: (o.y - 10) * s,
              width: (o.w + 20) * s,
              height: (o.h + 20) * s,
              borderRadius: 18,
              border: `3px dashed ${C.amberText}`,
              opacity: ring * (1 - ramp(f, tFast + 10, tFast + 20) * 0.6),
              scale: String(1.12 - 0.12 * ring),
            }}
          />
        </div>
        <div style={{position: 'absolute', left: 900, top: 330, display: 'flex', flexDirection: 'column', gap: 48}}>
          {QUESTIONS.map((text, i) => {
            const st = starts[i];
            const next = starts[i + 1] ?? 9999;
            const dim = ramp(f, next, next + 8);
            return (
              <div key={text} style={{display: 'flex', alignItems: 'center', gap: 28, ...enter(f, st, 11, 30)}}>
                <div
                  style={{
                    width: 64,
                    height: 64,
                    borderRadius: 18,
                    display: 'grid',
                    placeItems: 'center',
                    fontFamily: MONO,
                    fontWeight: 700,
                    fontSize: 34,
                    color: '#1c1503',
                    background: C.amber,
                    opacity: 1 - dim * 0.55,
                  }}
                >
                  ?
                </div>
                <div
                  style={{
                    fontFamily: INTER,
                    fontWeight: 700,
                    fontSize: 70,
                    letterSpacing: '-0.035em',
                    color: C.text,
                    opacity: 1 - dim * 0.55,
                  }}
                >
                  {text}
                </div>
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
    </SceneShell>
  );
};
