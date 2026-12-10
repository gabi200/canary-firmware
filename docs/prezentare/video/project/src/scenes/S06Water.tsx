import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {enter, pop, ramp} from '../anim';
import {Icon, IconName} from '../components/Icon';
import {ProductReveal} from '../components/ProductReveal';
import {Card, Chip, Headline, SceneHeader, SceneShell} from '../components/ui';
import {C, EASE_IO, INTER, MONO} from '../theme';
import {sceneFrame, vo} from '../timing';

const CHAIN: readonly {readonly t: string; readonly s: string; readonly icon: IconName}[] = [
  {t: 'Resistive probe', s: 'water touches the floor', icon: 'droplet'},
  {t: 'ESP32-C3', s: 'confirms a stable wet state', icon: 'cpu'},
  {t: 'Relay', s: 'switches the valve circuit', icon: 'zap'},
  {t: 'Solenoid valve', s: 'cuts the main supply', icon: 'lock'},
];

export const S06Water: React.FC<{readonly cad: string; readonly photo: string}> = ({cad, photo}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const tWet = sceneFrame('water', vo('c8', 28.36));
  const tStays = sceneFrame('water', vo('c9', 31.17));
  const dropP = ramp(f, tWet + 4, tWet + 62, 0, 1, EASE_IO);
  const closed = ramp(f, tWet + 60, tWet + 70);
  const stepW = 232;
  const gap = 44;

  return (
    <SceneShell>
      <AbsoluteFill>
        <SceneHeader index="04" label="Water leak node" />
        {/* CAD line-art resolves into the real enclosure */}
        <div style={{position: 'absolute', left: 120, top: 230}}>
          <ProductReveal cad={cad} photo={photo} width={600} height={540} cadIn={0} photoIn={22} photoPos="50% 60%" />
        </div>
        <div style={{position: 'absolute', left: 800, top: 200, width: 1000}}>
          <Headline
            start={6}
            size={76}
            segs={[{t: 'Detects water.\n'}, {t: 'Shuts off the supply.', c: C.blueText}]}
          />
        </div>
        {/* probe → ESP32-C3 → relay → valve, with the droplet travelling the chain */}
        <div style={{position: 'absolute', left: 800, top: 420, width: 4 * stepW + 3 * gap, height: 220}}>
          {CHAIN.map((s, i) => {
            const x = i * (stepW + gap);
            const reached = ramp(f, tWet + 4 + i * 18, tWet + 12 + i * 18);
            const isValve = i === 3;
            const tone = isValve ? (closed > 0.5 ? C.red : C.blue) : C.blue;
            return (
              <div key={s.t} style={{position: 'absolute', left: x, top: 0, width: stepW, ...enter(f, 10 + i * 4, 12, 24)}}>
                <Card pad={20} radius={20} tone={reached > 0.5 ? tone : undefined} style={{height: 196, display: 'flex', flexDirection: 'column', gap: 12}}>
                  <div style={{fontFamily: MONO, fontWeight: 700, fontSize: 16, letterSpacing: '0.14em', color: C.muted}}>0{i + 1}</div>
                  <div style={{color: reached > 0.5 ? tone : C.text2}}>
                    <Icon name={s.icon} size={36} stroke={2} />
                  </div>
                  <div style={{fontFamily: INTER, fontWeight: 700, fontSize: 26, letterSpacing: '-0.02em', color: C.text}}>{s.t}</div>
                  <div style={{fontFamily: INTER, fontSize: 19, color: C.muted, lineHeight: 1.3}}>{s.s}</div>
                </Card>
                {isValve ? (
                  <div style={{position: 'absolute', right: 14, top: 14}}>
                    <div style={{opacity: closed, scale: String(0.6 + 0.4 * pop(f, tWet + 60, fps))}}>
                      <Chip tone="red" solid size={15}>
                        Closed
                      </Chip>
                    </div>
                  </div>
                ) : null}
              </div>
            );
          })}
          {/* droplet */}
          <div
            style={{
              position: 'absolute',
              left: dropP * (3 * (stepW + gap)) + stepW / 2 - 18,
              top: -40 - Math.sin(dropP * Math.PI * 3) * 10,
              color: C.blueText,
              opacity: ramp(f, tWet, tWet + 6) * (1 - ramp(f, tWet + 60, tWet + 66)),
            }}
          >
            <Icon name="droplet" size={36} stroke={2.5} />
          </div>
        </div>
        {/* latching fail-safe */}
        <div style={{position: 'absolute', left: 800, top: 662, width: 1000, ...enter(f, tStays - 4, 12, 26)}}>
          <Card tone={C.red} pad={26} style={{display: 'flex', gap: 24, alignItems: 'center'}}>
            <div
              style={{
                width: 76,
                height: 76,
                borderRadius: 22,
                display: 'grid',
                placeItems: 'center',
                background: 'color-mix(in oklch, #d93a40 18%, transparent)',
                color: C.redText,
                scale: String(0.7 + 0.3 * pop(f, tStays, fps)),
              }}
            >
              <Icon name="lock" size={40} stroke={2.5} />
            </div>
            <div>
              <div style={{fontFamily: INTER, fontWeight: 700, fontSize: 36, letterSpacing: '-0.02em', color: C.text}}>The valve stays closed.</div>
              <div style={{fontFamily: INTER, fontSize: 23, color: C.text2, marginTop: 6}}>
                Drying the probe never reopens it: flow needs a confirmed dry state and an authenticated reset.
              </div>
            </div>
          </Card>
          <div style={{display: 'flex', gap: 12, marginTop: 20, ...enter(f, tStays + 18, 12, 14)}}>
            <Chip tone="cyan" icon="wifiOff" size={17}>
              Works without Wi-Fi
            </Chip>
            <Chip tone="neutral" size={17}>
              Startup beep check
            </Chip>
            <Chip tone="neutral" size={17}>
              Separate valve power
            </Chip>
          </div>
        </div>
      </AbsoluteFill>
    </SceneShell>
  );
};
