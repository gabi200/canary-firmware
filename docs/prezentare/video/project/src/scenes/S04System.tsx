import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {enter, ramp} from '../anim';
import {Building} from '../components/Building';
import {Icon} from '../components/Icon';
import {Card, Chip, Eyebrow, IconTile, SceneHeader, SceneShell} from '../components/ui';
import {C, EASE_IO, HAZARD, INTER, MONO} from '../theme';
import {sceneFrame, vo, wordAt, W_} from '../timing';

/** Packets travelling along a link, on a slight arc (ui-motion-rules 7). */
const Packets: React.FC<{
  readonly x1: number;
  readonly x2: number;
  readonly y: number;
  readonly start: number;
  readonly color: string;
  readonly label: string;
  readonly sub?: string;
}> = ({x1, x2, y, start, color, label, sub}) => {
  const f = useCurrentFrame();
  const show = ramp(f, start, start + 10);
  return (
    <div style={{position: 'absolute', left: x1, top: y, width: x2 - x1, height: 0, opacity: show}}>
      <div style={{position: 'absolute', left: 0, right: 0, top: -1.5, height: 3, borderRadius: 2, background: 'rgb(255 255 255 / 0.14)'}} />
      {[0, 1, 2, 3].map((k) => {
        const st = start + 6 + k * 11;
        const local = ((f - st) % 44) / 30;
        if (f < st || local > 1) return null;
        const p = EASE_IO(Math.max(0, Math.min(1, local)));
        return (
          <div
            key={k}
            style={{
              position: 'absolute',
              left: p * (x2 - x1) - 9,
              top: -9 - Math.sin(p * Math.PI) * 26,
              width: 18,
              height: 18,
              borderRadius: '50%',
              background: color,
              boxShadow: `0 0 18px ${color}`,
              opacity: Math.sin(p * Math.PI) * 0.9 + 0.1,
            }}
          />
        );
      })}
      <div style={{position: 'absolute', left: 0, right: 0, top: 26, textAlign: 'center'}}>
        <div style={{fontFamily: MONO, fontWeight: 700, fontSize: 20, letterSpacing: '0.14em', color}}>{label}</div>
        {sub ? <div style={{fontFamily: MONO, fontWeight: 500, fontSize: 16, letterSpacing: '0.08em', color: C.muted, marginTop: 6}}>{sub}</div> : null}
      </div>
    </div>
  );
};

export const S04System: React.FC = () => {
  const f = useCurrentFrame();
  const tSensors = sceneFrame('system', vo('c5', 16.05));
  const tHub = sceneFrame('system', vo('c6', 17.92));
  const tPeople = wordAt('system', 'c6', W_.c6_everyone);
  const chip = (k: number) => ramp(f, tSensors + 4 + k * 6, tSensors + 14 + k * 6);

  return (
    <SceneShell>
      <AbsoluteFill>
        <SceneHeader index="02" label="One coordinated system" />
        {/* 01 sensors */}
        <div style={{position: 'absolute', left: 150, top: 196, ...enter(f, 0, 12, 20)}}>
          <Eyebrow color={C.text2} size={20}>
            01 · Local sensor nodes
          </Eyebrow>
        </div>
        <div style={{position: 'absolute', left: 170, top: 262, ...enter(f, 2, 12, 20)}}>
          <Building
            width={430}
            units={[{}, {}, {}, {}, {}, {}]}
            chips={[
              {unit: 0, label: 'CO', color: HAZARD.CO, p: chip(0)},
              {unit: 1, label: 'PM · T/RH', color: HAZARD.PM, p: chip(1)},
              {unit: 3, label: 'GAS', color: HAZARD.GAS, p: chip(2)},
              {unit: 4, label: 'WATER', color: HAZARD.WATER, p: chip(3)},
            ]}
          />
        </div>
        <Packets x1={628} x2={792} y={520} start={tHub - 4} color={C.cyan} label="MQTT" sub="ESP-NOW fallback" />
        {/* 02 hub */}
        <div style={{position: 'absolute', left: 800, top: 196, ...enter(f, tHub - 6, 12, 20)}}>
          <Eyebrow color={C.text2} size={20}>
            02 · The Canary hub
          </Eyebrow>
        </div>
        <div style={{position: 'absolute', left: 800, top: 262, width: 430, ...enter(f, tHub - 2, 12, 30)}}>
          <Card style={{display: 'flex', flexDirection: 'column', gap: 22}}>
            {(
              [
                ['Interface & comms', 'server'],
                ['Incidents & analytics', 'activity'],
                ['Verified local AI', 'sparkles'],
              ] as const
            ).map(([r, icon], i) => (
              <div key={r} style={{display: 'flex', alignItems: 'center', gap: 18, ...enter(f, tHub + 4 + i * 5, 10, 14)}}>
                <div
                  style={{
                    width: 64,
                    height: 64,
                    borderRadius: 16,
                    background: 'color-mix(in oklch, #2fc3d6 18%, transparent)',
                    border: '1.5px solid color-mix(in oklch, #2fc3d6 45%, transparent)',
                    display: 'grid',
                    placeItems: 'center',
                    color: '#7fe0ec',
                  }}
                >
                  <Icon name={icon} size={32} stroke={2} />
                </div>
                <div style={{fontFamily: INTER, fontWeight: 600, fontSize: 29, letterSpacing: '-0.015em', color: C.text, whiteSpace: 'nowrap'}}>{r}</div>
              </div>
            ))}
            <div style={{height: 1, background: C.line}} />
            <div style={{fontFamily: INTER, fontSize: 22, color: C.muted, lineHeight: 1.35}}>
              Runs on the building&apos;s own network, with replicated state and failover.
            </div>
          </Card>
        </div>
        <Packets x1={1244} x2={1380} y={520} start={tPeople - 4} color={C.safeText} label="LIVE" sub="WebSocket" />
        {/* 03 people */}
        <div style={{position: 'absolute', left: 1394, top: 196, ...enter(f, tPeople - 6, 12, 20)}}>
          <Eyebrow color={C.text2} size={20}>
            03 · People informed
          </Eyebrow>
        </div>
        <div style={{position: 'absolute', left: 1394, top: 262, width: 400, display: 'flex', flexDirection: 'column', gap: 20}}>
          {[
            {icon: 'monitor' as const, t: 'Operations console', s: 'Dispatch · Manager · Sensors · Admin', tone: C.blue},
            {icon: 'phone' as const, t: 'Resident app', s: 'Android & iOS · English / Română', tone: C.safe},
          ].map((r, i) => (
            <div key={r.t} style={enter(f, tPeople + i * 6, 12, 30)}>
              <Card pad={24} style={{display: 'flex', gap: 20, alignItems: 'center'}}>
                <IconTile name={r.icon} tone={r.tone} size={72} />
                <div>
                  <div style={{fontFamily: INTER, fontWeight: 700, fontSize: 32, letterSpacing: '-0.02em', color: C.text}}>{r.t}</div>
                  <div style={{fontFamily: INTER, fontSize: 22, color: C.muted, marginTop: 6}}>{r.s}</div>
                </div>
              </Card>
            </div>
          ))}
          <div style={{display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 6, ...enter(f, tPeople + 16, 12, 16)}}>
            <Chip tone="safe" size={16}>Normal</Chip>
            <Chip tone="amber" size={16}>Warning</Chip>
            <Chip tone="red" size={16}>Alarm</Chip>
            <Chip tone="red" size={16} solid style={{background: C.evac, borderColor: C.evac}}>
              Evac
            </Chip>
          </div>
        </div>
        <div
          style={{
            position: 'absolute',
            left: 150,
            top: 846,
            display: 'flex',
            alignItems: 'center',
            gap: 14,
            fontFamily: INTER,
            fontSize: 24,
            color: C.text2,
            ...enter(f, tPeople + 26, 12, 12),
          }}
        >
          <Icon name="shield" size={28} color={C.cyan} />
          Local-first: on-device alarms keep working when the network or internet fails.
        </div>
      </AbsoluteFill>
    </SceneShell>
  );
};
