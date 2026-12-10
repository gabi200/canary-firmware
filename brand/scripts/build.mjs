// Regenerates every file in brand/ from geometry.mjs:
//   node brand/scripts/build.mjs
// SVGs are written as text. PNGs are rendered by Playwright Chromium (canvas, sRGB) and
// encoded here, so opaque icons carry no alpha channel. The ICO packs PNG entries.
// Set PLAYWRIGHT to a playwright package folder if the default below is missing.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { BIRD, BIRD_SLIT, WORDMARK, SHIELD, SHIELD_SMALL, shieldPieces, toPath, bbox } from './geometry.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const brand = path.resolve(here, '..');
const repo = path.resolve(brand, '..');
const PW = process.env.PLAYWRIGHT || path.join(repo, 'docs/prezentare/video/capture/node_modules/playwright');

// Colours: website/app/globals.css tokens, as sRGB hex.
export const C = {
  canary: '#f2c417', // --color-canary
  ink: '#16181e', // --color-ink, oklch(0.21 0.012 265)
  white: '#ffffff',
  night: '#0b0c10', // --color-night, oklch(0.155 0.008 265): app icon ground
  paper: '#f9fafb', // --color-paper, oklch(0.985 0.002 260)
};

const bird = BIRD.join('');
const full = shieldPieces(SHIELD), small = shieldPieces(SHIELD_SMALL);
// Self-check: the bird must cut the full shield into the main band + the left-wall fragment, the small one into one band.
if (full.length !== 2 || small.length !== 1) throw new Error(`shield cut into ${full.length}/${small.length} pieces, expected 2/1`);
const shield = full.map(toPath).join('');
const shieldSmall = small.map(toPath).join('');

const box = (paths, pad = 0) => {
  const [x0, y0, x1, y1] = bbox(paths);
  return [Math.floor(x0 - pad), Math.floor(y0 - pad), Math.ceil(x1 + pad) - Math.floor(x0 - pad), Math.ceil(y1 + pad) - Math.floor(y0 - pad)];
};
const square = (b) => { // square box centred on b
  const s = Math.max(b[2], b[3]);
  return [b[0] - (s - b[2]) / 2, b[1] - (s - b[3]) / 2, s, s];
};
const svg = (vb, body, extra = '') =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb.map((v) => +v.toFixed(1)).join(' ')}"${extra}>\n<title>Canary</title>\n${body}\n</svg>\n`;
const p = (fill, d, cls = '') => `<path${cls ? ` class="${cls}"` : ''} fill="${fill}" d="${d}"/>`;

const markBox = box([bird, shield]);
const lockBox = box([bird, shield, WORDMARK]);
const smallBox = square(box([bird, shieldSmall], 8));

const files = {
  'mark-light.svg': svg(markBox, [p(C.canary, bird), p(C.ink, shield)].join('\n')),
  'mark-dark.svg': svg(markBox, [p(C.canary, bird), p(C.white, shield)].join('\n')),
  'mark-mono.svg': svg(markBox, p('currentColor', bird + shield)),
  'lockup-light.svg': svg(lockBox, [p(C.canary, bird), p(C.ink, shield + WORDMARK)].join('\n')),
  'lockup-dark.svg': svg(lockBox, [p(C.canary, bird), p(C.white, shield + WORDMARK)].join('\n')),
  'lockup-mono.svg': svg(lockBox, p('currentColor', bird + shield + WORDMARK)),
  // Small-size mark, adaptive: ink outline on light tabs, white on dark.
  'favicon.svg': svg(
    smallBox,
    `<style>.o{fill:${C.ink}}@media (prefers-color-scheme:dark){.o{fill:${C.white}}}</style>\n` +
      [p(C.canary, bird), p(C.ink, shieldSmall, 'o')].join('\n'),
  ),
};

// Icon compositions: the small mark centred on a square, `scale` = mark size / canvas size.
const tile = ({ ground, outline = C.white, scale, radius = 0, solid = false }) => {
  const s = smallBox[2] / scale, x = smallBox[0] - (s - smallBox[2]) / 2, y = smallBox[1] - (s - smallBox[3]) / 2;
  const bg = ground ? `<rect x="${+x.toFixed(1)}" y="${+y.toFixed(1)}" width="${+s.toFixed(1)}" height="${+s.toFixed(1)}" rx="${+(s * radius).toFixed(1)}" fill="${ground}"/>\n` : '';
  return svg([x, y, s, s], bg + [p(C.canary, solid ? bird + BIRD_SLIT : bird), p(outline, shieldSmall)].join('\n'));
};
// Square, opaque master for app stores and launchers (iOS rounds the corners itself).
files['app-icon.svg'] = tile({ ground: C.night, scale: 0.7 });

const rasters = [
  // [file, svg, size, opaque]
  // At 16 px the wing/head slit is under a pixel and mottles the bird, so it is filled there.
  ['png/favicon-16.png', tile({ ground: C.night, scale: 0.86, radius: 0.22, solid: true }), 16, false],
  ['png/favicon-32.png', tile({ ground: C.night, scale: 0.84, radius: 0.22 }), 32, false],
  ['png/favicon-48.png', tile({ ground: C.night, scale: 0.8, radius: 0.22 }), 48, false],
  ['png/apple-touch-icon.png', tile({ ground: C.night, scale: 0.7 }), 180, true],
  ['png/icon-192.png', tile({ ground: C.night, scale: 0.68, radius: 0.22 }), 192, false],
  ['png/icon-512.png', tile({ ground: C.night, scale: 0.68, radius: 0.22 }), 512, false],
  // Maskable: the mark's corners stay inside the centre 80% circle.
  ['png/maskable-512.png', tile({ ground: C.night, scale: 0.55 }), 512, true],
  ['png/app-icon-1024.png', files['app-icon.svg'], 1024, true],
  // Android adaptive foreground: inside the 66/108 safe circle. Background: C.night.
  ['png/app-icon-1024-foreground.png', tile({ scale: 0.43 }), 1024, false],
];

/* ---------- PNG + ICO encoding ---------- */
function encodePng(w, h, rgba, opaque) {
  const ch = opaque ? 3 : 4, raw = Buffer.alloc((w * ch + 1) * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      for (let k = 0; k < ch; k++) raw[y * (w * ch + 1) + 1 + x * ch + k] = rgba[(y * w + x) * 4 + k];
  const chunk = (type, data) => {
    const head = Buffer.alloc(8);
    head.writeUInt32BE(data.length, 0);
    head.write(type, 4, 'ascii');
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(zlib.crc32(Buffer.concat([head.subarray(4), data])) >>> 0, 0);
    return Buffer.concat([head, data, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr.set([8, opaque ? 2 : 6, 0, 0, 0], 8);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}
function encodeIco(pngs) { // [{size, data}]
  const head = Buffer.alloc(6 + 16 * pngs.length);
  head.writeUInt16LE(0, 0);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(pngs.length, 4);
  let offset = head.length;
  pngs.forEach(({ size, data }, i) => {
    const e = 6 + 16 * i;
    head.writeUInt8(size >= 256 ? 0 : size, e);
    head.writeUInt8(size >= 256 ? 0 : size, e + 1);
    head.writeUInt16LE(1, e + 4); // planes
    head.writeUInt16LE(32, e + 6); // bits per pixel
    head.writeUInt32LE(data.length, e + 8);
    head.writeUInt32LE(offset, e + 12);
    offset += data.length;
  });
  return Buffer.concat([head, ...pngs.map((x) => x.data)]);
}

async function render(page, svgText, size) {
  const b64 = await page.evaluate(async ([src, n]) => {
    const img = new Image();
    img.src = 'data:image/svg+xml;base64,' + btoa(src);
    await img.decode();
    const c = document.createElement('canvas');
    c.width = c.height = n;
    const ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0, n, n);
    const px = ctx.getImageData(0, 0, n, n).data;
    let s = '';
    for (let i = 0; i < px.length; i += 0x8000) s += String.fromCharCode(...px.subarray(i, i + 0x8000));
    return btoa(s);
  }, [svgText, size]);
  return Buffer.from(b64, 'base64');
}

/* ---------- write ---------- */
fs.mkdirSync(path.join(brand, 'png'), { recursive: true });
fs.mkdirSync(path.join(brand, 'ico'), { recursive: true });
for (const [name, text] of Object.entries(files)) fs.writeFileSync(path.join(brand, name), text);

const { chromium } = await import(path.join(PW, 'index.mjs'));
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage();
const out = {};
for (const [name, text, size, opaque] of rasters) {
  out[name] = encodePng(size, size, await render(page, text, size), opaque);
  fs.writeFileSync(path.join(brand, name), out[name]);
}
await browser.close();
fs.writeFileSync(
  path.join(brand, 'ico/favicon.ico'),
  encodeIco([16, 32, 48].map((s) => ({ size: s, data: out[`png/favicon-${s}.png`] }))),
);
console.log('wrote', Object.keys(files).length, 'SVGs,', rasters.length, 'PNGs, 1 ICO to', brand);
