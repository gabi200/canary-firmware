import React from 'react';
import {AbsoluteFill, staticFile, useCurrentFrame} from 'remotion';
import {enter, ramp} from '../anim';
import {Crop, Region} from '../components/Frames';
import {SceneHeader, SceneShell} from '../components/ui';
import {C, INTER} from '../theme';
import {wordAt, W_} from '../timing';

export type MoreTile = {
  readonly src: string; // path under public/
  readonly region: Region;
  readonly natural?: readonly [number, number];
  readonly title: string;
  readonly sub: string;
};

const TW = 405;
const TH = 300;
const XS = [114, 543, 972, 1401];
const YS = [176, 500];

export const S12More: React.FC<{readonly tiles: readonly MoreTile[]}> = ({tiles}) => {
  const f = useCurrentFrame();
  const tEn = wordAt('more', 'c16', W_.c16_english) - 4;
  const starts = [
    wordAt('more', 'c16', 57.4) - 4, // "replays"
    wordAt('more', 'c16', W_.c16_reports) - 4,
    wordAt('more', 'c16', W_.c16_digests) - 4,
    tEn,
    tEn + 9,
    tEn + 18,
    tEn + 27,
    tEn + 36,
  ];
  return (
    <SceneShell>
      <AbsoluteFill>
        <SceneHeader index="09" label="Beyond the alarm" />
        <AbsoluteFill style={{scale: String(1 + ramp(f, 0, 216, 0, 0.02, (t) => t))}}>
          {tiles.slice(0, 8).map((t, i) => {
            const st = starts[i];
            return (
              <div key={t.title} style={{position: 'absolute', left: XS[i % 4], top: YS[Math.floor(i / 4)], ...enter(f, st, 12, 34)}}>
                <div
                  style={{
                    width: TW,
                    height: TH,
                    borderRadius: 20,
                    overflow: 'hidden',
                    position: 'relative',
                    border: `1.5px solid ${C.lineStrong}`,
                    boxShadow: '0 30px 80px rgb(0 0 0 / 0.45)',
                  }}
                >
                  <Crop src={staticFile(t.src)} region={t.region} natural={t.natural} box={[TW, TH]} />
                  <div
                    style={{
                      position: 'absolute',
                      left: 0,
                      right: 0,
                      bottom: 0,
                      padding: '56px 18px 14px',
                      background: 'linear-gradient(180deg in oklab, transparent, rgb(6 9 13 / 0.9) 45%, rgb(6 9 13 / 0.97))',
                    }}
                  >
                    <div style={{fontFamily: INTER, fontWeight: 700, fontSize: 27, letterSpacing: '-0.02em', color: '#fff'}}>{t.title}</div>
                    <div style={{fontFamily: INTER, fontSize: 18, color: 'rgb(255 255 255 / 0.74)', marginTop: 4}}>{t.sub}</div>
                  </div>
                </div>
              </div>
            );
          })}
        </AbsoluteFill>
      </AbsoluteFill>
    </SceneShell>
  );
};
