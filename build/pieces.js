/* XTGlobal pieces: 700 pieces, one per professional, that rebuild into each scene.
   One WebGL canvas moves between two pinned stages:
     .px-open  the opening chevron, then 25+, 200+, 700+ and $50M
     .px-gcc   the campus, driven by scroll (weeks) and by the pod configurator
   Page scroll stays native. Without WebGL the page keeps its static layout;
   with reduced motion each scene is drawn once, finished. */
(() => {
  const root = document.documentElement, $ = (s, c = document) => c.querySelector(s);
  const open = $('.px-open'), gcc = $('.px-gcc');
  if (!open || !gcc || !window.THREE) return;
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const T = THREE, N = 700;
  let R;
  try { R = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch (e) { return; }
  root.classList.add('px-on'); if (still) root.classList.add('px-still');

  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const mix = (a, b, t) => a + (b - a) * t;
  const rnd = i => { const s = Math.sin(i * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); };
  const rgb = h => new T.Color(h);

  /* ---------- renderer, light, materials ---------- */
  const cv = R.domElement; cv.className = 'px-cv'; cv.setAttribute('aria-hidden', 'true');
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(28, 1, .1, 200);
  {
    // soft studio: one large key panel, one cool fill, a dim floor
    const s = new T.Scene(), box = (c, k, x, y, z, w, h, d) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: rgb(c).multiplyScalar(k) })); m.position.set(x, y, z); s.add(m); };
    s.background = rgb('#8d8c9a'); box('#ffffff', 5, -6, 9, 4, 9, .4, 7); box('#ffffff', 2.4, 9, 3, 3, .4, 8, 8); box('#3a3850', 1, 0, -9, 0, 30, .4, 30);
    const g = new T.PMREMGenerator(R); scene.environment = g.fromScene(s, .05).texture; g.dispose();
  }
  const hemi = new T.HemisphereLight('#ffffff', '#b9b7c9', .9), key = new T.DirectionalLight('#ffffff', 2.1);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 5; key.shadow.bias = -.0006; key.shadow.normalBias = .02;
  scene.add(hemi, key, key.target);

  const cube = (() => {                                   // unit cube with a small real bevel
    const b = .07, h = .5 - b, s = new T.Shape(); s.moveTo(-h, -h); s.lineTo(h, -h); s.lineTo(h, h); s.lineTo(-h, h); s.closePath();
    const g = new T.ExtrudeGeometry(s, { depth: 1 - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 2, steps: 1 }); g.center(); return g;
  })();
  const skin = new T.MeshStandardMaterial({ roughness: .42, metalness: 0, envMapIntensity: .55 });
  const mesh = new T.InstancedMesh(cube, skin, N); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
  mesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(N * 3), 3);
  const turn = new T.Group(); turn.add(mesh); scene.add(turn);
  const catcher = new T.Mesh(new T.PlaneGeometry(80, 80), new T.ShadowMaterial({ opacity: .2, color: '#15142B' })); catcher.receiveShadow = true; scene.add(catcher);

  /* ---------- sampling shapes on a tidy grid ---------- */
  const tc = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); tc.canvas.width = 900; tc.canvas.height = 400;
  const CHEV = new Path2D('M.344 0s112.343 168.172 112.343 190.56S0 382 0 382s77.833-52.415 135.352-100.275S229.2 190.56 229.2 190.56s-36.423-41.942-93.85-89.582S.344 0 .344 0z');
  function voxels(paint) {
    tc.setTransform(1, 0, 0, 1, 0, 0); tc.clearRect(0, 0, 900, 400); tc.fillStyle = '#000'; paint(tc);
    const d = tc.getImageData(0, 0, 900, 400).data, sum = new Uint32Array(901 * 401); let x0 = 900, x1 = 0, y0 = 400, y1 = 0;
    for (let y = 0; y < 400; y++) for (let x = 0, r = 0; x < 900; x++) { const on = d[(y * 900 + x) * 4 + 3] > 128 ? 1 : 0; r += on; sum[(y + 1) * 901 + x + 1] = sum[y * 901 + x + 1] + r; if (on) { x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1); } }
    const at = (x, y) => sum[clamp(y, 0, 400) * 901 + clamp(x, 0, 900)];
    let best = null;
    for (let p = 5; p < 34; p += .25) {                   // the finest grid that 700 pieces can fill
      const out = [], nx = Math.round((x1 - x0) / p), ny = Math.round((y1 - y0) / p), px = (x1 - x0) / nx, py = (y1 - y0) / ny;
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const a = Math.round(x0 + i * px), b = Math.round(x0 + (i + 1) * px), c = Math.round(y0 + j * py), e = Math.round(y0 + (j + 1) * py);
        if ((at(b, e) - at(a, e) - at(b, c) + at(a, c)) / ((b - a) * (e - c)) > .5) out.push([x0 + (i + .5) * px - (x0 + x1) / 2, (y0 + y1) / 2 - y0 - (j + .5) * py]);
      }
      if (out.length <= N) { best = { cells: out, p, w: x1 - x0, h: y1 - y0 }; break; }
    }
    return best;
  }
  const word = s => voxels(c => { c.font = '600 300px Geist,system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, 450, 205); });
  // the mark lies on the plaza, pointing into the picture
  const chevron = () => voxels(c => { c.translate(450 - 191 * 1, 360); c.rotate(-Math.PI / 2); c.translate(0, 0); c.scale(1, 1); c.fill(CHEV); });

  // a formation: world position, colour and size for each piece, plus one orientation
  function formation(v, { fitW, fitH, cx = 0, cy = 0, tilt = 0, paint }) {
    const k = Math.min(fitW / v.w, fitH / v.h), size = v.p * k * .9, q = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), tilt);
    const cells = v.cells.map((c, i) => [c[0], c[1], 0, i]), n = cells.length;
    for (let i = n; i < N; i++) { const c = cells[Math.floor(rnd(i) * n)]; cells.push([c[0], c[1], cells.length < n * 2 ? 1 : 2, i]); }   // spare pieces give depth
    cells.sort((a, b) => a[0] - b[0] + (rnd(a[3]) - rnd(b[3])) * v.w * .12);
    const p = new Float32Array(N * 3), c = new Float32Array(N * 3), o = new T.Vector3();
    cells.forEach((a, i) => { o.set(a[0] * k, a[1] * k, -a[2] * v.p * k).applyQuaternion(q); p[i * 3] = o.x + cx; p[i * 3 + 1] = o.y + cy; p[i * 3 + 2] = o.z; paint(i, a).toArray(c, i * 3); });
    return { p, c, q, size, cx, cy, base: new T.Vector3(0, 0, -size * (tilt ? .56 : 2.9)).applyQuaternion(q) };
  }
  const C = { vio: rgb('#6E4BFF'), deep: rgb('#5B3DF5'), ink: rgb('#1B1A33'), lil: rgb('#C9C1F4'), wht: rgb('#F1F0F7'), cop: rgb('#FF7A3D'), slate: rgb('#8B89A0') };
  const violet = i => { const r = rnd(i + 11); return r < .52 ? C.vio : r < .84 ? C.deep : r < .94 ? C.lil : C.ink; };
  const inky = i => rnd(i + 5) < .9 ? C.ink : C.vio;

  let W = 1, H = 1, F = [], shapes = null;
  const inner = () => $('.hero-inner', open) || $('.hero', open);
  function layoutOpen() {
    if (!shapes) shapes = [chevron(), ...['25+', '200+', '700+', '$50M'].map(word)];
    const vw = 10 * W / H, e = inner(), hero = $('.hero', open), bottom = hero.offsetTop + e.offsetTop + e.offsetHeight;
    const floor = still ? $('.px-figs', open).offsetTop : H, top = 5 - (Math.min(bottom, floor - 130) + 14) / H * 10, room = top - 5 + floor / H * 10, tilt = -1.04, small = W < 760;
    F = [formation(shapes[0], { fitW: Math.min(vw * .8, 9.4), fitH: room * .7 / Math.cos(tilt), cy: top - room * .46, tilt, paint: violet }),
      ...[1, 2, 3, 4].map(k => formation(shapes[k], { fitW: Math.min(vw * (small ? .86 : .6), 9.6), fitH: small ? 2.2 : 3.5, cy: small ? .7 : .75, paint: k === 3 ? violet : inky }))];
  }

  /* ---------- campus ---------- */
  const BW = 12, BD = 7, FH = 2.5;
  const building = () => {
    const g = new T.Group(), mat = (c, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: .62, envMapIntensity: .45, ...o });
    const add = (w, h, d, x, y, z, m, into) => { const e = new T.Mesh(new T.BoxGeometry(w, h, d), m); e.position.set(x, y, z); e.castShadow = e.receiveShadow = true; (into || g).add(e); return e; };
    const slab = mat('#CFCEDB'), edge = mat('#F4F4F8'), core = mat('#8886A0'), col = mat('#A3A1B8'), room = mat('#6F6D8A');
    g.floors = [0, 1, 2].map(k => {
      const f = new T.Group(); g.add(f);
      add(BW + .5, .16, BD + .5, 0, -.1, 0, slab, f); add(BW + .5, .05, .05, 0, .0, BD / 2 + .25, edge, f); add(.05, .05, BD + .5, BW / 2 + .25, 0, 0, edge, f);
      const st = new T.Group(); f.add(st); f.st = st;       // what stands on this floor, grows upward
      if (k < 2) [-5.6, -1.9, 1.9, 5.6].forEach(x => [-3.1, 3.1].forEach(z => add(.14, FH - .18, .14, x, (FH - .18) / 2, z, col, st)));
      if (k === 1) { add(.08, 1.5, 4.4, 1.2, .75, -1, room, st); add(4.7, 1.5, .08, 3.6, .75, 1.2, room, st); }
      if (k === 0) { add(2.6, .75, .6, .6, .37, 1.6, room, st); add(.08, 1.5, 5, -2.2, .75, -.8, room, st); }
      return f;
    });
    g.core = add(2.1, 1, 2.6, -BW / 2 - 1.2, .5, -1.6, core);
    return g;
  };
  const A = building(), B = building(), site = new T.Group(); site.add(A, B); scene.add(site);
  const ground = new T.Mesh(new T.PlaneGeometry(140, 140), new T.ShadowMaterial({ opacity: .55, color: '#05040c' })); ground.rotation.x = -Math.PI / 2; ground.position.y = -.19; ground.receiveShadow = true; site.add(ground);

  const rows = i => [(i % 10) * 1.08 - 4.86, Math.floor(i / 10) * 1.12 - 2.8];
  const pods = i => { const g = Math.floor(i / 6), a = (i % 6) / 6 * 6.283 + .5, cx = (g % 5) * 2.3 - 4.6, cz = Math.floor(g / 5) * 3.2 - 1.6; return [cx + Math.cos(a) * .78, cz + Math.sin(a) * .78]; };
  const CL = [1, 8, 3, 5, 7, 0, 9, 2, 6, 4];             // clusters fill evenly across the floor, not from one wall
  const seat = (i, pod, n) => {
    const spread = (k, seats, used) => Math.min(seats - 1, Math.floor(k * seats / Math.max(1, Math.min(seats, used))));
    if (pod === 'operational') return i < n ? rows(spread(i, 60, n)) : rows(i);
    if (pod === 'innovation') return pods(CL[Math.floor(i / 6)] * 6 + i % 6);
    const s = i >> 1;                                     // hybrid: run team in rows on the left, build team in clusters on the right
    if (i % 2) { const k = i < n ? spread(s, 30, n >> 1) : s; return [(k % 5) * 1.02 - 5.2, Math.floor(k / 5) * 1.12 - 2.8]; }
    const g = Math.floor(s / 6), a = (s % 6) / 6 * 6.283 + .5, at = [[1.6, 1.5], [4.5, -1.8], [4.5, 1.5], [1.6, -1.8], [3.05, -.1]][g]; return [at[0] + Math.cos(a) * .8, at[1] + Math.sin(a) * .8];
  };
  const inlay = (() => { const out = []; for (let j = 0; j < 22; j++) for (let i = 0; i < 16; i++) { const x = (i + .5) / 16 * 230, y = (j + .5) / 22 * 382; if (tc.isPointInPath(CHEV, x, y)) out.push([x / 230 - .5, y / 382 - .5]); } return out; })();
  const roleColour = { '#6E4BFF': rgb('#7C5CFF'), '#120F33': C.wht, '#A7A3C4': rgb('#B9AEF2'), '#FF7A3D': C.cop };
  const cfg = window.XTPod || { pod: 'hybrid', size: 24, loc: 'Visakhapatnam', rows: [] };

  // where piece i belongs at launch progress u. Writes x,y,z, sx,sy,sz, colour into o
  const o = { p: [0, 0, 0], s: [1, 1, 1], c: C.wht, a: 0 }, GAP = 10.6;
  function campus(i, u, both, t) {
    let side = 0, n = i; const two = both > .5;
    const lift = k => ss(.16 + k * .13, .36 + k * .13, u) * FH * k, up = (a, b) => ss(a, b, u);
    if (two) { side = i % 2 ? 1 : -1; }
    const X = side * GAP;
    if (i < 60) {                                         // your team
      const k = two ? i >> 1 : i, on = i < cfg.size, [sx, sz] = seat(k, cfg.pod, two ? Math.ceil(cfg.size / 2) : cfg.size), d = .7 + (i / Math.max(8, cfg.size)) * .17, e = on ? ss(d, d + .12, u) : 0;
      const qx = (i % 12) * .62 - 3.4 + 1.2, qz = 7.4 + Math.floor(i / 12) * .62, y2 = lift(2) + .32;
      o.p = [X + mix(qx, sx, e), mix(.1, y2, ss(0, .7, e)) + Math.sin(e * Math.PI) * 2.4 + (e === 1 ? Math.sin(t * 1.6 + i) * .015 : 0), mix(qz, sz, e)];
      const v = on ? 1 : .001, gone = up(.5, .6); o.s = [.3 * v * gone, .62 * v * gone, .3 * v * gone];
      let acc = 0, c = C.wht; for (const r of cfg.rows) { acc += r[1]; if (i < acc) { c = roleColour[r[2]] || C.wht; break; } } o.c = c; return;
    }
    if (i < 120) {                                        // their desks
      const j = i - 60, k = two ? j >> 1 : j, [sx, sz] = seat(k, cfg.pod, two ? Math.ceil(cfg.size / 2) : cfg.size), on = j < cfg.size ? 1 : .001, e = up(.52 + rnd(i) * .1, .66 + rnd(i) * .08);
      o.p = [X + sx, lift(2) + .16 + (1 - e) * 3, sz - .36]; o.s = [.62 * e * on, .1 * e * on, .34 * e * on]; o.c = C.slate; return;
    }
    if (i < 300) {                                        // façade fins on the two closed sides
      n = i - 120; const f = n % 3, k = Math.floor(n / 3), m = 60, q = k / m * (BW + BD), back = q < BW, e = up(.26 + f * .13 + rnd(i) * .05, .42 + f * .13 + rnd(i) * .05), h = f === 2 ? 1.25 : FH - .24;
      o.p = [X + (back ? q - BW / 2 + .15 : -BW / 2 - .1), lift(f) + mix(-.12, h / 2, e), back ? -BD / 2 - .1 : q - BW - BD / 2 + .15];
      o.s = back ? [.12, mix(.06, h, e), .2] : [.2, mix(.06, h, e), .12]; o.c = rnd(i + 2) < .12 ? C.vio : C.wht; return;
    }
    if (i < 372) {                                        // network and security: racks behind walls
      n = i - 300; if (two) n = n >> 1; const e = up(.5 + rnd(i) * .08, .64 + rnd(i) * .08), r = n % 4, k = Math.floor(n / 4);
      o.p = [X + 1.75 + (k % 9) * .49, lift(1) + .55 * e + (1 - e) * 2, -2.8 + r * 1.02 + Math.floor(k / 9) * .34]; o.s = [.4 * e, 1.1 * e, .3 * e]; o.c = rnd(i + 8) < .16 ? C.vio : C.ink; return;
    }
    if (i < 470) {                                        // hiring, facilities and support teams on the lower floors
      n = i - 372; const f = n % 2, k = n >> 1, e = up(.5 + rnd(i) * .14, .66 + rnd(i) * .14), desk = k % 2, c = k >> 1;
      const gx = f ? -5.2 + (c % 6) * 1.02 : -1 + (c % 6) * 1.1, gz = f ? -2.5 + Math.floor(c / 6) * 1.3 : -2.6 + Math.floor(c / 6) * 1.05;
      o.p = [X + gx, lift(f) + (desk ? .14 : .28) + (1 - e) * 2, gz + (desk ? -.34 : 0)]; o.s = desk ? [.6 * e, .1 * e, .32 * e] : [.24 * e, .5 * e, .24 * e]; o.c = desk ? C.slate : rgbLow; return;
    }
    // the forecourt: the mark, laid in paving, pointing at the door. It is there from week one.
    n = i - 470; if (two) n = n >> 1; const c = inlay[n % inlay.length], over = n >= inlay.length, e = up(-.12 + rnd(i) * .1, -.02 + rnd(i) * .1);
    if (over) { const k = n - inlay.length; o.p = [X - 6 + (k % 34) * .37, -.1, 4.5 + Math.floor(k / 34) * .37]; o.s = [.26 * e, .06, .26 * e]; o.c = C.slate; return; }
    o.p = [X + 1.2 + c[1] * 5.6 * 1, -.1, 7.1 - c[0] * 3.4]; o.s = [.22 * e, .08, .2 * e]; o.c = rnd(i) < .7 ? C.vio : C.deep;
  }
  const rgbLow = rgb('#9C9AB2');

  /* ---------- state ---------- */
  const P = new Float32Array(N * 3), S = new Float32Array(N * 3), V = new Float32Array(N * 3), D = new Float32Array(N * 3), K = new Float32Array(N * 3);
  const axis = Array.from({ length: N }, (_, i) => [new T.Vector3(1, 0, 0), new T.Vector3(0, 1, 0), new T.Vector3(0, 0, 1)][Math.floor(rnd(i + 31) * 3)]);
  let stage = null, shown = 0, goal = 0, moved = 0, lastS = 0, uShown = still ? 1 : 0, force = false, bothK = 0, az = 0, azV = 0, yaw = 0, yawGoal = 0, fresh = true;
  const ptr = { x: 9, y: 9, on: false }, hit = new T.Vector3(1e3, 0, 0), ray = new T.Raycaster(), m4 = new T.Matrix4(), q = new T.Quaternion(), q2 = new T.Quaternion(), v1 = new T.Vector3(), v2 = new T.Vector3(), nrm = new T.Vector3(), plane = new T.Plane();
  const figs = [...open.querySelectorAll('.px-figs li')], veil = $('.px-veil', open), header = $('.shell', open), slot = $('.px-stage', gcc), week = $('#pxw'), weekT = $('#pxwt'), tags = [...gcc.querySelectorAll('[data-at]')];

  function mount(to) {
    stage = to; const host = to === 'open' ? header : slot;
    if (to === 'open') header.insertBefore(cv, $('.hero', header)); else slot.prepend(cv);
    W = host.clientWidth; H = host.clientHeight;
    R.setPixelRatio(Math.min(devicePixelRatio || 1, W < 760 ? 2 : 1.75)); R.setSize(W, H, false); cam.aspect = W / H;
    const isOpen = to === 'open'; site.visible = !isOpen; catcher.visible = isOpen; fresh = true;
    hemi.intensity = isOpen ? .9 : .5; hemi.groundColor.set(isOpen ? '#b9b7c9' : '#2a2745'); skin.envMapIntensity = isOpen ? .55 : .5;
    const sc = key.shadow.camera, r = isOpen ? 11 : 21; sc.left = sc.bottom = -r; sc.right = sc.top = r; sc.near = 1; sc.far = 70; sc.updateProjectionMatrix();
    if (isOpen) { key.intensity = 2.1; key.position.set(-5, 9, 14); key.target.position.set(0, 0, 0); cam.position.set(0, 0, 5 / Math.tan(14 * Math.PI / 180)); cam.up.set(0, 1, 0); cam.lookAt(0, 0, 0); layoutOpen(); }
    else { key.intensity = 2.5; key.position.set(9, 22, 15); key.target.position.set(0, 2, 0); turn.rotation.set(0, 0, 0); }
    cam.updateProjectionMatrix();
  }

  /* ---------- opening and figures ---------- */
  const STEPS = 4;
  function drawOpen(t, dt) {
    const track = open.getBoundingClientRect(), run = Math.max(1, track.height - innerHeight), s = still ? 0 : clamp(-track.top / run) * (STEPS + .3);
    if (Math.abs(s - lastS) > .0004) { moved = t; lastS = s; }
    const seg = Math.min(STEPS - 1, Math.floor(s)), loc = s - seg;
    goal = s >= STEPS ? STEPS : seg + ss(.06, .7, loc);
    if (t - moved > .35 && !still) goal = Math.round(goal);                     // let go mid-way and the scene finishes itself
    shown += (goal - shown) * (still ? 1 : 1 - Math.pow(t - moved > .35 ? .03 : .0004, dt)); if (Math.abs(goal - shown) < .0005) shown = goal;
    const k = Math.min(STEPS - 1, Math.floor(shown)), f = shown - k, a = F[k], b = F[k + 1], lead = clamp(shown);
    const e0 = ss(0, 1, f);
    veil.style.opacity = ss(.05, .75, lead).toFixed(3);
    const now = Math.round(shown); figs.forEach((l, i) => l.classList.toggle('on', now === i + 1 && Math.abs(shown - now) < .3));
    header.classList.toggle('px-away', shown > .5);
    // the surface that catches the shadows tips up from plaza to wall
    catcher.quaternion.slerpQuaternions(a.q, b.q, e0); v1.copy(a.base).lerp(b.base, e0); catcher.position.set(mix(a.cx, b.cx, e0) + v1.x, mix(a.cy, b.cy, e0) + v1.y, v1.z);
    catcher.material.opacity = (k === 0 ? mix(.3, .16, e0) : .16) * (1 - Math.min(.7, Math.abs(yaw)));
    nrm.set(0, 0, 1).applyQuaternion(catcher.quaternion); v2.set(mix(a.cx, b.cx, e0), mix(a.cy, b.cy, e0), 0); plane.setFromNormalAndCoplanarPoint(nrm, v2);
    yaw += (yawGoal - yaw) * (1 - Math.pow(.002, dt)); if (!drag) yawGoal *= Math.pow(.25, dt);
    const py = mix(a.cy, b.cy, e0); turn.position.set(0, py, 0); turn.rotation.set(0, yaw + (ptr.on && lead > .5 ? ptr.x * .16 : 0), 0); turn.updateMatrixWorld();
    if (ptr.on) { ray.setFromCamera(ptr, cam); if (!ray.ray.intersectPlane(plane, hit)) hit.set(1e3, 0, 0); else turn.worldToLocal(hit); } else hit.set(1e3, 0, 0);
    const qa = a.q, qb = b.q, reach = lead < .5 ? 1.15 : .95;
    for (let i = 0; i < N; i++) {
      const j = i * 3, dly = (i / N * .55 + rnd(i + 3) * .45) * .42, e = ss(dly, dly + .58, f), arc = Math.sin(e * Math.PI), r1 = rnd(i + 17) - .5, r2 = rnd(i + 23);
      let x = mix(a.p[j], b.p[j], e) + arc * r1 * 1.6, y = mix(a.p[j + 1], b.p[j + 1], e) - py + arc * (r2 - .35) * 1.5, z = mix(a.p[j + 2], b.p[j + 2], e) + arc * (.8 + r2 * 2.6);
      const ripple = k === 0 && !still ? Math.sin(t * 1.5 - Math.hypot(a.p[j], a.p[j + 1] * 2) * 1.5) * .055 * (1 - e) : 0;
      const dx = x - hit.x, dy = y - hit.y, dz = z - hit.z, dd = Math.sqrt(dx * dx + dy * dy + dz * dz), g = dd < reach ? Math.pow(1 - dd / reach, 2) : 0;
      // pointer: pieces step out of the way, then settle back
      for (let c = 0; c < 3; c++) { const want = g * ([dx, dy, dz][c] / (dd + .15) * .5 + [nrm.x, nrm.y, nrm.z][c] * .85) * 1.1; V[j + c] += (want - D[j + c]) * 90 * dt; V[j + c] *= Math.pow(.0009, dt); D[j + c] += V[j + c] * dt; }
      q.slerpQuaternions(qa, qb, e); q2.setFromAxisAngle(axis[i], e * Math.PI + D[j + 2] * 1.2 + D[j] * .8); q.multiply(q2);
      const sz = mix(a.size, b.size, e) * (1 - arc * .12);
      v1.set(x + D[j] + nrm.x * ripple, y + D[j + 1] + nrm.y * ripple, z + D[j + 2] + nrm.z * ripple); v2.setScalar(sz); m4.compose(v1, q, v2); mesh.setMatrixAt(i, m4);
      for (let c = 0; c < 3; c++) mesh.instanceColor.array[j + c] = mix(a.c[j + c], b.c[j + c], e);
    }
  }

  /* ---------- campus scene ---------- */
  const phase = w => w < 2 ? 'Blueprint' : w < (cfg.wk || 7) - 1 ? 'Hire & Build' : 'Go Live';
  function drawCampus(t, dt) {
    const r = gcc.getBoundingClientRect(), pin = slot.parentElement.classList.contains('px-pin2') ? slot.parentElement.offsetHeight : slot.offsetHeight, stack = getComputedStyle(slot).position === 'sticky';
    const run = Math.max(1, r.height - (stack ? slot.offsetHeight : pin)), raw = clamp(-r.top / run);
    if (raw < .03) force = false;
    const want = still || force ? 1 : clamp(raw * 1.12), ease = still || fresh ? 1 : 1 - Math.pow(force ? .25 : .004, dt); uShown += (want - uShown) * ease; if (Math.abs(want - uShown) < .0008) uShown = want;
    const two = cfg.loc === 'Both Campuses' ? 1 : 0; bothK += (two - bothK) * (still ? 1 : 1 - Math.pow(.03, dt));
    const u = uShown, wk = cfg.wk || 7, w = u * wk;
    A.position.x = -GAP * bothK; B.position.x = GAP * mix(1.5, 1, bothK); B.visible = bothK > .02; B.scale.setScalar(Math.max(.001, ss(.15, 1, bothK)));
    [A, B].forEach(g => { g.floors.forEach((f, k) => { f.position.y = ss(.16 + k * .13, .36 + k * .13, u) * FH * k; const d = k ? ss(.02 + k * .13, .16 + k * .13, u) : ss(-.1, .12, u); f.scale.set(Math.max(.001, d), 1, Math.max(.001, k ? 1 : ss(-.06, .14, u))); f.visible = d > .001; const s = ss(.28 + k * .13, .46 + k * .13, u); f.st.scale.y = Math.max(.001, s); f.st.visible = s > .002; });
      const ch = ss(.2, .55, u) * 8.1; g.core.scale.y = Math.max(.001, ch); g.core.position.y = ch / 2 - .18; g.core.visible = ch > .02; });
    // camera: low over the plan, then rising and turning as the building grows. Drag adds to it.
    if (!drag) { azV *= Math.pow(.05, dt); az += azV * dt; } az = clamp(az, -.95, .75);
    const asp = W / H, fit = Math.max(1, 1.12 / asp), dist = mix(33, 40, ss(0, .6, u)) * mix(1, 1.62, bothK) * fit, a = mix(.28, .62, ss(0, 1, u)) + az * (1 - bothK * .85) + (ptr.on ? ptr.x * .05 : 0) - bothK * .1, el = mix(.95, .5, ss(0, .7, u)) + (ptr.on ? -ptr.y * .03 : 0);
    const tx = mix(1.1, 1.6, bothK) * Math.min(1, asp * .9), ty = -2.2 * bothK + mix(-.4, 2.4, ss(.1, .6, u)), tz = mix(2.6, 1.2, ss(.1, .7, u));
    cam.position.set(Math.sin(a) * Math.cos(el) * dist + tx, ty + Math.sin(el) * dist, tz + Math.cos(a) * Math.cos(el) * dist); cam.lookAt(tx, ty, tz); cam.updateMatrixWorld();
    turn.position.set(0, 0, 0);
    const live = ss(.86, 1, u); hemi.intensity = mix(.42, .72, live); key.intensity = mix(1.9, 2.6, live);
    const ez = fresh || still ? 1 : 1 - Math.pow(.0006, dt);
    q.identity();
    for (let i = 0; i < N; i++) {
      const j = i * 3; campus(i, u, two, t); const rate = ez * (fresh || still ? 1 : .55 + rnd(i) * .45);
      for (let c = 0; c < 3; c++) { P[j + c] += (o.p[c] - P[j + c]) * rate; S[j + c] += (o.s[c] - S[j + c]) * rate; K[j + c] += (o.c.toArray()[c] - K[j + c]) * rate; mesh.instanceColor.array[j + c] = K[j + c]; }
      v1.set(P[j], P[j + 1], P[j + 2]); v2.set(Math.max(.0005, S[j]), Math.max(.0005, S[j + 1]), Math.max(.0005, S[j + 2])); m4.compose(v1, q, v2); mesh.setMatrixAt(i, m4);
    }
    fresh = false;
    // words that stay attached to the model
    tags.forEach(el => { const [x, y, z, from, kind] = el.dataset.at.split(','); const floor = +y, yy = floor < 0 ? -.2 : ss(.16 + floor * .13, .36 + floor * .13, u) * FH * floor + .5;
      const bx = kind === 'b' ? B.position.x : A.position.x; v1.set(+x + bx, yy, +z).project(cam); if (floor >= 0) { v2.set(+x + bx, yy, -z).project(cam); if (v2.x > v1.x) v1.copy(v2); } const on = u >= +from && (kind !== 'b' || bothK > .6) && (floor >= 0 || bothK > .6) && (floor < 0 || bothK < .4);
      el.style.transform = `translate(${Math.min((v1.x * .5 + .5) * W, W - (el.w || (el.w = el.offsetWidth)) - 14).toFixed(1)}px,${((-v1.y * .5 + .5) * H).toFixed(1)}px)`; el.classList.toggle('on', on); });
    if (week && document.activeElement !== week || !scrub) { week.max = wk; week.value = w; } week.style.setProperty('--p', (week.value / wk * 100) + '%');
    const label = `Week ${Math.max(1, Math.ceil(w - .02))}`, ph = phase(w); if (weekT.dataset.v !== label + ph) { weekT.dataset.v = label + ph; weekT.innerHTML = `<b>${label}</b> ${ph.replace('&', '&amp;')}`; week.setAttribute('aria-valuetext', `${label}, ${ph}`); }
  }

  /* ---------- input ---------- */
  let drag = null, scrub = false;
  const track = (el, isOpen) => {
    el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(); if (e.pointerType === 'mouse' || drag) { ptr.x = (e.clientX - r.left) / r.width * 2 - 1; ptr.y = 1 - (e.clientY - r.top) / r.height * 2; ptr.on = true; }
      if (drag) { const d = e.clientX - drag.x, n = performance.now(); if (isOpen) yawGoal = clamp(drag.v + d * .005, -.75, .75); else { az = drag.v - d * .006; azV = -(e.clientX - drag.l) * .006 / Math.max(.008, (n - drag.t) / 1000); drag.l = e.clientX; drag.t = n; } } });
    el.addEventListener('pointerleave', () => { if (!drag) ptr.on = false; });
    el.addEventListener('pointerdown', e => { if (e.button || e.target.closest('a,button,input,label')) return; if (isOpen && shown < .5) { if (e.pointerType !== 'mouse') return; return; } drag = { x: e.clientX, l: e.clientX, t: performance.now(), v: isOpen ? yawGoal : az }; el.setPointerCapture(e.pointerId); el.classList.add('px-grab'); if (e.pointerType === 'mouse') e.preventDefault(); });
    const end = () => { drag = null; el.classList.remove('px-grab'); }; el.addEventListener('pointerup', end); el.addEventListener('pointercancel', () => { end(); ptr.on = false; });
  };
  if (!still) { track(header, true); track(slot, false); }
  week.addEventListener('input', () => { scrub = true; force = false; const r = gcc.getBoundingClientRect(), wk = cfg.wk || 7, stack = getComputedStyle(slot).position === 'sticky', run = r.height - (stack ? slot.offsetHeight : slot.parentElement.offsetHeight);
    const y = scrollY + r.top + week.value / wk / 1.12 * run + 1; (window.XTScroll || (v => scrollTo(0, v)))(y); });
  week.addEventListener('keydown', e => { const d = { ArrowRight: .5, ArrowUp: .5, ArrowLeft: -.5, ArrowDown: -.5 }[e.key]; if (!d) return; e.preventDefault(); week.value = Math.round((+week.value + d) * 2) / 2; week.dispatchEvent(new Event('input')); scrub = false; });
  week.addEventListener('change', () => { scrub = false; });
  let dirty = false;
  document.addEventListener('xt:pod', e => { if (e.detail && e.detail.user) { force = true; } dirty = true; if (still && stage === 'gcc') render(0); });

  /* ---------- loop ---------- */
  let last = 0;
  const near = el => { const r = el.getBoundingClientRect(); return r.bottom > -40 && r.top < innerHeight + 40; };
  function render(now) {
    const t = now / 1000, dt = clamp(t - last, .001, .05); last = t;
    const want = near(gcc) && (stage === 'gcc' || !near(open)) ? 'gcc' : near(open) ? 'open' : null;
    if (!want) return;
    if (want !== stage) mount(want);
    stage === 'open' ? drawOpen(t, dt) : drawCampus(t, dt);
    mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true; R.render(scene, cam);
  }
  window.XTPieces = { get state() { return { stage, shown, u: uShown, calls: R.info.render.calls, tris: R.info.render.triangles }; } };
  const relayout = () => { if (stage) { const s = stage; stage = null; mount(s); if (still) render(performance.now()); } };
  let rt; new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(() => { const h = stage === 'open' ? header : slot; if (stage && (h.clientWidth !== W || h.clientHeight !== H)) relayout(); }, 60); }).observe(root);
  addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(relayout, 80); });
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); root.classList.remove('px-on'); });
  const fonts = document.fonts ? document.fonts.load('600 300px Geist', '0257+$M').catch(() => 0) : Promise.resolve();
  Promise.race([fonts, new Promise(r => setTimeout(r, 2500))]).then(() => {
    requestAnimationFrame(() => {
      if (still) { render(performance.now()); addEventListener('scroll', () => requestAnimationFrame(render), { passive: true }); cv.classList.add('in'); return; }
      const loop = n => { render(n); requestAnimationFrame(loop); }; requestAnimationFrame(loop); setTimeout(() => cv.classList.add('in'), 60);
    });
  });
})();
