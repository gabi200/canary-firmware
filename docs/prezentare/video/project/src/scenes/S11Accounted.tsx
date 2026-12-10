import {Video} from '@remotion/media';
import React from 'react';
import {AbsoluteFill, Img, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {enter, pop, ramp} from '../anim';
import {BrowserFrame, Crop, Region} from '../components/Frames';
import {Lift, Ring} from '../components/Lift';
import {onScreen, Phone, PS} from '../components/Phone';
import {Chip, SceneHeader, SceneShell} from '../components/ui';
import {C, EASE_IN, EASE_OUT} from '../theme';
import {OVERLAP, sceneFrame, vo, W_} from '../timing';

const M = 'captures/mobile/';
const W = 'captures/web/';
const BEFORE = staticFile(`${W}web_hero_before_top.png`);
const AFTER = staticFile(`${W}web_hero_after_top.png`);
const ROSTER_AFTER = staticFile(`${W}web_hero_after_roster.png`);
const ROSTER: Region = {x: 1202, y: 119.5, w: 590, h: 378}; // manifest: accountability
const ACC: Region = {x: 842.7, y: 301.9, w: 466.7, h: 94}; // manifest: accounted_tile
const UNACC: Region = {x: 1325.3, y: 301.9, w: 466.7, h: 94}; // manifest: unaccounted_tile
const SAFE_BTN = {x: 196.5, y: 726}; // manifest: safe_button centre (phone css px)

const FW = 1100;
const FX = 690;
const FY = 170;
const BAR = Math.round(FW * 0.026);
const K = FW / 1920;
const at = (r: Region) => ({x: FX + r.x * K, y: FY + BAR + r.y * K, s: K});
const TO_ACC = {x: 716, y: 232, s: 1.06};
const TO_UNACC = {x: 1262, y: 232, s: 1.06};
const CHIP_Y = TO_ACC.y + ACC.h * TO_ACC.s + 14;
// roster card centred under the tile row; Ana's row after the re-sort is the last one (css y 421-481, measured)
const RS = 1.22;
const TO_ROSTER = {x: Math.round((TO_ACC.x + TO_UNACC.x + UNACC.w * TO_UNACC.s) / 2 - (ROSTER.w * RS) / 2), y: 400, s: RS};
const ANA = {x: TO_ROSTER.x + (1219 - ROSTER.x) * TO_ROSTER.s, y: TO_ROSTER.y + (421 - ROSTER.y) * TO_ROSTER.s, w: 556 * TO_ROSTER.s, h: 60 * TO_ROSTER.s};

// Real clip: phone tap at 1.62 s, console tiles update at 1.93 s (WebSocket), manifest tap_s / tiles_change_s.
const CLIP_TAP = 1.62;
const CLIP_CHANGE = 1.93;

/** A lifted console tile that swaps from the before still to the after still with a pop. */
const Swap: React.FC<{readonly region: Region; readonly to: {x: number; y: number; s: number}; readonly t: number; readonly color: string}> = ({region, to, t, color}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (f < t) return null;
  const p = ramp(f, t, t + 5);
  const bump = 1 + 0.06 * Math.sin(Math.min(1, (f - t) / 10) * Math.PI);
  return (
    <div style={{position: 'absolute', left: to.x, top: to.y, opacity: p, scale: String(bump), transformOrigin: '50% 50%'}}>
      <Crop
        src={AFTER}
        region={region}
        scale={to.s}
        radius={16}
        style={{border: `2px solid ${color}`, boxShadow: `0 30px 90px rgb(0 0 0 / 0.6), 0 0 ${60 * (1 - ramp(f, t + 6, t + 30))}px ${color}`}}
      />
      <div style={{position: 'absolute', right: -14, top: -14, opacity: p, scale: String(0.5 + 0.5 * pop(f, t, fps, 10))}}>
        <Chip tone={color === C.safe ? 'safe' : 'red'} solid size={18}>
          {color === C.safe ? '+1' : '−1'}
        </Chip>
      </div>
    </div>
  );
};

export const S11Accounted: React.FC = () => {
  const f = useCurrentFrame();
  const tSafe = sceneFrame('accounted', vo('c15', W_.c15_safe)) - 3;
  const tTap = tSafe; // the finger lands as the voice says "I'm safe"
  const tChange = tTap + Math.round((CLIP_CHANGE - CLIP_TAP) * 30); // real hub latency from the clip
  const tLift = sceneFrame('accounted', vo('c15', 52.33)) + 4;
  const trim = Math.round(CLIP_TAP * 30) - tTap;
  const tap = ramp(f, tTap, tTap + 14, 0, 1, EASE_OUT);
  const phoneAfter = ramp(f, tTap + 4, tTap + 10);
  const btn = onScreen(SAFE_BTN.x, SAFE_BTN.y);
  // check-in packet: phone button -> accounted tile, on an arc (ease-in x, ease-out y)
  const pk = ramp(f, tTap + 2, tChange, 0, 1, (v) => v);
  const pkx = btn.x + (TO_ACC.x + 60 - btn.x) * EASE_IN(pk);
  const pky = btn.y + (TO_ACC.y + 50 - btn.y) * EASE_OUT(pk) - Math.sin(pk * Math.PI) * 120;
  const tRoster = tChange + 36; // who checked in, by name
  const dim = ramp(f, tLift, tLift + 10) * 0.55 + ramp(f, tRoster, tRoster + 10) * 0.15;

  return (
    // inFrames 0: the phone and header continue S10's exactly, so only the console fades in
    <SceneShell inFrames={0}>
      <AbsoluteFill>
        <SceneHeader index="08" label="Resident app" start={-30} />
        <Phone
          layers={[
            {src: `${M}mobile_alarm_en_steps.png`, opacity: 1 - phoneAfter},
            {src: `${M}mobile_after_safe_en.png`, opacity: phoneAfter},
          ]}
        >
          {/* the safe button's press state, then the touch ripple */}
          <div
            style={{
              position: 'absolute',
              left: 16 * PS,
              top: 702 * PS,
              width: 361 * PS,
              height: 48 * PS,
              borderRadius: 10 * PS,
              background: 'rgb(255 255 255 / 0.25)',
              opacity: f >= tTap - 2 && f < tTap + 6 ? 1 : 0,
            }}
          />
        </Phone>
        {f >= tTap - 6 && f < tTap + 18 ? (
          <div
            style={{
              position: 'absolute',
              left: btn.x - 40,
              top: btn.y - 40,
              width: 80,
              height: 80,
              borderRadius: '50%',
              border: '3px solid rgb(255 255 255 / 0.9)',
              background: 'rgb(255 255 255 / 0.18)',
              opacity: f < tTap ? ramp(f, tTap - 6, tTap) : 1 - tap,
              scale: String(f < tTap ? 1.2 - 0.3 * ramp(f, tTap - 6, tTap) : 0.9 + tap * 1.4),
            }}
          />
        ) : null}
        <div style={{position: 'absolute', left: FX, top: FY, ...enter(f, OVERLAP, 12, 24)}}>
          <BrowserFrame width={FW} url="canary-hub.local/dispatch">
            <Img src={AFTER} style={{position: 'absolute', inset: 0, width: '100%', height: '100%'}} />
            {/* the clip covers the still until it runs out; the still is the same after-state */}
            <Sequence from={Math.max(0, -trim)} durationInFrames={140 - Math.max(0, trim)} layout="none">
              <Video src={staticFile(`${W}web_clip_hero_checkin_dark.mp4`)} trimBefore={Math.max(0, trim)} muted objectFit="fill" style={{position: 'absolute', inset: 0, width: '100%', height: '100%'}} />
            </Sequence>
            <div style={{position: 'absolute', inset: 0, background: 'rgb(4 8 12)', opacity: dim}} />
          </BrowserFrame>
        </div>
        {/* before tiles lift out of the console, then the real after-state replaces them */}
        <Lift src={BEFORE} region={ACC} from={at(ACC)} to={TO_ACC} tIn={tLift} tOut={tChange} dur={16} color={C.safeText} />
        <Lift src={BEFORE} region={UNACC} from={at(UNACC)} to={TO_UNACC} tIn={tLift + 4} tOut={tChange} dur={16} color={C.redText} />
        <div style={{position: 'absolute', left: TO_ACC.x, top: CHIP_Y, ...enter(f, tChange + 4, 10, -10)}}>
          <Chip tone="safe" icon="userCheck" size={20}>
            Checked in from the phone
          </Chip>
        </div>
        <div style={{position: 'absolute', left: TO_UNACC.x, top: CHIP_Y, ...enter(f, tChange + 10, 10, -10)}}>
          <Chip tone="cyan" icon="radio" size={20}>
            Live over WebSocket
          </Chip>
        </div>
        <Swap region={ACC} to={TO_ACC} t={tChange} color={C.safe} />
        <Swap region={UNACC} to={TO_UNACC} t={tChange} color={C.red} />
        <Lift src={ROSTER_AFTER} region={ROSTER} to={TO_ROSTER} tIn={tRoster} dur={16} color={C.safeText} />
        <Ring r={ANA} t={tRoster + 18} color={C.safeText} />
        {pk > 0 && pk < 1 ? (
          <div
            style={{
              position: 'absolute',
              left: pkx - 11,
              top: pky - 11,
              width: 22,
              height: 22,
              borderRadius: '50%',
              background: C.safeText,
              boxShadow: `0 0 24px ${C.safeText}`,
            }}
          />
        ) : null}
      </AbsoluteFill>
    </SceneShell>
  );
};
