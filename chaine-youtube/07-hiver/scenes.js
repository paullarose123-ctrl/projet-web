'use strict';
/* ═════════════════════════════════════════════════════════════════════════════════════════════
   scenes.js : « Tu n'es pas fainéant, tu es en hiver » : onze images néon calées sur la voix (wt), un mot géant par phrase. Unités de 540 × 960.
     1 FAINÉANT ?  2 PAS TOI (la fenêtre noire)  3 NUIT (le réveil)  4 NUIT (le retour)  5 8 H  6 MÉLATONINE  7 +1 H  8 AGENDA  9 DEHORS  10 MÉDECIN  11 HIVER
   ═════════════════════════════════════════════════════════════════════════════════════════════ */
const GY = 748;
let T = {};
function cone(x, y0, wTop, y1, col) { X.beginPath(); X.moveTo(x - wTop / 2, y0); X.lineTo(x + wTop / 2, y0); X.lineTo(x + wTop * 1.35, y1); X.lineTo(x - wTop * 1.35, y1); X.closePath(); const g = X.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); X.fillStyle = g; X.fill(); }
function moonN(x, y, r, t, col = C.amb) { glow(x, y, r * 3.2, col === C.amb ? 'rgba(255,179,71,0.35)' : 'rgba(127,216,255,0.3)', 0.8 + 0.1 * Math.sin(t * 1.4)); narc(x, y, r, Math.PI * 0.35, Math.PI * 1.65, col, 3.2); narc(x + r * 0.45, y, r * 0.8, Math.PI * 0.55, Math.PI * 1.45, col, 2.4, 0.9); }
function starsN(t, x0, y0, w, h, n = 14) { for (let i = 0; i < n; i++) { const x = x0 + hash(i, 7) * w, y = y0 + hash(i, 8) * h, a = 0.4 + 0.5 * Math.abs(Math.sin(t * (0.8 + hash(i, 9)) + i)); X.globalAlpha = a; disc(x, y, 1.4, '#cfe8ff'); X.globalAlpha = 1; } }
function windowN(x, y, w, h, t, o = {}) { fillRR(x, y, w, h, 6, '#02030a'); starsN(t, x + 6, y + 6, w - 12, h - 12, o.stars ?? 10); if (o.moon) moonN(x + w * 0.7, y + h * 0.3, w * 0.13, t); nrect(x, y, w, h, o.col || C.acc, 3.2); nline(x + w / 2, y, x + w / 2, y + h, o.col || C.acc, 2.2, 0.8); nline(x, y + h / 2, x + w, y + h / 2, o.col || C.acc, 2.2, 0.8); }
function lamp(x, t, on = 1) { nline(x, GY, x, GY - 150, C.ivD, 2.6, 0.8); neon(() => { X.moveTo(x, GY - 150); X.quadraticCurveTo(x + 8, GY - 164, x + 28, GY - 160); }, C.ivD, 2.6, 0.8); glow(x + 28, GY - 152, 70, 'rgba(255,200,110,0.55)', on); disc(x + 28, GY - 154, 4, '#ffe9b3'); cone(x + 28, GY - 150, 14, GY, `rgba(255,200,110,${0.16 * on})`); }
function clockN(x, y, r, hh, mm, col = C.acc, ring = false, t = 0) { ncirc(x, y, r, col, 3); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; nline(x + Math.cos(a) * r * 0.84, y + Math.sin(a) * r * 0.84, x + Math.cos(a) * r * 0.95, y + Math.sin(a) * r * 0.95, col, 1.8, 0.8); } const ha = ((hh % 12) + mm / 60) / 12 * TAU - Math.PI / 2, ma = mm / 60 * TAU - Math.PI / 2; nline(x, y, x + Math.cos(ha) * r * 0.5, y + Math.sin(ha) * r * 0.5, col, 3); nline(x, y, x + Math.cos(ma) * r * 0.75, y + Math.sin(ma) * r * 0.75, col, 2.2); if (ring) { for (let i = 0; i < 3; i++) { const k = frac(t * 3 + i / 3); narc(x, y, r + 8 + k * 16, -0.9 - Math.PI, 0.9 - Math.PI, C.amb, 2.2, 1 - k); narc(x, y, r + 8 + k * 16, -0.9, 0.9, C.amb, 2.2, 1 - k); } } }
function digits(str, x, y, size, col, a = 1) { X.save(); X.globalAlpha *= a; X.font = `900 ${size}px "Courier New", monospace`; X.textAlign = 'center'; X.textBaseline = 'middle'; X.shadowColor = col; X.shadowBlur = 14; X.fillStyle = col; X.fillText(str, x, y); X.shadowBlur = 0; X.fillStyle = '#fff'; X.globalAlpha *= 0.75; X.fillText(str, x, y); X.restore(); }
// ───────────────────────── 1. FAINÉANT ? ─────────────────────────
function s1(t, u) {
  bgNeon(t, { fy: GY, light: '#14101a', rgb: '255,170,90' });
  cone(270, 90, 120, GY, 'rgba(255,179,71,0.22)');
  const pt = prog(t, T.fain1 - 0.4, T.fain1 + 0.1);
  for (const [x, d] of [[62, 1], [128, 1], [412, -1], [478, -1]]) stick(x, GY, 1.15, { dir: d, col: '#48587a', w: 2.6, hands: [[56, -136 + 6 * Math.sin(t * 5 + x)], [30, -120]], alpha: 0.35 + 0.6 * pt, t });
  stick(270, GY, 1.55, { col: C.amb, t, hands: [[12, -126], [4, -112]], head: 0.28, slump: 0.6 });
  giant('FAINÉANT ?', t, T.fain1, C.red, { y: 420, size: 78 });
}
// ───────────────────────── 2. PAS TOI : la fenêtre noire ─────────────────────────
function s2(t, u) {
  bgNeon(t, { fy: GY, rgb: '127,216,255' });
  X.save(); X.globalAlpha = 0.4; X.font = '900 70px Nunito, Arial, sans-serif'; X.textAlign = 'center'; X.fillStyle = C.red; X.fillText('FAINÉANT', 270, 345); X.restore();
  const sl = prog(t, T.trompes - 0.05, T.trompes + 0.25); nline(120, 345 - 24, lerp(120, 420, eo(sl)), 345 - 24, C.red, 5, sl > 0 ? 1 : 0);
  const wp = prog(t, T.coup - 0.1, T.coup + 0.45);
  withAlpha(sm(wp), () => { windowN(300, 440, 190, 250, t, { moon: true, stars: 14 }); glow(395, 565, 200, 'rgba(255,179,71,0.12)', 1); });
  const turn = wp > 0 ? 1 : -1;
  stick(180, GY, 1.55, { dir: 1, col: C.amb, t, hands: wp > 0 ? [[58, -146 + 6 * Math.sin(t * 6)], [4, -112]] : [[12, -126], [4, -112]], head: wp > 0 ? 0 : 0.28, slump: wp > 0 ? 0.1 : 0.6 });
  giant('PAS TOI', t, T.trompes, C.white, { y: 262, size: 70, t1: T.coup + 0.1, core: '#ffffff' });
}
// ───────────────────────── 3. NUIT : le réveil ─────────────────────────
function s3(t, u) {
  bgNeon(t, { fy: GY, light: '#08101f', rgb: '70,120,255' });
  windowN(330, 300, 170, 210, t, { moon: true, stars: 16 });
  nline(60, GY, 500, GY, C.accD, 3, 0.6);
  // lit : cadre et matelas
  nrect(40, GY - 60, 250, 46, C.acc, 3, 1, 8); nline(40, GY - 60, 40, GY - 118, C.acc, 3.2); nrect(48, GY - 78, 62, 18, C.ivD, 2.4, 0.8, 8); nline(40, GY - 14, 40, GY, C.acc, 3); nline(290, GY - 14, 290, GY, C.acc, 3);
  const up = t >= T.leves - 0.15;
  if (!up) lying(150, GY - 62, 1.3, { col: C.acc, t }); else stick(150, GY - 60, 1.3, { sit: 1, col: C.acc, t, slump: 0.9, head: 0.3, hands: [[44, -52], [30, -50]] });
  // le réveil sonne
  const sh = t > T.alarm ? Math.sin(t * 55) * 1.8 : 0;
  X.save(); X.translate(sh, 0); clockN(110, 360, 42, 7, 0, C.amb, t > T.alarm && t < T.leves + 0.6, t); X.restore();
  digits('07:00', 110, 425, 26, C.amb);
  giant('NUIT', t, T.nuit1, C.acc, { y: 560, size: 120 });
}
// ───────────────────────── 4. NUIT : le retour ─────────────────────────
function s4(t, u) {
  bgNeon(t, { fy: GY, light: '#08101f', rgb: '70,120,255' });
  moonN(450, 250, 26, t); starsN(t, 20, 60, 500, 280, 18);
  const v = MAN.speed * 1.2, off = (u * v) % 270;
  for (let i = -1; i < 3; i++) lamp(i * 270 + 60 - off, t, 1);
  nrect(380 - off * 0.0, GY - 190, 130, 190, C.accD, 3, 0.8, 4); nline(370, GY - 190, 445, GY - 240, C.accD, 3, 0.8); nline(445, GY - 240, 520, GY - 190, C.accD, 3, 0.8);
  nrect(398, GY - 150, 34, 40, '#1b3a63', 2.4, 0.7, 3);
  stick(210, GY, 1.5, { walk: 1, ph: u / MAN.T, col: C.acc, t, slump: 0.8, head: 0.25 });
  digits('17:00', 110, 262, 34, C.ambD, 0.9);
  giant('NUIT', t, T.nuit2, C.acc, { y: 470, size: 120 });
}
// ───────────────────────── 5. 8 H ─────────────────────────
function s5(t, u) {
  bgNeon(t, { fy: 720, light: '#0a1424', floor: false });
  const x0 = 42, bw = 14, gap = 5.4, y = 560, h = 120, ap = sm(prog(u, 0, 0.4));
  label('UNE JOURNÉE', 270, 300, 14, C.greyL, ap, 4);
  for (let i = 0; i < 24; i++) {
    const x = x0 + i * (bw + gap), lit = i >= 9 && i < 17, k = lit ? eo(prog(t, T.huit - 0.65 + (i - 9) * 0.06, T.huit - 0.3 + (i - 9) * 0.06)) : 0;
    X.save(); X.globalAlpha = ap; nrect(x, y - h, bw, h, lit && k > 0.1 ? C.amb : '#21304c', lit && k > 0.1 ? 3 : 2, 1, 4); if (lit && k > 0) { X.globalAlpha = ap * k; X.fillStyle = 'rgba(255,179,71,0.35)'; X.fillRect(x + 1, y - h * k, bw - 2, h * k); } X.restore();
  }
  for (const [i, s] of [[0, '0 H'], [12, '12 H'], [23, '24 H']]) label(s, x0 + i * (bw + gap) + bw / 2, y + 34, 12, C.grey, ap, 1.5);
  label('PARIS · DÉCEMBRE', 270, y + 80, 14, C.ambL, sm(prog(t, T.huit, T.huit + 0.4)), 3);
  giant('8 H', t, T.huit - 0.12, C.amb, { y: 410, size: 150 });
}
// ───────────────────────── 6. MÉLATONINE ─────────────────────────
function s6(t, u) {
  bgNeon(t, { fy: GY, light: '#0b1226' });
  const mx = 280, wob = Math.sin(t * 1.3) * 5;
  stick(260, GY, 1.5, { col: C.acc, t, slump: 0.7, head: 0.3, hands: [[18, -100], [6, -96]] });
  const hy = GY - 285, my = hy - 66 + wob;
  nline(278, hy, mx, my + 24, C.accD, 2, 0.8);                                   // le fil qui retient la lune
  moonN(mx, my, 32, t, C.acc);
  for (let i = 0; i < 3; i++) { const k = frac(t * 0.5 + i / 3); X.globalAlpha = Math.sin(Math.PI * k); text('Z', 330 + i * 20 + k * 16, hy - 20 - k * 60 - i * 10, 22 + i * 6, C.acc, { weight: 900 }); X.globalAlpha = 1; }
  giant('MÉLATONINE', t, T.melato, C.acc, { y: 275, size: 70 });
  const tr = sm(prog(t, T.traine - 0.1, T.traine + 0.4)); if (tr > 0) { label('ELLE TRAÎNE…', 270, GY + 46, 20, C.ambL, tr, 4); }
}
// ───────────────────────── 7. +1 H ─────────────────────────
function s7(t, u) {
  bgNeon(t, { fy: GY, light: '#14100c', rgb: '255,160,60' });
  const fx = 270, fy = GY - 8;
  glow(fx, fy - 30, 240, 'rgba(255,160,60,0.38)', 0.9 + 0.1 * Math.sin(t * 9));
  for (let i = 0; i < 3; i++) { const s = 1 - i * 0.28, sw = Math.sin(t * 7 + i * 2) * 4 * s; neon(() => { X.moveTo(fx - 22 * s, fy); X.quadraticCurveTo(fx - 26 * s + sw, fy - 40 * s, fx + sw, fy - 72 * s); X.quadraticCurveTo(fx + 26 * s + sw, fy - 40 * s, fx + 22 * s, fy); }, i ? C.ambL : C.amb, 3 * s); }
  nline(fx - 40, fy + 4, fx + 40, fy - 8, C.ambD, 3.4); nline(fx - 40, fy - 8, fx + 40, fy + 4, C.ambD, 3.4);
  const L = [[90, GY + 6, 1.0, 0], [165, GY + 38, 1.05, 1], [380, GY + 38, 1.05, 2], [455, GY + 6, 1.0, 3]];
  for (const [x, y, s, i] of L) lying(x, y, s, { col: C.acc, t, ph: i * 1.7, alpha: 0.9 });
  for (let i = 0; i < 3; i++) { const k = frac(t * 0.4 + i / 3); X.globalAlpha = Math.sin(Math.PI * k) * 0.8; text('Z', 120 + i * 130 + (i % 2) * 150, GY - 40 - k * 70, 20, C.acc, { weight: 900 }); X.globalAlpha = 1; }
  clockN(270, 455, 40, 6, 0, C.ivD);
  giant('+1 H', t, T.heure, C.amb, { y: 330, size: 120 });
}
// ───────────────────────── 8. AGENDA ─────────────────────────
function s8(t, u) {
  bgNeon(t, { fy: GY, rgb: '127,216,255' });
  const rot = u * 0.9, cx = 150, cy = 480, R = 80;
  ncirc(cx, cy, R, C.acc, 3);
  const ic = [(x, y) => flake(x, y, 15, C.acc, t * 0.4, 2.2), (x, y) => { ncirc(x, y, 9, C.amb, 2.6); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; nline(x + Math.cos(a) * 13, y + Math.sin(a) * 13, x + Math.cos(a) * 19, y + Math.sin(a) * 19, C.amb, 2.2); } }, (x, y) => npoly([[x, y - 14], [x + 12, y], [x, y + 14], [x - 12, y]], '#5fe39a', 2.6, 1, true), (x, y) => npoly([[x, y - 14], [x + 11, y + 6], [x, y + 14], [x - 11, y + 6]], '#7fb8ff', 2.4, 1, true)];
  ic.forEach((f, i) => { const a = rot + i * Math.PI / 2; f(cx + Math.cos(a) * R, cy + Math.sin(a) * R); });
  label('TON CORPS', cx, cy + R + 44, 16, C.acc, 1, 3);
  const k = eob(prog(u, 0.1, 0.6)); X.save(); X.translate(390, 480); X.scale(0.6 + 0.4 * k, 0.6 + 0.4 * k); fillRR(-80, -100, 160, 200, 12, '#0d1322'); nrect(-80, -100, 160, 200, C.amb, 3, 1, 12); fillRR(-80, -100, 160, 44, 12, 'rgba(255,179,71,0.22)'); label('LUNDI', 0, -66, 24, C.amb, 1, 3); digits('7 H', 0, 6, 64, C.amb); label('TOUJOURS', 0, 68, 16, C.ambL, 1, 3); X.restore();
  label('TON AGENDA', 390, 480 + 140, 16, C.amb, sm(prog(t, T.agenda - 0.3, T.agenda)), 3);
  giant('AGENDA', t, T.agenda, C.amb, { y: 292, size: 92 });
}
// ───────────────────────── 9. DEHORS ─────────────────────────
function s9(t, u) {
  bgNeon(t, { fy: GY, light: '#0b1426' });
  const op = eo(prog(t, T.sors - 0.1, T.sors + 0.5));
  // mur et porte
  nrect(310, GY - 300, 170, 300, C.acc, 3.4, 1, 6);
  X.save(); X.beginPath(); X.rect(312, GY - 298, 166, 296); X.clip(); fillRR(312, GY - 298, 166, 296, 4, `rgba(255,200,110,${0.06 + 0.5 * op})`); X.restore();
  if (op > 0) { glow(395, GY - 150, 300, 'rgba(255,200,110,0.55)', op); for (let i = 0; i < 7; i++) { const a = -0.45 + i * 0.15; X.globalAlpha = 0.18 * op; X.fillStyle = '#ffd89a'; X.beginPath(); X.moveTo(395, GY - 150); X.lineTo(395 - Math.cos(a) * 520, GY - 150 - Math.sin(a) * 40 + (i - 3) * 60); X.lineTo(395 - Math.cos(a) * 520, GY - 150 - Math.sin(a) * 40 + (i - 3) * 60 + 26); X.closePath(); X.fill(); X.globalAlpha = 1; } }
  const door = 1 - op * 0.82; poly([[310, GY - 300], [310 + 170 * door, GY - 292], [310 + 170 * door, GY - 8], [310, GY]], 'rgba(10,20,40,0.95)'); npoly([[310, GY - 300], [310 + 170 * door, GY - 292], [310 + 170 * door, GY - 8], [310, GY]], C.acc, 3, 1, true);
  const wx = lerp(110, 300, eio(prog(t, T.sors + 0.1, T.dehors + 0.5)));
  stick(wx, GY, 1.5, { walk: t > T.sors ? 1 : 0, ph: (t - T.sors) / MAN.T, col: C.acc, t, slump: 0.4 * (1 - op), hands: undefined });
  const cl = sm(prog(t, T.nuages - 0.1, T.nuages + 0.4)); if (cl > 0) { withAlpha(cl, () => { glow(150, 385, 150, 'rgba(255,200,110,0.5)', 1); disc(150, 385, 26, 'rgba(255,214,140,0.95)'); for (const [x, y, w] of [[110, 400, 90], [180, 420, 80], [60, 430, 70]]) neon(() => { X.moveTo(x - w / 2, y); X.arc(x - w * 0.22, y, w * 0.22, Math.PI, 0); X.arc(x + w * 0.02, y - 6, w * 0.26, Math.PI, 0); X.arc(x + w * 0.3, y, w * 0.2, Math.PI, 0); X.lineTo(x + w / 2, y); X.closePath(); }, C.ivD, 2.6); }); }
  giant('DEHORS', t, T.dehors, C.amb, { y: 330, size: 104 });
}
// ───────────────────────── 10. MÉDECIN ─────────────────────────
function s10(t, u) {
  bgNeon(t, { fy: GY, light: '#0a1222', floor: false });
  snow(t, 26, '#bfe6ff', 0.7);
  const k = eob(prog(u, 0.05, 0.5)); X.save(); X.translate(270, 480); X.scale(k, k);
  ncirc(0, 0, 120, C.acc, 3.6); const cp = 20; neon(() => { X.moveTo(-cp, -62); X.lineTo(cp, -62); X.lineTo(cp, -cp); X.lineTo(62, -cp); X.lineTo(62, cp); X.lineTo(cp, cp); X.lineTo(cp, 62); X.lineTo(-cp, 62); X.lineTo(-cp, cp); X.lineTo(-62, cp); X.lineTo(-62, -cp); X.lineTo(-cp, -cp); X.closePath(); }, C.acc, 4);
  X.restore();
  giant('MÉDECIN', t, T.medecin, C.white, { y: 290, size: 86 });
  label('DÉPRESSION SAISONNIÈRE', 270, 680, 18, C.ambL, sm(prog(t, T.depress - 0.1, T.depress + 0.4)), 4);
}
// ───────────────────────── 11. HIVER ─────────────────────────
function s11(t, u) {
  bgNeon(t, { fy: GY, light: '#0a1830', rgb: '127,216,255', floorCol: 'rgba(127,216,255,0.35)' });
  snow(t, 60, '#ffffff', 1);
  const f1 = T.fain2, hv = T.hiver, out = sm(prog(t, hv - 0.15, hv + 0.05));
  const sc = 1 + 0.03 * prog(t, hv, TOUT);
  X.save(); X.translate(270, 480); X.scale(sc, sc); X.translate(-270, -480);
  stick(270, GY, 1.55, { col: C.acc, t, hands: [[-4, -90], [-6, -88]], head: 0 });
  if (t >= f1) { const g = (1 - out); X.save(); X.globalAlpha = g; const jit = (t - f1 < 0.4 ? (hash(Math.floor(t * 30), 3) - 0.5) * 6 : 0); giant('FAINÉANT', t, f1, C.red, { y: 330, size: 84, x: 270 + jit }); nline(110, 335, lerp(110, 430, eo(prog(t, f1 + 0.5, f1 + 0.8))), 335, C.red, 6, prog(t, f1 + 0.5, f1 + 0.52) > 0 ? 1 : 0); X.restore(); }
  if (t >= hv) { for (let i = 0; i < 5; i++) flake(80 + i * 95 + Math.sin(t + i) * 8, 220 + ((i * 53) % 60) + Math.cos(t * 0.8 + i) * 6, 18 + (i % 3) * 8, C.acc, t * 0.3 + i, 2.4); giant('HIVER', t, hv, C.acc, { y: 400, size: 150, core: '#e9f9ff' }); }
  X.restore();
}
// ───────────────────────── montage ─────────────────────────
function buildScenes() {
  const w = (id, m, k = 0) => wt(id, m, k);
  T = { fain1: w('i1', 'fainéant'), trompes: w('i2', 'trompes'), coup: w('i2', 'coupable'), leves: w('a1', 'lèves'), nuit1: w('a1', 'nuit'), alarm: 0, nuit2: w('a2', 'nuit'), huit: w('a3', 'huit'), melato: w('b1', 'mélatonine'), traine: w('b1', 'traîne'),
    heure: w('c1', 'heure'), agenda: w('c3', 'agenda'), sors: w('d1', 'sors'), dehors: w('d1', 'dehors'), nuages: w('d2', 'nuages'), medecin: w('e1', 'médecin'), depress: w('e1', 'dépression'), fain2: w('f1', 'fainéant'), hiver: w('f2', 'hiver') };
  T.alarm = w('a1', 'Tu') - 0.05;
  const at = (id, m, d = 0.08) => w(id, m) - d;
  scene('s1', 0, s1); scene('s2', at('i2', 'Tu'), s2); scene('s3', at('a1', 'Tu'), s3); scene('s4', at('a2', 'Tu'), s4); scene('s5', at('a3', 'À'), s5); scene('s6', at('b1', 'Moins'), s6);
  scene('s7', at('c1', 'Et'), s7); scene('s8', at('c2', 'Ton'), s8); scene('s9', at('d1', 'Alors'), s9); scene('s10', at('e1', 'Et'), s10); scene('s11', at('f1', 'Tu'), s11);
  CREAM = () => false;
  ev(T.fain1, 'hit', 1); ev(T.trompes, 'whoosh', 0.5); ev(T.trompes + 0.15, 'slash', 1); ev(T.coup, 'glow', 1);
  ev(T.alarm, 'alarm', 1.2); ev(T.leves, 'whoosh', 0.3); ev(T.nuit1, 'hit', 1.1); for (let q = at('a2', 'Tu') + 0.4; q < at('a3', 'À') - 0.1; q += 0.5) ev(q, 'step', 0.6); ev(T.nuit2, 'hit', 1.1);
  for (let i = 0; i < 8; i++) ev(T.huit - 0.65 + i * 0.06, 'bar', 0.7); ev(T.huit - 0.12, 'hit', 1.3); ev(T.melato, 'hit', 0.9); ev(T.melato + 0.05, 'drone', 1); ev(T.heure, 'hit', 1.1); ev(at('c1', 'Et'), 'flame', 1);
  ev(T.agenda, 'hit', 1); ev(T.sors, 'door', 1); ev(T.dehors, 'hit', 1); ev(T.dehors + 0.1, 'glow', 1); ev(T.nuages, 'chime', 0.8); ev(T.medecin, 'hit', 0.7);
  ev(T.fain2, 'hit', 1); ev(T.fain2 + 0.5, 'slash', 1); ev(T.hiver, 'frost', 1.4); ev(T.hiver, 'hit', 1.5); ev(T.hiver + 0.1, 'chime', 1);
}
