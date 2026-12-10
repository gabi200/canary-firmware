// The master timing array (script.md). Scene cuts, VO placement, word-synced reveals,
// captions and music ducking all derive from here: change a time here, never downstream.

export const FPS = 30;
export const DURATION_S = 90;
export const DURATION = DURATION_S * FPS;

export type SceneId =
  | 'hook'
  | 'problem'
  | 'brand'
  | 'system'
  | 'air'
  | 'water'
  | 'hub'
  | 'ai'
  | 'dispatch'
  | 'resident'
  | 'accounted'
  | 'more'
  | 'end';

// [start, end) in film seconds; contiguous, 0 → 90.
export const SCENES: Record<SceneId, readonly [number, number]> = {
  hook: [0, 6.4],
  problem: [6.4, 12.6],
  brand: [12.6, 20.8],
  system: [20.8, 27.0],
  air: [27.0, 36.4],
  water: [36.4, 43.6],
  hub: [43.6, 50.6],
  ai: [50.6, 56.8],
  dispatch: [56.8, 63.6],
  resident: [63.6, 69.2],
  accounted: [69.2, 75.6],
  more: [75.6, 82.6],
  end: [82.6, 90.0],
};

export type Cue = {
  readonly id: string;
  readonly scene: SceneId;
  readonly src: readonly [number, number]; // seconds in public/audio/vo.wav
  readonly film: number; // film second where the cue starts
  readonly text: string;
};

export const CUES: readonly Cue[] = [
  {id: 'c1', scene: 'hook', src: [0.0, 3.3], film: 2.2, text: 'When smoke starts in one flat, an alarm goes off.'},
  {id: 'c2', scene: 'problem', src: [3.8, 8.82], film: 6.7, text: "But it can't tell anyone where it started, how fast it's spreading, or who's still inside."},
  {id: 'c3', scene: 'brand', src: [9.3, 10.27], film: 13.5, text: 'Meet Canary.'},
  {id: 'c4', scene: 'brand', src: [10.66, 15.68], film: 15.0, text: 'Like the canary miners once carried, it warns early — then helps get everyone out.'},
  {id: 'c5', scene: 'system', src: [16.05, 17.61], film: 21.1, text: 'Sensors in every flat.'},
  {id: 'c6', scene: 'system', src: [17.92, 21.21], film: 23.0, text: 'A hub inside the building. And everyone kept in the loop.'},
  {id: 'c7', scene: 'air', src: [21.54, 28.0], film: 27.6, text: 'Each air node tracks carbon monoxide, gas, smoke and presence, and sounds its own alarm, even offline.'},
  {id: 'c8', scene: 'water', src: [28.36, 30.84], film: 37.0, text: "The water node shuts the valve the moment it's wet."},
  {id: 'c9', scene: 'water', src: [31.17, 33.65], film: 40.0, text: "It stays shut until it's dry and reset."},
  // No c10: the take's hub line (src 34.01–36.36) named the boards, so it is cut; the on-screen headline says "three".
  {id: 'c11', scene: 'hub', src: [36.67, 38.73], film: 46.6, text: 'If one fails, the others take over.'},
  {id: 'c12', scene: 'ai', src: [39.06, 43.54], film: 51.1, text: 'A local AI drafts each incident brief, and a verifier checks every number.'},
  {id: 'c13', scene: 'dispatch', src: [43.88, 47.56], film: 58.4, text: "Dispatchers see the source, how it's spreading, and who to reach first."},
  // Ends at "danger": the take's "read aloud if needed" is cut, the app has no text-to-speech yet (HANDOFF.md to-do 6).
  {id: 'c14', scene: 'resident', src: [47.87, 50.72], film: 64.6, text: 'Residents get evacuation steps that avoid the danger.'},
  {id: 'c15', scene: 'accounted', src: [52.33, 56.78], film: 69.5, text: 'One tap says “I’m safe”, and the unaccounted count drops in real time.'},
  {id: 'c16', scene: 'more', src: [57.07, 62.25], film: 76.0, text: 'Plus replays, reports and daily air-quality digests, in English and Romanian.'},
  {id: 'c17', scene: 'end', src: [62.59, 63.21], film: 83.6, text: 'Canary.'},
  {id: 'c18', scene: 'end', src: [63.55, 67.12], film: 84.8, text: 'From the first reading to the last resident, accounted for.'},
];

const cueById = Object.fromEntries(CUES.map((c) => [c.id, c])) as Record<string, Cue>;

/** Film second at which a moment of the VO source (e.g. a word onset) plays. */
export const vo = (cueId: string, srcSecond: number): number => {
  const c = cueById[cueId];
  return c.film + (srcSecond - c.src[0]);
};

/** Each scene after the first starts this many frames early, so cuts crossfade. */
export const OVERLAP = 6;
const pre = (scene: SceneId): number => (scene === 'hook' ? 0 : OVERLAP);

/** Frame inside a scene (scene-relative, pre-roll included) for a film second. */
export const sceneFrame = (scene: SceneId, filmSecond: number): number =>
  Math.round((filmSecond - SCENES[scene][0]) * FPS) + pre(scene);

/** Scene-relative frame for a word onset in the VO source. */
export const wordAt = (scene: SceneId, cueId: string, srcSecond: number): number =>
  sceneFrame(scene, vo(cueId, srcSecond));

export const sceneLength = (scene: SceneId): number =>
  Math.round((SCENES[scene][1] - SCENES[scene][0]) * FPS) + pre(scene);

export const sceneFrom = (scene: SceneId): number => Math.round(SCENES[scene][0] * FPS) - pre(scene);

// S07: the three hub cards land where the cut c10 used to start.
export const HUB_CARDS_S = 44.1;

// Music: start 1.5 s into the track so its lift (15.0 s) lands on "Meet Canary" (13.5 s).
export const MUSIC_OFFSET_S = 1.5;

// Word onsets in the VO source, from silencedetect at -34 dB / 0.09 s (script.md).
export const W_ = {
  c2_where: 5.0,
  c2_howFast: 6.11,
  c2_who: 7.54,
  c4_warns: 12.73,
  c4_then: 14.03,
  c6_everyone: 19.57,
  c7_co: 22.55,
  c7_gas: 23.81,
  c7_smoke: 24.3,
  c7_presence: 24.95,
  c7_sounds: 25.79,
  c7_offline: 27.17,
  c11_others: 37.7,
  c12_verifier: 41.62,
  c12_checks: 42.87,
  c13_source: 44.6,
  c13_spreading: 45.47,
  c13_who: 46.39,
  c15_safe: 53.46,
  c15_count: 54.39,
  c16_reports: 58.25,
  c16_digests: 59.2,
  c16_english: 60.83,
  c18_last: 64.7,
  c18_accounted: 66.17,
} as const;
