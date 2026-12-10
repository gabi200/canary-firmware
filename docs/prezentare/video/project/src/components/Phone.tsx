import React from 'react';
import {Img, staticFile} from 'remotion';
import {PhoneFrame} from './Frames';

// Shared phone placement for the resident scenes (S10 -> S11 keep it still, so the cut is seamless).
export const PHONE = {x: 170, y: 130, h: 800} as const;
const BEZEL = Math.round(PHONE.h * 0.014);
export const SCREEN_H = PHONE.h - BEZEL * 2;
export const SCREEN_W = Math.round((SCREEN_H * 393) / 852);
export const PS = SCREEN_W / 393; // capture css px -> screen px

/** Screen-space point for a capture-space (393x852) point. */
export const onScreen = (x: number, y: number) => ({x: PHONE.x + BEZEL + x * PS, y: PHONE.y + BEZEL + y * PS});

export type Layer = {readonly src: string; readonly opacity?: number; readonly y?: number};

/** The phone with stacked screen layers (crossfades and scroll-like slides). */
export const Phone: React.FC<{readonly layers: readonly Layer[]; readonly style?: React.CSSProperties; readonly children?: React.ReactNode}> = ({
  layers,
  style,
  children,
}) => (
  <div style={{position: 'absolute', left: PHONE.x, top: PHONE.y, ...style}}>
    <PhoneFrame height={PHONE.h} island={false}>
      {layers.map((l) => (
        <Img
          key={l.src}
          src={staticFile(l.src)}
          style={{position: 'absolute', left: 0, top: l.y ?? 0, width: SCREEN_W, height: SCREEN_H, opacity: l.opacity ?? 1}}
        />
      ))}
      {children}
    </PhoneFrame>
  </div>
);
