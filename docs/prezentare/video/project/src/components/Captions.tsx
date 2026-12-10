import React from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {ramp} from '../anim';
import {CUE_TEXT_DE} from '../captions-de';
import {INTER} from '../theme';
import {CUES, DURATION_S} from '../timing';

// Burned-in captions from the same timing array as the VO (muted autoplay).
// ≤ 42 chars per line, ≤ 2 lines per card, each card on screen ≥ 1 s.
const MAX_LINE = 42;

export type CaptionLang = 'en' | 'de';

type CapCard = {readonly id: string; readonly from: number; readonly to: number; readonly lines: readonly string[]};

// On-screen text already says these words (end card), so no caption. The end card's tagline is English, so German keeps c18.
const SKIP: Record<CaptionLang, ReadonlySet<string>> = {en: new Set(['c17', 'c18']), de: new Set(['c17'])};

// German runs longer than the English voice: its cards may run on into the pause after the cue, at about CPS_DE characters
// a second, but stop GAP_DE before the next cue starts. The voice and the cues never move.
const CPS_DE = 15;
const GAP_DE = 0.2;

/** One or two lines, broken where the longer line is shortest; null if it needs three. */
const balance = (text: string): string[] | null => {
  if (text.length <= MAX_LINE) return [text];
  const words = text.split(' ');
  let best: string[] | null = null;
  for (let i = 1; i < words.length; i++) {
    const l1 = words.slice(0, i).join(' ');
    const l2 = words.slice(i).join(' ');
    if (l1.length > MAX_LINE || l2.length > MAX_LINE) continue;
    if (!best || Math.max(l1.length, l2.length) < Math.max(best[0].length, best[1].length)) best = [l1, l2];
  }
  return best;
};

/** Split a cue into cards of at most two balanced lines, cutting at the punctuation nearest the middle. */
const split = (text: string): string[][] => {
  const two = balance(text);
  if (two) return [two];
  const cuts = [...text.matchAll(/[,;.:—–] /g)].map((m) => (m.index ?? 0) + 1);
  const mid = text.length / 2;
  const at = cuts.length ? cuts.reduce((x, y) => (Math.abs(y - mid) < Math.abs(x - mid) ? y : x)) : text.lastIndexOf(' ', mid);
  return [...split(text.slice(0, at).trim()), ...split(text.slice(at).trim())];
};

export const buildCaptionCards = (lang: CaptionLang = 'en'): CapCard[] => {
  const cards: CapCard[] = [];
  for (const [k, cue] of CUES.entries()) {
    if (SKIP[lang].has(cue.id)) continue;
    const text = lang === 'de' ? CUE_TEXT_DE[cue.id] : cue.text;
    const voice = cue.src[1] - cue.src[0];
    const room = (k < CUES.length - 1 ? CUES[k + 1].film : DURATION_S) - cue.film - GAP_DE;
    const dur = lang === 'de' ? Math.max(voice, Math.min(text.length / CPS_DE, room)) : voice;
    const groups = split(text);
    const total = groups.reduce((n, g) => n + g.join(' ').length, 0);
    let acc = 0;
    for (const lines of groups) {
      const from = cue.film + (acc / total) * dur;
      acc += lines.join(' ').length;
      const to = cue.film + (acc / total) * dur;
      cards.push({id: cue.id, from, to: Math.max(to, from + 1.0), lines});
    }
  }
  // never overlap: clip each card at the next one's start
  return cards.map((c, i) => (i < cards.length - 1 ? {...c, to: Math.min(c.to + 0.25, cards[i + 1].from)} : c));
};

const CARDS: Record<CaptionLang, CapCard[]> = {en: buildCaptionCards('en'), de: buildCaptionCards('de')};

export const Captions: React.FC<{readonly lang?: CaptionLang}> = ({lang = 'en'}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const card = CARDS[lang].find((c) => t >= c.from && t < c.to);
  if (!card) return null;
  const a = Math.min(ramp(frame, card.from * fps, card.from * fps + 4), 1 - ramp(frame, card.to * fps - 4, card.to * fps));
  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        // the German end-card line sits between the tagline and the disclaimer (bottom: 150)
        bottom: card.id === 'c18' ? 210 : 54,
        display: 'flex',
        justifyContent: 'center',
        opacity: a,
      }}
    >
      <div
        style={{
          maxWidth: 1320,
          padding: '10px 24px',
          borderRadius: 14,
          background: 'rgb(6 10 14 / 0.66)',
          border: '1px solid rgb(255 255 255 / 0.08)',
          fontFamily: INTER,
          fontWeight: 500,
          fontSize: 32,
          lineHeight: 1.32,
          color: '#f3f5f7',
          textAlign: 'center',
          letterSpacing: '-0.005em',
        }}
      >
        {card.lines.map((l, i) => (
          <div key={i}>{l}</div>
        ))}
      </div>
    </div>
  );
};
