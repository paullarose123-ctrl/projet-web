'use strict';
/* ere.js : décor et objets de la vidéo 10 (« L'an 536 »), dans le même style à plat que flat.js (unités de 540 × 960).
   Ciel dont le soleil perd son éclat, Constantinople, campagne italienne, scribe, volcan, carotte de glace, thermomètre, pain, calendrier, flocons, rat. */
const hx = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const cmix = (a, b, k) => { const A = hx(a), B = hx(b), q = clamp(k); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * q)).join(',')})`; };
// ───────────────────────── ciel : b = éclat du soleil (1 : plein, 0 : voilé), ecl = part de l'éclipse ─────────────────────────
function ciel(t, o = {}) {
  const b = o.b ?? 0.1, d = 1 - b, sx = o.sx ?? 270, sy = o.sy ?? 250;
  lin(0, 0, DW, DH, [[0, cmix('#2e6fcf', '#3d414a', d)], [0.42, cmix('#7ab5ef', '#6c6d69', d)], [0.62, cmix('#ffe5a0', '#a29e88', d)], [1, cmix('#d1a96a', '#47463f', d)]]);
  glow(sx, sy, lerp(120, 290, b), `rgba(${Math.round(lerp(236, 255, b))},${Math.round(lerp(234, 232, b))},${Math.round(lerp(212, 150, b))},${lerp(0.4, 0.85, b)})`, 1);
  if (b > 0.55) for (let i = 0; i < 12; i++) { const a = i * TAU / 12 + t * 0.15, r0 = 56, r1 = 56 + 34 * ((i % 2) ? 0.6 : 1) * (b - 0.4); X.save(); X.globalAlpha *= (b - 0.55) * 2; line(sx + Math.cos(a) * r0, sy + Math.sin(a) * r0, sx + Math.cos(a) * r1, sy + Math.sin(a) * r1, '#ffe27a', 5); X.restore(); }
  disc(sx, sy, lerp(34, 50, b), cmix('#e6e2c6', '#ffd646', b));
  if (o.ecl) { X.save(); X.beginPath(); X.arc(sx, sy, lerp(34, 50, b) + 1, 0, TAU); X.clip(); disc(sx + (1 - o.ecl) * 90 - 14, sy + 4, 54, '#3a3c42'); X.restore(); }
  for (let i = 0; i < 4; i++) { const hxp = 270 + Math.sin(t * 0.12 + i * 2.1) * 70; ell(hxp, 130 + i * 92, 330, 30 + 8 * i, `rgba(165,165,152,${0.13 * d})`); }
}
function ash(t, a, col = '60,58,55') {                                           // cendres qui tombent
  if (a <= 0.01) return;
  for (let i = 0; i < 70; i++) { const x = (hash(i, 1) * DW + Math.sin(t * 0.7 + i) * 12) % DW, y = (hash(i, 2) * DH + t * (16 + 14 * hash(i, 3))) % DH, r = 0.8 + 1.8 * hash(i, 4); disc(x, y, r, `rgba(${col},${0.55 * a})`); }
}
function flocon(x, y, r, rot, col = '#ffffff') { X.save(); X.translate(x, y); X.rotate(rot); X.strokeStyle = col; X.lineWidth = Math.max(1.2, r * 0.16); X.lineCap = 'round'; for (let i = 0; i < 3; i++) { X.rotate(Math.PI / 3); X.beginPath(); X.moveTo(-r, 0); X.lineTo(r, 0); X.stroke(); } X.restore(); }
function snow(t, a) { if (a <= 0.01) return; for (let i = 0; i < 40; i++) { const x = (hash(i, 11) * DW + Math.sin(t * 0.9 + i) * 18 + DW) % DW, y = (hash(i, 12) * DH + t * (30 + 24 * hash(i, 13))) % DH; X.save(); X.globalAlpha *= a * (0.5 + 0.5 * hash(i, 14)); flocon(x, y, 3 + 4 * hash(i, 15), t * 0.8 + i); X.restore(); } }
// ───────────────────────── terrains ─────────────────────────
function dome(x, y, r, col, fin = true) { X.fillStyle = col; X.beginPath(); X.ellipse(x, y, r, r * 0.92, 0, Math.PI, 0); X.closePath(); X.fill(); if (fin) { X.fillRect(x - 1.5, y - r * 0.92 - 9, 3, 10); } }
function ville(t, d, sx = 270, b = 0.1) {                                    // Constantinople : mer, murailles, Sainte-Sophie (dôme et demi-dômes), toits
  const far = cmix('#b9a07f', '#5c5b5b', d), mid = cmix('#9c8466', '#47474a', d), near = cmix('#6d5946', '#303034', d), win = cmix('#3d2e24', '#1f1f23', d);
  lin(0, 585, DW, 375, [[0, cmix('#5f93c8', '#69707a', d)], [1, cmix('#2b4f86', '#262a31', d)]]);
  for (let i = 0; i < 14; i++) { const w = 24 + 52 * hash(i, 21), x = (hash(i, 22) * (DW + 60) + t * 6 * (0.4 + hash(i, 23))) % (DW + 60) - 30, y = 610 + i * 22; line(x - w / 2, y, x + w / 2, y, `rgba(255,255,255,${0.10 + 0.12 * b})`, 2); }
  X.save(); X.globalAlpha *= 0.25 + 0.5 * b; for (let i = 0; i < 6; i++) ell(sx, 598 + i * 24, 38 - i * 4, 4, '#fff2b0'); X.restore();
  X.fillStyle = far; for (let i = 0; i < 13; i++) { const x = i * 46 - 12, h = 26 + hash(i, 7) * 34; X.fillRect(x, 585 - h, 44, h + 2); if (i % 3 === 1) dome(x + 22, 585 - h, 13, far); }
  X.fillStyle = mid; X.fillRect(96, 508, 148, 80); dome(170, 508, 70, mid); ell(100, 542, 36, 30, mid); ell(240, 542, 36, 30, mid);
  for (const px of [92, 248]) { X.fillStyle = near; X.fillRect(px - 6, 478, 12, 110); dome(px, 478, 9, near); }
  for (let i = 0; i < 7; i++) { X.fillStyle = win; X.beginPath(); X.ellipse(120 + i * 16.5, 528, 3.2, 6, 0, Math.PI, 0); X.fillRect(116.8 + i * 16.5, 528, 6.4, 10); X.fill(); }
  X.fillStyle = near; X.fillRect(0, 566, DW, 22); for (let i = 0; i < 27; i++) X.fillRect(i * 20 + 2, 559, 12, 8);
  for (const tx of [30, 330, 470]) { X.fillRect(tx - 14, 520, 28, 70); for (let k = 0; k < 3; k++) X.fillRect(tx - 14 + k * 11, 512, 8, 9); }
  for (let i = 0; i < 18; i++) { X.fillStyle = win; X.fillRect(i * 30 + 12, 574, 5, 8); }
}
function cypres(x, y, s, col) { X.save(); X.translate(x, y); X.scale(s, s); X.fillStyle = '#4a3a2c'; X.fillRect(-3, -8, 6, 16); X.fillStyle = col; X.beginPath(); X.moveTo(0, -78); X.quadraticCurveTo(22, -36, 11, -4); X.lineTo(-11, -4); X.quadraticCurveTo(-22, -36, 0, -78); X.closePath(); X.fill(); X.restore(); }
function champs(t, d) {                                                      // campagne italienne : collines, cyprès
  lin(0, 585, DW, 375, [[0, cmix('#6b8f45', '#50554b', d)], [1, cmix('#3c5629', '#2f342b', d)]]);
  X.fillStyle = cmix('#97b56f', '#6f746a', d); X.beginPath(); X.moveTo(0, 590); X.quadraticCurveTo(110, 500, 250, 548); X.quadraticCurveTo(380, 590, 540, 520); X.lineTo(540, 600); X.lineTo(0, 600); X.closePath(); X.fill();
  X.fillStyle = cmix('#76993f', '#5a6054', d); X.beginPath(); X.moveTo(0, 610); X.quadraticCurveTo(160, 556, 320, 592); X.quadraticCurveTo(450, 620, 540, 575); X.lineTo(540, 640); X.lineTo(0, 640); X.closePath(); X.fill();
  const tc = cmix('#2f4a28', '#2f3430', d); for (const [x, y, s] of [[60, 600, 1.1], [100, 610, 0.8], [190, 590, 0.9], [460, 596, 1.0], [505, 606, 0.75]]) cypres(x, y, s, tc);
  for (let i = 0; i < 9; i++) line(0, 650 + i * 30, DW, 650 + i * 30 + (i % 2 ? 6 : -6), `rgba(0,0,0,0.05)`, 14);
}
function sol(d) { lin(0, 575, DW, 385, [[0, cmix('#6b5a48', '#3f3e40', d)], [1, cmix('#3a2e24', '#222225', d)]]); for (let i = 0; i < 40; i++) { const x = hash(i, 31) * DW, y = 590 + hash(i, 32) * 360; ell(x, y, 6 + 10 * hash(i, 33), 2 + 3 * hash(i, 34), 'rgba(0,0,0,0.12)'); } }
// ───────────────────────── objets ─────────────────────────
function colonne(x, y, s, col = '#ece4d0', colD = '#b8ad92') {              // colonne antique, base en (x, y)
  X.save(); X.translate(x, y); X.scale(s, s);
  fillRR(-34, -12, 68, 12, 3, colD); fillRR(-28, -22, 56, 12, 3, col); fillRR(-20, -204, 40, 184, 4, col);
  for (const fx of [-10, 0, 10]) line(fx, -200, fx, -24, colD, 2, 'butt'); fillRR(-20, -204, 10, 184, 4, 'rgba(255,255,255,0.18)');
  fillRR(-32, -226, 64, 22, 4, colD); fillRR(-36, -238, 72, 14, 4, col); disc(-26, -214, 9, colD); disc(26, -214, 9, colD);
  X.restore();
}
function volcan(x, y, s, t, k, o = {}) {                                     // cône + panache qui s'élève ; k : avancement de l'éruption (0 à 1)
  X.save(); X.translate(x, y); X.scale(s, s);
  const col = o.col || '#463a36', colD = '#2d2523';
  if (k > 0) {                                                               // panache de cendres : disques de plus en plus larges vers le haut
    const H = 250 * eo(k), N = 26;
    for (let j = 0; j < N; j++) { const q = j / (N - 1), yy = -150 - q * H, w = 14 + 30 * Math.pow(q, 0.8) + 6 * Math.sin(t * 1.3 + j) + (q > 0.82 ? 34 * (q - 0.82) / 0.18 * eo(k) : 0); X.save(); X.globalAlpha *= clamp(k * 6 - q * 3); disc(Math.sin(t * 0.5 + j * 0.9) * 6 * q, yy, w, cmix('#5b4136', '#b2ada2', q)); disc(-w * 0.3, yy - w * 0.25, w * 0.55, cmix('#6a4e42', '#c4bfb4', q)); X.restore(); }
    if (k > 0.5) { X.save(); X.globalAlpha *= clamp((k - 0.5) * 3); for (const [dx, dy, r, c] of [[-44, 10, 38, '#9a958b'], [46, 12, 36, '#9a958b'], [0, -26, 46, '#aaa59b'], [-24, -4, 40, '#a39e94'], [26, -2, 40, '#a39e94']]) disc(dx * eo(k), -150 - H + dy, r * eo(k), c); X.restore(); }
  }
  X.fillStyle = col; X.beginPath(); X.moveTo(-190, 0); X.lineTo(-64, -150); X.quadraticCurveTo(0, -164, 64, -150); X.lineTo(190, 0); X.closePath(); X.fill();
  X.fillStyle = colD; X.beginPath(); X.moveTo(0, -158); X.lineTo(64, -150); X.lineTo(190, 0); X.lineTo(40, 0); X.closePath(); X.fill();
  if (k > 0) { glow(0, -152, 90, `rgba(255,120,30,${0.7 * clamp(k * 3)})`, 1); for (const [dx, w] of [[-18, 6], [14, 7], [34, 5]]) { X.save(); X.globalAlpha *= clamp(k * 3); line(dx * 0.4, -150, dx * 1.8, -40 - dx, '#ff7a1e', w); line(dx * 0.4, -150, dx * 1.8, -40 - dx, '#ffd24a', w * 0.4); X.restore(); } }
  X.restore();
}
function carotte(x, y, w, h, o = {}) {                                       // carotte de glace : cylindre à strates, une couche sombre (soufre) mise en valeur
  X.save(); X.translate(x, y);
  fillRR(-w / 2 + 5, 6, w, h, 14, 'rgba(10,14,40,0.30)');
  X.save(); rr(-w / 2, 0, w, h, 14); X.clip(); lin(-w / 2, 0, w, h, [[0, '#f3f9ff'], [0.5, '#d4e6f8'], [1, '#b9d2ee']], false);
  for (let i = 0; i < 16; i++) { const yy = 10 + i * (h - 20) / 15; line(-w / 2, yy, w / 2, yy + (i % 2 ? 3 : -3), i % 3 ? 'rgba(120,160,210,0.35)' : 'rgba(255,255,255,0.7)', i % 3 ? 2 : 3, 'butt'); }
  const yl = h * 0.46, hl = o.hl ?? 0; fillRR(-w / 2, yl - 6, w, 13, 0, `rgba(${Math.round(lerp(190, 120, hl))},${Math.round(lerp(150, 80, hl))},${Math.round(lerp(110, 30, hl))},${lerp(0.55, 1, hl)})`);
  fillRR(-w / 2, 0, 12, h, 0, 'rgba(255,255,255,0.35)'); X.restore();
  ell(0, 0, w / 2, 10, '#ffffff'); ell(0, 0, w / 2 - 4, 7, '#e3f0fc'); strokeRR(-w / 2, 0, w, h, 14, 'rgba(60,100,160,0.6)', 2.5);
  X.restore(); return [x, y + h * 0.46];
}
function thermo(x, y, H, k, t) {                                             // thermomètre : 0° en haut, mercure qui descend jusqu'à −2,5°
  X.save(); X.translate(x, y);
  const tubeW = 30, y0 = 0, step = (H - 40) / 3, lvl = y0 + 20 + k * 2.5 * step;
  fillRR(-tubeW / 2 + 5, y0 + 5, tubeW, H, 15, 'rgba(10,14,40,0.30)'); fillRR(-tubeW / 2, y0, tubeW, H, 15, '#eef3fb'); disc(0, H + 12, 34, 'rgba(10,14,40,0.30)'); disc(0, H + 8, 34, '#eef3fb');
  fillRR(-8, lvl, 16, H - lvl + 8, 6, '#e5382b'); disc(0, H + 8, 26, '#e5382b'); disc(-8, H, 8, 'rgba(255,255,255,0.35)');
  for (let i = 0; i <= 3; i++) { const yy = y0 + 20 + i * step; line(tubeW / 2 + 4, yy, tubeW / 2 + 22, yy, F.ink, 3); atext(i === 0 ? '0°' : `-${i}°`, tubeW / 2 + 28, yy + 9, 26, F.cream, { align: 'left', stroke: 5 }); }
  X.restore();
}
function pain(x, y, s) {                                                     // miche de pain
  X.save(); X.translate(x, y); X.scale(s, s); ell(4, 44, 78, 14, 'rgba(10,14,40,0.28)');
  X.fillStyle = '#c98a45'; X.beginPath(); X.ellipse(0, 6, 76, 46, 0, 0, TAU); X.fill(); X.fillStyle = '#e2a965'; X.beginPath(); X.ellipse(-4, -2, 66, 36, 0, Math.PI, TAU); X.fill();
  for (const dx of [-36, -8, 20]) { X.fillStyle = '#f1d08e'; X.beginPath(); X.ellipse(dx, -6, 6, 20, 0.7, 0, TAU); X.fill(); }
  X.restore();
}
function calendrier(x, y, s, mois, n, t) {                                   // page de calendrier
  X.save(); X.translate(x, y); X.scale(s, s);
  fillRR(-60, -62, 124, 132, 14, 'rgba(10,14,40,0.30)'); fillRR(-64, -66, 124, 132, 14, '#fbf7ec'); fillRR(-64, -66, 124, 40, 14, F.red); X.fillStyle = F.red; X.fillRect(-64, -46, 124, 20);
  atext(mois, -2, -34, 30, F.white, { stroke: 0, spacing: 2 }); atext(String(n), -2, 30, 74, F.navy, { stroke: 0 });
  for (const dx of [-36, 32]) { fillRR(dx - 5, -76, 10, 22, 5, '#8d8d98'); }
  X.restore();
}
function rat(x, y, s, t, dir = 1) {                                          // rat noir de profil, qui trotte
  X.save(); X.translate(x, y + Math.abs(Math.sin(t * 14)) * -3); X.scale(dir * s, s); const C = '#4a4048', CD = '#2c262c';
  X.strokeStyle = '#c28a8a'; X.lineWidth = 5; X.lineCap = 'round'; X.beginPath(); X.moveTo(-50, 4); X.bezierCurveTo(-90, -4, -84, -40, -112, -34); X.stroke();
  ell(0, 0, 50, 26, C); poly([[38, -16], [74, 4], [38, 22]], C); disc(76, 5, 4.5, '#c28a8a'); disc(46, -14, 12, CD); disc(30, -18, 9, '#c28a8a'); disc(34, -8, 3.4, '#fff'); disc(35, -8, 1.8, F.ink);
  for (const [lx, ph] of [[-26, 0], [-4, 1.6], [20, 3.2]]) line(lx, 18, lx + 10 * Math.sin(t * 14 + ph), 34, CD, 6);
  X.restore();
}
// ───────────────────────── personnage : un scribe (Procope, Cassiodore) ─────────────────────────
function scribe(x, y, s, t, o = {}) {                                        // (x, y) = base du cou ; o.pose : 'write' | 'point' | 'shrug' ; o.hand : cible de la main proche (repère local)
  const dir = o.dir ?? 1, pose = o.pose || 'write', mouth = o.mouth ?? 0, brow = o.brow ?? 0, bob = Math.sin(t * 2.1) * 1.4;
  const SK = '#e1aa82', SKD = '#b97f57', TN = o.tunic || '#efe4c8', TND = '#c9b88e', RB = o.robe || '#7a2c3b', RBD = cmix(RB, '#000000', 0.35), HR = o.hair || '#4a3428';
  X.save(); X.translate(x, y + bob); X.scale(dir * s, s);
  const nearH = pose === 'point' ? (o.hand || [100, -128]) : pose === 'shrug' ? [100, 40] : (o.hand || [104, 100]), farH = pose === 'shrug' ? [-104, 40] : [-30, 156];
  arm2(-54, 16, farH[0], farH[1], 98, 92, pose === 'shrug' ? -1 : 1, TN, TND, 28);
  X.fillStyle = TN; X.beginPath(); X.moveTo(-86, 30); X.quadraticCurveTo(-88, -4, -52, -10); X.quadraticCurveTo(0, -20, 52, -10); X.quadraticCurveTo(88, -4, 86, 30); X.lineTo(104, 330); X.lineTo(-104, 330); X.closePath(); X.fill();
  X.save(); X.clip(); X.fillStyle = 'rgba(0,0,0,0.10)'; X.fillRect(-110, -20, 60, 360); X.restore();
  fillRR(-8, -14, 16, 344, 0, '#6b2a73');                                    // bande pourpre de la tunique
  poly([[-94, 26], [-60, -14], [4, -10], [50, 70], [10, 330], [-104, 330]], RB); poly([[-94, 26], [-60, -14], [-48, -8], [-80, 40]], RBD); line(-30, 30, -50, 320, RBD, 3);
  disc(-52, -2, 10, F.gold); disc(-52, -2, 5.5, F.goldD);                    // fibule
  fillRR(-16, -42, 32, 36, 8, SKD); ell(-33, -64, 8, 13, SKD); ell(4, -66, 39, 47, SK);
  X.save(); X.beginPath(); X.ellipse(4, -66, 39, 47, 0, 0, TAU); X.clip(); X.fillStyle = 'rgba(150,80,40,0.20)'; X.fillRect(-40, -120, 38, 120); X.restore();
  ell(-25, -50, 6, 3, 'rgba(200,90,70,0.20)'); ell(26, -48, 7, 3.4, 'rgba(220,100,80,0.22)');
  X.fillStyle = SKD; X.beginPath(); X.moveTo(33, -74); X.quadraticCurveTo(52, -58, 38, -49); X.quadraticCurveTo(32, -47, 27, -52); X.closePath(); X.fill();
  const mo = mouth * 9; X.fillStyle = '#6a2a24'; X.beginPath(); X.ellipse(25, -37 + mo * 0.4, 9, 2 + mo, 0.05, 0, TAU); X.fill();
  X.fillStyle = HR; X.beginPath(); X.moveTo(14, -45); X.quadraticCurveTo(28, -50, 40, -44); X.quadraticCurveTo(28, -42, 14, -45); X.fill(); ell(24, -26, 9, 11, HR);       // moustache et barbiche
  ell(18, -76, 6, 5.5, '#fff'); disc(20, -76, 3.2, '#1b1411'); disc(21, -77.4, 1, '#fff'); line(7, -88 - brow * 5, 30, -90 - brow * 8, HR, 4.4);
  X.fillStyle = HR; X.beginPath(); X.moveTo(-40, -72); X.quadraticCurveTo(-48, -120, 4, -118); X.quadraticCurveTo(48, -116, 44, -86); X.quadraticCurveTo(34, -100, 18, -98); X.quadraticCurveTo(0, -90, -14, -97); X.quadraticCurveTo(-30, -92, -34, -66); X.closePath(); X.fill();
  X.beginPath(); X.moveTo(-40, -76); X.quadraticCurveTo(-56, -42, -42, -14); X.lineTo(-26, -24); X.quadraticCurveTo(-34, -48, -30, -70); X.closePath(); X.fill();
  const lc = F.gold; for (let i = 0; i < 6; i++) { const a = -2.7 + i * 0.5, px = 4 + Math.cos(a) * 40, py = -76 + Math.sin(a) * 46; X.save(); X.translate(px, py); X.rotate(a + 1.2); ell(0, 0, 8, 3.4, i % 2 ? lc : F.goldD); X.restore(); }   // couronne de laurier
  arm2(54, 16, nearH[0], nearH[1], 98, 92, 1, TN, TND, 30);
  if (pose === 'write') { X.save(); X.translate(nearH[0] + 6, nearH[1] + 4); X.rotate(0.5); fillRR(-2.2, -46, 4.4, 46, 2, '#f4efe2'); poly([[-2.2, -46], [2.2, -46], [12, -76], [-8, -64]], '#ffffff'); poly([[-2.2, 0], [2.2, 0], [0, 8]], F.ink); X.restore(); }
  X.restore();
}
function parchemin(x, y, s, p, rot = 0) {                                    // rouleau de parchemin : p (0 à 1) = part écrite ; renvoie la pointe de l'écriture dans le repère de l'écran
  X.save(); X.translate(x, y); X.rotate(rot); X.scale(s, s);
  fillRR(-88, -104, 180, 212, 8, 'rgba(10,14,40,0.30)'); fillRR(-92, -108, 180, 212, 8, '#efe1bb'); fillRR(-92, -108, 180, 22, 8, '#d8c391'); fillRR(-92, 82, 180, 22, 8, '#d8c391'); disc(-92, -97, 11, '#c9b47c'); disc(88, -97, 11, '#c9b47c'); disc(-92, 93, 11, '#c9b47c'); disc(88, 93, 11, '#c9b47c');
  let tip = null; X.strokeStyle = '#3a2a22'; X.lineWidth = 2.6; X.lineCap = 'round'; X.lineJoin = 'round';
  for (let j = 0; j < 7; j++) { const pj = clamp(p * 7 - j); if (pj <= 0) continue; X.beginPath(); let pen = false; const N = 34; for (let q = 0; q < N * pj; q++) { const xx = -70 + q * 4.2, yy = -66 + j * 24 + 3 * Math.sin(q * 1.4 + j) + (hash(q, j) - 0.5) * 3, gap = hash(q, j + 40) > 0.88; if (gap || !pen) X.moveTo(xx, yy); else X.lineTo(xx, yy); pen = !gap; if (pj < 1) tip = [xx, yy]; } X.stroke(); }
  X.restore(); return tip ? [x + s * (tip[0] * Math.cos(rot) - tip[1] * Math.sin(rot)), y + s * (tip[0] * Math.sin(rot) + tip[1] * Math.cos(rot))] : null;
}
function pastille(txt, x, y, w = 150) { fillRR(x - w / 2, y - 15, w, 30, 15, 'rgba(14,16,30,0.82)'); strokeRR(x - w / 2, y - 15, w, 30, 15, F.gold, 2); atext(txt, x, y + 7, 18, F.cream, { stroke: 0, spacing: 1.5 }); }
