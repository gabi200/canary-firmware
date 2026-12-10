import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {enter, ramp} from '../anim';
import {Icon, IconName} from '../components/Icon';
import {LockupReveal} from '../components/Logo';
import {SceneShell} from '../components/ui';
import {C, EASE_IO, INTER, MONO} from '../theme';
import {sceneFrame, vo, wordAt, W_} from '../timing';

const STEPS: readonly {readonly label: string; readonly icon: IconName; readonly tone: string}[] = [
  {label: 'Detect', icon: 'radar', tone: C.cyan},
  {label: 'Alert', icon: 'bell', tone: C.amber},
  {label: 'Evacuate', icon: 'route', tone: C.red},
  {label: 'Account for everyone', icon: 'userCheck', tone: C.safe},
];

export const S03Brand: React.FC = () => {
  const f = useCurrentFrame();
  const tMeet = sceneFrame('brand', vo('c3', 9.3));
  const tLike = sceneFrame('brand', vo('c4', 10.66));
  const tWarns = wordAt('brand', 'c4', W_.c4_warns);
  const tThen = wordAt('brand', 'c4', W_.c4_then);
  const stepAt = [tWarns - 2, tWarns + 12, tThen - 2, tThen + 14];

  // on "Like the canary…" the lock-up rises and shrinks (ease-in-out)
  const lift = ramp(f, tLike, tLike + 18, 0, 1, EASE_IO);

  return (
    <SceneShell inFrames={4}>
      <AbsoluteFill style={{alignItems: 'center'}}>
        <div
          style={{
            position: 'absolute',
            top: 354,
            left: 0,
            right: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            translate: `0px ${-lift * 250}px`,
            scale: String(1 - lift * 0.34),
          }}
        >
          {/* the bird lands on "Meet Canary"; "it warns early": shield-shaped pulses */}
          <LockupReveal height={300} at={tMeet} pulses={{from: tLike + 10, count: 3, every: 18, grow: 2.4}} />
          <div
            style={{
              marginTop: 34,
              fontFamily: INTER,
              fontWeight: 500,
              fontSize: 46,
              letterSpacing: '-0.02em',
              color: C.text2,
              ...enter(f, tMeet + 16, 12, 16),
            }}
          >
            Building safety, in one coordinated system.
          </div>
        </div>
        {/* the product's spine: detect → alert → evacuate → account */}
        <div style={{position: 'absolute', top: 560, left: 160, right: 160, display: 'flex', alignItems: 'flex-start', justifyContent: 'center'}}>
          {STEPS.map((s, i) => {
            const st = stepAt[i];
            const p = ramp(f, st, st + 10);
            const line = ramp(f, st + 4, st + 16);
            return (
              <React.Fragment key={s.label}>
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 18,
                    width: 300,
                    ...enter(f, st, 11, 30),
                  }}
                >
                  <div
                    style={{
                      width: 116,
                      height: 116,
                      borderRadius: 34,
                      display: 'grid',
                      placeItems: 'center',
                      color: s.tone,
                      background: `color-mix(in oklch, ${s.tone} 16%, transparent)`,
                      border: `2px solid color-mix(in oklch, ${s.tone} 55%, transparent)`,
                      boxShadow: `0 0 ${50 * p}px color-mix(in oklch, ${s.tone} 30%, transparent)`,
                    }}
                  >
                    <Icon name={s.icon} size={56} stroke={2.5} />
                  </div>
                  <div style={{fontFamily: INTER, fontWeight: 700, fontSize: 36, letterSpacing: '-0.02em', color: C.text, textAlign: 'center'}}>
                    {s.label}
                  </div>
                  <div style={{fontFamily: MONO, fontWeight: 700, fontSize: 18, letterSpacing: '0.16em', color: C.muted}}>0{i + 1}</div>
                </div>
                {i < STEPS.length - 1 ? (
                  <div style={{width: 70, height: 3, marginTop: 57, background: 'rgb(255 255 255 / 0.12)', borderRadius: 2, overflow: 'hidden'}}>
                    <div style={{width: '100%', height: '100%', background: s.tone, transformOrigin: 'left', scale: `${ramp(f, stepAt[i + 1] - 8, stepAt[i + 1]) * line} 1`}} />
                  </div>
                ) : null}
              </React.Fragment>
            );
          })}
        </div>
      </AbsoluteFill>
    </SceneShell>
  );
};
