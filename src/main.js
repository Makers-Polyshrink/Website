import { SHAPES, LINEUP, STAGE, NARROW, sleeve, sleevePath, clamp, lerp } from './packs.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
document.documentElement.classList.add('js');
$('#year').textContent = new Date().getFullYear();

/* ---------- nav ---------- */
const toggle = $('#nav-toggle'), links = $('#nav-links');
const setMenu = (open) => { links.classList.toggle('open', open); toggle.setAttribute('aria-expanded', open); };
toggle.addEventListener('click', () => setMenu(!links.classList.contains('open')));
links.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
document.addEventListener('click', (e) => { if (!e.target.closest('#nav')) setMenu(false); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

// the floating WhatsApp button steps aside once the quote form (with its own send buttons) is on screen...
const fab = $('.fab'), contact = $('#contact'), heroCta = $('.cta-row');
if (fab && contact && 'IntersectionObserver' in window) {
  // ...and stays out of the way while the hero's own buttons are in view
  const seen = new Map();
  const io = new IntersectionObserver((es) => { es.forEach((e) => seen.set(e.target, e.isIntersecting)); fab.classList.toggle('away', [...seen.values()].some(Boolean)); });
  io.observe(heroCta);
  new IntersectionObserver(([e]) => { seen.set(contact, e.isIntersecting); fab.classList.toggle('away', [...seen.values()].some(Boolean)); }, { rootMargin: '0px 0px -25% 0px' }).observe(contact);
}

/* ---------- reveal on scroll ---------- */
const reveals = $$('[data-reveal]');
if (reduce || !('IntersectionObserver' in window)) reveals.forEach((el) => el.classList.add('in'));
else {
  const io = new IntersectionObserver((entries) => {
    let i = 0;
    entries.forEach((e) => { if (e.isIntersecting) { e.target.style.setProperty('--d', i++ * 70 + 'ms'); e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -8% 0px' });
  reveals.forEach((el) => io.observe(el));
}

/* ---------- card spotlight (one write per frame, only on devices that hover) ---------- */
if (matchMedia('(hover: hover)').matches) {
  let ev = null, queued = false;
  document.addEventListener('pointermove', (e) => {
    ev = e;
    if (queued) return; queued = true;
    requestAnimationFrame(() => {
      queued = false;
      const card = ev.target.closest && ev.target.closest('.card');
      if (!card) return;
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', ev.clientX - r.left + 'px');
      card.style.setProperty('--my', ev.clientY - r.top + 'px');
    });
  }, { passive: true });
}

/* ---------- hero: sleeves loosen, then a band of heat crosses and each one shrinks to fit ---------- */
(function hero() {
  const stage = $('#stage'), beam = $('#beam'), btn = $('#replay');
  if (!stage || !beam) return;
  if (reduce) { btn.hidden = true; return; }
  const narrow = matchMedia(NARROW.query);
  const packs = LINEUP.map(([name, cx, k, , mx]) => ({ el: $('#sl-' + name), sl: sleeve(SHAPES[name], 56), cx, mx, k, R: SHAPES[name].r * k, T: 1 }));
  const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
  const setT = (p, T) => { if (T !== p.T) { p.T = T; p.el.setAttribute('d', sleevePath(p.sl, T, p.cx, STAGE.floor, p.k)); } };
  const LOOSEN = 650;
  let raf = 0, t0 = 0, from = 0, to = STAGE.w, shift = 0, sweep = 3600;
  function frame(now) {
    const t = now - t0;
    if (t < LOOSEN) {
      const T = 1 - ease(t / LOOSEN);
      packs.forEach((p) => setT(p, T));
    } else {
      const q = clamp((t - LOOSEN) / sweep), x = lerp(from - 160, to + 160, ease(q));
      packs.forEach((p) => setT(p, clamp((x - (p.cx + p.mx * shift - p.R - 70)) / (p.R * 2 + 230))));
      beam.setAttribute('transform', `translate(${x.toFixed(1)} 0)`);
      beam.setAttribute('opacity', Math.min(1, Math.sin(Math.PI * q) * 2.2).toFixed(2));
      if (q >= 1) { raf = 0; beam.setAttribute('opacity', 0); return; }
    }
    raf = requestAnimationFrame(frame);
  }
  const play = () => {
    if (raf) cancelAnimationFrame(raf);
    // on narrow screens the packs sit closer together and only part of the stage is in view
    shift = narrow.matches ? 1 : 0; from = shift ? NARROW.x0 : 0; to = shift ? NARROW.x1 : STAGE.w; sweep = shift ? 2700 : 3600;
    t0 = performance.now(); raf = requestAnimationFrame(frame);
  };
  btn.addEventListener('click', play);
  // first run: once the line-up is on screen and the page has settled
  const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); setTimeout(play, 700); } }, { threshold: 0.5 });
  io.observe(stage);
})();

/* ---------- sleeve sizer ---------- */
(function sizer() {
  const maxR = $('#sz-max'), maxN = $('#sz-max-n'), minR = $('#sz-min'), minN = $('#sz-min-n'), svg = $('#sz-svg');
  if (!svg) return;
  const lfEl = $('#sz-lf'), shEl = $('#sz-sh'), vEl = $('#sz-verdict'), nEl = $('#sz-note');
  const SLIP = 5; // mm added to the circumference so the sleeve slides over the pack
  let last = {};
  function draw(D, d, state) {
    const cx = 150, floor = 292, bw = 78, nw = Math.max(9, (bw * d) / D), top = 40;
    const hw = (y) => { // half-width of the pack at height y
      if (y >= 150) return y > floor - 10 ? bw - (10 - Math.sqrt(100 - (y - (floor - 10)) ** 2)) : bw;
      if (y >= 96) { const t = (y - 96) / 54; return nw + (bw - nw) * t * t * (3 - 2 * t); }
      return nw;
    };
    const side = (y0, y1, pad) => { let a = '', b = ''; for (let y = y0; y <= y1; y += 3) { const w = hw(y) + pad; a += (a ? 'L' : 'M') + (cx - w).toFixed(1) + ' ' + y; b = 'L' + (cx + w).toFixed(1) + ' ' + y + b; } return a + b + 'Z'; };
    const col = state === 'ok' ? 'green' : state === 'high' ? 'yellow' : 'red';
    const tint = { green: '#9FEBCD', yellow: '#FFE0A1', red: '#FFB9AF' }[col];
    const lw = bw * 1.07;
    svg.innerHTML =
      `<path class="pk-body" d="${side(top + 8, floor, 0)}"/>`
      + `<rect class="pk-cap" x="${cx - nw - 3}" y="${top - 12}" width="${nw * 2 + 6}" height="24" rx="4"/>`
      + `<rect class="pk-film pk-dash" x="${cx - lw}" y="64" width="${lw * 2}" height="${floor - 70}" rx="2" fill="none" stroke="rgba(255,255,255,.55)"/>`
      + `<path class="pk-film" fill="url(#g-${col})" stroke="${tint}" d="${side(70, floor - 6, 2)}"/>`
      + `<path class="dim" d="M${cx - bw} ${floor + 12}v8m0-4h${bw * 2}m0-4v8"/><text x="${cx}" y="${floor + 32}" text-anchor="middle">Ø ${D} mm</text>`
      + `<path class="dim" d="M${cx + nw + 6} 82h${Math.max(10, lw - nw + 6)}"/><text x="${cx + lw + 14}" y="86">Ø ${d}</text>`;
  }
  function calc(from) {
    let D = clamp(+(from === 'n' ? maxN.value : maxR.value) || 8, 8, 380);
    let d = clamp(+(from === 'n' ? minN.value : minR.value) || 5, 5, 380);
    if (d > D) d = D;
    maxR.value = D; minR.value = d;
    if (from !== 'n') { maxN.value = D; minN.value = d; }
    const lf = Math.ceil((Math.PI * D + SLIP) / 2), need = Math.max(0, (1 - (Math.PI * d) / (2 * lf)) * 100);
    let s, v, n;
    if (lf < 20 || lf > 600) { s = 'no'; v = 'Outside our 20–600 mm range'; n = 'Send us the pack anyway. There may be another way to sleeve it.'; }
    else if (need <= 45) { s = 'ok'; v = 'Standard grade fits'; n = 'Our standard film shrinks 42–45% across the width.'; }
    else if (need <= 62) { s = 'high'; v = 'High-shrink grade fits'; n = 'Needs our printed-label grade, which shrinks 50–62%.'; }
    else { s = 'no'; v = 'Too steep for one sleeve'; n = 'This contour needs more than 62% shrink. Talk to us about a special-purpose sleeve.'; }
    lfEl.textContent = lf + ' mm'; shEl.textContent = Math.round(need) + '%';
    vEl.textContent = v; vEl.dataset.s = s; nEl.textContent = n;
    draw(D, d, s);
    last = { D, d, lf, need: Math.round(need), v };
  }
  [maxR, minR].forEach((el) => el.addEventListener('input', () => calc('r')));
  [maxN, minN].forEach((el) => { el.addEventListener('change', () => { calc('n'); maxN.value = last.D; minN.value = last.d; }); });
  $('#sizer-form').addEventListener('submit', (e) => e.preventDefault());
  $('#sz-send').addEventListener('click', () => {
    $('#q-width').value = last.lf;
    const notes = $('#q-notes'), line = `Pack: widest Ø ${last.D} mm, narrowest Ø ${last.d} mm (about ${last.need}% shrink needed).`;
    if (!notes.value.includes('widest Ø')) notes.value = notes.value ? notes.value + '\n' + line : line;
    syncQuote();
  });
  calc('r');
})();

/* ---------- quote form: compose the enquiry, send through WhatsApp or email ---------- */
const form = $('#quote'), wa = $('#send-wa'), mail = $('#send-mail'), hint = $('#send-hint');
function message() {
  const lines = ['Quote request for Makers Polyshrink'];
  $$('[data-k]', form).forEach((el) => { const v = el.value.trim(); if (v) lines.push(el.dataset.k + ': ' + v); });
  return lines.join('\n');
}
function syncQuote() {
  const m = message();
  wa.href = 'https://wa.me/919377011243?text=' + encodeURIComponent(m);
  mail.href = 'mailto:makerspolyshrink@gmail.com?subject=' + encodeURIComponent('Quote request: shrink sleeves') + '&body=' + encodeURIComponent(m);
}
form.addEventListener('input', syncQuote);
form.addEventListener('submit', (e) => e.preventDefault());
$('#send-copy').addEventListener('click', () => {
  (navigator.clipboard ? navigator.clipboard.writeText(message()) : Promise.reject()).then(
    () => { hint.textContent = 'Copied. Paste it into WhatsApp (+91 93770 11243) or an email to makerspolyshrink@gmail.com.'; },
    () => { hint.textContent = 'Could not copy here. Use the WhatsApp or email button instead.'; });
});
$$('[data-product]').forEach((a) => a.addEventListener('click', () => { $('#q-product').value = a.dataset.product; syncQuote(); }));
syncQuote();
