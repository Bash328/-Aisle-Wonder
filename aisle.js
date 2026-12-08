// Walk down the aisle into the gallery: scrolling drives the camera.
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
  const T = await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js');
  await Promise.all([document.fonts.load('150px "Instrument Serif"'), document.fonts.load('700 60px "Schibsted Grotesk"')]).catch(() => {});

  const stage = sec.querySelector('.stage'), canvas = sec.querySelector('canvas');
  const fade = sec.querySelector('.fade'), hint = sec.querySelector('.hint'), skip = sec.querySelector('.skip');
  const small = matchMedia('(max-width: 700px)').matches;

  const R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  R.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 1.75));
  R.toneMapping = T.ACESFilmicToneMapping;
  R.toneMappingExposure = 1.15;

  const S = new T.Scene();
  S.background = sky(T);
  S.fog = new T.Fog('#3a2328', 9, 34);
  const cam = new T.PerspectiveCamera(55, 1, .1, 90);

  const std = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: .85, ...o });
  const add = (geo, mat, x, y, z, parent = S) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m };
  const box = new T.BoxGeometry(1, 1, 1), o = new T.Object3D();
  const pick = a => a[Math.random() * a.length | 0];
  const PETAL = ['#f3c6c4', '#e9a3a6', '#fbf3ee', '#b5333f', '#f6d6cb'];
  const BLOOM = ['#f2c4c2', '#e8a0a5', '#fbf2ea', '#b3323d', '#f7d9c8', '#4d6145', '#4d6145'];

  // light: dusk sky plus warm lamps over the aisle
  S.add(new T.HemisphereLight('#f6d9c4', '#1c1712', .75));
  for (const [z, i] of [[-2.4, 16], [4, 15], [11, 15]]) { const l = new T.PointLight('#ffcf98', i, 16, 1.4); l.position.set(0, 3.4, z); S.add(l) }

  // lawn, runner, hedges
  add(new T.PlaneGeometry(60, 70), std('#2b3524'), 0, 0, 2).rotation.x = -Math.PI / 2;
  add(new T.PlaneGeometry(1.5, 21.6), std('#efe6da', { roughness: 1 }), 0, .012, 4.6).rotation.x = -Math.PI / 2;
  for (const s of [-1, 1]) add(box, std('#1f2a1b'), s * 5.6, .7, 4).scale.set(1, 1.4, 22);

  // chairs: every seat, back and leg is one instance of a single box mesh
  const rows = [12.6, 11, 9.4, 7.8, 6.2, 4.6, 3, 1.4], cols = [1.25, 1.9, 2.55, 3.2];
  const parts = [[0, .46, 0, .48, .05, .46], [0, .8, .22, .48, .62, .04], [-.2, .22, -.2, .035, .44, .035], [.2, .22, -.2, .035, .44, .035], [-.2, .22, .2, .035, .44, .035], [.2, .22, .2, .035, .44, .035]];
  const chairs = new T.InstancedMesh(box, std('#f1ebe2', { roughness: .55 }), rows.length * cols.length * 2 * parts.length);
  const flowers = [], glows = [], lanterns = [];
  const bloom = (x, y, z, r, k = 1) => flowers.push([x + (Math.random() - .5) * r, y + (Math.random() - .5) * r, z + (Math.random() - .5) * r * .6, (.05 + Math.random() * .07) * k, pick(BLOOM)]);
  let n = 0;
  for (const z of rows) for (const c of cols) for (const s of [-1, 1]) {
    for (const [px, py, pz, sx, sy, sz] of parts) { o.position.set(s * c + px, py, z + pz); o.scale.set(sx, sy, sz); o.updateMatrix(); chairs.setMatrixAt(n++, o.matrix) }
    if (c === 1.25) for (let i = 0; i < 8; i++) bloom(s * (c - .2), 1.1, z + .24, .14, .6); // posy on each aisle seat
  }
  S.add(chairs);
  for (const z of rows) for (const s of [-1, 1]) { lanterns.push([s * .98, .09, z - .3]); glows.push([s * .98, .2, z - .3]) }

  // the arch, flowers gathered on its upper left and at its right foot
  const AZ = -3.2, AR = 1.55, AY = 2.35, cream = std('#ece2d2', { roughness: .5 });
  add(new T.TorusGeometry(AR, .055, 10, 56, Math.PI), cream, 0, AY, AZ);
  for (const s of [-1, 1]) add(new T.CylinderGeometry(.055, .055, AY, 10), cream, s * AR, AY / 2, AZ);
  for (let i = 0; i < 70; i++) { const a = Math.PI * (.62 + Math.random() * .36); bloom(Math.cos(a) * AR, AY + Math.sin(a) * AR, AZ, .3) }
  for (let i = 0; i < 26; i++) bloom(AR + .05, .15 + Math.random() * .6, AZ, .35);

  const fl = new T.InstancedMesh(new T.SphereGeometry(1, 14, 10), std('#ffffff', { roughness: .7 }), flowers.length);
  flowers.forEach(([x, y, z, r, c], i) => {
    const leaf = c === '#4d6145';
    o.position.set(x, y, z); o.rotation.set(Math.random() * 3, Math.random() * 3, 0);
    leaf ? o.scale.set(r * 1.5, r * .45, r * .9) : o.scale.setScalar(r);
    o.updateMatrix(); fl.setMatrixAt(i, o.matrix); fl.setColorAt(i, new T.Color(c));
  });
  S.add(fl);

  // the couple's names hang in the arch once they have typed them; otherwise the studio's own
  let C = {}; try { C = JSON.parse(localStorage.getItem('aw-couple') || '{}') } catch (e) {}
  const named = C.a && C.b;
  const date = C.d && new Date(C.d + 'T12:00');
  const when = named && date && !isNaN(date) ? ' · ' + date.toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' }) : '';

  // gallery facade with a doorway; the doors swing inward as you arrive
  const WZ = -6.2, DW = 2.4, DH = 3.3, plaster = std('#d9d1c5', { roughness: .95 }), trim = std('#2a1714', { roughness: .6 });
  for (const s of [-1, 1]) add(box, plaster, s * (DW / 2 + 7), 4.5, WZ).scale.set(14, 9, .4);
  add(box, plaster, 0, DH + (9 - DH) / 2, WZ).scale.set(DW, 9 - DH, .4);
  for (const s of [-1, 1]) add(box, trim, s * (DW / 2 + .06), DH / 2, WZ + .21).scale.set(.12, DH + .12, .06);
  add(box, trim, 0, DH + .06, WZ + .21).scale.set(DW + .24, .12, .06);
  // the exhibition over the door is titled with the couple's names once they have typed them
  sign(named ? `${C.a} & ${C.b}` : 'Aisle & Wonder', { family: '"Instrument Serif",serif', color: '#3a1518', over: (named ? 'NOW SHOWING' + when : 'NOW SHOWING: TEN WEDDINGS').toUpperCase(), width: 5 }, 0, DH + 1.7, WZ + .21);
  add(box, std('#c3b7a6'), 0, 8.85, WZ + .1).scale.set(30, .35, .7);   // cornice
  for (const s of [-1, 1]) add(box, std('#a99c8a'), s * (DW / 2 + 7.15), .25, WZ + .05).scale.set(14, .5, .5); // plinth, open at the door
  for (const s of [-1, 1]) banner(s * 4.3, 4.6, WZ + .24);
  for (const s of [-1, 1]) { add(box, std('#c9a25c', { roughness: .3, metalness: .8 }), s * (DW / 2 + .75), 2.55, WZ + .25).scale.set(.12, .28, .1); glows.push([s * (DW / 2 + .75), 2.78, WZ + .35]) }

  const doorMat = std('#5e1a1f', { roughness: .55 }), panelMat = std('#6c2127', { roughness: .5 }), brass = std('#c9a25c', { roughness: .3, metalness: .8 });
  const doors = [-1, 1].map(s => {
    const g = new T.Group(); g.position.set(s * DW / 2, 0, WZ); S.add(g);
    add(box, doorMat, -s * DW / 4, DH / 2, 0, g).scale.set(DW / 2 - .02, DH, .07);
    add(box, panelMat, -s * DW / 4, .95, .05, g).scale.set(DW / 2 - .34, 1.2, .03);
    add(box, panelMat, -s * DW / 4, 2.4, .05, g).scale.set(DW / 2 - .34, 1.3, .03);
    add(box, brass, -s * (DW / 2 - .16), 1.55, .08, g).scale.set(.04, .34, .05);
    return g;
  });
  // beyond the doors: the same red as the title wall, so the walk ends exactly where the page begins
  add(new T.PlaneGeometry(14, 10), new T.MeshBasicMaterial({ color: '#7a1f26', fog: false, toneMapped: false }), 0, 4, -8.8);
  add(new T.PlaneGeometry(4, 3), std('#4a1217'), 0, .01, -7.6).rotation.x = -Math.PI / 2;
  const inside = new T.PointLight('#ffb0a0', 0, 8, 1.5); inside.position.set(0, 2, -7.4); S.add(inside);

  // string lights swagged across the aisle
  const wire = [];
  for (const z of [12.5, 9, 5.5, 2]) {
    let prev;
    for (let i = 0; i <= 18; i++) {
      const t = i / 18, p = [-4.4 + 8.8 * t, 3.95 - Math.sin(Math.PI * t) * .7, z];
      if (i && i < 18) glows.push(p);
      if (prev) wire.push(...prev, ...p);
      prev = p;
    }
    for (const s of [-1, 1]) add(new T.CylinderGeometry(.04, .05, 4.1, 6), trim, s * 4.4, 2.05, z);
  }
  const wg = new T.BufferGeometry(); wg.setAttribute('position', new T.Float32BufferAttribute(wire, 3));
  S.add(new T.LineSegments(wg, new T.LineBasicMaterial({ color: '#140d0d' })));

  const lan = new T.InstancedMesh(new T.CylinderGeometry(.07, .08, .18, 10), new T.MeshBasicMaterial({ color: '#ffd8a0' }), lanterns.length);
  lanterns.forEach(([x, y, z], i) => { o.rotation.set(0, 0, 0); o.scale.setScalar(1); o.position.set(x, y, z); o.updateMatrix(); lan.setMatrixAt(i, o.matrix) });
  S.add(lan);

  const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.Float32BufferAttribute(glows.flat(), 3));
  S.add(new T.Points(gg, new T.PointsMaterial({ map: glowTex(T), size: .55, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false })));

  // petals: some drifting down, some already lying along the runner
  const pet = new T.CircleGeometry(.034, 8), petMat = std('#ffffff', { side: T.DoubleSide, roughness: .7 });
  const PN = small ? 110 : 240, fall = new T.InstancedMesh(pet, petMat, PN), P = [];
  for (let i = 0; i < PN; i++) {
    P.push({ x: (Math.random() - .5) * 7, y: Math.random() * 5, z: -2.5 + Math.random() * 18.5, v: .22 + Math.random() * .3, ph: Math.random() * 6.3, sp: .6 + Math.random() * 1.6 });
    fall.setColorAt(i, new T.Color(pick(PETAL)));
  }
  S.add(fall);
  const lie = new T.InstancedMesh(pet, petMat, small ? 90 : 170);
  for (let i = 0; i < lie.count; i++) {
    const edge = Math.random() < .8 ? .45 + Math.random() * .4 : Math.random() * .4;
    o.position.set((Math.random() < .5 ? -1 : 1) * edge, .018, -5.5 + Math.random() * 20.5);
    o.rotation.set(-Math.PI / 2, 0, Math.random() * 6.3); o.scale.setScalar(1); o.updateMatrix();
    lie.setMatrixAt(i, o.matrix); lie.setColorAt(i, new T.Color(pick(PETAL)));
  }
  S.add(lie);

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

  // sizing
  const size = () => {
    const w = stage.clientWidth, h = stage.clientHeight;
    R.setSize(w, h, false); cam.aspect = w / h; cam.fov = w / h < .8 ? 72 : 55; cam.updateProjectionMatrix();
  };
  size(); addEventListener('resize', size);

  // scroll → progress through the walk
  const prog = () => { const r = sec.getBoundingClientRect(), span = r.height - innerHeight; return span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 1 };
  const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) };
  // arrive, hold on the names over the door, then go in: a fifth of the scroll covers only a few steps
  const walk = p => p < .4 ? p * 1.05 : p < .6 ? .42 + (p - .4) * .25 : .47 + (p - .6) * 1.325;
  let cur = walk(prog()), px = 0, pxT = 0, last = performance.now(), running = false, visible = true;
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') pxT = e.clientX / innerWidth * 2 - 1 }, { passive: true });

  const tick = now => {
    if (!visible) { running = false; return }
    const dt = Math.min(.1, (now - last) / 1000), t = now / 1000; last = now;
    const p = prog(), tgt = walk(p), k = 1 - Math.exp(-dt * 6);
    cur += (tgt - cur) * k; px += (pxT - px) * k;
    if (p > .98) done();

    const z = 15.5 - 23.2 * cur;
    cam.position.set(px * .3 * (1 - cur), 1.62 + Math.sin(z * 2.3) * .012, z);
    cam.lookAt(px * .2 * (1 - cur), 1.9, z - 8);

    const d = ss(.58, .84, cur);
    doors[0].rotation.y = d * 1.5; doors[1].rotation.y = -d * 1.5; inside.intensity = d * 8;

    for (let i = 0; i < PN; i++) {
      const p = P[i]; p.y -= p.v * dt; if (p.y < .03) p.y = 4.6 + Math.random();
      o.position.set(p.x + Math.sin(t * .7 + p.ph) * .35, p.y, p.z);
      o.scale.setScalar(o.position.distanceToSquared(cam.position) < 1.2 ? 0 : 1);
      o.rotation.set(t * p.sp + p.ph, t * p.sp * .7, p.ph); o.updateMatrix(); fall.setMatrixAt(i, o.matrix);
    }
    fall.instanceMatrix.needsUpdate = true;

    fade.style.opacity = ss(.86, .97, cur);
    hint.style.opacity = 1 - ss(.1, .16, p); // stays through the idle nudge so the link to scrolling is clear
    skip.style.opacity = 1 - ss(.84, .92, cur);
    skip.style.visibility = cur > .95 ? 'hidden' : '';

    R.render(S, cam);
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
  gr.addColorStop(0, '#0e0b19'); gr.addColorStop(.45, '#2a1a2b'); gr.addColorStop(.62, '#5c3433'); gr.addColorStop(1, '#3a2328');
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(255,244,230,${Math.random() * .6})`; g.fillRect(Math.random() * 1024, Math.random() * 220, 1, 1) }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
}

function glowTex(T) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,244,220,1)'); r.addColorStop(.14, 'rgba(255,214,150,.9)'); r.addColorStop(.42, 'rgba(255,176,96,.16)'); r.addColorStop(1, 'rgba(255,170,90,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  return new T.CanvasTexture(c);
}
