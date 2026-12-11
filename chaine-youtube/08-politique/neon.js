'use strict';
/* neon.js : le décor néon (traits lumineux : un cœur blanc, un halo coloré) et le bonhomme filaire ; les mots géants. Unités de 540 × 960. */
function neon(pathFn, col, w = 3, a = 1) {
  X.save(); X.lineCap = 'round'; X.lineJoin = 'round'; const A0 = X.globalAlpha; a *= A0;
  for (const [k, al] of [[5.2, 0.05], [3.2, 0.1], [1.8, 0.28]]) { X.globalAlpha = a * al; X.lineWidth = w * k; X.strokeStyle = col; X.beginPath(); pathFn(); X.stroke(); }
  X.globalAlpha = a; X.lineWidth = w; X.strokeStyle = col; X.beginPath(); pathFn(); X.stroke();
  X.globalAlpha = a * 0.85; X.lineWidth = Math.max(1, w * 0.38); X.strokeStyle = '#ffffff'; X.beginPath(); pathFn(); X.stroke();
  X.restore();
}
const nline = (x0, y0, x1, y1, col, w = 3, a = 1) => neon(() => { X.moveTo(x0, y0); X.lineTo(x1, y1); }, col, w, a);
const ncirc = (x, y, r, col, w = 3, a = 1) => neon(() => { X.moveTo(x + r, y); X.arc(x, y, Math.max(0.1, r), 0, TAU); }, col, w, a);
const narc = (x, y, r, a0, a1, col, w = 3, a = 1) => neon(() => { X.moveTo(x + Math.cos(a0) * r, y + Math.sin(a0) * r); X.arc(x, y, Math.max(0.1, r), a0, a1); }, col, w, a);
const nrect = (x, y, w, h, col, lw = 3, a = 1, r = 6) => neon(() => { X.moveTo(x + r, y); X.arcTo(x + w, y, x + w, y + h, r); X.arcTo(x + w, y + h, x, y + h, r); X.arcTo(x, y + h, x, y, r); X.arcTo(x, y, x + w, y, r); X.closePath(); }, col, lw, a);
const npoly = (pts, col, w = 3, a = 1, close = false) => neon(() => { pts.forEach((p, i) => i ? X.lineTo(p[0], p[1]) : X.moveTo(p[0], p[1])); if (close) X.closePath(); }, col, w, a);
function bgNeon(t, o = {}) {
  X.fillStyle = C.bg; X.fillRect(0, 0, DW, DH);
  const g = X.createRadialGradient(DW / 2, o.cy ?? 520, 30, DW / 2, o.cy ?? 520, 600); g.addColorStop(0, o.light || '#0c1424'); g.addColorStop(1, C.bg); X.fillStyle = g; X.fillRect(0, 0, DW, DH);
  for (let i = 0; i < 16; i++) { const k = frac(t * (0.01 + 0.012 * hash(i, 1)) + hash(i, 2)); glow(hash(i, 3) * DW, (1 - k) * DH, 30 + 40 * hash(i, 4), `rgba(${o.rgb || '90,150,255'},${0.10 + 0.08 * hash(i, 5)})`, 0.7); }   // bokeh
  if (o.floor !== false) { const fy = o.fy ?? 700; const gg = X.createLinearGradient(0, fy - 4, 0, fy + 40); gg.addColorStop(0, o.floorCol || 'rgba(127,216,255,0.28)'); gg.addColorStop(1, 'rgba(0,0,0,0)'); X.fillStyle = gg; X.fillRect(0, fy - 4, DW, 44); line(0, fy, DW, fy, o.floorCol2 || 'rgba(160,225,255,0.55)', 2, 'butt'); }
}
// bonhomme filaire (profil) : squelette de man.js (manJoints), traits néon
function stick(x, y, s, o = {}) {
  const dir = o.dir ?? 1, J = manJoints(o), col = o.col || C.acc, w = (o.w ?? 3.4), a = o.alpha ?? 1;
  const D = (p) => [x + dir * s * p[0], y + s * p[1]];
  const L = (p, q) => { const P1 = D(p), Q = D(q); return () => { X.moveTo(P1[0], P1[1]); X.lineTo(Q[0], Q[1]); }; };
  const path = (pts) => () => pts.forEach((p, i) => { const d = D(p); i ? X.lineTo(d[0], d[1]) : X.moveTo(d[0], d[1]); });
  X.save(); X.globalAlpha *= a;
  neon(path([J.sh, J.elbows[1], J.hands[1]]), col, w * 0.85, 0.55); neon(path([J.hip, J.knees[1], J.feet[1]]), col, w * 0.85, 0.55);
  neon(path([J.hip, J.sh, J.neck]), col, w);
  const hd = D(J.head); ncirc(hd[0], hd[1], 15.5 * s, col, w);
  neon(path([J.hip, J.knees[0], J.feet[0], [J.feet[0][0] + 9, J.feet[0][1]]]), col, w);
  neon(path([J.sh, J.elbows[0], J.hands[0]]), col, w);
  X.restore();
  return { head: hd, hip: D(J.hip), sh: D(J.sh), hand: D(J.hands[0]), handF: D(J.hands[1]), foot: D(J.feet[0]) };
}
function lying(x, y, s, o = {}) {                                              // bonhomme couché (de profil) : tête à gauche
  const col = o.col || C.acc, w = o.w ?? 3.2, br = Math.sin((o.t ?? 0) * 1.8 + (o.ph ?? 0)) * 1.2 * s;
  X.save(); X.globalAlpha *= o.alpha ?? 1;
  ncirc(x - 38 * s, y - 14 * s, 11 * s, col, w);
  neon(() => { X.moveTo(x - 26 * s, y - 12 * s + br); X.lineTo(x + 30 * s, y - 10 * s + br); X.lineTo(x + 60 * s, y - 4 * s); X.lineTo(x + 78 * s, y - 14 * s); }, col, w);
  neon(() => { X.moveTo(x - 16 * s, y - 12 * s + br); X.lineTo(x - 2 * s, y - 2 * s); X.lineTo(x + 18 * s, y - 4 * s); }, col, w * 0.8, 0.7);
  X.restore();
}
// mot géant : pop-in avec dépassement et petite secousse, lueur
function giant(str, t, t0, col, o = {}) {
  const u = t - t0; if (u < 0) return;
  const size = o.size ?? 96, k = eob(prog(u, 0, 0.16)), sc = 0.55 + 0.45 * k + (u < 0.12 ? 0.18 * (1 - u / 0.12) : 0), jx = u < 0.12 ? (hash(Math.floor(u * 40), 1) - 0.5) * 8 : 0;
  const out = o.t1 != null ? 1 - sm(prog(t, o.t1 - 0.1, o.t1)) : 1;
  X.save(); X.globalAlpha *= clamp(u * 12) * out; X.translate((o.x ?? DW / 2) + jx, o.y ?? 450); X.rotate(o.rot ?? 0); X.scale(sc, sc);
  X.font = `900 ${size}px Nunito, Inter, Arial, sans-serif`; X.textAlign = 'center'; X.textBaseline = 'middle';
  for (const [bl, al] of [[34, 0.35], [16, 0.5]]) { X.shadowColor = col; X.shadowBlur = bl; X.fillStyle = col; X.globalAlpha *= 1; X.fillText(str, 0, 0); }
  X.shadowBlur = 0; X.fillStyle = o.core || '#ffffff'; X.globalAlpha *= 0.9; X.fillText(str, 0, 0);
  X.restore();
}
function snow(t, n = 40, col = '#cfeeff', a = 1, y0 = 0, y1 = DH) { for (let i = 0; i < n; i++) { const k = frac(t * (0.05 + 0.06 * hash(i, 1)) + hash(i, 2)), x = hash(i, 3) * DW + Math.sin(t * 0.8 + i) * 14, y = lerp(y0, y1, k), r = 1 + 2.2 * hash(i, 4); X.globalAlpha = a * (0.35 + 0.5 * hash(i, 5)) * Math.min(1, k * 6, (1 - k) * 6); disc(x, y, r, col); } X.globalAlpha = 1; }
function flake(x, y, r, col, rot = 0, w = 2) { neon(() => { for (let i = 0; i < 6; i++) { const a = rot + i * Math.PI / 3; X.moveTo(x, y); X.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); const bx = x + Math.cos(a) * r * 0.6, by = y + Math.sin(a) * r * 0.6; X.moveTo(bx, by); X.lineTo(bx + Math.cos(a + 0.7) * r * 0.3, by + Math.sin(a + 0.7) * r * 0.3); X.moveTo(bx, by); X.lineTo(bx + Math.cos(a - 0.7) * r * 0.3, by + Math.sin(a - 0.7) * r * 0.3); } }, col, w); }
function label(s, x, y, size, col, a = 1, sp = 1.5) { text(s, x, y, size, col, { alpha: a, spacing: sp }); }
