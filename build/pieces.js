/* XTGlobal pieces: a sculpture of 700 metal pegs, one per professional.
   It stands in the hero photograph as the chevron, then rebuilds into 25+, 200+, 700+ and $50M.
   The 3D camera is solved from the photograph, so floor, horizon, shadow and reflection line up.
   Page scroll stays native. No WebGL: static layout. Reduced motion: one finished frame. */
(() => {
  const root = document.documentElement, $ = (s, c = document) => c.querySelector(s);
  const open = $('.px-open'); if (!open || !window.THREE) return;
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches, T = THREE, N = 700;
  let R; try { R = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch (e) { return; }
  root.classList.add('px-on'); if (still) root.classList.add('px-still');

  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
  const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const rnd = i => { const s = Math.sin(i * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); };
  const header = $('.shell', open), plate = $('.hero-plate', open), figs = [...open.querySelectorAll('.px-figs li')], EYE = 1.5, DIST = 7.2, HALF = Math.tan(19 * Math.PI / 180);

  /* ---------- light: a bright lobby. Windows behind and above, pale wall on the left ---------- */
  const cv = R.domElement; cv.className = 'px-cv'; cv.setAttribute('aria-hidden', 'true'); header.insertBefore(cv, $('.hero', header));
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(38, 1, .1, 60);
  {
    const s = new T.Scene(), box = (k, x, y, z, w, h, d, c = '#ffffff') => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k) })); m.position.set(x, y, z); s.add(m); };
    s.background = new T.Color('#77767f'); box(3.2, -9, 4, 3, .3, 8, 9); box(4.5, 0, 9, 3, 12, .3, 6); box(1.6, 9, 3, 4, .3, 5, 4); box(5, -4, 7, 7, 6, .3, 3); box(1.5, 5, 2, 9, 5, 4, .3); box(.9, 0, -6, 0, 30, .3, 30, '#d9d6d0');
    for (let i = -3; i < 4; i++) box(.05, i * 1.7, 4, 9, .18, 9, .18);   // mullions, so the metal has something to reflect
    const g = new T.PMREMGenerator(R); scene.environment = g.fromScene(s, .02).texture; g.dispose();
  }
  const sun = new T.DirectionalLight('#ffffff', 2.6); sun.position.set(-5, 8.5, 4.2); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 9; sun.shadow.bias = -.0004; sun.shadow.normalBias = .015;
  Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 24 }); sun.shadow.camera.updateProjectionMatrix();
  scene.add(sun, sun.target, new T.HemisphereLight('#ffffff', '#cfcbc6', 1.1));

  const peg = (() => {                                    // a turned metal peg with a softly domed face, so each one catches its own light
    const p = [[0, .5], [.14, .492], [.27, .462], [.37, .41], [.44, .34], [.485, .25], [.5, .15], [.5, -.45], [.475, -.485], [.43, -.5], [0, -.5]].reverse().map(a => new T.Vector2(a[0], a[1]));
    const g = new T.LatheGeometry(p, 22); g.rotateX(Math.PI / 2); return g;
  })();
  const metal = new T.MeshStandardMaterial({ roughness: .32, metalness: .62, envMapIntensity: 1 }), ghost = metal.clone();
  ghost.transparent = true; ghost.opacity = .13; ghost.roughness = .6;
  const col = new T.InstancedBufferAttribute(new Float32Array(N * 3), 3);
  const mesh = new T.InstancedMesh(peg, metal, N), refl = new T.InstancedMesh(peg, ghost, N); refl.instanceMatrix = mesh.instanceMatrix; mesh.instanceColor = refl.instanceColor = col;
  mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = refl.frustumCulled = false;
  const stand = new T.Group(), under = new T.Group(); stand.add(mesh); under.add(refl); under.scale.y = -1; scene.add(stand, under);
  const floor = new T.Mesh(new T.PlaneGeometry(40, 40), new T.ShadowMaterial({ opacity: .26, color: '#1b1a26' })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  /* ---------- shapes, sampled as a halftone: one peg per cell, its size from how much of the cell is covered ---------- */
  const tc = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); tc.canvas.width = 900; tc.canvas.height = 420;
  const CHEV = new Path2D('M.344 0s112.343 168.172 112.343 190.56S0 382 0 382s77.833-52.415 135.352-100.275S229.2 190.56 229.2 190.56s-36.423-41.942-93.85-89.582S.344 0 .344 0z');
  function halftone(paint) {
    tc.setTransform(1, 0, 0, 1, 0, 0); tc.clearRect(0, 0, 900, 420); tc.fillStyle = '#000'; paint(tc);
    const d = tc.getImageData(0, 0, 900, 420).data, sum = new Float64Array(901 * 421); let x0 = 900, x1 = 0, y0 = 420, y1 = 0;
    for (let y = 0; y < 420; y++) for (let x = 0, r = 0; x < 900; x++) { const a = d[(y * 900 + x) * 4 + 3] / 255; r += a; sum[(y + 1) * 901 + x + 1] = sum[y * 901 + x + 1] + r; if (a > .5) { x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1); } }
    const at = (x, y) => sum[clamp(Math.round(y), 0, 420) * 901 + clamp(Math.round(x), 0, 900)];
    for (let p = 7; p < 40; p += .2) {
      const nx = Math.ceil((x1 - x0) / p), ny = Math.ceil((y1 - y0) / p), ox = (x0 + x1 - nx * p) / 2, oy = (y0 + y1 - ny * p) / 2, out = [];
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = ox + i * p, b = oy + j * p, c = (at(a + p, b + p) - at(a, b + p) - at(a + p, b) + at(a, b)) / (p * p); if (c > .3) out.push([a + p / 2 - (x0 + x1) / 2, y1 - b - p / 2, Math.sqrt(Math.min(1, c * 1.08))]); }
      if (out.length <= N) return { cells: out, p, w: x1 - x0, h: y1 - y0 };
    }
  }
  const FONT = 'Archivo,system-ui,sans-serif', word = s => halftone(c => { c.font = `600 310px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, 450, 215); });
  const C = { hi: new T.Color('#CBBEFF'), vio: new T.Color('#6E4BFF'), deep: new T.Color('#4527D6'), ink: new T.Color('#1C1B33'), ink2: new T.Color('#34325A') }, tmp = new T.Color(), glow = C.hi.toArray();
  function formation(v, fitW, fitH, mark) {
    const k = Math.min(fitW / v.w, fitH / v.h), cells = v.cells.map(c => c.slice()), n = cells.length;
    for (let i = n; i < N; i++) { const c = cells[Math.floor(rnd(i) * n)]; cells.push([c[0], c[1], c[2] * .9, 1]); }       // spare pegs stand directly behind
    cells.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const p = new Float32Array(N * 3), s = new Float32Array(N), c = new Float32Array(N * 3), dia = v.p * k;
    cells.forEach((a, i) => {
      p[i * 3] = a[0] * k; p[i * 3 + 1] = a[1] * k + .004; p[i * 3 + 2] = a[3] ? -dia * 1.7 : 0; s[i] = dia * .93 * a[2];
      if (mark) { const h = a[1] / v.h, x = a[0] / v.w + .5, t = clamp(x * .75 + Math.abs(h - .5) * .2); tmp.copy(h > .5 ? C.hi : C.vio).lerp(h > .5 ? C.vio : C.deep, ss(.1, .85, t)); }   // the logo's own light-to-deep turn
      else tmp.copy(C.ink2).lerp(C.ink, a[1] / v.h);
      tmp.toArray(c, i * 3);
    });
    return { p, s, c, dia, w: v.w * k, h: v.h * k };
  }

  let W = 1, H = 1, F = null, loose = null, shapes = null, cx = 0, narrow = false;
  function layout() {
    W = cv.clientWidth; H = cv.clientHeight; narrow = W < 900;
    R.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); R.setSize(W, H, false); cam.aspect = W / H;
    // solve the camera from the photograph as it is cropped right now
    const iw = plate.naturalWidth || 3, ih = plate.naturalHeight || 2, tall = ih > iw, pw = plate.offsetWidth, ph = plate.offsetHeight, k = Math.max(pw / iw, ph / ih), sh = ih * k, py = parseFloat(getComputedStyle(plate).objectPosition.split(' ')[1]) / 100;
    const horizon = (+plate.dataset[tall ? 'ht' : 'h']) * sh - (sh - ph) * (isNaN(py) ? .5 : py) + plate.offsetTop, tan = HALF * H / (tall ? sh * .72 : sh);
    cam.fov = 2 * Math.atan(tan) * 180 / Math.PI; cam.updateProjectionMatrix(); cam.projectionMatrix.elements[9] = 2 * horizon / H - 1; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    cam.position.set(0, EYE, DIST); cam.rotation.set(0, 0, 0); cam.updateMatrixWorld();
    const m = H / (2 * tan * DIST), vw = W / m, under0 = horizon + EYE * m, inner = $('.hero-inner', open) || $('.hero', open), hero = $('.hero', open);
    // keep the sculpture on the floor: if the crop pushes the contact line off screen, step it back
    stand.position.z = 0; let depth = 0; const limit = H - (narrow ? 112 : 128) - Math.max(0, H + 10 - innerHeight); if (under0 > limit) depth = DIST * ((under0 - horizon) / Math.max(30, limit - horizon) - 1);
    const s = (DIST + depth) / DIST, M = m / s, VW = W / M;
    cx = narrow ? 0 : VW * .225; const topPx = narrow ? hero.offsetTop + inner.offsetTop + inner.offsetHeight + 18 : Math.max(120, H * .16), base = horizon + EYE * M, room = (base - topPx) / M;
    stand.position.set(cx, 0, -depth); under.position.copy(stand.position); stand.userData.z = -depth; sun.target.position.copy(stand.position); sun.position.set(cx - 5, 8.5, 4.2 - depth);
    if (!shapes) shapes = [halftone(c => { c.translate(330, 19); c.fill(CHEV); }), ...['25+', '200+', '700+', '$50M'].map(word)];
    const fw = narrow ? VW * .84 : VW * .46;
    F = [formation(shapes[0], fw * .8, Math.max(.8, room), true), ...[1, 2, 3, 4].map(i => formation(shapes[i], fw, Math.min(room, narrow ? 1.7 : 2.3), i === 3))];
    // where every piece lies before the sculpture is built: loose on the lobby floor
    loose = new Float32Array(N * 3); const sp = narrow ? VW * .5 : VW * .3;
    for (let i = 0; i < N; i++) { const a = rnd(i + 41) * Math.PI * 2, d = Math.sqrt(rnd(i + 77)); loose[i * 3] = Math.cos(a) * d * sp; loose[i * 3 + 1] = F[0].s[i] * .5; loose[i * 3 + 2] = Math.sin(a) * d * (narrow ? .7 : 1.15) + .1; }
  }

  /* ---------- state ---------- */
  const STEPS = 4, BUILD = 2.9, push = new Float32Array(N), vel = new Float32Array(N), m4 = new T.Matrix4(), q = new T.Quaternion(), v1 = new T.Vector3(), v2 = new T.Vector3(), hit = new T.Vector3(), ray = new T.Raycaster(), plane = new T.Plane(new T.Vector3(0, 0, 1), 0), AX = [new T.Vector3(1, 0, 0), new T.Vector3(0, 1, 0)];
  const ptr = { x: 0, y: 0, on: false }; let shown = 0, pace = 0, lastS = 0, moved = 0, yaw = 0, want = 0, drag = null, t0 = 0, last = 0, seen = true, met = false, shock = null, idle0 = 0;
  function draw(now) {
    const t = now / 1000, dt = clamp(t - last, .001, .05); last = t; if (!t0) t0 = t;
    const track = open.getBoundingClientRect(), run = Math.max(1, track.height - innerHeight), s = still ? 0 : clamp(-track.top / run) * (STEPS + .25);
    if (Math.abs(s - lastS) > .0004) { moved = t; lastS = s; }
    // a scene changes quickly and then rests; letting go half way completes it
    const seg = Math.min(STEPS - 1, Math.floor(s)); let goal = s >= STEPS ? STEPS : seg + ss(.06, .84, s - seg); const idle = t - moved > .3; if (idle) goal = Math.round(goal);
    // a critically damped spring: no jolt when scrolling starts or stops, and never faster than the eye can follow
    if (still) shown = goal; else { const o = idle ? 4.6 : 8.5; pace = clamp(pace + (o * o * (goal - shown) - 2 * o * pace) * dt, -1.9, 1.9); shown = clamp(shown + pace * dt, 0, STEPS); if (Math.abs(goal - shown) < .0006 && Math.abs(pace) < .004) { shown = goal; pace = 0; } }
    // nobody has scrolled yet: every few seconds the pieces start to rebuild, then think better of it
    if (s > .03) met = true; if (t - t0 < BUILD || ptr.on && hit.x < 90 && Math.abs(hit.x) < F[0].w) idle0 = t;
    const w = (t - idle0) % 6.5 - 1.5, tease = !still && !met && shown < .02 && w > 0 && w < 2.2 ? .4 * Math.pow(Math.sin(w / 2.2 * Math.PI), 1.5) : 0, at = shown + tease;
    const k = Math.min(STEPS - 1, Math.floor(at)), f = at - k, a = F[k], b = F[k + 1], near = Math.round(shown), intro = still ? 1 : clamp((t - t0 - .35) / (BUILD - .35));
    figs.forEach((l, i) => l.classList.toggle('on', near === i + 1 && Math.abs(shown - near) < .34)); header.classList.toggle('px-away', shown > .42);
    header.style.setProperty('--go', ss(0, 1, shown).toFixed(3));
    yaw += (want - yaw) * (1 - Math.pow(.003, dt)); if (!drag) want *= Math.pow(.2, dt);
    const ry = yaw + (ptr.on ? ptr.x * .13 : 0) + (near === 0 ? -.2 * (1 - clamp(shown)) : 0); stand.rotation.y = under.rotation.y = ry; stand.updateMatrixWorld();
    if (ptr.on) { ray.setFromCamera(ptr, cam); ray.ray.applyMatrix4(m4.copy(stand.matrixWorld).invert()); if (!ray.ray.intersectPlane(plane, hit)) hit.set(99, 0, 0); } else hit.set(99, 0, 0);
    for (let i = 0; i < N; i++) {
      const j = i * 3, d = (i / N * .7 + rnd(i + 3) * .3) * .45, e = ss(d, d + .55, f), arc = Math.sin(e * Math.PI), r = rnd(i + 17), g = intro < 1 ? ss(0, 1, (intro - (a.p[j + 1] / a.h * .34 + r * .2)) / .46) : 1, hop = Math.sin(g * Math.PI);
      let x = mix(a.p[j], b.p[j], e), y = mix(a.p[j + 1], b.p[j + 1], e) + arc * (r * .5), z = mix(a.p[j + 2], b.p[j + 2], e) + arc * (.35 + r * .9); if (g < 1) { x = mix(loose[j], x, g); y = mix(loose[j + 1], y, g) + hop * (.2 + r * .5); z = mix(loose[j + 2], z, g) + hop * .3; }
      const dd = Math.hypot(x - hit.x, y - hit.y), dia = mix(a.s[i], b.s[i], e);
      // the pieces notice you: they rise to meet the pointer, and a press sends a wave through all of them
      const press = dd < .8 ? Math.pow(1 - dd / .8, 2) * .62 : 0; vel[i] += (press - push[i]) * 120 * dt; vel[i] *= Math.pow(.0004, dt); push[i] += vel[i] * dt;
      let swell = 0; if (shock) { const u = ((t - shock.t) * 4.2 - Math.hypot(x - shock.x, y - shock.y)) / 1.1; if (u > 0 && u < 1) swell = Math.sin(u * Math.PI) * .85 * (1 - clamp((t - shock.t) / 1.5)); }
      const wave = still ? 0 : Math.sin(x * 1.7 + y * .9 - t * 1.1) * .022 * (1 - arc);
      q.setFromAxisAngle(AX[i & 1], e * Math.PI + (1 - g) * (1.2 + r * 5)); v1.set(x, y, z + push[i] + swell + wave); v2.set(dia, dia, mix(a.dia, b.dia, e) * 1.55); m4.compose(v1, q, v2); mesh.setMatrixAt(i, m4);
      const lit = clamp(push[i] * 1.1 + swell * .9, 0, .75);
      for (let c = 0; c < 3; c++) col.array[j + c] = mix(mix(a.c[j + c], b.c[j + c], e), glow[c], lit);
    }
    if (shock && t - shock.t > 1.5) shock = null;
    if (rail) { const on = clamp(Math.round(shown), 0, STEPS); rail.style.setProperty('--at', (shown / STEPS).toFixed(4)); if (on !== railOn) { railOn = on; tabs.forEach((b, i) => i === on ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')); } rail.classList.toggle('in', t - t0 > BUILD - .5); rail.classList.toggle('met', met); }
    mesh.instanceMatrix.needsUpdate = true; col.needsUpdate = true; R.render(scene, cam);
  }

  /* ---------- input ---------- */
  let rail = null, tabs = [], railOn = -1;
  if (!still) {
    // the figure rail: says what is about to happen, shows progress, and takes you straight to a figure
    rail = document.createElement('div'); rail.className = 'px-rail'; rail.setAttribute('role', 'group'); rail.setAttribute('aria-label', 'XTGlobal in figures');
    rail.innerHTML = '<p>Scroll to rebuild 700 pieces</p><div>' + ['Logo', '25+', '200+', '700+', '$50M'].map((x, i) => `<button type="button" aria-label="${i ? 'Show ' + x + ' ' + figs[i - 1].querySelector('h2').textContent : 'Show the XTGlobal chevron'}">${i ? x : '<svg viewBox="0 0 113 382" aria-hidden="true"><path d="M.344 0s112.343 168.172 112.343 190.56S0 382 0 382s77.833-52.415 135.352-100.275S229.2 190.56 229.2 190.56s-36.423-41.942-93.85-89.582S.344 0 .344 0z"/></svg>'}</button>`).join('') + '</div>';
    header.append(rail); tabs = [...rail.querySelectorAll('button')]; rail.querySelector('svg').setAttribute('viewBox', '0 0 230 382');
    tabs.forEach((b, i) => b.addEventListener('click', () => { const run = open.offsetHeight - innerHeight, y = i ? open.getBoundingClientRect().top + scrollY + run * (i + .02) / (STEPS + .25) : 0; (window.XTGlide || (v => scrollTo({ top: v, behavior: 'smooth' })))(y); }));
    header.addEventListener('pointermove', e => { const r = header.getBoundingClientRect(); if (e.pointerType === 'mouse' || drag) { ptr.x = (e.clientX - r.left) / r.width * 2 - 1; ptr.y = 1 - (e.clientY - r.top) / r.height * 2; ptr.on = true; } if (drag) want = clamp(drag.v + (e.clientX - drag.x) * .005, -.8, .8); });
    header.addEventListener('pointerleave', () => { if (!drag) ptr.on = false; });
    header.addEventListener('pointerdown', e => { if (e.button || e.target.closest('a,button,input,h1,p')) return; drag = { x: e.clientX, v: want }; header.setPointerCapture(e.pointerId); header.classList.add('px-grab'); if (e.pointerType === 'mouse') e.preventDefault(); });
    let down = null; header.addEventListener('pointerdown', e => { down = e.target.closest('a,button,input') ? null : [e.clientX, e.clientY]; });
    header.addEventListener('pointerup', e => {
      if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 8) return; const b = header.getBoundingClientRect(); v1.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2, 0);
      ray.setFromCamera(v1, cam); ray.ray.applyMatrix4(m4.copy(stand.matrixWorld).invert()); if (ray.ray.intersectPlane(plane, v2) && Math.abs(v2.x) < F[0].w * 2) shock = { x: v2.x, y: v2.y, t: last };
    });
    const end = e => { drag = null; header.classList.remove('px-grab'); if (e.type === 'pointercancel' || e.pointerType !== 'mouse') ptr.on = false; }; header.addEventListener('pointerup', end); header.addEventListener('pointercancel', end);
  }
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); root.classList.remove('px-on'); });
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; }, { rootMargin: '60px' }).observe(open);
  window.XTPieces = { get state() { return { shown, ready: !!F, calls: R.info.render.calls, tris: R.info.render.triangles }; } };
  const ready = Promise.all([document.fonts ? document.fonts.load(`600 310px Archivo`, '0257+$M').catch(() => 0) : 0, plate.decode ? plate.decode().catch(() => 0) : 0]);
  Promise.race([ready, new Promise(r => setTimeout(r, 4000))]).then(() => {
    layout(); cv.classList.add('in'); let rt; const again = () => { clearTimeout(rt); rt = setTimeout(() => { if (cv.clientWidth !== W || cv.clientHeight !== H) { layout(); if (still) draw(performance.now()); } }, 80); };
    new ResizeObserver(again).observe(header); plate.addEventListener('load', () => { layout(); if (still) draw(performance.now()); });
    if (still) return draw(performance.now());
    const loop = n => { if (seen) draw(n); else last = n / 1000; requestAnimationFrame(loop); }; requestAnimationFrame(loop);
  });
})();

/* The campus film: one building, one locked camera, four photographs. Scroll is the timeline. */
(() => {
  const film = document.querySelector('.film'); if (!film) return;
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches, fr = [...film.querySelectorAll('.film-f')], steps = [...film.querySelectorAll('.film-steps li')], wk = film.querySelector('#filmwk'), bar = film.querySelector('.film-bar i');
  if (still) return; document.documentElement.classList.add('film-on');
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  let cur = -1, u = 0, shownWk = 0, last = 0, seen = false, first = true;
  /* ---------- the walk-in ----------
     Two photographs of the same entrance: from the forecourt at an angle, and square-on. Both are pinned by the
     four corners of the door bay, so as the camera approaches it also turns to face the doors, and one photograph
     becomes the other without a visible seam. Then the two leaves slide apart and the floor beyond grows to fill the view. */
  const W0 = 1536, H0 = 1024, QG = [[683, 597.5], [743, 595.5], [743, 711.5], [683, 710]], QD = [[457, 208], [1082, 208], [1082, 784], [457, 784]], OPEN = [485, 388, 1055, 766];
  const wkEl = film.querySelector('.walk'), el = k => wkEl.querySelector('.wk-' + k), out = el('out'), door = el('door'), gap = el('open'), inn = el('in'), leaf = [el('l'), el('r')];
  let hold = null, w01 = 0, lastW = 0, movedAt = 0, first0 = true, vw = 0, vh = 0, G = null;
  const mix = (a, b, t) => a + (b - a) * t;
  // the plane transform that takes four source corners to four screen corners
  function homography(a, b) {
    const M = []; for (let i = 0; i < 4; i++) { const [x, y] = a[i], [X, Y] = b[i]; M.push([x, y, 1, 0, 0, 0, -x * X, -y * X, X], [0, 0, 0, x, y, 1, -x * Y, -y * Y, Y]); }
    for (let c = 0; c < 8; c++) { let p = c; for (let r = c + 1; r < 8; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r; [M[c], M[p]] = [M[p], M[c]]; for (let r = 0; r < 8; r++) if (r !== c) { const f = M[r][c] / M[c][c]; for (let k = c; k < 9; k++) M[r][k] -= f * M[c][k]; } }
    const h = M.map((r, i) => r[8] / r[i]); return `matrix3d(${[h[0], h[3], 0, h[6], h[1], h[4], 0, h[7], 0, 0, 1, 0, h[2], h[5], 0, 1].map(v => +v.toFixed(9)).join()})`;
  }
  const shape = q => { const l = (q[3][1] - q[0][1]), r = (q[2][1] - q[1][1]); return { cx: (q[0][0] + q[1][0]) / 2, cy: (q[0][1] + q[1][1] + q[2][1] + q[3][1]) / 4, h: (l + r) / 2, a: (q[1][0] - q[0][0]) / ((l + r) / 2), st: (q[1][1] - q[0][1]) / ((l + r) / 2), sb: (q[2][1] - q[3][1]) / ((l + r) / 2) }; };
  const cover = (px, py) => { const k = Math.max(vw / W0, vh / H0); return { k, x: (vw - W0 * k) * px, y: (vh - H0 * k) * py }; };
  function measure() {
    vw = wkEl.clientWidth; vh = wkEl.clientHeight; const px = parseFloat(getComputedStyle(fr[2]).objectPosition) / 100, g = cover(px, .62), d = cover(.5, .56), map = (q, c) => q.map(p => [p[0] * c.k + c.x, p[1] * c.k + c.y]);
    const A = shape(map(QG, g)), B = shape(map(QD, d)), zEnd = Math.max(vw / ((OPEN[2] - OPEN[0]) * d.k), vh / ((OPEN[3] - OPEN[1]) * d.k)) * 1.5; B.cx = vw / 2; G = { A, B, L0: Math.log(A.h), L1: Math.log(B.h), L2: Math.log(B.h * zEnd) };
  }
  function walk(w) {
    film.style.setProperty('--in-shade', ss(.45, .8, w).toFixed(3)); const on = w > 0; wkEl.style.visibility = on ? 'visible' : 'hidden'; if (!on) return; if (!G || wkEl.clientWidth !== vw || wkEl.clientHeight !== vh) measure();
    const { A, B, L0, L1, L2 } = G, e = w < .5 ? Math.pow(w * 2, 1.55) / 2 : 1 - Math.pow((1 - w) * 2, 1.9) / 2, L = mix(L0, L2, e), h = Math.exp(L), near = clamp((L - L0) / (L1 - L0)), turn = near * near * (3 - 2 * near);
    const f = clamp((1 - A.h / h) / (1 - A.h / B.h)), over = h / B.h, cx = mix(A.cx, B.cx, f), a = mix(A.a, B.a, turn), st = A.st * (1 - turn), sb = A.sb * (1 - turn);
    const past = clamp((L - L1) / (L2 - L1)), ps = h / 576, cy = over > 1 ? mix(vh * .5 + (B.cy - vh * .5) * over, vh * .5 - 81 * ps, past * past * (3 - 2 * past)) : mix(A.cy, B.cy, f), W = h * a, q = [[cx - W / 2, cy - h / 2 - st * h / 2], [cx + W / 2, cy - h / 2 + st * h / 2], [cx + W / 2, cy + h / 2 + sb * h / 2], [cx - W / 2, cy + h / 2 - sb * h / 2]];
    out.style.transform = homography(QG, q); door.style.transform = homography(QD, q); const show = ss(.4, .62, near); door.style.opacity = show.toFixed(3); out.style.visibility = near >= 1 ? 'hidden' : 'inherit';
    const feather = near < 1 ? `radial-gradient(farthest-side,#000 ${mix(52, 100, ss(.5, 1, near)).toFixed(1)}%,transparent ${mix(82, 142, ss(.5, 1, near)).toFixed(1)}%)` : 'none'; door.style.webkitMaskImage = door.style.maskImage = feather;
    // the doors answer as you arrive
    const op = ss(.5, .74, w), lw = (OPEN[2] - OPEN[0]) / 2; leaf[0].style.transform = `translateX(${(-op * lw * .985).toFixed(2)}px)`; leaf[1].style.transform = `translateX(${(op * lw * .985).toFixed(2)}px)`;
    // the floor beyond is further away than the doorway, so it grows more slowly, and lands exactly filling the screen
    const s = h / (QD[2][1] - QD[0][1]), ow = (OPEN[2] - OPEN[0]) * s, oh = (OPEN[3] - OPEN[1]) * s, full = Math.max(vw / W0, vh / H0), need = Math.max(Math.min(ow, vw) / W0, Math.min(oh, vh) / H0) * 1.04, k = Math.max(need, mix(full * .62, full, ss(.5, 1, w))) / s;
    const ox = (vw / 2 - cx) / s + 769.5, oy = (vh / 2 - cy) / s + 496, land = ss(.62, 1, w), ix = mix(770, ox, land), iy = mix(577, oy, land); inn.style.transform = `translate(${(ix - OPEN[0] - W0 * k / 2).toFixed(2)}px,${(iy - OPEN[1] - H0 * k * mix(.47, .5, land)).toFixed(2)}px) scale(${k.toFixed(5)})`;
    inn.style.filter = w < 1 ? `brightness(${(1 + .16 * Math.sin(Math.PI * clamp((w - .5) / .5))).toFixed(3)})` : 'none';   // eyes adjusting to the light inside
  }
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (!seen) first = true; }, { rootMargin: '80px' }).observe(film);
  const tick = n => {
    requestAnimationFrame(tick); const dt = clamp((n - last) / 1000, .001, .05); last = n; if (!seen) return;
    const r = film.getBoundingClientRect(), raw = clamp(-r.top / Math.max(1, r.height - innerHeight)); u += (raw - u) * (first ? 1 : 1 - Math.pow(.0015, dt)); first = false;
    // ground up: each stage is uncovered from the foundations to the roof
    const rise = (a, b) => ss(a, b, u), m2 = rise(.08, .34), m3 = rise(.38, .62);
    const wipe = (el, k) => { const v = `linear-gradient(0deg,#000 ${(k * 110 - 10).toFixed(2)}%,transparent ${(k * 110).toFixed(2)}%)`; el.style.webkitMaskImage = el.style.maskImage = k >= 1 ? 'none' : v; el.style.visibility = k > 0 ? 'visible' : 'hidden'; };
    wipe(fr[1], m2); wipe(fr[2], m3);
    const z = 1.1 - .1 * ss(0, .6, u); [0, 1, 2].forEach(i => { fr[i].style.transform = `scale(${z.toFixed(4)})`; });
    // walk in: a continuous move that never rests half way through a doorway
    const want = clamp((u - .68) / .24), dw = want - lastW; if (Math.abs(dw) > .0005) { movedAt = n; lastW = want; }
    const goal = n - movedAt > 260 ? (want > .42 ? 1 : 0) : want; w01 += (goal - w01) * (first0 ? 1 : 1 - Math.pow(n - movedAt > 260 ? .09 : .0008, dt)); first0 = false; if (Math.abs(goal - w01) < .0008) w01 = goal; if (hold === null) walk(w01);
    const now = u < .16 ? 0 : u < .5 ? 1 : w01 < .6 ? 2 : 3; if (now !== cur) { cur = now; steps.forEach((s, i) => s.classList.toggle('on', i === now)); film.dataset.step = now; }
    const total = (window.XTPod && XTPod.wk) || 7, w = Math.min(total, 1 + Math.floor(clamp(u / .68) * (total - .01))); if (w !== shownWk) { shownWk = w; wk.textContent = w; } bar.style.transform = `scaleX(${clamp(u / .7).toFixed(4)})`;
  };
  window.XTWalk = v => { hold = v; if (v !== null) walk(v); };   // scrub by hand, for checks and recordings
  requestAnimationFrame(tick);
})();
