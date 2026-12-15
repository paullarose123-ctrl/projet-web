'use strict';
/* flat.js : décor et objets « illustration à plat » de la vidéo 9 (Paris sous la pluie, aplats, mots géants cernés de noir). Unités de 540 × 960. */
const F = {
  skyT: '#2b4375', skyM: '#5675a9', skyB: '#a3b8d9', stone: '#e6cd96', stoneD: '#c9a96d', stoneDD: '#a88a54', haze: '#7f97c4', win: '#2a3a73', winLit: '#ffdc8f',
  roof: '#3b4b7e', roofD: '#2c3963', navy: '#27386f', navyD: '#1a2450', navyL: '#42589f', ground: '#93a9d1', groundD: '#5f77a8', red: '#e5382b', redD: '#a91f16',
  gold: '#f5c542', goldD: '#c89a1e', cream: '#f6ecd2', ink: '#0d1122', white: '#ffffff', wood: '#b9763a', woodD: '#8d5427', grey: '#9aa6bd', greyD: '#5d6a86',
};
const MONTHS = ['JAN', 'FÉV', 'MARS', 'AVR', 'MAI', 'JUIN', 'JUIL', 'AOÛT', 'SEPT', 'OCT', 'NOV', 'DÉC'];
// texte Anton cerné de noir (mots géants et étiquettes)
function atext(s, x, y, size, fill, o = {}) {
  X.save(); X.font = `400 ${size}px Anton, Impact, 'Arial Narrow', sans-serif`; X.textAlign = o.align || 'center'; X.textBaseline = o.base || 'alphabetic'; X.lineJoin = 'round'; X.miterLimit = 2;
  if (o.alpha != null) X.globalAlpha *= o.alpha; if ('letterSpacing' in X) X.letterSpacing = (o.spacing || 0) + 'px';
  if (o.shadow) { X.fillStyle = 'rgba(0,0,0,0.38)'; X.fillText(s, x + 1.5, y + o.shadow); }
  if (o.stroke !== 0) { X.strokeStyle = o.strokeCol || F.ink; X.lineWidth = o.stroke ?? size * 0.17; X.strokeText(s, x, y); }
  X.fillStyle = fill; X.fillText(s, x, y); X.restore();
}
function lin(x, y, w, h, stops, vert = true) { const g = vert ? X.createLinearGradient(0, y, 0, y + h) : X.createLinearGradient(x, 0, x + w, 0); stops.forEach(([k, c]) => g.addColorStop(k, c)); X.fillStyle = g; X.fillRect(x, y, w, h); }
function hexPath(x, y, R, rot = 0) { X.beginPath(); for (let i = 0; i < 6; i++) { const a = rot + Math.PI / 6 + i * Math.PI / 3 - Math.PI / 2 + Math.PI / 6; const px = x + Math.cos(a) * R, py = y + Math.sin(a) * R; i ? X.lineTo(px, py) : X.moveTo(px, py); } X.closePath(); }
function hex(x, y, R, fill, stroke, lw = 3, rot = 0) { hexPath(x, y, R, rot); if (fill) { X.fillStyle = fill; X.fill(); } if (stroke) { X.strokeStyle = stroke; X.lineWidth = lw; X.lineJoin = 'round'; X.stroke(); } }
// ───────────────────────── décor : Paris sous la pluie ─────────────────────────
function eiffel(x, y, s, col) {                                              // tour Eiffel stylisée, base en (x, y)
  X.save(); X.translate(x, y); X.scale(s, s); X.fillStyle = col;
  X.beginPath(); X.moveTo(-34, 0); X.quadraticCurveTo(-22, -70, -9, -150); X.lineTo(-6, -190); X.lineTo(-3, -250); X.lineTo(0, -292); X.lineTo(3, -250); X.lineTo(6, -190); X.lineTo(9, -150); X.quadraticCurveTo(22, -70, 34, 0); X.lineTo(22, 0); X.quadraticCurveTo(14, -52, 0, -62); X.quadraticCurveTo(-14, -52, -22, 0); X.closePath(); X.fill();
  X.fillRect(-14, -150, 28, 5); X.fillRect(-9, -196, 18, 4); X.fillRect(-26, -60, 52, 5); X.restore();
}
function building(x, w, top, base, o = {}) {                                 // immeuble haussmannien : façade, balcons, fenêtres, toit mansardé, cheminées
  const k = o.mute ?? 0, mix = (c) => c;                                        // k : voile de brume (0 = net)
  lin(x, top, w, base - top, [[0, o.c0 || F.stone], [1, o.c1 || F.stoneD]]);
  const rh = 38; X.fillStyle = F.roof; X.beginPath(); X.moveTo(x - 4, top); X.lineTo(x + 10, top - rh); X.lineTo(x + w - 10, top - rh); X.lineTo(x + w + 4, top); X.closePath(); X.fill();
  X.fillStyle = F.roofD; X.fillRect(x - 4, top - 2, w + 8, 5);
  for (let i = 0; i < Math.floor(w / 36); i++) { const dx = x + 22 + i * 36; X.fillStyle = F.roofD; X.fillRect(dx - 8, top - rh + 12, 16, 20); X.fillStyle = hash(i, o.seed || 1) > 0.4 ? F.winLit : F.win; X.fillRect(dx - 5, top - rh + 16, 10, 14); }
  X.fillStyle = F.stoneDD; for (let i = 0; i < 2; i++) X.fillRect(x + w * (0.25 + 0.5 * i) - 5, top - rh - 20, 10, 24);
  const cols = Math.max(2, Math.floor(w / 34)), rows = Math.floor((base - top - 14) / 46);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const wx = x + (c + 0.5) * (w / cols) - 7, wy = top + 14 + r * 46, lit = hash(r * 9 + c, (o.seed || 1) * 7) > 0.55;
    X.fillStyle = lit ? F.winLit : F.win; X.fillRect(wx, wy, 14, 28); if (lit) glow(wx + 7, wy + 14, 26, 'rgba(255,214,130,0.35)', 0.8);
    X.fillStyle = 'rgba(0,0,0,0.18)'; X.fillRect(wx - 2, wy + 29, 18, 3);
  }
  if (k > 0) { X.fillStyle = `rgba(110,140,200,${k})`; X.fillRect(x - 6, top - rh - 24, w + 12, base - top + rh + 24); }
}
function lamp(x, y, s, flip = 1) {                                           // réverbère de bord de cadre
  X.save(); X.translate(x, y); X.scale(s * flip, s);
  glow(0, -330, 150, 'rgba(255,224,150,0.55)', 1);
  X.fillStyle = F.navyD; X.fillRect(-7, -320, 14, 330); X.fillRect(-16, -30, 32, 30); X.fillRect(-12, -330, 24, 10);
  X.fillStyle = F.navy; X.beginPath(); X.moveTo(-26, -332); X.lineTo(26, -332); X.lineTo(34, -392); X.lineTo(-34, -392); X.closePath(); X.fill();
  X.fillStyle = '#ffe9a8'; X.beginPath(); X.moveTo(-21, -338); X.lineTo(21, -338); X.lineTo(28, -386); X.lineTo(-28, -386); X.closePath(); X.fill();
  X.fillStyle = 'rgba(255,255,255,0.6)'; X.fillRect(-18, -382, 9, 40);
  X.fillStyle = F.navyD; X.beginPath(); X.moveTo(-40, -392); X.lineTo(0, -420); X.lineTo(40, -392); X.closePath(); X.fill(); X.restore();
}
function rain(t, a = 1, n = 110) {
  X.save(); X.lineCap = 'round'; X.strokeStyle = 'rgba(225,238,255,0.42)'; X.lineWidth = 1.3; X.globalAlpha *= a; X.beginPath();
  for (let i = 0; i < n; i++) { const sp = 520 + 320 * hash(i, 2), y = ((hash(i, 1) * (DH + 80) + t * sp) % (DH + 80)) - 40, x = hash(i, 3) * (DW + 120) - 60 - y * 0.12, L = 14 + 18 * hash(i, 4); X.moveTo(x, y); X.lineTo(x - L * 0.12, y + L); }
  X.stroke(); X.restore();
}
function paris(t, o = {}) {                                                  // ciel de crépuscule, brume, immeubles, quai mouillé, réverbères, pluie
  lin(0, 0, DW, 760, [[0, o.top || F.skyT], [0.55, o.mid || F.skyM], [1, o.bot || F.skyB]]);
  glow(DW * (o.gx ?? 0.5), 470, 360, o.glow || 'rgba(255,208,130,0.6)', 1);
  for (let i = 0; i < 5; i++) { const x = ((hash(i, 8) * 700 + t * (5 + 3 * hash(i, 9))) % 700) - 80; ell(x, 130 + 120 * hash(i, 7), 90 + 50 * hash(i, 6), 22 + 10 * hash(i, 5), 'rgba(160,182,222,0.22)'); }
  eiffel(o.ex ?? 400, 640, 1.15, 'rgba(70,94,150,0.5)');
  [[-20, 150, 520, 1], [124, 110, 560, 2], [226, 150, 500, 3], [366, 120, 548, 4], [470, 110, 520, 5]].forEach(([x, w, top, sd]) => building(x, w, top, 700, { seed: sd, mute: 0.38, c0: '#d9c79b', c1: '#b9a276' }));
  lin(0, 700, DW, 260, [[0, '#90a6cf'], [1, '#52689b']]);
  X.fillStyle = 'rgba(255,255,255,0.20)'; X.fillRect(0, 700, DW, 6); X.fillStyle = 'rgba(20,30,70,0.25)'; X.fillRect(0, 706, DW, 14);
  for (let i = 0; i < 7; i++) { const p = frac(t * 0.7 + hash(i, 3)), x = 40 + hash(i, 4) * 460, y = 760 + 130 * hash(i, 5); X.save(); X.globalAlpha *= (1 - p) * 0.6; X.strokeStyle = 'rgba(235,245,255,0.8)'; X.lineWidth = 1.5; X.beginPath(); X.ellipse(x, y, 6 + 34 * p, 2 + 9 * p, 0, 0, TAU); X.stroke(); X.restore(); }
  glow(26, 780, 70, 'rgba(255,224,150,0.35)', 1); glow(514, 780, 70, 'rgba(255,224,150,0.35)', 1);
  if (o.tint) { X.fillStyle = o.tint; X.fillRect(0, 0, DW, DH); }
  lamp(18, 700, 0.95); lamp(522, 700, 0.95, -1);
  rain(t, 1, 100);
}
function shade(a = 0.5) { const g = X.createLinearGradient(0, 0, 0, DH); g.addColorStop(0, `rgba(8,12,30,${a * 0.9})`); g.addColorStop(0.3, 'rgba(8,12,30,0)'); g.addColorStop(0.7, 'rgba(8,12,30,0)'); g.addColorStop(1, `rgba(8,12,30,${a})`); X.fillStyle = g; X.fillRect(0, 0, DW, DH); }
function shot(u, fn, k = 0.04, cx = DW / 2, cy = 400) {                      // lent travelling avant : fn dessiné dans une caméra qui avance (échelle de base 1,1 pour remplir le cadre)
  const z = 1.1 + k * eo(prog(u, 0, 4)); X.save(); X.translate(cx, cy); X.scale(z, z); X.translate(-cx, -cy); fn(); X.restore();
}
// ───────────────────────── objets ─────────────────────────
function note(x, y, s, col, rot = 0) { X.save(); X.translate(x, y); X.rotate(rot); X.scale(s, s); ell(0, 0, 6.5, 4.8, col, -0.4); X.fillStyle = col; X.fillRect(5, -26, 2.6, 26); X.beginPath(); X.moveTo(7.6, -26); X.quadraticCurveTo(17, -20, 14, -9); X.quadraticCurveTo(14, -17, 7.6, -17); X.fill(); X.restore(); }
function flagC(kind, x, y, w, h) {                                           // drapeaux : France, Chili, Colombie (aplats)
  X.save(); X.beginPath(); X.rect(x, y, w, h); X.clip();
  if (kind === 'fr') { X.fillStyle = '#2a4fa8'; X.fillRect(x, y, w / 3, h); X.fillStyle = '#fff'; X.fillRect(x + w / 3, y, w / 3, h); X.fillStyle = '#e5382b'; X.fillRect(x + 2 * w / 3, y, w / 3, h); }
  if (kind === 'cl') { X.fillStyle = '#fff'; X.fillRect(x, y, w, h / 2); X.fillStyle = '#d6291f'; X.fillRect(x, y + h / 2, w, h / 2); X.fillStyle = '#1f4aa8'; X.fillRect(x, y, w * 0.33, h / 2); X.fillStyle = '#fff'; poly([...Array(10)].map((_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, r = (i % 2 ? 0.4 : 1) * h * 0.16; return [x + w * 0.165 + Math.cos(a) * r, y + h * 0.25 + Math.sin(a) * r]; }), '#fff'); }
  if (kind === 'co') { X.fillStyle = '#f7c921'; X.fillRect(x, y, w, h / 2); X.fillStyle = '#1b3f95'; X.fillRect(x, y + h / 2, w, h / 4); X.fillStyle = '#d6291f'; X.fillRect(x, y + 3 * h / 4, w, h / 4); }
  X.restore(); X.strokeStyle = 'rgba(0,0,0,0.25)'; X.lineWidth = 1.5; X.strokeRect(x, y, w, h);
}
function vinyl(x, y, r, rot, lab = 'HEXAGONE') {
  X.save(); X.translate(x, y); disc(3, 6, r, 'rgba(10,14,40,0.35)'); disc(0, 0, r, '#12152a');
  for (let i = 1; i < 8; i++) ring(0, 0, r * (0.34 + i * 0.085), 'rgba(255,255,255,0.07)', 1);
  X.rotate(rot); X.fillStyle = 'rgba(255,255,255,0.10)'; for (const a0 of [0.3, 0.3 + Math.PI]) { X.beginPath(); X.moveTo(0, 0); X.arc(0, 0, r * 0.97, a0, a0 + 0.55); X.closePath(); X.fill(); }
  disc(0, 0, r * 0.33, F.red); hex(0, 0, r * 0.2, F.cream, F.ink, 2, 0); disc(0, 0, r * 0.035, '#12152a'); X.restore();
}
function radio(x, y, s, t, o = {}) {                                         // poste de radio des années 70
  X.save(); X.translate(x, y); X.scale(s, s); X.rotate(o.rot || 0);
  line(60, -78, 100, -150, F.greyD, 3); disc(100, -151, 5, F.grey);
  disc(4, 8, 0, 'rgba(0,0,0,0)'); fillRR(-112, -78, 232, 164, 18, 'rgba(10,14,40,0.3)'); fillRR(-116, -84, 232, 164, 18, F.wood); fillRR(-116, -84, 232, 24, 18, '#d38b4a'); fillRR(-108, -64, 216, 136, 12, F.woodD);
  fillRR(-100, -56, 112, 120, 8, F.cream); for (let i = 0; i < 9; i++) line(-92, -46 + i * 12.5, 4, -46 + i * 12.5, '#cdbf9c', 3, 'butt');
  const bump = o.on === false ? 0 : 1 + 0.04 * Math.sin(t * 14); disc(-44, 4, 38 * bump, '#2a2b3a'); disc(-44, 4, 29 * bump, '#3c3e52'); disc(-44, 4, 10, '#232434');
  fillRR(22, -50, 78, 40, 6, '#efe3bf'); line(30, -30, 92, -30, '#b7a77a', 2); line(30 + 52 * (o.dial ?? 0.4), -46, 30 + 52 * (o.dial ?? 0.4), -14, F.red, 3);
  disc(44, 34, 15, '#1d1d28'); disc(44, 34, 10, '#4a4c63'); disc(80, 34, 15, '#1d1d28'); disc(80, 34, 10, '#4a4c63');
  const lit = o.lamp ?? 1; disc(96, -68, 5.5, lit > 0.5 ? '#ff4a3a' : '#5a2a2a'); if (lit > 0.5) glow(96, -68, 26, 'rgba(255,74,58,0.65)', 1);
  X.restore();
}
function ban(x, y, r, a = 1) { X.save(); X.globalAlpha *= a; X.strokeStyle = F.red; X.lineWidth = r * 0.18; X.beginPath(); X.arc(x, y, r, 0, TAU); X.stroke(); X.beginPath(); X.moveTo(x - r * 0.7, y - r * 0.7); X.lineTo(x + r * 0.7, y + r * 0.7); X.stroke(); X.restore(); }
function stamp(str, x, y, rot, t, t0, size = 50) {
  const u = t - t0; if (u < 0) return; const k = eob(prog(u, 0, 0.14)), sc = 1.6 - 0.6 * k, sh = u < 0.12 ? (hash(Math.floor(u * 60), 5) - 0.5) * 6 : 0;
  X.save(); X.globalAlpha *= clamp(u * 14); X.translate(x + sh, y); X.rotate(rot); X.scale(sc, sc);
  X.strokeStyle = F.red; X.lineWidth = 6; X.strokeRect(-size * 2.1, -size * 0.7, size * 4.2, size * 1.4); X.lineWidth = 2; X.strokeRect(-size * 2.0 + 6, -size * 0.6 + 6, size * 4.0 - 12, size * 1.2 - 12);
  X.fillStyle = 'rgba(255,255,255,0.12)'; X.fillRect(-size * 2.1, -size * 0.7, size * 4.2, size * 1.4);
  atext(str, 0, size * 0.36, size, F.red, { stroke: 0, spacing: 3 }); X.restore();
}
function badge(n, x, y, R, t, t0) {                                          // médaillon hexagonal numéroté
  const u = t - t0; if (u < 0) return; const k = eob(prog(u, 0, 0.25)); X.save(); X.translate(x, y); X.scale(k, k);
  hex(0, 0, R + 4, F.ink); hex(0, 0, R, F.gold, F.goldD, 3); atext(String(n), 0, R * 0.44, R * 1.25, F.ink, { stroke: 0 }); X.restore();
}
// ───────────────────────── nid d'abeilles des 12 mois ─────────────────────────
function honeyPos(i, cx, cy, R) { const w = Math.sqrt(3) * R, r = Math.floor(i / 4), c = i % 4; return [cx + (c - 1.5) * w + (r % 2 ? w / 2 : 0) - w / 4, cy + (r - 1) * 1.5 * R]; }
function honey(t, cx, cy, R, o = {}) {                                       // o.fill(i) → instant de remplissage (ou null), o.lit : indice mis en valeur, o.q : points d'interrogation
  for (let i = 0; i < 12; i++) {
    const [x, y] = honeyPos(i, cx, cy, R), tf = o.fill ? o.fill(i) : null, u = tf == null ? -1 : t - tf, done = u >= 0, k = done ? eob(prog(u, 0, 0.22)) : 1;
    const lit = o.lit === i, pulse = lit ? 1 + 0.05 * Math.sin(t * 8) : 1;
    X.save(); X.translate(x, y); X.scale(k * pulse * (o.dim && !lit ? 0.94 : 1), k * pulse * (o.dim && !lit ? 0.94 : 1)); X.globalAlpha *= (o.dim && !lit ? 0.55 : 1);
    hex(0, 3, R - 2, 'rgba(10,14,40,0.35)'); hex(0, 0, R - 2, done || lit ? (lit && o.litCol ? o.litCol : F.gold) : '#25356a', done || lit ? F.goldD : '#8fa6d8', 3);
    atext(o.q ? '?' : MONTHS[i], 0, R * 0.22, o.q ? R * 0.9 : R * 0.5, done || lit ? F.ink : F.cream, { stroke: 0 }); X.restore();
  }
}
// ───────────────────────── autres objets de scène ─────────────────────────
function kepi(x, y, s) { X.save(); X.translate(x, y); X.scale(s, s); X.fillStyle = F.navy; X.beginPath(); X.moveTo(-58, 0); X.lineTo(-52, -42); X.quadraticCurveTo(0, -70, 52, -42); X.lineTo(58, 0); X.closePath(); X.fill(); X.fillStyle = F.navyL; X.beginPath(); X.ellipse(0, -44, 56, 18, 0, 0, TAU); X.fill(); fillRR(-60, -14, 120, 16, 4, F.gold); X.fillStyle = '#10163a'; X.beginPath(); X.moveTo(-52, 2); X.quadraticCurveTo(0, 26, 52, 2); X.lineTo(58, 12); X.quadraticCurveTo(0, 38, -58, 12); X.closePath(); X.fill(); disc(0, -8, 8, F.red); X.restore(); }
function gavel(x, y, s, rot) { X.save(); X.translate(x, y); X.rotate(rot); X.scale(s, s); fillRR(-6, -10, 12, 110, 5, F.wood); fillRR(-46, -40, 92, 42, 8, F.woodD); fillRR(-46, -40, 16, 42, 6, F.gold); fillRR(30, -40, 16, 42, 6, F.gold); X.restore(); fillRR(x - 70 * s, y + 96 * s, 140 * s, 18 * s, 6, F.woodD); }
function mic(x, y, s, t) {                                                   // micro de studio avec filtre anti-pop
  X.save(); X.translate(x, y); X.scale(s, s);
  line(0, 60, 0, 190, F.greyD, 10); fillRR(-46, 186, 92, 14, 6, F.greyD); line(0, 60, 0, 20, F.grey, 6);
  disc(0, -30, 70, 'rgba(15,20,50,0.25)'); disc(0, -30, 66, 'rgba(210,225,255,0.20)'); ring(0, -30, 66, F.grey, 4); ring(0, -30, 56, 'rgba(255,255,255,0.25)', 1.5);
  fillRR(-24, -68, 48, 92, 24, '#2a2d40'); for (let i = 0; i < 6; i++) line(-20, -56 + i * 13, 20, -56 + i * 13, '#4a4f6b', 2, 'butt'); fillRR(-24, -18, 48, 8, 3, F.red); X.restore();
}
function sign(txt, x, y, w, h, on, t) { fillRR(x - w / 2 - 4, y - h / 2 + 4, w, h, 10, 'rgba(10,14,40,0.35)'); fillRR(x - w / 2, y - h / 2, w, h, 10, '#17192a'); if (on) { glow(x, y, w * 0.7, 'rgba(255,60,48,0.5)', 1); } atext(txt, x, y + h * 0.27, h * 0.7, on ? '#ff4a3a' : '#4a2a2c', { stroke: 0, spacing: 3 }); }
function cloud(x, y, s, fill = '#f3f6ff') { X.save(); X.translate(x, y); X.scale(s, s); X.fillStyle = fill; for (const [cx, cy, r] of [[-70, 10, 46], [-26, -22, 56], [28, -24, 58], [72, 8, 48], [0, 22, 56]]) { X.beginPath(); X.arc(cx, cy, r, 0, TAU); X.fill(); } X.restore(); }
function bubbleC(x, y, w, h, t, t0) { const u = t - t0; if (u < 0) return; const k = eob(prog(u, 0, 0.3)); X.save(); X.translate(x, y); X.scale(k, k); fillRR(-w / 2, -h / 2 + 4, w, h, h / 2, 'rgba(10,14,40,0.35)'); fillRR(-w / 2, -h / 2, w, h, h / 2, F.white); X.fillStyle = F.white; X.beginPath(); X.moveTo(-w / 4, h / 2 - 2); X.lineTo(-w / 4 - 16, h / 2 + 20); X.lineTo(-w / 4 + 22, h / 2 - 2); X.fill(); for (let i = 0; i < 3; i++) disc(-20 + i * 20, 0, 6 + 2 * Math.max(0, Math.sin(t * 7 - i * 0.9)), F.navy); X.restore(); }
// ───────────────────────── personnage : Renaud (buste, illustration à plat, bandana rouge, cigarette, blouson) ─────────────────────────
function arm2(sx, sy, hx, hy, L1, L2, bend, col, colD, w = 30) {                  // bras à deux segments (cinématique inverse), manche effilée + poignet + main
  let d = Math.hypot(hx - sx, hy - sy); const dm = (L1 + L2) * 0.995; if (d > dm) { hx = sx + (hx - sx) * dm / d; hy = sy + (hy - sy) * dm / d; d = dm; }
  const a = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1)), b0 = Math.atan2(hy - sy, hx - sx), ea = b0 + bend * a, ex = sx + Math.cos(ea) * L1, ey = sy + Math.sin(ea) * L1;
  const fl = Math.hypot(hx - ex, hy - ey) || 1, ux = (hx - ex) / fl, uy = (hy - ey) / fl, w2 = w * 0.8;
  const seg = (ax, ay, bx, by, ww, c) => { X.strokeStyle = c; X.lineWidth = ww; X.beginPath(); X.moveTo(ax, ay); X.lineTo(bx, by); X.stroke(); };
  X.save(); X.lineCap = 'round'; X.lineJoin = 'round';
  seg(sx, sy, ex, ey, w + 5, colD); seg(ex, ey, hx, hy, w2 + 5, colD);
  seg(sx, sy, ex, ey, w, col); seg(ex, ey, hx, hy, w2, col);
  seg(sx - 3, sy - 4, ex - 3, ey - 4, w * 0.24, 'rgba(255,255,255,0.13)');
  X.lineCap = 'butt'; seg(hx - ux * 24, hy - uy * 24, hx - ux * 10, hy - uy * 10, w2 + 4, colD);       // poignet côtelé
  X.restore();
  const cx = hx + ux * 7, cy = hy + uy * 7;
  disc(cx, cy, 12.5, '#e0a278'); ell(cx - uy * 8 + ux * 2, cy + ux * 8 + uy * 2, 5, 9, '#d4966a'); disc(cx - 3, cy - 3, 6, 'rgba(255,255,255,0.12)');
}
function renaud(x, y, s, t, o = {}) {                                            // (x, y) = base du cou ; o.dir (1 : regarde à droite), o.pose, o.mouth (0 à 1), o.hand (cible de la main pour « write »), o.brow
  const dir = o.dir ?? 1, pose = o.pose || 'guitar', bob = Math.sin(t * 2.2) * 1.6, mouth = o.mouth ?? 0, brow = o.brow ?? 0;
  const SK = '#e2a67c', SKD = '#b97a52', JK = '#8a5a3a', JKD = '#5f3b22', JKL = '#a8714a', HR = '#2a1b17', RD = '#e5382b', RDD = '#a91f16';
  X.save(); X.translate(x, y + bob); X.scale(dir * s, s);
  const farSh = [-54, 16], nearSh = [54, 16];
  let farH, nearH, bF = 1, bN = -1;
  const strum = Math.sin(t * 8.4) * 9;
  if (pose === 'guitar') { farH = [116, 74 + Math.sin(t * 0.9) * 3]; nearH = [8, 124 + strum]; bF = -1; bN = 1; }
  else if (pose === 'sing') { farH = [-76, 150]; nearH = [116 + Math.sin(t * 5) * 5, 22 + Math.sin(t * 5) * 8]; bF = 1; bN = 1; }
  else if (pose === 'write') { farH = [-50, 170]; nearH = o.hand || [110, 110]; bF = 1; bN = 1; }
  else { farH = [-104, 40]; nearH = [100, 40]; bF = -1; bN = 1; }                // « shrug » : mains ouvertes
  // bras éloigné (derrière)
  arm2(farSh[0], farSh[1], farH[0], farH[1], 98, 92, bF, JKD, '#3d2514', 28);
  // buste : blouson, bandana
  X.fillStyle = JK; X.beginPath(); X.moveTo(-86, 30); X.quadraticCurveTo(-88, -4, -52, -10); X.quadraticCurveTo(0, -20, 52, -10); X.quadraticCurveTo(88, -4, 86, 30); X.lineTo(104, 320); X.lineTo(-104, 320); X.closePath(); X.fill();
  X.save(); X.clip(); X.fillStyle = 'rgba(0,0,0,0.20)'; X.fillRect(-110, -20, 70, 350); X.fillStyle = 'rgba(255,255,255,0.07)'; X.fillRect(40, -20, 40, 350); X.restore();
  poly([[-54, -10], [-22, -14], [-4, 46], [-46, 70]], JKD); poly([[54, -10], [22, -14], [4, 46], [46, 70]], JKL);
  line(0, 20, 0, 320, 'rgba(0,0,0,0.3)', 2.2);
  poly([[-36, -14], [36, -14], [0, 50]], RD); poly([[-36, -14], [-4, -14], [0, 50]], RDD); disc(0, -12, 11, RDD); poly([[-9, -8], [-26, 14], [-14, 18]], RD); poly([[9, -8], [26, 14], [14, 18]], RD);
  for (const [dx, dy] of [[-13, 4], [10, 10], [-2, 26]]) disc(dx, dy, 2.2, 'rgba(255,255,255,0.8)');
  // guitare (devant le buste)
  if (pose === 'guitar') {
    X.save(); X.translate(8, 132); X.rotate(-0.32);
    ell(0, 0, 66, 52, '#d8903a'); ell(34, -4, 44, 40, '#d8903a'); ell(0, 0, 66, 52, 'rgba(0,0,0,0)'); ell(-8, 6, 52, 40, '#b8702a'); disc(8, -2, 19, '#2a1a12'); ring(8, -2, 25, '#6e4120', 3);
    ell(0, 0, 66, 52, 'rgba(255,255,255,0.0)'); X.restore();
    X.save(); X.translate(8, 132); X.rotate(-0.32); X.fillStyle = '#6e4120'; X.fillRect(40, -12, 104, 22); X.fillStyle = '#2a1a12'; X.fillRect(134, -17, 34, 30); for (let i = 0; i < 3; i++) line(60 + i * 28, -12, 60 + i * 28, 10, 'rgba(255,255,255,0.35)', 1.5, 'butt'); line(-40, 22, 40, 30, '#3a2412', 5); X.restore();
  }
  // cou, oreille, tête
  fillRR(-16, -42, 32, 36, 8, SKD); ell(-33, -64, 8, 13, SKD); ell(4, -66, 39, 47, SK);
  X.save(); X.beginPath(); X.ellipse(4, -66, 39, 47, 0, 0, TAU); X.clip(); X.fillStyle = 'rgba(150,80,40,0.20)'; X.fillRect(-40, -120, 38, 120); X.restore();
  ell(-25, -50, 6, 3, 'rgba(200,90,70,0.20)'); ell(26, -48, 7, 3.4, 'rgba(220,100,80,0.22)');
  // nez, bouche, yeux, sourcil
  X.fillStyle = SKD; X.beginPath(); X.moveTo(33, -74); X.quadraticCurveTo(52, -58, 38, -49); X.quadraticCurveTo(32, -47, 27, -52); X.closePath(); X.fill();
  const mo = mouth * 9; X.fillStyle = '#6a2a24'; X.beginPath(); X.ellipse(25, -38 + mo * 0.4, 9, 2 + mo, 0.05, 0, TAU); X.fill(); if (mo > 3) { X.fillStyle = '#e8d6c4'; X.fillRect(18, -39, 14, 2.5); }
  ell(18, -76, 6, 5.5, '#fff'); disc(20, -76, 3.2, '#1b1411'); disc(21, -77.4, 1, '#fff'); line(7, -88 - brow * 5, 30, -90 - brow * 8, HR, 4.4);
  line(-4, -70, -2, -62, 'rgba(120,60,30,0.28)', 1.5);
  // cigarette et fumée (au coin de la bouche)
  if (mouth < 0.2) { X.save(); X.translate(33, -39); X.rotate(0.38); fillRR(0, -2.4, 40, 5, 2, '#f5efe0'); fillRR(32, -2.4, 8, 5, 2, '#d9884a'); disc(41, 0, 3, '#ff5a2a'); X.restore();
    for (let i = 0; i < 4; i++) { const p = frac(t * 0.55 + i / 4); X.save(); X.globalAlpha *= (1 - p) * 0.5; disc(78 + Math.sin(p * 7 + i) * 9, -34 - p * 70, 4 + 9 * p, '#e8eef9'); X.restore(); } }
  // cheveux
  X.fillStyle = HR; X.beginPath(); X.moveTo(-40, -70); X.quadraticCurveTo(-52, -124, 6, -122); X.quadraticCurveTo(54, -120, 46, -86); X.quadraticCurveTo(40, -104, 22, -100); X.quadraticCurveTo(8, -88, -10, -97); X.quadraticCurveTo(-30, -92, -34, -66); X.closePath(); X.fill();
  X.beginPath(); X.moveTo(-40, -76); X.quadraticCurveTo(-58, -40, -40, -8); X.lineTo(-26, -22); X.quadraticCurveTo(-34, -48, -30, -70); X.closePath(); X.fill();
  for (const [a, b, c2, d] of [[-6, -120, 8, -134], [14, -121, 26, -132], [-22, -112, -34, -124]]) poly([[a, b], [c2, d], [a + 16, b + 6]], HR);
  X.fillStyle = 'rgba(255,255,255,0.12)'; X.beginPath(); X.ellipse(8, -108, 18, 5, -0.2, 0, TAU); X.fill();
  // bras proche (devant)
  arm2(nearSh[0], nearSh[1], nearH[0], nearH[1], 98, 92, bN, JK, JKD, 30);
  X.restore();
}

// ───────────────────────── objets de la suite de l'année : casque, télé, voiture, parasol ─────────────────────────
function helmet(x, y, s) {                                                     // casque de soldat de 1944
  X.save(); X.translate(x, y); X.scale(s, s);
  X.fillStyle = '#6f7d4a'; X.beginPath(); X.ellipse(0, 0, 54, 42, 0, Math.PI, 0); X.closePath(); X.fill();
  ell(0, 2, 72, 9, '#566338'); ell(-14, -24, 26, 7, 'rgba(255,255,255,0.16)', -0.3);
  line(-34, 12, -26, 42, '#3b2a1a', 4); line(34, 12, 26, 42, '#3b2a1a', 4); line(-26, 42, 26, 42, '#3b2a1a', 4);
  X.restore();
}
function tv(x, y, s, t) {
  X.save(); X.translate(x, y); X.scale(s, s);
  line(-14, -64, -34, -96, F.cream, 4); line(14, -64, 34, -96, F.cream, 4);
  fillRR(-60, -58, 124, 104, 16, 'rgba(10,14,40,0.35)'); fillRR(-64, -62, 124, 104, 16, '#8a5530');
  fillRR(-54, -52, 86, 84, 10, `hsl(210,60%,${64 + 8 * Math.sin(t * 9)}%)`);
  for (let i = 0; i < 8; i++) line(-54, -44 + i * 10, 32, -44 + i * 10, 'rgba(255,255,255,0.16)', 2, 'butt');
  disc(46, -32, 7, F.cream); disc(46, -10, 7, F.cream); line(46, -32, 46, -37, F.ink, 2); line(46, -10, 50, -13, F.ink, 2);
  X.restore();
}
function car(x, y, s) {
  X.save(); X.translate(x, y); X.scale(s, s);
  ell(0, 42, 76, 8, 'rgba(10,14,40,0.3)');
  X.fillStyle = F.red; X.beginPath(); X.moveTo(-72, 24); X.lineTo(-72, -2); X.quadraticCurveTo(-68, -12, -42, -16); X.lineTo(-26, -40); X.quadraticCurveTo(-20, -46, -8, -46); X.lineTo(26, -46); X.quadraticCurveTo(38, -46, 44, -34); X.lineTo(56, -14); X.quadraticCurveTo(74, -10, 74, 6); X.lineTo(74, 24); X.closePath(); X.fill();
  poly([[-16, -38], [-30, -16], [8, -16], [8, -38]], '#bfe0ff'); poly([[16, -38], [16, -16], [48, -16], [36, -38]], '#bfe0ff');
  X.fillStyle = 'rgba(0,0,0,0.18)'; X.fillRect(-72, 8, 146, 16); disc(66, -2, 6, F.gold);
  for (const wx of [-40, 44]) { disc(wx, 26, 18, '#1b1d2a'); disc(wx, 26, 8, '#9aa4b6'); }
  X.restore();
}
function parasol(x, y, s) {
  X.save(); X.translate(x, y); X.scale(s, s);
  ell(0, 76, 52, 10, '#e7c37a'); line(0, -56, 0, 74, F.cream, 5);
  const cols = [F.red, F.cream, F.red, F.cream, F.red];
  for (let i = 0; i < 5; i++) { X.fillStyle = cols[i]; X.beginPath(); X.moveTo(0, -56); X.arc(0, -56, 70, Math.PI + i * Math.PI / 5, Math.PI + (i + 1) * Math.PI / 5); X.closePath(); X.fill(); }
  X.restore();
}
