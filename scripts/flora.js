/* ════════════════════════════════════════
   FLORA — illustrated botanical lettering
   "Ayushman" → pea vine weaving through the letters:
                pinnate leaves, stipules, tendrils, pea flowers,
                pods, roots with N-fixing nodules
   "Mallick"  → rice tillers: twisted blades, culms,
                drooping panicles with golden spikelets
   Hover  → Ayushman: nodules glow + Rhizobia drift out like fireflies
            Mallick : grains glow + golden pollen sparks
   Click  → regrow the whole garden
════════════════════════════════════════ */
(function initFlora() {
  const h1    = document.querySelector('.hero-name');
  const first = document.querySelector('.hero-name-first');
  const last  = document.querySelector('.hero-name-last');
  if (!h1 || !first || !last || !window.SVGElement) return;

  const NS = 'http://www.w3.org/2000/svg';
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const START = 650;
  let ANIM = !reduce, buildN = 0, uid = 0;
  const nid = () => `fl${buildN}_${uid++}`;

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

  /* sample a smooth centreline → points with normals */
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
  /* group whose contents "draw on" along a centreline; mask is bbox-sized and removed when done */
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
  function pop(g, delay, dur = 600, from = 'scale(0) rotate(-20deg)') {
    if (!ANIM) return;
    g.style.transformOrigin = '0 0';
    g.animate([
      { transform: from, opacity: 0 },
      { transform: 'scale(1.06) rotate(0deg)', opacity: 1, offset: .7 },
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

  /* ───────── measuring the word ───────── */
  function measure(span) {
    const probe = document.createElement('i');
    probe.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline';
    span.appendChild(probe);
    const sr = span.getBoundingClientRect();
    const baseline = probe.getBoundingClientRect().top - sr.top;
    probe.remove();
    const cs = getComputedStyle(span);
    const F = parseFloat(cs.fontSize);
    const ctx = document.createElement('canvas').getContext('2d');
    ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    if ('letterSpacing' in ctx) ctx.letterSpacing = cs.letterSpacing;
    const rg = document.createRange();
    rg.selectNodeContents(span.firstChild);
    const tr = rg.getBoundingClientRect();
    const W = tr.width || ctx.measureText(span.firstChild.textContent.trim()).width;
    const cap = ctx.measureText('H').actualBoundingBoxAscent || F * .72;
    return { W, F, baseline, cap };
  }

  /* ───────── layers: back (behind letters) + front ───────── */
  function layers(span, F) {
    span.querySelectorAll('.flora').forEach((n) => n.remove());
    const mk = (cls) => {
      const svg = el('svg', { class: `flora ${cls}`, 'aria-hidden': 'true', focusable: 'false', style: `--k:${(F / 130).toFixed(3)}` });
      svg.defs = el('defs', {}, svg);
      const g = (id, type, stops, attrs = {}) => {
        const gr = el(type, Object.assign({ id }, attrs), svg.defs);
        stops.forEach(([o, c]) => el('stop', { offset: o, style: `stop-color:${c}` }, gr));
      };
      svg.ids = { nod: nid(), petal: nid(), glow: nid(), grain: nid(), spark: nid(), pod: nid() };
      g(svg.ids.nod, 'radialGradient', [[0, 'var(--fl-nod-hi)'], [.55, 'var(--fl-nod)'], [1, 'var(--fl-nod-s)']], { cx: .38, cy: .34, r: .7 });
      g(svg.ids.petal, 'radialGradient', [[0, 'var(--fl-petal-c)'], [.45, 'var(--fl-petal-m)'], [1, 'var(--fl-petal)']], { cx: .42, cy: .9, r: .95 });
      g(svg.ids.grain, 'linearGradient', [[0, 'var(--fl-grain-hi)'], [.55, 'var(--fl-grain)'], [1, 'var(--fl-grain-lo)']], { x1: 0, y1: 0, x2: 0, y2: 1 });
      g(svg.ids.pod, 'linearGradient', [[0, 'var(--fl-pod-hi)'], [1, 'var(--fl-pod)']], { x1: 0, y1: 0, x2: 1, y2: 1 });
      const glow = el('radialGradient', { id: svg.ids.glow }, svg.defs);
      el('stop', { offset: 0, style: 'stop-color:var(--fl-glow);stop-opacity:.95' }, glow);
      el('stop', { offset: .35, style: 'stop-color:var(--fl-glow);stop-opacity:.35' }, glow);
      el('stop', { offset: 1, style: 'stop-color:var(--fl-glow);stop-opacity:0' }, glow);
      const sp = el('radialGradient', { id: svg.ids.spark }, svg.defs);
      el('stop', { offset: 0, style: 'stop-color:var(--fl-spark);stop-opacity:1' }, sp);
      el('stop', { offset: .4, style: 'stop-color:var(--fl-spark);stop-opacity:.4' }, sp);
      el('stop', { offset: 1, style: 'stop-color:var(--fl-spark);stop-opacity:0' }, sp);
      span.appendChild(svg);
      return svg;
    };
    return { back: mk('flora--back'), front: mk('flora--front') };
  }
  const url = (svg, k) => `url(#${svg.ids[k]})`;

  /* ═════════════════ LEGUME PARTS ═════════════════ */
  function leaflet(par, x, y, rot, s) {
    const g = el('g', { transform: `translate(${f(x)},${f(y)}) rotate(${f(rot)})` }, par);
    const outline = `M0,0 C${f(s * .16)},${f(-s * .46)} ${f(s * .8)},${f(-s * .47)} ${f(s)},0 C${f(s * .8)},${f(s * .47)} ${f(s * .16)},${f(s * .46)} 0,0Z`;
    el('path', { d: outline, class: 'fl-leaf' }, g);
    el('path', { d: `M0,0 C${f(s * .16)},${f(-s * .46)} ${f(s * .8)},${f(-s * .47)} ${f(s)},0 C${f(s * .6)},${f(-s * .05)} ${f(s * .3)},${f(-s * .03)} 0,0Z`, class: 'fl-leaf-hi' }, g);
    let v = `M${f(s * .05)},0 Q${f(s * .5)},${f(-s * .03)} ${f(s * .93)},0`;
    [.26, .46, .66].forEach((k) => {
      const e = .3 * (1.05 - k * .55);
      v += ` M${f(s * k)},${f(-s * .015)} Q${f(s * (k + .1))},${f(-s * .1)} ${f(s * (k + .2))},${f(-s * e)}`;
      v += ` M${f(s * k)},${f(s * .005)} Q${f(s * (k + .1))},${f(s * .1)} ${f(s * (k + .2))},${f(s * e)}`;
    });
    el('path', { d: v, class: 'fl-vein' }, g);
    el('path', { d: outline, class: 'fl-ink' }, g);
    return g;
  }

  function coilPath(x, y, head, dir, s, r) {
    const pts = [[x, y]];
    const n = 46, turns = 1.5 + r() * 1;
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

  function peaLeaf(par, x, y, ang, s, delay, r) {
    const g = el('g', { transform: `translate(${f(x)},${f(y)}) rotate(${f(ang)})` }, par);
    const gi = el('g', {}, g);
    leaflet(gi, 0, 0, -122 + r() * 10, s * .5);           // stipules
    leaflet(gi, 0, 0, 122 - r() * 10, s * .5);
    el('path', { d: `M0,0 Q${f(s * .9)},${f(-s * .14)} ${f(s * 1.72)},${f(-s * .06)}`, class: 'fl-petiole' }, gi);
    const pairs = r() > .45 ? [[.52, 64], [1.12, 54]] : [[.7, 58]];
    pairs.forEach(([k, a]) => {
      const px = s * k, py = -s * .1;
      leaflet(gi, px, py, -a - r() * 10, s * (.68 + r() * .1));
      leaflet(gi, px, py, a + r() * 10, s * (.68 + r() * .1));
    });
    el('path', { d: coilPath(s * 1.72, -s * .06, rad(-12), r() > .5 ? 1 : -1, s * 1.1, r), class: 'fl-tendril' }, gi);
    pop(gi, delay, 700, 'scale(0) rotate(-35deg)');
  }

  function peaFlower(par, x, y, rot, z, delay) {
    const g = el('g', { transform: `translate(${f(x)},${f(y)}) rotate(${f(rot)})` }, par);
    const gi = el('g', {}, g);
    const P = (str) => str.replace(/-?\d*\.?\d+/g, (n) => f(parseFloat(n) * z));
    const std = P('M.3,0 C-.28,-.1 -.2,-1.08 .3,-1.04 C.36,-.95 .42,-.95 .48,-1.04 C1,-1.08 1.02,-.1 .46,0Z');
    const svg = par.ownerSVGElement || par;
    el('path', { d: std, class: 'fl-petal', fill: url(svg, 'petal') }, gi);
    el('path', { d: P('M.38,-.06 L.08,-.62 M.38,-.06 L.22,-.9 M.38,-.06 L.4,-.96 M.38,-.06 L.58,-.92 M.38,-.06 L.74,-.66'), class: 'fl-pvein' }, gi);
    el('path', { d: std, class: 'fl-ink' }, gi);
    const wing = P('M.16,-.05 C.44,-.46 .96,-.44 1.04,-.14 C.94,.08 .5,.12 .16,-.05Z');
    el('path', { d: wing, class: 'fl-petal-w' }, gi);
    el('path', { d: wing, class: 'fl-ink' }, gi);
    const keel = P('M.2,.02 C.55,.09 .9,.02 1.08,-.1 C.94,.16 .5,.22 .2,.09Z');
    el('path', { d: keel, class: 'fl-keel' }, gi);
    el('path', { d: keel, class: 'fl-ink' }, gi);
    const calyx = P('M-.04,-.1 L.3,-.17 L.2,-.05 L.36,.01 L.2,.07 L.32,.14 L-.04,.1Z');
    el('path', { d: calyx, class: 'fl-leaf' }, gi);
    el('path', { d: calyx, class: 'fl-ink' }, gi);
    pop(gi, delay, 800, 'scale(0) rotate(-60deg)');
  }

  function flowerCluster(par, x, y, up, F, delay, r) {
    const len = F * (.22 + r() * .1);
    const dir = r() > .5 ? 1 : -1;
    const ex = x + dir * len * .45, ey = y + up * len;
    const ped = el('path', { d: `M${f(x)},${f(y)} Q${f(x + dir * len * .05)},${f(y + up * len * .7)} ${f(ex)},${f(ey)}`, class: 'fl-petiole fl-thin' }, par);
    drawStroke(ped, delay, 400);
    peaFlower(par, ex, ey, (up < 0 ? -20 : 160) + dir * 25, F * .13, delay + 300);
    if (r() > .35) peaFlower(par, ex - dir * F * .05, ey - up * F * .05, (up < 0 ? 15 : 200) - dir * 30, F * .1, delay + 480);
  }

  function pod(par, x, y, ang, F, delay, r) {
    const svg = par.ownerSVGElement || par;
    const g = el('g', { transform: `translate(${f(x)},${f(y)}) rotate(${f(ang)})` }, par);
    const gi = el('g', {}, g);
    const Lp = F * (.42 + r() * .12), bend = (r() > .5 ? 1 : -1) * F * .07;
    el('path', { d: `M0,0 Q${f(F * .02)},${f(F * .04)} 0,${f(F * .07)}`, class: 'fl-petiole fl-thin' }, gi);
    const ln = line([[0, F * .07], [bend * .5, F * .07 + Lp * .35], [bend, F * .07 + Lp * .7], [bend * .6, F * .07 + Lp]]);
    const w = (t) => F * .105 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.02)), .55) + F * .006;
    el('path', { d: ribbon(ln, w), fill: url(svg, 'pod'), class: 'fl-pod' }, gi);
    [.2, .38, .56, .74].forEach((t) => {
      const q = ln.at(t);
      el('circle', { cx: f(q.x + q.nx * F * .008), cy: f(q.y + q.ny * F * .008), r: f(F * .032), class: 'fl-pea' }, gi);
    });
    const { l } = sides(ln, (t) => w(t) * .92);
    el('path', { d: smoothPath(l), class: 'fl-seam' }, gi);
    el('path', { d: ribbon(ln, w), class: 'fl-ink' }, gi);
    const tip = ln.at(1);
    el('path', { d: `M${f(tip.x)},${f(tip.y)} q${f(F * .02)},${f(F * .03)} ${f(F * .04)},${f(F * .01)}`, class: 'fl-petiole fl-thin' }, gi);
    pop(gi, delay, 900, 'scale(.2,0)');
  }

  function nodule(par, x, y, F, r, store, delay) {
    const svg = par.ownerSVGElement || par;
    const g = el('g', { transform: `translate(${f(x)},${f(y)})` }, par);
    const gi = el('g', { class: 'fl-nod-g' }, g);
    const lobes = 1 + Math.floor(r() * 3);
    for (let i = 0; i < lobes; i++) {
      const rr = F * (.02 + r() * .015);
      const ox = (r() - .5) * F * .035, oy = (r() - .5) * F * .03;
      el('ellipse', { cx: f(ox), cy: f(oy), rx: f(rr * 1.18), ry: f(rr), transform: `rotate(${f(r() * 180)} ${f(ox)} ${f(oy)})`, fill: url(svg, 'nod'), class: 'fl-nodule' }, gi);
      for (let k = 0; k < 2; k++) el('circle', { cx: f(ox + (r() - .5) * rr), cy: f(oy + (r() - .2) * rr * .8), r: f(rr * .09), class: 'fl-lenticel' }, gi);
      el('ellipse', { cx: f(ox - rr * .35), cy: f(oy - rr * .4), rx: f(rr * .35), ry: f(rr * .2), class: 'fl-nod-shine' }, gi);
    }
    store.push([x, y]);
    pop(gi, delay, 700, 'scale(0)');
  }

  function rootSystem(par, x, y, F, delay, r, store, scale = 1) {
    const svg = par.ownerSVGElement || par;
    const depth = F * (.26 + r() * .14) * scale;
    const pts = [[x, y]];
    for (let i = 1; i <= 5; i++) pts.push([x + (r() - .5) * F * .07, y + depth * i / 5]);
    const ln = line(pts);
    const w = (t) => F * .02 * scale * (1 - t) + F * .002;
    const mainG = growG(par, svg, ln, F * .05, delay, 700);
    el('path', { d: ribbon(ln, w), class: 'fl-root' }, mainG);
    el('path', { d: ribbon(ln, w), class: 'fl-ink fl-ink-soft' }, mainG);

    // root hairs
    let hairs = '';
    for (let i = 0; i < 16; i++) {
      const q = ln.at(.15 + r() * .8), s = r() > .5 ? 1 : -1, hl = F * (.012 + r() * .016);
      hairs += `M${f(q.x)},${f(q.y)} l${f(q.nx * s * hl + hl * .3)},${f(q.ny * s * hl + hl * .4)} `;
    }
    fade(el('path', { d: hairs, class: 'fl-hair' }, par), delay + 600, 700);

    // lateral roots + nodules
    const tips = [];
    [.32, .55, .78].forEach((t, i) => {
      if (r() < .25) return;
      const q = ln.at(t), dir = i % 2 ? 1 : -1, len = F * (.08 + r() * .07) * scale;
      const lpts = [[q.x, q.y], [q.x + dir * len * .5, q.y + len * .15], [q.x + dir * len, q.y + len * .45]];
      const lln = line(lpts);
      const lg = growG(par, svg, lln, F * .03, delay + 380 + i * 90, 420);
      el('path', { d: ribbon(lln, (tt) => F * .009 * (1 - tt) + F * .0015), class: 'fl-root' }, lg);
      tips.push(lln.at(.85 + r() * .15), lln.at(.45));
    });
    tips.push(ln.at(.92), ln.at(.6));
    tips.forEach((q, i) => { if (r() > .2) nodule(par, q.x, q.y, F * scale, r, store, delay + 800 + i * 110); });
  }

  /* ═════════════════ BUILD: AYUSHMAN ═════════════════ */
  function buildLegume() {
    const { W, F, baseline, cap } = measure(first);
    const L = layers(first, F);
    const r = rng(20270115);
    const top = baseline - cap, nodStore = [];
    const VINE = 2600;

    // weave intervals → front / back
    const cuts = [];
    let xx = -F, front = true;
    while (xx < W + F) { const len = F * (.28 + r() * .5); cuts.push([xx, xx + len, front]); xx += len; front = !front; }
    const isFront = (x) => (cuts.find((c) => x >= c[0] && x < c[1]) || [0, 0, true])[2];
    const clipId = nid();
    const cp = el('clipPath', { id: clipId }, L.front.defs);
    cuts.filter((c) => c[2]).forEach((c) => el('rect', { x: f(c[0]), y: f(-F * 2), width: f(c[1] - c[0]), height: f(F * 5) }, cp));
    const layerAt = (x) => (isFront(x) ? L.front : L.back);

    function vine(pts, w0, w1, delay, dur) {
      const ln = line(pts);
      const w = (t) => w0 * (1 - t) + w1 * t;
      const d = ribbon(ln, w);
      const hi = smoothPath(ln.s.filter((_, i) => i % 2 === 0).map((q) => [q.x + q.nx * w(q.t) * .22, q.y + q.ny * w(q.t) * .22]));
      [L.back, L.front].forEach((svg) => {
        const g = growG(svg, svg, ln, w0 * 3, delay, dur);
        if (svg === L.front) g.setAttribute('clip-path', `url(#${clipId})`);
        el('path', { d, class: 'fl-stem' }, g);
        el('path', { d: hi, class: 'fl-stem-hi' }, g);
        el('path', { d, class: 'fl-ink' }, g);
      });
      return ln;
    }

    // main vine
    const steps = Math.max(6, Math.round(W / (F * .62)));
    const pts = [[-F * .34, baseline + F * .1], [-F * .16, baseline - cap * .15]];
    for (let i = 0; i <= steps; i++) {
      const up = i % 2 === 0;
      pts.push([(i / steps) * W + (r() - .5) * F * .22,
        up ? top + cap * (-.08 + r() * .28) : baseline - cap * (r() * .2) + F * .02]);
    }
    pts.push([W + F * .25, baseline - cap * .6], [W + F * .32, baseline - cap * .95]);
    const main = vine(pts, F * .036, F * .012, START, VINE);
    const tAt = (t) => START + t * VINE;

    // secondary vine (thinner, opposite phase)
    const pts2 = [];
    const s2 = Math.max(3, Math.round(steps * .5));
    const x0 = W * (.32 + r() * .1);
    for (let i = 0; i <= s2; i++) {
      pts2.push([x0 + (i / s2) * W * .5, i % 2 ? top + cap * (.05 + r() * .2) : baseline - cap * (.1 + r() * .2)]);
    }
    const sec = vine(pts2, F * .02, F * .008, START + VINE * .45, VINE * .6);

    // terminal tendril curl at the vine tip
    const tipQ = main.at(1);
    const curl = el('path', { d: coilPath(tipQ.x, tipQ.y, rad(tipQ.ang), -1, F * .35, r), class: 'fl-tendril fl-tendril--thick' }, L.front);
    drawStroke(curl, START + VINE - 100, 700);

    // nodes along the main vine
    const nodes = Math.round(main.L / (F * .32));
    let side = 1;
    for (let i = 1; i < nodes; i++) {
      const t = i / nodes + (r() - .5) * .015, q = main.at(t);
      const par = layerAt(q.x);
      side = -side;
      const roll = r();
      if (roll < .62) peaLeaf(par, q.x, q.y, q.ang + side * (48 + r() * 30), F * (.17 + r() * .05), tAt(t) + 120, r);
      else if (roll < .78 && q.y < baseline - cap * .45) flowerCluster(L.front, q.x, q.y, -1, F, tAt(t) + 150, r);
      else {
        const tp = el('path', { d: coilPath(q.x, q.y, rad(q.ang + side * 70), side, F * (.16 + r() * .1), r), class: 'fl-tendril' }, par);
        drawStroke(tp, tAt(t) + 150, 600);
      }
    }
    // a few leaves + flowers on the secondary vine
    for (let i = 1; i < 5; i++) {
      const t = i / 5, q = sec.at(t);
      if (i === 2) flowerCluster(L.front, q.x, q.y, -1, F * .9, START + VINE * (.45 + .6 * t) + 150, r);
      else peaLeaf(layerAt(q.x), q.x, q.y, q.ang + (i % 2 ? 60 : -60), F * .14, START + VINE * (.45 + .6 * t) + 100, r);
    }

    // troughs → roots + nodules, and some hanging pods
    const troughs = [];
    for (let i = 2; i < main.s.length - 2; i++) {
      const a = main.s[i - 2].y, b = main.s[i].y, c = main.s[i + 2].y;
      if (b >= a && b > c && b > baseline - cap * .35) { troughs.push(main.s[i]); i += 6; }
    }
    troughs.forEach((q, i) => {
      if (q.x < -F * .2 || q.x > W + F * .2) return;
      if (i % 3 === 1) pod(L.front, q.x + F * .04, q.y, -8 + r() * 16, F, tAt(q.t) + 300, r);
      rootSystem(L.front, q.x, q.y + F * .01, F, tAt(q.t) + 200, r, nodStore);
      if (r() > .55) rootSystem(L.front, q.x + F * .09, q.y, F, tAt(q.t) + 380, r, nodStore, .7);
    });

    return { L, F, nodStore };
  }

  /* ═════════════════ RICE PARTS ═════════════════ */
  function swayGroup(par, x, base, slow) {
    const g = el('g', { class: `fl-sway${slow ? ' fl-sway--slow' : ''}` }, par);
    g.style.transformOrigin = `${f(x)}px ${f(base)}px`;
    g.style.animationDelay = `${(-Math.random() * 6).toFixed(2)}s`;
    return g;
  }

  function blade(par, x, base, len, lean, dir, wmax, delay, r) {
    const svg = par.ownerSVGElement || par;
    const droop = .25 + r() * .45;
    const pts = [[x, base],
      [x + lean * len * .25, base - len * .42],
      [x + lean * len * .5 + dir * len * .08, base - len * .8],
      [x + lean * len * .62 + dir * len * (.22 + droop * .2), base - len * (.98 - droop * .05)],
      [x + lean * len * .7 + dir * len * (.3 + droop * .4), base - len * (.95 - droop * .35)]];
    const ln = line(pts);
    const w = (t) => wmax * (.55 + .45 * Math.sin(Math.min(t / .3, 1) * Math.PI / 2)) * Math.pow(1 - t, .85) + .3;
    const sg = swayGroup(par, x, base);
    const g = growG(sg, svg, ln, wmax * 2.6, delay, 1000);
    const tw = r() > .5 ? 1 : -1;
    el('path', { d: half(ln, w, tw), class: 'fl-blade' }, g);
    el('path', { d: half(ln, w, -tw), class: 'fl-blade-hi' }, g);
    el('path', { d: smoothPath(ln.s.filter((_, i) => i % 3 === 0 && i < ln.s.length * .9).map((q) => [q.x, q.y])), class: 'fl-blade-vein' }, g);
    el('path', { d: ribbon(ln, w), class: 'fl-ink' }, g);
  }

  function grain(par, x, y, rot, gz, delay, awn, store) {
    const svg = par.ownerSVGElement || par;
    const g = el('g', { transform: `translate(${f(x)},${f(y)}) rotate(${f(rot)})` }, par);
    const gi = el('g', { class: 'fl-grain-g' }, g);
    el('path', { d: `M0,0 L${f(gz * .18)},0`, class: 'fl-pedicel' }, gi);
    const hull = `M${f(gz * .16)},0 C${f(gz * .28)},${f(-gz * .36)} ${f(gz * .86)},${f(-gz * .38)} ${f(gz * 1.08)},0 C${f(gz * .86)},${f(gz * .38)} ${f(gz * .28)},${f(gz * .36)} ${f(gz * .16)},0Z`;
    el('path', { d: hull, fill: url(svg, 'grain'), class: 'fl-grain' }, gi);
    el('path', { d: `M${f(gz * .24)},${f(-gz * .02)} C${f(gz * .5)},${f(-gz * .1)} ${f(gz * .8)},${f(-gz * .1)} ${f(gz * 1.04)},0`, class: 'fl-ridge' }, gi);
    el('path', { d: hull, class: 'fl-ink' }, gi);
    if (awn) el('path', { d: `M${f(gz * 1.08)},0 q${f(gz * .3)},${f(-gz * .05)} ${f(gz * .55)},${f(-gz * .2)}`, class: 'fl-awn' }, gi);
    store.push([x, y]);
    pop(gi, delay, 500, 'scale(0) rotate(30deg)');
  }

  function culmPanicle(par, x, base, h, dir, F, delay, r, store) {
    const svg = par.ownerSVGElement || par;
    const pts = [[x, base], [x + dir * F * .015, base - h * .5], [x + dir * F * .05, base - h * .9],
      [x + dir * h * .17, base - h * 1.04], [x + dir * h * .34, base - h * .95], [x + dir * h * .45, base - h * .74]];
    const ln = line(pts);
    const sg = swayGroup(par, x, base, true);
    const DUR = 1300;
    const w = (t) => (t < .6 ? F * .016 * (1 - t * .6) : F * .009 * (1 - (t - .6) * 1.6)) + .4;
    const g = growG(sg, svg, ln, F * .04, delay, DUR);
    el('path', { d: ribbon(ln, w), class: 'fl-culm' }, g);
    el('path', { d: ribbon(ln, w), class: 'fl-ink fl-ink-soft' }, g);
    [.22, .44].forEach((t) => { const q = ln.at(t); el('path', { d: `M${f(q.x - q.nx * F * .012)},${f(q.y - q.ny * F * .012)} L${f(q.x + q.nx * F * .012)},${f(q.y + q.ny * F * .012)}`, class: 'fl-node' }, g); });

    // flag leaf
    blade(sg, x + dir * F * .01, base - h * .38, h * .62, -dir * .25, -dir, F * .045, delay + 300, r);

    // panicle branches + spikelets
    const gz = F * .085;
    for (let b = 0; b < 6; b++) {
      const t = .62 + b * .07;
      const q = ln.at(t), td = delay + DUR * t;
      const s = b % 2 ? 1 : -1;
      const ba = q.ang + s * (28 + r() * 18) + 8 * dir;
      const bl = F * (.08 + r() * .06);
      const ex = q.x + Math.cos(rad(ba)) * bl, ey = q.y + Math.sin(rad(ba)) * bl + F * .02;
      const br = el('path', { d: `M${f(q.x)},${f(q.y)} Q${f((q.x + ex) / 2)},${f((q.y + ey) / 2 - F * .01)} ${f(ex)},${f(ey)}`, class: 'fl-pedicel fl-branch' }, sg);
      drawStroke(br, td, 350);
      const n = 2 + Math.floor(r() * 2);
      for (let k = 0; k < n; k++) {
        const kk = (k + 1) / (n + .3);
        const gx = q.x + (ex - q.x) * kk, gy = q.y + (ey - q.y) * kk;
        grain(sg, gx, gy, ba + (k % 2 ? 35 : -35), gz * (.85 + r() * .25), td + 250 + k * 90, r() > .6, store);
      }
    }
    const tq = ln.at(1);
    grain(sg, tq.x, tq.y, tq.ang + 5, gz, delay + DUR + 200, true, store);
  }

  /* ═════════════════ BUILD: MALLICK ═════════════════ */
  function buildRice() {
    const { W, F, baseline, cap } = measure(last);
    const L = layers(last, F);
    const r = rng(20261215);
    const T0 = START + 1100, grainStore = [];
    const by = baseline + F * .04;

    // soil line + specks
    const soil = el('path', { d: `M${f(-F * .15)},${f(by)} C${f(W * .3)},${f(by + F * .03)} ${f(W * .7)},${f(by - F * .02)} ${f(W + F * .2)},${f(by + F * .01)}`, class: 'fl-soil' }, L.back);
    fade(soil, T0 - 400, 1200);
    let specks = '';
    for (let i = 0; i < 30; i++) specks += `M${f(r() * W)},${f(by + F * (.01 + r() * .05))} h.01 `;
    fade(el('path', { d: specks, class: 'fl-speck' }, L.back), T0 - 200, 1200);

    const clumps = Math.max(6, Math.round(W / (F * .38)));
    for (let c = 0; c < clumps; c++) {
      const cx = (c + .5) / clumps * W + (r() - .5) * F * .14;
      const delay = T0 + (cx / W) * 1000;
      const nb = 3 + Math.floor(r() * 2);
      for (let b = 0; b < nb; b++) {
        const lean = (b - (nb - 1) / 2) * .3 + (r() - .5) * .2;
        const dir = lean >= 0 ? 1 : -1;
        const par = r() < .4 ? L.back : L.front;
        blade(par, cx + (b - nb / 2) * F * .018, by, cap * (.5 + r() * .6), lean, dir, F * (.042 + r() * .014), delay + b * 80, r);
      }
      if (c % 2 === 0 || r() > .85) {
        culmPanicle(L.front, cx, by, cap * (1.18 + r() * .3), r() > .5 ? 1 : -1, F, delay + 200, r, grainStore);
      }
    }
    return { L, F, grainStore };
  }

  /* ═════════════════ HOVER: fireflies & sparks ═════════════════ */
  function particles(state, store, kind) {
    if (reduce || !state || !store.length) return;
    const svg = state.L.front, F = state.F;
    const n = kind === 'bug' ? 18 : 16;
    for (let i = 0; i < n; i++) {
      const [sx, sy] = store[Math.floor(Math.random() * store.length)];
      const g = el('g', { class: kind === 'bug' ? 'fl-bug' : 'fl-spark' }, svg);
      el('circle', { r: f(F * (kind === 'bug' ? .1 : .06)), fill: url(svg, kind === 'bug' ? 'glow' : 'spark') }, g);
      if (kind === 'bug') {
        el('path', { d: `M${f(-F * .034)},0 q${f(-F * .015)},${f(-F * .014)} ${f(-F * .03)},0 t${f(-F * .03)},0`, class: 'fl-flagellum' }, g);
        el('rect', { x: f(-F * .034), y: f(-F * .012), width: f(F * .068), height: f(F * .024), rx: f(F * .012), class: 'fl-rod' }, g);
      } else {
        el('circle', { r: f(F * .007), class: 'fl-pollen' }, g);
      }
      const frames = [];
      let x = sx, y = sy, a = Math.random() * 360;
      const hops = 5;
      for (let k = 0; k <= hops; k++) {
        const op = k === 0 || k === hops ? 0 : (k % 2 ? 1 : .45);
        frames.push({ transform: `translate(${f(x)}px,${f(y)}px) rotate(${f(a)}deg)`, opacity: op });
        x += (Math.random() - .5) * F * (kind === 'bug' ? .55 : .3);
        y -= F * (kind === 'bug' ? .1 + Math.random() * .22 : .08 + Math.random() * .14);
        a += (Math.random() - .5) * 120;
      }
      const anim = g.animate(frames, { duration: 2600 + Math.random() * 1800, delay: i * 70, easing: 'ease-in-out', fill: 'both' });
      anim.onfinish = () => g.remove();
    }
  }

  const S = {};
  function hover(span, key, kind) {
    let lastT = 0;
    span.addEventListener('mouseenter', () => {
      span.classList.add('fl-hover');
      const now = performance.now();
      if (now - lastT < 900) return;
      lastT = now;
      const st = S[key];
      particles(st, kind === 'bug' ? st?.nodStore || [] : st?.grainStore || [], kind);
    });
    span.addEventListener('mouseleave', () => span.classList.remove('fl-hover'));
  }
  hover(first, 'first', 'bug');
  hover(last, 'last', 'spark');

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

  h1.addEventListener('click', () => build(true));

  let tId;
  window.addEventListener('resize', () => {
    if (Math.abs(window.innerWidth - lastW) < 40) return;
    clearTimeout(tId);
    tId = setTimeout(() => build(false), 220);
  });
})();
