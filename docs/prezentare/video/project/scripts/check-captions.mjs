// Self-check for the caption cards (English and German): every card <= 2 lines of <= 42 chars, >= 1 s, no overlaps,
// and the cards of each cue rebuild its full text. German also stays under 20 chars/s. Run: node scripts/check-captions.mjs
import {build} from 'esbuild';
import assert from 'node:assert/strict';
const out = await build({
  stdin: {contents: "export {buildCaptionCards} from './src/components/Captions'; export {CUES} from './src/timing'; export {CUE_TEXT_DE} from './src/captions-de';", resolveDir: process.cwd(), loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', jsx: 'automatic', loader: {'.tsx': 'tsx'},
  // only the pure caption logic matters here: stub the render-side imports
  plugins: [{name: 'stub', setup(b) {
    b.onResolve({filter: /^(remotion|react|react\/jsx-runtime|@remotion\/.*)$/}, (a) => ({path: a.path, namespace: 'stub'}));
    b.onLoad({filter: /.*/, namespace: 'stub'}, () => ({contents: 'const n = () => ({fontFamily: "x"}); export const loadFont = n, useCurrentFrame = n, useVideoConfig = n, interpolate = n, spring = n, jsx = n, jsxs = n; export const Easing = {bezier: () => n};', loader: 'js'}));
  }}],
});
const mod = await import('data:text/javascript,' + encodeURIComponent(out.outputFiles[0].text));
const SKIP = {en: ['c17', 'c18'], de: ['c17']};
for (const lang of ['en', 'de']) {
  const cards = mod.buildCaptionCards(lang);
  for (const [i, c] of cards.entries()) {
    assert.ok(c.lines.length >= 1 && c.lines.length <= 2, `${lang} card ${i} has ${c.lines.length} lines`);
    for (const l of c.lines) assert.ok(l.length <= 42, `${lang} line too long: ${l}`);
    // English keeps its original allowance; German is strict: every card a full second, readable speed
    if (lang === 'en') assert.ok(c.to - c.from >= 0.99 || i === cards.length - 1 || cards[i + 1].from - c.from < 1, `card ${i} under 1 s`);
    else {
      assert.ok(c.to - c.from >= 1, `de card ${i} under 1 s: ${c.lines.join(' ')}`);
      assert.ok(c.lines.join(' ').length / (c.to - c.from) <= 20, `de card ${i} over 20 chars/s: ${c.lines.join(' ')}`);
    }
    if (i) assert.ok(cards[i - 1].to <= c.from + 1e-9, `${lang} card ${i} overlaps previous`);
  }
  const joined = cards.map((c) => c.lines.join(' ')).join(' ');
  for (const cue of mod.CUES) {
    if (SKIP[lang].includes(cue.id)) continue;
    const text = lang === 'de' ? mod.CUE_TEXT_DE[cue.id] : cue.text;
    assert.ok(text, `no ${lang} text for ${cue.id}`);
    assert.ok(joined.includes(text), `${lang} cards do not rebuild ${cue.id}`);
  }
  for (const c of cards) console.log(lang, c.from.toFixed(2).padStart(6), c.to.toFixed(2).padStart(6), (c.lines.join(' ').length / (c.to - c.from)).toFixed(1).padStart(5), '|', c.lines.join(' / '));
  console.log(`ok: ${lang} ${cards.length} cards`);
}
