import React from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {enter, pop, ramp} from '../anim';
import {Icon, IconName} from '../components/Icon';
import {ProductReveal} from '../components/ProductReveal';
import {Chip, Headline, IconTile, SceneHeader, SceneShell} from '../components/ui';
import {C, INTER, MONO} from '../theme';
import {wordAt, W_} from '../timing';

const SENSORS: readonly {readonly t: string; readonly part: string; readonly icon: IconName; readonly tone: string; readonly w: number}[] = [
  {t: 'Carbon monoxide', part: 'ZE03-CO electrochemical · ppm', icon: 'gauge', tone: C.red, w: W_.c7_co},
  {t: 'Combustible gas', part: 'MQ-5 · ADC + T/RH drift compensation', icon: 'flame', tone: C.amber, w: W_.c7_gas},
  {t: 'Smoke & particulates', part: 'PMS5003T · PM2.5 / PM10 + climate', icon: 'wind', tone: C.cyan, w: W_.c7_smoke},
  {t: 'Presence', part: 'LD2410 24 GHz radar · never identifies anyone', icon: 'radar', tone: C.violet, w: W_.c7_presence},
];

export const S05Air: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const tSounds = wordAt('air', 'c7', W_.c7_sounds) - 3;
  const tOffline = wordAt('air', 'c7', W_.c7_offline) - 3;
  const focusAlarm = ramp(f, tSounds, tSounds + 10);

  return (
    <SceneShell>
      <AbsoluteFill>
        <SceneHeader index="03" label="Air sensor node" />
        <div style={{position: 'absolute', left: 120, top: 210}}>
          <ProductReveal
            cad={staticFile('media/cad/air_sensor_cad_inverted.png')}
            photo={staticFile('media/photos/air_node.png')}
            width={720}
            height={470}
            photoIn={24}
            photoPos="50% 55%"
            // the finished enclosure holds to the end of the scene (no breadboard build)
          />
        </div>
        {/* the node alarms on its own: OLED + buzzer */}
        <div
          style={{
            position: 'absolute',
            left: 470,
            top: 560,
            width: 420,
            opacity: ramp(f, tSounds, tSounds + 6),
            scale: String(0.8 + 0.2 * pop(f, tSounds, fps, 12)),
            transformOrigin: '20% 20%',
          }}
        >
          <div style={{borderRadius: 20, overflow: 'hidden', border: `2px solid color-mix(in oklch, ${C.amber} 60%, transparent)`, boxShadow: '0 30px 80px rgb(0 0 0 / 0.6)'}}>
            <Img src={staticFile('media/photos/oled_warning_tight.png')} style={{width: 420, height: 236, objectFit: 'cover', display: 'block'}} />
          </div>
          <div style={{display: 'flex', gap: 10, marginTop: 14}}>
            <Chip tone="amber" icon="speaker" size={17}>
              Buzzer + OLED
            </Chip>
            <div style={{opacity: ramp(f, tOffline, tOffline + 6), scale: String(0.7 + 0.3 * pop(f, tOffline, fps, 11)), transformOrigin: 'left center'}}>
              <Chip tone="cyan" icon="wifiOff" size={17}>
                No Wi-Fi needed
              </Chip>
            </div>
          </div>
        </div>
        <div style={{position: 'absolute', left: 960, top: 176, width: 860}}>
          <Headline start={OVERLAP_IN} size={64} segs={[{t: 'Four hazards.\n'}, {t: 'One small node.', c: '#7fe0ec'}]} />
        </div>
        <div style={{position: 'absolute', left: 960, top: 360, width: 860, display: 'flex', flexDirection: 'column', gap: 20}}>
          {SENSORS.map((s) => {
            const st = wordAt('air', 'c7', s.w) - 4;
            return (
              <div key={s.t} style={{display: 'flex', alignItems: 'center', gap: 24, ...enter(f, st, 11, 26), opacity: (enter(f, st, 11, 26).opacity as number) * (1 - focusAlarm * 0.45)}}>
                <IconTile name={s.icon} tone={s.tone} size={76} />
                <div>
                  <div style={{fontFamily: INTER, fontWeight: 700, fontSize: 40, letterSpacing: '-0.025em', color: C.text}}>{s.t}</div>
                  <div style={{fontFamily: MONO, fontWeight: 500, fontSize: 19, letterSpacing: '0.04em', color: C.muted, marginTop: 6}}>{s.part}</div>
                </div>
              </div>
            );
          })}
        </div>
        <div
          style={{
            position: 'absolute',
            left: 960,
            top: 812,
            display: 'flex',
            alignItems: 'center',
            gap: 14,
            fontFamily: INTER,
            fontSize: 25,
            color: C.text2,
            ...enter(f, tOffline + 8, 12, 12),
          }}
        >
          <Icon name="cpu" size={28} color={C.cyan} />
          ESP32-S3 decides locally, then reports to the hub.
        </div>
      </AbsoluteFill>
    </SceneShell>
  );
};

const OVERLAP_IN = 8;
