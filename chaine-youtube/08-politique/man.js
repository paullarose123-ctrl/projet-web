'use strict';
/* ═════════════════════════════════════════════════════════════════════════════════════════════
   man.js : le MANNEQUIN (profil, sans visage, crème) : squelette à deux os (cinématique inverse), marche sans glissement, assis, casque et fil violet.
   man(x, y, s, o) : (x, y) = point au sol entre les pieds (unités de 540 × 960) ; s = échelle (1 → ≈ 200 de haut) ; o :
     dir ±1 (1 : regarde à droite) · ph (phase de marche, en cycles) · walk 0..1 (mélange debout → marche) · sit 0..1 (assis : siège à 46 du sol) · lean (rad, buste penché en avant)
     · head (rad, tête penchée, + = vers le bas) · slump 0..1 (épaules affaissées) · hands [[x, y], [x, y]] (cibles des mains près / loin, en unités du mannequin depuis le sol, + x = devant)
     · phones 0..1 (casque et fil) · coat 0..1 (blouse blanche) · glasses 0..1 · alpha · tone 'iv' | 'grey' (foule) · shadow 0..1 · breath (respiration : amplitude, 1)
   renvoie { head, ear, hip, shoulder, handN, handF, foot } en unités de la toile.
   ═════════════════════════════════════════════════════════════════════════════════════════════ */
const MAN = { stride: 46, duty: 0.6, T: 1.0, L1: 44, L2: 44, A1: 33, A2: 33, torso: 62, hipY: -88 };
MAN.speed = MAN.stride / (MAN.duty * MAN.T);                                   // unités du mannequin par seconde : vitesse de marche SANS glissement (x = x0 + speed · s · dir · t)
function ik2(ax, ay, bx, by, l1, l2, bend) {
  let dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy) || 1; const m = l1 + l2 - 0.01;
  if (d > m) { dx *= m / d; dy *= m / d; d = m; bx = ax + dx; by = ay + dy; }
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a)), mx = ax + dx / d * a, my = ay + dy / d * a;
  return { k: [mx - bend * dy / d * h, my + bend * dx / d * h], e: [bx, by] };
}
function manJoints(o) {
  const walk = o.walk ?? 0, ph = o.ph ?? 0, sit = o.sit ?? 0, slump = o.slump ?? 0, br = (o.breath ?? 1) * Math.sin((o.t ?? 0) * 2.2) * 0.8;
  const lean = (o.lean ?? 0) + 0.05 * walk + 0.12 * slump;
  const bob = -2.4 * walk * Math.abs(Math.cos(Math.PI * 2 * ph * 2 - 0.4));
  const hip = [lerp(0, -2, sit), lerp(MAN.hipY, -50, sit) + bob];
  const feet = [], knees = [];
  for (let k = 0; k < 2; k++) {
    const u = frac(ph + 0.5 * k); let fx, fy;
    if (u < MAN.duty) { fx = MAN.stride / 2 - MAN.stride * (u / MAN.duty); fy = 0; }
    else { const v = (u - MAN.duty) / (1 - MAN.duty); fx = -MAN.stride / 2 + MAN.stride * eio(v); fy = -11 * Math.sin(Math.PI * v); }
    fx *= walk; fy *= walk;
    const sx = lerp(k ? 7 : -5, k ? 46 : 38, sit);                              // debout : pieds un peu écartés ; assis : pieds devant
    const px = fx + sx * (1 - walk), py = fy;
    const ik = ik2(hip[0], hip[1] + 2, px, py, MAN.L1, MAN.L2, -1); knees.push(ik.k); feet.push(ik.e);
  }
  const sh = [hip[0] + Math.sin(lean) * MAN.torso, hip[1] - Math.cos(lean) * MAN.torso + br * 0.4 + 5 * slump];
  const hd = (o.head ?? 0) + 0.22 * slump;
  const neck = [sh[0] + Math.sin(lean + hd * 0.6) * 12, sh[1] - Math.cos(lean + hd * 0.6) * 12];
  const head = [neck[0] + Math.sin(lean + hd) * 20 + 3, neck[1] - Math.cos(lean + hd) * 20];
  const hands = [], elbows = [];
  for (let k = 0; k < 2; k++) {
    let tx, ty;
    if (o.hands && o.hands[k]) { tx = o.hands[k][0]; ty = o.hands[k][1]; }
    else {
      const sw = Math.sin(Math.PI * 2 * (ph + 0.5 * (k ? 0 : 1))) * 22 * walk;                // balancier opposé aux jambes
      tx = sh[0] + 4 + sw; ty = sh[1] + 62 - 6 * walk + 5 * slump;
      if (sit) { tx = lerp(tx, hip[0] + 34, sit); ty = lerp(ty, hip[1] - 8, sit); }
    }
    const ik = ik2(sh[0], sh[1] + 2, tx, ty, MAN.A1, MAN.A2, 1); elbows.push(ik.k); hands.push(ik.e);
  }
  return { hip, sh, neck, head, feet, knees, hands, elbows, lean, hd };
}
function man(x, y, s, o = {}) {
  const dir = o.dir ?? 1, J = manJoints(o), a = o.alpha ?? 1, grey = o.tone === 'grey';
  const col = grey ? '#8b8b93' : C.iv, colD = grey ? '#64646c' : C.ivD, colL = grey ? '#a4a4ac' : C.ivL;
  const D = (px, py) => [x + dir * s * px, y + s * py];                          // unités du mannequin → toile
  X.save(); X.globalAlpha *= a;
  if ((o.shadow ?? 1) > 0) { ell(x + dir * s * J.hip[0] * 0.2, y + 2, 38 * s, 5.5 * s, `rgba(0,0,0,${0.38 * (o.shadow ?? 1)})`); }
  X.translate(x, y); X.scale(dir * s, s); X.lineCap = 'round'; X.lineJoin = 'round';
  const cap = (p, q, w, c) => { X.beginPath(); X.moveTo(p[0], p[1]); X.lineTo(q[0], q[1]); X.strokeStyle = c; X.lineWidth = w; X.stroke(); };
  const limb = (p, m, q, w, c, cl) => { for (const [cc, ww] of [[cl, w + 1.6], [c, w]]) { X.beginPath(); X.moveTo(p[0], p[1]); X.lineTo(m[0], m[1]); X.lineTo(q[0], q[1]); X.strokeStyle = cc; X.lineWidth = ww; X.stroke(); } };
  // membres éloignés (k = 1)
  limb(J.sh, J.elbows[1], J.hands[1], 13, colD, colD);
  limb(J.hip, J.knees[1], J.feet[1], 17, colD, '#55524a'); ell(J.feet[1][0] + 8, J.feet[1][1] - 3, 12, 5, colD);
  // torse (capsule) et cou
  const tg = X.createLinearGradient(-20, 0, 20, 0); tg.addColorStop(0, colL); tg.addColorStop(0.55, col); tg.addColorStop(1, colD);
  cap(J.hip, J.sh, 42, '#6d6858'); cap(J.hip, J.sh, 40.4, tg);
  cap(J.sh, J.neck, 15, col);
  if ((o.coat ?? 0) > 0) { const cc = X.createLinearGradient(-20, 0, 24, 0); cc.addColorStop(0, '#ffffff'); cc.addColorStop(1, '#cfd0d8'); X.save(); X.globalAlpha *= o.coat; cap([J.hip[0], J.hip[1] + 26], [J.sh[0], J.sh[1] + 2], 50, '#8f909a'); cap([J.hip[0], J.hip[1] + 26], [J.sh[0], J.sh[1] + 2], 48.4, cc); X.restore(); }
  // tête
  const hx = J.head[0], hy = J.head[1], hr = (o.lean ?? 0) + J.hd;
  X.save(); X.translate(hx, hy); X.rotate(hr * 0.5);
  const hg = X.createLinearGradient(-14, 0, 14, 0); hg.addColorStop(0, colL); hg.addColorStop(0.6, col); hg.addColorStop(1, colD);
  X.beginPath(); X.ellipse(0, 0, 18, 22, 0, 0, TAU); X.fillStyle = hg; X.fill(); X.strokeStyle = '#6d6858'; X.lineWidth = 1; X.stroke();
  if ((o.glasses ?? 0) > 0) { X.save(); X.globalAlpha *= o.glasses; ring(8, -1, 5.2, '#3a3a44', 1.6); line(3, -1, -2, -2, '#3a3a44', 1.2); X.restore(); }
  X.restore();
  // casque + fil
  const ph = o.phones ?? 0, ear = [hx - 1, hy + 2];
  if (ph > 0) {
    X.save(); X.globalAlpha *= ph;
    X.beginPath(); X.arc(hx - 1, hy - 1, 18.5, Math.PI * 1.02, Math.PI * 1.98); X.strokeStyle = C.acc; X.lineWidth = 3.4; X.stroke();
    ell(ear[0], ear[1], 6.2, 8.4, C.accD); ell(ear[0] - 0.8, ear[1] - 0.6, 4.2, 6.4, C.acc);
    const tgt = o.cable || [J.hands[0][0] - 2, J.hands[0][1] - 2];
    X.beginPath(); X.moveTo(ear[0] - 1, ear[1] + 7); X.bezierCurveTo(ear[0] - 8, ear[1] + 34, J.sh[0] - 10, J.sh[1] + 28, tgt[0], tgt[1]); X.strokeStyle = C.acc; X.lineWidth = 1.8; X.stroke();
    X.restore();
  }
  // membres proches (k = 0)
  limb(J.hip, J.knees[0], J.feet[0], 18, col, '#6d6858'); ell(J.feet[0][0] + 8.5, J.feet[0][1] - 3, 13, 5.4, col);
  limb(J.sh, J.elbows[0], J.hands[0], 14, col, '#6d6858'); disc(J.hands[0][0], J.hands[0][1], 7, colL);
  X.restore();
  return { head: D(hx, hy), ear: D(ear[0], ear[1]), hip: D(J.hip[0], J.hip[1]), shoulder: D(J.sh[0], J.sh[1]), handN: D(J.hands[0][0], J.hands[0][1]), handF: D(J.hands[1][0], J.hands[1][1]), foot: D(J.feet[0][0], J.feet[0][1]) };
}
// accessoires récurrents ─────────────────────────────────────────────────────────────────────────
function cloud(cx, cy, w, h, fill, stroke) {                                    // nuage de pensée / de pluie : cinq lobes
  const L = [[-0.32, 0.12, 0.26], [-0.1, -0.12, 0.3], [0.16, -0.08, 0.28], [0.34, 0.14, 0.24], [0, 0.18, 0.3]];
  X.beginPath(); for (const [ax, ay, r] of L) { X.moveTo(cx + ax * w + r * h, cy + ay * h); X.arc(cx + ax * w, cy + ay * h, r * h, 0, TAU); }
  if (fill) { X.fillStyle = fill; X.fill(); } if (stroke) { X.strokeStyle = stroke; X.lineWidth = 1.5; X.stroke(); }
}
function waves(x, y, r0, n, col, t, a = 1) {                                    // ondes sonores : arcs concentriques qui s'élargissent
  for (let i = 0; i < n; i++) { const k = frac(t * 0.9 + i / n); X.beginPath(); X.arc(x, y, r0 + k * 40, -0.9, 0.9); X.strokeStyle = col; X.lineWidth = 1.6; X.globalAlpha = a * (1 - k) * 0.9; X.stroke(); X.globalAlpha = 1; }
}
