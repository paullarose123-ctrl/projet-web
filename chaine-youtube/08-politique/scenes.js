'use strict';
/* ═════════════════════════════════════════════════════════════════════════════════════════════
   scenes.js : « À qui ressemblent les candidats ? » : douze images néon calées sur la voix (wt). Unités de 540 × 960.
   Règle d'équité : les trois candidats ont la même mise en scène (carte du candidat, sosie, « MAIS »), la même couleur (glace),
   le même temps ; les sosies étrangers sont tous en ambre ; aucune couleur de parti, aucun visage.
     1 ÉNERVER  2 SOSIE / PROPOSITIONS  3-5 Le Pen–Meloni  6-8 Lisnard–Milei  9-11 Mélenchon–Sanders  12 TOI ?
   ═════════════════════════════════════════════════════════════════════════════════════════════ */
const GY = 748;
let T = {};
const CC = () => C.acc, FC = () => C.amb;
// ───────────────────────── éléments communs ─────────────────────────
function flag(kind, x, y, w, h, a = 1) {                                      // drapeau (x, y = coin haut gauche)
  X.save(); X.globalAlpha *= a; X.beginPath(); X.rect(x, y, w, h); X.clip();
  const band = (cols, vert) => cols.forEach((c, i) => { X.fillStyle = c; if (vert) X.fillRect(x + w * i / cols.length, y, w / cols.length + 0.5, h); else X.fillRect(x, y + h * i / cols.length, w, h / cols.length + 0.5); });
  if (kind === 'fr') band(['#2c55c8', '#f2f6ff', '#e5384a'], true);
  else if (kind === 'it') band(['#2fbf71', '#f2f6ff', '#e5384a'], true);
  else if (kind === 'ar') { band(['#74c0ff', '#f2f6ff', '#74c0ff'], false); disc(x + w / 2, y + h / 2, h * 0.12, '#f5b83a'); }
  else if (kind === 'ua') band(['#2f7de1', '#ffd23f'], false);
  else if (kind === 'us') { for (let i = 0; i < 7; i++) { X.fillStyle = i % 2 ? '#f2f6ff' : '#d6334a'; X.fillRect(x, y + h * i / 7, w, h / 7 + 0.5); } X.fillStyle = '#2a4b9b'; X.fillRect(x, y, w * 0.42, h * 4 / 7); for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) disc(x + w * (0.07 + 0.09 * j), y + h * (0.08 + 0.15 * i), 1.3, '#fff'); }
  else if (kind === 'eu') { X.fillStyle = '#1f4fb8'; X.fillRect(x, y, w, h); for (let i = 0; i < 12; i++) { const an = i * TAU / 12; disc(x + w / 2 + Math.cos(an) * h * 0.32, y + h / 2 + Math.sin(an) * h * 0.32, Math.max(1.2, h * 0.045), '#ffd23f'); } }
  X.restore();
  nrect(x, y, w, h, '#cfe3ff', 2, 0.6 * a, 3);
}
function crossN(x, y, r, col = C.red, a = 1) { nline(x - r, y - r, x + r, y + r, col, 5, a); nline(x - r, y + r, x + r, y - r, col, 5, a); }
function checkN(x, y, r, col = '#5fe39a', a = 1) { npoly([[x - r, y], [x - r * 0.3, y + r * 0.8], [x + r, y - r * 0.8]], col, 6, a); }
function chainsaw(x, y, s, ang, t, col = C.amb, dir = 1) {                   // tronçonneuse, poignée en (x, y)
  X.save(); X.translate(x, y); X.scale(dir, 1); X.rotate(ang); X.scale(s, s);
  nrect(-6, -14, 52, 30, col, 3, 1, 6); neon(() => { X.moveTo(0, -14); X.quadraticCurveTo(-22, -34, -2, -34); X.lineTo(34, -34); }, col, 2.6, 0.9);
  nrect(46, -6, 78, 14, C.ivL, 2.6, 0.95, 7);
  X.save(); X.setLineDash([5, 5]); X.lineDashOffset = -t * 60; X.strokeStyle = col; X.lineWidth = 2.4; X.beginPath(); X.moveTo(50, -9); X.lineTo(120, -9); X.moveTo(50, 11); X.lineTo(120, 11); X.stroke(); X.restore();
  X.restore();
}
function brushcutter(x, y, s, ang, t, col = C.acc, dir = 1) {                // débroussailleuse : long tube, disque au bout
  X.save(); X.translate(x, y); X.scale(dir, 1); X.rotate(ang); X.scale(s, s);
  nline(-20, 0, 130, 0, col, 3.2); ncirc(22, -12, 10, col, 2.6); nline(22, -2, 22, 0, col, 2.6);
  X.save(); X.translate(136, 6); X.rotate(t * 9); ncirc(0, 0, 16, col, 2.6); for (let i = 0; i < 3; i++) { const a = i * TAU / 3; nline(0, 0, Math.cos(a) * 16, Math.sin(a) * 16, col, 2.2); } X.restore();
  X.restore();
}
function natoStar(x, y, r, col, a = 1) {
  ncirc(x, y, r, col, 3.4, a); ncirc(x, y, r * 0.78, col, 2, 0.6 * a);
  const pts = []; for (let i = 0; i < 8; i++) { const an = -Math.PI / 2 + i * Math.PI / 4, rr = i % 2 ? r * 0.2 : r * 0.78; pts.push([x + Math.cos(an) * rr, y + Math.sin(an) * rr]); }
  npoly(pts, col, 3, a, true);
}
function chip(txt, x, y, w, h, t, t0, col) {                                  // pastille de proposition : apparaît quand le mot est dit
  const u = t - t0; if (u < 0) return;
  const k = eob(prog(u, 0, 0.18)); X.save(); X.globalAlpha *= clamp(u * 10); X.translate(x + w / 2, y + h / 2); X.scale(0.7 + 0.3 * k, 0.7 + 0.3 * k); X.translate(-w / 2, -h / 2);
  fillRR(0, 0, w, h, 10, 'rgba(10,16,30,0.88)'); nrect(0, 0, w, h, col, 2.8, 1, 10);
  X.font = '900 17px Nunito, Arial, sans-serif'; const words = txt.split(' '); let l1 = txt, l2 = '';
  if (X.measureText(txt).width > w - 22) { let best = 1; for (let i = 1; i < words.length; i++) if (Math.abs(X.measureText(words.slice(0, i).join(' ')).width - X.measureText(words.slice(i).join(' ')).width) < Math.abs(X.measureText(words.slice(0, best).join(' ')).width - X.measureText(words.slice(best).join(' ')).width)) best = i; l1 = words.slice(0, best).join(' '); l2 = words.slice(best).join(' '); }
  text(l1, w / 2, l2 ? h / 2 - 3 : h / 2 + 6, 17, C.white, { weight: 900 }); if (l2) text(l2, w / 2, h / 2 + 17, 17, C.white, { weight: 900 });
  X.restore();
}
function deco(kind, head, dir, s, col) {                                      // un trait distinctif, jamais un visage
  const [hx, hy] = head; const r = 15.5 * s;
  if (kind === 'hair') neon(() => { X.moveTo(hx - dir * r * 0.6, hy - r * 0.9); X.quadraticCurveTo(hx - dir * r * 1.9, hy - r * 0.2, hx - dir * r * 1.5, hy + r * 1.7); }, col, 2.8);
  if (kind === 'wisps') for (let i = 0; i < 4; i++) nline(hx - dir * r * (0.2 + 0.3 * i), hy - r * 0.95, hx - dir * r * (0.5 + 0.35 * i), hy - r * (1.5 + 0.12 * i), C.white, 2.2, 0.9);
  if (kind === 'spikes') for (let i = 0; i < 5; i++) { const an = -Math.PI / 2 + (i - 2) * 0.42; nline(hx + Math.cos(an) * r, hy + Math.sin(an) * r, hx + Math.cos(an) * r * 1.55, hy + Math.sin(an) * r * 1.55, col, 2.6); }
}
function srcLine(s, a = 1) { label(s, 270, 804, 12, C.greyL, a, 0.6); }
// ───────────────────────── 1. ÉNERVER ─────────────────────────
function s1(t, u) {
  bgNeon(t, { fy: GY, light: '#1a0c12', rgb: '255,77,94' });
  const k = prog(t, T.ener - 0.25, T.ener + 0.05);
  for (const [x, i] of [[95, 0], [270, 1], [445, 2]]) {
    const hands = k > 0 ? [[46, -196 + 5 * Math.sin(t * 9 + i)], [30, -188 + 5 * Math.sin(t * 9 + i + 1)]] : undefined;
    const st = stick(x, GY, 1.3, { col: C.acc, t, hands, head: 0, slump: k > 0 ? 0 : 0.15 });
    withAlpha(sm(prog(t, 0.15 + i * 0.12, 0.45 + i * 0.12)), () => text('?', st.head[0], st.head[1] - 44, 54, C.amb, { weight: 900 }));
  }
  giant('ÉNERVER', t, T.ener, C.red, { y: 385, size: 92 });
}
// ───────────────────────── 2. SOSIE / PROPOSITIONS ─────────────────────────
function s2(t, u) {
  bgNeon(t, { fy: GY, light: '#14101a', rgb: '255,179,71' });
  const names = ['LE PEN', 'LISNARD', 'MÉLENCHON'];
  [95, 270, 445].forEach((x, i) => {
    const a = sm(prog(t, T.trois + i * 0.12, T.trois + 0.3 + i * 0.12));
    withAlpha(a, () => { const st = stick(x, GY, 1.1, { col: C.acc, t, hands: undefined }); label(names[i], x, GY + 22, 16, C.white, 1, 2); ncirc(x, st.head[1] - 78, 26, C.amb, 3, 0.9); text('?', x, st.head[1] - 66, 40, C.amb, { weight: 900 }); });
  });
  giant('SOSIE', t, T.sosie, C.amb, { y: 340, size: 128, t1: T.on - 0.05 });
  giant('PROPOSITIONS', t, T.prop, C.white, { y: 340, size: 58 });
}
// ───────────────────────── scènes par candidat ─────────────────────────
function candA(t, u, o) {                                                    // la carte du candidat
  bgNeon(t, { fy: GY, light: '#0b1424', rgb: '127,216,255' });
  stick(110, GY, 1.55, { col: C.acc, t, hands: [[46, -128], [30, -122]], head: 0 });
  flag('fr', 62, 330, 96, 64, sm(prog(t, o.t0, o.t0 + 0.3)));
  giant(o.name, t, o.tName, C.white, { y: 290, size: o.size, x: 270 });
  o.chips.forEach(([txt, ta], i) => chip(txt, 262, 410 + i * 82, 262, 62, t, ta, C.acc));
  label(o.full, 110, GY + 22, 14, C.white, 1, 2);
  srcLine(o.src);
}
function candB(t, u, o) {                                                    // le sosie
  bgNeon(t, { fy: GY, light: '#14100a', rgb: '255,179,71' });
  const sA = stick(125, GY, 1.45, { dir: 1, col: C.acc, t, hands: [[40, -130], [26, -124]] });
  const props = o.prop === 'chainsaw' ? [[52, -126], [40, -122]] : [[40, -130], [26, -124]];
  const sB = stick(415, GY, 1.45, { dir: -1, col: C.amb, t, hands: props });
  if (o.deco) deco(o.deco, sB.head, -1, 1.45, C.amb);
  if (o.prop === 'chainsaw') chainsaw(sB.hand[0], sB.hand[1], 1.0, -0.5, t, C.amb, -1);
  const kk = sm(prog(t, o.tName - 0.05, o.tName + 0.25));
  flag('fr', 77, 330, 96, 64, 1);
  flag(o.flag, 367, 330, 96, 64, kk);
  const pop = eob(prog(t, o.tName, o.tName + 0.3)); withAlpha(clamp(pop), () => { X.save(); X.translate(270, 470); X.scale(pop, pop); text('≈', 0, 0, 110, C.white, { weight: 900 }); X.restore(); });
  giant(o.foreign, t, o.tName, C.amb, { y: 285, size: o.size });
  label(o.cand, 125, GY + 22, 14, C.white, 1, 2); label(o.fullF, 415, GY + 22, 14, C.amb, 1, 2);
  srcLine(o.src);
}
function mais(t, t0) { giant('MAIS', t, t0, C.red, { y: 285, size: 104, rot: -0.04 }); }
// Le Pen / Meloni : l'Ukraine
function c_lepen(t, u) {
  bgNeon(t, { fy: GY, light: '#1a0c12', rgb: '255,77,94' });
  mais(t, T.mais1);
  const aR = sm(prog(t, T.ukr - 0.05, T.ukr + 0.3)), aL = sm(prog(t, T.mlp - 0.05, T.mlp + 0.3));
  label('MELONI', 405, 470, 20, C.amb, aR, 3); flag('ua', 345, 500, 120, 80, aR);
  label('LE PEN', 135, 470, 20, C.acc, aL, 3); flag('ua', 75, 500, 120, 80, aL);
  const kR = t >= T.soutient ? eob(prog(t, T.soutient, T.soutient + 0.25)) : 0; if (kR > 0) checkN(405, 540, 40 * kR, '#5fe39a');
  const kL = t >= T.arret ? eob(prog(t, T.arret, T.arret + 0.25)) : 0; if (kL > 0) crossN(135, 540, 38 * kL, C.red);
  label('AIDE À L\'UKRAINE', 270, 640, 17, C.white, sm(prog(t, T.ukr, T.ukr + 0.3)), 3);
  srcLine('Sources : Toute l\'Europe (7/12/2026), propos rapportés', 1);
}
// Lisnard / Milei : la débroussailleuse, l'UE
function c_lisnard(t, u) {
  bgNeon(t, { fy: GY, light: '#1a0c12', rgb: '255,77,94' });
  mais(t, T.mais2);
  const aR = sm(prog(t, T.mais2 + 0.2, T.mais2 + 0.5)), aL = sm(prog(t, T.debro - 0.1, T.debro + 0.25));
  withAlpha(aR, () => { chainsaw(330, 560, 1.15, -0.25, t, C.amb, 1); label('MILEI', 405, 470, 20, C.amb, 1, 3); });
  withAlpha(aL, () => { brushcutter(60, 560, 1.0, -0.2, t, C.acc, 1); label('LISNARD', 135, 470, 20, C.acc, 1, 3); });
  const aE = sm(prog(t, T.union - 0.05, T.union + 0.3)); flag('eu', 205, 628, 130, 86, aE);
  const kE = t >= T.europ ? eob(prog(t, T.europ, T.europ + 0.25)) : 0; if (kE > 0) checkN(270, 671, 28 * kE, '#5fe39a');
  label('RESTE DANS L\'UE', 270, 742, 15, C.white, aE, 3);
  srcLine('Sources : Sud Radio, programme Nouvelle Énergie — déc. 2026', 1);
}
// Mélenchon / Sanders : l'Otan
function c_melenchon(t, u) {
  bgNeon(t, { fy: GY, light: '#1a0c12', rgb: '255,77,94' });
  mais(t, T.mais3);
  label('MÉLENCHON', 270, 450, 20, C.acc, sm(prog(t, T.mais3 + 0.15, T.mais3 + 0.4)), 3);
  const a = sm(prog(t, T.mais3 + 0.2, T.mais3 + 0.5)); natoStar(270, 560, 78, C.ivL, a);
  const k = t >= T.quitter ? eob(prog(t, T.quitter, T.quitter + 0.3)) : 0; if (k > 0) crossN(270, 560, 70 * k, C.red);
  label('COMMANDEMENT DE L\'OTAN', 270, 690, 16, C.white, sm(prog(t, T.otan - 0.1, T.otan + 0.25)), 3);
  srcLine('Source : L\'Avenir en commun 2027 (6/11/2026)', 1);
}
// ───────────────────────── 12. TOI ? ─────────────────────────
function s12(t, u) {
  bgNeon(t, { fy: GY, light: '#14101a', rgb: '255,179,71' });
  giant('TOI ?', t, T.toi, C.white, { y: 290, size: 130 });
  [['it', 'MELONI', T.meloni], ['ar', 'MILEI', T.milei], ['us', 'SANDERS', T.sanders]].forEach(([f, n, ta], i) => {
    const k = eob(prog(t, ta, ta + 0.25)); if (t < ta) return;
    X.save(); X.globalAlpha *= clamp((t - ta) * 10); X.translate(270, 420 + i * 92); X.scale(0.8 + 0.2 * k, 0.8 + 0.2 * k);
    flag(f, -170, -26, 80, 54, 1); text(n, -66, 14, 46, C.amb, { weight: 900, align: 'left' }); X.restore();
  });
  const kb = sm(prog(t, T.comm, T.comm + 0.3));
  withAlpha(kb, () => { nrect(190, 708, 160, 52, C.white, 3, 1, 16); for (let i = 0; i < 3; i++) disc(240 + i * 30, 734 + 2 * Math.sin(t * 6 + i), 5, C.white); });
  label('SANS TE FÂCHER', 270, 684, 24, C.amb, sm(prog(t, T.fach, T.fach + 0.3)), 4);
  label('COMPARAISON DE PROPOSITIONS, PAS UN CONSEIL DE VOTE', 270, 804, 11, C.greyL, 0.9, 0.8);
}
// ───────────────────────── montage ─────────────────────────
function buildScenes() {
  const w = (id, m, k = 0) => wt(id, m, k);
  const at = (id, m, d = 0.08) => w(id, m) - d;
  T = {
    ener: w('i1', 'énerver'), trois: w('i2', 'Trois'), sosie: w('i2', 'sosie'), on: w('i3', 'On'), prop: w('i3', 'propositions'),
    mlpName: w('a1', 'Marine'), meloni: w('d1', 'Meloni'), milei: w('d1', 'Milei'), sanders: w('d1', 'Sanders'), toi: w('d1', 'toi'), comm: w('d2', 'commentaire'), fach: w('d2', 'fâcher'),
    mais1: w('a3', 'Mais'), ukr: w('a3', "l'Ukraine"), soutient: w('a3', 'soutient'), mlp: w('a3', 'Marine'), arret: w('a3', 'arrêter'),
    mais2: w('b3', 'Mais'), debro: w('b3', 'débroussailleuse'), union: w('b3', "l'Union"), europ: w('b3', 'européenne'),
    mais3: w('c3', 'Mais'), quitter: w('c3', 'quitter'), otan: w('c3', "l'OTAN"),
  };
  const lepen = { name: 'LE PEN', size: 104, full: 'MARINE LE PEN', tName: w('a1', 'Marine'), t0: at('a1', 'Marine'), src: 'Sources : contre-budget RN (6/10/2026), déclarations — déc. 2026',
    chips: [['IMMIGRATION PLUS STRICTE', w('a1', 'immigration')], ['PRIORITÉ NATIONALE', w('a1', 'priorité')], ['EUROPE DES NATIONS', w('a1', 'Europe')]] };
  const lisnard = { name: 'LISNARD', size: 96, full: 'DAVID LISNARD', tName: w('b1', 'Lisnard'), t0: at('b1', 'David'), src: 'Sources : programme Nouvelle Énergie, presse — déc. 2026',
    chips: [['200 Md€ D\'ÉCONOMIES', w('b1', '200')], ['MOINS D\'IMPÔTS', w('b1', "d'impôts")], ['MOINS D\'ÉTAT', w('b1', "d'État")]] };
  const melenchon = { name: 'MÉLENCHON', size: 70, full: 'JEAN-LUC MÉLENCHON', tName: w('c1', 'Mélenchon'), t0: at('c1', 'Jean-Luc'), src: 'Source : L\'Avenir en commun 2027 (6/11/2026)',
    chips: [['SMIC À 1 700 € NET', w('c1', 'Smic')], ['RETRAITE À 60 ANS', w('c1', 'retraite')], ['IMPÔT SUR LA FORTUNE', w('c1', 'impôt')]] };
  scene('s1', 0, s1); scene('s2', at('i2', 'Trois'), s2);
  scene('a1', at('a1', 'Marine'), (t, u) => candA(t, u, lepen));
  scene('a2', at('a2', 'Son'), (t, u) => candB(t, u, { cand: 'MARINE LE PEN', foreign: 'MELONI', fullF: 'GIORGIA MELONI', size: 96, flag: 'it', tName: w('a2', 'Meloni'), deco: 'hair', src: lepen.src }));
  scene('a3', at('a3', 'Mais'), c_lepen);
  scene('b1', at('b1', 'David'), (t, u) => candA(t, u, lisnard));
  scene('b2', at('b2', 'Son'), (t, u) => candB(t, u, { cand: 'DAVID LISNARD', foreign: 'MILEI', fullF: 'JAVIER MILEI', size: 104, flag: 'ar', tName: w('b2', 'Milei'), deco: 'spikes', prop: 'chainsaw', src: lisnard.src }));
  scene('b3', at('b3', 'Mais'), c_lisnard);
  scene('c1', at('c1', 'Jean-Luc'), (t, u) => candA(t, u, melenchon));
  scene('c2', at('c2', 'Son'), (t, u) => candB(t, u, { cand: 'JEAN-LUC MÉLENCHON', foreign: 'SANDERS', fullF: 'BERNIE SANDERS', size: 92, flag: 'us', tName: w('c2', 'Sanders'), deco: 'wisps', src: melenchon.src }));
  scene('c3', at('c3', 'Mais'), c_melenchon);
  scene('s12', at('d1', 'Et'), s12);
  CREAM = () => false;
  ev(T.ener, 'hit', 1.2); ev(T.ener + 0.2, 'slash', 0.8); ev(T.sosie, 'hit', 1.2); ev(T.sosie, 'whoosh', 0.5); ev(T.prop, 'hit', 0.9);
  for (const o of [lepen, lisnard, melenchon]) { ev(o.tName, 'hit', 1); o.chips.forEach(([, ta]) => ev(ta, 'glow', 0.6)); }
  ev(at('a2', 'Son'), 'whoosh', 0.6); ev(w('a2', 'Meloni'), 'hit', 1.2); ev(w('a2', 'Meloni') + 0.05, 'glow', 1);
  ev(at('b2', 'Son'), 'whoosh', 0.6); ev(w('b2', 'Milei'), 'hit', 1.2); ev(w('b2', 'Milei') + 0.05, 'glow', 1);
  ev(at('c2', 'Son'), 'whoosh', 0.6); ev(w('c2', 'Sanders'), 'hit', 1.2); ev(w('c2', 'Sanders') + 0.05, 'glow', 1);
  for (const m of [T.mais1, T.mais2, T.mais3]) { ev(m, 'slash', 1); ev(m + 0.05, 'hit', 1.3); }
  ev(T.soutient, 'chime', 0.8); ev(T.arret, 'slash', 0.9); ev(T.debro, 'whoosh', 0.5); ev(T.europ, 'chime', 0.8); ev(T.quitter, 'slash', 0.9);
  ev(T.toi, 'hit', 1.3); ev(T.meloni, 'chime', 0.7); ev(T.milei, 'chime', 0.7); ev(T.sanders, 'chime', 0.7); ev(T.comm, 'hit', 1.0); ev(T.fach, 'chime', 1);
}
