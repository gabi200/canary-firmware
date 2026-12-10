import React from 'react';
import {Img, useCurrentFrame} from 'remotion';
import {enter, ramp} from '../anim';
import {C} from '../theme';
import {Chip} from './ui';

export type Inside = {readonly src: string; readonly at: number; readonly label: string; readonly pos?: string; readonly zoom?: number; readonly origin?: string};

/** CAD line-art draws in, then the real prototype photo resolves over it, then (optionally) the build behind it. */
export const ProductReveal: React.FC<{
  readonly cad: string; // white line art on transparent
  readonly photo: string;
  readonly width: number;
  readonly height: number;
  readonly cadIn?: number;
  readonly photoIn: number;
  readonly photoFit?: React.CSSProperties['objectFit'];
  readonly photoPos?: string;
  readonly inside?: Inside;
}> = ({cad, photo, width, height, cadIn = 0, photoIn, photoFit = 'cover', photoPos = '50% 50%', inside}) => {
  const f = useCurrentFrame();
  const p = ramp(f, photoIn, photoIn + 16);
  const drift = ramp(f, photoIn, photoIn + 240, 0, 1);
  const q = inside ? ramp(f, inside.at, inside.at + 12) : 0;
  return (
    <div style={{width, height, position: 'relative'}}>
      <div style={{position: 'absolute', inset: 0, ...enter(f, cadIn, 16, 30)}}>
        <Img
          src={cad}
          style={{
            position: 'absolute',
            inset: 0,
            width,
            height,
            objectFit: 'contain',
            opacity: 1 - p,
            filter: p > 0 ? `blur(${p * 6}px)` : undefined,
            scale: String(1 + p * 0.04),
          }}
        />
      </div>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          borderRadius: 28,
          overflow: 'hidden',
          border: `1.5px solid ${C.lineStrong}`,
          boxShadow: '0 40px 100px rgb(0 0 0 / 0.5)',
          opacity: p,
          scale: String(0.96 + 0.04 * p),
        }}
      >
        <Img
          src={photo}
          style={{width, height, objectFit: photoFit, objectPosition: photoPos, scale: String(1.04 + drift * 0.04), filter: q > 0 ? `blur(${q * 6}px)` : undefined}}
        />
        {inside ? (
          <Img
            src={inside.src}
            style={{
              position: 'absolute',
              inset: 0,
              width,
              height,
              objectFit: 'cover',
              objectPosition: inside.pos ?? '50% 50%',
              opacity: q,
              scale: String((inside.zoom ?? 1) * (1 + ramp(f, inside.at, inside.at + 200) * 0.04)),
              transformOrigin: inside.origin ?? '50% 50%',
            }}
          />
        ) : null}
      </div>
      <div style={{position: 'absolute', left: 22, top: 20, display: 'flex'}}>
        <div style={{position: 'absolute', ...enter(f, cadIn + 8, 10, 10), opacity: ramp(f, cadIn + 8, cadIn + 18) * (1 - p)}}>
          <Chip tone="cyan" size={16} style={{background: 'oklch(0.2 0.03 220 / 0.9)'}}>
            CAD · SolidWorks
          </Chip>
        </div>
        <div style={{position: 'absolute', opacity: p * (1 - q)}}>
          <Chip tone="neutral" size={16} style={{background: 'rgb(10 16 22 / 0.78)', color: '#fff'}}>
            Prototype
          </Chip>
        </div>
      </div>
      {/* bottom-left, so the label never covers the board's top-left (the ESP32-S3) */}
      {inside ? (
        <div style={{position: 'absolute', left: 22, bottom: 20, opacity: q}}>
          <Chip tone="neutral" size={16} style={{background: 'rgb(10 16 22 / 0.78)', color: '#fff'}}>
            {inside.label}
          </Chip>
        </div>
      ) : null}
    </div>
  );
};
