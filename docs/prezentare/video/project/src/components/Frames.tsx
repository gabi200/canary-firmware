import React from 'react';
import {Img} from 'remotion';
import {C, INTER, MONO} from '../theme';

/** Desktop window chrome around a 16:9 console capture. */
export const BrowserFrame: React.FC<{
  readonly width: number;
  readonly url?: string;
  readonly children: React.ReactNode;
  readonly style?: React.CSSProperties;
}> = ({width, url = 'canary-hub.local', children, style}) => {
  const bar = Math.round(width * 0.026);
  const radius = 18;
  return (
    <div
      style={{
        width,
        borderRadius: radius,
        background: 'oklch(0.2 0.015 240)',
        border: `1.5px solid ${C.lineStrong}`,
        boxShadow: '0 40px 120px rgb(0 0 0 / 0.55), 0 1px 0 rgb(255 255 255 / 0.06) inset',
        overflow: 'hidden',
        ...style,
      }}
    >
      <div style={{height: bar, display: 'flex', alignItems: 'center', gap: bar * 0.3, padding: `0 ${bar * 0.5}px`}}>
        {[0, 1, 2].map((k) => (
          <div key={k} style={{width: bar * 0.3, height: bar * 0.3, borderRadius: '50%', background: 'rgb(255 255 255 / 0.18)'}} />
        ))}
        <div
          style={{
            marginLeft: bar * 0.5,
            height: bar * 0.6,
            flex: 1,
            maxWidth: width * 0.4,
            borderRadius: 999,
            background: 'rgb(255 255 255 / 0.06)',
            display: 'flex',
            alignItems: 'center',
            padding: `0 ${bar * 0.4}px`,
            fontFamily: MONO,
            fontSize: bar * 0.34,
            color: 'rgb(255 255 255 / 0.55)',
            letterSpacing: '0.02em',
          }}
        >
          {url}
        </div>
      </div>
      <div style={{width, height: (width * 9) / 16, position: 'relative', overflow: 'hidden', background: '#0c0e11'}}>{children}</div>
    </div>
  );
};

/** Phone hardware frame. Nested radii: inner = outer − bezel (ui-design-rules 1). */
export const PhoneFrame: React.FC<{
  readonly height: number;
  readonly children: React.ReactNode;
  readonly style?: React.CSSProperties;
  readonly island?: boolean; // off for web-rendered app captures (no status bar under it)
}> = ({height, children, style, island = true}) => {
  const ratio = 393 / 852;
  const bezel = Math.round(height * 0.014);
  const outerR = Math.round(height * 0.068);
  const screenH = height - bezel * 2;
  const screenW = Math.round(screenH * ratio);
  return (
    <div
      style={{
        width: screenW + bezel * 2,
        height,
        borderRadius: outerR,
        padding: bezel,
        background: 'linear-gradient(160deg in oklab, #3a4048, #15181c 40%, #2a2f36)',
        boxShadow: '0 50px 120px rgb(0 0 0 / 0.6), 0 0 0 1.5px rgb(255 255 255 / 0.14) inset',
        position: 'relative',
        ...style,
      }}
    >
      <div
        style={{
          width: screenW,
          height: screenH,
          borderRadius: Math.max(0, outerR - bezel),
          overflow: 'hidden',
          position: 'relative',
          background: '#000',
        }}
      >
        {children}
        {island ? <div
          style={{
            position: 'absolute',
            top: screenH * 0.013,
            left: '50%',
            translate: '-50% 0px',
            width: screenW * 0.31,
            height: screenH * 0.04,
            borderRadius: 999,
            background: '#000',
          }}
        /> : null}
      </div>
    </div>
  );
};

/** A capture image that fills its frame, with an optional camera move (zoom on a region). */
export const Shot: React.FC<{
  readonly src: string;
  readonly natural: readonly [number, number]; // css px of the capture (e.g. 1920x1080)
  readonly box: readonly [number, number]; // displayed size
  readonly focus?: readonly [number, number, number]; // cx, cy (css px), zoom
  readonly style?: React.CSSProperties;
}> = ({src, natural, box, focus, style}) => {
  const base = box[0] / natural[0];
  const [cx, cy, z] = focus ?? [natural[0] / 2, natural[1] / 2, 1];
  const scale = base * z;
  // keep the focus point at the centre of the box, clamped so no empty edge shows
  const tx = Math.min(0, Math.max(box[0] - natural[0] * scale, box[0] / 2 - cx * scale));
  const ty = Math.min(0, Math.max(box[1] - natural[1] * scale, box[1] / 2 - cy * scale));
  return (
    <div style={{width: box[0], height: box[1], overflow: 'hidden', position: 'relative', ...style}}>
      <Img
        src={src}
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: natural[0],
          height: natural[1],
          transformOrigin: '0 0',
          translate: `${tx}px ${ty}px`,
          scale: String(scale),
        }}
      />
    </div>
  );
};

/** Highlight ring + label drawn over a capture region. */
export const Callout: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  readonly p: number;
  readonly label?: string;
  readonly color?: string;
  readonly labelSide?: 'top' | 'bottom';
}> = ({x, y, w, h, p, label, color = C.yellow, labelSide = 'top'}) => (
  <div style={{position: 'absolute', left: x, top: y, width: w, height: h, opacity: p, pointerEvents: 'none'}}>
    <div
      style={{
        position: 'absolute',
        inset: 0,
        borderRadius: 14,
        border: `3px solid ${color}`,
        boxShadow: `0 0 0 6px color-mix(in oklch, ${color} 22%, transparent), 0 0 40px color-mix(in oklch, ${color} 35%, transparent)`,
        scale: String(1.04 - 0.04 * p),
      }}
    />
    {label ? (
      <div
        style={{
          position: 'absolute',
          left: 0,
          ...(labelSide === 'top' ? {bottom: h + 12} : {top: h + 12}),
          padding: '8px 16px',
          borderRadius: 10,
          background: color,
          color: '#0b0f14',
          fontFamily: INTER,
          fontWeight: 700,
          fontSize: 26,
          letterSpacing: '-0.01em',
          whiteSpace: 'nowrap',
          translate: `0px ${(1 - p) * 8}px`,
        }}
      >
        {label}
      </div>
    ) : null}
  </div>
);

export type Region = {readonly x: number; readonly y: number; readonly w: number; readonly h: number};

/**
 * A region of a capture (css px of a 1920x1080 @2x still), drawn at `scale` (sizes computed, so it stays crisp).
 * With `box`, the region cover-fits the box instead.
 */
export const Crop: React.FC<{
  readonly src: string;
  readonly region: Region;
  readonly scale?: number;
  readonly box?: readonly [number, number];
  readonly natural?: readonly [number, number];
  readonly radius?: number;
  readonly style?: React.CSSProperties;
}> = ({src, region, scale = 1, box, natural = [1920, 1080], radius = 0, style}) => {
  const s = box ? Math.max(box[0] / region.w, box[1] / region.h) : scale;
  const w = box ? box[0] : region.w * s;
  const h = box ? box[1] : region.h * s;
  const ox = -region.x * s + (w - region.w * s) / 2;
  const oy = -region.y * s + (h - region.h * s) / 2;
  return (
    <div style={{width: w, height: h, overflow: 'hidden', position: 'relative', borderRadius: radius, ...style}}>
      <Img src={src} style={{position: 'absolute', left: ox, top: oy, width: natural[0] * s, height: natural[1] * s, maxWidth: 'none'}} />
    </div>
  );
};
