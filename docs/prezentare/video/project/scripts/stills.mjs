// Render many stills of one composition with a single bundle + browser.
// Usage: node scripts/stills.mjs <outDir> <frame> [frame ...]   (frames as numbers or s<seconds>)
import {bundle} from '@remotion/bundler';
import {openBrowser, renderStill, selectComposition} from '@remotion/renderer';
import path from 'node:path';
import fs from 'node:fs';

const [outDir, ...frames] = process.argv.slice(2);
if (!outDir || frames.length === 0) throw new Error('usage: stills.mjs <outDir> <frame>...');
fs.mkdirSync(outDir, {recursive: true});
const id = process.env.COMP ?? 'CanaryPromo';
const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts')});
const browser = await openBrowser('chrome');
const composition = await selectComposition({serveUrl, id, puppeteerInstance: browser});
for (const raw of frames) {
  const frame = raw.startsWith('s') ? Math.round(parseFloat(raw.slice(1)) * composition.fps) : parseInt(raw, 10);
  const output = path.join(outDir, `f${String(frame).padStart(4, '0')}.png`);
  await renderStill({serveUrl, composition, frame, output, puppeteerInstance: browser, imageFormat: 'png'});
  console.log(output);
}
await browser.close({silent: true});
