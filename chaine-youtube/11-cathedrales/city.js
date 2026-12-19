'use strict';
/* city.js : briques 3D (three.js r149) de la vidéo 11 : matériaux à plat, maisons, arbres, passants, cathédrale paramétrable, morceaux qui s'effondrent.
   Unités : mètres. Le grand axe d'une cathédrale suit z ; la façade ouest est du côté z > 0, l'abside du côté z < 0. */
const T3 = THREE;
const rngf = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const MC = {};
const M = (c, o = {}) => MC[c + JSON.stringify(o)] || (MC[c + JSON.stringify(o)] = new T3.MeshStandardMaterial({ color: c, flatShading: true, roughness: 0.92, metalness: 0, ...o }));
const tint = (c, k) => { const q = new T3.Color(c); if (k >= 0) q.lerp(new T3.Color('#ffffff'), k); else q.lerp(new T3.Color('#000000'), -k); return '#' + q.getHexString(); };
const BOXG = new T3.BoxGeometry(1, 1, 1);
function mesh(geo, mat, x = 0, y = 0, z = 0, shadow = true) { const m = new T3.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; return m; }
function box(w, h, d, c, x, y, z, o) { const m = mesh(BOXG, typeof c === 'string' ? M(c, o) : c, x, y, z); m.scale.set(w, h, d); return m; }   // (x, y, z) = centre
function prismG(w, h, len) { const s = new T3.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath(); const g = new T3.ExtrudeGeometry(s, { depth: len, bevelEnabled: false }); g.translate(0, 0, -len / 2); return g; }
function prism(w, h, len, c, x, y, z) { return mesh(prismG(w, h, len), M(c), x, y, z); }                    // pignon : base en y, faîte le long de z
function pyramid(r, h, c, x, y, z, sides = 4) { const g = new T3.ConeGeometry(r, h, sides); if (sides === 4) g.rotateY(Math.PI / 4); return mesh(g, M(c), x, y + h / 2, z); }
function cyl(rt, rb, h, c, x, y, z, seg = 10, o) { return mesh(new T3.CylinderGeometry(rt, rb, h, seg), M(c, o), x, y + h / 2, z); }
function between(a, b, t, c, o) { const A = new T3.Vector3(...a), B = new T3.Vector3(...b), m = mesh(BOXG, typeof c === 'string' ? M(c, o) : c); m.position.copy(A).add(B).multiplyScalar(0.5); m.scale.set(t, t, A.distanceTo(B)); m.lookAt(B); return m; }
// ───────────────────────── textures de murs ─────────────────────────
const TEXC = {};
function wallTex(kind, base, glass, rx, ry) {
  const k = kind + base + glass; let t = TEXC[k];
  if (!t) {
    const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, 64, 128);
    if (kind === 'gothic') {
      g.fillStyle = tint(base, -0.1); g.fillRect(0, 118, 64, 10);
      for (const [x, w] of [[7, 20], [37, 20]]) { g.fillStyle = tint(base, -0.18); g.beginPath(); g.moveTo(x - 3, 120); g.lineTo(x - 3, 40); g.quadraticCurveTo(x - 3, 12, x + w / 2, 6); g.quadraticCurveTo(x + w + 3, 12, x + w + 3, 40); g.lineTo(x + w + 3, 120); g.fill();
        g.fillStyle = glass; g.beginPath(); g.moveTo(x, 116); g.lineTo(x, 42); g.quadraticCurveTo(x, 18, x + w / 2, 12); g.quadraticCurveTo(x + w, 18, x + w, 42); g.lineTo(x + w, 116); g.fill();
        g.strokeStyle = 'rgba(255,255,255,0.28)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x + w / 2, 14); g.lineTo(x + w / 2, 116); g.moveTo(x, 70); g.lineTo(x + w, 70); g.stroke(); }
    } else if (kind === 'brick') {
      for (let r = 0; r < 16; r++) for (let q = 0; q < 8; q++) { g.fillStyle = tint(base, ((r * 7 + q * 3) % 5 - 2) * 0.03); g.fillRect(q * 8 + (r % 2) * 4 - 4, r * 8, 7, 7); }
      g.fillStyle = glass; g.fillRect(26, 30, 12, 60); g.beginPath(); g.arc(32, 30, 6, Math.PI, 0); g.fill();
    } else if (kind === 'tower') {
      g.fillStyle = tint(base, -0.1); g.fillRect(0, 0, 64, 6); g.fillRect(0, 122, 64, 6);
      g.fillStyle = glass; g.fillRect(24, 14, 16, 46); g.beginPath(); g.arc(32, 14, 8, Math.PI, 0); g.fill(); g.fillRect(24, 70, 16, 46); g.beginPath(); g.arc(32, 70, 8, Math.PI, 0); g.fill();
    }
    t = TEXC[k] = new T3.CanvasTexture(c); t.wrapS = t.wrapT = T3.RepeatWrapping; t.anisotropy = 4;
  }
  const q = t.clone(); q.needsUpdate = true; q.repeat.set(rx, ry); return q;
}
function wallMat(kind, base, glass, rx, ry, o = {}) { return new T3.MeshStandardMaterial({ map: wallTex(kind, base, glass, rx, ry), flatShading: true, roughness: 0.92, metalness: 0, ...o }); }
function texBox(w, h, d, kind, base, glass, x, y, z, rep = [1, 1], faces = 'sides') {   // mur à fenêtres sur les quatre côtés, toit uni
  const mp = wallMat(kind, base, glass, rep[0], rep[1]), mq = wallMat(kind, base, glass, rep[2] || rep[0], rep[1]), mt = M(tint(base, -0.05));
  const m = new T3.Mesh(BOXG, [mp, mp, mt, mt, mq, mq]); m.position.set(x, y, z); m.scale.set(w, h, d); m.castShadow = m.receiveShadow = true; return m;
}
// ───────────────────────── décor ─────────────────────────
function ground(radius, color, o = {}) {
  const g = new T3.CylinderGeometry(radius, radius * 1.02, 2, 48); const m = mesh(g, M(color), 0, -1, 0, false); return m;
}
function treesAt(pts, seed = 1, o = {}) {                                  // pts : [x, z, taille]
  const r = rngf(seed), n = pts.length, G = o.greens || ['#4f9a3a', '#5fae43', '#3f8a35', '#78b94b'];
  const crown = new T3.InstancedMesh(new T3.IcosahedronGeometry(1, 0), M('#ffffff'), n), trunk = new T3.InstancedMesh(new T3.CylinderGeometry(0.15, 0.2, 1, 5), M('#7a5230'), n), d = new T3.Object3D(), c = new T3.Color();
  pts.forEach(([x, z, s], i) => { const y0 = o.y ? o.y(x, z) : 0; d.position.set(x, y0 + s * 0.55, z); d.scale.set(s * 0.8, s * 0.7, s * 0.8); d.rotation.set(0, r() * 6, 0); d.updateMatrix(); trunk.setMatrixAt(i, d.matrix);
    d.position.set(x, y0 + s * 1.35, z); d.scale.set(s * 0.95, s * (0.85 + r() * 0.3), s * 0.95); d.rotation.set(r() * 0.3, r() * 6, r() * 0.3); d.updateMatrix(); crown.setMatrixAt(i, d.matrix); c.set(G[Math.floor(r() * G.length)]); crown.setColorAt(i, c); });
  crown.castShadow = trunk.castShadow = true; crown.receiveShadow = true; const g = new T3.Group(); g.add(trunk, crown); return g;
}
function houses(rects, o = {}) {                                           // rects : [[x, z, largeur, profondeur]] → maisons à toit rouge
  const r = rngf(o.seed || 5), n = rects.length, walls = new T3.InstancedMesh(BOXG, M('#ffffff'), n), roofs = new T3.InstancedMesh(prismG(1, 1, 1), M('#ffffff'), n), d = new T3.Object3D(), c = new T3.Color();
  const WC = o.walls || ['#efe3c8', '#e8d5b0', '#f4ecd8', '#e0cba2', '#f0dcc0'], RC = o.roofs || ['#c4492f', '#b53d2a', '#d4603a', '#a8402c', '#c9553a'];
  rects.forEach(([x, z, w, dp], i) => { const h = 4 + r() * 5, rh = 2.2 + r() * 1.6, y0 = o.y ? o.y(x, z) : 0;
    d.position.set(x, y0 + h / 2, z); d.scale.set(w, h, dp); d.rotation.set(0, 0, 0); d.updateMatrix(); walls.setMatrixAt(i, d.matrix); c.set(WC[Math.floor(r() * WC.length)]); walls.setColorAt(i, c);
    d.position.set(x, y0 + h, z); d.scale.set(w * 1.08, rh, dp * 1.08); d.rotation.set(0, w > dp ? Math.PI / 2 : 0, 0); d.updateMatrix(); roofs.setMatrixAt(i, d.matrix); c.set(RC[Math.floor(r() * RC.length)]); roofs.setColorAt(i, c); });
  walls.castShadow = roofs.castShadow = true; walls.receiveShadow = roofs.receiveShadow = true; const g = new T3.Group(); g.add(walls, roofs); return g;
}
function townGrid(cx, cz, R, avoid, seed = 3, o = {}) {                      // quadrillage de maisons autour de (cx, cz) hors des rectangles de avoid ([x0, z0, x1, z1])
  const r = rngf(seed), rects = [], step = o.step || 13;
  for (let x = -R; x <= R; x += step) for (let z = -R; z <= R; z += step) {
    const px = cx + x + (r() - 0.5) * 4, pz = cz + z + (r() - 0.5) * 4, dd = Math.hypot(x, z);
    if (dd > R || dd < (o.inner || 0) || r() < (o.gap ?? 0.18)) continue;
    if (avoid.some(a => px > a[0] - 6 && px < a[2] + 6 && pz > a[1] - 6 && pz < a[3] + 6)) continue;
    rects.push([px, pz, 7 + r() * 4, 7 + r() * 4]);
  }
  return houses(rects, { seed, ...o });
}
function ring(n, R0, R1, avoid, seed, size = [2.6, 4.4], o = {}) {          // points d'arbres en couronne
  const r = rngf(seed), pts = []; for (let i = 0; i < n; i++) { const a = r() * 6.283, d = R0 + (R1 - R0) * Math.sqrt(r()), x = Math.cos(a) * d + (o.cx || 0), z = Math.sin(a) * d + (o.cz || 0); if (avoid.some(q => x > q[0] - 5 && x < q[2] + 5 && z > q[1] - 5 && z < q[3] + 5)) continue; pts.push([x, z, size[0] + r() * (size[1] - size[0])]); }
  return pts;
}
function crowd(n, cx, cz, w, d, seed = 9, o = {}) {                         // passants : petites capsules colorées, qui marchent
  const r = rngf(seed), geo = new T3.CapsuleGeometry(0.5, 1.2, 2, 5), im = new T3.InstancedMesh(geo, M('#ffffff'), n), cols = o.cols || ['#2e5bd1', '#d93a3a', '#f2c230', '#2fa37a', '#ffffff', '#8a4bd0', '#1c2a58'], dm = new T3.Object3D(), c = new T3.Color(), P0 = [];
  for (let i = 0; i < n; i++) { P0.push([cx + (r() - 0.5) * w, cz + (r() - 0.5) * d, r() * 6.283, 0.6 + r() * 1.4]); c.set(cols[Math.floor(r() * cols.length)]); im.setColorAt(i, c); }
  im.castShadow = true; im.userData.upd = t => { for (let i = 0; i < n; i++) { const [x, z, a, v] = P0[i]; dm.position.set(x + Math.cos(a) * v * t * 0.6, 1.1 + Math.abs(Math.sin(t * 6 + i)) * 0.15, z + Math.sin(a) * v * t * 0.6); dm.rotation.set(0, 0, 0); dm.scale.set(1, 1, 1); dm.updateMatrix(); im.setMatrixAt(i, dm.matrix); } im.instanceMatrix.needsUpdate = true; };
  im.userData.upd(0); return im;
}
// ───────────────────────── morceaux qui s'effondrent ─────────────────────────
function chunks(n, c, box0, seed = 2, o = {}) {                            // box0 : [x0, y0, z0, x1, y1, z1] volume d'origine ; l'état est une fonction du temps depuis le début de la chute
  const r = rngf(seed), im = new T3.InstancedMesh(BOXG, M(c), n), dm = new T3.Object3D(), S = [];
  for (let i = 0; i < n; i++) S.push({ p: [box0[0] + r() * (box0[3] - box0[0]), box0[1] + r() * (box0[4] - box0[1]), box0[2] + r() * (box0[5] - box0[2])], v: [(r() - 0.5) * (o.vx ?? 14), r() * 6 + 2, (r() - 0.5) * (o.vz ?? 14)], w: [r() * 6, r() * 6, r() * 6], s: [(o.s || 2) * (0.5 + r()), (o.s || 2) * (0.4 + r() * 0.8), (o.s || 2) * (0.5 + r())], d: r() * 0.35 });
  im.castShadow = true; im.receiveShadow = true;
  im.userData.set = (tc, g = 9.8 * 2.2) => { for (let i = 0; i < n; i++) { const s = S[i], tt = Math.max(0, tc - s.d), px = s.p[0] + s.v[0] * tt, vy = s.v[1], hh = s.s[1] / 2;
      let py = s.p[1] + vy * tt - 0.5 * g * tt * tt, vis = 1; if (py < hh) { py = hh; } if (tc < 0) vis = 0;
      dm.position.set(px, py, s.p[2] + s.v[2] * tt); dm.rotation.set(py > hh ? s.w[0] * tt : 0.2, py > hh ? s.w[1] * tt : s.w[1] * 0.4, py > hh ? s.w[2] * tt : 0.1); dm.scale.set(s.s[0] * vis, s.s[1] * vis, s.s[2] * vis); dm.updateMatrix(); im.setMatrixAt(i, dm.matrix); } im.instanceMatrix.needsUpdate = true; };
  im.userData.set(-1); return im;
}
function dust(n, seed = 4, col = '#d8d0c0') {                                               // fumée de poussière : sphères claires qui montent et grossissent ; set(t, x, z, k)
  const r = rngf(seed), im = new T3.InstancedMesh(new T3.IcosahedronGeometry(1, 0), new T3.MeshStandardMaterial({ color: col, flatShading: true, transparent: true, opacity: 0.85, roughness: 1 }), n), dm = new T3.Object3D(), S = [];
  for (let i = 0; i < n; i++) S.push([(r() - 0.5) * 30, r() * 8, (r() - 0.5) * 30, 2 + r() * 4, r()]);
  im.userData.set = (tc, x, y, z, k = 1) => { for (let i = 0; i < n; i++) { const s = S[i], q = Math.max(0, Math.min(1, (tc - s[4] * 0.3) / 2.6)); dm.position.set(x + s[0] * (0.4 + q), y + s[1] + q * 22, z + s[2] * (0.4 + q)); const sc = s[3] * (0.3 + q * 1.6) * (tc > 0 ? Math.sin(Math.PI * Math.min(1, q * 0.98)) ** 0.5 : 0) * k; dm.scale.set(sc, sc, sc); dm.rotation.set(q * 3, q * 2, 0); dm.updateMatrix(); im.setMatrixAt(i, dm.matrix); } im.instanceMatrix.needsUpdate = true; };
  im.userData.set(-1, 0, 0, 0); return im;
}
// ───────────────────────── la cathédrale ─────────────────────────
function cathedral(o = {}) {
  const g = new T3.Group(), L = o.L ?? 100, Wn = o.W ?? 24, H = o.H ?? 30, RH = o.roofH ?? 12, aw = o.aisle ?? 8, ah = H * 0.56, stone = o.stone || '#dccfae', glass = o.glass || '#35529a', roofC = o.roof || '#6d7e9c', kind = o.kind || 'gothic';
  const WT = Wn + 2 * aw, bays = Math.max(2, Math.round(L / 11));
  // nef
  const nave = texBox(Wn, H, L, kind, stone, glass, 0, H / 2, 0, [L / 9, 1, Wn / 8]); g.add(nave); g.userData.nave = nave;
  const roof = prism(Wn + 2.4, RH, L + 1, roofC, 0, H, 0); g.add(roof); g.userData.roof = roof;
  if (o.ridge !== false) g.add(box(0.6, 0.5, L, tint(roofC, 0.25), 0, H + RH, 0));
  // bas-côtés + arcs-boutants
  if (aw > 0) for (const sd of [-1, 1]) {
    g.add(texBox(aw, ah, L, kind, stone, glass, sd * (Wn / 2 + aw / 2), ah / 2, 0, [L / 9, 0.8, aw / 8]));
    const lean = box(aw + 1.5, 0.8, L + 1, tint(roofC, -0.05), sd * (Wn / 2 + aw / 2 - 0.2), ah + (H - ah) * 0.1, 0); lean.rotation.z = sd * -0.28; g.add(lean);
    if (o.buttress !== false) for (let i = 0; i < bays; i++) { const z = -L / 2 + (i + 0.5) * L / bays, px = sd * (Wn / 2 + aw + 0.8);
      g.add(box(1.6, ah + 4, 1.8, stone, px, (ah + 4) / 2, z)); g.add(pyramid(1.1, 3, tint(stone, 0.05), px, ah + 4, z));
      g.add(between([px, ah + 2, z], [sd * (Wn / 2), H * 0.82, z], 1.0, tint(stone, -0.04))); g.add(between([px, ah + 0.6, z], [sd * (Wn / 2), H * 0.7, z], 0.8, stone)); }
  }
  // transept
  const tz = o.transeptAt ?? -L * 0.12, TL_ = o.transept ?? WT * 1.9, TW = Wn * 0.8;
  if (TL_ > 0) { g.add(texBox(TL_, H * 0.95, TW, kind, stone, glass, 0, H * 0.475, tz, [TL_ / 9, 1, TW / 8])); const tr = prism(TW + 2, RH * 0.92, TL_ + 1, roofC, 0, H * 0.95, tz); tr.rotation.y = Math.PI / 2; g.add(tr);
    for (const sd of [-1, 1]) { g.add(box(7, 9, 0.6, glass, sd * (TL_ / 2 + 0.4), H * 0.55, tz, { emissive: glass, emissiveIntensity: 0.25 })); } }
  // abside
  if (o.apse !== false) { const zr = -L / 2, rad = WT / 2 * 0.9; const ap = mesh(new T3.CylinderGeometry(rad, rad, H * 0.8, 9, 1, false, Math.PI / 2, Math.PI), wallMat(kind, stone, glass, 6, 1), 0, H * 0.4, zr); ap.rotation.y = Math.PI; g.add(ap);
    const cone = mesh(new T3.CylinderGeometry(0.4, rad * 1.1, RH * 0.9, 9, 1, false, Math.PI / 2, Math.PI), M(roofC), 0, H * 0.8 + RH * 0.45, zr); cone.rotation.y = Math.PI; g.add(cone); }
  // façade ouest
  const FZ = L / 2 + 1.5; g.add(box(WT, H * 0.9, 3, stone, 0, H * 0.45, FZ));
  for (const px of [-WT * 0.26, 0, WT * 0.26]) { g.add(box(WT * 0.17, 9, 0.7, '#3a2a22', px, 4.5, FZ + 1.6)); g.add(pyramid(WT * 0.09, 6, tint(stone, 0.1), px, 9, FZ + 1.6)); }
  if (o.rose !== false) { const rr = Math.min(7, WT * 0.19), rose = mesh(new T3.CylinderGeometry(rr, rr, 0.7, 20), M(glass, { emissive: glass, emissiveIntensity: 0.35 }), 0, H * 0.58, FZ + 1.7); rose.rotation.x = Math.PI / 2; g.add(rose);
    const rim = mesh(new T3.TorusGeometry(rr, 0.55, 5, 20), M(tint(stone, -0.12)), 0, H * 0.58, FZ + 1.75); g.add(rim);
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g.add(between([Math.cos(a) * 0.5, H * 0.58 + Math.sin(a) * 0.5, FZ + 2.1], [Math.cos(a) * rr, H * 0.58 + Math.sin(a) * rr, FZ + 2.1], 0.4, tint(stone, 0.1))); } }
  g.add(box(WT * 0.9, 1.6, 1.2, tint(stone, -0.1), 0, H * 0.78, FZ + 1.7));
  for (let i = 0; i < 11; i++) g.add(box(1.2, 2.6, 0.8, tint(stone, 0.06), -WT * 0.4 + i * WT * 0.08, H * 0.78 + 0.2, FZ + 2.3));
  // tours
  const tw = o.towerW ?? Math.min(WT * 0.28, 15), tops = o.towers ?? [{ h: 52, spire: 0 }, { h: 52, spire: 0 }], towerG = [];
  tops.forEach((t, i) => { if (!t) return; const px = o.towerX ? o.towerX[i] : (i === 0 ? -1 : 1) * (WT / 2 - tw / 2), pz = t.z ?? FZ - 0.5, w = t.w ?? tw, k = t.kind || 'tower';
    const tg = new T3.Group(); tg.position.set(px, 0, pz); tg.add(texBox(w, t.h, w, k, t.stone || stone, glass, 0, t.h / 2, 0, [1, t.h / 18, 1]));
    tg.add(box(w + 1.6, 1.4, w + 1.6, tint(stone, -0.08), 0, t.h + 0.7, 0));
    if (t.spire) { const sp = pyramid(w * 0.62, t.spire, t.roof || roofC, 0, t.h + 1.4, 0, t.sides || 4); tg.add(sp); for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) tg.add(pyramid(0.9, 4.5, tint(stone, 0.05), sx * (w / 2), t.h + 1.4, sz * (w / 2))); if (t.needle) tg.add(cyl(0.12, 0.5, t.needle, t.roof || roofC, 0, t.h + 1.4 + t.spire, 0, 6)); }
    else { for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) tg.add(pyramid(1.1, 5, tint(stone, 0.05), sx * (w / 2), t.h + 1.4, sz * (w / 2))); }
    g.add(tg); towerG.push(tg); });
  g.userData.towers = towerG;
  // flèche de la croisée
  if (o.crossSpire) { const cs = o.crossSpire, zz = cs.z ?? tz, sg = new T3.Group(); sg.position.set(0, H + RH * 0.6, zz); sg.add(box(6, 4, 6, stone, 0, 2, 0)); sg.add(pyramid(3.4, cs.h, cs.color || roofC, 0, 4, 0, 8)); if (cs.needle) sg.add(cyl(0.1, 0.4, cs.needle, cs.color || roofC, 0, 4 + cs.h, 0, 5)); g.add(sg); g.userData.cross = sg; }
  g.userData.dims = { L, W: Wn, H, WT, RH, FZ, tz };
  return g;
}
const BASEL = '#1f2a44';
function badge3(x, y, z) { return [x, y, z]; }
