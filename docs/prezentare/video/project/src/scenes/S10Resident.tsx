import React from 'react';
import {AbsoluteFill, staticFile, useCurrentFrame} from 'remotion';
import {enter, ramp} from '../anim';
import {Lift, Ring} from '../components/Lift';
import {onScreen, Phone, PS, SCREEN_H} from '../components/Phone';
import {Icon} from '../components/Icon';
import {SceneHeader, SceneShell} from '../components/ui';
import {C, EASE_IO, INTER} from '../theme';
import {sceneFrame, vo} from '../timing';

const M = 'captures/mobile/';
const TOP = `${M}mobile_alarm_en_top.png`;
const STEPS = `${M}mobile_alarm_en_steps.png`;
const HEADER = {x: 0, y: 0, w: 393, h: 312} as const; // the red alarm header
const ROUTE = {x: 4, y: 208, w: 385, h: 461} as const; // manifest route {16,220,361,437}, padded 12
const CARD = {x: 700, y: 196, s: 1.4} as const;
const row = (y: number, h: number) => ({x: CARD.x, y: CARD.y + (y - ROUTE.y) * CARD.s, w: ROUTE.w * CARD.s, h: h * CARD.s});
const AVOID = row(332, 72); // manifest: avoid_hazard_step
const ASSEMBLY = row(598, 46); // "Assembly point - front car park"

const Note: React.FC<{readonly y: number; readonly t: number; readonly color: string; readonly title: string; readonly sub: string; readonly icon: 'route' | 'mapPin'}> = ({
  y,
  t,
  color,
  title,
  sub,
  icon,
}) => {
  const f = useCurrentFrame();
  return (
    <div style={{position: 'absolute', left: 1300, top: y, width: 500, display: 'flex', gap: 18, ...enter(f, t + 4, 12, 18)}}>
      <div style={{color, marginTop: 4}}>
        <Icon name={icon} size={34} stroke={2.5} />
      </div>
      <div>
        <div style={{fontFamily: INTER, fontWeight: 700, fontSize: 34, letterSpacing: '-0.02em', color: C.text}}>{title}</div>
        <div style={{fontFamily: INTER, fontSize: 23, color: C.text2, marginTop: 6, lineHeight: 1.35}}>{sub}</div>
      </div>
    </div>
  );
};

export const S10Resident: React.FC = () => {
  const f = useCurrentFrame();
  const tSteps = sceneFrame('resident', vo('c14', 48.55)) - 2; // "evacuation steps"
  const tAvoid = sceneFrame('resident', vo('c14', 49.63)) - 2; // "avoid" (silencedetect gap 49.59-49.63)
  const tExit = tAvoid + 30;
  // scroll-like move from the alarm header to the route; the route card lifts once it settles
  const sc = ramp(f, tSteps, tSteps + 10, 0, 1, EASE_IO);
  const rise = ramp(f, 0, 16);
  const from = onScreen(ROUTE.x, ROUTE.y);
  const top = onScreen(0, 0);

  return (
    <SceneShell>
      <AbsoluteFill>
        <SceneHeader index="08" label="Resident app" />
        <Phone
          style={{translate: `0px ${(1 - rise) * 60}px`, opacity: rise}}
          layers={[
            {src: TOP, y: -sc * SCREEN_H * 0.35, opacity: 1 - sc},
            {src: STEPS, y: (1 - sc) * SCREEN_H * 0.35, opacity: sc},
          ]}
        />
        {/* the silent beat before the VO: the alarm itself, magnified */}
        <Lift
          src={staticFile(TOP)}
          natural={[393, 852]}
          region={HEADER}
          from={{x: top.x, y: top.y, s: PS}}
          to={{x: 700, y: 236, s: 1.4}}
          tIn={16}
          tOut={tSteps}
          dur={16}
          label="On residents' phones"
        />
        <Lift
          src={staticFile(STEPS)}
          natural={[393, 852]}
          region={ROUTE}
          from={{x: from.x, y: from.y, s: PS}}
          to={CARD}
          tIn={tSteps + 10}
          dur={16}
          color={C.safeText}
        />
        <Ring r={AVOID} t={tAvoid} color={C.redText} />
        <Ring r={ASSEMBLY} t={tExit} color={C.safeText} />
        <Note y={AVOID.y - 8} t={tAvoid} color={C.redText} icon="route" title="Flags the hazard zone" sub="Shows residents which room to avoid." />
        <Note y={ASSEMBLY.y - 60} t={tExit} color={C.safeText} icon="mapPin" title="Ends at the assembly point" sub="Step text comes from the building's own plan, here in Romanian." />
      </AbsoluteFill>
    </SceneShell>
  );
};
