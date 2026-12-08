// Sunset variant of the walk (?walk=sunset): an aisle on a waterside terrace at golden hour, a flowered
// arch at the end, and the ten designs on easels along the way. Same contract as aisle.js.
// shortcut: duplicates aisle.js's scroll/skip/idle code while both walks are on trial; delete the loser.
const root = document.documentElement, sec = document.getElementById('aisle');

if (sec && !root.classList.contains('no-aisle')) {
  const done = () => { try { sessionStorage.setItem('aw-walked', '1') } catch (e) {} };
  sec.querySelector('.skip').addEventListener('click', () => {
    done();
    document.querySelector('.wall-red').scrollIntoView({ behavior: 'instant' });
    document.querySelector('#who input')?.focus({ preventScroll: true });
  });
  start(done).catch(e => { console.warn('Aisle intro off:', e); root.classList.add('no-aisle') });
}

async function start(done) {
  const [T, { EffectComposer }, { RenderPass }, { UnrealBloomPass }, { OutputPass }, { mergeGeometries }, { GLTFLoader }, { MeshoptDecoder }] = await Promise.all([
    import('three'),
    import('three/addons/postprocessing/EffectComposer.js'),
    import('three/addons/postprocessing/RenderPass.js'),
    import('three/addons/postprocessing/UnrealBloomPass.js'),
    import('three/addons/postprocessing/OutputPass.js'),
    import('three/addons/utils/BufferGeometryUtils.js'),
    import('three/addons/loaders/GLTFLoader.js'),
    import('three/addons/libs/meshopt_decoder.module.js'),
  ]);
  const works = window.awWorks || [];
  await Promise.all(['italic 150px "Instrument Serif"', '150px "Instrument Serif"', '700 60px "Schibsted Grotesk"', ...works.map(w => `60px "${w.font}"`)].map(f => document.fonts.load(f))).catch(() => {});

  const stage = sec.querySelector('.stage'), canvas = sec.querySelector('canvas');
  const fade = sec.querySelector('.fade'), hint = sec.querySelector('.hint'), skip = sec.querySelector('.skip');
  const small = matchMedia('(max-width: 700px)').matches;

  const R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  R.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 1.75));
  R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.1;
  // nothing moves but the camera, so the shadows are drawn once
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.shadowMap.autoUpdate = false;

  const S = new T.Scene();
  S.background = new T.Color('#d9c2b4');
  const cam = new T.PerspectiveCamera(60, 1, .05, 600);

  const std = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: .85, ...o });
  const add = (geo, mat, x, y, z, parent = S) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m };
  const box = new T.BoxGeometry(1, 1, 1), o = new T.Object3D(), V = (x, y, z) => new T.Vector3(x, y, z), UP = V(0, 1, 0);
  const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];
  const glow = glowTex(T);
  // bloom as you pass: flowers open, and flames swell, once the walker comes within a few metres; they stay open
  const reach = { value: -2.6 }, near = 'smoothstep(uReach - 7., uReach - 5., ';
  const blooming = (mat, at, code) => { mat.onBeforeCompile = sh => { sh.uniforms.uReach = reach; sh.vertexShader = 'uniform float uReach;\n' + sh.vertexShader.replace(at, code) }; return mat };
  const inst = (geo, mat, list, shadow = true) => {   // list of [x,y,z, sx,sy,sz, rx,ry,rz, color?]
    const m = new T.InstancedMesh(geo, mat, list.length);
    list.forEach(([x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0, c], i) => {
      o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.set(sx, sy, sz); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
      if (c) m.setColorAt(i, new T.Color(c));
    });
    m.castShadow = shadow; m.receiveShadow = true; S.add(m); return m;
  };

  // golden hour: a low sun behind the arch, warm sky light everywhere else
  S.add(new T.HemisphereLight('#f6e1d4', '#8c7663', 1.15));
  const sun = new T.DirectionalLight('#ffbd7a', 4.2);
  sun.position.set(-13, 6.5, -24); sun.target.position.set(0, 0, -5); S.add(sun, sun.target);
  sun.castShadow = true; sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 70 });
  sun.shadow.bias = -.0004; sun.shadow.normalBias = .02;
  const fill = new T.DirectionalLight('#ffe6cf', 1); fill.position.set(1, 4, 10); S.add(fill);   // bounce off the terrace, so backlit flowers stay white

  // the far shore, sky and water are one painted backdrop: nothing out there needs to be 3D
  const AX = -1.15, AZ = -14.4, SX = .1, SZ = -13.1, WALL = -16.6;
  add(new T.PlaneGeometry(1000, 250), new T.MeshBasicMaterial({ map: backdrop(T), fog: false }), 0, 123.5, -260).castShadow = false;
  const water = add(new T.PlaneGeometry(1000, 244), new T.MeshBasicMaterial({ map: waterTex(T) }), 0, -1.4, -138);
  water.rotation.x = -Math.PI / 2; water.castShadow = false;

  // terrace: paving, a strip of lawn on the right, the cream runner, a low stone wall and railings
  const ground = add(new T.PlaneGeometry(60, 30), std('#bba997', { roughness: .95 }), 0, 0, -2); ground.rotation.x = -Math.PI / 2;
  add(new T.PlaneGeometry(5, 15), std('#7f8a4c'), 3.6, .004, -6).rotation.x = -Math.PI / 2;
  add(new T.PlaneGeometry(1.7, 13.2), std('#f5efe5', { roughness: .9 }), 0, .01, -3.65).rotation.x = -Math.PI / 2;
  add(box, std('#a59583', { roughness: .95 }), 0, .3, WALL).scale.set(60, .6, .35);
  const rail = [];
  for (const [a, b] of [[-11, -2.6], [3.2, 11]]) {
    for (let x = a; x <= b; x += .13) rail.push(x, .6, WALL, x, 1.32, WALL);
    rail.push(a, 1.32, WALL, b, 1.32, WALL, a, 1.22, WALL, b, 1.22, WALL);
  }
  const rg = new T.BufferGeometry(); rg.setAttribute('position', new T.Float32BufferAttribute(rail, 3));
  S.add(new T.LineSegments(rg, new T.LineBasicMaterial({ color: '#2a2526' })));

  // the stage: a round platform with a step, under the arch
  add(new T.CylinderGeometry(2.4, 2.4, .42, 72), std('#efe7da', { roughness: .8 }), SX, .21, SZ);
  add(box, std('#e9e0d2', { roughness: .8 }), 0, .105, -10.55).scale.set(1.7, .21, .6);

  // flowers: white hydrangea heads (bumpy spheres) with dark leaves, gathered into clusters
  const heads = [], leaves = [];
  const CREAM = ['#f6f2e8', '#efe9dc', '#fbf9f3', '#e8eadc', '#f3ede2'];
  const cluster = (x, y, z, n, sx, sy, sz, r = [.07, .12]) => {
    for (let i = 0; i < n * 2; i++) {
      const s = rnd(...r);
      heads.push([x + rnd(-sx, sx), y + rnd(-sy, sy), z + rnd(-sz, sz), s, s * .9, s, rnd(0, 3), rnd(0, 3), 0, pick(CREAM)]);
    }
    for (let i = 0; i < n * .8; i++) {
      const s = rnd(.035, .065);
      leaves.push([x + rnd(-sx, sx) * 1.3, y + rnd(-sy, sy) * 1.2 - .05, z + rnd(-sz, sz) * 1.3, s * 1.5, s * .35, s, rnd(-.6, .6), rnd(0, 6), rnd(-.6, .6), pick(['#5d7a45', '#6f8c52', '#4c6a3a'])]);
    }
  };

  // the arch: a sculpted model (Rodin, simplified); if it can't load, the hand-built arch below stands in
  const archModel = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('models/arch.glb').then(g => g.scene).catch(e => { console.warn('Arch model off:', e); return null });
  if (archModel) {
    archModel.scale.setScalar(2.4); archModel.position.set(AX, 0, AZ);
    archModel.traverse(m => { if (m.isMesh) { m.material = std('#f4efe7', { roughness: .7, emissive: '#fff1e0', emissiveIntensity: .12 }); m.castShadow = m.receiveShadow = true } });
    S.add(archModel);
  }
  const chiffon = new T.MeshStandardMaterial({ color: '#fdfaf6', emissive: '#fff0dc', emissiveIntensity: .25, roughness: .9, transparent: true, opacity: .8, side: T.DoubleSide, depthWrite: false });
  if (!archModel) {
  // slim white posts, a mass of flowers along the top and down the right post, chiffon drapes
  const white = std('#f2ede5', { roughness: .6 });
  for (const s of [-1, 1]) add(new T.CylinderGeometry(.045, .045, 3.92, 8), white, AX + s * 1.7, 1.96, AZ);
  add(box, white, AX, 3.92, AZ).scale.set(3.5, .08, .08);
  for (let x = AX - 2.1; x < AX + 2; x += .12) cluster(x, 3.95 + Math.sin((x - AX) * 1.1) * .12, AZ, 2, .1, .16, .3);
  for (let y = 1.2; y < 3.9; y += .15) cluster(AX + 1.75, y, AZ + .05, 2, .2, .1, .28, [.08, .14]);
  for (let y = 2.9; y < 3.9; y += .25) cluster(AX - 1.75, y, AZ + .05, 1, .18, .1, .25);
  for (let i = 0; i < 70; i++) {   // sprigs of greenery poking up and trailing off the arch
    const x = rnd(AX - 2.3, AX + 2.1), up = Math.random() < .6, s = rnd(.035, .06);
    leaves.push([x, up ? 4.1 + rnd(0, .45) : rnd(2.2, 3.8), AZ + rnd(-.35, .35), s * 1.6, s * .35, s, rnd(-.8, .8), rnd(0, 6), rnd(-.8, .8), pick(['#5d7a45', '#6f8c52'])]);
  }
  drape([[AX - 1.7, 3.9, AZ], [AX - 2.05, 2.1, AZ + .25], [AX - 2.15, .02, AZ + .55]], .25, 1.15);
  drape([[AX + 1.68, 3.85, AZ + .02], [AX + 1.85, 2, AZ + .2], [AX + 1.9, .43, AZ + .4]], .25, .85);
  drape([[AX - 1.6, 3.86, AZ + .06], [AX - .4, 3.05, AZ + .12], [AX + .5, 2.95, AZ + .12], [AX + 1.6, 3.6, AZ + .06]], .32, .32);
  }

  // stage and aisle flowers, as in the photograph
  cluster(1, .95, -12.6, 46, 1.05, .45, .5);
  cluster(-1.8, .55, -12, 24, .75, .3, .45);
  cluster(-3, .5, -14, 14, .5, .3, .4);
  for (const [x, z, n] of [[-1.2, -5.9, 16], [-1, -7, 14], [-1, -8.6, 12], [1.25, -6.2, 18], [1, -8.5, 12], [1.05, -9.8, 10]]) cluster(x, .5, z, n, .3, .2, .28);

  // candles in glass hurricanes along both edges, on the stage, and hanging lanterns in the arch
  const glass = [], wax = [], flames = [];
  const candle = (x, y, z, h) => {
    glass.push([x, y + h / 2 + .06, z, .075, h + .12, .075]);
    wax.push([x, y + h / 2, z, .05, h, .05]);
    flames.push(x, y + h + .035, z);
  };
  const trio = (x, y, z) => { candle(x, y, z, rnd(.42, .5)); candle(x + .14, y, z + .1, rnd(.28, .34)); candle(x - .05, y, z + .17, rnd(.18, .22)) };
  trio(-.75, 0, -6.3); for (const z of [-7.8, -9.4]) trio(-.98, 0, z);
  for (const z of [-5.2, -7.1, -9.1]) trio(.98, 0, z);
  trio(-1.3, .42, -11.3); trio(.75, .42, -11.2);
  const lanterns = [];
  for (let i = 0; i < 7; i++) {
    const x = AX - .8 + i * .3, y = rnd(2.5, 3.05), z = AZ + rnd(-.1, .1);
    lanterns.push(x, archModel ? 3.62 : 3.9, z, x, y + .08, z); flames.push(x, y, z);
    glass.push([x, y, z, .07, .1, .07]);
  }
  const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(lanterns, 3));
  S.add(new T.LineSegments(lg, new T.LineBasicMaterial({ color: '#8a7656' })));
  inst(new T.CylinderGeometry(1, 1, 1, 14, 1, true), std('#ffffff', { roughness: .05, transparent: true, opacity: .22, depthWrite: false, side: T.DoubleSide }), glass, false);
  inst(new T.CylinderGeometry(1, 1, 1, 12), std('#f4ead8', { emissive: '#ffcc8a', emissiveIntensity: .35 }), wax);
  const flameGeo = new T.BufferGeometry(); flameGeo.setAttribute('position', new T.Float32BufferAttribute(flames, 3));
  const flamePts = (size, opacity) => { const p = new T.Points(flameGeo, blooming(new T.PointsMaterial({ map: glow, color: '#ffd48a', size, opacity, transparent: true, depthWrite: false, blending: T.AdditiveBlending }), 'gl_PointSize = size;', `gl_PointSize = size * (.55 + .45 * ${near}position.z));`)); p.renderOrder = 3; S.add(p) };
  flamePts(.07, 1); flamePts(small ? .5 : .32, small ? .5 : .35);

  // gold chairs with white organza sashes, in rows either side of the aisle
  const chairGeo = chairFrame(), gold = std('#d2ad68', { metalness: .25, roughness: .4 });
  const seats = [], sashes = [], bows = [], frames = [];
  const ROWS = [-6, -6.9, -7.8, -8.7, -9.6];
  for (const s of [-1, 1]) for (const z of ROWS) for (const k of [1, 2, 3, 4]) {   // k = 0, the aisle seat, holds an easel
    const x = s * (1.65 + k * .6);
    frames.push([x, 0, z, 1, 1, 1]);
    seats.push([x, .47, z, .4, .05, .4]);
    sashes.push([x, .78, z + .22, .3, .42, 1]);
    bows.push([x, .9, z + .25, .09, .07, .05]);
  }
  inst(chairGeo, gold, frames);
  inst(box, std('#f4efe6'), seats);
  const organza = new T.MeshStandardMaterial({ color: '#fffdf8', emissive: '#fff3e2', emissiveIntensity: .2, roughness: .9, transparent: true, opacity: .82, side: T.DoubleSide });
  inst(new T.PlaneGeometry(1, 1), organza, sashes);
  inst(new T.SphereGeometry(1, 10, 8), organza, bows);

  // the ten designs on easels lining the aisle, each angled to the walker; the first is the couple's sign
  let C = {}; try { C = JSON.parse(localStorage.getItem('aw-couple') || '{}') } catch (e) {}
  const named = C.a && C.b, date = C.d && new Date(C.d + 'T12:00');
  easel(-1.15, -5.6, .55, .8, 1.05, ourSign());
  works.slice(0, 10).forEach((w, i) => easel((i % 2 ? 1 : -1) * 1.7, ROWS[i >> 1], (i % 2 ? 1 : -1) * -.7, .5, .7, card(w)));

  // petals scattered along the runner's edges, a few drifting into the middle
  const petals = [];
  for (let i = 0; i < (small ? 600 : 1200); i++) {
    const edge = Math.random() < .78, s = Math.random() < .5 ? -1 : 1;
    const x = edge ? s * rnd(.55, 1.2) : rnd(-.8, .8), z = rnd(-10.2, -2.4);
    if (!edge && Math.random() < .5) continue;
    const r = rnd(.03, .045);
    petals.push([x, .016 + Math.random() * .004, z, r * 1.3, r, 1, -Math.PI / 2, 0, rnd(0, 6), pick(['#f8f3ea', '#f1ebe0', '#fbf8f2'])]);
  }
  inst(new T.CircleGeometry(1, 9), std('#ffffff', { roughness: .7, side: T.DoubleSide }), petals, false);

  // a low branch over the top-left corner, and the hedge along the wall
  for (let i = 0; i < 90; i++) {
    const t = Math.random(), s = rnd(.05, .085);
    leaves.push([-2.3 + t * 1.3 + rnd(-.2, .2), 3.1 - t * .45 + rnd(-.25, .2), -4.6 + rnd(-.3, .3), s * 1.5, s * .3, s, rnd(-.9, .9), rnd(0, 6), rnd(-.9, .9), pick(['#2f4a22', '#3f5f2c', '#4b6e31'])]);
  }
  const hedge = [];
  for (let i = 0; i < 70; i++) { const r = rnd(.3, .5); hedge.push([rnd(-10, -3), rnd(.4, 1.1), WALL + rnd(.3, .8), r, r, r, 0, 0, 0, pick(['#2e3f25', '#36492a', '#28381f'])]) }

  const ico = new T.IcosahedronGeometry(1, 2), bump = ico.attributes.position, v = V();
  for (let i = 0; i < bump.count; i++) {   // floret bumps; depends only on position, so shared corners stay closed
    v.fromBufferAttribute(bump, i);
    v.multiplyScalar(1 + .07 * Math.sin(v.x * 11) * Math.sin(v.y * 13 + 1) * Math.sin(v.z * 12 + 2)); bump.setXYZ(i, v.x, v.y, v.z);
  }
  ico.computeVertexNormals();
  inst(ico, blooming(std('#ffffff', { roughness: .75, emissive: '#fff3e4', emissiveIntensity: .18 }), '#include <begin_vertex>', `#include <begin_vertex>
    float f = ${near}instanceMatrix[3].z);
    transformed *= .45 + .55 * f + .18 * sin(f * 3.1416);   // a bud, a small overshoot, then settled`), heads);
  inst(new T.IcosahedronGeometry(1, 1), std('#ffffff', { roughness: .8 }), [...leaves, ...hedge]);

  // glow: real bloom where the device can afford it; bigger halos stand in on phones
  let comp = null;
  if (!small) {
    comp = new EffectComposer(R);
    comp.addPass(new RenderPass(S, cam));
    comp.addPass(new UnrealBloomPass(new T.Vector2(512, 512), .5, .45, .92));
    comp.addPass(new OutputPass());
  }

  const size = () => {
    const w = stage.clientWidth, h = stage.clientHeight;
    R.setSize(w, h, false); comp?.setSize(w, h);
    cam.aspect = w / h; cam.fov = w / h < .8 ? 56 : 48; cam.updateProjectionMatrix();
  };
  size(); addEventListener('resize', size);
  R.shadowMap.needsUpdate = true;

  // the reference photo over the scene, for matching it by eye (?walk=sunset&ref; R toggles it)
  if (/[?&]ref/.test(location.search)) {
    const im = new Image(); im.src = '.impeccable/ref/aisle-1.jpg';
    im.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.5;z-index:3;pointer-events:none';
    stage.append(im); addEventListener('keydown', e => { if (e.key === 'r') im.hidden = !im.hidden });
  }

  // scroll → progress; walk the aisle past the easels, hold before the stage, then up through the arch
  const prog = () => { const r = sec.getBoundingClientRect(), span = r.height - innerHeight; return span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 1 };
  const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) };
  // the opening frame is the photograph's viewpoint
  const Z0 = -2.6, X0 = -.35, pathZ = p => p < .5 ? Z0 - 3.8 * p / .5 : p < .68 ? Z0 - 3.8 - .6 * (p - .5) / .18 : Z0 - 4.4 - 8.6 * (p - .68) / .32;
  let cur = prog(), px = 0, pxT = 0, last = performance.now(), running = false, visible = true;
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') pxT = e.clientX / innerWidth * 2 - 1 }, { passive: true });

  const tick = now => {
    if (!visible) { running = false; return }
    const dt = Math.min(.1, (now - last) / 1000); last = now;
    const p = prog(), k = 1 - Math.exp(-dt * 6);
    cur += (p - cur) * k; px += (pxT - px) * k;
    if (p > .98) done();

    const z = pathZ(cur), toArch = ss(-10.3, -13.8, z);
    const x = px * .3 * (1 - cur) + X0 + (AX - X0) * toArch, y = 1.85 + .42 * ss(-10.2, -10.8, z) + Math.sin(z * 2.3) * .01;
    cam.position.set(x, y, z); reach.value = Math.min(reach.value, z);
    cam.lookAt(x + px * .2 * (1 - cur), y - 1.76 + 1.45 * ss(.2, .55, cur), z - 10);

    fade.style.opacity = ss(.9, .98, cur);
    hint.style.opacity = 1 - ss(.1, .16, p);
    skip.style.opacity = 1 - ss(.84, .92, cur);
    skip.style.visibility = cur > .95 ? 'hidden' : '';

    comp ? comp.render(dt) : R.render(S, cam);
    requestAnimationFrame(tick);
  };

  const idle = setTimeout(() => {
    if (scrollY > 0 || document.hidden) return;
    const dist = (sec.offsetHeight - innerHeight) * .1, t0 = performance.now();
    let stop = false;
    for (const e of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(e, () => stop = true, { once: true, passive: true });
    const step = now => {
      if (stop) return;
      const k = Math.min(1, (now - t0) / 2800);
      scrollTo({ top: dist * k * k * (3 - 2 * k), behavior: 'instant' });
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, 2200);
  addEventListener('scroll', () => clearTimeout(idle), { once: true, passive: true });

  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !running) { running = true; last = performance.now(); requestAnimationFrame(tick) }
  }).observe(sec);

  // a length of chiffon following a curve, widening as it falls, with soft folds
  function drape(pts, w0, w1) {
    const curve = new T.CatmullRomCurve3(pts.map(p => V(...p))), U = 8, L = 30;
    const g = new T.PlaneGeometry(1, 1, U, L), pos = g.attributes.position, c = V(), tg = V(), side = V();
    for (let j = 0; j <= L; j++) {
      const t = j / L; curve.getPointAt(t, c); curve.getTangentAt(t, tg);
      side.crossVectors(tg, V(0, 0, 1)).normalize(); if (Math.abs(tg.z) > .9) side.set(1, 0, 0);
      const w = w0 + (w1 - w0) * t;
      for (let i = 0; i <= U; i++) {
        const u = i / U - .5, n = j * (U + 1) + i;
        pos.setXYZ(n, c.x + side.x * u * w, c.y + side.y * u * w, c.z + side.z * u * w + Math.sin(u * Math.PI * 5 + t * 3) * .05 * (.3 + t));
      }
    }
    g.computeVertexNormals();
    const m = new T.Mesh(g, chiffon); m.castShadow = true; S.add(m);
  }

  // one chiavari chair frame as merged gold rods; seats, sashes and bows are instanced alongside
  function chairFrame() {
    const rods = [], rod = (a, b, r = .012) => {
      const A = V(...a), B = V(...b), g = new T.CylinderGeometry(r, r, A.distanceTo(B), 5);
      g.applyQuaternion(new T.Quaternion().setFromUnitVectors(UP, B.clone().sub(A).normalize()));
      g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2); rods.push(g);
    };
    for (const s of [-1, 1]) { rod([s * .19, 0, -.19], [s * .19, .45, -.19]); rod([s * .19, 0, .2], [s * .18, .95, .22]) }
    rod([-.18, .95, .22], [.18, .95, .22], .016); rod([-.19, .45, -.19], [.19, .45, -.19]);
    for (const x of [-.09, 0, .09]) rod([x, .48, .21], [x, .95, .22], .008);
    return mergeGeometries(rods);
  }

  // an easel holding a board; the board faces +z before the easel turns
  function easel(x, z, ry, bw, bh, tex) {
    const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = ry; S.add(g);
    const b0 = bh < 1 ? .75 : .55, top = b0 + bh + .15, legMat = std('#c9a462', { metalness: .25, roughness: .45 });
    const leg = (a, b) => { const A = V(...a), B = V(...b), m = add(new T.CylinderGeometry(.014, .014, A.distanceTo(B), 6), legMat, 0, 0, 0, g); m.position.copy(A).add(B).multiplyScalar(.5); m.quaternion.setFromUnitVectors(UP, B.sub(A).normalize()) };
    leg([-bw * .45, 0, .04], [0, top, -.05]); leg([bw * .45, 0, .04], [0, top, -.05]); leg([0, 0, -.5], [0, top - .1, -.07]);   // behind the board
    add(box, legMat, 0, b0 - .02, .05, g).scale.set(bw + .1, .03, .07);
    const board = add(new T.PlaneGeometry(bw, bh), new T.MeshStandardMaterial({ map: tex, roughness: .7 }), 0, b0 + bh / 2, .05, g);
    const fr = std('#d6b06a', { metalness: .3, roughness: .35 }), t = .035;
    for (const [fx, fy, sx, sy] of [[0, bh / 2, bw + t * 2, t], [0, -bh / 2, bw + t * 2, t], [-bw / 2, 0, t, bh], [bw / 2, 0, t, bh]]) {
      add(box, fr, fx, b0 + bh / 2 + fy, .05, g).scale.set(sx, sy, .03);
    }
  }

  function ourSign() {
    const c = document.createElement('canvas'); c.width = 600; c.height = 790;
    const g = c.getContext('2d'); g.fillStyle = '#f8f3ea'; g.fillRect(0, 0, 600, 790);
    g.strokeStyle = '#c9a35e'; g.lineWidth = 3; g.strokeRect(30, 30, 540, 730);
    g.fillStyle = '#8a6a3e'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = 'italic 150px "Instrument Serif",serif'; g.fillText('Our', 230, 260); g.fillText('Wedding', 300, 400);
    if (named) {
      let s = 64; do g.font = `italic ${s}px "Instrument Serif",serif`; while (g.measureText(`${C.a} & ${C.b}`).width > 480 && (s -= 4) > 20);
      g.fillText(`${C.a} & ${C.b}`, 300, 540);
      if (date && !isNaN(date)) { g.font = '700 24px "Schibsted Grotesk",sans-serif'; g.letterSpacing = '6px'; g.fillText(date.toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' }).toUpperCase(), 303, 610) }
    }
    g.lineWidth = 4; g.strokeStyle = '#8a6a3e'; g.beginPath();   // a hand-drawn heart
    g.moveTo(300, 700); g.bezierCurveTo(250, 660, 255, 620, 285, 628); g.bezierCurveTo(296, 632, 300, 645, 300, 650);
    g.bezierCurveTo(300, 645, 304, 632, 315, 628); g.bezierCurveTo(345, 620, 350, 660, 300, 700); g.stroke();
    return canvasTex(c);
  }

  // a design's thumbnail art (the same SVG the gallery uses), its title in its own typeface beneath
  function card(w) {
    const c = document.createElement('canvas'); c.width = 400; c.height = 560;
    const g = c.getContext('2d'); g.fillStyle = w.bg; g.fillRect(0, 0, 400, 560);
    g.fillStyle = w.fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    let s = 40; do g.font = `${s}px "${w.font}",serif`; while (g.measureText(w.t).width > 360 && --s > 12);
    g.fillText(w.t, 200, 525);
    const tex = canvasTex(c), im = new Image();
    im.onload = () => { g.drawImage(im, 0, 0, 400, 500); tex.needsUpdate = true };
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(w.art.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="500"'));
    return tex;
  }

  function canvasTex(c) { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t }
}

// sky, clouds and the far shore (a suspension bridge, a hillside city, a few towers) on one canvas.
// 4096 px across 1000 m at 260 m out; the bottom edge is the waterline.
function backdrop(T) {
  const W = 4096, H = 1024, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), m = W / 1000, X = x => W / 2 + x * m, base = H - 6;
  const sky = g.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#a9b6c6'); sky.addColorStop(.3, '#dcc9c2'); sky.addColorStop(.6, '#f2cba8'); sky.addColorStop(.85, '#f8cf9e'); sky.addColorStop(1, '#f9dcb6');
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  const sun = g.createRadialGradient(X(-60), base, 0, X(-60), base, 700);
  sun.addColorStop(0, '#ffe6bcdd'); sun.addColorStop(1, '#ffe6bc00'); g.fillStyle = sun; g.fillRect(0, 0, W, H);
  g.filter = 'blur(14px)';   // thin cirrus streaks
  for (let i = 0; i < 14; i++) {
    g.fillStyle = `rgba(255,246,236,${.18 + Math.random() * .25})`; g.beginPath();
    g.ellipse(X(-20 + Math.random() * 200), 150 + Math.random() * 380, 180 + Math.random() * 260, 10 + Math.random() * 14, -.35 + Math.random() * .2, 0, 7); g.fill();
  }
  g.filter = 'none';
  // the far hills, lower and paler to the left
  g.fillStyle = '#a99fa6'; g.beginPath(); g.moveTo(0, base);
  for (let x = 0; x <= W; x += 16) g.lineTo(x, base - 12 - 6 * Math.sin(x / 210) - 4 * Math.sin(x / 77));
  g.lineTo(W, base); g.fill();
  g.fillStyle = '#8f8590'; g.beginPath(); g.moveTo(X(-15), base);
  for (let x = X(-15); x <= W; x += 12) { const t = Math.min(1, (x - X(-15)) / (X(70) - X(-15))); g.lineTo(x, base - Math.max(0, t) * (70 + 18 * Math.sin(x / 130) + 8 * Math.sin(x / 41))) }
  g.lineTo(W, base); g.fill();
  for (let i = 0; i < 1400; i++) {   // houses and evening windows on the hillside
    const x = X(-10) + Math.random() * (W - X(-10)), t = Math.min(1, (x - X(-15)) / (X(70) - X(-15))), y = base - Math.random() * t * 68;
    g.fillStyle = Math.random() < .25 ? `rgba(255,214,150,${.5 + Math.random() * .5})` : pick(['#9d929a', '#b0a5aa', '#857b86']);
    g.fillRect(x, y, 2 + Math.random() * 3, 2 + Math.random() * 2);
  }
  g.fillStyle = '#7d7584';
  for (const [x, w, h] of [[55, 4, 80], [61, 3.5, 120], [66, 4, 105], [71, 3.5, 128], [76, 4.5, 95], [50, 3, 70]]) g.fillRect(X(x), base - h, w * m, h);
  // the suspension bridge on the left
  g.strokeStyle = g.fillStyle = '#958c97'; const L = X(-110), A = X(-90), B = X(-70), Rr = X(-52), deck = base - 44;
  g.fillRect(L, deck, Rr - L, 5);
  for (const tx of [A, B]) g.fillRect(tx - 3, deck - 30, 6, 40);
  g.lineWidth = 2; g.beginPath(); g.moveTo(L, deck); g.quadraticCurveTo((L + A) / 2, deck - 8, A, deck - 30);
  g.quadraticCurveTo((A + B) / 2, deck + 10, B, deck - 30); g.quadraticCurveTo((B + Rr) / 2, deck - 8, Rr, deck); g.stroke();
  g.lineWidth = 1; for (let x = L; x < Rr; x += 10) { g.beginPath(); g.moveTo(x, deck); g.lineTo(x, deck - 8); g.stroke() }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
  function pick(a) { return a[Math.random() * a.length | 0] }
}

// the water: sky-coloured near the horizon, deeper blue close in, broken by glints of the low sun
function waterTex(T) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 1024;
  const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 1024);
  gr.addColorStop(0, '#dcc8bc'); gr.addColorStop(.12, '#a9b0bd'); gr.addColorStop(.5, '#8597ab'); gr.addColorStop(1, '#667a91');
  g.fillStyle = gr; g.fillRect(0, 0, 512, 1024);
  for (let i = 0; i < 900; i++) {
    const y = Math.pow(Math.random(), 1.6) * 1024;
    g.fillStyle = `rgba(255,238,215,${.15 + Math.random() * .3})`; g.fillRect(Math.random() * 512, y, 6 + Math.random() * 30 * (1 - y / 1300), 1 + y / 500);
  }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
}

function glowTex(T) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,250,235,1)'); r.addColorStop(.18, 'rgba(255,214,150,.9)'); r.addColorStop(.45, 'rgba(255,176,96,.15)'); r.addColorStop(1, 'rgba(255,170,90,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  return new T.CanvasTexture(c);
}
