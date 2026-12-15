'use strict';
/* scenes.js : les huit scènes de « 536 : la pire année de l'histoire ? ». Illustration à plat (flat.js, ere.js) ; le soleil perd son éclat dans la première phrase et ne le retrouve pas. */
let T = {};
const phr = id => P[id].t0;
KEYW.clear(); ['536', 'soleil', 'éclat', 'pire', 'éclipse', "d'ombre", 'volcan', 'soufre', 'groenland', '25°c', 'pain', 'neige', 'août', 'éruption', '540', '541', 'peste', 'discute', 'commentaire', 'cendres', 'glaces', 'lequel'].forEach(w => KEYW.add(w));
const sunB = t => lerp(1, 0.12, eio(prog(t, T.eclat - 0.2, T.eclat + 1.0)));
function tag(txt, x, y, w, h, col, rot, k, size = 34) { if (k <= 0) return; X.save(); X.translate(x, y); X.rotate(rot); X.scale(k, k); fillRR(-w / 2 + 3, -h / 2 + 5, w, h, 8, 'rgba(10,14,40,0.4)'); fillRR(-w / 2, -h / 2, w, h, 8, col); atext(txt, 0, h * 0.18 + size * 0.28, size, F.white, { stroke: 0, spacing: 2 }); X.restore(); }
// ───────────────────────── scènes ─────────────────────────
function s1(t, u) {                                                          // « En 536, le soleil perd son éclat. Pendant un an. Un historien appelle ça : la pire année de l'histoire. »
  const b = sunB(t); ciel(t, { b, sx: 270, sy: 112 }); ville(t, 1 - b, 270, b);
  shot(u, () => {
    const k = eob(prog(t, 0.05, 0.4)); X.save(); X.translate(270, 352); X.scale(k, k); X.rotate(-0.03); atext('536', 0, 70, 210, F.cream, { shadow: 8, stroke: 30 }); X.restore();
    tag('LA PIRE ANNÉE ?', 270, 462, 316, 58, F.red, -0.04, eob(prog(t, T.pire, T.pire + 0.25)), 40);
  });
  ash(t, 1 - b);
  shade(0.35);
}
function s2(t, u) {                                                          // « L'historien de l'empereur Justinien note que le soleil brille comme dans une éclipse. »
  ciel(t, { b: 0.12, sx: 392, sy: 196, ecl: eio(prog(t, T.eclipse - 0.1, T.eclipse + 0.9)) }); ville(t, 0.9, 392, 0.12);
  shot(u, () => {
    const p = prog(t, T.note - 0.1, T.eclipse + 0.7), kp = eob(prog(t, phr('j1') + 0.05, phr('j1') + 0.4)), rx = 182, ry = 380, rs = 0.95;
    X.save(); X.globalAlpha *= clamp(kp * 1.4); const tip = parchemin(384, 440 + (1 - kp) * 50, 0.74, p, -0.04); X.restore();
    const tw = tip || [330, 410]; const kr = eob(prog(t, phr('j1'), phr('j1') + 0.4));
    X.save(); X.globalAlpha *= clamp(kr * 1.4); scribe(rx, ry + (1 - kr) * 60, rs, t, { pose: 'write', hand: [(tw[0] - 24 - rx) / rs, (tw[1] - 22 - ry) / rs], mouth: 0, brow: 0.2 }); X.restore();
    const kc = eob(prog(t, T.justinien - 0.05, T.justinien + 0.25)); if (kc > 0) { X.save(); X.translate(196, 150); X.scale(kc, kc); pastille('JUSTINIEN Ier · 527-565', 0, 0, 252); X.restore(); }
    const kn = eob(prog(t, phr('j1') + 0.15, phr('j1') + 0.45)); if (kn > 0) { X.save(); X.translate(182, 226); X.scale(kn, kn); pastille('PROCOPE', 0, 0, 120); X.restore(); }
  });
  ash(t, 0.7); shade(0.4);
}
function s3(t, u) {                                                          // « En Italie, Cassiodore écrit qu'à midi, les corps ne font plus d'ombre. »
  ciel(t, { b: 0.12, sx: 300, sy: 150 }); champs(t, 0.88);
  shot(u, () => {
    const sa = 1 - eo(prog(t, T.ombre - 0.05, T.ombre + 0.55)), kc = eob(prog(t, phr('j2') + 0.2, phr('j2') + 0.55));
    X.save(); X.globalAlpha *= sa * clamp(kc * 2); poly([[346, 556], [414, 556], [326, 596], [182, 596]], 'rgba(18,20,16,0.6)'); X.restore();
    X.save(); X.translate(380, 570 + (1 - kc) * 60); X.scale(1, 1); colonne(0, 0, 0.95); X.restore();
    const kr = eob(prog(t, phr('j2'), phr('j2') + 0.4)); X.save(); X.globalAlpha *= clamp(kr * 1.4);
    scribe(178, 380 + (1 - kr) * 60, 0.92, t, { pose: 'point', hand: [128, -34], robe: '#3f5a7a', hair: '#8e8a86', mouth: 0 }); X.restore();
    const k1 = eob(prog(t, T.cass - 0.05, T.cass + 0.25)); if (k1 > 0) { X.save(); X.translate(178, 222); X.scale(k1, k1); pastille('CASSIODORE · ITALIE', 0, 0, 220); X.restore(); }
    const k2 = eob(prog(t, T.midi - 0.05, T.midi + 0.25)); if (k2 > 0) { X.save(); X.translate(330, 208); X.scale(k2, k2); pastille('MIDI', 0, 0, 90); X.restore(); }
  });
  ash(t, 0.5); shade(0.4);
}
function s4(t, u) {                                                          // « La cause : un volcan. Les glaces du Groenland gardent une couche de soufre datée de 536. Lequel ? On l'ignore encore. »
  ciel(t, { b: 0.12, sx: 440, sy: 120 }); sol(0.9);
  const k = prog(t, T.volcan - 0.1, T.volcan + 1.6), sh = k > 0 && k < 0.7 ? 2.2 : 0;
  shot(u, () => {
    X.save(); X.translate((hash(Math.floor(t * 30), 1) - 0.5) * sh, (hash(Math.floor(t * 30), 2) - 0.5) * sh);
    volcan(160, 585, 0.95, t, k); X.restore();
    const kg = eob(prog(t, T.glaces - 0.1, T.glaces + 0.3)), hl = eo(prog(t, T.soufre - 0.05, T.soufre + 0.4));
    if (kg > 0) { X.save(); X.translate(350, 240 + (1 - kg) * 40); X.globalAlpha *= clamp(kg * 1.3); const band = carotte(0, 0, 70, 290, { hl }); X.restore();
      const kt = eob(prog(t, T.d536 - 0.05, T.d536 + 0.25)); if (kt > 0) { const yb = 240 + band[1]; line(385, yb, 408, yb, F.gold, 3); X.save(); X.translate(444, yb); X.scale(kt, kt); fillRR(-34, -22, 68, 44, 8, F.gold); atext('536', 0, 14, 38, F.ink, { stroke: 0 }); X.restore(); }
      const kp = eob(prog(t, T.groenland - 0.05, T.groenland + 0.25)); if (kp > 0) { X.save(); X.translate(350, 200); X.scale(kp, kp); pastille('GROENLAND', 0, 0, 150); X.restore(); } }
    const kq = eob(prog(t, T.lequel - 0.05, T.lequel + 0.3)); if (kq > 0) { X.save(); X.translate(160, 500); X.scale(kq, kq); X.rotate(Math.sin(t * 5) * 0.06); atext('?', 0, 50, 150, F.gold, { shadow: 6, stroke: 20 }); X.restore(); }
  });
  ash(t, 0.8); shade(0.4);
}
function s5(t, u) {                                                          // « Les cendres voilent le ciel, et les étés perdent jusqu'à 2,5 °C. »
  const kv = eio(prog(t, T.cendres - 0.1, T.voilent + 0.9));
  ciel(t, { b: 0.12 - 0.05 * kv, sx: 200, sy: 170 }); champs(t, 0.95);
  X.save(); const g = X.createLinearGradient(0, 0, 0, 560); g.addColorStop(0, `rgba(58,56,54,${0.78 * kv})`); g.addColorStop(1, 'rgba(58,56,54,0)'); X.fillStyle = g; X.fillRect(0, 0, DW, 560); for (let i = 0; i < 5; i++) ell(((t * 14 + i * 120) % 700) - 80, 60 + i * 70, 150, 34, `rgba(40,38,36,${0.45 * kv})`); X.restore();
  shot(u, () => {
    const kth = eob(prog(t, phr('k2') + 0.1, phr('k2') + 0.45)), mk = eio(prog(t, T.etes - 0.1, T.degres + 0.3));
    X.save(); X.translate(0, (1 - kth) * 80); X.globalAlpha *= clamp(kth * 1.4); thermo(398, 150, 330, mk, t); X.restore();
    const kn = eob(prog(t, T.degres - 0.05, T.degres + 0.3)); if (kn > 0) { X.save(); X.translate(170, 410); X.scale(kn, kn); X.rotate(-0.05); atext('-2,5°C', 0, 0, 118, F.cream, { shadow: 6, stroke: 20 }); X.restore(); }
  });
  ash(t, 1); shade(0.4);
}
function s6(t, u) {                                                          // « En Irlande, le pain manque. En Chine, il neige en août. »
  ciel(t, { b: 0.1, sx: 270, sy: 130 }); champs(t, 0.95);
  shot(u, () => {
    const carte = (x, t0, nom, fn) => { const k = eob(prog(t, t0 - 0.05, t0 + 0.3)); if (k <= 0) return; X.save(); X.translate(x, 340); X.scale(k, k);
      fillRR(-102, -146, 224, 300, 22, 'rgba(10,14,40,0.35)'); fillRR(-106, -150, 224, 300, 22, F.cream); strokeRR(-106, -150, 224, 300, 22, F.gold, 6); atext(nom, 6, -104, 34, F.navy, { stroke: 0, spacing: 2 }); fn(); X.restore(); };
    carte(138, T.irlande, 'IRLANDE', () => { pain(4, 10, 1.15); ban(6, 20, 78, eo(prog(t, T.manque - 0.05, T.manque + 0.3))); });
    carte(394, T.chine, 'CHINE', () => { calendrier(8, 24, 1.28, 'AOÛT', 1, t); X.save(); X.beginPath(); X.rect(-106, -86, 224, 240); X.clip(); const a = eo(prog(t, T.neige - 0.05, T.neige + 0.4)); for (let i = 0; i < 14; i++) { X.save(); X.globalAlpha *= a; flocon(-90 + hash(i, 61) * 200, -80 + ((hash(i, 62) * 240 + (t - T.neige) * 60) % 240), 6 + 7 * hash(i, 63), t + i, '#6fa0d8'); X.restore(); } X.restore(); });
  });
  snow(t, eo(prog(t, T.neige, T.neige + 0.6)) * 0.8); ash(t, 0.8); shade(0.4);
}
function s7(t, u) {                                                          // « Puis une deuxième éruption, vers 540. Et en 541, la peste frappe l'empire de Justinien. »
  ciel(t, { b: 0.1, sx: 270, sy: 70 }); sol(0.95);
  shot(u, () => {
    const col = (x, yr, t0, fn, big = false) => { const k = eob(prog(t, t0 - 0.05, t0 + 0.3)); if (k <= 0) return; X.save(); X.translate(x, 190); X.scale(k, k); hex(0, 6, 62, 'rgba(10,14,40,0.4)'); hex(0, 0, 62, big ? F.red : F.gold, big ? '#7a1710' : F.goldD, 5); atext(yr, 0, 20, 56, big ? F.white : F.ink, { stroke: 0 }); X.restore(); fn(k); };
    line(60, 190, 480, 190, 'rgba(255,255,255,0.25)', 4);
    col(110, '536', phr('l') - 0.05, () => volcan(110, 585, 0.42, t, 1));
    col(270, '540', T.deux, () => volcan(270, 585, 0.42, t, eo(prog(t, T.deux + 0.1, T.deux + 1.0))));
    col(430, '541', T.e541 - 0.1, () => { const kr = eo(prog(t, T.peste - 0.1, T.peste + 0.9)); rat(lerp(372, 414, kr), 560, 1.15, t, 1); const ks = eob(prog(t, T.peste - 0.05, T.peste + 0.3)); if (ks > 0) { X.save(); X.translate(424, 440); X.scale(ks, ks); pastille('LA PESTE', 0, 0, 120); X.restore(); } });
  });
  ash(t, 0.8); shade(0.4);
}
function s8(t, u) {                                                          // « Pire année de l'histoire ? Cela se discute. Et toi, tu en vois une pire ? Dis-le en commentaire. »
  ciel(t, { b: 0.12, sx: 150, sy: 130 }); ville(t, 0.9, 150, 0.12);
  shot(u, () => {
    const k1 = eob(prog(t, phr('m'), phr('m') + 0.3)), k2 = eob(prog(t, T.pire2 - 0.05, T.pire2 + 0.3));
    X.save(); X.translate(376, 212); X.scale(k1, k1); hex(0, 6, 84, 'rgba(10,14,40,0.4)'); hex(0, 0, 84, F.gold, F.goldD, 6); atext('536', 0, 28, 78, F.ink, { stroke: 0 }); X.restore();
    X.save(); X.translate(376, 322); X.scale(k2, k2); atext('VS', 0, 14, 40, F.cream, { shadow: 4, stroke: 8 }); X.restore();
    X.save(); X.translate(376, 428); X.scale(k2, k2); hex(0, 6, 84, 'rgba(10,14,40,0.4)'); hex(0, 0, 84, F.navy, '#8fa6d8', 6); atext('?', 0, 40, 110, F.cream, { stroke: 0 }); X.restore();
    bubbleC(376, 538, 100, 46, t, T.comm - 0.1);
    const kr = eob(prog(t, phr('m'), phr('m') + 0.4)); X.save(); X.globalAlpha *= clamp(kr * 1.4); scribe(176, 380 + (1 - kr) * 60, 0.88, t, { pose: 'shrug', brow: 1, mouth: 0.12 }); X.restore();
  });
  ash(t, 0.5); shade(0.4);
}
// ───────────────────────── montage ─────────────────────────
function buildScenes() {
  const w = wt;
  T = {
    eclat: w('i1', 'éclat'), y536: w('i1', '536'), pire: w('i2', 'pire'),
    justinien: w('j1', 'Justinien'), note: w('j1', 'note'), eclipse: w('j1', 'éclipse'),
    cass: w('j2', 'Cassiodore'), midi: w('j2', 'midi'), ombre: w('j2', "d'ombre"),
    volcan: w('k1', 'volcan'), glaces: w('k1', 'glaces'), groenland: w('k1', 'Groenland'), soufre: w('k1', 'soufre'), d536: w('k1', '536'), lequel: w('k1b', 'Lequel'),
    cendres: w('k2', 'cendres'), voilent: w('k2', 'voilent'), etes: w('k2', 'étés'), degres: w('k2', '2,5°C'),
    irlande: w('k3', 'Irlande'), manque: w('k3', 'manque'), chine: w('k3', 'Chine'), neige: w('k3', 'neige'),
    deux: w('l', 'deuxième'), e540: w('l', '540'), e541: w('l', '541'), peste: w('l', 'peste'),
    discute: w('m', 'discute'), f1: w('f1', 'toi'), pire2: w('f1', 'pire'), comm: w('f2', 'commentaire'),
  };
  scene('s1', 0, s1);
  scene('s2', phr('j1') - 0.12, s2);
  scene('s3', phr('j2') - 0.12, s3);
  scene('s4', phr('k1') - 0.12, s4);
  scene('s5', phr('k2') - 0.12, s5);
  scene('s6', phr('k3') - 0.12, s6);
  scene('s7', phr('l') - 0.12, s7);
  scene('s8', phr('m') - 0.12, s8);
  // événements sonores (voir score.mjs)
  for (const id of ['j1', 'j2', 'k1', 'k2', 'k3', 'l', 'm']) ev(phr(id) - 0.12, 'whoosh', 0.8);
  ev(0.05, 'pop', 1); ev(T.eclat, 'dim', 1); ev(T.pire, 'stamp', 1);
  ev(T.note, 'scribble', 1); ev(T.eclipse, 'pop', 0.8); ev(T.justinien, 'pop', 0.7);
  ev(T.cass, 'pop', 0.7); ev(T.ombre, 'off', 0.8);
  ev(T.volcan, 'rumble', 1); ev(T.glaces, 'crack', 1); ev(T.soufre, 'pop', 0.8); ev(T.d536, 'pop', 1); ev(T.lequel, 'pop', 0.8);
  ev(T.cendres, 'wind', 1); ev(T.etes, 'drop', 1); ev(T.degres, 'stamp', 0.8);
  ev(T.irlande, 'pop', 0.8); ev(T.manque, 'off', 0.8); ev(T.chine, 'pop', 0.8); ev(T.neige, 'crack', 0.7);
  ev(T.deux, 'rumble', 0.8); ev(T.peste, 'pop', 1);
  ev(T.pire2, 'pop', 0.9); ev(T.comm, 'chime', 1);
}
