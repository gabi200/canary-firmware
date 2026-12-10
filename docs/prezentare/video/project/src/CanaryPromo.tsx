import React from 'react';
import {AbsoluteFill, Sequence} from 'remotion';
import {CaptionLang, Captions} from './components/Captions';
import {Background} from './components/ui';
import {S01Hook, HOOK_DANGER_S} from './scenes/S01Hook';
import {S02Problem} from './scenes/S02Problem';
import {S03Brand} from './scenes/S03Brand';
import {S04System} from './scenes/S04System';
import {S05Air} from './scenes/S05Air';
import {S06Water} from './scenes/S06Water';
import {S07Hub} from './scenes/S07Hub';
import {BriefSeg, S08Ai} from './scenes/S08Ai';
import {DISPATCH_BANNER_LOCAL, S09Dispatch} from './scenes/S09Dispatch';
import {S10Resident} from './scenes/S10Resident';
import {S11Accounted} from './scenes/S11Accounted';
import {MoreTile, S12More} from './scenes/S12More';
import {S13End} from './scenes/S13End';
import {Sfx, Soundtrack} from './Soundtrack';
import {C} from './theme';
import {FPS, SceneId, SCENES, sceneFrom, sceneLength, vo, W_} from './timing';
import {staticFile} from 'remotion';

// The demo hub's real brief (fact-checked template; no AI accelerator on the demo laptop).
const BRIEF: readonly BriefSeg[] = [
  {t: 'Gas leak in Kitchen (Apt. 12) since '},
  {t: '16:51', n: true},
  {t: '; state: evacuation, severity: warning. Estimated source: Kitchen (Apt. 12), confidence '},
  {t: '50%', n: true},
  {t: '. People present (estimate): '},
  {t: '14', n: true},
  {t: '; confirmed safe: '},
  {t: '0', n: true},
  {t: '; need help: '},
  {t: '0', n: true},
  {t: '; unaccounted: '},
  {t: '14', n: true},
  {t: '.'},
];

const W = 'captures/web/';
const TILES: readonly MoreTile[] = [
  {src: `${W}web_dispatch_gas_replay_dark.png`, region: {x: 377, y: 405, w: 600, h: 444}, title: 'Incident replay', sub: 'Scrub the timeline, map re-coloured'},
  {src: `${W}web_dispatch_gas_report_modal_dark.png`, region: {x: 600, y: 115, w: 720, h: 533}, title: 'Incident reports', sub: 'Printable ISU / HOA summary'},
  {src: `${W}web_manager_calm_usual_comfort_dark.png`, region: {x: 360, y: 236, w: 708, h: 524}, title: 'Air-quality digest', sub: 'Comfort, mould risk, IAQ per room'},
  {src: `${W}web_dispatch_gas_top_ro_dark.png`, region: {x: 360, y: 137, w: 560, h: 415}, title: 'English · Română', sub: 'Console and app, EN / RO'},
  {src: `${W}web_manager_calm_top_light.png`, region: {x: 360, y: 117, w: 1068, h: 791}, title: 'Light & dark', sub: 'Quiet two-theme console'},
  {src: `${W}web_sensors_node_live_dark.png`, region: {x: 360, y: 196, w: 1000, h: 741}, title: 'Sensor trust', sub: 'Raw telemetry, drift, live charts'},
  {src: 'captures/mobile/mobile_quake_en.png', natural: [393, 852], region: {x: 0, y: 56, w: 393, h: 291}, title: 'Earthquake · simulated', sub: 'Gas supply closed as a precaution'},
  {src: `${W}web_admin_whatif_stairA_blocked_dark.png`, region: {x: 360, y: 172, w: 1000, h: 741}, title: 'What-if · simulated', sub: 'Block a stair, see the reroutes'},
];

const at = (s: number) => s;
const SFX: readonly Sfx[] = [
  {at: at(HOOK_DANGER_S - 0.1), src: 'media/sfx/buzzer_beep_pm_alarm.wav', volume: 0.2, dur: 1.3},
  {at: at(vo('c3', 9.3) - 0.05), src: 'sfx_synth/chime.wav', volume: 0.16, dur: 0.8},
  ...[W_.c7_co, W_.c7_gas, W_.c7_smoke, W_.c7_presence].map((w) => ({at: vo('c7', w) - 0.1, src: 'sfx_synth/tick.wav', volume: 0.08, dur: 0.2})),
  {at: SCENES.dispatch[0] + (DISPATCH_BANNER_LOCAL - 6) / FPS, src: 'sfx_synth/beep1.wav', volume: 0.1, dur: 0.4},
  {at: SCENES.resident[0] + 0.1, src: 'sfx_synth/beep1.wav', volume: 0.07, dur: 0.4}, // the alarm reaches the phone
  {at: vo('c15', W_.c15_safe) - 0.05, src: 'sfx_synth/pop.wav', volume: 0.16, dur: 0.3},
  {at: vo('c17', 62.59) - 0.15, src: 'sfx_synth/chime.wav', volume: 0.14, dur: 0.8},
];

const ORDER: readonly [SceneId, React.FC][] = [
  ['hook', S01Hook],
  ['problem', S02Problem],
  ['brand', S03Brand],
  ['system', S04System],
  ['air', S05Air],
  ['water', () => <S06Water cad={staticFile('media/cad/water_sensor_cad_inverted.png')} photo={staticFile('media/photos/water_node.png')} />],
  ['hub', S07Hub],
  ['ai', () => <S08Ai brief={BRIEF} />],
  ['dispatch', S09Dispatch],
  ['resident', S10Resident],
  ['accounted', S11Accounted],
  ['more', () => <S12More tiles={TILES} />],
  ['end', S13End],
];

export type CanaryPromoProps = {readonly showCaptions: boolean; readonly lang?: CaptionLang};

export const CanaryPromo: React.FC<CanaryPromoProps> = ({showCaptions, lang = 'en'}) => (
  <AbsoluteFill style={{background: C.bg}}>
    <Background />
    {ORDER.map(([id, Scene]) => (
      <Sequence key={id} name={id} from={sceneFrom(id)} durationInFrames={sceneLength(id)}>
        <Scene />
      </Sequence>
    ))}
    {showCaptions ? <Captions lang={lang} /> : null}
    <Soundtrack sfx={SFX} />
  </AbsoluteFill>
);
