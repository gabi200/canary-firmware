import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {enter, ramp} from '../anim';
import {LockupReveal} from '../components/Logo';
import {SceneShell} from '../components/ui';
import {C, INTER} from '../theme';
import {sceneFrame, vo, wordAt, W_} from '../timing';

export const S13End: React.FC = () => {
  const f = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const tCanary = sceneFrame('end', vo('c17', 62.59));
  const tFrom = sceneFrame('end', vo('c18', 63.55));
  const tAcc = wordAt('end', 'c18', W_.c18_accounted);
  const acc = ramp(f, tAcc - 2, tAcc + 10);

  return (
    <SceneShell inFrames={10} outFrames={1}>
      <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center'}}>
        <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', translate: `0px ${-40 - ramp(f, tFrom - 6, tFrom + 12) * 40}px`}}>
          <LockupReveal height={250} at={tCanary - 2} pulses={{from: tCanary + 4, count: 2, every: 14, grow: 1.9}} />
          <div
            style={{
              marginTop: 54,
              fontFamily: INTER,
              fontWeight: 600,
              fontSize: 58,
              letterSpacing: '-0.03em',
              lineHeight: 1.15,
              textAlign: 'center',
              color: C.text,
              ...enter(f, tFrom - 2, 14, 24),
            }}
          >
            From the first reading
            <br />
            to the last resident,{' '}
            <span style={{color: acc > 0.5 ? C.safeText : C.text, display: 'inline-block', scale: String(1 + 0.04 * Math.sin(acc * Math.PI))}}>accounted for.</span>
          </div>
        </div>
        <div
          style={{
            position: 'absolute',
            bottom: 150,
            left: 0,
            right: 0,
            textAlign: 'center',
            fontFamily: INTER,
            fontSize: 22,
            color: C.muted,
            ...enter(f, tAcc + 12, 14, 10),
            opacity: Math.min(ramp(f, tAcc + 12, tAcc + 26), 1 - ramp(f, durationInFrames - 2, durationInFrames)),
          }}
        >
          Advisory monitoring &amp; warning prototype. Does not replace certified life-safety alarms or emergency services.
        </div>
      </AbsoluteFill>
    </SceneShell>
  );
};
