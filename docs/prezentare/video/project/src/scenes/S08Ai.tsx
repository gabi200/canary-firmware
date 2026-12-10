import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {enter, pop, ramp} from '../anim';
import {Icon, IconName} from '../components/Icon';
import {Card, Chip, Eyebrow, Headline, SceneHeader, SceneShell} from '../components/ui';
import {C, INTER, MONO} from '../theme';
import {sceneFrame, vo, wordAt, W_} from '../timing';

export type BriefSeg = {readonly t: string; readonly n?: boolean};

const PIPE: readonly {readonly t: string; readonly s: string; readonly icon: IconName; readonly tone: string}[] = [
  {t: 'Structured hub facts', s: 'sensors, headcounts, incident state & times', icon: 'database', tone: C.cyan},
  {t: 'Hailo-10H local LLM', s: 'qwen2.5-instruct 1.5B · wording & Q&A', icon: 'sparkles', tone: C.violet},
  {t: 'Deterministic verifier', s: 'every number, time & all-clear claim', icon: 'shield', tone: C.safe},
];

export const S08Ai: React.FC<{readonly brief: readonly BriefSeg[]}> = ({brief}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const tStart = sceneFrame('ai', vo('c12', 39.06));
  const tVer = wordAt('ai', 'c12', W_.c12_verifier);
  const tChecks = wordAt('ai', 'c12', W_.c12_checks);
  const boxW = 500;
  const gap = 90;
  let numIdx = 0;

  return (
    <SceneShell>
      <AbsoluteFill>
        <SceneHeader index="06" label="Verified local AI" />
        <div style={{position: 'absolute', left: 120, top: 150}}>
          <Headline start={4} size={66} segs={[{t: 'Fact-checked briefs, '}, {t: 'on the hub.', c: C.violetText}]} />
        </div>
        <div style={{position: 'absolute', left: 120, top: 262, width: 3 * boxW + 2 * gap, height: 200}}>
          {PIPE.map((p, i) => {
            const st = tStart - 4 + i * 9;
            const active = i === 2 ? ramp(f, tVer - 4, tVer + 6) : 0;
            return (
              <React.Fragment key={p.t}>
                <div style={{position: 'absolute', left: i * (boxW + gap), top: 0, width: boxW, ...enter(f, st, 12, 30)}}>
                  <Card tone={active > 0.5 ? p.tone : undefined} pad={26} style={{height: 176, display: 'flex', gap: 22, alignItems: 'center', boxShadow: active ? `0 0 ${70 * active}px color-mix(in oklch, ${p.tone} 28%, transparent)` : undefined}}>
                    <div
                      style={{
                        width: 80,
                        height: 80,
                        borderRadius: 22,
                        display: 'grid',
                        placeItems: 'center',
                        color: p.tone,
                        background: `color-mix(in oklch, ${p.tone} 16%, transparent)`,
                        border: `1.5px solid color-mix(in oklch, ${p.tone} 45%, transparent)`,
                        flexShrink: 0,
                      }}
                    >
                      <Icon name={p.icon} size={40} stroke={2} />
                    </div>
                    <div>
                      <div style={{fontFamily: INTER, fontWeight: 700, fontSize: 32, letterSpacing: '-0.02em', color: C.text}}>{p.t}</div>
                      <div style={{fontFamily: INTER, fontSize: 22, color: C.muted, marginTop: 8, lineHeight: 1.3}}>{p.s}</div>
                    </div>
                  </Card>
                </div>
                {i < 2 ? (
                  <div style={{position: 'absolute', left: i * (boxW + gap) + boxW + 22, top: 70, color: C.muted, opacity: ramp(f, st + 8, st + 14)}}>
                    <Icon name="arrowRight" size={44} stroke={2} />
                  </div>
                ) : null}
              </React.Fragment>
            );
          })}
        </div>
        <div style={{position: 'absolute', left: 120, top: 476, width: 1680, ...enter(f, tStart + 22, 12, 30)}}>
          <Card pad={34} style={{background: C.raised}}>
            <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between'}}>
              <Eyebrow color={C.violetText} size={20}>
                Incident brief · demo data
              </Eyebrow>
              <div style={{opacity: ramp(f, tChecks + 28, tChecks + 34)}}>
                <Chip tone="safe" icon="check" size={17}>
                  All facts verified
                </Chip>
              </div>
            </div>
            <div style={{fontFamily: INTER, fontSize: 38, lineHeight: 1.5, color: C.text, marginTop: 18, letterSpacing: '-0.01em'}}>
              {brief.map((seg, i) => {
                if (!seg.n) return <span key={i}>{seg.t}</span>;
                const k = numIdx++;
                const at = tChecks + k * 5;
                const ok = ramp(f, at, at + 6);
                return (
                  <span
                    key={i}
                    style={{
                      position: 'relative',
                      padding: '0 5px',
                      margin: '0 -5px',
                      borderRadius: 8,
                      fontWeight: 700,
                      color: ok > 0.5 ? C.safeText : C.text,
                      background: `color-mix(in oklch, ${ok > 0.5 ? C.safe : '#ffffff'} ${ok > 0.5 ? 18 : 8}%, transparent)`,
                      outline: `2px solid color-mix(in oklch, ${C.safe} ${Math.round(ok * 60)}%, transparent)`,
                    }}
                  >
                    {seg.t}
                    <span
                      style={{
                        position: 'absolute',
                        right: -11,
                        top: -13,
                        width: 22,
                        height: 22,
                        borderRadius: '50%',
                        background: C.safe,
                        display: 'grid',
                        placeItems: 'center',
                        opacity: ok,
                        scale: String(0.4 + 0.6 * pop(f, at, fps)),
                      }}
                    >
                      <Icon name="check" size={14} stroke={3.2} color="#fff" />
                    </span>
                  </span>
                );
              })}
            </div>
            <div style={{fontFamily: MONO, fontSize: 17, color: C.muted, letterSpacing: '0.04em', marginTop: 16}}>
              Shown: the fact-checked template. This demo hub has no AI accelerator.
            </div>
          </Card>
        </div>
        <div style={{position: 'absolute', left: 120, top: 832, display: 'flex', gap: 14, ...enter(f, tChecks + 10, 12, 14)}}>
          <Chip tone="neutral" size={18}>
            Any mismatch → deterministic template
          </Chip>
          <Chip tone="violet" icon="message" size={18}>
            Ask the Hub · EN / RO
          </Chip>
          <Chip tone="amber" icon="shield" size={18}>
            Isolated from the alarm path
          </Chip>
        </div>
      </AbsoluteFill>
    </SceneShell>
  );
};
