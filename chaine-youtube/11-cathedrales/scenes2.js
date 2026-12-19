'use strict';
/* scenes2.js (2/2) : le décor commun et les neuf cathédrales (Amiens → Paris). buildB() est appelée par buildScenes() de scenes.js. */
function site(cfg) {
  const sc = newScene({ shadowR: 215, ...(cfg.env || {}) }), c = cathedral(cfg.cath), d = c.userData.dims, R = cfg.R || 360, seed = cfg.seed || 3;
  sc.add(ground(R, cfg.grass || '#7ab652')); sc.add(box(d.WT + 34, 0.4, d.L + 76, cfg.plaza || '#d8cfb6', 0, 0.2, 12)); sc.add(c);
  const TLn = cfg.cath.transept ?? d.WT * 1.9, avoid = [[-d.WT / 2 - 14, -d.L / 2 - 26, d.WT / 2 + 14, d.L / 2 + 44], [-TLn / 2 - 14, d.tz - 20, TLn / 2 + 14, d.tz + 20]].concat(cfg.avoid || []);
  if (!cfg.noTown) sc.add(townGrid(0, 0, cfg.town ?? 230, avoid, seed, { step: 16, gap: 0.2 }));
  sc.add(treesAt(ring(cfg.trees ?? 220, 60, R - 25, avoid, seed + 1), seed));
  const cr = crowd(34, 0, d.L / 2 + 26, d.WT * 0.9, 34, seed); sc.add(cr);
  return { sc, c, d, crowd: cr };
}
function towerAt(x, z, w, h, o = {}) {
  const stone = o.stone || '#dccfae', g = new THREE.Group(); g.position.set(x, o.y || 0, z);
  g.add(texBox(w, h, w, o.kind || 'tower', stone, o.glass || '#35529a', 0, h / 2, 0, [1, h / 18, 1])); g.add(box(w + 1.6, 1.4, w + 1.6, tint(stone, -0.08), 0, h + 0.7, 0));
  if (o.spire) { g.add(pyramid(w * 0.62, o.spire, o.roof || '#6d7e9c', 0, h + 1.4, 0, o.sides || 4)); if (o.needle) g.add(cyl(0.12, 0.5, o.needle, o.roof || '#6d7e9c', 0, h + 1.4 + o.spire, 0, 6)); }
  else for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(pyramid(1.1, 5, tint(stone, 0.05), sx * w / 2, h + 1.4, sz * w / 2));
  return g;
}
function ghost(g, col = '#8fd0ff') { const m = new THREE.MeshStandardMaterial({ color: col, flatShading: true, transparent: true, opacity: 0.6, depthTest: false, depthWrite: false, roughness: 1 }); g.traverse(o => { if (o.isMesh) { o.material = m; o.castShadow = false; o.receiveShadow = false; o.renderOrder = 20; } }); return g; }
function flames(n, pts, seed = 5) {
  const r = rngf(seed), im = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 5), new THREE.MeshBasicMaterial({ color: '#ffffff' }), n), dm = new THREE.Object3D(), cols = ['#fff2a0', '#ffc02e', '#ff8a1c', '#ff5a1a'], c = new THREE.Color(), S = [];
  for (let i = 0; i < n; i++) { const p = pts[i % pts.length]; S.push([p[0] + (r() - 0.5) * 3, p[1], p[2] + (r() - 0.5) * 3, 0.8 + r() * 1.2, r() * 6.28]); im.setColorAt(i, c.set(cols[i % 4])); }
  im.userData.set = (tc, k = 1) => { for (let i = 0; i < n; i++) { const s = S[i], fl = 0.7 + 0.3 * Math.sin(tc * 15 + s[4] * 3 + i), h = s[3] * 5.5 * fl * k * clamp((tc - i * 0.006) / 0.4); dm.position.set(s[0], s[1] + h * 0.45, s[2]); dm.scale.set(Math.max(0.001, s[3] * 1.5 * fl * k), Math.max(0.001, h), Math.max(0.001, s[3] * 1.5 * fl * k)); dm.rotation.set(0, tc * 2 + i, Math.sin(tc * 9 + i) * 0.15); dm.updateMatrix(); im.setMatrixAt(i, dm.matrix); } im.instanceMatrix.needsUpdate = true; };
  im.userData.set(-1, 0); return im;
}
function ridgePts(L, Wn, H, RH, z0 = 0) { const a = []; for (let z = -L / 2 + 4; z < L / 2 - 3; z += 3.5) for (const x of [-4.5, -2, 0, 2, 4.5]) a.push([x, H + RH * (1 - Math.abs(x) / (Wn / 2 + 1.2)) - 0.4, z + z0]); return a; }
function lab3(s, x, y, z, fill, color = '#241503') { const [px, py] = PX(x, y, z); pill(s, px, py, { size: 32, fill, color, k: 1 }); }
function ox(col = '#7a5230', sc = 1) {
  const g = new THREE.Group(), b = M(col), h = M(tint(col, 0.35)); g.add(box(2.2, 2.2, 4.2, col, 0, 2.2, 0)); g.add(box(1.5, 1.5, 1.7, h, 0, 2.5, 2.7)); for (const s of [-1, 1]) { g.add(box(0.35, 1.0, 0.35, '#efe8d0', s * 0.9, 3.5, 3.2)); for (const z of [-1.4, 1.4]) g.add(box(0.55, 1.3, 0.55, tint(col, -0.2), s * 0.8, 0.65, z)); }
  g.scale.setScalar(sc); return g;
}
const hslope = (x, z, r0 = 62, r1 = 150, dh = 40) => { const r = Math.hypot(x, z); return r <= r0 ? 0 : -dh * clamp((r - r0) / (r1 - r0)); };
// ───────────────────────── les sites ─────────────────────────
const AM = lazy(() => {
  const s = site({ cath: { L: 112, W: 15, H: 42, roofH: 16, aisle: 7.5, transept: 70, transeptAt: -14, stone: '#e3d7b6', roof: '#56637e', towers: [{ h: 58, spire: 0 }, { h: 64, spire: 0 }] }, seed: 21, town: 235 });
  const nd = () => ghost(cathedral({ L: 62, W: 10, H: 30, roofH: 9, aisle: 5, transept: 44, transeptAt: -3, towers: [{ h: 56 }, { h: 56 }], stone: '#bfe3ff', glass: '#bfe3ff', roof: '#bfe3ff' }));
  s.g1 = nd(); s.g2 = nd(); s.sc.add(s.g1, s.g2); return s;
});
const LA = lazy(() => {
  const sc = newScene({ shadowR: 215 }), c = cathedral({ L: 88, W: 12, H: 24, roofH: 11, aisle: 6, transept: 58, transeptAt: -12, stone: '#ddd5c0', roof: '#6c7a8f', towers: [{ h: 50 }, { h: 50 }] }), d = c.userData.dims, R = 380;
  const g0 = ground(R, '#7ab652'); g0.position.y = -40; sc.add(g0); sc.add(cyl(62, 150, 40, '#62a845', 0, -40, 0, 28)); sc.add(box(d.WT + 16, 0.4, d.L + 30, '#d8cfb6', 0, 0.2, 4)); sc.add(c);
  sc.add(towerAt(-30, d.tz, 9, 36, { stone: '#ddd5c0' }), towerAt(30, d.tz, 9, 36, { stone: '#ddd5c0' })); sc.add(towerAt(0, d.tz, 10, 40, { stone: '#ddd5c0', spire: 14, roof: '#6c7a8f' }));
  const r = rngf(8), rects = []; for (let i = 0; i < 34; i++) { const a = r() * 6.28, dd = 68 + r() * 62, x = Math.cos(a) * dd, z = Math.sin(a) * dd; if (Math.abs(x) < 30 && Math.abs(z) < 62) continue; rects.push([x, z, 6 + r() * 3, 6 + r() * 3]); }
  sc.add(houses(rects, { seed: 9, y: (x, z) => hslope(x, z) })); const tp = ring(150, 70, 190, [[-40, -60, 40, 60]], 12, [2.6, 4.6]); sc.add(treesAt(tp, 13, { y: (x, z) => hslope(x, z) }));
  const oxs = []; c.userData.towers.forEach((tg, i) => { for (let q = 0; q < 2; q++) { const o = ox('#857a62', 2.6); o.position.set(tg.position.x + (q ? 1.6 : -1.6), 52.6, tg.position.z + (q ? 1 : -1)); o.rotation.y = i * 0.4 + q * 2.8 + 0.5; sc.add(o); oxs.push(o); } });
  const cart = new THREE.Group(); cart.scale.setScalar(2.2); const team = [ox('#7a5230', 1.7), ox('#8a6038', 1.7)]; team[0].position.set(-1.8, 0, 6); team[1].position.set(1.8, 0, 6); cart.add(team[0], team[1], box(6, 1, 9, '#8a6a42', 0, 2, -3), box(5.4, 4, 5.4, '#cfc8b6', 0, 4.6, -3), box(0.6, 3, 3, '#4a3a28', -3.2, 1.5, -5), box(0.6, 3, 3, '#4a3a28', 3.2, 1.5, -5), box(0.6, 3, 3, '#4a3a28', -3.2, 1.5, 0), box(0.6, 3, 3, '#4a3a28', 3.2, 1.5, 0)); sc.add(cart);
  const cr = crowd(26, 0, d.L / 2 + 14, 26, 20, 5); sc.add(cr);
  return { sc, c, d, oxs, cart, crowd: cr };
});
const ST = lazy(() => {
  const s = site({ cath: { L: 96, W: 14, H: 30, roofH: 12, aisle: 7, transept: 64, transeptAt: -10, stone: '#d99a84', roof: '#7a9d8a', glass: '#3a4f94', towerW: 16, towers: [null, { h: 92, w: 16, spire: 40, needle: 8.6, sides: 8, roof: '#7a9d8a' }] }, seed: 31, town: 235, plaza: '#cfc2a8' });
  return s;
});
const CH = lazy(() => {
  const s = site({ cath: { L: 100, W: 16, H: 36, roofH: 14, aisle: 8, transept: 72, transeptAt: -14, stone: '#cdc3a6', roof: '#8a5a2b', towers: [{ h: 64, spire: 34, w: 11, roof: '#9a8f78' }, { h: 70, spire: 34, needle: 5, w: 11, roof: '#9a8f78' }] }, seed: 41, town: 235 });
  s.fl = flames(150, ridgePts(100, 16, 36, 14).concat(ridgePts(72, 12, 34, 12).map(p => [p[2], p[1] - 3, p[0] - 14]))); s.sm = dust(70, 6, '#3b3633'); s.sc.add(s.fl, s.sm); s.roofMat = M('#8a5a2b'); s.sky = new THREE.Color('#79b7ee'); return s;
});
const BO = lazy(() => {
  const s = site({ cath: { L: 90, W: 15, H: 30, roofH: 12, aisle: 6, transept: 60, transeptAt: -10, stone: '#e1d3ad', roof: '#667791', towers: [] }, seed: 51, town: 235, avoid: [[50, -10, 94, 50]] });
  s.sc.add(towerAt(-31, s.d.tz, 8, 42, { stone: '#e1d3ad', spire: 24, roof: '#667791' }), towerAt(31, s.d.tz, 8, 42, { stone: '#e1d3ad', spire: 24, roof: '#667791' }));
  const pb = towerAt(72, 18, 14, 50, { stone: '#e8dab4', spire: 18, roof: '#7d8aa3', needle: 3 }); pb.add(box(1.6, 3, 1.6, '#e0b030', 0, 50 + 1.4 + 18 + 3.5, 0)); s.sc.add(pb); s.pb = pb;
  const bell = new THREE.Group(); bell.add(cyl(0.6, 3.2, 4.4, '#e8b83a', 0, -3.6, 0, 12), mesh(new THREE.SphereGeometry(0.7, 8, 6), M('#e8b83a'), 0, -3.9, 0), box(5, 0.6, 0.6, '#5a3d20', 0, 0.6, 0)); bell.position.set(72, 41, 26.2); s.sc.add(bell); s.bell = bell;
  s.rings = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.045, 6, 48), new THREE.MeshBasicMaterial({ color: '#ffcf4a', transparent: true, opacity: 0.9 })); m.rotation.x = Math.PI / 2; m.position.set(72, 1.2, 18); s.sc.add(m); return m; });
  s.shield = new THREE.Mesh(new THREE.SphereGeometry(78, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#4be07a', transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide })); s.shield.position.set(-4, 0, -4); s.sc.add(s.shield); return s;
});
const AL = lazy(() => {
  const sc = newScene({ shadowR: 215 }), bg = new THREE.Group(), L = 112, c = cathedral({ L, W: 19, H: 30, roofH: 9, aisle: 0, transept: 0, buttress: false, rose: false, kind: 'brick', stone: '#c4572f', glass: '#2a2f45', roof: '#a8432a', towers: [{ h: 78, w: 20, kind: 'brick', stone: '#b9502b' }, null], towerX: [0] }), d = c.userData.dims; bg.add(c);
  for (const sd of [-1, 1]) for (let i = 0; i < 8; i++) { const z = -L / 2 + 6 + i * (L - 12) / 7, t = new THREE.Group(); t.position.set(sd * 12.4, 0, z); t.add(cyl(3.5, 3.9, 31, '#b84e2a', 0, 0, 0, 10), pyramid(4.1, 6, '#a8432a', 0, 31, 0, 10)); bg.add(t); }
  sc.add(ground(360, '#7ab652')); sc.add(box(d.WT + 40, 0.4, d.L + 70, '#d8c3a0', 0, 0.2, 10)); sc.add(bg);
  const avoid = [[-24, -L / 2 - 26, 24, L / 2 + 40]]; sc.add(townGrid(0, 0, 235, avoid.concat([[-170, -300, -90, 300]]), 61, { step: 16, gap: 0.2 }));
  sc.add(box(52, 0.5, 700, '#4aa6dc', -130, 0.1, 0, { roughness: 0.5 }), box(70, 2, 10, '#b8a98a', -130, 2, 50), box(70, 3, 3, '#a89878', -130, 4.2, 48.5), box(70, 3, 3, '#a89878', -130, 4.2, 51.5));
  sc.add(treesAt(ring(200, 60, 330, avoid.concat([[-170, -300, -90, 300]]), 62), 63)); const cr = crowd(30, 0, L / 2 + 28, 40, 30, 6); sc.add(cr); return { sc, bg, c, d, crowd: cr };
});
const TO = lazy(() => {
  const sc = newScene({ shadowR: 215 }), A = cathedral({ L: 42, W: 18, H: 28, roofH: 9, aisle: 0, transept: 0, apse: false, kind: 'brick', stone: '#d77d5c', glass: '#2f3a63', roof: '#a8432a', towers: [] }), Bn = cathedral({ L: 56, W: 34, H: 34, roofH: 11, aisle: 0, transept: 0, rose: false, kind: 'brick', stone: '#d3735a', glass: '#2f3a63', roof: '#a8432a', towers: [] }), th = 0.17, piv = [0, 0, -21];
  const gB = new THREE.Group(); gB.position.set(...piv); gB.rotation.y = th; Bn.position.z = -28; gB.add(Bn);
  sc.add(ground(360, '#7ab652')); sc.add(box(110, 0.4, 330, '#d8c3a0', 0, 0.2, -10)); sc.add(A, gB);
  const avoid = [[-60, -150, 60, 80]]; sc.add(townGrid(0, 0, 235, avoid, 71, { step: 16, gap: 0.2 })); sc.add(treesAt(ring(200, 60, 330, avoid, 72), 73));
  const mkAxis = (c, z0, ang) => { const dx = -Math.sin(ang), dz = -Math.cos(ang), m = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.4, 1), new THREE.MeshBasicMaterial({ color: c })); m.position.set(piv[0], 44, piv[2]); m.userData.d = [dx, dz]; m.rotation.y = ang; sc.add(m); return m; };
  const ax1 = mkAxis('#ffd23f', 0, 0), ax2 = mkAxis('#ff5252', 0, th); const cr = crowd(24, 0, 45, 30, 20, 7); sc.add(cr); return { sc, A, Bn, gB, ax1, ax2, th, piv, crowd: cr };
});
const PA = lazy(() => {
  const s = site({ cath: { L: 100, W: 14, H: 33, roofH: 12, aisle: 11, transept: 48, transeptAt: -10, stone: '#dccfae', roof: '#7d8ea8', towers: [{ h: 66, spire: 0, w: 13 }, { h: 66, spire: 0, w: 13 }], crossSpire: { h: 44, needle: 8, color: '#7d8ea8' } }, seed: 81, town: 235, plaza: '#d3c9b0' });
  s.fl = flames(150, ridgePts(100, 14, 33, 12).concat([[0, 50, -10], [0, 60, -10], [0, 70, -10]])); s.sm = dust(70, 6, '#3b3633'); s.sc.add(s.fl, s.sm);
  const tr = new THREE.Group(); const OAK = M('#9a6a38'); for (let i = 0; i < 24; i++) { const z = -44 + i * 4, g = new THREE.Group(); g.add(between([-8.2, 33, z], [0, 45, z], 0.9, OAK), between([8.2, 33, z], [0, 45, z], 0.9, OAK), box(16.4, 0.9, 0.9, '#8a5a2b', 0, 33.4, z), between([-4, 33.4, z], [0, 45, z], 0.5, OAK), between([4, 33.4, z], [0, 45, z], 0.5, OAK)); tr.add(g); } s.sc.add(tr); s.tr = tr;
  const op = []; for (let i = 0; i < 16; i++) { const sd = i % 2 ? 1 : -1; op.push([sd * (34 + Math.floor(i / 2) * 9), 40 + (i % 3) * 6, 10]); } s.oaks = treesAt(op.map(p => [p[0], p[1], 9]), 8, { greens: ['#3f8a2c', '#4d9b34', '#35771f'] }); s.sc.add(s.oaks); s.oakPts = op; return s;
});
// ───────────────────────── mise en scène ─────────────────────────
function buildB() {
  const T = id => T0(id);
  // 3 · Amiens
  { const t0 = T('a1'), tP = wt('a2', 'Presque'), tY = wt('a2', 'tiendraient');
    scene('amiens', t0, { get: () => AM().sc, place: "Notre-Dame d'Amiens", idx: 1,
      cam(u, t, cam) { view(cam, K(t - t0, [[0, [0, 20, 0, 335, 24, -36]], [P.a2.t1 - t0 + 0.2, [0, 24, 0, 305, 29, -14]]])); },
      upd(u, t) { const s = AM(), d = s.d, drop = (t1, z) => { const k = eob(prog(t, t1, t1 + 0.55)), mv = eio(prog(t, wt('a2', 'Paris') + 0.05, tY + 0.3)); return [lerp(-8, 0, mv), (1 - k) * 160 + mv * 2, lerp(d.L / 2 + 70 - 0 * z, z, mv)]; };
        const a = drop(tP + 0.05, 26), b = drop(tP + 0.6, -26); s.g1.position.set(...a); s.g2.position.set(b[0] + 8, b[1], b[2]); s.g1.scale.setScalar(lerp(1, 0.9, 1)); s.g2.scale.setScalar(0.9); s.g1.visible = t > tP; s.g2.visible = t > tP + 0.5; s.crowd.userData.upd(u); },
      ui(u, t) { title(t < tP ? 'AMIENS' : 'PRESQUE ×2', t, t < tP ? t0 + 0.02 : tP); if (t < tP) wpill('LA PLUS VASTE', t, wt('a1', 'vaste') - 0.2, { y: 560, size: 46 }); else bars(t, tP + 0.2, 600, [{ label: 'AMIENS', value: '200 000 M³', frac: 1 }, { label: 'NOTRE-DAME DE PARIS', value: '≈ ½', frac: 0.52, color: '#8fd0ff' }], { w: 900 }); } });
    ev(tP + 0.05, 'pop'); ev(tP + 0.6, 'pop'); ev(tY, 'whoosh'); }
  // 4 · Laon
  { const t0 = T('l1'), tB = wt('l1', 'bœufs'), tH = wt('l2', 'hommage'), tPh = wt('l2', 'pierres');
    scene('laon', t0, { get: () => LA().sc, place: 'Notre-Dame de Laon', idx: 2,
      cam(u, t, cam) { view(cam, K(t - t0, [[0, [0, 34, 20, 300, 15, -34]], [P.l2.t1 - t0 + 0.2, [0, 38, 6, 270, 21, -70]]]), {}); },
      upd(u, t) { const s = LA(); s.oxs.forEach((o, i) => { const k = eob(prog(t, tB + 0.05 * i + 0.1, tB + 0.05 * i + 0.5)); o.scale.setScalar(Math.max(0.0001, 3.0 * k)); o.position.y = 52.6 + 3 * (1 - k); });
        const pos = q => { const r = lerp(140, 72, q), a = 1.95 + q * 0.12; return [Math.cos(a) * r, Math.sin(a) * r]; }, p = prog(t, tH - 0.1, tH + 3.4), [x, z] = pos(p), [x2, z2] = pos(Math.min(1, p + 0.01)); s.cart.position.set(x, hslope(x, z), z); s.cart.rotation.y = Math.atan2(x2 - x, z2 - z); s.cart.visible = p > 0 && p < 1; s.crowd.userData.upd(u); },
      ui(u, t) { title(t < tB ? 'LAON' : 'BŒUFS DE PIERRE', t, t < tB ? t0 + 0.02 : tB - 0.05); if (t > tH) wpill('UN HOMMAGE', t, tH, { y: 560, size: 48 }); } });
    ev(tB + 0.1, 'pop'); ev(tB + 0.15, 'pop'); ev(tB + 0.2, 'pop'); ev(tB + 0.25, 'pop'); }
  // 5 · plan bleu
  { const t0 = T('n1'), tN = wt('n2', 'descends');
    scene('plan', t0, { get: () => BLUE().sc,
      cam(u, t, cam) { view(cam, [0, 0, 0, 100, 40, 0]); },
      ui(u, t) { blueprint(t, t0); bpMap(t, t0 + 0.05); const kk = prog(t, t0 + 0.9, t0 + 1.5); const yN = bp(0, 49.0)[1]; X.save(); X.globalAlpha = kk; X.strokeStyle = '#ffd23f'; X.lineWidth = 8; X.setLineDash([26, 14]); X.beginPath(); X.moveTo(110, yN); X.lineTo(110 + 860 * kk, yN); X.stroke(); X.setLineDash([]); X.restore();
        title(t < tN - 0.4 ? 'MOITIÉ NORD' : 'PLUS TU DESCENDS', t, t < tN - 0.4 ? t0 + 0.05 : tN - 0.4, { size: t < tN - 0.4 ? 126 : 100 });
        const ak = prog(t, tN - 0.3, tN + 0.5); if (ak > 0) { X.save(); X.globalAlpha = clamp(ak * 3); const y0 = 700, y1 = y0 + 300 * eo(ak); X.strokeStyle = '#ff4d4d'; X.fillStyle = '#ff4d4d'; X.lineWidth = 26; X.lineCap = 'round'; X.beginPath(); X.moveTo(W - 120, y0); X.lineTo(W - 120, y1); X.stroke(); X.beginPath(); X.moveTo(W - 120 - 56, y1 - 4); X.lineTo(W - 120, y1 + 62); X.lineTo(W - 120 + 56, y1 - 4); X.closePath(); X.fill(); X.restore(); } } });
    ev(t0 + 0.4, 'stamp'); ev(t0 + 0.5, 'stamp'); ev(t0 + 0.6, 'stamp'); ev(tN, 'whoosh'); }
  // 6 · Strasbourg
  { const t0 = T('s1'), tH = wt('s1', 'haut'), tC = wt('s2', 'Pendant'), tY = wt('s2', 'ans');
    scene('strasbourg', t0, { get: () => ST().sc, place: 'Notre-Dame de Strasbourg', idx: 3,
      cam(u, t, cam) { view(cam, K(t - t0, [[0, [10, 72, 30, 205, 10, -28]], [tH - t0, [10, 78, 30, 232, 17, -36]], [P.s2.t1 - t0 + 0.2, [10, 80, 30, 250, 24, -62]]]), { fov: 42, shift: 130 }); },
      upd(u, t) { ST().crowd.userData.upd(u); },
      ui(u, t) { title(t < tC ? 'STRASBOURG' : '227 ANS', t, t < tC ? t0 + 0.02 : tC - 0.05, t < tC ? {} : { pal: ICE });
        if (t < tC) bars(t, wt('s1', 'flèche'), 600, [{ label: 'FLÈCHE', value: fmt(142 * eo(prog(t, wt('s1', 'flèche') + 0.2, wt('s1', 'flèche') + 1.7))) + ' M', frac: 1 }], { w: 780 });
        else { const n = Math.round(227 * eo(prog(t, tC + 0.1, tC + 1.2))); bars(t, tC, 600, [{ label: '1647 → ' + (1647 + n), value: n + ' ANS', frac: n / 227, color: '#7fd0ff' }], { w: 900 }); wpill('PLUS HAUT BÂTIMENT DU MONDE', t, tC + 0.5, { y: 790, size: 34 }); } } });
    ev(wt('s1', 'flèche') + 0.1, 'rise'); ev(tC + 0.1, 'tick'); ev(tY, 'stamp'); }
  // 7 · Chartres
  { const t0 = T('c1'), tB = wt('c1', 'brûlé'), tF = wt('c2', 'fer'), tCu = wt('c2', 'cuivre'), ROOF = new THREE.Color('#8a5a2b');
    scene('chartres', t0, { get: () => CH().sc, place: 'Notre-Dame de Chartres', idx: 4,
      cam(u, t, cam) { view(cam, K(t - t0, [[0, [0, 22, -6, 315, 21, -34]], [P.c2.t1 - t0 + 0.2, [0, 26, -6, 290, 27, -60]]]), shake(t, tB, 0.5, 0.6)); },
      upd(u, t) { const s = CH(), fire = prog(t, tB, tB + 0.5) * (1 - prog(t, tF - 0.5, tF)), sky = new THREE.Color('#79b7ee').lerp(new THREE.Color('#e08a50'), fire * 0.85);
        s.sc.background.copy(sky); s.sc.fog.color.copy(sky).lerp(new THREE.Color('#ffffff'), 0.3); s.fl.userData.set(t - tB, fire); s.sm.userData.set(t - tB, 0, 40, 0, 1.2 * prog(t, tB, tB + 0.4) * (1 - prog(t, tB + 1.3, tB + 2.3)));
        const col = t < tB ? '#8a5a2b' : t < tF ? '#2c2420' : t < tCu ? '#6b7683' : null; const m = s.roofMat; if (col) m.color.set(col); else m.color.set('#6b7683').lerp(new THREE.Color('#c8743a'), eo(prog(t, tCu, tCu + 0.5))).lerp(new THREE.Color('#4fb08f'), eio(prog(t, tCu + 0.9, tCu + 2.4)));
        s.crowd.userData.upd(u); },
      ui(u, t) { title(t < tB ? 'CHARTRES' : t < tF ? '1836' : t < tCu ? 'EN FER' : 'EN CUIVRE', t, t < tB ? t0 + 0.02 : t < tF ? tB - 0.05 : t < tCu ? tF - 0.05 : tCu - 0.05, t < tB ? {} : t < tF ? { pal: FIRE } : t < tCu ? { pal: ICE } : { pal: ['#ffe6c4', '#e39a5c', '#4fb08f'] });
        if (t < tB) wpill('CHARPENTE EN BOIS', t, wt('c1', 'charpente') - 0.1, { y: 560, size: 42, fill: '#c28a4a', border: '#5a3a14' }); else if (t < tF) wpill('1836 : INCENDIE', t, tB, { y: 560, fill: '#e0452e', color: '#fff', border: '#6a1408' }); else if (t < tCu) wpill('NOUVELLE CHARPENTE : FER', t, tF, { y: 560, size: 40, fill: '#b9c4d2', border: '#3a4756' }); else wpill('TOIT : CUIVRE', t, tCu, { y: 560, fill: '#e39a5c', border: '#6a3a12' }); } });
    ev(tB, 'fire'); ev(tF, 'build'); ev(tCu, 'stamp'); }
  // 8 · Bordeaux
  { const t0 = T('o1'), tC = wt('o2', 'cloches'), tN = wt('o2', 'menacent');
    scene('bordeaux', t0, { get: () => BO().sc, place: 'Cathédrale Saint-André', idx: 5,
      cam(u, t, cam) { view(cam, K(t - t0, [[0, [22, 24, 6, 330, 23, -28]], [P.o2.t1 - t0 + 0.2, [22, 26, 6, 315, 28, -52]]])); },
      upd(u, t) { const s = BO(), a = prog(t, tC - 0.2, 99), sw = Math.sin(t * 9) * 0.5 * a; s.bell.rotation.z = sw; s.pb.rotation.z = Math.sin(t * 18) * 0.004 * a;
        s.rings.forEach((r, i) => { const q = a > 0 ? ((t - tC + 0.2) * 0.55 + i / 3) % 1 : 1, rad = 6 + q * 70; r.scale.set(rad, rad, rad); r.material.opacity = q >= 1 ? 0 : 0.9 * (1 - q) * Math.min(1, (t - tC + 0.2) * 4); r.visible = q < 1; });
        const sk = eob(prog(t, tN - 0.1, tN + 0.4)); s.shield.scale.setScalar(Math.max(0.001, sk)); s.shield.visible = sk > 0.01; s.crowd.userData.upd(u); },
      ui(u, t) { title(t < tC ? 'BORDEAUX' : 'AU CALME', t, t < tC ? t0 + 0.02 : tC - 0.05, t < tC ? {} : { pal: MINT }); if (t < tC) wpill('CLOCHER À PART', t, wt('o1', 'clocher') - 0.1, { y: 560, size: 46 }); else if (t < tN) wpill('VIBRATIONS', t, tC, { y: 560, fill: '#ffcf4a' }); else wpill('AU CALME ✓', t, tN, { y: 560, fill: '#58c06a', border: '#1d5a2a' }); } });
    ev(tC, 'bell'); ev(tC + 0.7, 'bell'); ev(tC + 1.4, 'bell'); ev(tN, 'stamp'); }
  // 9 · Albi
  { const t0 = T('u1'), tF = wt('u1', 'forteresse'), tM = wt('u2', 'plus');
    scene('albi', t0, { get: () => AL().sc, place: "Sainte-Cécile d'Albi", idx: 6,
      cam(u, t, cam) { view(cam, K(t - t0, [[0, [0, 26, 0, 360, 22, -52]], [P.u2.t1 - t0 + 0.2, [0, 30, 0, 330, 28, -20]]])); },
      upd(u, t) { const s = AL(), k = eob(prog(t, t0 + 0.05, t0 + 2.3)); s.bg.scale.y = 0.03 + 0.97 * k; s.crowd.userData.upd(u); },
      ui(u, t) { title(t < tF ? 'ALBI' : 'EN BRIQUE', t, t < tF ? t0 + 0.02 : tF - 0.05, t < tF ? {} : { pal: ['#ffd9b0', '#ff8f4a', '#b8431a'] }); if (t >= tF - 0.1 && t < tM) wpill('FORTERESSE', t, tF, { y: 560, fill: '#e8794a', color: '#2a0f05', border: '#6a2a10' }); else if (t >= tM) wpill('LA PLUS GRANDE EN BRIQUE', t, tM, { y: 560, size: 38 }); } });
    ev(t0 + 0.2, 'build'); ev(tM, 'stamp'); }
  // 10 · Toulouse
  { const t0 = T('t1'), tA = wt('t1', 'alignés'), tD = wt('t2', 'deux');
    scene('toulouse', t0, { get: () => TO().sc, place: 'Saint-Étienne de Toulouse', idx: 7,
      cam(u, t, cam) { view(cam, K(t - t0, [[0, [0, 8, -14, 330, 40, -34]], [tA - t0 + 0.2, [0, 0, -16, 360, 74, -14]], [P.t2.t1 - t0 + 0.2, [0, 0, -22, 380, 82, 8]]]), { shift: 160 }); },
      upd(u, t) { const s = TO(), kk = eo(prog(t, tA - 0.1, tA + 0.8)); [s.ax1, s.ax2].forEach(a => { const L = 2 * 150 * kk; a.scale.z = Math.max(0.001, L); a.position.set(s.piv[0], 44, s.piv[2]); a.visible = kk > 0; }); s.crowd.userData.upd(u); },
      ui(u, t) { title(t < tA ? 'TOULOUSE' : t < tD ? 'PAS ALIGNÉS' : 'DEUX AXES', t, t < tA ? t0 + 0.02 : t < tD ? tA - 0.05 : tD - 0.05); const s = TO();
        if (t > tA + 0.6) { lab3('NEF', 0, 50, 12, '#ffd23f'); lab3('CHŒUR', -4.7, 50, -50, '#ff6b6b', '#fff'); } if (t > wt('t2', 'chantiers')) wpill('2 CHANTIERS', t, wt('t2', 'chantiers'), { y: 560, size: 44 }); } });
    ev(tA, 'whoosh'); ev(tA + 0.5, 'stamp'); ev(wt('t2', 'chantiers'), 'stamp'); }
  // 11 · Paris
  { const t0 = T('p1'), tN = wt('p1', 'Notre-Dame'), tCh = wt('p2', 'chênes'), tAns = wt('p2', 'cinq');
    scene('paris', t0, { get: () => PA().sc, place: 'Notre-Dame de Paris', idx: 8,
      cam(u, t, cam) { view(cam, K(t - t0, [[0, [0, 30, 0, 330, 23, -30]], [P.p2.t1 - t0 + 0.2, [0, 36, 0, 315, 29, -8]]]), shake(t, tN + 0.7, 0.9, 0.7)); },
      upd(u, t) { const s = PA(), fire = prog(t, tN, tN + 0.4) * (1 - prog(t, tCh - 0.3, tCh + 0.2)), gone = t > tN + 0.8 && t < tAns + 0.2, roof = s.c.userData.roof, cs = s.c.userData.cross;
        s.fl.userData.set(t - tN, fire); s.sm.userData.set(t - tN, 0, 40, 0, 1.1 * prog(t, tN, tN + 0.4) * (1 - prog(t, tN + 1.3, tN + 2.3)));
        const rk = t < tN + 0.8 ? 1 : t < tAns + 0.2 ? 0.001 : eob(prog(t, tAns + 0.2, tAns + 1.2)); roof.visible = rk > 0.01; roof.scale.y = Math.max(0.001, rk); cs.scale.y = Math.max(0.001, rk); cs.visible = rk > 0.01;
        s.tr.visible = gone && t > tCh; s.tr.children.forEach((g, i) => { const k = eo(prog(t, tCh + i * 0.045, tCh + i * 0.045 + 0.4)); g.position.y = (1 - k) * 45; g.visible = k > 0.01; });
        const ok = prog(t, tCh - 0.1, tCh + 0.6); s.oaks.scale.setScalar(Math.max(0.001, eob(ok))); s.oaks.visible = ok > 0 && t < tAns + 1.2; s.crowd.userData.upd(u); },
      ui(u, t) { title(t < tN ? 'PARIS' : t < tCh ? '2019' : t < tAns ? 'CHÊNES' : '5 ANS', t, t < tN ? t0 + 0.02 : t < tCh ? tN - 0.05 : t < tAns ? tCh - 0.05 : tAns - 0.05, t < tN ? {} : t < tCh ? { pal: FIRE } : t < tAns ? { pal: MINT } : {});
        if (t >= tN && t < tCh) wpill('15 AVRIL 2019', t, tN + 0.2, { y: 560, fill: '#e0452e', color: '#fff', border: '#6a1408' }); else if (t >= tCh && t < tAns) wpill('PLUS DE ' + fmt(1000 * eo(prog(t, tCh + 0.1, tCh + 1.2))) + ' CHÊNES', t, tCh, { y: 560, size: 42, fill: '#8fd070', border: '#2a5a1a' });
        else if (t >= tAns) bars(t, tAns, 610, [{ label: '2019 → ' + Math.round(2019 + 5 * eo(prog(t, tAns + 0.1, tAns + 1.4))), value: '5 ANS', frac: eo(prog(t, tAns + 0.1, tAns + 1.4)), color: '#ffc83d' }], { w: 820 }); } });
    ev(tN, 'fire'); ev(tCh, 'build'); ev(tAns, 'stamp'); ev(tAns + 0.2, 'rise'); }
}
