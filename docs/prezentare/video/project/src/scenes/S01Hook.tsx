import {Video} from '@remotion/media';
import React from 'react';
import {AbsoluteFill, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {enter, pop, ramp} from '../anim';
import {Icon} from '../components/Icon';
import {Chip, Eyebrow, SceneShell} from '../components/ui';
import {C, MARGIN} from '../theme';
import {FPS} from '../timing';

// Booth posters behind the test name the hub's boards. Feathered blur patches (source px, shot-local seconds)
// keep those lines out of focus; positions measured by OCR on the rendered frames.
type Patch = {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  readonly from?: number;
  readonly to?: number;
};

// Real booth test: smoke under the air node, the OLED flips WARNING -> DANGER, the buzzer sounds.
// The breadboard builds sit on the table below the node: `zoom` (anchored at `push`) crops them out of c06 and c04.
const SHOTS: readonly {
  readonly src: string;
  readonly from: number;
  readonly to: number;
  readonly trim: number;
  readonly push: readonly [number, number];
  readonly zoom?: number;
  readonly hide?: readonly Patch[];
}[] = [
  {
    src: 'media/footage/c06_tissue_burning_under_node_1080p.mp4',
    from: 0,
    to: 2.7,
    trim: 0.2,
    push: [0.82, 0], // shows source x 700-1767, y 0-600: node and flame, breadboard starts at y 620
    zoom: 1.8,
    hide: [
      {x: 157, y: 85, w: 520, h: 120}, // overview poster, hub line (whole shot)
      {x: 1240, y: 513, w: 640, h: 130, from: 1.3}, // hub poster headline, once the hand uncovers it
    ],
  },
  // shows source x 380-1751, y 0-771: the blurred boards start at y 780
  {src: 'media/footage/c04_oled_warning_to_danger_1080p.mp4', from: 2.7, to: 5.0, trim: 1.6, push: [0.693, 0], zoom: 1.4, hide: [{x: -60, y: 225, w: 260, h: 100, to: 0.7}]},
  {src: 'media/footage/c08_oled_danger_white_closeup_1080p.mp4', from: 5.0, to: 6.4, trim: 0.5, push: [0.42, 0.45]},
];
export const HOOK_DANGER_S = 4.3; // c04 flips to DANGER at clip +3.20 s (2.7 + 3.2 - 1.6)

const Shot: React.FC<{
  readonly src: string;
  readonly trim: number;
  readonly push: readonly [number, number];
  readonly zoom?: number;
  readonly len: number;
  readonly first: boolean;
  readonly hide?: readonly Patch[];
}> = ({src, trim, push, zoom = 1, len, first, hide}) => {
  const f = useCurrentFrame();
  const fade = first ? 1 : ramp(f, 0, 4);
  return (
    <AbsoluteFill style={{opacity: fade, overflow: 'hidden'}}>
      {/* the patches ride inside the zoom, so they stay on their poster lines */}
      <AbsoluteFill
        style={{
          transformOrigin: `${push[0] * 100}% ${push[1] * 100}%`,
          scale: String(zoom * (1 + ramp(f, 0, len, 0, 0.035, (t) => t))),
        }}
      >
        <Video src={staticFile(src)} trimBefore={Math.round(trim * FPS)} muted objectFit="cover" style={{width: '100%', height: '100%'}} />
        {hide?.map((p) => {
          const on = Math.min(ramp(f, (p.from ?? 0) * FPS - 4, (p.from ?? 0) * FPS), 1 - ramp(f, (p.to ?? 99) * FPS, (p.to ?? 99) * FPS + 4));
          return (
            <div
              key={`${p.x},${p.y}`}
              style={{
                position: 'absolute',
                left: p.x,
                top: p.y,
                width: p.w,
                height: p.h,
                backdropFilter: on > 0 ? `blur(${8 * on}px)` : undefined,
                maskImage: 'radial-gradient(closest-side, black 50%, transparent)',
              }}
            />
          );
        })}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const S01Hook: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const tDanger = Math.round(HOOK_DANGER_S * fps);
  const blink = f >= tDanger ? (Math.floor((f - tDanger) / 8) % 2 === 0 ? 1 : 0.55) : 1;
  return (
    <SceneShell inFrames={0} outFrames={6}>
      <AbsoluteFill style={{background: '#000'}}>
        {SHOTS.map((s, i) => (
          <Sequence key={s.src} from={Math.round(s.from * fps)} durationInFrames={Math.round((s.to - s.from) * fps) + (i < SHOTS.length - 1 ? 4 : 0)} layout="none">
            <Shot src={s.src} trim={s.trim} push={s.push} zoom={s.zoom} len={Math.round((s.to - s.from) * fps)} first={i === 0} hide={s.hide} />
          </Sequence>
        ))}
        {/* legibility for the labels; the footage stays the hero */}
        <AbsoluteFill
          style={{
            background: 'linear-gradient(180deg in oklab, rgb(0 0 0 / 0.55), transparent 28%, transparent 70%, rgb(0 0 0 / 0.45))',
          }}
        />
        <div
          style={{
            position: 'absolute',
            left: MARGIN,
            top: 64,
            display: 'flex',
            alignItems: 'center',
            gap: 14,
            ...enter(f, 6, 10, 12),
          }}
        >
          <div
            style={{
              width: 14,
              height: 14,
              borderRadius: '50%',
              background: C.red,
              opacity: 0.5 + 0.5 * Math.abs(Math.sin(f / 9)),
            }}
          />
          <Eyebrow color="#fff">Real test · prototype air node</Eyebrow>
        </div>
        <div
          style={{
            position: 'absolute',
            left: MARGIN,
            top: 118,
            display: 'flex',
            gap: 12,
            opacity: ramp(f, tDanger, tDanger + 3),
            scale: String(0.7 + 0.3 * pop(f, tDanger, fps, 10)),
            transformOrigin: 'left center',
          }}
        >
          <Chip tone="red" solid size={22} icon="alert" style={{opacity: blink}}>
            Danger
          </Chip>
          <Chip
            tone="neutral"
            size={22}
            style={{
              background: 'rgb(0 0 0 / 0.55)',
              color: '#fff',
              borderColor: 'rgb(255 255 255 / 0.25)',
            }}
          >
            <Icon name="speaker" size={24} stroke={2.5} />
            Alarm sounding
          </Chip>
        </div>
      </AbsoluteFill>
    </SceneShell>
  );
};
