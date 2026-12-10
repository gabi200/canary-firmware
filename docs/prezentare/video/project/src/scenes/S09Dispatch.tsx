import {Video} from '@remotion/media';
import React from 'react';
import {AbsoluteFill, Img, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {ramp} from '../anim';
import {BrowserFrame} from '../components/Frames';
import {Lift} from '../components/Lift';
import {Chip, SceneHeader, SceneShell} from '../components/ui';
import {OVERLAP, wordAt, W_} from '../timing';

const CAP = 'captures/web/';
const TOP = staticFile(`${CAP}web_dispatch_gas_top_dark.png`);
const ROSTER = staticFile(`${CAP}web_dispatch_gas_roster_source_dark.png`);

// Browser frame geometry (screen px) and the capture scale inside it.
const FW = 1400;
const FX = (1920 - FW) / 2;
const FY = 132;
const BAR = Math.round(FW * 0.026);
const K = FW / 1920;
const at = (x: number, y: number, s = K) => ({x: FX + x * K, y: FY + BAR + y * K, s});

// The clip goes calm -> EVACUATE NOW at its frame 54; land that a beat after the scene opens.
export const DISPATCH_BANNER_LOCAL = OVERLAP + 18;
const CLIP_TRIM = 54 - DISPATCH_BANNER_LOCAL;

export const S09Dispatch: React.FC = () => {
  const f = useCurrentFrame();
  const tSource = wordAt('dispatch', 'c13', W_.c13_source) - 3;
  const tSpread = wordAt('dispatch', 'c13', W_.c13_spreading) - 3;
  const tWho = wordAt('dispatch', 'c13', W_.c13_who) - 3;
  const stillIn = ramp(f, 56, 64);
  const dim = ramp(f, tSource, tSource + 10) * 0.5;

  return (
    <SceneShell>
      <AbsoluteFill>
        <SceneHeader index="07" label="Operations console" />
        <div style={{position: 'absolute', left: FX, top: FY}}>
          <BrowserFrame width={FW} url="canary-hub.local/dispatch">
            <Sequence durationInFrames={70} layout="none">
              <Video src={staticFile(`${CAP}web_clip_dispatch_calm_to_alarm_dark.mp4`)} trimBefore={CLIP_TRIM} muted objectFit="fill" style={{position: 'absolute', inset: 0, width: '100%', height: '100%'}} />
            </Sequence>
            <Img src={TOP} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: stillIn}} />
            <div style={{position: 'absolute', inset: 0, background: 'rgb(4 8 12)', opacity: dim}} />
          </BrowserFrame>
        </div>
        <div style={{position: 'absolute', right: FX + 24, top: FY + BAR + 24, opacity: ramp(f, DISPATCH_BANNER_LOCAL, DISPATCH_BANNER_LOCAL + 8) * (1 - ramp(f, tSource, tSource + 8))}}>
          <Chip tone="neutral" size={16} style={{background: 'rgb(10 14 20 / 0.85)', color: '#fff'}}>
            Demo Director · simulated gas leak
          </Chip>
        </div>
        <Lift
          src={TOP}
          region={{x: 370, y: 492, w: 410, h: 352}}
          from={at(370, 492)}
          to={{x: 330, y: 330, s: 1.45}}
          tIn={tSource}
          tOut={tSpread}
          label="Estimated source, with confidence"
        />
        <Lift src={ROSTER} region={{x: 360, y: 188, w: 826, h: 427}} to={{x: 500, y: 330, s: 1.08}} tIn={tSpread} tOut={tWho} label="Spread forecast" />
        <Lift
          src={TOP}
          region={{x: 1202, y: 412, w: 590, h: 424}}
          from={at(1202, 412)}
          to={{x: 960, y: 300, s: 1.3}}
          tIn={tWho}
          label="Who to reach first: rescue priority 0–100"
        />
      </AbsoluteFill>
    </SceneShell>
  );
};
