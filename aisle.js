// Walk down the aisle into the gallery: a tunnel of lit trees, arched doors that open onto a gallery room,
// the studio's name and the page's own form on the red wall at the far end, then the ten works framed along
// the side walls with name tags. Scrolling drives everything, at whatever pace you scroll; the camera lingers at each stop.
// Any failure (no WebGL, CDN down) hides the intro and the page works as before.
const root = document.documentElement, sec = document.getElementById('aisle');
let restore = () => {};

if (sec && !root.classList.contains('no-aisle')) {
  const done = () => { try { sessionStorage.setItem('aw-walked', '1') } catch (e) {} };
  start(done).catch(e => { console.warn('Aisle intro off:', e); restore(); root.classList.add('no-aisle') });
}

async function start(done) {
  // every picture starts downloading at once, while three.js loads; plain <img> fetches share the cache with the page's CSS frames
  const pic = src => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = src });
  const pics = { bark: pic('img/bark.webp'), canopy: pic('img/canopy.webp'), entrance: pic('img/entrance.webp'), frames: window.awFrames.slice(0, 10).map(f => pic(`img/${f[0]}.webp`)) };   // the hall hangs the first ten; newer works hang only in the collection
  Object.values(pics).flat().forEach(p => p.catch(() => {}));   // a failure surfaces where it is awaited
  let loadEl = sec.querySelector('.load');
  const tally = list => { let got = 0; list.forEach(p => p.then(() => loadEl?.style.setProperty('--p', .04 + .96 * ++got / list.length), () => {})) };   // the doorway fills as each piece arrives
  // the first view needs only the sign's faces; the label faces (seen in the hall) redraw their tags when they land
  const fonts = Promise.all([document.fonts.load('150px "Instrument Serif"'), document.fonts.load('700 60px "Schibsted Grotesk"')]).catch(() => {});
  const labelFonts = Promise.all([document.fonts.load('400 20px "Schibsted Grotesk"'), document.fonts.load('500 60px "Bodoni Moda"'), document.fonts.load('italic 400 60px "Bodoni Moda"')]).catch(() => {});
  const glowy = !matchMedia('(max-width: 700px)').matches, none = Promise.resolve({});   // phones never use the glow pass: not even downloaded
  const mods = Promise.all([
    import('three'),
    glowy ? import('three/addons/postprocessing/EffectComposer.js') : none,
    glowy ? import('three/addons/postprocessing/RenderPass.js') : none,
    glowy ? import('three/addons/postprocessing/UnrealBloomPass.js') : none,
    glowy ? import('three/addons/postprocessing/OutputPass.js') : none,
    import('three/addons/utils/BufferGeometryUtils.js'),
    import('three/addons/renderers/CSS3DRenderer.js'),
    import('three/addons/objects/Reflector.js'),
  ]);
  tally([mods, fonts, pics.bark, pics.canopy, pics.entrance]);   // the ten frames hang in the hall: they finish arriving while you walk the garden
  const [T, { EffectComposer }, { RenderPass }, { UnrealBloomPass }, { OutputPass }, { mergeGeometries }, { CSS3DRenderer, CSS3DObject }] = await mods;
  const { Reflector } = await import('three/addons/objects/Reflector.js');
  await fonts;

  const stage = sec.querySelector('.stage'), canvas = sec.querySelector('canvas');
  const hint = sec.querySelector('.hint'), skip = sec.querySelector('.skip');
  // at the end of the walk: the whole collection carries on below
  const more = Object.assign(document.createElement('p'), { className: 'hint more', innerHTML: '<svg viewBox="0 0 24 24"><path d="M6 6l6 6 6-6M6 12l6 6 6-6"/></svg>' });   // just the arrows: more below
  more.setAttribute('aria-hidden', 'true');
  const small = matchMedia('(max-width: 700px)').matches;
  const touchUI = matchMedia('(pointer: coarse)').matches;   // phones and tablets: their browser bars come and go as you scroll
  // drawing on demand: what was last drawn, and whether something (a picture arriving, a resize) needs a fresh frame
  const drawn = { s: -1, px: 0, t: 0, w: 0, h: 0 }; let redraw = true;
  const afterFirst = [];   // downloads that can wait until the first frame is on screen

  const R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  R.setPixelRatio(Math.min(devicePixelRatio, small ? 1.25 : 1.5));   // fewer pixels on phones and retina screens: smoother frames, less power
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
  for (const z of small ? [11, 3] : [12, 8, 4, 0]) { const l = new T.PointLight('#ffc98a', small ? 11 : 7, small ? 13 : 9, 1.3); l.position.set(0, 3.1, z); S.add(l) }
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
  const wood = [], bulbs = [], leaves = [], RS = small ? 8 : 12;
  const limb = (pts, r0, r1, density, turns, segs = 40) => {
    const curve = new T.CatmullRomCurve3(pts.map(p => V(...p)));
    const g = new T.TubeGeometry(curve, segs, 1, RS, false), pos = g.attributes.position, c = V(), v = V();
    for (let j = 0; j <= segs; j++) {
      curve.getPointAt(j / segs, c); const r = r0 + (r1 - r0) * j / segs;
      for (let k = 0; k <= RS; k++) { const i = j * (RS + 1) + k; v.fromBufferAttribute(pos, i).sub(c).multiplyScalar(r).add(c); pos.setXYZ(i, v.x, v.y, v.z) }
    }
    wood.push(g);
    const L = curve.getLength(), n = Math.max(2, Math.round(L * density));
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
      const br = limb([[p.x, p.y, p.z], [(p.x + end[0]) / 2 + s * .25, (p.y + end[1]) / 2 + .3, (p.z + end[2]) / 2], end], .07, .025, small ? 14 : 22, 2.6, 20);
      for (let k = 0; k < 3; k++) {   // twigs fanning off the branch, each ending in a spray of leaves
        const q = br.getPointAt(rnd(.55, .95)), tip = [q.x + rnd(-.6, .6), q.y + rnd(.1, .5), q.z + rnd(-.6, .6)];
        limb([[q.x, q.y, q.z], [(q.x + tip[0]) / 2, (q.y + tip[1]) / 2 + .08, (q.z + tip[2]) / 2], tip], .022, .008, small ? 6 : 10, 2, 10);
        for (let i = 0; i < 10; i++) leaves.push([tip[0] + rnd(-.3, .3), tip[1] + rnd(-.15, .25), tip[2] + rnd(-.3, .3)]);
      }
      for (let i = 0; i < 18; i++) leaves.push([end[0] + rnd(-.55, .55), end[1] + rnd(-.15, .5), end[2] + rnd(-.55, .55)]);
    }
    for (let i = 0; i < 16; i++) { const p = trunk.getPointAt(rnd(.62, 1)); leaves.push([p.x + rnd(-.4, .4), p.y + rnd(0, .4), p.z + rnd(-.5, .5)]) }
  }
  const woodGeo = mergeGeometries(wood);
  // bark: fissures running along each limb
  const barkC = document.createElement('canvas'); barkC.width = 256; barkC.height = 64;
  { const g = barkC.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 64);
    for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(45,28,12,${rnd(.12, .45)})`; g.lineWidth = rnd(1, 3.5); g.beginPath(); let x = rnd(-40, 256), y = rnd(0, 64); g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += rnd(8, 22); y += rnd(-3, 3); g.lineTo(x, y) } g.stroke() } }
  const bt = new T.CanvasTexture(barkC); bt.colorSpace = T.SRGBColorSpace; bt.wrapS = bt.wrapT = T.RepeatWrapping; bt.repeat.set(5, 2);
  // the real thing over the fissures: bark from the photographed tunnel, wrapped in its own fairy lights
  const load = async (p, rx = 1, ry = 1) => { const t = new T.Texture(await p); t.needsUpdate = true; t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; return t };
  const pb = await load(pics.bark, 2, 1);
  const bark = std('#ffffff', { map: pb, emissive: '#ffffff', emissiveMap: pb, emissiveIntensity: .4, bumpMap: bt, bumpScale: 2 });
  S.add(new T.Mesh(woodGeo, bark));
  // the floor's reflection: the same trees and lights mirrored below it, seen through the gloss
  const mirror = new T.Mesh(woodGeo, std('#5a4532', { emissive: '#2a180a', emissiveIntensity: .6 })); mirror.scale.y = -1; S.add(mirror);

  // leaves: a cluster of real leaf shapes (veined, pointed) at each spot, in several greens
  const leafC = document.createElement('canvas'); leafC.width = 64; leafC.height = 128;
  { const g = leafC.getContext('2d'); g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(32, 126); g.bezierCurveTo(-8, 92, 2, 30, 32, 2); g.bezierCurveTo(62, 30, 72, 92, 32, 126); g.fill();
    g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(32, 122); g.lineTo(32, 10);
    for (let y = 28; y < 108; y += 15) { g.moveTo(32, y + 9); g.lineTo(15, y); g.moveTo(32, y + 9); g.lineTo(49, y) } g.stroke() }
  const lt = new T.CanvasTexture(leafC); lt.colorSpace = T.SRGBColorSpace;
  const PER = small ? 1 : 3;
  const leaf = new T.InstancedMesh(new T.PlaneGeometry(.55, 1), std('#ffffff', { map: lt, alphaTest: .5, side: T.DoubleSide, roughness: .75 }), leaves.length * PER);
  leaves.forEach(([x, y, z], i) => {
    for (let k = 0; k < PER; k++) {
      o.position.set(x + rnd(-.1, .1), y + rnd(-.08, .08), z + rnd(-.1, .1)); o.rotation.set(rnd(0, 6.3), rnd(0, 6.3), rnd(0, 6.3)); o.scale.setScalar(rnd(.15, .24)); o.updateMatrix();
      leaf.setMatrixAt(i * PER + k, o.matrix); leaf.setColorAt(i * PER + k, new T.Color(pick(['#2a4a1f', '#36592a', '#1f3a17', '#4a6e32', '#5b7d3a'])));
    }
  });
  S.add(leaf);
  // over it all, the photographed canopy: leaves and lit branches seen through the 3D ones, so the roof is never bare
  const canopy = add(new T.CylinderGeometry(3.9, 3.9, 14.6, 40, 1, true, Math.PI - .85, 1.7), new T.MeshBasicMaterial({ map: await load(pics.canopy, 2, 10), color: '#c9c3b4', transparent: true, depthWrite: false, side: T.DoubleSide }), 0, .75, 6.8);
  canopy.rotation.x = Math.PI / 2; canopy.renderOrder = 1;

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

  // the garden: clipped box shrubs built leaf by leaf, flowers among them, and leafy box hedges along the edges
  const BX = [], CORE = [], FL = [], DENS = small ? 70 : 210, nrm = V();
  const boxwood = (cx, cy, cz, r) => {
    CORE.push([cx, cy, cz, r * .9]);
    for (let i = 0, n = Math.round(4 * Math.PI * r * r * DENS); i < n; i++) {
      nrm.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize(); if (nrm.y < -.7) continue;
      const rr = r * rnd(.9, 1.04); BX.push([cx + nrm.x * rr, cy + nrm.y * rr * .92, cz + nrm.z * rr, nrm.x, nrm.y, nrm.z]);
    }
  };
  for (let i = 0; i < (small ? 260 : 460); i++) {
    const s = Math.random() < .5 ? -1 : 1, x = s * rnd(3.1, 5), z = rnd(-3, 16);
    if (Math.random() < .3) { const r = rnd(.25, .5); boxwood(x, r * .8, z, r) }
    else FL.push([x, rnd(.2, .6), z, rnd(.07, .12), pick(['#e7a3bd', '#a88ac8', '#f4eef2', '#d0607e', '#f4eef2'])]);
  }
  for (const s of [-1, 1]) {
    add(box, std('#0f170c'), s * 6, .9, 6).scale.set(1.2, 1.8, 22);   // stops short of the gallery front
    for (let i = 0, n = Math.round(22 * 1.8 * DENS * .7); i < n; i++) BX.push([s * rnd(5.36, 5.42), rnd(.02, 1.8), rnd(-5, 17), -s, rnd(-.3, .3), rnd(-.3, .3)]);
  }

  // the couple's names go over the door once they have typed them; otherwise the show's own title
  let C = {}; try { C = JSON.parse(localStorage.getItem('aw-couple') || '{}') } catch (e) {}
  const named = C.a && C.b;
  const date = C.d && new Date(C.d + 'T12:00');
  const when = named && date && !isNaN(date) ? ' · ' + date.toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' }) : '';

  // gallery front: a photograph of a real stone entrance, cut out so its two arched iron doors swing inward as you arrive.
  // Measured on the photo (px): door centre x 599, arch centre y 360, radius 258, threshold y 883.
  const ent = await pics.entrance;
  const DX = 599, DY = 360, DR = 258, DB = 883, FRM = 14, PX = 2 * DR / 2.8;
  const WZ = -6.2, AR = DR / PX, DW = 2 * AR, SPRING = (DB - DY) / PX, DH = SPRING + AR, FW = ent.width / PX, FH = ent.height / PX;
  const V2 = (x, y) => new T.Vector2(x, y);
  const arc = (cx, cy, r, a0, a1, n = 24) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return V2(cx + r * Math.cos(a), cy + r * Math.sin(a)) });
  const ext = (pts, depth) => new T.ExtrudeGeometry(new T.Shape(pts), { depth, bevelEnabled: false });
  const tex = c => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t };
  const archPath = (g, cx, cy, r, bottom) => { g.beginPath(); g.moveTo(cx - r, bottom); g.lineTo(cx - r, cy); g.arc(cx, cy, r, Math.PI, 0); g.lineTo(cx + r, bottom); g.closePath() };
  const front = document.createElement('canvas'); front.width = ent.width; front.height = ent.height;
  const fg = front.getContext('2d'); fg.drawImage(ent, 0, 0);
  const sd = fg.getImageData(250, 130, 80, 100).data; let sr = 0, sg = 0, sb = 0;   // the stone's own colour, for the wall beyond the photo
  for (let i = 0; i < sd.length; i += 4) { sr += sd[i]; sg += sd[i + 1]; sb += sd[i + 2] }
  const stoneCol = new T.Color(`rgb(${sr / (sd.length / 4) | 0},${sg / (sd.length / 4) | 0},${sb / (sd.length / 4) | 0})`);
  const SHADE = .62, shade = `rgb(${sr / (sd.length / 4) * SHADE | 0},${sg / (sd.length / 4) * SHADE | 0},${sb / (sd.length / 4) * SHADE | 0})`;
  // night falls away from the lanterns: the doorway stays lit, the stone darkens towards the photo's edges, where it meets the plain wall
  fg.globalCompositeOperation = 'multiply';
  { const gr = fg.createRadialGradient(DX, DY + 200, 260, DX, DY + 120, 640); gr.addColorStop(0, '#fff'); gr.addColorStop(1, shade); fg.fillStyle = gr; fg.fillRect(0, 0, ent.width, ent.height) }
  fg.globalCompositeOperation = 'destination-out';
  archPath(fg, DX, DY, DR - FRM, DB + 2); fg.fill();   // the doorway, leaving the iron frame in the wall
  for (const [x0, x1] of [[0, 160], [ent.width, ent.width - 160]]) { const gr = fg.createLinearGradient(x0, 0, x1, 0); gr.addColorStop(0, '#000'); gr.addColorStop(1, '#0000'); fg.fillStyle = gr; fg.fillRect(Math.min(x0, x1), 0, 160, ent.height) }
  { const gr = fg.createLinearGradient(0, 0, 0, 110); gr.addColorStop(0, '#000'); gr.addColorStop(1, '#0000'); fg.fillStyle = gr; fg.fillRect(0, 0, ent.width, 110) }
  // lit by the scene's own lights, exactly as the plain stone beside it is, so light runs across the join without a seam
  const lit = (map, o = {}) => std('#ffffff', { map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: GLOW, roughness: .95, ...o });
  const GLOW = .22, frontTex = tex(front);
  add(new T.PlaneGeometry(FW, FH), lit(frontTex, { transparent: true, depthWrite: false }), (ent.width / 2 - DX) / PX, FH / 2, WZ).renderOrder = 1;
  // the stone carries on past the photo's edges, with the same doorway through it
  const wallOut = new T.Shape([V2(-15, 0), V2(15, 0), V2(15, 9), V2(-15, 9)]);
  wallOut.holes.push(new T.Path([V2(-AR, 0), V2(AR, 0), ...arc(0, SPRING, AR, 0, Math.PI)]));
  add(new T.ShapeGeometry(wallOut), std(shade, { emissive: shade, emissiveIntensity: GLOW, roughness: .95 }), 0, 0, WZ - .01);
  // a stone plinth along the foot of the wall, and clipped box shrubs in stone planters in front of it: real things before the picture
  const plinth = std(stoneCol, { roughness: .9 });
  for (const s of [-1, 1]) add(box, plinth, s * (AR + 7.5), .08, WZ + .2).scale.set(15, .16, .4);
  add(box, plinth, 0, .01, WZ + .25).scale.set(DW, .02, .5);
  for (const [x, r] of [[2.75, .42], [4.3, .5], [5.9, .45]]) for (const s of [-1, 1]) {
    add(box, plinth, s * x, .25, WZ + .7).scale.set(r * 1.9, .5, r * 1.9);
    boxwood(s * x, .5 + r * .85, WZ + .7, r);
  }
  for (const s of [-1, 1]) { const l = new T.PointLight('#ffc27a', 3, 4.5, 1.6); l.position.set(s * (DX - 147) / PX, (DB - 378) / PX, WZ + .5); S.add(l) }
  add(ext([V2(-15, 0), V2(-AR, 0), ...arc(0, SPRING, AR, Math.PI, 0), V2(AR, 0), V2(15, 0), V2(15, 9), V2(-15, 9)], .18), std(stoneCol), 0, 0, WZ - .2);   // its thickness, seen from the hall
  // the photo's own lanterns, lit
  const lan = new T.BufferGeometry(); lan.setAttribute('position', new T.Float32BufferAttribute([147, 1053].flatMap(x => [(x - DX) / PX, (DB - 378) / PX, WZ + .02]), 3));
  for (const [size, opacity] of [[.35, .9], [1.4, .35]]) S.add(Object.assign(new T.Points(lan, new T.PointsMaterial({ map: glow, color: '#ffc98a', size, opacity, transparent: true, depthWrite: false, blending: T.AdditiveBlending })), { renderOrder: 2 }));
  // the couple's names (or the show's title) on the stone above the doorway
  sign(named ? `${C.a} & ${C.b}` : 'Ten Weddings', { family: '"Instrument Serif",serif', color: '#e6cf9f', over: ('NOW SHOWING' + when).toUpperCase(), width: 3 }, 0, FH + .5, WZ + .01);
  // each leaf is its half of the photo's doors, arch-topped; hinged at the frame and opening into the hall
  const doors = [-1, 1].map(s => {
    const c = document.createElement('canvas'); c.width = DR; c.height = DB - (DY - DR);
    const g = c.getContext('2d'); g.drawImage(ent, s < 0 ? DX - DR : DX, DY - DR, DR, c.height, 0, 0, DR, c.height);
    g.globalCompositeOperation = 'destination-in'; archPath(g, s < 0 ? DR : 0, DR, DR, c.height + 2); g.fill();
    // the glass held a daylit garden's reflection; keep the ironwork and fill the glass with the lit gallery glowing through it
    const id = g.getImageData(0, 0, c.width, c.height), d = id.data, e = document.createElement('canvas'); e.width = c.width; e.height = c.height;
    const ed = new ImageData(c.width, c.height);
    for (let i = 0; i < d.length; i += 4) {
      const px = i / 4 % c.width, py = i / 4 / c.width | 0, lum = (d[i] + d[i + 1] + d[i + 2]) / 3;
      const sat = Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]), cl = x => Math.min(1, Math.max(0, x));
      const a = 1 - Math.max(cl((40 - lum) / 10), cl((95 - lum) / 20) * cl((28 - sat) / 8));   // measured: iron is grey (spread < 20, brightness ~55), the reflected garden is tinted (spread ~70)
      const k = .6 + .4 * (1 - py / c.height) - .15 * Math.abs(px / c.width - (s < 0 ? 1 : 0));   // brightest high up and towards the middle of the pair
      const glass = [255 * k, 200 * k, 132 * k];
      for (let j = 0; j < 3; j++) { d[i + j] = d[i + j] * (1 - a) + glass[j] * a; ed.data[i + j] = glass[j] * a }
      ed.data[i + 3] = d[i + 3];
    }
    g.putImageData(id, 0, 0); e.getContext('2d').putImageData(ed, 0, 0);
    const grp = new T.Group(); grp.position.set(s * AR, 0, WZ); S.add(grp);
    add(new T.PlaneGeometry(AR, DH), lit(tex(c), { emissiveMap: tex(e), emissiveIntensity: .85, alphaTest: .5, side: T.DoubleSide }), -s * AR / 2, DH / 2, .02, grp);
    return grp;
  });

  // all the garden's leaves and flowers, two instanced meshes
  {
    const cores = new T.InstancedMesh(new T.IcosahedronGeometry(1, 2), std('#16240f'), CORE.length);
    CORE.forEach(([x, y, z, r], i) => { o.position.set(x, y, z); o.rotation.set(0, 0, 0); o.scale.set(r, r * .92, r); o.updateMatrix(); cores.setMatrixAt(i, o.matrix) });
    S.add(cores);
    const bw = new T.InstancedMesh(new T.PlaneGeometry(.55, 1), std('#ffffff', { map: lt, alphaTest: .5, side: T.DoubleSide, roughness: .7 }), BX.length), tgt = V();
    BX.forEach(([x, y, z, nx, ny, nz], i) => {
      o.position.set(x, y, z); o.lookAt(tgt.set(x + nx, y + ny, z + nz)); o.rotateZ(rnd(0, 6.3)); o.rotateX(rnd(-.7, .7)); o.scale.setScalar(rnd(.055, .085)); o.updateMatrix();
      bw.setMatrixAt(i, o.matrix); bw.setColorAt(i, new T.Color(pick(['#2c4a22', '#35582a', '#3f6630', '#28421e', '#4b7336', '#5a8240'])));
    });
    S.add(bw);
    const pc = document.createElement('canvas'); pc.width = pc.height = 64;
    { const g = pc.getContext('2d'); g.fillStyle = '#ffffff'; for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(32 + 15 * Math.cos(k * 1.257), 32 + 15 * Math.sin(k * 1.257), 15, 10, k * 1.257, 0, 7); g.fill() } g.fillStyle = '#e8c46a'; g.beginPath(); g.arc(32, 32, 6, 0, 7); g.fill() }
    const pt = new T.CanvasTexture(pc); pt.colorSpace = T.SRGBColorSpace;
    const fl = new T.InstancedMesh(new T.PlaneGeometry(1, 1), std('#ffffff', { map: pt, alphaTest: .5, side: T.DoubleSide, roughness: .6 }), FL.length);
    FL.forEach(([x, y, z, r, c], i) => { o.position.set(x, y, z); o.rotation.set(-Math.PI / 2 + rnd(-.6, .6), 0, rnd(0, 6.3)); o.scale.setScalar(r); o.updateMatrix(); fl.setMatrixAt(i, o.matrix); fl.setColorAt(i, new T.Color(c)) });
    S.add(fl);
  }

  // beyond the doors, a vaulted gallery: warm stone walls under a dark teak cornice, a coffered barrel vault
  // pricked with downlights, and a polished dark marble floor that mirrors the frames
  const RZ = -24.5, RW = 12, RH = 7.5, Z0 = WZ - .2, RL = Z0 - RZ, RM = (Z0 + RZ) / 2;
  const RISE = 2.6, VR = (RW * RW / 4 + RISE * RISE) / (2 * RISE), VY = RH + RISE - VR, VA = Math.asin(RW / 2 / VR);   // the vault: a segment of a cylinder
  const onVault = (a, d = 0) => [(VR - d) * Math.sin(a), VY + (VR - d) * Math.cos(a)];
  // the floor: warm ivory marble, polished; on desktop a real mirror shows through it
  const mc = document.createElement('canvas'); mc.width = mc.height = 1024;
  { const g = mc.getContext('2d'); g.fillStyle = '#e9e1d2'; g.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 1600; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '255,250,240' : '160,140,110'},${Math.random() * .08})`; g.beginPath(); g.arc(Math.random() * 1024, Math.random() * 1024, rnd(4, 40), 0, 7); g.fill() }
    g.lineCap = 'round';
    for (let i = 0; i < 14; i++) {   // veins
      let x = Math.random() * 1024, y = Math.random() * 1024; g.strokeStyle = `rgba(${Math.random() < .6 ? '120,112,104' : '176,140,90'},${rnd(.12, .32)})`; g.lineWidth = rnd(.6, 2.2); g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 9; k++) { x += rnd(-30, 110); y += rnd(-70, 70); g.lineTo(x, y) } g.stroke();
    }
    g.strokeStyle = 'rgba(90,76,60,.35)'; g.lineWidth = 2; for (let k = 0; k <= 1024; k += 512) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 1024); g.moveTo(0, k); g.lineTo(1024, k); g.stroke() } }   // 1.2 m slabs
  const mt = new T.CanvasTexture(mc); mt.colorSpace = T.SRGBColorSpace; mt.wrapS = mt.wrapT = T.RepeatWrapping; mt.repeat.set(RW / 2.4, RL / 2.4); mt.anisotropy = 8;
  let gloss = null;   // the polished floor redraws the whole scene from below: only worth it once the doors open
  if (!small) {
    gloss = new Reflector(new T.PlaneGeometry(RW, RL), { textureWidth: innerWidth * .6 | 0, textureHeight: innerHeight * .6 | 0, color: '#b8b2aa' });
    gloss.rotation.x = -Math.PI / 2; gloss.position.set(0, .002, RM); S.add(gloss);
  }
  add(new T.PlaneGeometry(RW, RL), std('#ffffff', { map: mt, roughness: .15, transparent: !small, opacity: small ? 1 : .72, depthWrite: small }), 0, .006, RM).rotation.x = -Math.PI / 2;
  // walls: forest-green damask, tone on tone, above dark panelled wood to a rail at waist height
  const DK = .72, WAIN = .92;   // one damask repeat is 0.72 m square; the panelling stops at 0.92 m
  const dam = document.createElement('canvas'); dam.width = dam.height = 512;
  { const g = dam.getContext('2d'); g.fillStyle = '#1d3327'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '0,0,0' : '120,150,120'},${Math.random() * .035})`; g.fillRect(Math.random() * 512, Math.random() * 512, 1, rnd(2, 9)) }   // the weave
    // one motif, mirrored left and right: a crowned medallion with scrolls and a leafy tail
    const half = () => { g.beginPath();
      g.moveTo(0, -150); g.bezierCurveTo(26, -126, 30, -96, 12, -78); g.bezierCurveTo(50, -92, 70, -60, 44, -40);   // crown petals
      g.bezierCurveTo(78, -40, 96, -4, 70, 18); g.bezierCurveTo(98, 34, 92, 74, 58, 78);                            // the scroll
      g.bezierCurveTo(70, 104, 50, 130, 22, 126); g.bezierCurveTo(30, 150, 14, 170, 0, 186); g.lineTo(0, -150); g.fill();
      g.beginPath(); g.moveTo(62, -12); g.bezierCurveTo(118, -40, 150, 4, 128, 40); g.bezierCurveTo(116, 58, 92, 52, 96, 34); g.bezierCurveTo(110, 30, 112, 12, 96, 10); g.fill();   // side curl
      g.beginPath(); g.ellipse(110, -96, 10, 26, .6, 0, 7); g.fill(); g.beginPath(); g.ellipse(84, 128, 9, 24, -.7, 0, 7); g.fill() };
    const motif = (x, y, s) => { for (const m of [1, -1]) { g.save(); g.translate(x, y); g.scale(m * s, s); half(); g.restore() } };
    g.fillStyle = '#284534'; for (const [x, y] of [[256, 256], [0, 0], [512, 0], [0, 512], [512, 512]]) motif(x, y, .8);   // half-drop repeat
    g.fillStyle = '#1d3327'; for (const [x, y] of [[256, 256], [0, 0], [512, 0], [0, 512], [512, 512]]) { g.beginPath(); g.ellipse(x, y - 10, 19, 28, 0, 0, 7); g.fill() }   // the medallion's eye
    g.fillStyle = '#233c2d'; for (const [x, y] of [[256, 0], [0, 256], [512, 256], [256, 512]]) motif(x, y, .36) }   // and a small sprig between
  const dmTex = (rx, ry) => { const t = new T.CanvasTexture(dam); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; return t };
  const damask = o => std('#ffffff', { roughness: .55, emissive: '#0c140f', ...o });   // a little sheen, as silk damask has
  const wallMat = damask({ map: dmTex(RL / DK, RH / DK) }), lunMat = damask({ map: dmTex(1 / DK, 1 / DK) });
  const pan = document.createElement('canvas'); pan.width = 512; pan.height = 392;   // one panel bay: 1.2 m wide, 0.92 m high
  { const g = pan.getContext('2d'); g.fillStyle = '#3b271a'; g.fillRect(0, 0, 512, 392);
    for (let i = 0; i < 70; i++) { g.strokeStyle = `rgba(${Math.random() < .5 ? '20,10,4' : '110,74,46'},${rnd(.12, .35)})`; g.lineWidth = rnd(.6, 2); g.beginPath(); let y = rnd(0, 392); g.moveTo(0, y); for (let x = 0; x <= 512; x += 64) g.lineTo(x, y += rnd(-3, 3)); g.stroke() }   // grain
    const r = [56, 60, 400, 272];   // the raised panel: lit along its top and left edges, shadowed along the others
    g.fillStyle = 'rgba(150,100,60,.18)'; g.fillRect(...r);
    g.fillStyle = 'rgba(230,180,120,.32)'; g.fillRect(r[0], r[1], r[2], 5); g.fillRect(r[0], r[1], 5, r[3]);
    g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(r[0], r[1] + r[3] - 5, r[2], 5); g.fillRect(r[0] + r[2] - 5, r[1], 5, r[3]);
    g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(0, 0, 4, 392) }   // the joint between bays
  const pt = new T.CanvasTexture(pan); pt.colorSpace = T.SRGBColorSpace; pt.wrapS = T.RepeatWrapping; pt.repeat.set(RL / 1.2, 1); pt.anisotropy = 8;
  const teak = std('#3a281c', { roughness: .55 }), vault = std('#a7825c', { roughness: .8, side: T.DoubleSide }), panels = std('#ffffff', { map: pt, roughness: .45 });
  for (const s of [-1, 1]) {
    add(new T.PlaneGeometry(RL, RH), wallMat, s * RW / 2, RH / 2, RM).rotation.y = -s * Math.PI / 2;
    add(new T.PlaneGeometry(RL, WAIN), panels, s * (RW / 2 - .02), WAIN / 2, RM).rotation.y = -s * Math.PI / 2;
    add(box, teak, s * (RW / 2 - .04), WAIN, RM).scale.set(.08, .06, RL);             // the rail
    add(box, teak, s * (RW / 2 - .03), .11, RM).scale.set(.06, .22, RL);              // skirting
    add(box, teak, s * (RW / 2 - .16), RH - .16, RM).scale.set(.32, .32, RL);         // cornice
    add(box, teak, s * (RW / 2 - .05), RH - .5, RM).scale.set(.1, .07, RL);           // and its moulding
  }
  add(new T.PlaneGeometry(RW, RH), new T.MeshBasicMaterial({ map: titleWall(RW, RH), fog: false }), 0, RH / 2, RZ);
  add(box, teak, 0, .11, RZ + .03).scale.set(RW, .22, .06);
  add(box, teak, 0, RH - .16, RZ + .16).scale.set(RW, .32, .32);
  { const sh = new T.Shape(); sh.moveTo(-RW / 2, RH); for (let k = 0; k <= 24; k++) { const [x, y] = onVault(-VA + 2 * VA * k / 24); sh.lineTo(x, y) } sh.lineTo(-RW / 2, RH);   // the lunette over the red wall
    add(new T.ShapeGeometry(sh), lunMat, 0, 0, RZ + .01) }
  // the hall's side of the entrance wall: the same damask and panelling round the doorway, with a teak frame to it, so
  // the turn across the room passes a finished wall (it was bare stone) and frames the lit tunnel through the open doors
  { const sh = new T.Shape(); sh.moveTo(-RW / 2, 0); sh.lineTo(-RW / 2, RH); for (let k = 0; k <= 24; k++) { const [x, y] = onVault(-VA + 2 * VA * k / 24); sh.lineTo(x, y) } sh.lineTo(RW / 2, 0); sh.lineTo(-RW / 2, 0);
    sh.holes.push(new T.Path([V2(-AR, 0), V2(AR, 0), ...arc(0, SPRING, AR, 0, Math.PI)]));
    add(new T.ShapeGeometry(sh, 24), lunMat, 0, 0, Z0 - .01).rotation.y = Math.PI;
    const pw = RW / 2 - AR - .08, ptx = pt.clone(); ptx.repeat.set(pw / 1.2, 1); ptx.needsUpdate = true;
    const bays = std('#ffffff', { map: ptx, roughness: .45 });
    for (const s of [-1, 1]) {
      const cx = s * (RW / 2 - pw / 2);
      add(new T.PlaneGeometry(pw, WAIN), bays, cx, WAIN / 2, Z0 - .03).rotation.y = Math.PI;
      add(box, teak, cx, WAIN, Z0 - .06).scale.set(pw, .06, .08);   // the rail
      add(box, teak, cx, .11, Z0 - .05).scale.set(pw, .22, .06);    // skirting
      add(box, teak, s * (AR + .07), SPRING / 2, Z0 - .06).scale.set(.14, SPRING, .1);   // the frame's posts
    }
    add(new T.TorusGeometry(AR + .07, .07, 6, 32, Math.PI), teak, 0, SPRING, Z0 - .06);   // and its arch
  }
  // the vault, bayed to the pictures: an arch between each pair of works, and each bay's row of downlights right over its work
  const ZW = [-21.9, -18.9, -15.9, -12.9, -9.9], pins = [];   // where the works hang, both walls
  const vlt = add(new T.CylinderGeometry(VR, VR, RL, 48, 1, true, Math.PI - VA, 2 * VA), vault, 0, VY, RM); vlt.rotation.x = Math.PI / 2;
  for (const z of [RZ + .2, ...ZW.map(z => z - 1.5), ZW[4] + 1.5, Z0 - .2]) { const arch = add(new T.TorusGeometry(VR - .12, .16, 6, 40, 2 * VA), teak, 0, VY, z); arch.rotation.z = Math.PI / 2 - VA }
  // the downlights in each row are recessed, in brass trim rings; the outermost pair are the works' own picture lights (below)
  for (const z of ZW) for (const a of [-3, -1, 1, 3]) { const [x, y] = onVault(a * VA / 6, .04); pins.push(x, y, z) }
  const brass = std('#b8904f', { metalness: .7, roughness: .3, emissive: '#3a2610' });
  { const trim = new T.InstancedMesh(new T.TorusGeometry(.075, .018, 6, 18), brass, pins.length / 3);
    for (let k = 0; k < pins.length / 3; k++) { o.position.set(pins[k * 3], pins[k * 3 + 1], pins[k * 3 + 2]); o.lookAt(0, VY, pins[k * 3 + 2]); o.updateMatrix(); trim.setMatrixAt(k, o.matrix) }
    S.add(trim) }
  for (const a of [-2, -1, 0, 1, 2]) { const [x, y] = onVault(a * VA / 3, .05); const r = add(box, teak, x, y, RM); r.scale.set(.12, .08, RL); r.rotation.z = -a * VA / 3 }
  // a bench in the middle of the room, as galleries have
  for (const [x, y, z, w, h, d] of [[0, .46, -14.4, 2.8, .1, .62], [-1.25, .21, -14.4, .1, .42, .5], [1.25, .21, -14.4, .1, .42, .5]]) add(box, teak, x, y, z).scale.set(w, h, d);
  // the room's light comes up as the doors open
  const hallSky = new T.HemisphereLight('#fff7ee', '#7a6a58', 0); S.add(hallSky);
  const lamps = [ZW[0], ZW[2], ZW[4]].map(z => { const l = new T.PointLight('#fff0dc', 0, 14, 1.2); l.position.set(0, RH - 1.5, z); S.add(l); return l });
  const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.Float32BufferAttribute(pins, 3));
  for (const [size, opacity] of [[.16, 1], [.7, .45], [2.2, .16]]) S.add(Object.assign(new T.Points(pg, new T.PointsMaterial({ map: glow, color: '#fff3dc', size, opacity, transparent: true, depthWrite: false, blending: T.AdditiveBlending })), { renderOrder: 2 }));

  // the ten works: five down each side wall in gilt frames, each in its own pool of light with a museum label to its right
  const works = (window.awWorks || []).slice(0, 10);
  const WS = 1.1, WY = 2.45;
  const FR = window.awFrames;   // each work's frame, shared with the page below (index.html)
  // the frames are not waited for: each hangs (its meshes appear) the moment its picture arrives, long before you reach the hall
  const frames = pics.frames.map(p => { const t = new T.Texture(); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.ready = p.then(im => { t.image = im; t.needsUpdate = true; redraw = true }); t.ready.catch(() => {}); return t });
  const pool = new T.MeshBasicMaterial({ map: glow, color: '#ffe6c4', transparent: true, opacity: .16, depthWrite: false, blending: T.AdditiveBlending });
  // each work's picture light: a brass gallery spot hung from the vault, aimed at the frame, and a real light that warms up as you arrive
  // (phones: one real light, moved to the work you are at, as lights cost a lot there)
  const canGeo = new T.CylinderGeometry(.07, .095, .28, 20).rotateX(Math.PI / 2), lipGeo = new T.TorusGeometry(.095, .014, 6, 20);
  const lensGeo = new T.CircleGeometry(.08, 20), roseGeo = new T.CylinderGeometry(.1, .1, .035, 20).rotateX(Math.PI / 2), stemGeo = new T.CylinderGeometry(.016, .016, 1, 8).rotateX(Math.PI / 2);
  const lensMat = new T.MeshBasicMaterial({ color: '#fff1d2' }), lensPts = [];
  const spot = () => { const l = new T.SpotLight('#ffe0b0', 0, 11, .2, .65, 1.2); S.add(l, l.target); return l };
  const spots = small ? [spot()] : [spot(), spot()];   // they follow you to the nearest works; one light per work made every pixel pay for ten
  const fitting = (side, z) => {
    const [x, y] = onVault(side * 5 * VA / 6, .02), at = V(x, y, z), aim = V(side * (RW / 2 - .03), WY + .05, z);
    const n = V(-x, VY - y, 0).normalize(), c = at.clone().addScaledVector(n, .3);
    const rose = add(roseGeo, brass, x, y, z); rose.lookAt(at.clone().add(n));
    const stem = add(stemGeo, brass, (x + c.x) / 2, (y + c.y) / 2, z); stem.lookAt(c); stem.scale.z = .3;
    const g = new T.Group(); g.position.copy(c); g.lookAt(aim); S.add(g);
    add(canGeo, brass, 0, 0, 0, g); add(lipGeo, brass, 0, 0, .14, g); add(lensGeo, lensMat, 0, 0, .142, g);
    lensPts.push(...g.localToWorld(V(0, 0, .17)).toArray());
    return { c, aim };
  };
  const STOPS = works.map((w, i) => {
    const side = i < 5 ? 1 : -1, z = ZW[i < 5 ? i : 9 - i];   // right wall from the red wall back to the doors, then the left wall back again
    const lamp = fitting(side, z), pm = pool.clone();
    const g = new T.Group(); g.position.set(side * (RW / 2 - .03), WY, z); g.rotation.y = -side * Math.PI / 2; g.scale.setScalar(WS); S.add(g);
    const [, fw, fh, l, t, r, b] = FR[i % 10], tex = frames[i % 10];
    const k = Math.max(1.16 / (r - l), 1.42 / (b - t)), mw = (r - l) * k + .02, mh = (b - t) * k + .02;   // the opening, just wide enough round the art; the mat tucks under its lip
    const fg = new T.PlaneGeometry(fw * k, fh * k), fx = (fw / 2 - (l + r) / 2) * k, fy = ((t + b) / 2 - fh / 2) * k;
    add(new T.PlaneGeometry(3.6, 4.4), pm, 0, .5, .004, g);
    const fs = [add(fg, new T.MeshBasicMaterial({ map: tex, color: '#000000', transparent: true, opacity: .45, depthWrite: false }), fx + .05, fy - .09, .01, g),   // its shadow on the wall
      add(fg, std('#ffffff', { map: tex, alphaTest: .4, roughness: .45, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: .22 }), fx, fy, .05, g)];
    if (!tex.image) { fs.forEach(m => m.visible = false); tex.ready.then(() => fs.forEach(m => m.visible = true), () => {}) }
    add(new T.PlaneGeometry(mw, mh), new T.MeshBasicMaterial({ color: '#e2e0da', fog: false }), 0, 0, .04, g);
    const art = add(new T.PlaneGeometry(1.04, 1.3), new T.MeshBasicMaterial({ map: artTex(w), color: '#e4e4e4', fog: false }), 0, 0, .042, g);   // a shade under white, so the glow pass leaves it crisp
    add(new T.PlaneGeometry(.42, .26), new T.MeshBasicMaterial({ map: label(w, i), color: '#e6e4de', fog: false }), fw * k / 2 + .28, -.5, .005, g);
    return { i, side, z, art, s: 0, lamp, pm };
  });
  { const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(lensPts, 3));   // the lenses' glow
    for (const [size, opacity] of [[.22, 1], [.9, .3]]) S.add(Object.assign(new T.Points(lg, new T.PointsMaterial({ map: glow, color: '#ffe9c4', size, opacity, transparent: true, depthWrite: false, blending: T.AdditiveBlending })), { renderOrder: 2 })) }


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

  // the page's own form hangs on the red wall, drawn in perspective but still a real form
  const title = document.querySelector('.wall-red .title'), home = title.parentNode, after = title.nextSibling, look = title.querySelector('#look');
  const wallForm = document.createElement('div'); wallForm.className = 'onwall'; wallForm.innerHTML = '<p class="wordmark"><span>Aisle <i>&amp;</i></span> <span>Wonder</span></p>'; wallForm.append(title);
  restore = () => { if (look) look.hidden = false; home.insertBefore(title, after) };
  const css = new CSS3DRenderer(); css.domElement.className = 'css3d'; stage.append(css.domElement);
  const CS = new T.Scene(), panel = new CSS3DObject(wallForm); CS.add(panel);
  wallForm.style.opacity = 0;   // until the walk places the camera, it would be seen from behind: mirrored and upside down
  css.render(CS, cam);   // puts the form in the document so it can be measured
  let frozen = false;    // typing: hold the camera still, whatever the keyboard does to the page
  wallForm.addEventListener('focusin', e => { if (e.target.matches('input')) frozen = true });
  wallForm.addEventListener('focusout', e => { if (!e.relatedTarget?.matches?.('.onwall input')) frozen = false });
  title.querySelector('form').addEventListener('submit', () => { if (title.querySelector('#a').value || title.querySelector('#b').value) document.activeElement?.blur?.() });

  // the live preview sits over the framed art; the caption names the work and opens it full size.
  // Each work gets a fresh frame: pointing one frame at work after work gave the browser a history entry per work, so the
  // phone's back button walked the hidden preview back through them (slow, and nothing seemed to happen). It is made only
  // once the camera has come to rest (the frame already shows the site's snapshot) and dropped as you leave, so a
  // design's own animation never runs while you walk.
  let live = null, liveFor = '', liveAt = 0, liveT = '';
  const cap = document.createElement('div'); cap.className = 'cap';
  cap.innerHTML = '<p class="n"></p><h3></h3><p class="m"></p><button type="button">Step inside</button>';
  // over the live site: the canvas it is painted on (weave, aged edges) and the light and glass in front of it; clicks pass through
  const fx = ['canvas', 'glass'].map(k => { const d = document.createElement('div'); d.className = 'fx ' + k; d.setAttribute('aria-hidden', 'true'); return d });
  stage.append(...fx, cap);
  let shown = -1, want = -1;
  const coupleHash = () => { let c = {}; try { c = JSON.parse(localStorage.getItem('aw-couple') || '{}') } catch (e) {} const h = new URLSearchParams(); for (const n of ['a', 'b', 'd']) if (c[n]) h.set(n, c[n]); return h.toString() };
  let hash = coupleHash();
  const liveUrl = i => `designs/${works[i].f}${hash ? '#' + hash : ''}`;
  addEventListener('aw-couple', () => { hash = coupleHash(); shown = -2 });   // names changed: reload the preview in the frame, even if we haven't moved
  cap.querySelector('button').addEventListener('click', () => { if (cap.dataset.i) window.awShow?.(+cap.dataset.i) });
  // at a work the page holds still: a swipe or wheel in the frame scrolls that design's own page
  const tip = document.createElement('div'); tip.className = 'tip'; tip.setAttribute('aria-hidden', 'true');
  tip.innerHTML = 'Scroll inside <svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>'; stage.append(tip);
  let peeked = false;
  const held = () => want >= 0;
  // the gallery scrolls the preview itself: Safari will not scroll a scaled-down frame reliably, and a swipe meant for the
  // preview must never walk you on to the next work. A tap on the preview opens the work, as a tap on any picture does.
  let liveSc = 1, fling = 0, dragged = false;
  const liveOn = () => !!live && live.classList.contains('on');
  const overLive = (x, y) => { if (!held() || !liveOn()) return false; const r = live.getBoundingClientRect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom };
  const scrollLive = dy => { try { live?.contentWindow.scrollBy(0, dy) } catch (e) {} };   // in the preview's own pixels
  const coast = v => { cancelAnimationFrame(fling); const step = () => { if (Math.abs(v) < .02) return; scrollLive(v * 16); v *= .94; fling = requestAnimationFrame(step) }; fling = requestAnimationFrame(step) };
  const dropLive = () => { cancelAnimationFrame(fling); live?.remove(); live = null; liveFor = '' };
  const makeLive = i => {
    dropLive();
    const f = Object.assign(document.createElement('iframe'), { className: 'live', tabIndex: -1, title: 'Live preview' });
    f.setAttribute('aria-hidden', 'true'); f.style.transform = liveT;
    f.addEventListener('load', () => {
      if (live !== f) return;
      peeked = false;
      try {
        const de = f.contentDocument.documentElement; de.style.scrollbarWidth = 'none'; de.style.overscrollBehavior = 'none';   // the end of the preview never scrolls the gallery
        f.contentWindow.addEventListener('scroll', () => { peeked = true }, { once: true, passive: true });
      } catch (e) {}
      f.dataset.ready = 1;
      if (want === i) f.classList.add('on');
    });
    liveFor = f.src = liveUrl(i);   // a new frame's first page replaces its blank one: no history entry
    stage.insertBefore(f, fx[0]); live = f;
  };

  // tap a work on the wall to step inside it
  const ray = new T.Raycaster(), ndc = new T.Vector2(), arts = STOPS.map(st => st.art);
  const hit = e => {
    const r = stage.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
    ray.setFromCamera(ndc, cam); const h = ray.intersectObjects(arts)[0];
    return h && h.distance < 9 ? arts.indexOf(h.object) : -1;
  };
  canvas.addEventListener('click', e => { if (dragged) return; const i = hit(e); if (i >= 0) window.awShow?.(i) });
  canvas.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') canvas.style.cursor = hit(e) >= 0 ? 'pointer' : '' }, { passive: true });

  // the walk, in screens of scroll. Each key: [s, x, y, z, yaw, look height, look distance, ease]
  // ease: 0 steady, 1 glide in and out, 2 set off, 3 arrive. At each stop the camera holds still for a stretch of scroll, so a slow swipe settles there.
  const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) };
  const EASE = [f => f, f => f * f * (3 - 2 * f), f => f * f, f => 1 - (1 - f) * (1 - f)];
  const path = s => {
    for (let i = 1; i < K.length; i++) if (s <= K[i][0]) { const A = K[i - 1], B = K[i], f = EASE[B[7]]((s - A[0]) / (B[0] - A[0])); return A.map((v, j) => v + (B[j] - v) * f) }
    return K[K.length - 1];
  };
  // crossing the hall (the fifth work to the sixth) has the longest stretch: a half turn wants room, so it never feels hurried
  const SIGN = 1.8, FORM = 4.2, LAST = 16.4, END = LAST + .05;   // no dead stretch after the last stop: the walk scrolls away at once, like a page
  // the garden up to the sign takes CUT screens less scroll than the walk itself counts (it starts nearer the doors, so the
  // pace through the trees stays the same); past the sign, scroll and walk move one for one. toS: scroll to walk, toP: back
  const CUT = .6, G = SIGN - .05, toS = p => p < G - CUT ? p * G / (G - CUT) : p + CUT, toP = s => s < G ? s * (G - CUT) / G : s - CUT;
  const stops = [0, SIGN, FORM, ...STOPS.map((st, i) => st.s = i < 5 ? 5.4 + i : 6.2 + i), LAST].map((s, i) => {
    const el = document.createElement('div'); el.className = 'stop'; if (i === 3) el.id = 'walls'; sec.append(el); return { s, el };
  });
  // H: the stage's height, for drawing. U: pixels of scroll per screen of walk. On phones U is measured once per width
  // (a turn of the phone), never again as the browser's bars slide in and out: each change in U moves everything below
  // the walk by 17 times as much, which is what shook the first works of the collection on a phone.
  let H, U = 0, K, size = '';
  const layout = () => {
    const w = stage.clientWidth; H = stage.clientHeight;
    if (!U || !touchUI || w !== layout.w) U = H;
    layout.w = w;
    if (size !== w + 'x' + H) {   // resizing the canvas clears it: only when its size really changed, and draw again at once
      size = w + 'x' + H; R.setSize(w, H, false); comp?.setSize(w, H); css.setSize(w, H); redraw = true;
    }
    cam.aspect = w / H; cam.fov = w / H < .8 ? 72 : 55; cam.updateProjectionMatrix();
    sec.style.height = (toP(END) + 1) * U + 'px';
    for (const st of stops) st.el.style.top = toP(st.s) * U + 'px';
    const t = Math.tan(cam.fov * Math.PI / 360);
    // the form view: walk right up to the red wall and face it square, so the wall fills the screen and reads as a page
    const hv = Math.max(3.3, Math.min(3.7, 5.95 / cam.aspect)), d = hv / t, Zf = RZ + d;
    const was = wallForm.style.display; wallForm.style.display = '';
    const top = 7, hpx = wallForm.offsetHeight || 700, sc = Math.min(small ? .0095 : .011, (top - .4) / hpx);
    wallForm.style.display = was; panel.scale.setScalar(sc); panel.position.set(0, top - hpx * sc / 2, RZ + .02);
    // in front of a work: close enough that it fills the screen, level with it so the frame stays square
    const dH = WS * Math.max(1.62 / t, 1.02 / (t * cam.aspect)), xw = RW / 2 - dH, yW = WY - .2 * WS;   // the whole gilt frame in view
    // the left wall is counted as -3π/2, not π/2, so crossing the room turns through the doorway (-π), never back past the red wall (0)
    const at = st => [st.side * xw, yW, st.z, st.side > 0 ? -Math.PI / 2 : -3 * Math.PI / 2, yW, 1];
    const form = (yaw) => [0, RH / 2, Zf, yaw, RH / 2, d];
    K = [
      [0, 0, 1.62, 13, 0, 1.9, 8, 0],
      [1.3, 0, 1.62, 6.9, 0, 1.9, 8, 0],
      [SIGN - .05, 0, 1.62, 5.4, 0, 2.75, 8, 3],       // under the sign, the doors still shut
      [SIGN + .05, 0, 1.62, 5.4, 0, 2.75, 8, 0],
      [2.9, 0, 1.62, -6.4, 0, 2.9, 8, 2],              // the doors open, and through them
      [FORM - .15, ...form(0), 3],
      [FORM + .15, ...form(0), 0],
    ];
    // a turn from one wall to another: one smooth curve, finely sampled. The heading eases over the whole move (no jolt at
    // either end), the eye stays level the whole way (it used to dip towards the floor mid-turn), and the path can bow
    // back into the room (via), so the camera steps back as it turns rather than spinning on the spot
    const turn = (B, s1, bow = 0) => {
      const q = K[K.length - 1], s0 = q[0], A = q.slice(1, 7), N = 36;
      const via = A.map((a, j) => (a + B[j]) / 2); via[2] -= bow;
      for (let n = 1; n <= N; n++) {
        const u = n / N, e = u * u * u * (u * (u * 6 - 15) + 10);
        const b = j => (1 - e) * (1 - e) * A[j] + 2 * (1 - e) * e * via[j] + e * e * B[j];
        K.push([s0 + (s1 - s0) * u, b(0), b(1), b(2), A[3] + (B[3] - A[3]) * e, A[4] + (B[4] - A[4]) * e, A[5] + (B[5] - A[5]) * e, 0]);
      }
    };
    STOPS.forEach((st, i) => {
      const p = at(st);
      // along one wall: a plain sideways glide, square-on to the pictures (the glide paces it).
      // From the red wall to the first work (i 0) and across the hall (i 5): a turn, the crossing stepping back a metre
      if (i === 0 || i === 5) turn(p, st.s - .15, i === 5 ? 1.2 : 0);
      else K.push([st.s - .15, ...p, 0]);
      K.push([st.s + .15, ...p, 0]);
    });
    turn(form(-2 * Math.PI), LAST - .15);   // the end: a quarter turn back to the red wall (-2π faces it, like 0)
    K.push([END, ...form(-2 * Math.PI), 0]);
    measure();
  };
  // how much the view changes along the walk (metres moved, plus turning), so that every glide is paced by what you see
  // rather than by scroll: a half turn across the hall takes about two seconds, a step along a wall under one,
  // and the still stretch at each picture takes no time at all (it used to eat half of every glide, so the move between
  // happened in a rush in the middle)
  const VS = .004; let VT = null;
  const measure = () => {
    const n = Math.ceil(END / VS) + 2; VT = new Float32Array(n); let p = path(0);
    for (let i = 1; i < n; i++) { const q = path(i * VS); VT[i] = VT[i - 1] + Math.hypot(q[1] - p[1], q[2] - p[2], q[3] - p[3]) + 1.6 * Math.abs(q[4] - p[4]) + .25 * Math.abs(q[5] - p[5]) + 1e-4; p = q }
  };
  const vAt = s => { const x = Math.min(Math.max(s / VS, 0), VT.length - 1), i = Math.min(x | 0, VT.length - 2), f = x - i; return VT[i] + (VT[i + 1] - VT[i]) * f };
  const sAt = v => { let lo = 0, hi = VT.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (VT[m] < v) lo = m; else hi = m } return (lo + Math.min(1, Math.max(0, (v - VT[lo]) / (VT[hi] - VT[lo] || 1)))) * VS };
  layout();
  let lastW = innerWidth;
  addEventListener('resize', () => { if (frozen && innerWidth === lastW) return; lastW = innerWidth; layout() });   // a phone keyboard is not a resize

  // among the works a swipe lands on a picture: once the scrolling comes to rest, glide on to the stop it was heading for,
  // so the preview always shows. The garden and the doors stay free.
  let from = null, target = null, idleT, touching = false, leaving = false;   // leaving: on the way out to the collection, nothing pulls the page back
  const REST = () => [FORM, ...STOPS.map(st => st.s), LAST];
  const away = () => document.querySelector('dialog[open]');   // a design is open over the gallery: leave everything as it is
  const sNow = () => toS((scrollY - sec.offsetTop) / U);
  const settle = () => {
    if (away() || touching || frozen || target != null || leaving) return;
    const s = sNow(), R = REST();
    if (s < FORM - .02 || s > LAST + .02) { from = null; return }
    let to = R.reduce((a, b) => Math.abs(b - s) < Math.abs(a - s) ? b : a);
    if (from != null && Math.abs(s - from) > .08) to = (s > from ? R.find(r => r >= s - .001) : R.findLast(r => r <= s + .001)) ?? to;   // keep going the way you swiped
    if (Math.abs(toP(to) - toP(s)) * U < 2) { from = to; return }
    glide(to);
  };
  // our own glide, frame by frame, paced by how much the view changes (see measure): it sets off gently, moves evenly and
  // settles gently, however far it goes. A new wheel, tap of an arrow or a drag takes over at once
  const glide = to => {
    if (to == null || !isFinite(to) || leaving) return;
    const s0 = sNow(), v0 = vAt(s0), v1 = vAt(to), t0 = performance.now();
    const dur = Math.min(2300, 400 + Math.abs(v1 - v0) * 165);   // ~0.9 s along a wall, ~2 s across the hall
    target = to;
    const step = now => {
      if (target !== to) return;
      const k = Math.min(1, (now - t0) / dur), e = (1 - Math.cos(Math.PI * k)) / 2;
      scrollTo(0, sec.offsetTop + toP(k < 1 ? sAt(v0 + (v1 - v0) * e) : to) * U);
      if (k < 1) requestAnimationFrame(step); else { from = to; target = null }
    };
    requestAnimationFrame(step);
  };
  // in the gallery, left and right: the arrows, a sideways swipe, or the arrow keys move one picture at a time
  const inGallery = () => { const s = sNow(); return s > FORM - .05 && s < LAST + .05 };
  const go = d => {
    const s = target ?? sNow(), R = REST();
    const to = d > 0 ? R.find(r => r > s + .05) : R.findLast(r => r < s - .05);
    if (to != null) glide(to);
  };
  const nav = document.createElement('div'); nav.className = 'nav';
  const chev = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  nav.innerHTML = `<button type="button" class="prev" aria-label="Previous work">${chev('M15 5l-7 7 7 7')}</button><button type="button" class="next" aria-label="Next work">${chev('M9 5l7 7-7 7')}</button>`;
  nav.querySelector('.prev').addEventListener('click', () => go(-1)); nav.querySelector('.next').addEventListener('click', () => go(1));
  stage.append(nav, more);
  let tx = 0, ty = 0, heldT = false, inF = false, ly = 0, lmt = 0, vy = 0;
  addEventListener('touchstart', e => {
    if (away()) { heldT = inF = false; tx = NaN; return }
    tx = e.touches[0].clientX; ty = ly = e.touches[0].clientY; lmt = e.timeStamp; vy = 0; heldT = held(); inF = overLive(tx, ty); dragged = false; cancelAnimationFrame(fling);
  }, { passive: true });
  // a name field holds the camera still while you type; a real swipe means you are moving on, so let go of it
  const leaveForm = () => { if (!frozen) return; document.activeElement?.blur?.(); frozen = false };
  addEventListener('touchmove', e => {
    if (frozen && Math.abs(e.touches[0].clientY - ty) > 60) leaveForm();
    // a finger dragging the page up or down takes over from a glide; a tap or a sideways swipe lets it carry on
    if (!heldT && target != null && Math.abs(e.touches[0].clientY - ty) > 10) { target = null; clearTimeout(idleT) }
    if (heldT && e.cancelable) e.preventDefault();
    if (!inF) return;
    const t = e.touches[0], dy = ly - t.clientY, dt = e.timeStamp - lmt;
    if (Math.abs(t.clientY - ty) > 8 || Math.abs(t.clientX - tx) > 8) dragged = true;
    if (Math.abs(t.clientX - tx) > 1.4 * Math.abs(t.clientY - ty)) return;   // a sideways swipe: that changes works
    scrollLive(dy / liveSc); peeked = true; if (dt > 0) vy = dy / liveSc / dt; ly = t.clientY; lmt = e.timeStamp;
  }, { passive: false });
  addEventListener('touchend', e => {
    if (away()) return;
    const t = e.changedTouches[0], dx = t.clientX - tx, dy = t.clientY - ty;
    if (!frozen && inGallery() && Math.abs(dx) > 45 && Math.abs(dx) > 1.4 * Math.abs(dy)) go(dx < 0 ? 1 : -1);   // swipe left for the next picture
    else if (inF) { if (e.timeStamp - lmt < 80) coast(vy) }   // let the preview glide on a little, as a page does
    else if (heldT && Math.abs(dy) > 45 && Math.abs(dy) > 1.4 * Math.abs(dx)) go(dy < 0 ? 1 : -1);   // outside the frame, up and down still step along
  }, { passive: true });
  addEventListener('keydown', e => {
    if (frozen || !inGallery() || e.target.closest?.('input,textarea,select,dialog') || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
    e.preventDefault(); go(e.key === 'ArrowRight' ? 1 : -1);
  });
  addEventListener('scroll', () => {
    if (target != null) return;
    clearTimeout(idleT); idleT = setTimeout(settle, 140);
  }, { passive: true });
  addEventListener('touchstart', () => { touching = true; clearTimeout(idleT) }, { passive: true });
  // the wheel (mouse or trackpad): in the gallery one gesture moves one picture, however long a trackpad coasts on;
  // at the red wall going up, or past the last picture going down, the page scrolls on as usual
  let wheelT = 0, wheeled = -1e9;
  addEventListener('wheel', e => {
    if (away()) return;
    leaveForm();
    wheeled = performance.now();   // the camera follows a little more softly after a wheel, so notches blend into one glide
    if (!inGallery() || Math.abs(e.deltaY) < 1) return;
    const s = sNow(), d = e.deltaY > 0 ? 1 : -1;
    if (target == null && ((d < 0 && s <= FORM + .02) || (d > 0 && s >= LAST - .02))) return;
    e.preventDefault();
    if (overLive(e.clientX, e.clientY)) { cancelAnimationFrame(fling); scrollLive(e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY); peeked = true; return }   // over the preview: scroll it
    const fresh = wheeled - wheelT > 220; wheelT = wheeled;
    if (fresh) go(d);
  }, { passive: false });
  addEventListener('touchend', () => { touching = false; clearTimeout(idleT); if (target == null) idleT = setTimeout(settle, 140) }, { passive: true });

  skip.addEventListener('click', () => {
    // skip to the end of the walk: the red wall with the names form, and the whole collection one scroll below
    const y = sec.offsetTop + toP(LAST) * U;
    done(); target = null; scrollTo(0, y); curS = toP(LAST) * U; nudge = 0; from = LAST;
    panel.visible = true; wallForm.style.display = ''; wallForm.style.opacity = 1;
    // iOS scrolls to a field as it focuses it: wait until the wall is drawn there, and put the page back if anything moved it
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (Math.abs(scrollY - y) > 2) { scrollTo(0, y); curS = toP(LAST) * U }
      title.querySelector('#a').focus({ preventScroll: true });
    }));
  });

  // a way out at any moment: straight to the whole collection hung below the walk. The walk fades to the collection's
  // own wall colour, the page jumps (no rush back through the hall), and the collection is simply there
  const exit = Object.assign(document.createElement('button'), { type: 'button', className: 'exit' });
  exit.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="6.5" height="6.5" rx="1"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1"/></svg><span class="l">See the collection</span><span class="s">Collection</span>';
  exit.setAttribute('aria-label', 'Leave the walk and see the whole collection');
  const veil = document.createElement('div'); veil.className = 'veil'; veil.setAttribute('aria-hidden', 'true');
  stage.append(exit, veil);
  exit.addEventListener('click', () => {
    done(); leaveForm(); target = null; clearTimeout(idleT); leaving = true;
    const works = document.getElementById('works'), jump = () => {
      target = null; clearTimeout(idleT); scrollTo({ top: sec.offsetTop + sec.offsetHeight, behavior: 'instant' });
      const h = document.getElementById('hangT'); h?.setAttribute('tabindex', '-1'); h?.focus({ preventScroll: true });
      requestAnimationFrame(() => { stage.classList.remove('leaving'); leaving = false });
    };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !works) return jump();
    stage.classList.add('leaving'); setTimeout(jump, 320);
  });

  const sRaw = () => -sec.getBoundingClientRect().top;
  let curS = sRaw(), nudge = 0, px = 0, pxT = 0, last = performance.now(), running = false, visible = true;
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

  // the live preview, the canvas weave and glass over it, and the scroll tip all ride on the art: placed in the very frame
  // the walk is drawn, never in between, so they cannot slide against the picture (on 90 and 120 Hz phones they used to
  // move twice for each time the picture did, which made the frame look as if it shook)
  const placeLive = () => {
    if (shown < 0) return;
    const r = rectOf(STOPS[shown].art), sc = liveSc = r.w / 390;
    liveT = `translate(${r.x.toFixed(2)}px,${r.y.toFixed(2)}px) scale(${sc.toFixed(5)})`;
    if (live) live.style.transform = liveT;
    for (const d of fx) d.style.transform = liveT;
    tip.style.transform = `translate(${(r.x + r.w / 2).toFixed(1)}px,${(r.y + r.h - 12).toFixed(1)}px) translate(-50%,-100%)`;
  };
  // the screen's own refresh interval, learned as we go: 120 Hz screens draw every other frame (60 a second), 60 and 90 Hz every frame
  let fi = 16.7, fN = 0;
  const wake = () => { if (visible && !away() && !running) { running = true; last = performance.now(); redraw = true; requestAnimationFrame(tick) } };
  // a design opened full size: the walk stops drawing and its own preview goes (it would run a second copy of that design); closed again: carry on
  addEventListener('aw-view', () => { if (away()) dropLive(); else wake() });

  const tick = now => {
    if (!visible || away()) { running = false; return }
    const gap = now - last; if (gap > 4 && gap < 40) fi += (gap - fi) * .05;
    const dt = Math.min(.1, gap / 1000), t = now / 1000; last = now;
    const raw = Math.min(Math.max(sRaw(), 0), sec.offsetHeight - H), k = 1 - Math.exp(-dt * (now - wheeled < 600 ? 6 : 11));   // softer after a wheel: its notches come in steps
    if (frozen && !wallForm.contains(document.activeElement)) frozen = false;
    if (!frozen) curS += (raw - curS) * k;
    px += (pxT - px) * k;
    let s = toS(curS / U);
    if (s >= nudge) nudge = 0; else s = nudge;
    if (s >= FORM - .1) done();

    // at rest in front of a work: its caption at once, its live site once the camera has stopped
    want = -1;
    if (Math.abs(raw - curS) < U * .03) for (const st of STOPS) if (Math.abs(s - st.s) < .3) want = st.i;
    if (want !== shown) {
      live?.classList.remove('on'); cap.classList.toggle('on', want >= 0);
      if (want >= 0) {
        const w = works[want];
        cap.querySelector('.n').textContent = `Work ${want + 1} of ${works.length}`;
        cap.querySelector('h3').textContent = w.t; cap.querySelector('.m').textContent = w.m;
        cap.querySelector('button').setAttribute('aria-label', `Step inside ${w.t}`); cap.dataset.i = want;
      }
      shown = want; liveAt = now; redraw = true;
    }
    if (shown >= 0) {
      if (liveFor !== liveUrl(shown)) { if (target == null && Math.abs(raw - curS) < 1.5 && now - liveAt > 200) { placeLive(); makeLive(shown) } }
      else if (live.dataset.ready && !live.classList.contains('on')) live.classList.add('on');
    } else if (live && now - liveAt > 400) dropLive();   // once it has faded out over the snapshot
    tip.classList.toggle('on', held() && liveOn() && !peeked);
    for (const d of fx) d.classList.toggle('on', shown >= 0 && liveOn());

    // draw only when something changed. At rest in the hall nothing moves, so nothing is drawn; in the garden the
    // fireflies get 30 frames a second
    const still = Math.abs(s - drawn.s) < 1e-5 && Math.abs(px - drawn.px) < 1e-4 && !redraw && frozen === drawn.fz;
    fN++;
    if (still ? s < 3.6 && now - drawn.t > 33 : fN % (fi < 9.5 ? 2 : 1) === 0) {
      const [, x, y, z, yaw, ly, D] = path(s), tw = 1 - ss(2.5, 3.2, s);   // the hand-held sway belongs to the garden
      cam.position.set(x + px * .3 * tw, y + Math.sin(z * 2.3) * .012 * tw, z);
      cam.lookAt(x + px * .2 * tw - Math.sin(yaw) * D, ly, z - Math.cos(yaw) * D);

      const d = ss(2, 2.6, s), hall = ss(2.2, 3.4, s);
      doors[0].rotation.y = d * 1.5; doors[1].rotation.y = -d * 1.5;
      if (gloss) gloss.visible = d > .01;
      hallSky.intensity = hall * 1.7; for (const l of lamps) l.intensity = hall * 12;
      // picture lights: low as you pass, full on the work you stop at
      for (const st of STOPS) st.pm.opacity = .1 + .1 * hall * (.4 + .6 * (1 - ss(.25, .9, Math.abs(s - st.s))));
      // the moving picture lights go to the nearest works; each fades out before it is handed on, so nothing pops
      if (hall > 0) {
        const byNear = [...STOPS].sort((a, b) => Math.abs(s - a.s) - Math.abs(s - b.s));
        spots.forEach((l, j) => { const st = byNear[j], d = Math.abs(s - st.s); l.position.copy(st.lamp.c); l.target.position.copy(st.lamp.aim); l.intensity = 22 * hall * (small ? 1 - ss(.25, .9, d) : (.4 + .6 * (1 - ss(.25, .9, d))) * (1 - ss(.9, 1.45, d))) });
      }
      S.fog.near = 11 + hall * 40; S.fog.far = 36 + hall * 60;   // no night haze indoors

      if (s < 3.6) {   // fireflies live in the tunnel: nothing to move once you are indoors
        for (let i = 0; i < FN; i++) {
          const f = F[i];
          fly[i * 3] = f.x + Math.sin(t * f.sp + f.ph) * .6;
          fly[i * 3 + 1] = f.y + Math.sin(t * f.sp * 1.3 + f.ph * 2) * .3;
          fly[i * 3 + 2] = f.z + Math.cos(t * f.sp * .8 + f.ph) * .6;
        }
        flyGeo.attributes.position.needsUpdate = true;
      }

      // the form shows through the open doors and fades once you turn away from the wall
      const op = frozen ? 1 : ss(2.7, 3.5, s) * ss(.2, .5, Math.cos(yaw));
      // hidden means out of layout: seen edge-on its projection is thousands of px wide, and Safari would let the page pan sideways
      wallForm.style.opacity = op; panel.visible = op > .02;

      comp ? comp.render(Math.max(dt, (now - drawn.t) / 1000)) : R.render(S, cam);
      css.render(CS, cam);
      placeLive();

      nav.classList.toggle('on', s > FORM + .3 && s < LAST - .3);
      const back = s > (FORM + LAST) / 2; if (look && look.hidden !== back) look.hidden = back;   // on the red wall after the gallery, "Just look around" would only lead back to its start
      hint.style.opacity = 1 - ss(.2, .6, s);   // stays while you take the first steps
      more.style.opacity = ss(LAST - .3, LAST - .05, s);
      skip.style.opacity = 1 - ss(3.2, 3.9, s);
      skip.style.visibility = s > 4 ? 'hidden' : '';
      exit.classList.toggle('lit', s > FORM - .3);   // in the gallery the way out reads a little stronger
      stage.style.setProperty('--vig', s < FORM + .2 ? 1 - ss(2.9, 3.6, s) : .5 * ss(FORM + .2, 5.2, s));   // no dark corners behind the form
      drawn.s = s; drawn.px = px; drawn.t = now; drawn.fz = frozen; redraw = false;
    }
    if (loadEl) { stage.classList.add('ready'); loadEl.removeAttribute('role'); loadEl.setAttribute('aria-hidden', 'true'); loadEl = null; afterFirst.splice(0).forEach(f => f()) }   // first frame drawn: fade the doorway away, then fetch what can wait
    requestAnimationFrame(tick);
  };

  // nobody scrolling? the camera creeps a few steps in on its own (without scrolling), then waits for them
  const idle = setTimeout(() => {
    if (scrollY > 0 || document.hidden) return;
    const t0 = performance.now();
    const step = now => {
      if (scrollY > 0) return;
      const k = Math.min(1, (now - t0) / 2800);
      nudge = .3 * k * k * (3 - 2 * k);
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, 2200);
  addEventListener('scroll', () => clearTimeout(idle), { once: true, passive: true });

  // compile every shader before the first frame (in parallel where the browser can): otherwise the hall's materials
  // compile the moment the doors open, and the walk stalls right there. Frames still waiting for their picture count too.
  // With the glow pass the scene is drawn into its buffer, not the screen, and three.js builds different shaders for that:
  // compiled for the screen, every one was built again, one after another, in the first frame
  { const hid = []; S.traverse(m => { if (m.isMesh && !m.visible) { hid.push(m); m.visible = true } });
    R.setRenderTarget(comp ? comp.readBuffer : null);
    try { await (R.compileAsync ? R.compileAsync(S, cam) : R.compile(S, cam)) } catch (e) {}
    R.setRenderTarget(null);
    for (const m of hid) m.visible = !(m.material.map && !m.material.map.image) }

  new IntersectionObserver(([e]) => { visible = e.isIntersecting; wake() }).observe(sec);

  // the title wall: the page's red, a little lighter where the ceiling spots fall (the name is real text, on the form panel)
  function titleWall(w, h) {
    const W = 1536, H = Math.round(W * h / w), c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'), m = W / w; g.fillStyle = '#7a1f26'; g.fillRect(0, 0, W, H);
    for (const x of [-4, -2, 0, 2, 4]) {
      const r = g.createRadialGradient(W / 2 + x * m, .8 * m, 0, W / 2 + x * m, .8 * m, 3.5 * m);
      r.addColorStop(0, '#ffd2b01c'); r.addColorStop(1, '#ffd2b000'); g.fillStyle = r; g.fillRect(0, 0, W, H);
    }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
  }

  // a snapshot of the work's own website, painted overlay and all, exactly as its live preview opens (img/site, 390x488 at
  // 1.5x), so the frame already shows the site and the live, scrollable one takes over without a visible change
  function artTex(w) {
    const c = document.createElement('canvas'); c.width = 600; c.height = 750;
    const g = c.getContext('2d'); g.fillStyle = w.bg; g.fillRect(0, 0, 600, 750);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
    const im = new Image(); im.onload = () => { g.drawImage(im, 0, 0, 600, 750); t.needsUpdate = true; redraw = true };
    afterFirst.push(() => { im.src = `img/site/${w.f.replace('.html', '')}.webp` });   // not needed until the gallery: let the garden load first
    return t;
  }

  // the name tag beside a work: number, title, what guests do, and the way in
  function label(w, i) {
    const c = document.createElement('canvas'); c.width = 420; c.height = 260;
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
    const draw = () => { paint(c.getContext('2d')); t.needsUpdate = true; redraw = true };
    draw(); labelFonts.then(draw);   // set again in the gallery's own faces once they arrive
    return t;
    function paint(g) {
    g.fillStyle = '#fbfaf8'; g.fillRect(0, 0, 420, 260);
    g.fillStyle = '#7a1f26'; g.font = '700 20px "Schibsted Grotesk",sans-serif'; g.letterSpacing = '3px'; g.fillText(`NO. ${i + 1}`, 28, 46);
    g.letterSpacing = '0px'; g.fillStyle = '#1b1718'; let px = 40;
    do g.font = `500 ${px}px "Bodoni Moda",serif`; while (g.measureText(w.t).width > 364 && (px -= 2) > 22);
    g.fillText(w.t, 28, 102);
    g.fillStyle = '#5d5352'; g.font = '400 20px "Schibsted Grotesk",sans-serif';
    let line = '', y = 140;
    for (const word of w.m.split(' ')) {
      if (g.measureText(line + word).width > 364 && line) { if (y > 170) { line = line.trim() + '…'; break } g.fillText(line.trim(), 28, y); line = ''; y += 27 }
      line += word + ' ';
    }
    g.fillText(line.trim(), 28, y);
    g.fillStyle = '#7a1f26'; g.font = '700 19px "Schibsted Grotesk",sans-serif'; g.fillText('Step inside →', 28, 236);
    }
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
