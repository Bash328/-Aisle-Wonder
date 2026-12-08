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
  R.setPixelRatio(Math.min(devicePixelRatio, small ? 1.25 : 1.75));   // phones: fewer pixels, smoother frames
  // no tone mapping: the 3D title wall must come out exactly as the page's red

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
  for (const s of [-1, 1]) add(box, std('#121c10'), s * 6, .9, 6).scale.set(1.2, 1.8, 22);   // stops short of the gallery front

  // the couple's names title the exhibition once they have typed them; otherwise the studio's own
  let C = {}; try { C = JSON.parse(localStorage.getItem('aw-couple') || '{}') } catch (e) {}
  const named = C.a && C.b;
  const date = C.d && new Date(C.d + 'T12:00');
  const when = named && date && !isNaN(date) ? ' · ' + date.toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' }) : '';

  // gallery front: a portico around an arched doorway; the arched doors swing inward as you arrive
  const WZ = -6.2, DW = 2.8, AR = DW / 2, SPRING = 3.1, DH = SPRING + AR;
  const plaster = std('#d9d1c5', { roughness: .95 }), stone = std('#e6ddd0', { roughness: .8 });
  const V2 = (x, y) => new T.Vector2(x, y);
  const arc = (cx, cy, r, a0, a1, n = 24) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return V2(cx + r * Math.cos(a), cy + r * Math.sin(a)) });
  const ext = (pts, depth) => new T.ExtrudeGeometry(new T.Shape(pts), { depth, bevelEnabled: false });
  add(ext([V2(-15, 0), V2(-AR, 0), ...arc(0, SPRING, AR, Math.PI, 0), V2(AR, 0), V2(15, 0), V2(15, 9), V2(-15, 9)], .4), plaster, 0, 0, WZ - .2);
  const M = AR + .22;   // the moulding round the arch, and its keystone
  add(ext([V2(-M, 0), ...arc(0, SPRING, M, Math.PI, 0), V2(M, 0), V2(AR, 0), ...arc(0, SPRING, AR, 0, Math.PI), V2(-AR, 0)], .14), stone, 0, 0, WZ + .2);
  add(box, stone, 0, DH + .12, WZ + .3).scale.set(.36, .5, .22);
  sign(named ? `${C.a} & ${C.b}` : 'Aisle & Wonder', { family: '"Instrument Serif",serif', color: '#3a1518', over: (named ? 'NOW SHOWING' + when : 'NOW SHOWING: TEN WEDDINGS').toUpperCase(), width: 3 }, 0, DH + .92, WZ + .21);
  // four columns on plinths carrying an entablature, so the entrance reads as a museum
  for (const x of [-3.35, -1.95, 1.95, 3.35]) {
    add(box, stone, x, .15, WZ + .45).scale.set(.58, .3, .58);
    add(new T.CylinderGeometry(.17, .2, 5.2, 20), stone, x, 2.9, WZ + .45);
    add(box, stone, x, 5.65, WZ + .45).scale.set(.6, .3, .6);
  }
  add(box, stone, 0, 6.08, WZ + .45).scale.set(8.4, .55, .72);
  add(box, std('#cfc4b4'), 0, 6.5, WZ + .4).scale.set(8.8, .28, .8);
  add(box, std('#c3b7a6'), 0, 8.85, WZ + .1).scale.set(30, .35, .7);
  for (const s of [-1, 1]) add(box, std('#a99c8a'), s * (AR + 7.15), .25, WZ + .05).scale.set(14, .5, .5);
  for (const s of [-1, 1]) banner(s * 5.6, 4.6, WZ + .24);

  // each leaf runs from its hinge to the middle, its top following the arch; a raised arched panel and a ring pull
  const doorMat = std('#5e1a1f', { roughness: .55 }), panelMat = std('#6c2127', { roughness: .5 }), brass = std('#c9a25c', { roughness: .3, metalness: .8 });
  const doors = [-1, 1].map(s => {
    const g = new T.Group(); g.position.set(s * AR, 0, WZ); S.add(g);
    const leaf = ext([V2(0, 0), V2(-s * (AR - .01), 0), ...Array.from({ length: 21 }, (_, i) => { const a = Math.PI / 2 + Math.PI / 2 * i / 20; return V2(-s * (AR + (AR - .01) * Math.cos(a)), SPRING + (AR - .01) * Math.sin(a)) })], .08);
    add(leaf, doorMat, 0, 0, -.04, g);
    const panel = leaf.clone(); panel.scale(.78, .5, .4); panel.translate(-s * AR * .11, 1.95, 0);
    add(panel, panelMat, 0, 0, .04, g);
    add(box, panelMat, -s * AR * .5, 1, .05, g).scale.set(AR * .78, 1.25, .03);
    add(new T.TorusGeometry(.07, .013, 8, 20), brass, -s * (AR - .17), 1.85, .11, g);
    return g;
  });

  // beyond the doors, a tall gallery hall: the title wall at the end, the ten works along the side walls
  const RZ = -16, RW = 12, RH = 11, RD = RZ - WZ;
  add(new T.PlaneGeometry(RW, -RD), std('#3a2920', { roughness: .35 }), 0, .005, (WZ + RZ) / 2).rotation.x = -Math.PI / 2;
  for (const s of [-1, 1]) add(new T.PlaneGeometry(-RD, RH), std('#ebe4d9', { roughness: .95 }), s * RW / 2, RH / 2, (WZ + RZ) / 2).rotation.y = -s * Math.PI / 2;
  add(new T.PlaneGeometry(RW, -RD), std('#1c1617'), 0, RH, (WZ + RZ) / 2).rotation.x = Math.PI / 2;
  add(new T.PlaneGeometry(RW, RH), new T.MeshBasicMaterial({ map: titleWall(RW, RH), fog: false }), 0, RH / 2, RZ);
  const inside = new T.PointLight('#ffd9b8', 0, 16, 1.1); inside.position.set(0, 6, -11); S.add(inside);
  const glows = [-4, -2, 0, 2, 4].flatMap(x => [x, RH - .15, RZ + 1.2]);

  const works = (window.awWorks || []).slice(0, 10), looks = window.awLook || [];
  const FRAME = { black: '#151413', oak: '#9b7048', silver: '#b4b8bc', gold: '#c9a35e', white: '#f2f0eb' };
  const STOPS = works.map((w, i) => {
    const side = i < 5 ? 1 : -1, z = [-15, -13.1, -11.2, -9.3, -7.4][i < 5 ? i : 9 - i];
    const g = new T.Group(); g.position.set(side * (RW / 2 - .03), 1.75, z); g.rotation.y = -side * Math.PI / 2; S.add(g);
    add(box, std(FRAME[looks[i]?.[0]] || FRAME.black, { roughness: .45 }), 0, 0, 0, g).scale.set(1.3, 1.62, .06);
    add(new T.PlaneGeometry(1.2, 1.52), new T.MeshBasicMaterial({ color: '#e2e0da', fog: false }), 0, 0, .031, g);
    const art = add(new T.PlaneGeometry(1.04, 1.3), new T.MeshBasicMaterial({ map: artTex(w), color: '#e4e4e4', fog: false }), 0, 0, .032, g);   // a shade under white, so the glow pass leaves it crisp
    glows.push(side * (RW / 2 - .25), 2.85, z);   // a picture light over each
    return { i, side, z, art, g: 0 };
  });
  const spots = new T.BufferGeometry(); spots.setAttribute('position', new T.Float32BufferAttribute(glows, 3));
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

  const wr = document.querySelector('.wall-red');
  // the live preview sits over the framed art; the caption names the work and opens it full size
  const live = Object.assign(document.createElement('iframe'), { className: 'live', tabIndex: -1, title: 'Live preview' }); live.setAttribute('aria-hidden', 'true');
  const cap = document.createElement('div'); cap.className = 'cap';
  cap.innerHTML = '<p class="n"></p><h3></h3><p class="m"></p><button type="button">Step inside</button>';
  const anchor = Object.assign(document.createElement('div'), { id: 'walls' }); anchor.style.cssText = 'position:absolute;left:0;height:1px';
  stage.append(live, cap); sec.append(anchor);
  let shown = -1, want = -1;
  cap.querySelector('button').addEventListener('click', () => window.awShow?.(shown));
  live.addEventListener('load', () => {
    try { live.contentDocument.documentElement.style.scrollbarWidth = 'none' } catch (e) {}   // a preview, not a scrolling page
    if (want >= 0 && live.dataset.i == want) live.classList.add('on');
  });

  // camera keyframes; the walk's numbers depend on the screen, so they are rebuilt on resize
  const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) };
  const key = (K, p) => { for (let i = 1; i < K.length; i++) if (p <= K[i][0]) { const [a, va] = K[i - 1], [b, vb] = K[i]; return va + (vb - va) * (p - a) / (b - a) } return K[K.length - 1][1] };
  const keyN = (K, p) => { for (let i = 1; i < K.length; i++) if (p <= K[i][0]) { const A = K[i - 1], B = K[i], f = (p - A[0]) / (B[0] - A[0]); return A.map((v, j) => v + (B[j] - v) * f).slice(1) } return K[K.length - 1].slice(1) };
  const YC = 2.9, HV = 5.2;   // at rest the view is all wall, .3 m to 5.5 m up: no floor under the form, the lettering above it
  let H, wrRel, lockAt, G0, dF, AZ, AY, ALY, GK;
  const layout = () => {
    const w = stage.clientWidth; H = stage.clientHeight;
    R.setSize(w, H, false); comp?.setSize(w, H);
    cam.aspect = w / H; cam.fov = w / H < .8 ? 72 : 55; cam.updateProjectionMatrix();
    const t = Math.tan(cam.fov * Math.PI / 360), dH = Math.max(1.3 / t, .8 / (t * cam.aspect));   // close enough that a frame fills the screen
    dF = HV / 2 / t; wrRel = wr.offsetTop - sec.offsetTop; lockAt = wrRel - H;
    G0 = Math.max(.3, wr.offsetHeight / H - .1);   // stay on the wall until the form has scrolled away
    // the walk, by share of the way to the wall: tunnel, the names, the doors, the hall, then up the wall to the lettering
    AZ = [[0, 16.5], [.4, 5.6], [.52, 4.8], [.74, -6.4], [.86, -9], [1, RZ + dF]];
    AY = [[0, 1.62], [.86, 1.62], [1, YC + HV]];
    ALY = [[0, 1.9], [.34, 1.9], [.4, 2.75], [.52, 2.75], [.68, 2.2], [.74, 3.6], [.86, 6.5], [1, YC + HV]];
    // the gallery, in screens after the form settles: [g, x, y, z, yaw]; right wall first, round past the doors, back up the left
    GK = [[0, 0, YC, RZ + dF, 0], [G0, 0, YC, RZ + dF, 0]];
    let g = G0 + 1;
    STOPS.forEach((st, i) => {
      if (i === 5) g += .6;
      const p = [st.side * (RW / 2 - dH), 1.45, st.z,   // level and a little below the frame: square-on, sitting above the caption
        st.side > 0 ? -Math.PI / 2 : -1.5 * Math.PI];
      GK.push([g, ...p], [g + .4, ...p]); st.g = g; g += .8;
    });
    const L = GK[GK.length - 1]; GK.push([g, L[1] * .7, L[2], L[3], L[4]]);
    anchor.style.top = wrRel + (STOPS[0]?.g ?? 0) * H + 'px';
  };
  layout(); addEventListener('resize', layout);

  const sRaw = () => -sec.getBoundingClientRect().top;
  let curS = sRaw(), px = 0, pxT = 0, last = performance.now(), running = false, visible = true;
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') pxT = e.clientX / innerWidth * 2 - 1 }, { passive: true });
  const corner = V(), box2 = { x: 0, y: 0, w: 0, h: 0 };
  const rectOf = m => {   // the art's rectangle on screen
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const [cx, cy] of [[-.52, -.65], [.52, -.65], [-.52, .65], [.52, .65]]) {
      m.localToWorld(corner.set(cx, cy, 0)).project(cam);
      const sx = (corner.x + 1) / 2 * stage.clientWidth, sy = (1 - corner.y) / 2 * H;
      x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy);
    }
    return Object.assign(box2, { x: x0, y: y0, w: x1 - x0, h: y1 - y0 });
  };

  const tick = now => {
    if (!visible) { running = false; return }
    const dt = Math.min(.1, (now - last) / 1000), t = now / 1000; last = now;
    const raw = Math.min(Math.max(sRaw(), 0), sec.offsetHeight - H), k = 1 - Math.exp(-dt * 5);
    curS += (raw - curS) * k; px += (pxT - px) * k;
    // one smoothed position drives everything: the form is held to it too, so it moves with the wall, not ahead of it
    wr.style.transform = Math.abs(raw - curS) > .5 ? `translateY(${raw - curS}px)` : '';
    const a = Math.min(1, Math.max(0, curS / lockAt)), u = (wrRel - curS) / H, g = -u;
    if (u <= 0) done();

    let x, y, z, lx, ly, lz;
    if (a < 1) {
      z = key(AZ, a); y = key(AY, a) + Math.sin(z * 2.3) * .012 * (1 - a); x = px * .3 * (1 - a);
      lx = px * .2 * (1 - a); ly = key(ALY, a); lz = z - 8;
    } else if (u > 0) {   // the form rises onto the wall: the camera slides down the wall in step with it
      x = lx = 0; z = RZ + dF; y = ly = YC + u * HV; lz = RZ;
    } else {
      const v = keyN(GK, g), yaw = v[3]; [x, y, z] = v;
      lx = x - Math.sin(yaw); ly = y; lz = z - Math.cos(yaw);
    }
    cam.position.set(x, y, z); cam.lookAt(lx, ly, lz);

    const d = ss(.56, .7, a);
    doors[0].rotation.y = d * 1.5; doors[1].rotation.y = -d * 1.5; inside.intensity = d * 9;

    for (let i = 0; i < FN; i++) {
      const f = F[i];
      fly[i * 3] = f.x + Math.sin(t * f.sp + f.ph) * .6;
      fly[i * 3 + 1] = f.y + Math.sin(t * f.sp * 1.3 + f.ph * 2) * .3;
      fly[i * 3 + 2] = f.z + Math.cos(t * f.sp * .8 + f.ph) * .6;
    }
    flyGeo.attributes.position.needsUpdate = true;

    // at rest in front of a work: its live preview in the frame, and its caption
    want = -1;
    if (u <= 0 && Math.abs(raw - curS) < H * .03) for (const st of STOPS) if (g > st.g - .08 && g < st.g + .48) want = st.i;
    if (want !== shown) {
      live.classList.remove('on'); cap.classList.toggle('on', want >= 0);
      if (want >= 0) {
        const w = works[want], h = new URLSearchParams();
        let c = {}; try { c = JSON.parse(localStorage.getItem('aw-couple') || '{}') } catch (e) {}
        for (const n of ['a', 'b', 'd']) if (c[n]) h.set(n, c[n]);
        if (live.dataset.i != want || live.dataset.h != h) { live.dataset.i = want; live.dataset.h = h; live.src = `designs/${w.f}${h.toString() ? '#' + h : ''}` }
        else live.classList.add('on');
        cap.querySelector('.n').textContent = `Work ${want + 1} of ${works.length}`;
        cap.querySelector('h3').textContent = w.t; cap.querySelector('.m').textContent = w.m;
        cap.querySelector('button').setAttribute('aria-label', `Step inside ${w.t}`);
      }
      shown = want;
    }
    if (shown >= 0) {
      const r = rectOf(STOPS[shown].art), sc = r.w / 390;
      live.style.transform = `translate(${r.x}px,${r.y}px) scale(${sc})`; live.style.height = r.h / sc + 'px';
    }

    hint.style.opacity = 1 - ss(.08, .12, raw / lockAt); // stays through the idle nudge so the link to scrolling is clear
    skip.style.opacity = 1 - ss(.62, .7, a);
    skip.style.visibility = a > .72 ? 'hidden' : '';
    brand.style.opacity = 1 - ss(.74, .86, a);   // the page's own nav mark takes over in the same spot
    stage.style.setProperty('--vig', a < 1 ? 1 - ss(.86, 1, a) : u > 0 ? 0 : .7 * ss(G0, G0 + 1, g));   // no dark corners behind the form

    comp ? comp.render(dt) : R.render(S, cam);
    requestAnimationFrame(tick);
  };

  // nobody scrolling? take a few slow steps on their behalf, then hand control back
  const idle = setTimeout(() => {
    if (scrollY > 0 || document.hidden) return;
    const dist = lockAt * .08, t0 = performance.now();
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
      const r = g.createRadialGradient(W / 2 + x * m, 1.5 * m, 0, W / 2 + x * m, 1.5 * m, 4.5 * m);
      r.addColorStop(0, '#ffd2b01c'); r.addColorStop(1, '#ffd2b000'); g.fillStyle = r; g.fillRect(0, 0, W, H);
    }
    g.font = `800 ${.95 * m}px "Schibsted Grotesk",sans-serif`; g.letterSpacing = `${-.03 * m}px`; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    g.shadowColor = '#00000066'; g.shadowBlur = .06 * m; g.shadowOffsetY = .04 * m;   // letters standing a little proud of the wall
    g.fillStyle = '#efe1d9';
    if (small) { g.font = `800 ${.78 * m}px "Schibsted Grotesk",sans-serif`; g.fillText('Aisle &', W / 2, (h - 8.9) * m); g.fillText('Wonder', W / 2, (h - 8) * m) }   // a phone sees only 3 m of wall
    else g.fillText('Aisle & Wonder', W / 2, (h - 8) * m);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
  }

  // a work's thumbnail art (the SVG the gallery uses) on its own background, for its frame on the hall wall
  function artTex(w) {
    const c = document.createElement('canvas'); c.width = 400; c.height = 500;
    const g = c.getContext('2d'); g.fillStyle = w.bg; g.fillRect(0, 0, 400, 500);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
    const im = new Image(); im.onload = () => { g.drawImage(im, 0, 0, 400, 500); t.needsUpdate = true };
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(w.art.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="500"'));
    return t;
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
