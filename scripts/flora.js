/* ════════════════════════════════════════
   FLORA — hand-built botanical lettering
   "Ayushman" → legume vine, trifoliate leaves,
                tendrils, roots with nodules
   "Mallick"  → rice blades and grain panicles
════════════════════════════════════════ */
(function initFlora() {
  const first = document.querySelector('.hero-name-first');
  const last  = document.querySelector('.hero-name-last');
  if (!first || !last || !window.SVGElement) return;

  const NS = 'http://www.w3.org/2000/svg';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const START = 700; // ms – lets the hero text reveal first

  /* ── helpers ── */
  function rng(seed) {                       // mulberry32: same plant every visit
    return function () {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const el = (tag, attrs, parent) => {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  };
  const f = (n) => n.toFixed(1);

  function smoothPath(pts) {                 // Catmull-Rom → cubic Bézier
    let d = `M${f(pts[0][0])},${f(pts[0][1])}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
      const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      d += ` C${f(c1[0])},${f(c1[1])} ${f(c2[0])},${f(c2[1])} ${f(p2[0])},${f(p2[1])}`;
    }
    return d;
  }

  /* ── animation primitives ── */
  function draw(path, delay, dur) {
    if (reduceMotion) return;
    const len = path.getTotalLength();
    path.style.strokeDasharray = len;
    path.animate(
      [{ strokeDashoffset: len }, { strokeDashoffset: 0 }],
      { duration: dur, delay, easing: 'cubic-bezier(.45,.05,.3,1)', fill: 'both' }
    );
  }
  function pop(g, delay, dur = 520, from = 'scale(0)') {
    if (reduceMotion) return;
    g.style.transformOrigin = '0 0';
    g.animate(
      [{ transform: from, opacity: 0 }, { transform: 'scale(1.08)', opacity: 1, offset: .75 }, { transform: 'scale(1)', opacity: 1 }],
      { duration: dur, delay, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'both' }
    );
  }

  /* ── measure a word: width, baseline, cap height ── */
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
    ctx.letterSpacing = cs.letterSpacing;
    const m = ctx.measureText(span.firstChild.textContent.trim());
    const cap = ctx.measureText('H').actualBoundingBoxAscent || F * .72;
    return { W: m.width || sr.width, H: sr.height, F, baseline, cap };
  }

  function makeSvg(span, cls) {
    span.querySelector('.flora')?.remove();
    const svg = el('svg', { class: `flora ${cls}`, 'aria-hidden': 'true', focusable: 'false' });
    span.appendChild(svg);
    return svg;
  }

  /* ════════ LEGUME — "Ayushman" ════════ */
  function trifoliate(parent, x, y, ang, s, delay) {
    const g  = el('g', { transform: `translate(${f(x)},${f(y)}) rotate(${f(ang)})` }, parent);
    const gi = el('g', {}, g);
    const pet = s * .55;
    el('path', { d: `M0,0 L${f(pet)},0`, class: 'fl-stem fl-thin' }, gi);
    const leaflet = `M0,0 C${f(s*.35)},${f(-s*.38)} ${f(s*.85)},${f(-s*.3)} ${f(s)},0 C${f(s*.85)},${f(s*.3)} ${f(s*.35)},${f(s*.38)} 0,0Z`;
    [-52, 0, 52].forEach((a, i) => {
      const lg = el('g', { transform: `translate(${f(pet)},0) rotate(${a}) scale(${i === 1 ? 1 : .82})` }, gi);
      el('path', { d: leaflet, class: 'fl-leaf' }, lg);
      el('path', { d: `M${f(s*.08)},0 L${f(s*.82)},0`, class: 'fl-vein' }, lg);
    });
    pop(gi, delay);
  }

  function tendril(parent, x, y, dir, s, delay, r) {
    // coil whose curvature tightens toward the tip, like a real pea tendril
    const pts = [[x, y]];
    const n = 48, turns = 1.7 + r() * .9;
    let px = x, py = y, head = -Math.PI / 2 + dir * (.3 + r() * .5);
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      const step = (s / 16) * (1.15 - t * .85);
      head += dir * Math.pow(t, 1.5) * turns * Math.PI * 2 / n * 2.4;
      px += Math.cos(head) * step; py += Math.sin(head) * step;
      pts.push([px, py]);
    }
    const p = el('path', { d: smoothPath(pts), class: 'fl-stem fl-thin fl-noline' }, parent);
    draw(p, delay, 700);
  }

  function peaFlower(parent, x, y, s, delay) {
    const g  = el('g', { transform: `translate(${f(x)},${f(y)})` }, parent);
    const gi = el('g', {}, g);
    // standard petal (large, notched) + wings + keel, side view
    el('path', { d: `M0,0 C${f(-s*.9)},${f(-s*.2)} ${f(-s*.85)},${f(-s*1.25)} ${f(-s*.1)},${f(-s*1.05)} L0,${f(-s*.9)} L${f(s*.1)},${f(-s*1.05)} C${f(s*.85)},${f(-s*1.25)} ${f(s*.9)},${f(-s*.2)} 0,0Z`, class: 'fl-petal' }, gi);
    el('path', { d: `M0,0 C${f(s*.2)},${f(-s*.35)} ${f(s*.75)},${f(-s*.4)} ${f(s*.8)},${f(-s*.05)} C${f(s*.55)},${f(s*.12)} ${f(s*.2)},${f(s*.1)} 0,0Z`, class: 'fl-petal2' }, gi);
    el('path', { d: `M0,0 C${f(-s*.1)},${f(s*.12)} ${f(-s*.05)},${f(s*.3)} ${f(s*.12)},${f(s*.35)} L${f(-s*.05)},${f(s*.05)}Z`, class: 'fl-leaf' }, gi);
    pop(gi, delay, 600);
  }

  function rootWithNodules(parent, x, y, F, delay, r) {
    const depth = F * (.2 + r() * .12);
    const pts = [[x, y]];
    for (let i = 1; i <= 4; i++) pts.push([x + (r() - .5) * F * .09, y + depth * i / 4]);
    const root = el('path', { d: smoothPath(pts), class: 'fl-root' }, parent);
    draw(root, delay, 600);

    const nodules = [];
    // side rootlets
    [.45, .72].forEach((t, i) => {
      const base = pts[Math.round(t * 4)];
      const dir = i % 2 ? 1 : -1;
      const len = F * (.07 + r() * .06);
      const end = [base[0] + dir * len, base[1] + len * .55];
      const side = el('path', { d: `M${f(base[0])},${f(base[1])} Q${f(base[0] + dir * len * .5)},${f(base[1] + len * .05)} ${f(end[0])},${f(end[1])}`, class: 'fl-root fl-thin' }, parent);
      draw(side, delay + 350, 400);
      nodules.push(end);
    });
    nodules.push(pts[4]);
    nodules.push(pts[2]);

    nodules.forEach((p, i) => {
      const nr = F * (.018 + r() * .012);
      const g  = el('g', { transform: `translate(${f(p[0])},${f(p[1])})` }, parent);
      const gi = el('g', {}, g);
      el('ellipse', { cx: 0, cy: 0, rx: f(nr * 1.25), ry: f(nr), transform: `rotate(${f(r() * 180)})`, class: 'fl-nodule' }, gi);
      el('circle', { cx: f(-nr * .35), cy: f(-nr * .3), r: f(nr * .3), class: 'fl-nodule-hi' }, gi);
      pop(gi, delay + 650 + i * 110, 480);
    });
  }

  function buildLegume() {
    const { W, F, baseline, cap } = measure(first);
    const svg = makeSvg(first, 'flora--legume');
    const r = rng(20270115);
    const top = baseline - cap, low = baseline + F * .05;

    // weaving main vine
    const pts = [[-F * .28, baseline + F * .02], [-F * .12, baseline - cap * .25]];
    const steps = Math.max(7, Math.round(W / (F * .55)));
    for (let i = 0; i <= steps; i++) {
      const x = (i / steps) * W;
      const up = i % 2 === 0;
      const y = up ? top + cap * (-.05 + r() * .3) : low - cap * (r() * .22);
      pts.push([x + (r() - .5) * F * .2, y]);
    }
    pts.push([W + F * .22, baseline - cap * .55]);
    const vine = el('path', { d: smoothPath(pts), class: 'fl-stem fl-vine' }, svg);
    const VINE_T = 2400;
    draw(vine, START, VINE_T);

    const L = vine.getTotalLength();
    const at = (t) => vine.getPointAtLength(L * t);
    const ang = (t) => { const a = at(Math.max(0, t - .004)), b = at(Math.min(1, t + .004)); return Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI; };
    const timeAt = (t) => START + t * VINE_T;

    // leaves, tendrils, flowers along the vine
    const nLeaves = Math.round(steps * 1.7);
    for (let i = 0; i < nLeaves; i++) {
      const t = .06 + (i / nLeaves) * .9 + (r() - .5) * .03;
      const p = at(t), side = i % 2 ? 1 : -1;
      trifoliate(svg, p.x, p.y, ang(t) + side * (55 + r() * 30), F * (.12 + r() * .06), timeAt(t) + 120);
    }
    for (let i = 0; i < Math.round(steps * .6); i++) {
      const t = .1 + r() * .85, p = at(t);
      tendril(svg, p.x, p.y, r() > .5 ? 1 : -1, F * (.17 + r() * .1), timeAt(t) + 200, r);
    }
    for (let i = 0; i < 4; i++) {
      const t = .14 + i * .23 + r() * .06, p = at(t);
      peaFlower(svg, p.x, p.y - F * .02, F * .1, timeAt(t) + 400);
    }

    // roots + nodules hang from the low points (troughs) of the vine
    const troughs = [];
    let prev = at(0).y, rising = false;
    for (let i = 1; i <= 200; i++) {
      const t = i / 200, y = at(t).y;
      if (y < prev && !rising && prev > baseline - cap * .3) troughs.push(t - 1 / 200);
      rising = y < prev; prev = y;
    }
    troughs.forEach((t, i) => {
      const p = at(t);
      rootWithNodules(svg, p.x, p.y, F, timeAt(t) + 250, r);
      if (i % 2 === 0) rootWithNodules(svg, p.x + F * .1, p.y - F * .01, F * .8, timeAt(t) + 420, r);
    });
  }

  /* ════════ RICE — "Mallick" ════════ */
  function blade(parent, x, y, len, lean, w, delay, sway) {
    const g  = el('g', { transform: `translate(${f(x)},${f(y)})` }, parent);
    const gs = el('g', { class: 'fl-sway', style: `animation-delay:${(-sway).toFixed(2)}s` }, g);
    const gi = el('g', {}, gs);
    const tx = lean * len, ty = -len;
    el('path', {
      d: `M${f(-w)},0 Q${f(-w * .4 + tx * .35)},${f(ty * .62)} ${f(tx)},${f(ty)} Q${f(w * .6 + tx * .35)},${f(ty * .58)} ${f(w)},0Z`,
      class: 'fl-blade',
    }, gi);
    el('path', { d: `M0,0 Q${f(tx * .35)},${f(ty * .6)} ${f(tx * .97)},${f(ty * .97)}`, class: 'fl-vein' }, gi);
    if (!reduceMotion) {
      gi.style.transformOrigin = '0 0';
      gi.animate([{ transform: 'scale(.15,0)', opacity: 0 }, { transform: 'scale(1,1)', opacity: 1 }],
        { duration: 900, delay, easing: 'cubic-bezier(.2,.8,.25,1)', fill: 'both' });
    }
  }

  function panicle(parent, x, y, len, dir, F, delay, r, sway) {
    const g  = el('g', { transform: `translate(${f(x)},${f(y)})` }, parent);
    const gs = el('g', { class: 'fl-sway fl-sway--slow', style: `animation-delay:${(-sway).toFixed(2)}s` }, g);
    const d  = dir * len * (.42 + r() * .15);
    const stem = el('path', {
      d: `M0,0 C${f(dir * len * .05)},${f(-len * .75)} ${f(d * .55)},${f(-len * 1.08)} ${f(d)},${f(-len * .62)}`,
      class: 'fl-stem fl-panicle',
    }, gs);
    draw(stem, delay, 1000);
    const L = stem.getTotalLength();
    const n = 11;
    for (let i = 0; i < n; i++) {
      const t = .55 + (i / (n - 1)) * .45;
      const p = stem.getPointAtLength(L * t);
      const q = stem.getPointAtLength(Math.min(L, L * t + 1));
      const a = Math.atan2(q.y - p.y, q.x - p.x) * 180 / Math.PI;
      const side = i % 2 ? 1 : -1;
      const gg = el('g', { transform: `translate(${f(p.x)},${f(p.y)}) rotate(${f(a + side * 28)})` }, gs);
      const gi = el('g', {}, gg);
      const gl = F * .08;
      el('path', { d: `M0,0 L${f(gl * .25)},0`, class: 'fl-stem fl-thin' }, gi);
      el('ellipse', { cx: f(gl * .7), cy: 0, rx: f(gl * .5), ry: f(gl * .2), class: 'fl-grain' }, gi);
      pop(gi, delay + 750 + i * 70, 420);
    }
  }

  function buildRice() {
    const { W, F, baseline, cap } = measure(last);
    const svg = makeSvg(last, 'flora--rice');
    const r = rng(20261215);
    const T0 = START + 900;

    // soil line hint
    const soil = el('path', {
      d: `M${f(-F * .1)},${f(baseline + F * .04)} Q${f(W * .5)},${f(baseline + F * .07)} ${f(W + F * .15)},${f(baseline + F * .03)}`,
      class: 'fl-soil',
    }, svg);
    if (!reduceMotion) soil.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 1200, delay: T0 - 300, fill: 'both' });

    const clumps = Math.max(6, Math.round(W / (F * .42)));
    for (let c = 0; c < clumps; c++) {
      const cx = (c + .5) / clumps * W + (r() - .5) * F * .14;
      const by = baseline + F * .045;
      const delay = T0 + (cx / W) * 900;
      const nb = 2 + Math.floor(r() * 2);
      for (let b = 0; b < nb; b++) {
        const lean = (b - (nb - 1) / 2) * .22 + (r() - .5) * .15;
        const len = cap * (.55 + r() * .65);
        blade(svg, cx + (b - nb / 2) * F * .02, by, len, lean, F * .03, delay + b * 90, r() * 4);
      }
      if (c % 2 === 1 || r() > .55) {
        panicle(svg, cx, by, cap * (1.3 + r() * .35), r() > .5 ? 1 : -1, F, delay + 250, r, r() * 5);
      }
    }
  }

  /* ── build + rebuild on resize ── */
  let lastW = 0;
  function build() {
    lastW = window.innerWidth;
    try { buildLegume(); buildRice(); } catch (e) { /* decoration only */ }
  }
  (document.fonts?.ready || Promise.resolve()).then(build);

  let tId;
  window.addEventListener('resize', () => {
    if (Math.abs(window.innerWidth - lastW) < 40) return;
    clearTimeout(tId);
    tId = setTimeout(() => {
      const keep = reduceMotion;
      build();
      if (!keep) document.querySelectorAll('.flora *').forEach((n) => n.getAnimations?.().forEach((a) => {
        if (!n.classList?.contains('fl-sway')) a.finish();
      }));
    }, 220);
  });
})();
