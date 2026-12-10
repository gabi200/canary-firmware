// Canary logo geometry. One source for every file in brand/ and for website/components/ui/Logo.tsx.
//
// Units: 1 unit = 1 px of the 2720x1530 source render, shifted by (-250, -380).
// The shield is built, not traced: a roof polyline, a chimney, and two walls made of a
// vertical line, a circular arc and a 30-degree line to the tip, all at one stroke weight.
// The bird is hand-fitted to the source (few Bezier nodes, true lines for the wing and tail edges).
// Where the bird crosses the shield, the shield is cut back so a clear gap of GAP units
// runs around the bird; the same gap separates the wing from the head.

// Bird, two pieces: wing + tail, then head + chest. The head piece's inner edge is the
// wing piece's edge offset by 33 units (the GAP), so the slit is even along its length.
export const BIRD = [
  'M72.5 83.2C35.6 229.6 105.8 375.4 242.5 438L28.5 691.3C153.5 727.7 173.2 640.1 231.2 560C411.2 547.5 422.2 384.1 352 323.7Z',
  'M450.5 227.4C410.8 233.8 392.2 265.6 367.1 293.2C458.1 367.5 438.6 513.2 334.3 566C429 547.6 492.1 482.6 506 387.4C512.1 345.7 524.6 315.7 569.6 304.9L581.7 300.5C569.7 286.4 555.3 282.7 541.2 273.8C524.2 238.2 488.9 221.2 450.5 227.4Z',
];

// Fills the slit between the two bird pieces (built from their facing edges), for 16 px renders only.
export const BIRD_SLIT = 'M352 323.7L367.1 293.2C458.1 367.5 438.6 513.2 334.3 566L231.2 560C411.2 547.5 422.2 384.1 352 323.7Z';

// "CANARY" in Montserrat (SIL OFL 1.1), outlined. Weight interpolated 31% from SemiBold to Bold
// (about 631) so the stems are 42 units, the same as the shield stroke. 300-unit size,
// +10.1 tracking (0.034 em), baseline 490, cap height 210. No font is needed to render it.
export const WORDMARK =
  'M937.7 493.2Q905.8 493.2 880 479.2Q854.3 465.3 839.6 440.6Q825 416 825 385L825 385Q825 354 839.7 329.4Q854.5 304.7 880.2 290.8Q906 276.8 938 276.8L938 276.8Q964.2 276.8 985.8 286Q1007.3 295.2 1022.1 312.6L1022.1 312.6L995 337.9Q972.7 313.3 940 313.3L940 313.3Q919 313.3 902.5 322.4Q885.9 331.6 876.7 347.9Q867.4 364.3 867.4 385L867.4 385Q867.4 405.7 876.7 422.1Q885.9 438.4 902.5 447.6Q919 456.7 940 456.7L940 456.7Q972.7 456.7 995 431.8L995 431.8L1022.1 457.3Q1007.3 474.8 985.6 484Q963.9 493.2 937.7 493.2L937.7 493.2ZM1220.9 490L1200.6 442.5L1098 442.5L1077.9 490L1034.7 490L1129 280L1170.4 280L1264.9 490L1220.9 490ZM1111.9 410L1187 410L1149.4 321.7L1111.9 410ZM1447 280L1488.6 280L1488.6 490L1454.1 490L1341.8 352.4L1341.8 490L1300.2 490L1300.2 280L1334.8 280L1447 417.6L1447 280ZM1710.2 490L1689.9 442.5L1587.3 442.5L1567.2 490L1524 490L1618.2 280L1659.6 280L1754.2 490L1710.2 490ZM1601.2 410L1676.3 410L1638.6 321.7L1601.2 410ZM1970.9 490L1925.7 490L1883.6 429.4Q1881.3 429.6 1877.2 429.6L1877.2 429.6L1831.4 429.6L1831.4 490L1789.4 490L1789.4 280L1877.2 280Q1904.7 280 1925.1 289.1Q1945.4 298.2 1956.3 315.1Q1967.2 332 1967.2 355.2L1967.2 355.2Q1967.2 378.8 1955.8 395.8Q1944.3 412.9 1923 421.5L1923 421.5L1970.9 490ZM1924.8 355.2Q1924.8 335.8 1912.2 325.4Q1899.5 315.1 1875.2 315.1L1875.2 315.1L1831.4 315.1L1831.4 395.5L1875.2 395.5Q1899.5 395.5 1912.2 385Q1924.8 374.4 1924.8 355.2L1924.8 355.2ZM2192 280L2110 415.8L2110 490L2068 490L2068 416L1985.9 280L2030.7 280L2090.5 379.5L2150.7 280L2192 280Z';

// Full-size shield. All values in source units.
export const SHIELD = {
  w: 42, // stroke weight of roof and walls
  gap: 33, // clearance around the bird
  axis: 375, // symmetry axis
  apex: 46.8, // roof centreline apex y
  pitch: 0.63, // roof rise/run (32.2 degrees)
  eave: 728.8, // roof centreline end x (right side; the left eave sits behind the wing)
  chimney: [548, 622, 82], // x0, x1, top y
  wall: { x: 658, cy: 311, r: 434 }, // wall centreline: vertical at x, arc of radius r from y = cy
  tipAngle: 30, // walls meet the axis at 30 degrees below horizontal
  fragment: true, // keep the piece of the left wall seen between wing and tail
};

// Small-size variant for favicons and app icons: heavier strokes, a wider gap, no left fragment.
export const SHIELD_SMALL = { ...SHIELD, w: 90, gap: 60, eave: 750, fragment: false, chimney: [532, 640, 40] };

/* ---------- geometry helpers ---------- */
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const mul = (a, s) => [a[0] * s, a[1] * s];
const len = (a) => Math.hypot(a[0], a[1]);
const lerp = (a, b, t) => add(a, mul(sub(b, a), t));
const L = (p0, p1) => [p0, lerp(p0, p1, 1 / 3), lerp(p0, p1, 2 / 3), p1]; // lines as cubics: one segment type
const at = (c, t) => lerp(lerp(lerp(c[0], c[1], t), lerp(c[1], c[2], t), t), lerp(lerp(c[1], c[2], t), lerp(c[2], c[3], t), t), t);
function split(c, t) {
  const a = lerp(c[0], c[1], t), b = lerp(c[1], c[2], t), d = lerp(c[2], c[3], t), e = lerp(a, b, t), f = lerp(b, d, t), m = lerp(e, f, t);
  return [[c[0], a, e, m], [m, f, d, c[3]]];
}
const isLine = (c) => {
  const d = sub(c[3], c[0]), l = len(d) || 1, off = (p) => Math.abs((p[0] - c[0][0]) * d[1] - (p[1] - c[0][1]) * d[0]) / l;
  return off(c[1]) < 1e-6 && off(c[2]) < 1e-6;
};
function arc(c, r, a0, a1) {
  const k = (4 / 3) * Math.tan((a1 - a0) / 4), p = (a) => add(c, mul([Math.cos(a), Math.sin(a)], r)), tan = (a) => [-Math.sin(a), Math.cos(a)];
  return [p(a0), add(p(a0), mul(tan(a0), k * r)), sub(p(a1), mul(tan(a1), k * r)), p(a1)];
}

// Dense samples of a closed path made of M/C/L/Q/Z commands (absolute), for the distance field.
function sampleSvg(d) {
  const t = d.match(/[MCLQZ]|-?\d*\.?\d+/g), loops = [];
  let i = 0, cmd, pt, loop;
  const n = () => +t[i++];
  while (i < t.length) {
    if (/[MCLQZ]/.test(t[i])) cmd = t[i++];
    if (cmd === 'M') { pt = [n(), n()]; loop = [pt]; loops.push(loop); cmd = 'L'; }
    else if (cmd === 'L') { const q = [n(), n()]; for (let s = 1; s <= 40; s++) loop.push(lerp(pt, q, s / 40)); pt = q; }
    else if (cmd === 'C') { const c = [pt, [n(), n()], [n(), n()], [n(), n()]]; for (let s = 1; s <= 80; s++) loop.push(at(c, s / 80)); pt = c[3]; }
    else if (cmd === 'Z') { cmd = null; }
    else throw new Error('unsupported path command ' + cmd);
  }
  return loops;
}
function distanceTo(loops) {
  return (p) => {
    let best = Infinity, inside = false;
    for (const lp of loops)
      for (let k = 0, j = lp.length - 1; k < lp.length; j = k++) {
        const a = lp[j], b = lp[k], ab = sub(b, a), tt = Math.max(0, Math.min(1, ((p[0] - a[0]) * ab[0] + (p[1] - a[1]) * ab[1]) / (ab[0] ** 2 + ab[1] ** 2 || 1)));
        best = Math.min(best, len(sub(p, add(a, mul(ab, tt)))));
        if (a[1] > p[1] !== b[1] > p[1] && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) inside = !inside;
      }
    return inside ? -best : best;
  };
}

/* ---------- shield ---------- */
// Outer and inner contours of the shield band, both clockwise, as lists of cubics.
function shieldLoops(s) {
  const h = s.w / 2, th = Math.atan(s.pitch), sec = 1 / Math.cos(th), ax = s.axis, mir = (p) => [2 * ax - p[0], p[1]];
  const yTop = (x) => s.apex - h * sec + Math.abs(x - ax) * s.pitch, yBot = (x) => s.apex + h * sec + Math.abs(x - ax) * s.pitch;
  const E = [s.eave, s.apex + (s.eave - ax) * s.pitch], nUp = [Math.sin(th), -Math.cos(th)];
  const tip = (r) => { // arc end at 60 deg and the line to the axis, for a wall offset of r from the centreline
    const a1 = ((90 - s.tipAngle) * Math.PI) / 180, R = s.wall.r + r, c = [s.wall.x - s.wall.r, s.wall.cy];
    const p = add(c, mul([Math.cos(a1), Math.sin(a1)], R)), dx = p[0] - ax;
    return { arc: arc(c, R, 0, a1), end: [ax, p[1] + dx * Math.tan((s.tipAngle * Math.PI) / 180)] };
  };
  const side = (r, top) => { // right wall from roof to tip, offset r
    const x = s.wall.x + r, t = tip(r);
    return [L(top, [x, s.wall.cy]), t.arc, L(t.arc[3], t.end)];
  };
  const mirrorBack = (segs) => segs.slice().reverse().map((c) => c.slice().reverse().map(mir));
  const [cx0, cx1, cy] = s.chimney;
  const outerRight = [
    L([ax, yTop(ax)], [cx0, yTop(cx0)]), L([cx0, yTop(cx0)], [cx0, cy]), L([cx0, cy], [cx1, cy]), L([cx1, cy], [cx1, yTop(cx1)]),
    L([cx1, yTop(cx1)], add(E, mul(nUp, h))), L(add(E, mul(nUp, h)), sub(E, mul(nUp, h))),
    L(sub(E, mul(nUp, h)), [s.wall.x + h, yBot(s.wall.x + h)]),
    ...side(h, [s.wall.x + h, yBot(s.wall.x + h)]),
  ];
  const outerLeftUp = mirrorBack([
    L([ax, yTop(ax)], add(E, mul(nUp, h))), L(add(E, mul(nUp, h)), sub(E, mul(nUp, h))),
    L(sub(E, mul(nUp, h)), [s.wall.x + h, yBot(s.wall.x + h)]), ...side(h, [s.wall.x + h, yBot(s.wall.x + h)]),
  ]);
  const innerRight = [L([ax, yBot(ax)], [s.wall.x - h, yBot(s.wall.x - h)]), ...side(-h, [s.wall.x - h, yBot(s.wall.x - h)])];
  return { outer: [...outerRight, ...outerLeftUp], inner: [...innerRight, ...mirrorBack(innerRight)] };
}

// Points where a contour enters or leaves the bird's clearance zone.
function crossings(loop, f) {
  const out = [];
  loop.forEach((c, si) => {
    const N = 200;
    let prev = f(at(c, 0));
    for (let k = 1; k <= N; k++) {
      const cur = f(at(c, k / N));
      if (prev < 0 !== cur < 0) {
        let lo = (k - 1) / N, hi = k / N;
        for (let it = 0; it < 40; it++) { const mid = (lo + hi) / 2; if (f(at(c, mid)) < 0 === prev < 0) lo = mid; else hi = mid; }
        out.push({ si, t: (lo + hi) / 2, p: at(c, (lo + hi) / 2), entering: cur < 0 });
      }
      prev = cur;
    }
  });
  return out;
}
// Sub-path of a closed loop from crossing a to crossing b, going forward.
function slice(loop, a, b) {
  const segs = [];
  if (a.si === b.si && a.t < b.t) return [split(split(loop[a.si], a.t)[1], (b.t - a.t) / (1 - a.t))[0]];
  segs.push(split(loop[a.si], a.t)[1]);
  for (let i = (a.si + 1) % loop.length; i !== b.si; i = (i + 1) % loop.length) segs.push(loop[i]);
  segs.push(split(loop[b.si], b.t)[0]);
  return segs;
}
const reverse = (segs) => segs.slice().reverse().map((c) => c.slice().reverse());

// Cut joining an outer and an inner crossing: follows the clearance line, which is
// straight where the bird edge is straight and gently bowed where it curves.
function cut(p0, p1, f) {
  const m = lerp(p0, p1, 0.5), d = sub(p1, p0), n = mul([-d[1], d[0]], 1 / len(d));
  let lo = -20, hi = 20; // f(m + n*s) = 0, f increases away from the bird
  const g = (s) => f(add(m, mul(n, s)));
  const dir = g(hi) > g(lo) ? 1 : -1;
  for (let it = 0; it < 50; it++) { const mid = (lo + hi) / 2; if (g(mid) * dir > 0) hi = mid; else lo = mid; }
  const q = add(m, mul(n, (lo + hi) / 2));
  if (len(sub(q, m)) < 0.25) return L(p0, p1);
  const ctrl = sub(mul(q, 2), m); // quadratic through q, as a cubic
  return [p0, lerp(p0, ctrl, 2 / 3), lerp(p1, ctrl, 2 / 3), p1];
}

export function shieldPieces(s = SHIELD) {
  const { outer, inner } = shieldLoops(s);
  const bird = distanceTo(BIRD.flatMap(sampleSvg));
  const f = (p) => bird(p) - s.gap;
  const co = crossings(outer, f), ci = crossings(inner, f);
  const pair = (x) => ci.reduce((best, y) => (len(sub(y.p, x.p)) < len(sub(best.p, x.p)) ? y : best));
  // Visible stretches of the outer contour run from a crossing that leaves the zone to the next one that enters it.
  const pieces = [];
  co.forEach((a, i) => {
    if (a.entering) return;
    const b = co[(i + 1) % co.length];
    const segs = slice(outer, a, b);
    const keepMain = segs.some((c) => c[0][0] > s.axis + 300); // passes the right eave
    const keepFragment = s.fragment && segs.every((c) => c[0][0] < s.axis && c[0][1] > s.wall.cy); // left wall, below the roof
    if (!keepMain && !keepFragment) return;
    const ia = pair(a), ib = pair(b);
    pieces.push([...segs, cut(b.p, ib.p, f), ...reverse(slice(inner, ia, ib)), cut(ia.p, a.p, f)]);
  });
  return pieces;
}

/* ---------- output ---------- */
const num = (v) => String(Math.round(v * 10) / 10);
export function toPath(segs) {
  let d = `M${num(segs[0][0][0])} ${num(segs[0][0][1])}`;
  for (const c of segs) d += isLine(c) ? `L${num(c[3][0])} ${num(c[3][1])}` : `C${c.slice(1).map((p) => `${num(p[0])} ${num(p[1])}`).join(' ')}`;
  return d + 'Z';
}

// Bounding boxes (exact enough for viewBoxes: sampled curves).
export function bbox(paths) {
  const pts = paths.flatMap((d) => sampleSvg(d.replace(/Q([^A-Z]+)/g, (m, a) => { // treat Q as its end point: glyph Q bulges stay within the glyph's on-curve extremes
    const n = a.trim().split(/[\s,]+/); return 'L' + n.slice(2).join(' ');
  })).flat());
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}
