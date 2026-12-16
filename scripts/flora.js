/* ════════════════════════════════════════
   FLORA — illustrated botanical lettering (flat, outline-free)
   "Ayushman" → slender pea vine weaving through the letters:
                pinnate leaves, tendrils, blooming pea flowers,
                pods, roots with N-fixing nodules
   "Mallick"  → rice tillers (mostly behind the letters) with
                drooping golden panicles
   Always   → leaves, flowers, pods and rice sway gently
   Hover    → only the parts near the cursor glow; glowing Rhizobia
              (Ayushman) / pollen sparks (Mallick) drift up from there
   Press / drag a plant part → it stretches toward the cursor; on release
              it is "plucked": bits fly to the cursor and swirl there,
              leaves flutter down, then everything fades
   Click the lettering → regrow
════════════════════════════════════════ */
(function initFlora() {
  const h1    = document.querySelector('.hero-name');
  const first = document.querySelector('.hero-name-first');
  const last  = document.querySelector('.hero-name-last');
  if (!h1 || !first || !last || !window.SVGElement) return;

  const NS = 'http://www.w3.org/2000/svg';
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const START = 600;
  let ANIM = !reduce, buildN = 0, uid = 0;
  const nid = () => `fl${buildN}_${uid++}`;
  const rnd = Math.random;

  /* ───────── helpers ───────── */
  function rng(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function el(tag, attrs, parent) {
    const n = document.createElementNS(NS, tag);
    if (attrs) for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  const f = (n) => (Math.round(n * 10) / 10).toString();
  const rad = (d) => d * Math.PI / 180;

  function smoothPath(pts) {
    let d = `M${f(pts[0][0])},${f(pts[0][1])}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      d += ` C${f(p1[0] + (p2[0] - p0[0]) / 6)},${f(p1[1] + (p2[1] - p0[1]) / 6)} ` +
           `${f(p2[0] - (p3[0] - p1[0]) / 6)},${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])},${f(p2[1])}`;
    }
    return d;
  }
  const tail = (pts) => ' L' + smoothPath(pts).slice(1);

  const meas = el('svg', { width: 0, height: 0, 'aria-hidden': 'true', style: 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none' });
  document.body.appendChild(meas);

  function line(pts) {
    const d = smoothPath(pts);
    const p = el('path', { d }, meas);
    const L = p.getTotalLength();
    const N = Math.max(14, Math.min(160, Math.round(L / 4)));
    const s = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N, a = p.getPointAtLength(L * t);
      const b = p.getPointAtLength(Math.min(L, L * t + .6)), c = p.getPointAtLength(Math.max(0, L * t - .6));
      const tx = b.x - c.x, ty = b.y - c.y, m = Math.hypot(tx, ty) || 1;
      s.push({ x: a.x, y: a.y, nx: -ty / m, ny: tx / m, ang: Math.atan2(ty, tx) * 180 / Math.PI, t });
    }
    p.remove();
    return { d, L, s, at: (t) => s[Math.max(0, Math.min(N, Math.round(t * N)))] };
  }
  function sides(ln, w) {
    const l = [], r = [];
    ln.s.forEach((q) => { const h = w(q.t) / 2; l.push([q.x + q.nx * h, q.y + q.ny * h]); r.push([q.x - q.nx * h, q.y - q.ny * h]); });
    return { l, r };
  }
  const ribbon = (ln, w) => { const { l, r } = sides(ln, w); return smoothPath(l) + tail(r.reverse()) + 'Z'; };
  const half = (ln, w, side) => {
    const { l, r } = sides(ln, w);
    return smoothPath(side > 0 ? l : r) + tail(ln.s.map((q) => [q.x, q.y]).reverse()) + 'Z';
  };

  /* ───────── animation primitives ───────── */
  const EASE = 'cubic-bezier(.45,.05,.25,1)';
  function growG(par, svg, ln, width, delay, dur) {
    const g = el('g', {}, par);
    if (!ANIM) return g;
    const id = nid();
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    ln.s.forEach((q) => { x0 = Math.min(x0, q.x); y0 = Math.min(y0, q.y); x1 = Math.max(x1, q.x); y1 = Math.max(y1, q.y); });
    const pad = width * 2 + 4;
    const m = el('mask', { id, maskUnits: 'userSpaceOnUse', x: f(x0 - pad), y: f(y0 - pad), width: f(x1 - x0 + pad * 2), height: f(y1 - y0 + pad * 2) }, svg.defs);
    const p = el('path', { d: ln.d, fill: 'none', stroke: '#fff', 'stroke-width': f(width), 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, m);
    const L = ln.L + width;
    p.style.strokeDasharray = `${L} ${L}`;
    g.setAttribute('mask', `url(#${id})`);
    const an = p.animate([{ strokeDashoffset: L }, { strokeDashoffset: 0 }], { duration: dur, delay, easing: EASE, fill: 'both' });
    an.onfinish = () => { g.removeAttribute('mask'); m.remove(); };
    return g;
  }
  function pop(g, delay, dur = 650, from = 'scale(0) rotate(-25deg)') {
    if (!ANIM) return;
    g.style.transformOrigin = '0 0';
    g.animate([
      { transform: from, opacity: 0 },
      { transform: 'scale(1.08) rotate(0deg)', opacity: 1, offset: .7 },
      { transform: 'scale(1) rotate(0deg)', opacity: 1 },
    ], { duration: dur, delay, easing: 'cubic-bezier(.2,.75,.3,1)', fill: 'both' });
  }
  function fade(n, delay, dur = 600) {
    if (!ANIM) return;
    n.animate([{ opacity: 0 }, { opacity: 1 }], { duration: dur, delay, fill: 'both' });
  }
  function drawStroke(p, delay, dur) {
    if (!ANIM) return;
    const L = p.getTotalLength() + 1;
    p.style.strokeDasharray = `${L} ${L}`;
    p.animate([{ strokeDashoffset: L }, { strokeDashoffset: 0 }], { duration: dur, delay, easing: EASE, fill: 'both' });
  }

  /* ───────── measuring ───────── */
  function measure(span) {
    const probe = document.createElement('i');
    probe.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline';
    span.appendChild(probe);
    const sr = span.getBoundingClientRect();
    const baseline = probe.getBoundingClientRect().top - sr.top;
    probe.remove();
    const cs = getComputedStyle(span);
    const F = parseFloat(cs.fontSize);
    const rg = document.createRange();
    rg.selectNodeContents(span.firstChild);
    const W = rg.getBoundingClientRect().width || sr.width;
    const ctx = document.createElement('canvas').getContext('2d');
    ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const cap = ctx.measureText('H').actualBoundingBoxAscent || F * .72;
    return { W, F, baseline, cap };
  }

  /* ───────── gradients shared by every svg ───────── */
  function addDefs(svg) {
    svg.defs = el('defs', {}, svg);
    const g = (key, type, stops, attrs = {}) => {
      const id = nid();
      const gr = el(type, Object.assign({ id }, attrs), svg.defs);
      stops.forEach(([o, c, a]) => el('stop', { offset: o, style: `stop-color:${c};stop-opacity:${a ?? 1}` }, gr));
      svg.ids[key] = id;
    };
    svg.ids = {};
    g('nod', 'radialGradient', [[0, 'var(--fl-nod-hi)'], [.6, 'var(--fl-nod)'], [1, 'var(--fl-nod-s)']], { cx: .36, cy: .32, r: .75 });
    g('petal', 'radialGradient', [[0, 'var(--fl-petal-c)'], [.5, 'var(--fl-petal-m)'], [1, 'var(--fl-petal)']], { cx: .42, cy: .95, r: 1 });
    g('grain', 'linearGradient', [[0, 'var(--fl-grain-hi)'], [.55, 'var(--fl-grain)'], [1, 'var(--fl-grain-lo)']], { x1: 0, y1: 0, x2: 0, y2: 1 });
    g('pod', 'linearGradient', [[0, 'var(--fl-pod-hi)'], [1, 'var(--fl-pod)']], { x1: 0, y1: 0, x2: 1, y2: 1 });
    g('glow', 'radialGradient', [[0, 'var(--fl-glow)', 1], [.3, 'var(--fl-glow)', .55], [1, 'var(--fl-glow)', 0]]);
    g('spark', 'radialGradient', [[0, 'var(--fl-spark)', 1], [.35, 'var(--fl-spark)', .5], [1, 'var(--fl-spark)', 0]]);
    return svg;
  }
  const url = (svg, k) => `url(#${svg.ids[k]})`;
  const ownSvg = (n) => n.ownerSVGElement || n;

  function layers(span, F, extra) {
    span.querySelectorAll('.flora').forEach((n) => n.remove());
    const mk = (cls) => {
      const svg = el('svg', { class: `flora ${cls} ${extra}`, 'aria-hidden': 'true', focusable: 'false', style: `--k:${(F / 130).toFixed(3)}` });
      addDefs(svg);
      span.appendChild(svg);
      return svg;
    };
    return { back: mk('flora--back'), front: mk('flora--front') };
  }

  /* an interactive, swaying "part": translate → sway → hit (stretch) → art */
  function part(par, x, y, rot, kind, store, swayAmp = 1) {
    const g = el('g', { transform: `translate(${f(x)},${f(y)}) rotate(${f(rot)})` }, par);
    const sw = el('g', { class: 'fl-sway-i' }, g);
    sw.style.animationDelay = `${(-rnd() * 6).toFixed(2)}s`;
    sw.style.animationDuration = `${(4.2 + rnd() * 2.6).toFixed(2)}s`;
    if (swayAmp !== 1) sw.style.setProperty('--amp', `${swayAmp * 3}deg`);
    const hit = el('g', { class: 'fl-hit', 'data-kind': kind }, sw);
    if (store) store.push({ x, y, el: hit, kind });
    return el('g', {}, hit);
  }

  /* ═════════════════ SHAPES (flat, no outlines) ═════════════════ */
  function leafletShape(par, s, rot = 0, x = 0, y = 0) {
    const g = el('g', { transform: `translate(${f(x)},${f(y)}) rotate(${f(rot)})` }, par);
    el('path', { d: `M0,0 C${f(s * .18)},${f(-s * .44)} ${f(s * .78)},${f(-s * .46)} ${f(s)},0 C${f(s * .78)},${f(s * .46)} ${f(s * .18)},${f(s * .44)} 0,0Z`, class: 'fl-leaf' }, g);
    el('path', { d: `M0,0 C${f(s * .18)},${f(-s * .44)} ${f(s * .78)},${f(-s * .46)} ${f(s)},0 C${f(s * .6)},${f(-s * .04)} ${f(s * .3)},${f(-s * .02)} 0,0Z`, class: 'fl-leaf-hi' }, g);
    let v = `M${f(s * .06)},0 Q${f(s * .5)},${f(-s * .02)} ${f(s * .9)},0`;
    [.3, .52].forEach((k) => {
      const e = .26 * (1.05 - k * .5);
      v += ` M${f(s * k)},0 Q${f(s * (k + .1))},${f(-s * .08)} ${f(s * (k + .2))},${f(-s * e)}`;
      v += ` M${f(s * k)},0 Q${f(s * (k + .1))},${f(s * .08)} ${f(s * (k + .2))},${f(s * e)}`;
    });
    el('path', { d: v, class: 'fl-vein' }, g);
    return g;
  }

  function coilPath(x, y, head, dir, s, r) {
    const pts = [[x, y]];
    const n = 46, turns = 1.4 + r() * .9;
    let px = x, py = y, h = head;
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      const step = (s / 15) * (1.15 - t * .8);
      h += dir * Math.pow(t, 1.6) * turns * Math.PI * 2 / n * 2.6;
      px += Math.cos(h) * step; py += Math.sin(h) * step;
      pts.push([px, py]);
    }
    return smoothPath(pts);
  }

  function noduleShape(par, rr, r, svg) {
    const lobes = 1 + Math.floor(r() * 2);
    for (let i = 0; i < lobes; i++) {
      const s = rr * (i ? .75 : 1);
      const ox = i ? (r() - .5) * rr * 1.5 : 0, oy = i ? rr * (.5 + r() * .4) : 0;
      el('ellipse', { cx: f(ox), cy: f(oy), rx: f(s * 1.2), ry: f(s), transform: `rotate(${f(r() * 60 - 30)} ${f(ox)} ${f(oy)})`, fill: url(svg, 'nod') }, par);
      el('circle', { cx: f(ox + s * .3), cy: f(oy + s * .25), r: f(s * .09), class: 'fl-lenticel' }, par);
      el('circle', { cx: f(ox - s * .2), cy: f(oy + s * .4), r: f(s * .07), class: 'fl-lenticel' }, par);
      el('ellipse', { cx: f(ox - s * .4), cy: f(oy - s * .38), rx: f(s * .38), ry: f(s * .2), class: 'fl-shine' }, par);
    }
  }

  function grainShape(par, gz, svg, awn) {
    el('path', { d: `M0,0 L${f(gz * .18)},0`, class: 'fl-pedicel' }, par);
    el('path', { d: `M${f(gz * .16)},0 C${f(gz * .28)},${f(-gz * .38)} ${f(gz * .86)},${f(-gz * .4)} ${f(gz * 1.1)},0 C${f(gz * .86)},${f(gz * .4)} ${f(gz * .28)},${f(gz * .38)} ${f(gz * .16)},0Z`, fill: url(svg, 'grain') }, par);
    el('path', { d: `M${f(gz * .26)},${f(-gz * .03)} C${f(gz * .5)},${f(-gz * .12)} ${f(gz * .8)},${f(-gz * .12)} ${f(gz * 1.04)},0`, class: 'fl-ridge' }, par);
    if (awn) el('path', { d: `M${f(gz * 1.1)},0 q${f(gz * .3)},${f(-gz * .05)} ${f(gz * .6)},${f(-gz * .22)}`, class: 'fl-awn' }, par);
  }

  function podShape(par, F, svg, r, len) {
    const Lp = len, bend = (r() > .5 ? 1 : -1) * F * .06;
    const ln = line([[0, 0], [bend * .5, Lp * .35], [bend, Lp * .7], [bend * .6, Lp]]);
    const w = (t) => F * .13 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.02)), .55) + F * .006;
    el('path', { d: ribbon(ln, w), fill: url(svg, 'pod') }, par);
    [.2, .4, .6, .78].forEach((t) => {
      const q = ln.at(t);
      el('circle', { cx: f(q.x + q.nx * F * .01), cy: f(q.y + q.ny * F * .01), r: f(F * .04), class: 'fl-pea' }, par);
    });
    const { l } = sides(ln, (t) => w(t) * .8);
    el('path', { d: smoothPath(l), class: 'fl-seam' }, par);
    const tip = ln.at(1);
    el('path', { d: `M${f(tip.x)},${f(tip.y)} q${f(F * .02)},${f(F * .035)} ${f(F * .045)},${f(F * .012)}`, class: 'fl-petiole fl-thin' }, par);
    return ln;
  }

  const P = (str, z) => str.replace(/-?\d*\.?\d+/g, (n) => f(parseFloat(n) * z));
  const STD = 'M.3,0 C-.3,-.1 -.24,-1.1 .3,-1.06 C.36,-.96 .42,-.96 .48,-1.06 C1.04,-1.1 1.06,-.1 .46,0Z';

  /* ═════════════════ LEGUME ═════════════════ */
  function peaLeaf(par, x, y, ang, s, delay, r, store) {
    const gi = part(par, x, y, ang, 'leaf', store);
    // stipules
    const st = el('g', {}, gi);
    leafletShape(st, s * .46, -125 + r() * 10);
    leafletShape(st, s * .46, 125 - r() * 10);
    pop(st, delay, 600);
    const rach = el('path', { d: `M0,0 Q${f(s * .85)},${f(-s * .12)} ${f(s * 1.6)},${f(-s * .05)}`, class: 'fl-petiole' }, gi);
    drawStroke(rach, delay + 80, 500);
    const pairs = r() > .5 ? [[.55, 62], [1.12, 52]] : [[.8, 58]];
    pairs.forEach(([k, a], i) => {
      const lg = el('g', { transform: `translate(${f(s * k)},${f(-s * .09)})` }, gi);
      const l1 = el('g', {}, lg), l2 = el('g', {}, lg);
      leafletShape(l1, s * (.7 + r() * .1), -a - r() * 8);
      leafletShape(l2, s * (.7 + r() * .1), a + r() * 8);
      pop(l1, delay + 260 + i * 160, 700, 'scale(0) rotate(40deg)');
      pop(l2, delay + 330 + i * 160, 700, 'scale(0) rotate(-40deg)');
    });
    const td = el('path', { d: coilPath(s * 1.6, -s * .05, rad(-10), r() > .5 ? 1 : -1, s * 1.1, r), class: 'fl-tendril' }, gi);
    drawStroke(td, delay + 600, 700);
  }

  function peaFlower(par, x, y, rot, z, delay, store) {
    const gi = part(par, x, y, rot, 'flower', store, 1.4);
    const svg = ownSvg(par);
    const calyx = el('path', { d: P('M-.04,-.1 L.3,-.18 L.2,-.05 L.38,.01 L.2,.07 L.32,.15 L-.04,.1Z', z), class: 'fl-leaf' }, gi);
    pop(calyx, delay, 400, 'scale(0)');
    const std = el('g', {}, gi);
    el('path', { d: P(STD, z), fill: url(svg, 'petal') }, std);
    el('path', { d: P('M.38,-.08 L.1,-.6 M.38,-.08 L.24,-.88 M.38,-.08 L.4,-.94 M.38,-.08 L.56,-.9 M.38,-.08 L.72,-.64', z), class: 'fl-pvein' }, std);
    std.style.transformOrigin = `${f(z * .38)}px 0px`;
    if (ANIM) std.animate([
      { transform: 'scale(.05,.05) rotate(-50deg)', opacity: 0 },
      { transform: 'scale(.7,.35) rotate(-10deg)', opacity: 1, offset: .35 },
      { transform: 'scale(1.06,1.08) rotate(3deg)', opacity: 1, offset: .75 },
      { transform: 'scale(1,1) rotate(0deg)', opacity: 1 },
    ], { duration: 1100, delay: delay + 150, easing: 'cubic-bezier(.25,.8,.3,1)', fill: 'both' });
    const wing = el('path', { d: P('M.16,-.05 C.44,-.48 .98,-.46 1.06,-.14 C.96,.08 .5,.12 .16,-.05Z', z), class: 'fl-petal-w' }, gi);
    pop(wing, delay + 500, 700, 'scale(0) rotate(-40deg)');
    const keel = el('path', { d: P('M.2,.02 C.55,.09 .92,.02 1.1,-.1 C.96,.16 .5,.22 .2,.09Z', z), class: 'fl-keel' }, gi);
    pop(keel, delay + 650, 600, 'scale(0)');
  }

  function flowerCluster(par, x, y, F, delay, r, store) {
    const len = F * (.24 + r() * .12);
    const dir = r() > .5 ? 1 : -1;
    const ex = x + dir * len * .45, ey = y - len;
    const ped = el('path', { d: `M${f(x)},${f(y)} Q${f(x + dir * len * .05)},${f(y - len * .7)} ${f(ex)},${f(ey)}`, class: 'fl-petiole fl-thin' }, par);
    drawStroke(ped, delay, 450);
    peaFlower(par, ex, ey, -20 + dir * 25, F * .19, delay + 380, store);
    if (r() > .4) peaFlower(par, ex - dir * F * .07, ey + F * .07, 15 - dir * 35, F * .14, delay + 650, store);
  }

  function pod(par, x, y, ang, F, delay, r, store) {
    const svg = ownSvg(par);
    const gi = part(par, x, y, ang, 'pod', store, .8);
    el('path', { d: `M0,0 Q${f(F * .02)},${f(F * .04)} 0,${f(F * .08)}`, class: 'fl-petiole fl-thin' }, gi);
    const pg = el('g', { transform: `translate(0,${f(F * .08)})` }, gi);
    const inner = el('g', {}, pg);
    podShape(inner, F, svg, r, F * (.55 + r() * .12));
    pop(inner, delay, 1000, 'scale(.25,0)');
  }

  function rootSystem(par, x, y, F, delay, r, store) {
    const svg = ownSvg(par);
    const depth = F * (.24 + r() * .1);
    const pts = [[x, y]];
    for (let i = 1; i <= 4; i++) pts.push([x + (r() - .5) * F * .06, y + depth * i / 4]);
    const ln = line(pts);
    const mg = growG(par, svg, ln, F * .04, delay, 700);
    el('path', { d: ribbon(ln, (t) => F * .012 * (1 - t) + F * .0025), class: 'fl-root' }, mg);
    let hairs = '';
    for (let i = 0; i < 8; i++) {
      const q = ln.at(.2 + r() * .7), s = r() > .5 ? 1 : -1, hl = F * (.012 + r() * .014);
      hairs += `M${f(q.x)},${f(q.y)} l${f(q.nx * s * hl + hl * .3)},${f(q.ny * s * hl + hl * .4)} `;
    }
    fade(el('path', { d: hairs, class: 'fl-hair' }, par), delay + 600, 700);

    const spots = [];
    const q1 = ln.at(.5), dir = r() > .5 ? 1 : -1, len = F * (.09 + r() * .05);
    const lln = line([[q1.x, q1.y], [q1.x + dir * len * .5, q1.y + len * .15], [q1.x + dir * len, q1.y + len * .45]]);
    const lg = growG(par, svg, lln, F * .03, delay + 400, 420);
    el('path', { d: ribbon(lln, (tt) => F * .007 * (1 - tt) + F * .002), class: 'fl-root' }, lg);
    spots.push(lln.at(1), ln.at(.88), ln.at(.3));
    spots.forEach((q, i) => {
      if (i === 2 && r() > .5) return;
      const gi = part(par, q.x, q.y, 0, 'nodule', store, .5);
      noduleShape(gi, F * (.032 + r() * .014), r, svg);
      pop(gi, delay + 800 + i * 180, 800, 'scale(0)');
    });
  }

  function buildLegume() {
    const { W, F, baseline, cap } = measure(first);
    const L = layers(first, F, 'flora--legume');
    const r = rng(20270115);
    const top = baseline - cap, store = [];
    const VINE = 3200;

    // weave intervals → front / back
    const cuts = [];
    let xx = -F, front = true;
    while (xx < W + F) { const len = F * (.35 + r() * .55); cuts.push([xx, xx + len, front]); xx += len; front = !front; }
    const isFront = (x) => (cuts.find((c) => x >= c[0] && x < c[1]) || [0, 0, true])[2];
    const clipId = nid();
    const cp = el('clipPath', { id: clipId }, L.front.defs);
    cuts.filter((c) => c[2]).forEach((c) => el('rect', { x: f(c[0]), y: f(-F * 2), width: f(c[1] - c[0]), height: f(F * 5) }, cp));
    const layerAt = (x) => (isFront(x) ? L.front : L.back);

    // slender main vine
    const steps = Math.max(5, Math.round(W / (F * .8)));
    const pts = [[-F * .3, baseline + F * .08], [-F * .14, baseline - cap * .15]];
    for (let i = 0; i <= steps; i++) {
      pts.push([(i / steps) * W + (r() - .5) * F * .2,
        i % 2 === 0 ? top + cap * (-.05 + r() * .25) : baseline - cap * (r() * .15) + F * .02]);
    }
    pts.push([W + F * .22, baseline - cap * .6], [W + F * .28, baseline - cap * .95]);
    const main = line(pts);
    const w = (t) => F * .016 * (1 - t) + F * .006 * t;
    const d = ribbon(main, w);
    const hi = smoothPath(main.s.filter((_, i) => i % 2 === 0).map((q) => [q.x + q.nx * w(q.t) * .2, q.y + q.ny * w(q.t) * .2]));
    [L.back, L.front].forEach((svg) => {
      const g = growG(svg, svg, main, F * .06, START, VINE);
      if (svg === L.front) g.setAttribute('clip-path', `url(#${clipId})`);
      el('path', { d, class: 'fl-stem' }, g);
      el('path', { d: hi, class: 'fl-stem-hi' }, g);
    });
    const tAt = (t) => START + t * VINE;

    const tipQ = main.at(1);
    drawStroke(el('path', { d: coilPath(tipQ.x, tipQ.y, rad(tipQ.ang), -1, F * .4, r), class: 'fl-tendril' }, L.front), START + VINE - 100, 900);

    // nodes — sparse, larger leaves
    const nodes = Math.max(5, Math.round(main.L / (F * .58)));
    let side = 1, flowers = 0;
    for (let i = 1; i < nodes; i++) {
      const t = i / nodes + (r() - .5) * .02, q = main.at(t);
      side = -side;
      const roll = r();
      if (flowers < 4 && roll > .55 && q.y < baseline - cap * .5) {
        flowerCluster(L.front, q.x, q.y, F, tAt(t) + 200, r, store); flowers++;
      } else if (roll > .15) {
        peaLeaf(layerAt(q.x), q.x, q.y, q.ang + side * (50 + r() * 28), F * (.25 + r() * .06), tAt(t) + 150, r, store);
      } else {
        drawStroke(el('path', { d: coilPath(q.x, q.y, rad(q.ang + side * 70), side, F * (.2 + r() * .1), r), class: 'fl-tendril' }, layerAt(q.x)), tAt(t) + 150, 700);
      }
    }

    // troughs → roots/nodules (every other) + two pods
    const troughs = [];
    for (let i = 2; i < main.s.length - 2; i++) {
      const a = main.s[i - 2].y, b = main.s[i].y, c = main.s[i + 2].y;
      if (b >= a && b > c && b > baseline - cap * .35) { troughs.push(main.s[i]); i += 6; }
    }
    let pods = 0;
    troughs.forEach((q, i) => {
      if (q.x < -F * .1 || q.x > W + F * .1) return;
      if (i % 2 === 0) rootSystem(L.front, q.x, q.y + F * .005, F, tAt(q.t) + 200, r, store);
      else if (pods < 2) { pod(L.front, q.x + F * .03, q.y, -10 + r() * 20, F, tAt(q.t) + 300, r, store); pods++; }
    });

    return { span: first, L, F, store, word: 'legume' };
  }

  /* ═════════════════ RICE ═════════════════ */
  function swayGroup(par, x, base, slow) {
    const g = el('g', { class: `fl-sway${slow ? ' fl-sway--slow' : ''}` }, par);
    g.style.transformOrigin = `${f(x)}px ${f(base)}px`;
    g.style.animationDelay = `${(-rnd() * 6).toFixed(2)}s`;
    return g;
  }

  function blade(par, x, base, len, lean, dir, wmax, delay, r, store) {
    const svg = ownSvg(par);
    const droop = .25 + r() * .45;
    const pts = [[x, base],
      [x + lean * len * .25, base - len * .42],
      [x + lean * len * .5 + dir * len * .08, base - len * .8],
      [x + lean * len * .62 + dir * len * (.22 + droop * .2), base - len * (.98 - droop * .05)],
      [x + lean * len * .7 + dir * len * (.3 + droop * .4), base - len * (.95 - droop * .35)]];
    const ln = line(pts);
    const w = (t) => wmax * (.55 + .45 * Math.sin(Math.min(t / .3, 1) * Math.PI / 2)) * Math.pow(1 - t, .85) + .3;
    const sg = swayGroup(par, x, base);
    const hit = el('g', { class: 'fl-hit', 'data-kind': 'blade' }, sg);
    hit.style.transformOrigin = `${f(x)}px ${f(base)}px`;
    const mid = ln.at(.6);
    if (store) store.push({ x: mid.x, y: mid.y, el: hit, kind: 'blade', ox: x, oy: base });
    const g = growG(hit, svg, ln, wmax * 2.6, delay, 1100);
    const tw = r() > .5 ? 1 : -1;
    el('path', { d: half(ln, w, tw), class: 'fl-blade' }, g);
    el('path', { d: half(ln, w, -tw), class: 'fl-blade-hi' }, g);
  }

  function culmPanicle(par, x, base, h, dir, F, delay, r, store) {
    const svg = ownSvg(par);
    const pts = [[x, base], [x + dir * F * .015, base - h * .5], [x + dir * F * .05, base - h * .9],
      [x + dir * h * .17, base - h * 1.04], [x + dir * h * .34, base - h * .95], [x + dir * h * .45, base - h * .74]];
    const ln = line(pts);
    const sg = swayGroup(par, x, base, true);
    const DUR = 1400;
    const w = (t) => (t < .6 ? F * .014 * (1 - t * .6) : F * .008 * (1 - (t - .6) * 1.6)) + .4;
    const g = growG(sg, svg, ln, F * .04, delay, DUR);
    el('path', { d: ribbon(ln, w), class: 'fl-culm' }, g);

    blade(sg, x + dir * F * .01, base - h * .38, h * .62, -dir * .25, -dir, F * .055, delay + 300, r, store);

    const gz = F * .11;
    for (let b = 0; b < 4; b++) {
      const t = .66 + b * .09;
      const q = ln.at(t), td = delay + DUR * t;
      const s = b % 2 ? 1 : -1;
      const ba = q.ang + s * (30 + r() * 16) + 8 * dir;
      const bl = F * (.1 + r() * .05);
      const ex = q.x + Math.cos(rad(ba)) * bl, ey = q.y + Math.sin(rad(ba)) * bl + F * .02;
      drawStroke(el('path', { d: `M${f(q.x)},${f(q.y)} Q${f((q.x + ex) / 2)},${f((q.y + ey) / 2 - F * .01)} ${f(ex)},${f(ey)}`, class: 'fl-pedicel' }, sg), td, 350);
      for (let k = 0; k < 2; k++) {
        const kk = (k + 1) / 2.2;
        const gi = part(sg, q.x + (ex - q.x) * kk, q.y + (ey - q.y) * kk, ba + (k % 2 ? 35 : -35), 'grain', store, .6);
        grainShape(gi, gz * (.9 + r() * .2), svg, r() > .55);
        pop(gi, td + 260 + k * 120, 550, 'scale(0) rotate(30deg)');
      }
    }
    const tq = ln.at(1);
    const gi = part(sg, tq.x, tq.y, tq.ang + 5, 'grain', store, .6);
    grainShape(gi, gz, svg, true);
    pop(gi, delay + DUR + 200, 550, 'scale(0) rotate(30deg)');
  }

  function buildRice() {
    const { W, F, baseline, cap } = measure(last);
    const L = layers(last, F, 'flora--rice');
    const r = rng(20261215);
    const T0 = START + 1200, store = [];
    const by = baseline + F * .04;

    const soil = el('path', { d: `M${f(-F * .15)},${f(by)} C${f(W * .3)},${f(by + F * .03)} ${f(W * .7)},${f(by - F * .02)} ${f(W + F * .2)},${f(by + F * .01)}`, class: 'fl-soil' }, L.back);
    fade(soil, T0 - 400, 1200);

    const clumps = Math.max(4, Math.round(W / (F * .72)));
    for (let c = 0; c < clumps; c++) {
      const cx = (c + .5) / clumps * W + (r() - .5) * F * .16;
      const delay = T0 + (cx / W) * 1100;
      const nb = 2 + Math.floor(r() * 2);
      for (let b = 0; b < nb; b++) {
        const lean = (b - (nb - 1) / 2) * .34 + (r() - .5) * .2;
        const dir = lean >= 0 ? 1 : -1;
        const par = r() < .8 ? L.back : L.front;
        blade(par, cx + (b - nb / 2) * F * .02, by, cap * (.55 + r() * .55), lean, dir, F * (.055 + r() * .015), delay + b * 90, r, store);
      }
      if (c % 2 === 0) {
        culmPanicle(r() < .55 ? L.back : L.front, cx + F * .02, by, cap * (1.2 + r() * .25), r() > .5 ? 1 : -1, F, delay + 200, r, store);
      }
    }
    return { span: last, L, F, store, word: 'rice' };
  }

  /* ═════════════════ FX OVERLAY (particles) ═════════════════ */
  const fx = el('svg', { class: 'flora-fx', 'aria-hidden': 'true' });
  document.body.appendChild(fx);
  addDefs(fx);
  const cursor = { x: -999, y: -999 };
  window.addEventListener('pointermove', (e) => { cursor.x = e.clientX; cursor.y = e.clientY; }, { passive: true });

  const live = [];
  let raf = 0;
  function tick(t) {
    for (let i = live.length - 1; i >= 0; i--) {
      if (!live[i].step(t)) { live[i].g.remove(); live.splice(i, 1); }
    }
    raf = live.length ? requestAnimationFrame(tick) : 0;
  }
  function addLive(p) { live.push(p); if (!raf) raf = requestAnimationFrame(tick); }

  function bitShape(g, type, k) {
    const r = rnd;
    if (type === 'leaf') leafletShape(g, 30 * k, 0, -15 * k, 0);
    else if (type === 'nodule') noduleShape(g, 7 * k, r, fx);
    else if (type === 'grain') grainShape(g, 15 * k, fx, r() > .5);
    else if (type === 'pod') { const pg = el('g', { transform: `rotate(-90) translate(${f(-40 * k)},0)` }, g); podShape(pg, 75 * k, fx, r, 70 * k); }
    else if (type === 'petal') el('path', { d: P(STD, 26 * k), fill: url(fx, 'petal'), transform: `translate(${f(-10 * k)},${f(12 * k)})` }, g);
    else if (type === 'blade') el('path', { d: `M0,0 C${f(14 * k)},${f(-6 * k)} ${f(34 * k)},${f(-5 * k)} ${f(48 * k)},0 C${f(34 * k)},${f(4 * k)} ${f(14 * k)},${f(5 * k)} 0,0Z`, class: 'fl-blade-hi', transform: `translate(${f(-24 * k)},0)` }, g);
  }

  // glowing Rhizobium (rod + flagellum) / pollen spark
  function firefly(x, y, kind, k) {
    const g = el('g', { class: kind === 'bug' ? 'fl-bug' : 'fl-spark' }, fx);
    el('circle', { r: f((kind === 'bug' ? 30 : 18) * k), fill: url(fx, kind === 'bug' ? 'glow' : 'spark') }, g);
    if (kind === 'bug') {
      el('path', { d: `M${f(-8 * k)},0 q${f(-4 * k)},${f(-4 * k)} ${f(-8 * k)},0 t${f(-8 * k)},0`, class: 'fl-flagellum' }, g);
      el('rect', { x: f(-8.5 * k), y: f(-3 * k), width: f(17 * k), height: f(6 * k), rx: f(3 * k), class: 'fl-rod' }, g);
    } else el('circle', { r: f(2.6 * k), class: 'fl-pollen' }, g);
    const born = performance.now(), life = 2200 + rnd() * 1600;
    let vx = (rnd() - .5) * .05, vy = -(.03 + rnd() * .04), ang = rnd() * 360, px = x, py = y, last = born;
    const ph = rnd() * 6;
    addLive({ g, step(t) {
      const age = t - born, dt = Math.min(40, t - last); last = t;
      if (age > life) return false;
      vx += (rnd() - .5) * .006 * dt; vx *= .97; vy += (rnd() - .55) * .002 * dt;
      px += vx * dt; py += vy * dt; ang += vx * dt * 6;
      const blink = .55 + .45 * Math.sin(age / 140 + ph);
      const op = Math.min(1, age / 250, (life - age) / 500) * blink;
      g.setAttribute('transform', `translate(${f(px)},${f(py)}) rotate(${f(ang)})`);
      g.style.opacity = op.toFixed(2);
      return true;
    } });
  }

  // plucked bits: fly to the cursor and swirl there, then fade
  function flyer(x, y, type, k) {
    const g = el('g', { class: 'fl-flyer' }, fx);
    const inner = el('g', {}, g);
    bitShape(inner, type, k);
    const born = performance.now(), life = 2600 + rnd() * 1200;
    let px = x, py = y;
    const a0 = rnd() * Math.PI * 2, orbit = (18 + rnd() * 26) * k, spin = (rnd() - .5) * .25, rot0 = rnd() * 360, sc = .8 + rnd() * .4;
    addLive({ g, step(t) {
      const age = t - born;
      if (age > life) return false;
      const a = a0 + age / 520;
      const tx = cursor.x + Math.cos(a) * orbit, ty = cursor.y + Math.sin(a) * orbit * .7;
      const ease = age < 120 ? .05 : .11;
      px += (tx - px) * ease; py += (ty - py) * ease;
      const op = Math.min(1, age / 150, (life - age) / 600);
      g.setAttribute('transform', `translate(${f(px)},${f(py)}) rotate(${f(rot0 + age * spin)}) scale(${sc.toFixed(2)})`);
      g.style.opacity = op.toFixed(2);
      return true;
    } });
  }

  // falling leaves / grains: flutter down with gravity
  function faller(x, y, type, k) {
    const g = el('g', { class: 'fl-faller' }, fx);
    bitShape(el('g', {}, g), type, k);
    const born = performance.now(), life = 2600 + rnd() * 1400;
    const amp = (14 + rnd() * 26) * k, ph = rnd() * 6, drift = (rnd() - .5) * .06, rot0 = rnd() * 360, sc = .7 + rnd() * .4;
    let py = y, vy = -.05 - rnd() * .12, last = born;
    addLive({ g, step(t) {
      const age = t - born, dt = Math.min(40, t - last); last = t;
      if (age > life) return false;
      vy = Math.min(vy + .0006 * dt, .16 + .04 * k);
      py += vy * dt;
      const px = x + Math.sin(age / 330 + ph) * amp + drift * age;
      const rot = rot0 + Math.sin(age / 330 + ph) * 55;
      const op = Math.min(1, (life - age) / 700);
      g.setAttribute('transform', `translate(${f(px)},${f(py)}) rotate(${f(rot)}) scale(${sc.toFixed(2)})`);
      g.style.opacity = op.toFixed(2);
      return true;
    } });
  }

  /* ═════════════════ HOVER — local glow + fireflies ═════════════════ */
  const S = {};
  function nearParts(st, lx, ly, R) {
    return st.store.filter((p) => Math.hypot(p.x - lx, p.y - ly) < R);
  }
  function onHover(st, e) {
    if (!st || reduce) return;
    const sr = st.span.getBoundingClientRect();
    const lx = e.clientX - sr.left, ly = e.clientY - sr.top;
    const F = st.F, k = Math.max(.55, F / 130);
    const near = nearParts(st, lx, ly, F * .75);
    near.forEach((p) => {
      p.el.classList.add('fl-lit');
      clearTimeout(p.timer);
      p.timer = setTimeout(() => p.el.classList.remove('fl-lit'), 1100);
    });
    const now = performance.now();
    if (now - (st.lastSpawn || 0) < 110 || live.length > 70) return;
    st.lastSpawn = now;
    const src = near.length ? near : nearParts(st, lx, ly, F * 1.3);
    if (!src.length) return;
    const pref = src.filter((p) => p.kind === (st.word === 'legume' ? 'nodule' : 'grain'));
    const pool = pref.length ? pref : src;
    for (let i = 0; i < (st.word === 'legume' ? 3 : 2); i++) {
      const p = pool[Math.floor(rnd() * pool.length)];
      firefly(sr.left + p.x + (rnd() - .5) * 8 * k, sr.top + p.y + (rnd() - .5) * 8 * k, st.word === 'legume' ? 'bug' : 'spark', k);
    }
  }
  first.addEventListener('pointermove', (e) => onHover(S.first, e));
  last.addEventListener('pointermove', (e) => onHover(S.last, e));

  /* ═════════════════ STRETCH & PLUCK ═════════════════ */
  let drag = null, suppressClick = false;
  h1.addEventListener('pointerdown', (e) => {
    const hit = e.target.closest && e.target.closest('.fl-hit');
    if (!hit) return;
    e.preventDefault();
    const st = first.contains(hit) ? S.first : S.last;
    const m = hit.getScreenCTM();
    drag = { hit, st, x0: e.clientX, y0: e.clientY, inv: m ? m.inverse() : null, moved: 0 };
    hit.classList.add('fl-grab');
    try { hit.setPointerCapture?.(e.pointerId); } catch (_) {}
  });
  window.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
    drag.moved = Math.max(drag.moved, Math.hypot(dx, dy));
    let lx = dx, ly = dy;
    if (drag.inv) { lx = drag.inv.a * dx + drag.inv.c * dy; ly = drag.inv.b * dx + drag.inv.d * dy; }
    const dist = Math.hypot(lx, ly) || 1, cap = drag.st.F * .55;
    const pull = Math.min(dist * .45, cap) / dist;
    const sc = 1 + Math.min(dist / 260, .3);
    drag.hit.style.transform = `translate(${f(lx * pull)}px,${f(ly * pull)}px) scale(${sc.toFixed(3)})`;
  });
  window.addEventListener('pointerup', (e) => {
    if (!drag) return;
    const { hit, st } = drag;
    drag = null;
    hit.classList.remove('fl-grab');
    const cur = hit.style.transform || 'none';
    hit.style.transform = '';
    hit.animate([
      { transform: cur }, { transform: 'translate(0,0) scale(.9)', offset: .45 },
      { transform: 'translate(0,0) scale(1.04)', offset: .75 }, { transform: 'translate(0,0) scale(1)' },
    ], { duration: 650, easing: 'cubic-bezier(.3,1.4,.5,1)' });
    suppressClick = true;
    setTimeout(() => { suppressClick = false; }, 50);
    pluck(st, hit, e.clientX, e.clientY);
  });

  function pluck(st, hit, cx, cy) {
    if (!st || reduce) return;
    const b = hit.getBoundingClientRect();
    const ox = b.left + b.width / 2, oy = b.top + b.height / 2;
    const k = Math.max(.6, st.F / 130);
    const kind = hit.dataset.kind;
    const pool = st.word === 'legume'
      ? ['leaf', 'leaf', 'nodule', 'nodule', 'pod', 'petal', kind === 'flower' ? 'petal' : kind]
      : ['grain', 'grain', 'grain', 'blade', kind === 'blade' ? 'blade' : 'grain'];
    const nFly = 5 + Math.floor(rnd() * 3);
    for (let i = 0; i < nFly; i++) flyer(ox + (rnd() - .5) * 20, oy + (rnd() - .5) * 20, pool[Math.floor(rnd() * pool.length)], k);
    const fallType = st.word === 'legume' ? 'leaf' : (rnd() > .5 ? 'blade' : 'grain');
    const nFall = 4 + Math.floor(rnd() * 3);
    for (let i = 0; i < nFall; i++) faller(ox + (rnd() - .5) * 60 * k, oy + (rnd() - .5) * 30 * k, i % 3 === 2 && st.word === 'legume' ? 'petal' : fallType, k);
    // the plucked part briefly glows
    hit.classList.add('fl-lit');
    setTimeout(() => hit.classList.remove('fl-lit'), 900);
  }

  /* ═════════════════ build / regrow ═════════════════ */
  let lastW = 0;
  function build(animate) {
    ANIM = animate && !reduce;
    buildN++; uid = 0;
    lastW = window.innerWidth;
    try { S.first = buildLegume(); S.last = buildRice(); }
    catch (e) { console.warn('flora:', e); }
  }
  (document.fonts?.ready || Promise.resolve()).then(() => build(true));

  h1.addEventListener('click', (e) => {
    if (suppressClick || (e.target.closest && e.target.closest('.fl-hit'))) return;
    build(true);
  });

  let tId;
  window.addEventListener('resize', () => {
    if (Math.abs(window.innerWidth - lastW) < 40) return;
    clearTimeout(tId);
    tId = setTimeout(() => build(false), 220);
  });
})();
