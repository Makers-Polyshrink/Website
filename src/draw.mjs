// Build-time SVG: the hero line-up and the product drawings. Everything here ships as static markup.
import { SHAPES, LINEUP, STAGE, sleeve, sleevePath, partPath, outline, lerp, sstep } from './packs.js';

export const FILM = { blue: '#4F8CFF', red: '#FF5A45', green: '#22D391', yellow: '#FFC233', clear: '#CFEAFF' };
const TINT = { blue: '#C2D7FF', red: '#FFC6BD', green: '#B4F3DA', yellow: '#FFE9B5', clear: '#FFFFFF' };
const f1 = (n) => (Math.round(n * 10) / 10).toString();

// gradients shared by every drawing on the page (one hidden <svg> at the top of <body>)
export function defs() {
  const lg = (id, stops) => `<linearGradient id="${id}">${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</linearGradient>`;
  let s = lg('g-glass', [[0, '#fff', 0.05], [0.2, '#fff', 0.2], [0.36, '#fff', 0.06], [0.8, '#fff', 0.03], [1, '#fff', 0.13]]);
  s += lg('g-cap', [[0, '#fff', 0.12], [0.22, '#fff', 0.42], [0.4, '#fff', 0.16], [0.8, '#fff', 0.1], [1, '#fff', 0.26]]);
  for (const k of Object.keys(FILM)) {
    s += lg('g-' + k, [[0, FILM[k], 0.6], [0.17, TINT[k], 1], [0.33, FILM[k], 0.78], [0.72, FILM[k], 0.5], [1, FILM[k], 0.9]]);
    s += `<radialGradient id="p-${k}"><stop offset="0" stop-color="${FILM[k]}" stop-opacity=".75"/><stop offset=".5" stop-color="${FILM[k]}" stop-opacity=".22"/><stop offset="1" stop-color="${FILM[k]}" stop-opacity="0"/></radialGradient>`;
  }
  return s;
}

function pack(name, cx, fy, k, color, { T = 1, id = '', sleeveDef = null, dashed = false } = {}) {
  const sh = SHAPES[name] || name;
  let s = '';
  const step = 2.6 / k; // about one point every 2.6 px: smooth to the eye, small in the markup
  for (const [cls, fn, y0, y1] of sh.parts) s += `<path class="pk-${cls}" d="${partPath(fn, y0, y1, cx, fy, k, step)}"/>`;
  if (sh.pins) { const [y0, y1, off, w] = sh.pins; for (const sg of [-1, 1]) s += `<rect class="pk-cap" x="${f1(cx + sg * off * k - w * k)}" y="${f1(fy - y1 * k)}" width="${f1(w * 2 * k)}" height="${f1((y1 - y0) * k)}" rx="1"/>`; }
  const def = sleeveDef || sh.sleeve;
  const sl = sleeve({ sleeve: def }, Math.max(20, Math.min(72, Math.round(((def[2] - def[1]) * k) / 3))));
  s += `<path class="pk-film${dashed ? ' pk-dash' : ''}"${id ? ` id="${id}"` : ''} fill="url(#g-${color})" stroke="${TINT[color]}" d="${sleevePath(sl, T, cx, fy, k)}"/>`;
  return s;
}

/* ---------- hero ---------- */
export function stage() {
  const { w, h, top, floor } = STAGE;
  let pools = '', packs = '', caps = '';
  LINEUP.forEach(([name, cx, k, color]) => {
    const R = SHAPES[name].r * k;
    pools += `<ellipse cx="${cx}" cy="${floor + 3}" rx="${f1(R * 3)}" ry="26" fill="url(#p-${color})"/>`;
    caps += `<text x="${cx}" y="${floor + 30}" text-anchor="middle">${color[0].toUpperCase() + color.slice(1)}</text>`;
    packs += `<g>${pack(name, cx, floor, k, color, { id: 'sl-' + name })}</g>`;
  });
  return `<svg class="stage-svg" viewBox="0 ${top} ${w} ${h - top}" preserveAspectRatio="xMidYMax meet" role="img" aria-label="Five packs in a row: a bottle, a jar, a tall bottle, a medicine bottle and a capacitor, each wearing a coloured shrink sleeve that tightens to its shape">
<defs>
<linearGradient id="g-floor"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".4"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<linearGradient id="g-fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<mask id="m-refl" maskUnits="userSpaceOnUse" x="0" y="${floor}" width="${w}" height="${h - floor}"><rect x="0" y="${floor}" width="${w}" height="${h - floor}" fill="url(#g-fade)"/></mask>
<linearGradient id="g-beam"><stop offset="0" stop-color="#FF7A3D" stop-opacity="0"/><stop offset=".5" stop-color="#FF8A4A" stop-opacity=".34"/><stop offset="1" stop-color="#FF7A3D" stop-opacity="0"/></linearGradient>
<linearGradient id="g-core" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFD0A8" stop-opacity="0"/><stop offset=".3" stop-color="#FFD0A8" stop-opacity=".95"/><stop offset=".85" stop-color="#FFD0A8" stop-opacity=".95"/><stop offset="1" stop-color="#FFD0A8" stop-opacity="0"/></linearGradient>
</defs>
<g class="pools">${pools}</g>
<g id="lineup">${packs}</g>
<g mask="url(#m-refl)"><use href="#lineup" transform="matrix(1 0 0 -1 0 ${floor * 2 + 2})"/></g>
<rect x="40" y="${floor}" width="${w - 80}" height="1" fill="url(#g-floor)"/>
<g class="stage-caps">${caps}</g>
<g id="beam" opacity="0"><rect x="-110" y="10" width="220" height="${floor - 10}" fill="url(#g-beam)"/><rect x="-0.75" y="10" width="1.5" height="${floor - 10}" fill="url(#g-core)"/></g>
</svg>`;
}

/* ---------- product drawings (viewBox 360 x 210, floor at 182) ---------- */
const FY = 182;
const wrap = (inner, label) => `<svg class="illo" viewBox="0 0 360 210" role="img" aria-label="${label}"><rect x="30" y="${FY}" width="300" height="1" fill="#fff" opacity=".16"/>${inner}</svg>`;
const marks = (cx, y, wid, n = 3) => Array.from({ length: n }, (_, i) => `<rect class="pk-mark" x="${f1(cx - (wid * (1 - i * 0.22)) / 2)}" y="${f1(y + i * 7)}" width="${f1(wid * (1 - i * 0.22))}" height="2" rx="1"/>`).join('');

// open piece of tubing seen slightly from above
function tube(cx, w, hgt, color) {
  const rx = w / 2, ry = w * 0.15, top = FY - hgt;
  return `<path class="pk-film" fill="url(#g-${color})" stroke="${TINT[color]}" d="M${f1(cx - rx)} ${f1(top)}V${f1(FY - ry)}A${f1(rx)} ${f1(ry)} 0 0 0 ${f1(cx + rx)} ${f1(FY - ry)}V${f1(top)}A${f1(rx)} ${f1(ry)} 0 0 1 ${f1(cx - rx)} ${f1(top)}Z"/>`
    + `<ellipse class="pk-rim" cx="${cx}" cy="${f1(top)}" rx="${f1(rx)}" ry="${f1(ry)}" stroke="${TINT[color]}"/>`;
}
function roll(cx, w, hgt, color, tail = 0) {
  const rx = w / 2, ry = w * 0.17, top = FY - hgt - ry;
  let s = '';
  if (tail) s += `<path class="pk-film" fill="url(#g-${color})" stroke="${TINT[color]}" d="M${f1(cx + rx)} ${f1(top + 4)}C${f1(cx + rx + tail * 0.35)} ${f1(top + 10)} ${f1(cx + rx + tail * 0.55)} ${f1(FY - 22)} ${f1(cx + rx + tail)} ${f1(FY - 8)}L${f1(cx + rx + tail - 6)} ${FY}C${f1(cx + rx + tail * 0.5)} ${f1(FY - 6)} ${f1(cx + rx + tail * 0.2)} ${f1(FY - 4)} ${f1(cx + rx)} ${f1(FY - ry - 2)}Z"/>`;
  s += `<path class="pk-film" fill="url(#g-${color})" stroke="${TINT[color]}" d="M${f1(cx - rx)} ${f1(top)}V${f1(FY - ry)}A${f1(rx)} ${f1(ry)} 0 0 0 ${f1(cx + rx)} ${f1(FY - ry)}V${f1(top)}A${f1(rx)} ${f1(ry)} 0 0 1 ${f1(cx - rx)} ${f1(top)}Z"/>`;
  s += `<ellipse class="pk-top" cx="${cx}" cy="${f1(top)}" rx="${f1(rx)}" ry="${f1(ry)}" fill="url(#g-${color})" stroke="${TINT[color]}"/>`;
  for (const q of [0.82, 0.64]) s += `<ellipse class="pk-ring" cx="${cx}" cy="${f1(top)}" rx="${f1(rx * q)}" ry="${f1(ry * q)}" stroke="${TINT[color]}"/>`;
  s += `<ellipse class="pk-core" cx="${cx}" cy="${f1(top)}" rx="${f1(rx * 0.4)}" ry="${f1(ry * 0.4)}"/><ellipse class="pk-hole" cx="${cx}" cy="${f1(top)}" rx="${f1(rx * 0.27)}" ry="${f1(ry * 0.27)}"/>`;
  return s;
}

export const ILLO = {
  sleeves: () => {
    const c = 'blue';
    return wrap(pack('hourglass', 92, FY, 7.6, c) + pack('pet', 180, FY, 7.6, c) + pack('jar', 274, FY, 7.6, c)
      + marks(180, 86, 34) + marks(92, 104, 26, 2) + marks(274, 132, 40, 2), 'Three packs wearing shrink sleeves');
  },
  capseals: () => {
    const c = 'red', sh = SHAPES.pharma, k = 12.2, cx = 122;
    const band = [sh.sleeve[0], 9.7, 12.75, { win: 0.22, ease: 1.07 }];
    let s = '';
    for (const [cls, fn, y0, y1] of sh.parts) s += `<path class="pk-${cls}" d="${partPath(fn, y0, y1, cx, FY, k, 2.6 / k)}"/>`;
    const sl = sleeve({ sleeve: band }, 24);
    s += `<path class="pk-film" fill="url(#g-${c})" stroke="${TINT[c]}" d="${sleevePath(sl, 1, cx, FY, k)}"/>`;
    s += `<path class="pk-perf" d="M${f1(cx - 1.62 * k)} ${f1(FY - 10.95 * k)}H${f1(cx + 1.62 * k)}"/>`;
    return wrap(s + tube(232, 62, 40, c) + tube(298, 44, 30, c), 'A medicine bottle with a sealed cap beside two loose cap seal bands');
  },
  capacitors: () => {
    const c = 'green';
    return wrap(pack('capacitor', 104, FY, 13, c) + pack('capacitor', 188, FY, 9.6, c) + pack('capacitor', 256, FY, 7, c), 'Three capacitors in insulating sleeves');
  },
  bags: () => wrap(tube(98, 78, 132, 'yellow') + tube(190, 58, 96, 'yellow') + tube(264, 42, 62, 'yellow'), 'Three cut lengths of shrink tubing'),
  rolls: () => wrap(roll(128, 124, 84, 'blue', 96) + roll(288, 60, 52, 'blue'), 'Two rolls of shrink film, one unwinding'),
  special: () => {
    const c = 'red';
    const fn = (y) => {
      const base = 2.75 + 1.05 * Math.cos(((y - 2.9) / 10.2) * Math.PI * 2);
      const r = y > 13 ? lerp(base, 1.5, sstep(13, 14.6, y)) : base;
      return y < 0.6 ? Math.min(r, r - 0.6 + Math.sqrt(Math.max(0, 0.36 - (0.6 - y) ** 2))) : r;
    };
    const shape = { r: 3.8, parts: [['body', fn, 0, 15.2], ['cap', (y) => (y > 16.6 ? 1.55 - (y - 16.6) * 0.6 : 1.55), 14.9, 16.9]], sleeve: [fn, 0.4, 13.6, { ease: 1.06 }] };
    const arrow = `<path class="pk-arrow" d="M158 100h40m-9-8 9 8-9 8"/>`;
    return wrap(pack(shape, 102, FY, 8.6, c, { T: 0, dashed: true }) + arrow + pack(shape, 256, FY, 8.6, c), 'A contoured bottle with a loose sleeve, then the same sleeve shrunk tight to every curve');
  },
  polyolefin: () => {
    const c = 'clear';
    const x = 150, y = FY, w = 120, hgt = 70, dx = 44, dy = 26; // carton: front face + top + side
    const box = `<path class="pk-body" d="M${x} ${y - hgt}h${w}v${hgt}h${-w}Z"/><path class="pk-cap" d="M${x} ${y - hgt}l${dx} ${-dy}h${w}l${-dx} ${dy}Z"/><path class="pk-body" d="M${x + w} ${y - hgt}l${dx} ${-dy}v${hgt}l${-dx} ${dy}Z"/>`;
    const p = 5; // film sits just proud of the carton
    const film = `<path class="pk-film" fill="url(#g-${c})" stroke="${TINT[c]}" d="M${x - p} ${y - hgt - p + 2}l${dx + 2} ${-dy - 2}h${w + p}l${p} ${p}v${hgt}l${-dx - 2} ${dy + 4}h${-w - p}Z"/>`;
    const band = `<path class="pk-mark" style="opacity:.5" d="M${x} ${y - hgt * 0.62}h${w}l${dx} ${-dy}v10l${-dx} ${dy}h${-w}Z"/>`;
    return wrap(roll(74, 64, 92, c) + box + band + film, 'A roll of clear polyolefin film beside a carton wrapped in film');
  },
};
