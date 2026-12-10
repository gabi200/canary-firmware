// Renders the icon sets and in-app logo images the apps need, into brand/apps-export/:
//   node brand/scripts/apps-export.mjs
// Each folder there mirrors its app, so it copies straight across:
//   cp -R brand/apps-export/mobile/. RPISoftware/mobile/
//   cp -R brand/apps-export/dashboard/. RPISoftware/web/
// contact-sheets/ holds review renders of the installed icons and is left alone.
// Same compositions, renderer and PNG encoder as build.mjs. They are copied here, not imported,
// because importing build.mjs runs it and rewrites brand/. A self-check renders a few kit files
// again and stops if any byte differs, so the copies cannot drift unnoticed.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { BIRD, BIRD_SLIT, SHIELD, SHIELD_SMALL, shieldPieces, toPath, bbox } from './geometry.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const brand = path.resolve(here, '..');
const repo = path.resolve(brand, '..');
const out = path.join(brand, 'apps-export');
const PW = process.env.PLAYWRIGHT || path.join(repo, 'docs/prezentare/video/capture/node_modules/playwright');

const C = { canary: '#f2c417', white: '#ffffff', night: '#0b0c10' };

/* ---------- compositions (as build.mjs) ---------- */
const bird = BIRD.join('');
const shieldSmall = shieldPieces(SHIELD_SMALL).map(toPath).join('');
const box = (paths, pad = 0) => {
  const [x0, y0, x1, y1] = bbox(paths);
  return [Math.floor(x0 - pad), Math.floor(y0 - pad), Math.ceil(x1 + pad) - Math.floor(x0 - pad), Math.ceil(y1 + pad) - Math.floor(y0 - pad)];
};
const square = (b) => {
  const s = Math.max(b[2], b[3]);
  return [b[0] - (s - b[2]) / 2, b[1] - (s - b[3]) / 2, s, s];
};
const svg = (vb, body, extra = '') =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb.map((v) => +v.toFixed(1)).join(' ')}"${extra}>\n<title>Canary</title>\n${body}\n</svg>\n`;
const p = (fill, d, cls = '') => `<path${cls ? ` class="${cls}"` : ''} fill="${fill}" d="${d}"/>`;
const smallBox = square(box([bird, shieldSmall], 8));

// The small mark centred on a square canvas of `size` px; `scale` = mark size / canvas size.
// The wing/head slit is the bird's 33-unit gap: once that renders under 1 px it is filled, the
// rule behind the kit's 16 px favicon (filled) and 32 px favicon (open).
const tile = ({ ground, outline = C.white, birdFill = C.canary, scale, radius = 0, size }) => {
  const solid = (size * scale * SHIELD.gap) / smallBox[2] < 1;
  const s = smallBox[2] / scale, x = smallBox[0] - (s - smallBox[2]) / 2, y = smallBox[1] - (s - smallBox[3]) / 2;
  const bg = ground ? `<rect x="${+x.toFixed(1)}" y="${+y.toFixed(1)}" width="${+s.toFixed(1)}" height="${+s.toFixed(1)}" rx="${+(s * radius).toFixed(1)}" fill="${ground}"/>\n` : '';
  return svg([x, y, s, s], bg + [p(birdFill, solid ? bird + BIRD_SLIT : bird), p(outline, shieldSmall)].join('\n'));
};
const ICON = { ground: C.night, scale: 0.7 }; // app-icon.svg: square, opaque (iOS rounds it)
const ROUNDED = { ground: C.night, scale: 0.68, radius: 0.22 }; // icon-192/512: rounded tile
const MASKABLE = { ground: C.night, scale: 0.55 }; // mark inside the centre 80% circle
const FOREGROUND = { scale: 0.43 }; // Android adaptive: inside the 66/108 safe circle
const MONOCHROME = { scale: 0.43, birdFill: C.white }; // Android 13 themed icon: one colour, alpha only
const STATUS_BAR = { scale: 0.83, birdFill: C.white }; // notification small icon: alpha only, 20 dp live area of 24

/* ---------- what to write: [file under apps-export, svg, width, height, opaque] ---------- */
const jobs = [];
const icon = (file, spec, size, opaque) => jobs.push([file, tile({ ...spec, size }), size, size, opaque]);

const res = 'mobile/android/app/src/main/res';
for (const [dpi, d] of Object.entries({ mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 })) {
  icon(`${res}/mipmap-${dpi}/ic_launcher.png`, ROUNDED, 48 * d, false); // API 21-25 launchers
  icon(`${res}/mipmap-${dpi}/ic_launcher_foreground.png`, FOREGROUND, 108 * d, false);
  icon(`${res}/mipmap-${dpi}/ic_launcher_monochrome.png`, MONOCHROME, 108 * d, false);
  icon(`${res}/drawable-${dpi}/ic_stat_canary.png`, STATUS_BAR, 24 * d, false);
}

// Every entry of Flutter's AppIcon.appiconset/Contents.json: point size, scales.
const ios = 'mobile/ios/Runner/Assets.xcassets/AppIcon.appiconset';
for (const [pt, scales] of [[20, [1, 2, 3]], [29, [1, 2, 3]], [40, [1, 2, 3]], [60, [2, 3]], [76, [1, 2]], [83.5, [2]], [1024, [1]]])
  for (const s of scales) icon(`${ios}/Icon-App-${pt}x${pt}@${s}x.png`, ICON, pt * s, true);

icon('mobile/web/favicon.png', { ...ROUNDED, scale: 0.84 }, 32, false); // as the kit's favicon-32
icon('mobile/web/icons/Icon-192.png', ROUNDED, 192, false);
icon('mobile/web/icons/Icon-512.png', ROUNDED, 512, false);
icon('mobile/web/icons/Icon-maskable-192.png', MASKABLE, 192, true);
icon('mobile/web/icons/Icon-maskable-512.png', MASKABLE, 512, true);

// In-app logo for Flutter (no SVG package there): the kit SVGs at 1x/2x/3x resolution variants.
for (const [name, height] of [['mark', 24], ['lockup', 48]])
  for (const tone of ['light', 'dark']) {
    const text = fs.readFileSync(path.join(brand, `${name}-${tone}.svg`), 'utf8');
    const [, , vw, vh] = text.match(/viewBox="([^"]+)"/)[1].split(' ').map(Number);
    for (const s of [1, 2, 3]) {
      const h = height * s, w = Math.ceil((h * vw) / vh);
      jobs.push([`mobile/assets/brand/${s === 1 ? '' : `${s}.0x/`}${name}-${tone}.png`, text.replace('<svg ', `<svg width="${w}" height="${h}" `), w, h, false]);
    }
  }

// The operator dashboard takes the kit's web files as they are.
const copies = [
  ['favicon.svg', 'dashboard/public/favicon.svg'],
  ['ico/favicon.ico', 'dashboard/public/favicon.ico'],
  ['png/apple-touch-icon.png', 'dashboard/public/apple-touch-icon.png'],
  ['png/icon-192.png', 'dashboard/public/icon-192.png'],
  ['png/icon-512.png', 'dashboard/public/icon-512.png'],
  ['png/maskable-512.png', 'dashboard/public/maskable-512.png'],
];

// Self-check: these compositions must reproduce the kit's own files byte for byte.
const kitCheck = [
  ['png/app-icon-1024.png', ICON, 1024, true],
  ['png/app-icon-1024-foreground.png', FOREGROUND, 1024, false],
  ['png/icon-192.png', ROUNDED, 192, false],
  ['png/maskable-512.png', MASKABLE, 512, true],
  ['png/favicon-32.png', { ...ROUNDED, scale: 0.84 }, 32, false],
  ['png/favicon-16.png', { ...ROUNDED, scale: 0.86 }, 16, false],
];

/* ---------- PNG encoding and rendering (as build.mjs) ---------- */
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
async function render(page, svgText, w, h) {
  const b64 = await page.evaluate(async ([src, w, h]) => {
    const img = new Image();
    img.src = 'data:image/svg+xml;base64,' + btoa(src);
    await img.decode();
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0, w, h);
    const px = ctx.getImageData(0, 0, w, h).data;
    let s = '';
    for (let i = 0; i < px.length; i += 0x8000) s += String.fromCharCode(...px.subarray(i, i + 0x8000));
    return btoa(s);
  }, [svgText, w, h]);
  return Buffer.from(b64, 'base64');
}

/* ---------- write ---------- */
const { chromium } = await import(path.join(PW, 'index.mjs'));
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage();
for (const [file, spec, size, opaque] of kitCheck) {
  const png = encodePng(size, size, await render(page, tile({ ...spec, size }), size, size), opaque);
  if (!png.equals(fs.readFileSync(path.join(brand, file)))) throw new Error(`composition drifted from the kit: ${file}`);
}
for (const app of ['mobile', 'dashboard']) fs.rmSync(path.join(out, app), { recursive: true, force: true }); // keeps contact-sheets/
for (const [file, text, w, h, opaque] of jobs) {
  fs.mkdirSync(path.dirname(path.join(out, file)), { recursive: true });
  fs.writeFileSync(path.join(out, file), encodePng(w, h, await render(page, text, w, h), opaque));
}
await browser.close();
for (const [from, to] of copies) {
  fs.mkdirSync(path.dirname(path.join(out, to)), { recursive: true });
  fs.copyFileSync(path.join(brand, from), path.join(out, to));
}
console.log('kit self-check passed;', jobs.length, 'PNGs rendered,', copies.length, 'kit files copied to', out);
