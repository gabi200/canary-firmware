import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {enter, pop, ramp} from '../anim';
import {Icon, IconName} from '../components/Icon';
import {Card, Chip, Headline, SceneHeader, SceneShell} from '../components/ui';
import {C, EASE_IO, INTER, MONO} from '../theme';
import {HUB_CARDS_S, sceneFrame, vo, wordAt, W_} from '../timing';

const NODES: readonly {readonly host: string; readonly role: string; readonly icon: IconName; readonly items: readonly string[]; readonly tone: string}[] = [
  {host: 'canary3', role: 'Interface & comms', icon: 'server', items: ['MQTT broker', 'Console + app API', 'Live WebSocket'], tone: C.blue},
  {host: 'canary2', role: 'Incidents & analytics', icon: 'activity', items: ['Bayesian spread', 'Dijkstra rerouting', 'Rescue priority · GBT ML'], tone: C.cyan},
  {host: 'canary1', role: 'Verified local AI', icon: 'sparkles', items: ['Hailo-10H AI accelerator', 'Incident briefs · Ask the Hub', 'Deterministic verifier'], tone: C.violet},
];

const CARD_W = 520;
const GAP = 60;
const LEFT = 120;
const TOP = 420;

export const S07Hub: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const tThree = sceneFrame('hub', HUB_CARDS_S);
  const tFail = sceneFrame('hub', vo('c11', 36.67));
  const tOthers = wordAt('hub', 'c11', W_.c11_others);

  const fail = ramp(f, tFail, tFail + 8);
  const shake = f >= tFail && f < tFail + 12 ? Math.sin((f - tFail) * 2.2) * 10 * (1 - (f - tFail) / 12) : 0;
  const move = ramp(f, tOthers, tOthers + 16, 0, 1, EASE_IO);
  const vipX0 = LEFT + CARD_W / 2;
  const vipX1 = LEFT + CARD_W + GAP + CARD_W / 2;
  const vipX = vipX0 + (vipX1 - vipX0) * move;
  const vipY = TOP - 70 - Math.sin(move * Math.PI) * 60; // arc

  return (
    <SceneShell>
      <AbsoluteFill>
        <SceneHeader index="05" label="The hub" />
        <div style={{position: 'absolute', left: LEFT, top: 160}}>
          <Headline start={4} size={70} segs={[{t: 'Three small computers. '}, {t: 'One coordinated hub.', c: '#7fe0ec'}]} />
        </div>
        {NODES.map((n, i) => {
          const isFailing = i === 0;
          const took = i === 1 ? move : 0;
          const dim = isFailing ? fail : 0;
          return (
            <div
              key={n.host}
              style={{
                position: 'absolute',
                left: LEFT + i * (CARD_W + GAP) + (isFailing ? shake : 0),
                top: TOP,
                width: CARD_W,
                ...enter(f, tThree - 6 + i * 7, 12, 34),
              }}
            >
              <Card
                tone={took > 0.5 ? C.cyan : isFailing && dim > 0.5 ? C.red : undefined}
                style={{
                  height: 330,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 18,
                  opacity: 1 - dim * 0.55,
                  filter: dim > 0 ? `grayscale(${dim})` : undefined,
                  boxShadow: took > 0 ? `0 0 ${80 * took}px color-mix(in oklch, #2fc3d6 25%, transparent)` : undefined,
                }}
              >
                <div style={{display: 'flex', alignItems: 'center', gap: 18}}>
                  <div
                    style={{
                      width: 76,
                      height: 76,
                      borderRadius: 20,
                      display: 'grid',
                      placeItems: 'center',
                      background: `color-mix(in oklch, ${n.tone} 18%, transparent)`,
                      border: `1.5px solid color-mix(in oklch, ${n.tone} 45%, transparent)`,
                      color: n.tone,
                    }}
                  >
                    <Icon name={n.icon} size={38} stroke={2} />
                  </div>
                  <div>
                    <div style={{fontFamily: MONO, fontWeight: 700, fontSize: 19, letterSpacing: '0.12em', color: C.muted}}>HUB · {n.host.toUpperCase()}</div>
                    <div style={{fontFamily: INTER, fontWeight: 700, fontSize: 34, letterSpacing: '-0.02em', color: C.text, marginTop: 4}}>{n.role}</div>
                  </div>
                </div>
                <div style={{height: 1, background: C.line}} />
                {n.items.map((it, k) => (
                  <div key={it} style={{display: 'flex', alignItems: 'center', gap: 14, fontFamily: INTER, fontSize: 26, color: C.text2, ...enter(f, tThree + 4 + i * 7 + k * 3, 10, 10)}}>
                    <div style={{width: 8, height: 8, borderRadius: 2, background: n.tone}} />
                    {it}
                  </div>
                ))}
              </Card>
              {isFailing ? (
                <div style={{position: 'absolute', right: 22, top: 22, opacity: fail, scale: String(0.6 + 0.4 * pop(f, tFail, fps))}}>
                  <Chip tone="red" solid size={16}>
                    Offline
                  </Chip>
                </div>
              ) : null}
            </div>
          );
        })}
        {/* the floating hub address follows the healthy node */}
        <div
          style={{
            position: 'absolute',
            left: vipX,
            top: vipY,
            translate: '-50% 0px',
            ...enter(f, tThree + 24, 10, 16),
          }}
        >
          <Chip tone="yellow" icon="mapPin" size={19} style={{background: 'oklch(0.24 0.04 95)'}}>
            Hub IP · floating
          </Chip>
        </div>
        <div
          style={{
            position: 'absolute',
            left: LEFT,
            top: TOP + 370,
            display: 'flex',
            alignItems: 'center',
            gap: 16,
            fontFamily: INTER,
            fontSize: 27,
            color: C.text2,
            ...enter(f, tOthers + 10, 12, 14),
          }}
        >
          <Icon name="database" size={32} color={C.cyan} />
          PostgreSQL replicated on all three · 1 primary + 2 standby · automatic failover
        </div>
      </AbsoluteFill>
    </SceneShell>
  );
};
