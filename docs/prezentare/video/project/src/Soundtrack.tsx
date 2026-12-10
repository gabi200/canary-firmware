import {Audio} from '@remotion/media';
import React from 'react';
import {interpolate, Sequence, staticFile, useVideoConfig} from 'remotion';
import {CUES, DURATION_S, MUSIC_OFFSET_S} from './timing';

// Music bed level: ~15 dB under the voice while it speaks, lifted in the gaps.
const GAP = 0.42;
const UNDER = 0.15;
const RAMP_S = 0.22;

const duckAt = (t: number): number => {
  let level = GAP;
  for (const c of CUES) {
    const a = c.film;
    const b = c.film + (c.src[1] - c.src[0]);
    const inside = interpolate(t, [a - RAMP_S, a, b, b + RAMP_S * 2], [0, 1, 1, 0], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
    level = Math.min(level, GAP - (GAP - UNDER) * inside);
  }
  return level;
};

export type Sfx = {readonly at: number; readonly src: string; readonly volume?: number; readonly dur?: number};

export const Soundtrack: React.FC<{readonly sfx: readonly Sfx[]}> = ({sfx}) => {
  const {fps} = useVideoConfig();
  return (
    <>
      <Audio
        src={staticFile('audio/music.wav')}
        trimBefore={Math.round(MUSIC_OFFSET_S * fps)}
        volume={(f) => {
          const t = f / fps;
          const fade = Math.min(
            interpolate(t, [0, 0.8], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
            interpolate(t, [DURATION_S - 1.4, DURATION_S], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
          );
          // keep the opening quiet so the real alarm reads first
          const hook = interpolate(t, [0, 2.0, 3.0], [0.55, 0.55, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
          return fade * duckAt(t) * hook;
        }}
      />
      {CUES.map((c) => (
        <Sequence
          key={c.id}
          name={`VO ${c.id}`}
          from={Math.round(c.film * fps)}
          durationInFrames={Math.round((c.src[1] - c.src[0]) * fps) + 2}
          layout="none"
        >
          <Audio
            src={staticFile('audio/vo.wav')}
            trimBefore={Math.round(c.src[0] * fps)}
            // 2-frame fade after the cue's end, inside the Sequence's +2 frames: no word tail is touched, a cut cue (c14) still ends clean
            volume={(f) => interpolate(f, [Math.round((c.src[1] - c.src[0]) * fps), Math.round((c.src[1] - c.src[0]) * fps) + 2], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}
          />
        </Sequence>
      ))}
      {sfx.map((s, i) => (
        <Sequence
          key={`sfx${i}`}
          name={`SFX ${s.src}`}
          from={Math.round(s.at * fps)}
          durationInFrames={Math.round((s.dur ?? 2) * fps)}
          layout="none"
        >
          <Audio src={staticFile(s.src)} volume={s.volume ?? 0.3} />
        </Sequence>
      ))}
    </>
  );
};
