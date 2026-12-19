'use strict';
/* scenes.js (1/2) : utilitaires de caméra et de widgets, carte de France 3D, Beauvais, carte du plan, fin et boucle. Les neuf autres cathédrales : scenes2.js */
const lazy = fn => { let v; return () => v || (v = fn()); };
const K = (u, keys) => {                                                        // images clés [[t, [valeurs]]] : lissage entre deux clés
  if (u <= keys[0][0]) return keys[0][1].slice();
  for (let i = 1; i < keys.length; i++) if (u <= keys[i][0]) { const [a, A] = keys[i - 1], [b, B] = keys[i], k = sm(prog(u, a, b)); return A.map((x, j) => lerp(x, B[j], k)); }
  return keys[keys.length - 1][1].slice();
};
function view(cam, p, o = {}) {                                                   // p = [cible x, y, z, distance, hauteur °, azimut °]
  const [tx, ty, tz, d, el, az] = p, e = el * DEG, a = az * DEG;
  cam.fov = o.fov ?? 38; cam.position.set(tx + d * Math.cos(e) * Math.sin(a) + (o.sx || 0), ty + d * Math.sin(e) + (o.sy || 0), tz + d * Math.cos(e) * Math.cos(a) + (o.sz || 0));
  cam.up.set(0, 1, 0); cam.lookAt(tx, ty, tz); cam.setViewOffset(W, H, 0, o.shift ?? 190, W, H); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
}
const shake = (t, ...L) => { let a = 0; for (let i = 0; i < L.length; i += 3) { const k = prog(t, L[i], L[i] + (L[i + 2] ?? 0.7)); if (k > 0 && k < 1) a += L[i + 1] * (1 - k) * (1 - k); } return { sx: Math.sin(t * 61) * a, sy: Math.sin(t * 47 + 1) * a, sz: Math.sin(t * 53 + 2) * a }; };
const PX = (x, y, z) => { const v = new THREE.Vector3(x, y, z).project(CAM); return [(v.x * 0.5 + 0.5) * W, (1 - (v.y * 0.5 + 0.5)) * H]; };
const T0 = id => Math.max(0, P[id].t0 - 0.05);
// ───────────────────────── widgets 2D ─────────────────────────
function wpill(s, t, t0, o = {}) { const k = eob(prog(t, t0, t0 + 0.25)); if (k <= 0.01) return; pill(s, o.x ?? W / 2, o.y ?? 560, { size: o.size || 44, fill: o.fill, color: o.color, border: o.border, k }); }
function bars(t, t0, y, rows, o = {}) {                                           // carte sombre avec une ou deux jauges qui se remplissent
  const k = eob(prog(t, t0, t0 + 0.25)); if (k <= 0.01) return; const w = o.w || 880, h = 96 + rows.length * 84; card(W / 2, y, w, h, k);
  X.save(); X.globalAlpha *= clamp(k * 3); const x0 = W / 2 - w / 2 + 44, bw = w - 88;
  rows.forEach((r, i) => bar(x0, y - h / 2 + 100 + i * 84, bw, 30, clamp(r.frac) * eo(prog(t, t0 + 0.2 + i * 0.15, t0 + 1.1 + i * 0.15)), r.color || '#ffc83d', r.label, r.value)); X.restore();
}
const fmt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f');
function flash(t, a, b, up) { const k = up ? prog(t, a, b) : 1 - prog(t, a, b); if (k > 0.001) { X.save(); X.globalAlpha = 0.9 * k; X.fillStyle = '#fff'; X.fillRect(0, 0, W, H); X.restore(); } }
function badge(n, x, y, k, on = true, sx = x, sy = y + 78) {                        // pastille numérotée au-dessus d'un site, avec sa tige vers le site (sx, sy)
  if (k <= 0.01) return; X.save(); X.strokeStyle = 'rgba(20,20,26,0.8)'; X.lineWidth = 5; X.beginPath(); X.moveTo(x, y + 30 * k); X.lineTo(lerp(x, sx, k), lerp(y + 30, sy, k)); X.stroke(); X.translate(x, y); X.scale(k, k);
  X.shadowColor = 'rgba(0,0,0,0.45)'; X.shadowBlur = 12; X.shadowOffsetY = 5; disc(0, 0, 34, on ? '#f6c63c' : '#8c8f98'); X.shadowColor = 'transparent'; X.lineWidth = 4; X.strokeStyle = '#6b4600'; X.beginPath(); X.arc(0, 0, 34, 0, 7); X.stroke(); txt(String(n), 0, 14, 40, '#241503'); X.restore();
}
// ───────────────────────── carte de France ─────────────────────────
const FR = [[2.37, 51.03], [3.1, 50.78], [4.2, 50.3], [4.85, 50.15], [4.85, 49.8], [5.8, 49.5], [6.4, 49.45], [8.2, 48.98], [7.8, 48.3], [7.6, 47.6], [7.0, 47.4], [6.1, 46.3], [6.9, 45.9], [7.1, 45.2], [6.9, 44.4], [7.5, 43.78], [6.95, 43.55], [5.95, 43.1], [5.35, 43.28], [4.6, 43.4], [3.7, 43.4], [3.1, 43.1], [3.17, 42.43], [1.7, 42.5], [0.7, 42.8], [-0.5, 42.9], [-1.4, 43.05], [-1.78, 43.37], [-1.4, 44.0], [-1.25, 44.65], [-1.15, 45.6], [-1.15, 46.15], [-1.8, 46.5], [-2.2, 47.0], [-2.2, 47.28], [-3.1, 47.5], [-3.4, 47.7], [-4.3, 47.85], [-4.7, 48.05], [-4.75, 48.4], [-4.4, 48.7], [-3.4, 48.85], [-2.7, 48.55], [-2.0, 48.65], [-1.6, 48.85], [-1.65, 49.65], [-1.3, 49.55], [-1.15, 49.35], [-0.2, 49.3], [0.2, 49.45], [1.1, 49.95], [1.55, 50.2], [1.6, 50.75], [1.85, 50.95]];
const CITY = [['Beauvais', 2.08, 49.43], ['Amiens', 2.30, 49.89], ['Laon', 3.62, 49.56], ['Strasbourg', 7.75, 48.58], ['Chartres', 1.49, 48.45], ['Bordeaux', -0.57, 44.84], ['Albi', 2.14, 43.93], ['Toulouse', 1.44, 43.60], ['Paris', 2.35, 48.85]];
const mx = lon => (lon - 2.5) * 76.5, mz = lat => -(lat - 46.6) * 111, MY = 7;
const inFR = (x, z) => { let c = false; for (let i = 0, j = FR.length - 1; i < FR.length; j = i++) { const xi = mx(FR[i][0]), zi = mz(FR[i][1]), xj = mx(FR[j][0]), zj = mz(FR[j][1]); if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
const PIN = CITY.map(c => [mx(c[1]), MY, mz(c[2])]);
function iconCath() {                                                             // petite cathédrale-jouet pour la carte
  const g = new THREE.Group(), st = '#efe3c6', ro = '#6f7f99';
  g.add(cyl(30, 32, 2.5, '#f2c230', 0, 0, 0, 20)); g.add(box(14, 13, 40, st, 0, 8.7, 0)); g.add(prism(15.5, 9, 41, ro, 0, 15.2, 0)); g.add(box(38, 11, 12, st, 0, 8, -4)); const tr = prism(13.5, 7, 39, ro, 0, 13.5, -4); tr.rotation.y = Math.PI / 2; g.add(tr);
  for (const sx of [-1, 1]) { g.add(box(7, 26, 7, st, sx * 5.5, 15.5, 18)); g.add(pyramid(5.5, 11, ro, sx * 5.5, 28.5, 18)); } g.scale.setScalar(3.1); return g;
}
const mapScene = lazy(() => {
  const sc = newScene({ sky: '#8fd3ff', fog: '#cfeaff', fogN: 5000, fogF: 14000, sun: [-900, 1500, 700], shadowR: 640, shadowFar: 3600, sunI: 1.15, target: [0, 0, 0], hemiI: 0.9 });
  sc.add(box(9000, 2, 9000, '#4aa6dc', 0, -9, 0, { roughness: 0.55 }));
  const sh = new THREE.Shape(); FR.forEach(([lo, la], i) => { const x = mx(lo), y = (la - 46.6) * 111; if (i) sh.lineTo(x, y); else sh.moveTo(x, y); }); sh.closePath();
  const land = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 16, bevelEnabled: true, bevelSize: 6, bevelThickness: 3, bevelSegments: 1, curveSegments: 1 }), [M('#86c45a'), M('#a87848')]);
  land.rotation.x = -Math.PI / 2; land.position.y = -12; land.receiveShadow = true; land.castShadow = true; sc.add(land);
  const rg = rngf(41), mts = []; const chain = (a, b, n, hs) => { for (let i = 0; i < n; i++) { const k = i / (n - 1), x = lerp(mx(a[0]), mx(b[0]), k) + (rg() - 0.5) * 30, z = lerp(mz(a[1]), mz(b[1]), k) + (rg() - 0.5) * 30; if (inFR(x, z) || true) mts.push([x, z, hs * (0.6 + rg() * 0.6)]); } };
  chain([6.6, 46.0], [7.0, 44.4], 9, 70); chain([-1.2, 43.0], [2.9, 42.6], 9, 60); chain([2.2, 45.7], [3.4, 44.6], 5, 34); chain([6.9, 48.4], [7.0, 47.7], 3, 26); chain([5.9, 47.0], [6.0, 46.4], 3, 28);
  const cones = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 5), M('#9aa1ab'), mts.length), caps = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 5), M('#f4f7fb'), mts.length), dm = new THREE.Object3D();
  mts.forEach(([x, z, h], i) => { dm.position.set(x, MY + h / 2 - 2, z); dm.scale.set(h * 0.62, h, h * 0.62); dm.rotation.set(0, i, 0); dm.updateMatrix(); cones.setMatrixAt(i, dm.matrix); dm.position.y = MY + h * 0.78; dm.scale.set(h * 0.2, h * 0.34, h * 0.2); dm.updateMatrix(); caps.setMatrixAt(i, dm.matrix); });
  cones.castShadow = caps.castShadow = true; sc.add(cones, caps);
  const tp = []; let guard = 0; while (tp.length < 300 && guard++ < 6000) { const x = (rg() - 0.5) * 1100, z = (rg() - 0.5) * 1150; if (inFR(x, z) && !mts.some(m => Math.hypot(m[0] - x, m[1] - z) < m[2] * 0.7)) tp.push([x, z, 5 + rg() * 4]); }
  sc.add(treesAt(tp, 17, { y: () => MY - 2 }));
  const hg = new THREE.Group(); hg.scale.setScalar(5); const rects = []; PIN.forEach(p => { for (let i = 0; i < 9; i++) { const a = rg() * 6.28, d = 45 + rg() * 60, x = p[0] + Math.cos(a) * d, z = p[2] + Math.sin(a) * d; if (inFR(x, z)) rects.push([x / 5, z / 5, 3 + rg() * 2, 3 + rg() * 2]); } });
  hg.add(houses(rects, { seed: 4, y: () => (MY - 2) / 5 })); sc.add(hg);
  const icons = PIN.map(p => { const ic = iconCath(); ic.position.set(p[0], p[1] - 2, p[2]); ic.rotation.y = 0.35; sc.add(ic); return ic; });
  return { sc, icons };
});
// 'tp' = temps d'apparition de chaque épingle (1 = Beauvais, déjà là)
const BOFF = [[-70, -4], [-12, -58], [58, -34], [8, 8], [-62, 44], [0, 0], [0, 0], [0, 0], [62, 36]];
const pinPop = i => i === 0 ? -1 : wt('b3', 'il') + 0.05 + (i - 1) * 0.27;
function mapCam(cam, p, o = {}) { view(cam, p, { fov: 24, shift: 120, ...o }); }
function mapUpd(m, t, all) { m.icons.forEach((ic, i) => { const k = all ? 1 : eob(prog(t, pinPop(i), pinPop(i) + 0.35)); ic.scale.setScalar(Math.max(0.0001, 3.1 * k)); ic.position.y = MY - 2 + (all ? 0 : (1 - k) * 90); }); }
function mapBadges(t, all, pulse) { PIN.forEach((p, i) => { const k = all ? 1 : eob(prog(t, pinPop(i) + 0.05, pinPop(i) + 0.4)), [x, y] = PX(p[0], p[1] + 30, p[2]); const pu = pulse ? 1 + 0.12 * Math.max(0, Math.sin(t * 5 - i * 0.7)) : 1; badge(i + 1, x + BOFF[i][0], y - 100 + BOFF[i][1], k * pu, true, x, y); }); }
// ───────────────────────── Beauvais ─────────────────────────
const BV = lazy(() => {
  const s = site({ cath: { L: 64, W: 15, H: 46, roofH: 15, aisle: 6, transept: 62, transeptAt: -6, stone: '#e0d3b2', roof: '#6f7f99', kind: 'gothic', towers: [] }, seed: 11, town: 230 });
  const tz = s.d.tz, w = 17, tg = new THREE.Group(); tg.position.set(0, 0, tz);
  tg.add(texBox(w, 100, w, 'tower', '#dccfae', '#35529a', 0, 50, 0, [1, 100 / 18, 1])); tg.add(box(w + 2, 1.6, w + 2, tint('#dccfae', -0.08), 0, 100.8, 0)); tg.add(pyramid(w * 0.62, 46, '#6f7f99', 0, 101.6, 0, 4)); tg.add(cyl(0.15, 0.6, 5.4, '#6f7f99', 0, 147.6, 0, 6));
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) tg.add(pyramid(1.4, 6, tint('#dccfae', 0.05), sx * (w / 2), 101.6, sz * (w / 2)));
  s.sc.add(tg); s.tg = tg; const H = 46, RH = 15;
  s.vc = chunks(130, '#d8cbaa', [-7, H * 0.5, -32, 7, H + RH, 26], 21, { vx: 12, vz: 8, s: 2.6 }); s.tc = chunks(170, '#d0c3a2', [-8, 25, tz - 8, 8, 125, tz + 8], 22, { vx: 34, vz: 34, s: 4.2 }); s.d1 = dust(60, 4); s.d2 = dust(80, 6);
  s.sc.add(s.vc, s.tc, s.d1, s.d2); s.tz = tz; s.H = H; return s;
});
const BVK = () => { const tR = wt('b2', 'tour'); return [[0, [0, 28, -2, 275, 23, -34]], [tR, [4, 30, -2, 262, 21, -38]], [tR + 1.8, [0, 70, -4, 345, 19, -46]], [P.b3.t0, [0, 68, -4, 355, 19, -52]]]; };
function bvUpd(s, t) {                                                           // t = temps de l'histoire (0 pour l'arrivée de la boucle)
  const tE = wt('b1', 'effondrée'), tP = wt('b2', 'Puis'), tR = wt('b2', 'tour'), tF = wt('b2', '1573'), nave = s.c.userData.nave, roof = s.c.userData.roof, H = s.H;
  const f = t < tE ? 1 : t < tP ? 1 - 0.45 * eo(prog(t, tE, tE + 0.45)) : 0.55 + 0.45 * eio(prog(t, tP, tP + 1.4));
  nave.scale.y = H * f; nave.position.y = H * f / 2; roof.position.y = H * f; roof.scale.y = lerp(0.1, 1, clamp((f - 0.55) / 0.45)); roof.visible = f > 0.56;
  s.vc.userData.set(t - tE); s.d1.userData.set(t - tE, 0, H * 0.5, -4, 1);
  const rise = eo(prog(t, tR, tR + 1.7)), fall = prog(t, tF, tF + 0.95);
  s.tg.visible = t > tR && fall < 1; s.tg.scale.y = Math.max(0.001, rise * (1 - fall * fall)); s.tg.rotation.x = -0.32 * sm(fall); s.tg.position.z = s.tz - 10 * sm(fall);
  s.tc.userData.set(t - tF); s.d2.userData.set(t - tF, 0, 20, s.tz - 4, 1.6);
  s.crowd.userData.upd(Math.max(0, t));
}
// ───────────────────────── plan bleu (2D) ─────────────────────────
const BLUE = lazy(() => { const sc = new THREE.Scene(); sc.background = new THREE.Color('#0f2f66'); return { sc }; });
function blueprint(t, t0, o = {}) {
  const k = prog(t, t0, t0 + 0.25); X.save(); X.globalAlpha = k; const g = X.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#12397a'); g.addColorStop(1, '#0b2557'); X.fillStyle = g; X.fillRect(0, 0, W, H);
  X.strokeStyle = 'rgba(160,200,255,0.12)'; X.lineWidth = 2; for (let x = 0; x <= W; x += 60) { X.beginPath(); X.moveTo(x, 0); X.lineTo(x, H); X.stroke(); } for (let y = 0; y <= H; y += 60) { X.beginPath(); X.moveTo(0, y); X.lineTo(W, y); X.stroke(); }
  X.restore();
}
const BPO = [[-50, 18], [10, -38], [64, -6], [0, 0], [-58, 36], [0, 0], [0, 0], [0, 0], [52, 30]];
const bp = (lon, lat) => [W / 2 + (lon - 2.5) * 74, 750 - (lat - 46.6) * 108];
function bpMap(t, t0, o) {                                                       // le contour de la France, les sites cochés ou interrogés, la ligne nord / sud
  X.save(); const k = prog(t, t0, t0 + 0.45); X.globalAlpha = k; X.lineJoin = 'round';
  X.beginPath(); FR.forEach(([lo, la], i) => { const [x, y] = bp(lo, la); if (i) X.lineTo(x, y); else X.moveTo(x, y); }); X.closePath(); X.fillStyle = 'rgba(70,130,220,0.22)'; X.fill(); X.lineWidth = 7; X.strokeStyle = '#8fc2ff'; X.stroke();
  X.setLineDash([2, 14]); X.lineWidth = 3; X.strokeStyle = 'rgba(180,215,255,0.55)'; for (let i = 1; i < 5; i++) { X.beginPath(); X.moveTo(W / 2 - 430 + i * 160, 300); X.lineTo(W / 2 - 430 + i * 160, 1180); X.stroke(); } X.setLineDash([]);
  CITY.forEach((c, i) => { const [bx, by] = bp(c[1], c[2]), x = bx + BPO[i][0], y = by + BPO[i][1], done = i < 3, ck = eob(prog(t, t0 + 0.3 + i * 0.1, t0 + 0.7 + i * 0.1)); if (ck <= 0.01) return;
    X.save(); X.translate(x, y); X.scale(ck, ck); X.shadowColor = 'rgba(0,0,0,0.4)'; X.shadowBlur = 10; rrect(-34, -34, 68, 68, 12); X.fillStyle = done ? '#1f9d55' : 'rgba(15,40,90,0.95)'; X.fill(); X.shadowColor = 'transparent'; X.lineWidth = 4; X.strokeStyle = done ? '#9af0b8' : '#9ec9ff'; X.stroke();
    if (done) { X.lineWidth = 9; X.lineCap = 'round'; X.strokeStyle = '#fff'; X.beginPath(); X.moveTo(-15, 2); X.lineTo(-4, 14); X.lineTo(17, -14); X.stroke(); } else txt('?', 0, 17, 50, '#ffd54a'); X.restore(); });
  X.restore();
}
// ───────────────────────── construction ─────────────────────────
function buildScenes() {
  const tE = wt('b1', 'effondrée'), tP = wt('b2', 'Puis'), tR = wt('b2', 'tour'), tF = wt('b2', '1573'), B3 = T0('b3');
  // 1 · Beauvais : accroche
  scene('beauvais', 0, { get: () => BV().sc, place: 'Cathédrale Saint-Pierre', idx: 0, noEnter: true,
    cam(u, t, cam) { view(cam, K(t, BVK()), { ...shake(t, tE, 0.9, 0.8, tF, 2.2, 1.4) }); },
    upd(u, t) { bvUpd(BV(), t); },
    ui(u, t) {
      if (t < tE - 0.05) title('BEAUVAIS', t, -1); else if (t < tR - 0.05) title('1284', t, tE - 0.05); else if (t < tF - 0.05) title('153 M', t, tR - 0.05); else title('1573', t, tF - 0.05, { pal: FIRE });
      if (t < tE) wpill('VOÛTE : 48,5 M', t, -1, { y: 540 }); else if (t < tP) wpill('1284 : EFFONDRÉE', t, tE, { y: 540, fill: '#e0452e', color: '#fff', border: '#6a1408' }); else if (t < tR) wpill('RECONSTRUITE', t, tP, { y: 540, fill: '#58c06a', border: '#1d5a2a' });
      else if (t < tF) bars(t, tR, 590, [{ label: 'TOUR', value: fmt(153 * eo(prog(t, tR, tR + 1.7))) + ' M', frac: 1, color: '#ffc83d' }], { w: 760 }); else wpill('1573 : EFFONDRÉE', t, tF, { y: 540, fill: '#e0452e', color: '#fff', border: '#6a1408' });
    } });
  ev(tE, 'crash'); ev(tP + 0.1, 'build'); ev(tR, 'rise'); ev(tF, 'crash2'); ev(tE + 0.25, 'tick'); ev(tR + 0.3, 'tick'); ev(tF + 0.25, 'tick');
  // 2 · la carte de France
  scene('carte', B3, { get: () => mapScene().sc,
    cam(u, t, cam) { mapCam(cam, K(t - B3, [[0, [0, 0, 20, 4600, 56, 14]], [P.b3.t1 - B3 + 0.2, [0, 0, 20, 3900, 50, -6]]])); },
    upd(u, t) { mapUpd(mapScene(), t, false); },
    ui(u, t) { title(t < wt('b3', 'autres') ? 'EN FRANCE' : '8 AUTRES', t, B3 + 0.02, t < wt('b3', 'autres') ? {} : { pal: GOLD }); mapBadges(t, false, false); } });
  for (let i = 1; i < 9; i++) ev(pinPop(i), 'pop', i);
  buildB();
  // 11 · fin : la carte pour le vote
  const Q = T0('q1'), BH = P.b1h.t0, dive = BH + 0.9;
  scene('fin', Q, { get: () => mapScene().sc,
    cam(u, t, cam) { mapCam(cam, K(t - Q, [[0, [0, 0, 20, 4500, 54, -10]], [BH - Q, [0, 0, 20, 4100, 48, 8]]]), { shift: -30 }); },
    upd(u, t) { mapUpd(mapScene(), t, true); },
    ui(u, t) { title('LA PLUS BELLE ?', t, Q + 0.02, { size: 118 }); const k = eob(prog(t, Q + 0.5, Q + 0.8)); if (k > 0.01) { X.save(); X.globalAlpha *= clamp(k * 2); txt('POUR TOI,', W / 2, 372, 70, '#fff', { stroke: 14, strokeColor: '#16224a', shadow: 14, rot: -0.02 }); txt("C'EST LAQUELLE ?", W / 2, 452, 70, '#fff', { stroke: 14, strokeColor: '#16224a', shadow: 14, rot: -0.02 }); X.restore(); } mapBadges(t, true, true); } });
  // 12 · boucle : plongée de la carte vers Beauvais, puis arrivée sur le plan de départ de la vidéo
  scene('plongee', BH, { get: () => mapScene().sc,
    cam(u, t, cam) { const k = eio(prog(u, 0.1, 0.95)); const a = [0, 0, 20, 4100, 48, 8], b = [PIN[0][0], 6, PIN[0][2], 420, 38, -20]; mapCam(cam, a.map((x, i) => lerp(x, b[i], i === 3 ? 1 - Math.pow(1 - k, 2.2) : k)), { shift: lerp(10, 190, k) }); },
    upd(u, t) { mapUpd(mapScene(), t, true); },
    ui(u, t) { title('BEAUVAIS', t, BH + 0.05); flash(t, dive - 0.12, dive, true); } });
  scene('retour', dive, { get: () => BV().sc, place: 'Cathédrale Saint-Pierre', idx: 0, noEnter: true,
    cam(u, t, cam) { const Dz = DUR - dive, k = eo(prog(u, 0, Dz)), a = [0, 90, 0, 700, 52, -20], b = K(0, BVK()); view(cam, a.map((x, i) => lerp(x, b[i], k))); },
    upd(u, t) { bvUpd(BV(), 0); },
    ui(u, t) { title('BEAUVAIS', t, -1); wpill('VOÛTE : 48,5 M', t, -1, { y: 540 }); flash(t, dive, dive + 0.14, false); } });
}
