'use strict';
/* ═════════════════════════════════════════════════════════════════════════════════════════════
   scenes.js : les onze scènes de « Pourquoi on écoute de la musique triste quand on est triste » (unités de 540 × 960), calées sur la voix (wt) ; puis la sortie « RAISINS ».
     1 rue la nuit, journée difficile (i1)        2 le téléphone, la chanson la plus triste (i2, i3)      3 joie ou larmes ? (a1, a2)         4 les chercheurs (a3)
     5 772 personnes, plus de la moitié (b1)      6 nostalgie plutôt que tristesse (b2)                   7 quatre bénéfices (c1)             8 sans danger (d1 : un plan clair)
     9 les plus empathiques (d2)                  10 en boucle : le ressassement (fin)                    11 « quelle chanson t'a déjà sauvé ? » (fin2 + carton)
   ═════════════════════════════════════════════════════════════════════════════════════════════ */
const GY = 700;                                                                // ligne de sol des mannequins
// ───────────────────────── éléments partagés ─────────────────────────
const SKY = (() => { const r = rng(7), b = []; let x = 0; for (let i = 0; i < 18; i++) { const w = 34 + Math.floor(r() * 38), h = 60 + Math.floor(r() * 150); b.push({ x, w, h, seed: Math.floor(r() * 9999) }); x += w + (r() < 0.3 ? 12 : 2); } return { b, period: x }; })();
function skyline(off, base, col, win, t, k = 1) {
  const n = Math.ceil(DW / SKY.period) + 2;
  for (let c = -1; c < n; c++) for (const b of SKY.b) {
    const x = c * SKY.period + b.x - ((off % SKY.period) + SKY.period) % SKY.period; if (x > DW || x + b.w < 0) continue;
    const h = b.h * k; X.fillStyle = col; X.fillRect(x, base - h, b.w, h);
    for (let wy = base - h + 8; wy < base - 12; wy += 14) for (let wx = x + 5; wx < x + b.w - 7; wx += 11) { const q = hash(Math.floor(wx - x) + Math.floor(wy) * 31, b.seed); if (q > 0.62) { const on = q > 0.93 ? (Math.sin(t * 1.3 + q * 40) > 0 ? 1 : 0.25) : 1; X.globalAlpha = 0.85 * on; X.fillStyle = win; X.fillRect(wx, wy, 5, 7); X.globalAlpha = 1; } }
  }
}
function moon(x, y, r, t) { glow(x, y, r * 3.6, 'rgba(242,168,59,0.42)', 0.8 + 0.08 * Math.sin(t * 1.2)); disc(x, y, r, C.amb); disc(x - r * 0.28, y - r * 0.22, r * 0.78, 'rgba(255,214,138,0.55)'); }
function sparkle(x, y, r, col, a = 1) { X.save(); X.globalAlpha *= a; X.beginPath(); X.moveTo(x, y - r); X.quadraticCurveTo(x + r * 0.12, y - r * 0.12, x + r, y); X.quadraticCurveTo(x + r * 0.12, y + r * 0.12, x, y + r); X.quadraticCurveTo(x - r * 0.12, y + r * 0.12, x - r, y); X.quadraticCurveTo(x - r * 0.12, y - r * 0.12, x, y - r); X.fillStyle = col; X.fill(); X.restore(); }
function rainDrops(x0, y0, w, h, t, n, col, sp = 1.4) { for (let i = 0; i < n; i++) { const k = frac(t * sp + hash(i, 3)), x = x0 + hash(i, 5) * w, y = y0 + k * h; line(x, y, x - 2, y + 9, col, 1.4); } }
function note(x, y, s, col, a = 1) { X.save(); X.globalAlpha *= a; ell(x, y, 5.4 * s, 4 * s, col, -0.4); line(x + 4.6 * s, y - 1 * s, x + 4.6 * s, y - 17 * s, col, 1.8 * s); X.beginPath(); X.moveTo(x + 4.6 * s, y - 17 * s); X.quadraticCurveTo(x + 11 * s, y - 14 * s, x + 9 * s, y - 7 * s); X.strokeStyle = col; X.lineWidth = 1.8 * s; X.stroke(); X.restore(); }
function label(s, x, y, size, col, a = 1, sp = 1.5) { text(s, x, y, size, col, { alpha: a, spacing: sp }); }
function card(x, y, w, h, a = 1, col = C.card) { X.save(); X.globalAlpha *= a; fillRR(x - w / 2, y - h / 2, w, h, 16, col); strokeRR(x - w / 2, y - h / 2, w, h, 16, 'rgba(255,255,255,0.09)', 1.2); X.restore(); }
function tearPath(x, y, r) { X.beginPath(); X.moveTo(x, y - r * 1.5); X.bezierCurveTo(x + r * 0.2, y - r * 0.9, x + r, y - r * 0.2, x + r, y + r * 0.35); X.arc(x, y + r * 0.35, r, 0, Math.PI); X.bezierCurveTo(x - r, y - r * 0.2, x - r * 0.2, y - r * 0.9, x, y - r * 1.5); X.closePath(); }
function bars(x, y, n, w, gap, h, t, col, ph = 0, k = 1) { for (let i = 0; i < n; i++) { const a = 0.35 + 0.65 * Math.abs(Math.sin(t * 3.1 + i * 0.7 + ph) * Math.cos(t * 1.3 + i * 0.31)); const hh = h * a * k; fillRR(x + i * (w + gap), y - hh / 2, w, Math.max(2, hh), w / 2, col); } }
function fingerTap(x, y, p) { /* p 0..1 : approche, appui, retrait */ const a = Math.sin(Math.PI * clamp(p)); X.save(); X.translate(x + 26 * (1 - a), y + 34 + 30 * (1 - a)); X.rotate(-0.5); fillRR(-9, -4, 18, 70, 9, C.iv); X.restore(); }
// ───────────────────────── 1. la rue, la nuit ─────────────────────────
let T = {};                                                                    // repères de voix (remplis par buildScenes)
function sc1(t, u) {
  bgDark(t, { gx: u * 18, cy: 520 });
  const sp = MAN.speed * 1.18;
  moon(420, 330, 26, t);
  skyline(u * sp * 0.22 + 120, GY - 40, '#1b1a22', '#6b6240', t, 1.0);
  skyline(u * sp * 0.5, GY - 2, '#23222b', C.amb, t, 0.78);
  X.fillStyle = '#1a1a21'; X.fillRect(0, GY - 2, DW, DH); line(0, GY - 2, DW, GY - 2, '#34333d', 2, 'butt');
  for (let i = -1; i < 14; i++) { const x = i * 56 - (u * sp) % 56; line(x, GY + 26, x + 22, GY + 26, '#2e2d37', 3, 'butt'); }
  const m = man(250, GY - 6, 1.18, { walk: 1, ph: u / MAN.T, slump: 0.8, t, shadow: 0.9 });
  // le nuage de la journée difficile, qui suit sa tête
  const cx = m.head[0] + 8 + 3 * Math.sin(t * 1.2), cy = m.head[1] - 52, g = prog(u, 0.2, 1.0);
  withAlpha(g, () => { cloud(cx, cy, 120, 56, '#24232c', 'rgba(255,255,255,0.07)'); rainDrops(cx - 40, cy + 22, 80, 46, t, 7, 'rgba(165,140,240,0.55)'); });
}
// ───────────────────────── 2. le téléphone ─────────────────────────
const SONGS = [['Soleil d\'août', '3:12', '#8a6a2a'], ['On danse', '2:58', '#2f6a60'], ['Matin clair', '3:30', '#3b5a8a'], ['Pluie sur la ville', '4:05', '#4a4470'], ['Le dernier soir', '3:47', C.accD]];
function sc2(t, u) {
  bgDark(t, { cy: 500 });
  const slide = (1 - eob(prog(u, 0, 0.5))) * 260, px = 270, pw = 240, ph = 470, top = 250 - 4 + slide * 0.0 + slide;
  const tap = T.lances, row = 4, play = prog(t, tap + 0.12, tap + 0.55);
  glow(px, top + ph / 2, 260, 'rgba(109,79,208,0.18)', 0.5 + 0.5 * play);
  fillRR(px - pw / 2, top, pw, ph, 30, '#0c0c10'); strokeRR(px - pw / 2, top, pw, ph, 30, '#3a3944', 3); fillRR(px - 28, top + 9, 56, 10, 5, '#050507');
  X.save(); rr(px - pw / 2 + 8, top + 28, pw - 16, ph - 40, 22); X.clip();
  fillRR(px - pw / 2 + 8, top + 28, pw - 16, ph - 40, 22, '#121217');
  label('PLAYLIST', px - pw / 2 + 24, top + 54, 13, C.greyL, 1, 2); X.save(); X.textAlign = 'left'; X.restore();
  const yRows = top + 76;
  for (let i = 0; i < 5; i++) {
    const ry = yRows + i * 58, hl = i === row ? sm(prog(t, tap, tap + 0.2)) : 0, appear = sm(prog(u, 0.25 + i * 0.07, 0.5 + i * 0.07));
    X.save(); X.globalAlpha = appear * (1 - 0.0 * play); fillRR(px - pw / 2 + 16, ry, pw - 32, 50, 12, hl ? `rgba(165,140,240,${0.12 + 0.18 * hl})` : '#17171d');
    fillRR(px - pw / 2 + 24, ry + 7, 36, 36, 9, SONGS[i][2]); text(SONGS[i][0], px - pw / 2 + 70, ry + 25, 15, i === row ? C.white : C.greyL, { align: 'left', weight: 800 }); text(SONGS[i][1], px - pw / 2 + 70, ry + 41, 11, C.grey, { align: 'left', weight: 800 });
    if (i === row && hl > 0.3) { const bw = 3; for (let b = 0; b < 4; b++) fillRR(px + pw / 2 - 60 + b * 7, ry + 36 - (8 + 14 * Math.abs(Math.sin(t * 5 + b))) * hl, bw, (8 + 14 * Math.abs(Math.sin(t * 5 + b))) * hl, 1.5, C.acc); }
    X.restore();
  }
  // le lecteur monte sur « lances »
  const pp = eo(prog(t, tap + 0.2, tap + 0.7));
  if (pp > 0) {
    X.save(); X.translate(0, (1 - pp) * 300); fillRR(px - pw / 2 + 8, top + 300, pw - 16, 190, 22, '#15141b');
    fillRR(px - 40, top + 316, 80, 80, 14, C.accD); ell(px - 8, top + 350, 18, 14, 'rgba(255,255,255,0.12)'); ring(px, top + 356, 20, 'rgba(255,255,255,0.5)', 1.5);
    text('Le dernier soir', px, top + 418, 16, C.white, { weight: 800 }); bars(px - 66, top + 448, 12, 6, 4, 34, t, C.acc);
    line(px - 82, top + 475, px + 82, top + 475, 'rgba(255,255,255,0.14)', 2); line(px - 82, top + 475, px - 82 + 164 * clamp((t - tap) / 14), top + 475, C.acc, 2); X.restore();
  }
  X.restore();
  // pouce
  const fp = prog(t, tap - 0.5, tap + 0.5); if (fp > 0 && fp < 1) fingerTap(px + 30, yRows + row * 58 + 18, fp);
  if (hlpulse(t, tap)) { ring(px, yRows + row * 58 + 25, 10 + 60 * ((t - tap) * 2.2), 'rgba(165,140,240,0.7)', 2); }
  // fil du casque
  X.beginPath(); X.moveTo(px, top + ph - 4); X.bezierCurveTo(px - 30, top + ph + 30, px + 40, top + ph + 60, px - 10, DH); X.strokeStyle = C.acc; X.lineWidth = 2; X.globalAlpha = play; X.stroke(); X.globalAlpha = 1;
  // « Pourquoi ? »
  const q = prog(t, T.pourquoi - 0.05, T.pourquoi + 0.35);
  if (q > 0) { for (let i = 0; i < 3; i++) { const k = frac((t - T.pourquoi) * 0.7 + i / 3); ring(px, 535, 40 + k * 190, `rgba(165,140,240,${0.5 * (1 - k)})`, 2); } withAlpha(clamp(q * 2), () => { text('?', px, 580 + (1 - eob(q)) * 30, 220 * (0.5 + 0.5 * eob(q)), C.acc, { weight: 900 }); }); }
}
const hlpulse = (t, t0) => t > t0 && t < t0 + 0.5;
// ───────────────────────── 3. joie ou larmes ─────────────────────────
function sc3(t, u) {
  bgDark(t, { cy: 480 });
  const jo = prog(t, T.joie - 0.1, T.joie + 0.35), la = prog(t, T.larmes - 0.1, T.larmes + 0.35), ap = sm(prog(u, 0.2, 0.7));
  // carte JOIE
  const dim = 1 - 0.55 * la;
  X.save(); X.globalAlpha = ap * dim; card(145, 425, 196, 270);
  glow(145, 395, 120, 'rgba(242,168,59,0.28)', 0.3 + 0.7 * jo);
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + t * 0.4; line(145 + Math.cos(a) * 46, 395 + Math.sin(a) * 46, 145 + Math.cos(a) * (60 + 6 * jo), 395 + Math.sin(a) * (60 + 6 * jo), C.amb, 3); }
  disc(145, 395, 36, C.amb); disc(138, 388, 30, 'rgba(255,214,138,0.5)');
  label('JOIE', 145, 493, 22, C.amb, 1, 3); X.restore();
  // carte LARMES
  X.save(); X.globalAlpha = ap; card(395, 425, 196, 270, 1, la > 0.5 ? '#201d2e' : C.card);
  glow(395, 395, 120, 'rgba(165,140,240,0.3)', 0.25 + 0.75 * la);
  tearPath(395, 403, 30); X.fillStyle = C.acc; X.fill(); tearPath(388, 399, 18); X.fillStyle = 'rgba(255,255,255,0.28)'; X.fill();
  for (let i = 0; i < 3; i++) { const k = frac(t * 0.6 + i / 3); ring(395, 425, 20 + k * 75, `rgba(165,140,240,${0.35 * (1 - k) * la})`, 2); }
  label('LARMES', 395, 493, 22, C.acc, 1, 3); X.restore();
  // le mannequin tourne le dos à la joie et marche vers les larmes
  const wk = eio(prog(t, T.larmes - 0.7, T.larmes + 1.2)), mx = lerp(270, 330, wk) + 0, ph = u / MAN.T;
  man(mx, 748, 0.95, { walk: wk > 0 && wk < 1 ? 1 : 0.0, ph, dir: 1, slump: 0.5, t, phones: sm(prog(t, T.larmes, T.larmes + 0.5)) });
  withAlpha(sm(prog(t, T.larmes + 0.3, T.larmes + 0.8)), () => { text('?', 345, 590, 40, C.greyL, { weight: 900 }); });
}
// ───────────────────────── 4. les chercheurs ─────────────────────────
function sc4(t, u) {
  bgDark(t, { cy: 480 });
  const ap = eob(prog(u, 0.1, 0.7)), ph = prog(t, T.etonn - 0.4, T.etonn + 0.4);
  X.save(); X.translate(270, 505); X.scale(ap, ap); card(0, 0, 250, 330, 1, '#1d1c24');
  label('ENQUÊTE', 0, -128, 13, C.greyL, 1, 3);
  const hs = [0.34, 0.62, 0.46, 0.84, 0.56];
  for (let i = 0; i < 5; i++) { const g = eo(prog(u, 0.7 + i * 0.28, 1.2 + i * 0.28)); fillRR(-92 + i * 38, 100 - 190 * hs[i] * g, 24, 190 * hs[i] * g, 5, i === 3 ? C.amb : C.acc); }
  line(-102, 102, 102, 102, 'rgba(255,255,255,0.25)', 2);
  text(ph > 0.5 ? '!' : '?', 0, -62, 70, ph > 0.5 ? C.amb : C.acc, { weight: 900 });
  X.restore();
  const aw = sm(prog(u, 0.1, 0.6));
  withAlpha(aw, () => {
    man(92, GY + 30, 1.0, { dir: 1, t, coat: 1, glasses: 1, hands: [[56, -112], [10, -90]], shadow: 0.8, phones: 0 });
    man(448, GY + 30, 1.0, { dir: -1, t, coat: 1, glasses: 1, hands: [[50, -128], [10, -96]], shadow: 0.8 });
  });
  withAlpha(0.9, () => { const bx = 270, by = 505; for (let i = 0; i < 2; i++) { const a = 0.5 + 0.5 * Math.sin(t * 2 + i * 2); sparkle(bx + (i ? 150 : -150), by - 160 + 20 * i, 6 + 3 * a, C.accL, 0.8); } });
}
// ───────────────────────── 5. 772 personnes ─────────────────────────
function sc5(t, u) {
  bgDark(t, { cy: 470 });
  const cols = 28, N = 772, sp = 12.4, x0 = 270 - (cols - 1) * sp / 2, y0 = 270, lit = Math.round(N * 0.54 * eio(prog(t, T.moitie - 1.6, T.moitie + 0.6)));
  const ap = prog(u, 0, 1.0);
  label('ENQUÊTE EN LIGNE', 270, 244, 13, C.greyL, 1, 3);
  for (let i = 0; i < N; i++) {
    const cx = x0 + (i % cols) * sp, cy = y0 + Math.floor(i / cols) * sp, a = clamp(ap * 3 - (i / N) * 2);
    if (a <= 0) continue; const on = i < lit; X.globalAlpha = a;
    if (on) { disc(cx, cy, 4.4, C.acc); if (i > lit - 12) glow(cx, cy, 14, 'rgba(165,140,240,0.7)', 0.8); } else disc(cx, cy, 3.6, '#34333f');
  }
  X.globalAlpha = 1;
  const pc = Math.round(100 * lit / N * (0.54 / 0.54));
  const nShown = clamp(lit / (N * 0.54));
  text(Math.round(54 * nShown) + ' %', 270, 690, 78, C.acc, { weight: 900 }); label('DE 772 PERSONNES', 270, 722, 15, C.greyL, 1, 3);
}
// ───────────────────────── 6. nostalgie plutôt que tristesse ─────────────────────────
function sc6(t, u) {
  bgDark(t, { cy: 480, light: '#201b25' });
  const nos = eob(prog(t, T.nostal - 0.3, T.nostal + 0.5)), ap = sm(prog(u, 0.1, 0.6)), fade = 1 - 0.55 * sm(prog(t, T.nostal - 0.2, T.nostal + 0.4)), CX = 355, CY = 500;
  glow(CX, CY, 300, 'rgba(242,168,59,0.3)', nos);
  // TRISTESSE : un petit disque gris sous la pluie
  X.save(); X.globalAlpha = ap * fade; disc(150, 520, 74, '#262530'); ring(150, 520, 74, 'rgba(255,255,255,0.12)', 1.5);
  cloud(150, 492, 90, 40, '#383742', null); rainDrops(118, 508, 64, 48, t, 7, 'rgba(165,140,240,0.5)'); label('TRISTESSE', 150, 566, 14, C.greyL, 1, 3); X.restore();
  // NOSTALGIE : l'anneau pointillé, puis le grand disque ambre
  X.save(); X.globalAlpha = ap * (1 - clamp(nos * 2)); X.setLineDash([5, 7]); X.beginPath(); X.arc(CX, CY, 62, 0, TAU); X.strokeStyle = 'rgba(242,168,59,0.5)'; X.lineWidth = 2; X.stroke(); X.setLineDash([]); X.restore();
  const R = 62 + 62 * nos; X.save(); X.globalAlpha = clamp(nos * 2); disc(CX, CY, R, C.amb); disc(CX - 10, CY - 12, R * 0.82, 'rgba(255,224,160,0.45)'); ring(CX, CY, R + 8 + 4 * Math.sin(t * 2), 'rgba(242,168,59,0.35)', 2); X.restore();
  withAlpha(clamp(nos * 2 - 0.4), () => label('NOSTALGIE', CX, CY + 8, 26, C.ink, 1, 3));
  for (let i = 0; i < 6; i++) {
    const k = prog(t, T.nostal + 0.3 + i * 0.35, T.nostal + 3.6 + i * 0.35); if (k <= 0 || k >= 1) continue;
    const x = 215 + hash(i, 11) * 270, y = 700 - k * 440, a = Math.sin(Math.PI * k), rot = (hash(i, 2) - 0.5) * 0.5 + Math.sin(t + i) * 0.05;
    X.save(); X.translate(x, y); X.rotate(rot); X.globalAlpha = a * 0.95; fillRR(-27, -32, 54, 64, 3, '#efe3c6'); const g = X.createLinearGradient(0, -26, 0, 14); g.addColorStop(0, '#d9a24a'); g.addColorStop(1, '#6a4a2a'); X.fillStyle = g; X.fillRect(-23, -28, 46, 44);
    ell(0, -6, 5, 6, 'rgba(30,20,10,0.55)'); ell(0, 8, 9, 10, 'rgba(30,20,10,0.5)'); X.restore();
  }
}
// ───────────────────────── 7. quatre bénéfices ─────────────────────────
function sc7(t, u) {
  bgDark(t, { cy: 480 });
  const P4 = [[145, 365], [395, 365], [145, 605], [395, 605]], ts = [T.imag, T.regul, T.empa, T.aucune];
  const NAMES = ['IMAGINATION', 'RÉGULATION', 'EMPATHIE', 'SANS CONSÉQUENCE'];
  for (let i = 0; i < 4; i++) {
    const k = eob(prog(t, ts[i] - 0.15, ts[i] + 0.45)), [cx, cy] = P4[i], v = t - ts[i];
    if (k < 1) { X.save(); X.globalAlpha = sm(prog(u, 0.1 + i * 0.1, 0.5 + i * 0.1)) * (1 - clamp(k * 2)) * 0.6; X.setLineDash([6, 7]); strokeRR(cx - 111, cy - 107, 222, 214, 16, 'rgba(255,255,255,0.22)', 1.5); X.setLineDash([]); text(String(i + 1), cx, cy + 16, 58, 'rgba(255,255,255,0.12)', { weight: 900 }); X.restore(); }
    if (k <= 0) continue;
    X.save(); X.translate(cx, cy); X.scale(k, k); X.globalAlpha = clamp(k * 1.5); card(0, 0, 222, 214);
    label(NAMES[i], 0, 88, 14, C.white, 1, 2);
    X.save(); X.translate(0, -16);
    if (i === 0) { cloud(0, 0, 130, 64, '#2b2a36', 'rgba(255,255,255,0.12)'); for (const [sx, sy, sr, ph] of [[-34, -6, 7, 0], [10, -16, 10, 1.4], [38, 6, 6, 2.6]]) sparkle(sx, sy, sr * (0.8 + 0.4 * Math.sin(t * 3 + ph)), C.accL); ell(-4, 52, 12, 4, 'rgba(0,0,0,0.3)'); line(-18, 34, -26, 46, '#3a3944', 3); disc(-26, 48, 5, '#3a3944'); }
    if (i === 1) { X.beginPath(); X.arc(0, 28, 62, Math.PI, TAU); X.strokeStyle = '#34333f'; X.lineWidth = 10; X.lineCap = 'round'; X.stroke(); const a = eio(clamp(v / 1.4)); X.beginPath(); X.arc(0, 28, 62, Math.PI, Math.PI + Math.PI * a); X.strokeStyle = C.acc; X.stroke(); const na = Math.PI + Math.PI * a; line(0, 28, Math.cos(na) * 52, 28 + Math.sin(na) * 52, C.white, 3); disc(0, 28, 6, C.white); }
    if (i === 2) { const dd = 24 * (1 - 0.3 * Math.sin(v * 2)); disc(-dd - 14, 6, 22, C.iv); disc(dd + 14, 6, 22, C.iv); X.beginPath(); X.moveTo(-dd - 4, 26); X.quadraticCurveTo(0, 56 + 4 * Math.sin(v * 3), dd + 4, 26); X.strokeStyle = C.acc; X.lineWidth = 2.5; X.stroke(); disc(-dd - 4, 24, 4, C.acc); disc(dd + 4, 24, 4, C.acc); const hb = 1 + 0.15 * Math.sin(v * 7); X.save(); X.translate(0, -34); X.scale(hb, hb); X.beginPath(); X.moveTo(0, 8); X.bezierCurveTo(-18, -6, -10, -20, 0, -10); X.bezierCurveTo(10, -20, 18, -6, 0, 8); X.fillStyle = C.amb; X.fill(); X.restore(); }
    if (i === 3) { X.save(); X.beginPath(); X.rect(-100, -70, 200, 150); X.clip(); rainDrops(-84, -66, 168, 120, t, 12, 'rgba(165,140,240,0.55)', 1.1); X.restore(); X.beginPath(); X.arc(0, 40, 62, Math.PI, TAU); X.fillStyle = 'rgba(242,168,59,0.1)'; X.fill(); X.strokeStyle = C.amb; X.lineWidth = 2.5; X.stroke(); line(-64, 40, 64, 40, C.amb, 2.5); man(0, 40, 0.28, { sit: 1, t, shadow: 0, phones: 1, dir: 1 }); }
    X.restore(); X.restore();
  }
}
// ───────────────────────── 8. sans danger (le plan clair) ─────────────────────────
function sc8(t, u) {
  const rev = eio(prog(t, T.danger - 0.35, T.danger + 0.45));                  // révélation circulaire du plan crème
  bgDark(t, { cy: 480 }); rainDrops(0, 250, DW, 470, t, 26, 'rgba(165,140,240,0.4)', 1.3);
  if (rev > 0) { X.save(); X.beginPath(); X.arc(270, 520, rev * 760, 0, TAU); X.clip(); bgCream(); X.restore(); }
  const cr = rev;
  // rayons du plan clair
  if (cr > 0) { X.save(); X.globalAlpha = cr * 0.9; X.translate(270, 500); X.rotate(t * 0.04); for (let i = 0; i < 28; i++) { const a = i / 28 * TAU; X.beginPath(); X.moveTo(0, 0); X.lineTo(Math.cos(a - 0.02) * 620, Math.sin(a - 0.02) * 620); X.lineTo(Math.cos(a + 0.02) * 620, Math.sin(a + 0.02) * 620); X.closePath(); X.fillStyle = 'rgba(242,168,59,0.16)'; X.fill(); } X.restore(); }
  // sol et dôme
  const dome = eo(prog(u, 0.3, 1.1));
  X.save(); X.globalAlpha = dome; X.beginPath(); X.arc(270, GY - 6, 190, Math.PI, TAU); X.closePath(); X.fillStyle = cr > 0.5 ? 'rgba(255,255,255,0.45)' : 'rgba(242,168,59,0.09)'; X.fill(); X.strokeStyle = C.amb; X.lineWidth = 3; X.stroke(); X.restore();
  X.fillStyle = cr > 0.5 ? '#cfc7b2' : '#1a1a21'; X.fillRect(0, GY - 6, DW, DH); line(0, GY - 6, DW, GY - 6, cr > 0.5 ? C.ink : '#34333d', 2.5, 'butt');
  man(250, GY - 8, 1.25, { sit: 1, phones: 1, t, dir: 1, slump: 0.2, shadow: 0.6, hands: [[44, -62], [10, -70]], cable: [44, -62] });
  for (let i = 0; i < 4; i++) { const k = frac(t * 0.35 + i * 0.27); note(190 + i * 40 + Math.sin(t * 2 + i) * 6, GY - 240 - k * 110, 0.9, cr > 0.5 ? C.accD : C.acc, Math.sin(Math.PI * k)); }
  if (cr > 0.4) withAlpha(cr, () => { label('SANS DANGER', 270, 262, 20, C.ink, 1, 4); });
}
// ───────────────────────── 9. les plus empathiques ─────────────────────────
function sc9(t, u) {
  bgDark(t, { cy: 480 });
  const lt = eio(prog(t, T.empath - 0.3, T.apprec + 0.6)), ap = sm(prog(u, 0.1, 0.6));
  // le curseur d'empathie
  X.save(); X.globalAlpha = ap; label('EMPATHIE', 270, 268, 15, C.greyL, 1, 4); fillRR(70, 284, 400, 10, 5, '#2a2933'); fillRR(70, 284, 400 * lt, 10, 5, C.acc); disc(70 + 400 * lt, 289, 10, C.white); glow(70 + 400 * lt, 289, 40, 'rgba(165,140,240,0.7)', 0.6); X.restore();
  // la foule : six mannequins qui s'allument un par un
  for (let i = 0; i < 6; i++) {
    const x = 70 + i * 80, k = sm(prog(lt, i / 6 * 0.9, i / 6 * 0.9 + 0.22)), y = GY + 34 - (i % 2) * 26, s = 0.98;
    X.save(); X.globalAlpha = ap; glow(x, y - 90, 90, 'rgba(165,140,240,0.5)', k);
    man(x, y, s, { tone: k > 0.5 ? 'iv' : 'grey', phones: k, t, dir: i % 2 ? -1 : 1, shadow: 0.5, breath: 1 }); X.restore();
    for (let j = 0; j < 2; j++) { const q = frac(t * 0.5 + i * 0.31 + j * 0.5); note(x - 8 + j * 12, y - 190 * s - q * 70, 0.7, C.accL, k * Math.sin(Math.PI * q)); }
  }
}
// ───────────────────────── 10. en boucle : le ressassement ─────────────────────────
function sc10(t, u) {
  bgDark(t, { cy: 480 });
  const ru = prog(t, T.ressas - 0.2, T.ressas + 1.6), calm = prog(t, T.apaiser - 0.1, T.apaiser + 0.9), ap = sm(prog(u, 0.1, 0.6));
  const a = u * 1.15, ox = 270, oy = 560, rx = 135, ry = 24;                   // il tourne en rond
  X.save(); X.globalAlpha = ap; X.setLineDash([6, 8]); X.beginPath(); X.ellipse(ox, oy + 120, rx, ry + 30, 0, 0, TAU); X.strokeStyle = 'rgba(165,140,240,0.35)'; X.lineWidth = 2; X.stroke(); X.setLineDash([]); X.restore();
  const mx = ox + Math.cos(a) * rx, my = oy + 120 + Math.sin(a) * (ry + 30), dir = -Math.sin(a) >= 0 ? 1 : -1;
  // flèche circulaire autour du mannequin
  X.save(); X.globalAlpha = ap; X.beginPath(); X.arc(ox, oy - 20, 170, -0.5, 4.1); X.strokeStyle = C.acc; X.lineWidth = 3; X.stroke(); const ea = 4.1; const ex = ox + Math.cos(ea) * 170, ey = oy - 20 + Math.sin(ea) * 170; poly([[ex + 12 * Math.cos(ea + 1.5), ey + 12 * Math.sin(ea + 1.5)], [ex + 14 * Math.cos(ea - 1.5), ey + 14 * Math.sin(ea - 1.5)], [ex + 22 * Math.cos(ea + 0.0 + Math.PI / 2 + 0.2), ey + 22 * Math.sin(ea + Math.PI / 2 + 0.2)]], C.acc); X.restore();
  withAlpha(ap, () => man(mx, my + 20, 1.0 + 0.12 * Math.sin(a), { walk: 1, ph: u * 1.4, dir, slump: 0.4 + 0.6 * ru, phones: 1, t, shadow: 0.7 }));
  // le nuage grossit puis se dissout
  const cs = (0.4 + 1.1 * ru) * (1 - 0.82 * calm), cc = '#2a2933';
  if (cs > 0.05) { withAlpha(ap, () => { cloud(270, 300, 250 * cs, 120 * cs, cc, 'rgba(255,255,255,0.06)'); rainDrops(170, 320, 200, 190, t, Math.round(18 * ru * (1 - calm)), 'rgba(165,140,240,0.6)', 1.6); }); }
  if (calm > 0) { glow(420, 300, 120, 'rgba(242,168,59,0.5)', calm); disc(420, 300, 22 * calm, C.amb); }
}
// ───────────────────────── 11. la question ─────────────────────────
function sc11(t, u) {
  bgDark(t, { cy: 480 });
  const ap = eob(prog(u, 0.1, 0.8));
  X.save(); X.translate(270, 500); X.scale(ap, ap);
  fillRR(-110, -230, 220, 440, 30, '#0c0c10'); strokeRR(-110, -230, 220, 440, 30, '#3a3944', 3);
  fillRR(-100, -190, 200, 390, 22, '#121217');
  const bubbles = [['💬', -150, 0], ['', 0, 0]];
  const names = ['Ma chanson, c\'est…', 'Moi aussi, la même !', 'Celle qui m\'a aidé·e…'];
  for (let i = 0; i < 3; i++) {
    const k = eob(prog(t, T.chanson + 0.0 + i * 0.42, T.chanson + 0.5 + i * 0.42)); if (k <= 0) continue;
    X.save(); X.translate(0, -120 + i * 82); X.scale(k, k); fillRR(-84, -28, 168, 56, 18, i === 1 ? C.accD : '#26252e'); disc(i === 1 ? 70 : -70, 0, 0, C.iv); disc(-68, -8, 11, i === 1 ? C.accL : C.iv); text(names[i], 8, 6, 12.5, C.white, { weight: 800 });
    X.restore();
  }
  // curseur qui clignote
  if (Math.sin(t * 8) > 0) fillRR(-70, 150, 2, 18, 1, C.acc); fillRR(-92, 138, 184, 40, 20, 'rgba(255,255,255,0.06)');
  X.restore();
  // carton final
  const fc = eo(prog(t, TCARD - 0.1, TCARD + 0.5));
  if (fc > 0) { X.save(); X.globalAlpha = fc; X.fillStyle = 'rgba(17,18,21,0.82)'; X.fillRect(0, 250, DW, 520); text('Quelle chanson triste', 270, 470, 38, C.white, { weight: 900 }); text('t\'a déjà sauvé ?', 270, 520, 38, C.acc, { weight: 900 }); X.restore(); }
}
// ───────────────────────── sortie « RAISINS » (vectorielle) ─────────────────────────
function outro(u) {
  X.fillStyle = '#16102b'; X.fillRect(0, 0, DW, DH);
  const g = X.createRadialGradient(DW / 2, 360, 20, DW / 2, 360, 520); g.addColorStop(0, '#2a1d52'); g.addColorStop(1, '#16102b'); X.fillStyle = g; X.fillRect(0, 0, DW, DH);
  for (let i = 0; i < 40; i++) { const x = hash(i, 1) * DW, y = hash(i, 2) * DH, a = 0.25 + 0.35 * Math.sin(u * 1.5 + i); disc(x, y, 1.2, `rgba(220,210,255,${a})`); }
  const fall = prog(u, 0.0, 0.9), by = lerp(-160, 330, eo(fall)) - 38 * Math.abs(Math.sin(clamp((u - 0.9) * 3.2, 0, Math.PI))) * (u > 0.9 && u < 1.4 ? 1 : 0), gx = 270;
  const rows = [[-45, -22, 0, 22, 45], [-33, -11, 11, 33], [-22, 0, 22], [-11, 11], [0]];
  rows.forEach((r, ri) => r.forEach((dx, ci) => { const x = gx + dx, y = by + ri * 36, rr0 = 22; disc(x, y, rr0 + 1.5, '#3b2670'); const gg = X.createRadialGradient(x - 7, y - 8, 2, x, y, rr0); gg.addColorStop(0, '#c9a8ff'); gg.addColorStop(0.55, '#8f5fe0'); gg.addColorStop(1, '#5b3aa8'); X.beginPath(); X.arc(x, y, rr0, 0, TAU); X.fillStyle = gg; X.fill(); ell(x - 8, y - 9, 5, 3, 'rgba(255,255,255,0.55)', -0.6); }));
  line(gx, by - 18, gx + 4, by - 52, '#6a4a2a', 5); X.beginPath(); X.ellipse(gx + 24, by - 48, 22, 10, -0.5, 0, TAU); X.fillStyle = '#4caf6a'; X.fill();
  const word = 'RAISINS'; X.save(); X.font = '900 62px Nunito, Arial, sans-serif'; const ws = [...word].map(c => X.measureText(c).width + 6), tw = ws.reduce((a, b) => a + b, 0); X.restore(); let lx = 270 - tw / 2; for (let i = 0; i < word.length; i++) { const k = eob(prog(u, 1.2 + i * 0.07, 1.6 + i * 0.07)); if (k > 0) { X.save(); X.translate(lx + ws[i] / 2, 600 + (1 - k) * 30); X.globalAlpha = clamp(k * 2); text(word[i], 0, 0, 62, '#c9a8ff', { weight: 900 }); X.restore(); } lx += ws[i]; }
  const ab = prog(u, 2.2, 2.7); X.save(); X.globalAlpha = ab; text('ABONNEZ-VOUS', 270, 660, 23, C.amb, { weight: 900, spacing: 3 }); X.restore();
}
// ───────────────────────── montage ─────────────────────────
function buildScenes() {
  const w = (id, m, k = 0) => wt(id, m, k), w1 = (id, m, k = 0) => wt1(id, m, k);
  T = { lances: w('i2', 'lances'), pourquoi: w('i3', 'Pourquoi'), joie: w('a2', 'joie'), larmes: w('a2', 'larmes'), etonn: w('a3', 'étonnantes'), moitie: w('b1', 'moitié'), sept: w('b1', 'sept'), nostal: w('b2', 'nostalgie'),
    imag: w('c1', "l'imagination"), regul: w('c1', 'régulation'), empa: w('c1', "l'empathie"), aucune: w('c1', 'aucune'), danger: w('d1', 'danger'), empath: w('d2', 'empathiques'), apprec: w('d2', 'apprécient'),
    ressas: w('fin', 'ressasser'), apaiser: w('fin', "l'apaiser"), chanson: w('fin2', 'chanson') };
  const at = (id, m, d = 0.1) => w(id, m) - d;
  scene('s1_rue', 0, sc1); scene('s2_telephone', at('i2', 'Et'), sc2); scene('s3_joie_larmes', at('a1', 'Ça'), sc3); scene('s4_chercheurs', at('a3', 'Mais'), sc4);
  scene('s5_enquete', at('b1', 'Dans'), sc5); scene('s6_nostalgie', at('b2', 'Et'), sc6); scene('s7_benefices', at('c1', 'Quatre'), sc7); scene('s8_sans_danger', at('d1', 'Autrement'), sc8);
  scene('s9_empathie', at('d2', 'Et'), sc9); scene('s10_boucle', at('fin', 'Mais'), sc10); scene('s11_question', at('fin2', 'Alors'), sc11);
  OUTRO = outro; const tc0 = T.danger + 0.05, tc1 = at('d2', 'Et'); CREAM = t => t > tc0 && t < tc1;
  // événements de bruitage (instants des images)
  ev(0.05, 'wind', 1.5); { const t2 = at('i2', 'Et'); for (let q = 0.5; q < t2 - 0.2; q += 0.5) ev(q, 'step', 0.7); const t10 = at('fin', 'Mais'), t11 = at('fin2', 'Alors'); for (let q = t10 + 0.3; q < t11 - 0.1; q += 0.357) ev(q, 'step', 0.5); } ev(T.lances - 0.05, 'whoosh', 0.4); ev(T.lances, 'tap', 1); ev(T.lances + 0.25, 'play', 1); ev(T.pourquoi, 'question', 1);
  ev(T.joie, 'chime', 0.8); ev(T.larmes, 'drop', 1); ev(w('a3', 'chercheurs'), 'pop', 1); ev(T.etonn, 'reveal', 1);
  ev(w('b1', 'plus'), 'whoosh', 0.3); for (let i = 0; i < 6; i++) ev(T.moitie - 1.4 + i * 0.35, 'tick', 0.7); ev(T.moitie + 0.4, 'ding', 1);
  ev(T.nostal, 'swell', 1); ev(T.nostal + 0.4, 'sparkle', 1);
  ev(T.imag, 'pop', 1); ev(T.regul, 'pop', 1); ev(T.empa, 'heartbeat', 1); ev(T.aucune, 'pop', 1);
  ev(T.danger - 0.3, 'whoosh', 0.7); ev(T.danger, 'reveal', 1.2); ev(T.empath, 'heartbeat', 1); ev(T.apprec, 'sparkle', 1);
  ev(T.ressas, 'dread', 1); ev(T.apaiser, 'relief', 1); ev(T.chanson, 'pop', 1); ev(T.chanson + 0.42, 'pop', 1); ev(T.chanson + 0.84, 'pop', 1); ev(TCARD, 'endCard', 1);
  ev(TOUT + 0.05, 'logo', 1); ev(TOUT + 1.2, 'letters', 1); ev(TOUT + 2.2, 'label', 1);
}
