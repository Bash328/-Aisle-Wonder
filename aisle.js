// Walk down the aisle into the gallery: scrolling drives the camera through a tunnel of lit trees,
// through the doors and up to the title wall, where the page's own form (.wall-red) settles onto the wall.
// Any failure (no WebGL, CDN down) hides the intro and the page works as before.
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
  const [T, { EffectComposer }, { RenderPass }, { UnrealBloomPass }, { OutputPass }, { mergeGeometries }] = await Promise.all([
    import('three'),
    import('three/addons/postprocessing/EffectComposer.js'),
    import('three/addons/postprocessing/RenderPass.js'),
    import('three/addons/postprocessing/UnrealBloomPass.js'),
    import('three/addons/postprocessing/OutputPass.js'),
    import('three/addons/utils/BufferGeometryUtils.js'),
  ]);
  await Promise.all([document.fonts.load('150px "Instrument Serif"'), document.fonts.load('700 60px "Schibsted Grotesk"'), document.fonts.load('800 60px "Schibsted Grotesk"')]).catch(() => {});

  const stage = sec.querySelector('.stage'), canvas = sec.querySelector('canvas');
  const brand = sec.querySelector('.brand'), hint = sec.querySelector('.hint'), skip = sec.querySelector('.skip');
  const small = matchMedia('(max-width: 700px)').matches;

  const R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  R.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 1.75));
  // no tone mapping: the red beyond the doors must come out exactly as the title wall's red

  const S = new T.Scene();
  S.background = sky(T);
  S.fog = new T.Fog('#0b0f10', 11, 36);
  const cam = new T.PerspectiveCamera(55, 1, .1, 90);

  const std = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: .85, ...o });
  const add = (geo, mat, x, y, z, parent = S) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m };
  const box = new T.BoxGeometry(1, 1, 1), o = new T.Object3D(), V = (x, y, z) => new T.Vector3(x, y, z);
  const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];
  const glow = glowTex(T);

  // night light: a dim sky, warm pools under the canopy, a wash on the gallery front
  S.add(new T.HemisphereLight('#7d8db0', '#0b0d09', .35));
  for (const z of [12, 8, 4, 0]) { const l = new T.PointLight('#ffc98a', 7, 9, 1.3); l.position.set(0, 3.1, z); S.add(l) }
  const wash = new T.PointLight('#ffd3a0', 12, 11, 1.4); wash.position.set(0, 3.8, -2.6); S.add(wash);

  // ground: lawn either side of a glossy tiled floor that reflects the lights
  for (const s of [-1, 1]) add(new T.PlaneGeometry(30, 70), std('#1b2716'), s * 16.2, 0, 2).rotation.x = -Math.PI / 2;
  const tile = document.createElement('canvas'); tile.width = tile.height = 256;
  { const g = tile.getContext('2d'); g.fillStyle = '#f2eee7'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#c9c2b6'; g.fillRect(0, 0, 256, 3); g.fillRect(126, 0, 3, 256) }
  const tt = new T.CanvasTexture(tile); tt.colorSpace = T.SRGBColorSpace; tt.wrapS = tt.wrapT = T.RepeatWrapping; tt.repeat.set(1, 18); tt.anisotropy = 8;
  const floor = add(new T.PlaneGeometry(2.4, 22.4), std('#ffffff', { map: tt, roughness: .15, transparent: true, opacity: .58 }), 0, .01, 4.9);
  floor.rotation.x = -Math.PI / 2;

  // the tunnel: pairs of trees whose trunks lean in and meet overhead, each wrapped in fairy lights
  const ARCH = [14.2, 12.25, 10.3, 8.35, 6.4, 4.45, 2.5, .55];
  const wood = [], bulbs = [], leaves = [];
  const limb = (pts, r0, r1, density, turns, segs = 40) => {
    const curve = new T.CatmullRomCurve3(pts.map(p => V(...p)));
    const g = new T.TubeGeometry(curve, segs, 1, 7, false), pos = g.attributes.position, c = V(), v = V();
    for (let j = 0; j <= segs; j++) {
      curve.getPointAt(j / segs, c); const r = r0 + (r1 - r0) * j / segs;
      for (let k = 0; k <= 7; k++) { const i = j * 8 + k; v.fromBufferAttribute(pos, i).sub(c).multiplyScalar(r).add(c); pos.setXYZ(i, v.x, v.y, v.z) }
    }
    wood.push(g);
    const L = curve.getLength(), n = Math.round(L * density);
    for (let i = 0; i < n; i++) {   // lights spiral round the limb, following its own frame
      const t = i / (n - 1), j = Math.round(t * segs), p = curve.getPointAt(t), r = r0 + (r1 - r0) * t + .02, a = t * L * turns * Math.PI * 2;
      const N = g.normals[j], B = g.binormals[j];
      bulbs.push(p.x + r * (Math.cos(a) * N.x + Math.sin(a) * B.x), p.y + r * (Math.cos(a) * N.y + Math.sin(a) * B.y), p.z + r * (Math.cos(a) * N.z + Math.sin(a) * B.z));
    }
    return curve;
  };
  for (const z of ARCH) for (const s of [-1, 1]) {
    const j = () => rnd(-.22, .22), lean = rnd(-.25, .25), tr = rnd(.14, .2);
    const trunk = limb([[s * 2.5, 0, z], [s * (2.55 + j()), 1.1, z + j()], [s * (2.4 + lean + j()), 2.3, z + j()], [s * (1.65 + j()), 3.25 + j(), z + j()], [s * (.5 + j()), 3.8 + j() * .5, z + j()], [-s * .35, 3.95, z + j()]], tr, .045, small ? 16 : 26, 3.2, 48);
    for (let b = 0; b < 3; b++) {
      const t = rnd(.42, .72), p = trunk.getPointAt(t), out = b === 2;
      const dz = rnd(.6, 1.1) * (Math.random() < .5 ? -1 : 1);
      const end = out ? [s * rnd(3.2, 3.8), rnd(3, 3.6), z + dz * .6] : [s * rnd(-.2, 1.3), rnd(3.7, 4.25), z + dz];
      limb([[p.x, p.y, p.z], [(p.x + end[0]) / 2 + s * .25, (p.y + end[1]) / 2 + .3, (p.z + end[2]) / 2], end], .07, .025, small ? 14 : 22, 2.6, 20);
      for (let i = 0; i < 18; i++) leaves.push([end[0] + rnd(-.55, .55), end[1] + rnd(-.15, .5), end[2] + rnd(-.55, .55)]);
    }
    for (let i = 0; i < 16; i++) { const p = trunk.getPointAt(rnd(.62, 1)); leaves.push([p.x + rnd(-.4, .4), p.y + rnd(0, .4), p.z + rnd(-.5, .5)]) }
  }
  const woodGeo = mergeGeometries(wood);
  const bark = std('#8c7559', { emissive: '#3a2410', emissiveIntensity: .45 });
  S.add(new T.Mesh(woodGeo, bark));
  // the floor's reflection: the same trees and lights mirrored below it, seen through the gloss
  const mirror = new T.Mesh(woodGeo, std('#5a4532', { emissive: '#2a180a', emissiveIntensity: .6 })); mirror.scale.y = -1; S.add(mirror);

  const leaf = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), std('#ffffff', { roughness: .9 }), leaves.length);
  leaves.forEach(([x, y, z], i) => {
    o.position.set(x, y, z); o.rotation.set(rnd(0, 3), rnd(0, 3), 0); const r = rnd(.08, .17); o.scale.set(r * 1.4, r * .55, r); o.updateMatrix();
    leaf.setMatrixAt(i, o.matrix); leaf.setColorAt(i, new T.Color(pick(['#1f3517', '#2a4520', '#183012', '#35552a'])));
  });
  S.add(leaf);

  const bulbGeo = new T.BufferGeometry(); bulbGeo.setAttribute('position', new T.Float32BufferAttribute(bulbs, 3));
  const lights = (size, opacity, order, mirrored) => {
    const p = new T.Points(bulbGeo, new T.PointsMaterial({ map: glow, color: '#ffd796', size, opacity, transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
    p.renderOrder = order; if (mirrored) p.scale.y = -1; S.add(p);
  };
  lights(small ? .2 : .13, 1, 2);
  lights(small ? 1.1 : .8, .12, 2);          // warm haze round the branches
  lights(.3, .42, -1, true);                // blurred reflections in the floor
  floor.renderOrder = 0;

  // pools of light where each trunk meets the grass
  const pools = new T.InstancedMesh(new T.PlaneGeometry(1.6, 1.6), new T.MeshBasicMaterial({ map: glow, color: '#ffb766', transparent: true, opacity: .55, depthWrite: false, blending: T.AdditiveBlending }), ARCH.length * 2 + 2);
  let pi = 0;
  for (const z of ARCH) for (const s of [-1, 1]) { o.position.set(s * 2.5, .02, z); o.rotation.set(-Math.PI / 2, 0, 0); o.scale.setScalar(1); o.updateMatrix(); pools.setMatrixAt(pi++, o.matrix) }
  for (const s of [-1, 1]) { o.position.set(s * 2.4, .02, -4.4); o.scale.setScalar(1.6); o.updateMatrix(); pools.setMatrixAt(pi++, o.matrix) }
  S.add(pools);

  // flower beds and hedges along the edges of the garden
  const fb = [];
  for (let i = 0; i < (small ? 260 : 460); i++) {
    const s = Math.random() < .5 ? -1 : 1, bush = Math.random() < .3;
    fb.push([s * rnd(3.1, 5), bush ? rnd(.15, .4) : rnd(.25, .75), rnd(-3, 16), bush ? rnd(.25, .5) : rnd(.05, .11), bush ? pick(['#1f3319', '#29411f']) : pick(['#d98aa6', '#8d6bb0', '#efe6f0', '#c44d6e', '#efe6f0'])]);
  }
  const beds = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), std('#ffffff', { roughness: .8 }), fb.length);
  fb.forEach(([x, y, z, r, c], i) => { o.position.set(x, y, z); o.rotation.set(0, 0, 0); o.scale.setScalar(r); o.updateMatrix(); beds.setMatrixAt(i, o.matrix); beds.setColorAt(i, new T.Color(c)) });
  S.add(beds);
  for (const s of [-1, 1]) add(box, std('#121c10'), s * 6, .9, 5).scale.set(1.2, 1.8, 26);

  // the couple's names title the exhibition once they have typed them; otherwise the studio's own
  let C = {}; try { C = JSON.parse(localStorage.getItem('aw-couple') || '{}') } catch (e) {}
  const named = C.a && C.b;
  const date = C.d && new Date(C.d + 'T12:00');
  const when = named && date && !isNaN(date) ? ' · ' + date.toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' }) : '';

  // gallery front with a doorway; the doors swing inward as you arrive
  const WZ = -6.2, DW = 2.8, DH = 4.2, plaster = std('#d9d1c5', { roughness: .95 }), trim = std('#2a1714', { roughness: .6 });
  for (const s of [-1, 1]) add(box, plaster, s * (DW / 2 + 7), 4.5, WZ).scale.set(14, 9, .4);
  add(box, plaster, 0, DH + (9 - DH) / 2, WZ).scale.set(DW, 9 - DH, .4);
  for (const s of [-1, 1]) add(box, trim, s * (DW / 2 + .06), DH / 2, WZ + .21).scale.set(.12, DH + .12, .06);
  add(box, trim, 0, DH + .06, WZ + .21).scale.set(DW + .24, .12, .06);
  sign(named ? `${C.a} & ${C.b}` : 'Aisle & Wonder', { family: '"Instrument Serif",serif', color: '#3a1518', over: (named ? 'NOW SHOWING' + when : 'NOW SHOWING: TEN WEDDINGS').toUpperCase(), width: 3.3 }, 0, DH + .72, WZ + .21);
  // a portico: four columns on plinths carrying an entablature, so the entrance reads as a museum
  const stone = std('#e6ddd0', { roughness: .8 });
  for (const x of [-3.35, -1.95, 1.95, 3.35]) {
    add(box, stone, x, .15, WZ + .45).scale.set(.58, .3, .58);
    add(new T.CylinderGeometry(.17, .2, 5.2, 20), stone, x, 2.9, WZ + .45);
    add(box, stone, x, 5.65, WZ + .45).scale.set(.6, .3, .6);
  }
  add(box, stone, 0, 6.08, WZ + .45).scale.set(8.4, .55, .72);
  add(box, std('#cfc4b4'), 0, 6.5, WZ + .4).scale.set(8.8, .28, .8);
  add(box, std('#c3b7a6'), 0, 8.85, WZ + .1).scale.set(30, .35, .7);
  for (const s of [-1, 1]) add(box, std('#a99c8a'), s * (DW / 2 + 7.15), .25, WZ + .05).scale.set(14, .5, .5);
  for (const s of [-1, 1]) banner(s * 5.6, 4.6, WZ + .24);

  const doorMat = std('#5e1a1f', { roughness: .55 }), panelMat = std('#6c2127', { roughness: .5 }), brass = std('#c9a25c', { roughness: .3, metalness: .8 });
  const doors = [-1, 1].map(s => {
    const g = new T.Group(); g.position.set(s * DW / 2, 0, WZ); S.add(g);
    add(box, doorMat, -s * DW / 4, DH / 2, 0, g).scale.set(DW / 2 - .02, DH, .07);
    add(box, panelMat, -s * DW / 4, 1.2, .05, g).scale.set(DW / 2 - .34, 1.6, .03);
    add(box, panelMat, -s * DW / 4, 3.1, .05, g).scale.set(DW / 2 - .34, 1.7, .03);
    add(box, brass, -s * (DW / 2 - .16), 2, .08, g).scale.set(.04, .4, .05);
    return g;
  });
  // beyond the doors, a gallery hall ending in the title wall; the page's own form is laid over that wall at the end
  const RZ = -16, RW = 12, RH = 7.5, RD = RZ - WZ;
  add(new T.PlaneGeometry(RW, -RD), std('#3a2920', { roughness: .35 }), 0, .005, (WZ + RZ) / 2).rotation.x = -Math.PI / 2;
  for (const s of [-1, 1]) add(new T.PlaneGeometry(-RD, RH), std('#ebe4d9', { roughness: .95 }), s * RW / 2, RH / 2, (WZ + RZ) / 2).rotation.y = -s * Math.PI / 2;
  add(new T.PlaneGeometry(RW, -RD), std('#1c1617'), 0, RH, (WZ + RZ) / 2).rotation.x = Math.PI / 2;
  add(new T.PlaneGeometry(RW, RH), new T.MeshBasicMaterial({ map: titleWall(RW, RH), fog: false }), 0, RH / 2, RZ);
  const inside = new T.PointLight('#ffd9b8', 0, 14, 1.2); inside.position.set(0, 5.5, -11); S.add(inside);
  const spots = new T.BufferGeometry(); spots.setAttribute('position', new T.Float32BufferAttribute([-4, -2, 0, 2, 4].flatMap(x => [x, RH - .15, RZ + 1.2]), 3));
  S.add(Object.assign(new T.Points(spots, new T.PointsMaterial({ map: glow, color: '#fff1dc', size: .5, transparent: true, depthWrite: false, blending: T.AdditiveBlending })), { renderOrder: 2 }));

  // two wire sculptures stand either side of the doors like the first works in the show
  for (const s of [-1, 1]) sculpture(s * 2.45, -4.5, s);

  // fireflies drifting through the tunnel
  const FN = small ? 60 : 130, fly = new Float32Array(FN * 3), F = [];
  for (let i = 0; i < FN; i++) F.push({ x: (Math.random() < .5 ? -1 : 1) * rnd(1.4, 3.2), y: rnd(.4, 3.4),  // off the centre line, so none drifts into the lens
    z: rnd(-3, 16), ph: rnd(0, 7), sp: rnd(.2, .5) });
  const flyGeo = new T.BufferGeometry(); flyGeo.setAttribute('position', new T.BufferAttribute(fly, 3));
  const flies = new T.Points(flyGeo, new T.PointsMaterial({ map: glow, color: '#fff0c0', size: .09, transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
  flies.renderOrder = 2; S.add(flies);

  // glow: real bloom where the device can afford it; the haze layer stands in on phones
  let comp = null;
  if (!small) {
    comp = new EffectComposer(R);
    comp.addPass(new RenderPass(S, cam));
    comp.addPass(new UnrealBloomPass(new T.Vector2(512, 512), .7, .5, .82));
    comp.addPass(new OutputPass());
  }

  const size = () => {
    const w = stage.clientWidth, h = stage.clientHeight;
    R.setSize(w, h, false); comp?.setSize(w, h);
    cam.aspect = w / h; cam.fov = w / h < .8 ? 72 : 55; cam.updateProjectionMatrix();
  };
  size(); addEventListener('resize', size);

  // scroll → progress; the path walks the tunnel, holds on the names, then goes in
  const prog = () => { const r = sec.getBoundingClientRect(), span = r.height - innerHeight; return span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 1 };
  const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) };
  const key = (K, p) => { for (let i = 1; i < K.length; i++) if (p <= K[i][0]) { const [a, va] = K[i - 1], [b, vb] = K[i]; return va + (vb - va) * (p - a) / (b - a) } return K[K.length - 1][1] };
  // the last stretch (from .706, one screen of scroll) is when the title wall's form slides up onto the 3D wall
  const WALL = .706, YC = 2.9;   // the final view is all wall, .3 m to 5.5 m up: no floor under the form, the lettering just above
  const pathZ = (p, dF) => key([[0, 16.5], [.36, 5.6], [.48, 4.8], [.62, -5.4], [WALL, -9.5], [1, RZ + dF]], p);
  let cur = prog(), px = 0, pxT = 0, last = performance.now(), running = false, visible = true;
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') pxT = e.clientX / innerWidth * 2 - 1 }, { passive: true });

  const tick = now => {
    if (!visible) { running = false; return }
    const dt = Math.min(.1, (now - last) / 1000), t = now / 1000; last = now;
    const p = prog(), k = 1 - Math.exp(-dt * 6);
    cur += (p - cur) * k; px += (pxT - px) * k;
    if (p > .98) done();

    const dF = 2.6 / Math.tan(cam.fov * Math.PI / 360), z = pathZ(cur, dF), y = key([[0, 1.62], [WALL, 1.62], [1, YC]], cur);
    cam.position.set(px * .3 * (1 - cur), y + Math.sin(z * 2.3) * .012 * (1 - cur), z);
    cam.lookAt(px * .2 * (1 - cur), key([[0, 1.9], [.3, 1.9], [.36, 2.45], [.48, 2.45], [.6, 2], [WALL, 3.7], [.8, 3.7], [1, YC]], cur), z - 8);

    const d = ss(.5, .6, cur);
    doors[0].rotation.y = d * 1.5; doors[1].rotation.y = -d * 1.5; inside.intensity = d * 8;

    for (let i = 0; i < FN; i++) {
      const f = F[i];
      fly[i * 3] = f.x + Math.sin(t * f.sp + f.ph) * .6;
      fly[i * 3 + 1] = f.y + Math.sin(t * f.sp * 1.3 + f.ph * 2) * .3;
      fly[i * 3 + 2] = f.z + Math.cos(t * f.sp * .8 + f.ph) * .6;
    }
    flyGeo.attributes.position.needsUpdate = true;

    hint.style.opacity = 1 - ss(.1, .16, p); // stays through the idle nudge so the link to scrolling is clear
    skip.style.opacity = 1 - ss(.56, .62, cur);
    skip.style.visibility = cur > .64 ? 'hidden' : '';
    brand.style.opacity = 1 - ss(.66, WALL, cur);
    stage.style.setProperty('--vig', 1 - ss(WALL, 1, cur));   // no dark corners on the wall behind the form   // the page's own nav mark takes over in the same spot

    comp ? comp.render(dt) : R.render(S, cam);
    requestAnimationFrame(tick);
  };

  // nobody scrolling? take a few slow steps on their behalf, then hand control back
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

  // a sheet of parallel steel wires swept up into a flame-like curl
  function sculpture(cx, cz, flip) {
    const W = small ? 56 : 90, SEG = 28, pts = [];
    for (let i = 0; i < W; i++) {
      const u = i / (W - 1), h = .7 + 3.6 * Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.08)), 2.2) * (.75 + .25 * u);
      const bx = cx + flip * (u - .5) * 1.5, bz = cz + .3 * Math.sin(u * Math.PI * 1.3);
      let prev;
      for (let j = 0; j <= SEG; j++) {
        const v = j / SEG, y = v * h;
        const p = [bx + flip * (.55 * Math.sin(v * 2.4 + u * 1.7) * v - .25 * v * v), y, bz + .55 * Math.sin(v * 3 + u * 2.2) * v];
        if (prev) pts.push(...prev, ...p);
        prev = p;
      }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
    S.add(new T.LineSegments(g, new T.LineBasicMaterial({ color: '#ece6dc', transparent: true, opacity: .85 })));
  }

  // the title wall: the page's red, a little lighter where the ceiling spots fall, the studio's name across the top
  function titleWall(w, h) {
    const W = 1536, H = Math.round(W * h / w), c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'), m = W / w; g.fillStyle = '#7a1f26'; g.fillRect(0, 0, W, H);
    for (const x of [-4, -2, 0, 2, 4]) {
      const r = g.createRadialGradient(W / 2 + x * m, 0, 0, W / 2 + x * m, 0, 3.2 * m);
      r.addColorStop(0, '#ffd2b01c'); r.addColorStop(1, '#ffd2b000'); g.fillStyle = r; g.fillRect(0, 0, W, H);
    }
    g.font = `800 ${.95 * m}px "Schibsted Grotesk",sans-serif`; g.letterSpacing = `${-.03 * m}px`; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    g.shadowColor = '#00000066'; g.shadowBlur = .06 * m; g.shadowOffsetY = .04 * m;   // letters standing a little proud of the wall
    g.fillStyle = '#efe1d9'; g.fillText('Aisle & Wonder', W / 2, (h - 6) * m);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
  }

  function sign(text, { family, color, over, width }, x, y, z) {
    const w = 1600, h = 440, c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'); let s = 240;
    do g.font = `400 ${s}px ${family}`; while (g.measureText(text).width > w * .94 && (s -= 6) > 30);
    g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, w / 2, h * .62);
    g.font = '700 46px "Schibsted Grotesk",sans-serif'; g.letterSpacing = '14px'; g.fillText(over, w / 2 + 7, h * .12);
    const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
    add(new T.PlaneGeometry(width, width * h / w), new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }), x, y, z);
  }

  function banner(x, y, z) {
    const c = document.createElement('canvas'); c.width = 300; c.height = 1000;
    const g = c.getContext('2d'); g.fillStyle = '#7a1f26'; g.fillRect(0, 0, 300, 1000);
    g.fillStyle = '#fbefe2'; g.textAlign = 'center';
    const fit = (t, y, font, px, sp) => { do { g.font = font.replace('#', px); g.letterSpacing = sp * px + 'px' } while (g.measureText(t).width > 250 && --px > 10); if (y) g.fillText(t, 150 + sp * px / 2, y); return px };
    fit('NOW SHOWING', 96, '700 #px "Schibsted Grotesk",sans-serif', 28, .2);
    const big = fit('weddings', 0, '400 #px "Instrument Serif",serif', 110, 0); // widest line sets one size for all three
    ['Ten', 'weddings', 'on show'].forEach((t, i) => fit(t, 380 + i * big * 1.05, '400 #px "Instrument Serif",serif', big, 0));
    fit('AISLE & WONDER', 920, '700 #px "Schibsted Grotesk",sans-serif', 28, .2);
    const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
    add(new T.PlaneGeometry(1.2, 4), std('#ffffff', { map: tex, roughness: .9 }), x, y, z);
    add(new T.CylinderGeometry(.025, .025, 1.4, 6), std('#2a1714'), x, y + 2.05, z + .02).rotation.z = Math.PI / 2;
  }
}

function sky(T) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
  const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, '#05060d'); gr.addColorStop(.5, '#0d1322'); gr.addColorStop(.7, '#1a1d2a'); gr.addColorStop(1, '#07090b');
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 220; i++) { g.fillStyle = `rgba(255,244,230,${Math.random() * .7})`; g.fillRect(Math.random() * 1024, Math.random() * 260, 1, 1) }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
}

function glowTex(T) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,248,230,1)'); r.addColorStop(.16, 'rgba(255,214,150,.9)'); r.addColorStop(.42, 'rgba(255,176,96,.16)'); r.addColorStop(1, 'rgba(255,170,90,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  return new T.CanvasTexture(c);
}
