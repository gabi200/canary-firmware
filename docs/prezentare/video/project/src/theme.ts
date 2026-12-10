import {loadFont as loadInter} from '@remotion/google-fonts/Inter';
import {loadFont as loadMono} from '@remotion/google-fonts/JetBrainsMono';
import {Easing} from 'remotion';

export const {fontFamily: INTER} = loadInter('normal', {
  weights: ['400', '500', '600', '700', '800'],
  subsets: ['latin'],
});
export const {fontFamily: MONO} = loadMono('normal', {
  weights: ['500', '700'],
  subsets: ['latin'],
});

// Brand: poster set (navy header, cyan strip, yellow wordmark dot) + RPISoftware/DESIGN.md
// (console state colours). Colour means state; it is never reassigned mid-film.
export const C = {
  bg: 'oklch(0.145 0.02 240)',
  surface: 'oklch(0.195 0.022 240)',
  raised: 'oklch(0.235 0.024 240)',
  overlay: 'oklch(0.28 0.025 240)',
  line: 'rgb(255 255 255 / 0.10)',
  lineStrong: 'rgb(255 255 255 / 0.18)',
  navy: '#0f2432',
  text: '#eef1f4',
  text2: '#b9c2cc',
  muted: '#7f8a97',
  cyan: '#2fc3d6',
  yellow: '#f2c417',
  safe: '#2fa84f',
  safeText: '#56c878',
  amber: '#d4a11e',
  amberText: '#e3b54a',
  red: '#d93a40',
  redText: '#ff7b72',
  evac: '#a8231f',
  blue: '#3b7cf0',
  blueText: '#7aa9ff',
  violet: '#7a55e0',
  violetText: '#b9a2ff',
  paper: '#f6f5f0',
} as const;

// Poster hazard channels: GAS amber, CO red, PM cyan, WATER blue.
export const HAZARD = {GAS: C.amber, CO: C.red, PM: C.cyan, WATER: C.blue} as const;

// ui-motion-rules: enter ease-out, exit ease-in, on-screen moves ease-in-out.
export const EASE_OUT = Easing.bezier(0.2, 0.8, 0.2, 1);
export const EASE_IN = Easing.bezier(0.4, 0, 1, 1);
export const EASE_IO = Easing.bezier(0.65, 0, 0.35, 1);

export const W = 1920;
export const H = 1080;
export const MARGIN = 120;
