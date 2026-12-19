/* XTGlobal "Vector" brand system: generative pattern engine.
   Every pattern is derived from the chevron in the XTGlobal logo and the
   existing site motif (xtg-motif.svg). Deterministic: same input, same output. */
const XT = (() => {
  const C = {
    midnight:'#0B0922', navy:'#120F33', n800:'#1E1A5C', n700:'#2A2470', n600:'#3B34A0', n500:'#4C44B8',
    sky:'#6E4BFF', sky3:'#B7A6FF', sky1:'#ECE8FF', sky7:'#5B3DF5',
    cloud:'#F4F2FA', mist:'#E2DFEE', slate:'#5B5A7A', slate3:'#A7A3C4', white:'#FFFFFF', copper:'#FF7A3D'
  };
  /* the brand chevron, exactly as published on xtglobal.com (xtg-motif.svg, 229.2 x 382) */
  const CHEV = 'M.344 0s112.343 168.172 112.343 190.56S0 382 0 382s77.833-52.415 135.352-100.275S229.2 190.56 229.2 190.56s-36.423-41.942-93.85-89.582S.344 0 .344 0z';
  const f = n => +n.toFixed(2);
  const wrap = (w, h, body, bg, par = 'xMidYMid slice') =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="${par}" aria-hidden="true">${bg ? `<rect width="${w}" height="${h}" fill="${bg}"/>` : ''}${body}</svg>`;
  /* chevron as a path, centred at x,y, height s */
  const chev = (x, y, s, fill, op = 1, rot = 0) => {
    const k = s / 382;
    return `<path d="${CHEV}" fill="${fill}"${op < 1 ? ` opacity="${f(op)}"` : ''} transform="translate(${f(x)} ${f(y)}) rotate(${rot}) scale(${f(k * 1000) / 1000}) translate(-114.6 -191)"/>`;
  };
  /* point inside a simple chevron polygon (for halftone masks) */
  const inChev = (px, py, cx, cy, s) => {
    const u = (cx - px) / s + .3, v = Math.abs(py - cy) / s;   // u: along arrow, v: off axis
    if (v > .5) return 0;
    const back = -.3 + v * 1.2, front = .05 + v * 1.2;          // chevron arm band
    return u > back && u < front + .38 ? 1 - Math.abs((u - (back + front + .38) / 2) / ((front + .38 - back) / 2)) * .35 : 0;
  };

  /* 01 SIGNAL BURST: radial dashes, dense and bright at the core (like a signal source) */
  function burst(o = {}) {
    const w = o.w || 800, h = o.h || 800, cx = o.cx ?? w / 2, cy = o.cy ?? h / 2;
    const rings = o.rings || 11, spokes = o.spokes || 24, gap = o.gap || 34, r0 = o.r0 || 34, col = o.c || C.sky;
    let s = '';
    for (let r = 0; r < rings; r++) {
      const t = r / (rings - 1), rad = r0 + r * gap;
      const len = (o.len || 22) * Math.max(.06, 1 - t * .95), sw = (o.sw || 7) * (1 - t * .55), op = (o.op || 1) * (1 - t * .75);
      for (let i = 0; i < spokes; i++) {
        const a = (i / spokes) * Math.PI * 2 + (o.rot || 0);
        const x1 = cx + Math.cos(a) * rad, y1 = cy + Math.sin(a) * rad;
        const x2 = cx + Math.cos(a) * (rad + len), y2 = cy + Math.sin(a) * (rad + len);
        if (x2 < -20 || x2 > w + 20 || y2 < -20 || y2 > h + 20) continue;
        s += `<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" stroke="${col}" stroke-width="${f(sw)}" stroke-linecap="round" opacity="${f(op)}"/>`;
      }
    }
    if (o.core !== false) s += chev(cx + 3, cy, (o.coreSize || 30), o.coreC || col);
    return wrap(w, h, s, o.bg);
  }

  /* 02 FORWARD FIELD: a grid of chevrons that grows toward the direction of travel */
  function field(o = {}) {
    const w = o.w || 800, h = o.h || 800, cols = o.cols || 14, rows = o.rows || 14, col = o.c || C.sky;
    const dx = w / cols, dy = h / rows; let s = '';
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const t = i / (cols - 1), wave = .5 + .5 * Math.sin((j / rows) * Math.PI);
      const sz = dy * (.12 + .62 * Math.pow(t, 1.4) * (.55 + .45 * wave));
      s += chev(dx * (i + .5), dy * (j + .5), sz, col, .18 + .82 * t);
    }
    return wrap(w, h, s, o.bg);
  }

  /* 03 THROUGHPUT: rows of vertical bars whose weight swells across the frame */
  function bars(o = {}) {
    const w = o.w || 800, h = o.h || 800, rows = o.rows || 10, n = o.n || 26, col = o.c || C.sky;
    const rh = h / rows, gx = w / n; let s = '';
    for (let j = 0; j < rows; j++) {
      const thick = j % 2 === 0;
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1);
        const bw = thick ? 1.5 + t * gx * .72 : 1 + (1 - t) * gx * .22;
        s += `<rect x="${f(i * gx + (gx - bw) / 2)}" y="${f(j * rh + rh * .1)}" width="${f(bw)}" height="${f(rh * .8)}" rx="${f(Math.min(bw / 2, 2))}" fill="${col}" opacity="${thick ? 1 : .55}"/>`;
      }
    }
    return wrap(w, h, s, o.bg);
  }

  /* 04 RAMP: stepped horizontal rules, long to short, like a launch countdown */
  function ramp(o = {}) {
    const w = o.w || 800, h = o.h || 800, n = o.n || 34, col = o.c || C.sky;
    const g = h / n; let s = '';
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), thick = i % 2 === 0;
      const len = w * (1 - t * .68) * (thick ? 1 : .86);
      s += `<rect x="0" y="${f(i * g)}" width="${f(len)}" height="${f(thick ? g * .52 : g * .14)}" rx="1" fill="${col}" opacity="${thick ? 1 : .6}"/>`;
    }
    return wrap(w, h, s, o.bg);
  }

  /* 05 HALFTONE CHEVRON: a dot screen that resolves into the brand chevron */
  function halftone(o = {}) {
    const w = o.w || 800, h = o.h || 800, step = o.step || 22, col = o.c || C.sky;
    const cx = o.cx ?? w * .5, cy = o.cy ?? h * .5, sz = o.size || Math.min(w, h) * .9;
    let s = '';
    for (let y = step / 2; y < h; y += step) for (let x = step / 2; x < w; x += step) {
      const m = inChev(x, y, cx, cy, sz);
      const d = Math.hypot(x - cx, y - cy) / Math.hypot(w, h);
      const r = m ? step * (.24 + .24 * m) : step * Math.max(.05, .16 - d * .22);
      s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${col}" opacity="${m ? 1 : .42}"/>`;
    }
    return wrap(w, h, s, o.bg);
  }

  /* 06 SUPERGRAPHIC: the chevron at architectural scale, cropped by the frame */
  function supergraphic(o = {}) {
    const w = o.w || 800, h = o.h || 800, col = o.c || C.sky, col2 = o.c2 || C.n700;
    const sz = o.size || h * 1.15, n = o.n || 3; let sp = o.spacing ?? w * .42; if (sp <= 1.5) sp *= w;
    let s = '';
    for (let i = 0; i < n; i++) {
      const last = i === n - 1;
      s += chev(w * (o.x0 ?? -.12) + i * sp, h * (o.y ?? .5), sz, last ? col : col2, last ? 1 : .5 + i * .22);
    }
    return wrap(w, h, s, o.bg);
  }

  /* 07 SLIPSTREAM: parallelogram slats taken from one chevron arm, thinning as they fall */
  function slip(o = {}) {
    const w = o.w || 800, h = o.h || 800, rows = o.rows || 9, cols = o.cols || 5, col = o.c || C.sky;
    const cw = w / cols, rh = h / rows; let s = '';
    for (let j = 0; j < rows; j++) {
      const t = j / (rows - 1), bw = Math.max(3, cw * .44 * (1 - t * .86));
      for (let i = -1; i < cols; i++) {
        const x = i * cw + cw * .3, y = j * rh;
        s += `<path d="M${f(x)} ${f(y)}h${f(bw)}l${f(cw * .56)} ${f(rh * .92)}h${f(-bw)}z" fill="${col}"/>`;
      }
    }
    return wrap(w, h, s, o.bg);
  }

  /* 08 ORBIT LINES: concentric arcs for diagrams (delivery arc, campus, timelines) */
  function arcs(o = {}) {
    const w = o.w || 800, h = o.h || 800, n = o.n || 9, col = o.c || C.sky; let s = '';
    for (let i = 0; i < n; i++) {
      const r = (i + 1) * (o.gap || 60);
      s += `<circle cx="${o.cx ?? w / 2}" cy="${o.cy ?? h}" r="${r}" fill="none" stroke="${col}" stroke-width="${i % 3 === 2 ? 1 : 1.6}" opacity="${f(.85 - i * .06)}"${i % 3 === 2 ? ' stroke-dasharray="2 6"' : ''}/>`;
    }
    return wrap(w, h, s, o.bg);
  }

  /* "Vector": the brand guide avatar. Two chevrons from the brand motif inside a ring. */
  function avatar(state = 'idle', size = 44) {
    /* "Vector" v3: a machined dial with the brand chevron raised in pegs, the same pegs as
       the hero sculpture. A rendered 64-frame loop: the pegs ripple, and the copper light
       on the rim shows the guide is awake. State only changes how fast the dial runs. */
    return `<span class="vx" data-state="${state}" style="width:${size}px;height:${size}px" aria-hidden="true"><i></i></span>`;
  }

  return { C, CHEV, chev, wrap, burst, field, bars, ramp, halftone, supergraphic, slip, arcs, avatar };
})();
if (typeof module !== 'undefined') module.exports = XT;
/* Footer: the real time in each office, and whether people are at their desks (9 to 18, weekdays). */
if (typeof document !== 'undefined') document.addEventListener('DOMContentLoaded', () => {
  const els = [...document.querySelectorAll('[data-tz]')]; if (!els.length) return;
  const tick = () => els.forEach(e => {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: e.dataset.tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23', weekday: 'short' }).formatToParts(new Date()).map(x => [x.type, x.value]));
    const on = !/Sat|Sun/.test(p.weekday) && +p.hour >= 9 && +p.hour < 18;
    e.querySelector('time').textContent = `${p.hour}:${p.minute}`; e.querySelector('small').textContent = on ? 'At work now' : 'Outside working hours'; e.classList.toggle('on', on);
  });
  tick(); setInterval(tick, 20000);
});

/* The guide's dock hides while the planner, the contact form or the footer is on screen. */
if (typeof document !== 'undefined') document.addEventListener('DOMContentLoaded', () => {
  const d = document.getElementById('dock'); if (!d) return; const seen = new Set();
  const io = new IntersectionObserver(es => { es.forEach(e => seen[e.isIntersecting ? 'add' : 'delete'](e.target)); d.classList.toggle('away', seen.size > 0); });
  document.querySelectorAll('#contact,.cta,.foot,#planner').forEach(e => io.observe(e));
});

/* Footer ribbon: the hero's pieces again, small, with the chevron always moving forward. They rise to the pointer. */
if (typeof document !== 'undefined') document.addEventListener('DOMContentLoaded', () => {
  const cv = document.querySelector('.ft-rib'); if (!cv) return; const g = cv.getContext('2d'), still = matchMedia('(prefers-reduced-motion:reduce)').matches, ROWS = 7;
  const peg = (a, b, c) => { const s = document.createElement('canvas'); s.width = s.height = 64; const x = s.getContext('2d'), q = x.createRadialGradient(24, 20, 2, 32, 32, 31); q.addColorStop(0, a); q.addColorStop(.45, b); q.addColorStop(1, c); x.fillStyle = q; x.beginPath(); x.arc(32, 32, 31, 0, 7); x.fill(); return s; };
  const dim = peg('#4A4770', '#2C2A4A', '#1B1A33'), lit = peg('#E4DCFF', '#8A6BFF', '#4527D6'); let W = 0, H = 0, mx = -1e4, my = 0, seen = false, raf = 0, heat = null, cols = 0, p = 0;
  const size = () => { const d = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); cols = Math.round(W / (H / ROWS)); p = W / cols; heat = new Float32Array(cols * ROWS); if (still || !raf) draw(0); };
  function draw(n) {
    g.clearRect(0, 0, W, H); const gap = Math.max(16, Math.round(cols / 4)), go = n / 1000 * 3.2;
    for (let i = 0; i < cols; i++) for (let j = 0; j < ROWS; j++) {
      const x = (i + .5) * p, y = (j + .5) * H / ROWS, k = i * ROWS + j, v = ((i + Math.abs(j - 3) * 1.25 - go) % gap + gap) % gap, band = Math.max(0, 1 - Math.abs(v - 3) / 2.6);
      const near = Math.max(0, 1 - Math.hypot(x - mx, y - my) / 90); heat[k] += (near - heat[k]) * .14; const a = Math.min(1, band + heat[k]), r = p * (.17 + .27 * a);
      g.globalAlpha = 1; g.drawImage(dim, x - r, y - r, r * 2, r * 2); if (a > .02) { g.globalAlpha = a; g.drawImage(lit, x - r, y - r, r * 2, r * 2); }
    }
  }
  const loop = n => { draw(n); raf = seen ? requestAnimationFrame(loop) : 0; };
  new ResizeObserver(size).observe(cv); if (still) return;
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && !raf) raf = requestAnimationFrame(loop); }).observe(cv);
  cv.addEventListener('pointermove', e => { const b = cv.getBoundingClientRect(); mx = e.clientX - b.left; my = e.clientY - b.top; }); cv.addEventListener('pointerleave', () => { mx = -1e4; });
});

/* Plan Your Center: shared by the home and GCC pages. Every person on the team is one of the hero's pegs. */
(() => {
  const root = document.getElementById('planner'); if (!root) return;
  const $ = s => root.querySelector(s), $$ = s => [...root.querySelectorAll(s)], still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const MIX = { innovation: [['Product Engineers', .5], ['Data & AI', .25], ['Quality Engineering', .15], ['Pod Lead & Architect', .1]], operational: [['Application Support', .45], ['Infrastructure & SRE', .25], ['Service Desk', .2], ['Delivery Lead', .1]], hybrid: [['Product Engineers', .35], ['Run & Support', .3], ['Data & Quality', .25], ['Pod Lead & Architect', .1]] };
  const ABOUT = { innovation: 'Product engineers, data and AI specialists building what is new.', operational: 'Run teams for applications, infrastructure and finance operations.', hybrid: 'Build and run in one team, under one governance model.' };
  const st = window.XTPod = { pod: 'hybrid', size: 24, loc: 'Visakhapatnam' }, leg = $('#leg'), cv = $('.pl-cv'), g = cv.getContext('2d'), size = $('#size');
  leg.innerHTML = '<li><i></i><b></b><span></span></li>'.repeat(4); const cells = $$('#leg li');
  const MAX = 60, pegs = Array.from({ length: MAX }, (_, i) => ({ x: 0, y: 0, vx: 0, vy: 0, a: 0, c: 0, from: 0, mix: 1, on: false, wait: 0, i })); let W = 0, H = 0, D = 20, seen = false, raf = 0, last = 0, mx = -1e4, my = 0, born = false;
  const art = ([a, b, c]) => { const s = document.createElement('canvas'); s.width = s.height = 96; const x = s.getContext('2d'), q = x.createRadialGradient(34, 28, 3, 48, 48, 46); q.addColorStop(0, a); q.addColorStop(.45, b); q.addColorStop(1, c); x.fillStyle = q; x.beginPath(); x.arc(48, 48, 46, 0, 7); x.fill(); return s; };
  const ART = [['#B9A6FF', '#6E4BFF', '#4527D6'], ['#6A6790', '#2A2848', '#15142B'], ['#E9E4FF', '#B3A4F7', '#8F7CEB'], ['#D6D4E2', '#8E8BA6', '#676480']].map(art);
  const shade = (() => { const s = document.createElement('canvas'); s.width = s.height = 96; const x = s.getContext('2d'), q = x.createRadialGradient(48, 48, 10, 48, 48, 48); q.addColorStop(0, 'rgba(21,20,43,.34)'); q.addColorStop(1, 'rgba(21,20,43,0)'); x.fillStyle = q; x.fillRect(0, 0, 96, 96); return s; })();
  function place() {
    const d = Math.min(devicePixelRatio || 1, 2), b = cv.getBoundingClientRect(); W = b.width; H = b.height; if (!W) return; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0);
    let n = 0; cells.forEach((li, r) => { const k = li.firstElementChild.getBoundingClientRect(), x0 = k.left - b.left, y1 = k.bottom - b.top, per = 5; D = Math.min(k.width / per, k.height / 6);
      for (let j = 0; j < st.rows[r][1]; j++, n++) { const p = pegs[n]; p.tx = x0 + (j % per + .5) * D; p.ty = y1 - (Math.floor(j / per) + .5) * D; if (p.c !== r) { p.from = p.c; p.c = r; p.mix = 0; } if (!p.on) { p.on = true; p.x = p.tx; p.y = p.ty - 70 - (n % 7) * 12; p.vx = p.vy = p.a = 0; p.wait = born ? 0 : n * .016; } } });
    for (; n < MAX; n++) pegs[n].on = false;
    if (still) { pegs.forEach(p => { p.x = p.tx; p.y = p.ty; p.a = p.on ? 1 : 0; p.mix = 1; }); paint(); } else wake();
  }
  function paint() {
    g.clearRect(0, 0, W, H); const list = pegs.filter(p => p.a > .01);
    list.forEach(p => { g.globalAlpha = p.a; g.drawImage(shade, p.x - D * .5, p.y - D * .34, D * 1.16, D * 1.16); });
    list.forEach(p => { const near = Math.max(0, 1 - Math.hypot(p.x - mx, p.y - my) / 70), r = D * (.43 + near * .07) * (.6 + .4 * p.a), y = p.y - near * 3; g.globalAlpha = p.a; g.drawImage(ART[p.mix < 1 ? p.from : p.c], p.x - r, y - r, r * 2, r * 2); if (p.mix < 1) { g.globalAlpha = p.a * p.mix; g.drawImage(ART[p.c], p.x - r, y - r, r * 2, r * 2); } });
    g.globalAlpha = 1;
  }
  function tick(n) {
    const dt = Math.min(.032, (n - last) / 1000 || .016); last = n; let busy = mx > -1e3;
    for (const p of pegs) { if (p.wait > 0) { p.wait -= dt; busy = true; continue; } const k = 150 - p.i % 9 * 6, c = 20; if (p.on) { p.vx += (k * (p.tx - p.x) - c * p.vx) * dt; p.vy += (k * (p.ty - p.y) - c * p.vy) * dt; p.x += p.vx * dt; p.y += p.vy * dt; } p.a += ((p.on ? 1 : 0) - p.a) * Math.min(1, dt * 11); p.mix = Math.min(1, p.mix + dt * 3.6); if (p.on && Math.abs(p.tx - p.x) + Math.abs(p.ty - p.y) + Math.abs(p.vx) + Math.abs(p.vy) > .3 || p.mix < 1 || Math.abs((p.on ? 1 : 0) - p.a) > .01) busy = true; }
    paint(); raf = busy && seen ? requestAnimationFrame(tick) : 0;
  }
  const wake = () => { if (seen && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  function update() {
    const wk = st.wk = st.size <= 16 ? 6 : st.size <= 36 ? 7 : 8, m = MIX[st.pod]; let left = st.size;
    st.rows = m.map(([t, k], i) => { const n = i === m.length - 1 ? left : Math.max(1, Math.round(st.size * k)); left -= n; return [t, n]; });
    $('#wk').textContent = wk; $('#size-o').textContent = st.size + ' people'; $('#pl-d').textContent = ABOUT[st.pod]; size.style.setProperty('--p', (st.size - size.min) / (size.max - size.min) * 100 + '%');
    $('#pl-sum').textContent = `${st.pod[0].toUpperCase() + st.pod.slice(1)} team of ${st.size} ${st.loc[0] === 'B' ? 'across both campuses' : 'in ' + st.loc}`;
    [[0, 2], [1.5, wk - 1.5], [wk - 2, wk]].forEach(([a, b], i) => { const s = $$('#lanes span')[i].style; s.left = a / 8 * 100 + '%'; s.width = (b - a) / 8 * 100 + '%'; });
    $$('.pl-w span').forEach((e, i) => e.classList.toggle('off', i >= wk));
    cells.forEach((li, i) => { li.children[1].textContent = st.rows[i][1]; li.children[2].textContent = st.rows[i][0]; }); if (born || still) place();
  }
  const choose = (sel, key) => $$(sel).forEach(b => b.addEventListener('click', () => { st[key] = b.dataset[key]; $$(sel).forEach(x => x.setAttribute('aria-pressed', x === b)); update(); }));
  choose('.pl-pod', 'pod'); choose('#loc button', 'loc'); size.addEventListener('input', () => { st.size = +size.value; update(); }); update();
  new ResizeObserver(() => { if (born || still) place(); }).observe(cv);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (!seen) return; if (!born && e.intersectionRatio > .5) { place(); born = true; } wake(); }, { threshold: [0, .55] }).observe(cv);
  cv.addEventListener('pointermove', e => { const b = cv.getBoundingClientRect(); mx = e.clientX - b.left; my = e.clientY - b.top; wake(); }); cv.addEventListener('pointerleave', () => { mx = -1e4; wake(); });
})();
