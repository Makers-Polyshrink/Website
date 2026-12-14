// Pack shapes and the shrink-sleeve morph. Shared by the build (static SVG) and the browser (animation).
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const smoother = (t) => t * t * t * (t * (t * 6 - 15) + 10);
const corner = (R, c, y) => (y >= c ? R : R - c + Math.sqrt(Math.max(0, c * c - (c - y) * (c - y))));
// a closure with rounded top edge
const capFn = (R, y1, c) => (y) => corner(R, c, y1 - y);
const f1 = (n) => (Math.round(n * 10) / 10).toString();

const hourglass = (y) => {
  if (y < 0.7) return corner(3.25, 0.7, y);
  if (y < 14.6) return 3.25 - 0.62 * Math.exp(-(((y - 8.2) / 3.6) ** 2));
  if (y < 16.9) return lerp(3.25, 1.25, sstep(14.6, 16.9, y));
  return 1.25;
};
const jarBody = (y) => {
  if (y < 0.6) return corner(4.3, 0.6, y);
  if (y < 7.9) return 4.3;
  if (y < 8.9) return lerp(4.3, 3.85, sstep(7.9, 8.9, y));
  return 3.85;
};
const jarLid = capFn(4.12, 10.6, 0.35);
const pet = (y) => {
  if (y < 0.7) return corner(3.6, 0.7, y);
  if (y < 15.4) return 3.6 - 0.32 * Math.exp(-(((y - 8.6) / 3.4) ** 2));
  if (y < 20.6) return lerp(3.6, 1.38, sstep(15.4, 20.6, y));
  return 1.38;
};
const pharma = (y) => {
  if (y < 0.5) return corner(2.9, 0.5, y);
  if (y < 8.4) return 2.9;
  if (y < 10.4) return lerp(2.9, 1.3, sstep(8.4, 10.4, y));
  return 1.3;
};
const pharmaCap = capFn(1.55, 13.1, 0.3);
const can = (H) => (y) => Math.min(corner(2.3, 0.3, y), corner(2.3, 0.3, H - y));

// parts: [class, radius fn, y0, y1]; sleeve: [radius fn, y0, y1, options]
export const SHAPES = {
  hourglass: { h: 19.3, r: 3.25, parts: [['body', hourglass, 0, 17.4], ['cap', capFn(1.6, 19.3, 0.4), 17.0, 19.3]], sleeve: [hourglass, 0.5, 16.2] },
  jar: { h: 10.6, r: 4.3, parts: [['body', jarBody, 0, 9.0], ['cap', jarLid, 8.8, 10.6]], sleeve: [(y) => (y > 8.8 ? Math.max(jarLid(y), 0) : jarBody(y)), 0.45, 10.3, { win: 0.2 }] },
  pet: { h: 23.3, r: 3.6, parts: [['body', pet, 0, 22.0], ['cap', capFn(1.56, 23.3, 0.35), 21.45, 23.3]], sleeve: [pet, 1.1, 18.5] },
  pharma: { h: 13.1, r: 2.9, parts: [['body', pharma, 0, 11.2], ['cap', pharmaCap, 10.9, 13.1]], sleeve: [(y) => (y > 10.9 ? pharmaCap(y) : pharma(y)), 0.35, 12.75, { win: 0.22 }] },
  capacitor: { h: 10.4, r: 2.3, pins: [8.4, 10.4, 0.78, 0.17], parts: [['cap', can(8.4), 0, 8.4]], sleeve: [can(8.4), 0, 8.4, { ease: 1.12, md: 1.0, eps: 0.07, win: 0.05 }] },
};

// film bridges small grooves: local maximum of the pack radius, softened
function envelope(fn, y0, y1, n, eps, win) {
  const ys = [], rs = [];
  for (let i = 0; i <= n; i++) {
    const y = lerp(y0, y1, i / n); let m = 0;
    for (let d = -win; d <= win + 1e-6; d += win / 4) m = Math.max(m, fn(clamp(y + d, y0, y1)));
    ys.push(y); rs.push(m + eps);
  }
  for (let p = 0; p < 3; p++) for (let i = 1; i < n; i++) rs[i] = Math.max(fn(ys[i]) + eps, (rs[i - 1] + rs[i] * 2 + rs[i + 1]) / 4);
  return [rs, ys];
}

// Precompute a sleeve for a shape. Returns at(T) -> [radii, heights] for T in 0 (loose tube) .. 1 (shrunk to fit).
export function sleeve(shape, n = 72) {
  const [fn, y0, y1, o = {}] = shape.sleeve;
  const { ease = 1.07, md = 1.03, eps = 0.05, win = 0.3, spread = 0.45 } = o;
  const [tr, ty] = envelope(fn, y0, y1, n, eps, win);
  const s = [0]; let maxR = 0;
  for (let i = 0; i <= n; i++) { if (i) s[i] = s[i - 1] + Math.hypot(tr[i] - tr[i - 1], ty[i] - ty[i - 1]); maxR = Math.max(maxR, tr[i]); }
  const total = s[n], looseR = maxR * ease, base = Math.max(0.12, y0 - 0.25);
  const r = new Array(n + 1), y = new Array(n + 1);
  return {
    n, looseR,
    at(T) {
      const front = T * (1 + spread);
      for (let i = 0; i <= n; i++) {
        const t = smoother(clamp((front - s[i] / total) / spread));
        r[i] = lerp(looseR, tr[i], t); y[i] = lerp(base + s[i] * md, ty[i], t);
      }
      return [r, y];
    },
  };
}

// closed outline of a radially symmetric profile, in SVG user units
export function outline(rs, ys, cx, fy, k) {
  let a = '', b = '';
  for (let i = 0; i < rs.length; i++) {
    const Y = f1(fy - ys[i] * k), w = rs[i] * k;
    a += (i ? 'L' : 'M') + f1(cx - w) + ' ' + Y;
    b = 'L' + f1(cx + w) + ' ' + Y + b;
  }
  return a + b + 'Z';
}
export function partPath(fn, y0, y1, cx, fy, k, step = 0.12) {
  const rs = [], ys = [];
  const n = Math.max(2, Math.round((y1 - y0) / step));
  for (let i = 0; i <= n; i++) { const y = lerp(y0, y1, i / n); ys.push(y); rs.push(fn(y)); }
  return outline(rs, ys, cx, fy, k);
}
export function sleevePath(sl, T, cx, fy, k) { const [r, y] = sl.at(T); return outline(r, y, cx, fy, k); }

// hero line-up: [shape, centre x, scale (px per unit), film colour, x shift on narrow screens]
// On narrow screens the packs close up (CSS translates each group by its shift) and the SVG is
// enlarged so that only the NARROW window is in view: all five packs stay visible on a phone.
export const STAGE = { w: 1200, top: 62, h: 452, floor: 398 };
export const NARROW = { x0: 290, x1: 910, query: '(max-width: 980px)' };
export const LINEUP = [
  ['hourglass', 196, 13.4, 'green', 162],
  ['jar', 398, 13.4, 'yellow', 89],
  ['pet', 604, 13.4, 'blue', 17],
  ['pharma', 806, 14.6, 'red', -67],
  ['capacitor', 1000, 16.6, 'clear', -152],
];
