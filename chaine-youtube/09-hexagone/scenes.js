'use strict';
/* scenes.js : les neuf scènes de « Hexagone » de Renaud (ce que la chanson dénonce, avec trois extraits de la chanson). Illustration à plat (flat.js), pluie sur Paris, un nid d'abeilles de 12 mois en fil rouge. */
let T = {};
const phr = id => P[id].t0;
// ───────────────────────── scènes ─────────────────────────
function s1(t, u) {                                                          // « En 1975, une chanson sur la France est interdite d'antenne »
  paris(t);
  shot(u, () => {
    const k = eob(prog(t, T.y1975, T.y1975 + 0.3)); X.save(); X.translate(270, 215); X.scale(k, k); atext('1975', 0, 0, 104, F.gold, { shadow: 5 }); X.restore();
    const off = t >= T.ban;
    for (let i = 0; i < 10; i++) { const t0 = T.chanson + i * 0.2; if (t0 > T.ban - 0.1) break; const p = (t - t0) / 2.0; if (p < 0 || p > 1) continue; const col = [F.cream, '#4f77d6', F.red][i % 3];
      X.save(); X.globalAlpha *= Math.sin(Math.PI * Math.min(1, p * 1.2)); note(270 + (hash(i, 3) - 0.5) * 170 + Math.sin(p * 6 + i) * 16, 420 - p * 230, 1.5, col, Math.sin(p * 4 + i) * 0.3); X.restore(); }
    const sh = off ? Math.exp(-(t - T.ban) * 9) * Math.sin(t * 90) * 3 : 0;
    radio(270 + sh, 440, 1.25, t, { on: !off, lamp: off ? 0 : 1, dial: 0.3 + 0.15 * Math.sin(t * 0.8) });
    stamp('INTERDIT', 270, 445, -0.12, t, T.ban, 50);
  });
  shade(0.4);
}
function s2(t, u) {                                                          // « Son titre : Hexagone. Son auteur : Renaud, sur son tout premier album. »
  paris(t);
  shot(u, () => {
    const ks = eob(prog(t, phr('i2'), phr('i2') + 0.3)), kv = eo(prog(t, T.titre2 - 0.1, T.titre2 + 0.5));
    X.save(); X.translate(392, 435); X.rotate(-0.06); X.scale(0.82, 0.82);
    vinyl(70 + 100 * kv, 0, 108, t * 2.6);
    X.scale(ks, ks); fillRR(-106, -100, 212, 214, 6, 'rgba(10,14,40,0.35)'); fillRR(-110, -110, 220, 220, 6, F.navy); hex(0, -26, 60, null, F.cream, 5); hex(0, -26, 38, F.red, null);
    atext('RENAUD', 0, 76, 46, F.cream, { stroke: 0, spacing: 3 }); fillRR(-110, 92, 220, 18, 0, F.gold); atext('1975', 0, 108, 18, F.ink, { stroke: 0 }); X.restore();
    { const kr = eob(prog(t, phr('i2') + 0.1, phr('i2') + 0.5)); X.save(); X.globalAlpha *= clamp(kr * 1.4); renaud(118, 372 + (1 - kr) * 70, 0.9, t, { pose: 'guitar', mouth: 0 }); X.restore(); }
    const kh = eob(prog(t, T.hexa, T.hexa + 0.25)); X.save(); X.translate(270, 245); X.scale(kh, kh); atext('HEXAGONE', 0, 0, 70, F.gold, { shadow: 5 }); X.restore();
    const kp = eob(prog(t, T.prem, T.prem + 0.25)); X.save(); X.translate(392, 522); X.rotate(0.07); X.scale(kp, kp); fillRR(-82, -17, 164, 34, 4, F.red); atext('PREMIER ALBUM', 0, 8, 22, F.white, { stroke: 0, spacing: 1.5 }); X.restore();
  });
  shade(0.4);
}

function s3(t, u) {                                                          // « Il passe l'année en revue, mois par mois. Et chaque mois, il accuse. »
  paris(t);
  shot(u, () => {
    const kh = eob(prog(t, phr('i3'), phr('i3') + 0.3)); X.save(); X.translate(270, 400); X.scale(kh, kh); X.translate(-270, -400);
    honey(t, 270, 400, 50, { fill: i => lerp(T.passe, T.chaque, i / 11) }); X.restore();
    const ka = eob(prog(t, T.accuse, T.accuse + 0.25)); if (ka > 0) { X.save(); X.translate(270, 250); X.scale(ka, ka); X.rotate(-0.06); fillRR(-92, -22, 184, 44, 6, F.red); atext('ET IL ACCUSE', 0, 11, 30, F.white, { stroke: 0, spacing: 2 }); X.restore(); }
  });
  shade(0.4);
}
// carte d'un mois : Renaud chante à gauche (la bouche suit les mots de l'extrait), la carte du mois à droite, un nid d'abeilles qui montre où l'on en est dans l'année
function moisScene(t, u, o) {
  paris(t, o.tint ? { tint: o.tint } : undefined);
  shot(u, () => {
    const kc = eob(prog(t, o.t0, o.t0 + 0.3)); X.save(); X.translate(386, 290); X.scale(kc, kc);
    fillRR(-108, -88, 216, 184, 20, 'rgba(10,14,40,0.35)'); fillRR(-112, -92, 216, 184, 20, F.cream); strokeRR(-112, -92, 216, 184, 20, F.gold, 6);
    atext(o.mois, 0, -52, 32, F.navy, { stroke: 0, spacing: 2 }); o.icone(); atext(o.sous, 0, 80, 19, F.navy, { stroke: 0, spacing: 1.5 }); X.restore();
    honey(t, 386, 472, 24, { fill: i => i <= o.idx ? o.t0 - 0.5 : null, lit: o.idx });
    renaud(118, 372, 0.9, t, { pose: 'guitar', mouth: xmouth(t) });
    if (o.plus) o.plus();
  });
  shade(0.4);
}
function s4(t, u) {                                                          // « Février: Charonne. En 1962, des manifestants meurent lors d'une charge de police. » + extrait 1
  moisScene(t, u, { t0: phr('a1'), mois: 'FÉVRIER', sous: 'CHARONNE', idx: 1, icone: () => kepi(0, 22, 1.0) });
}
function s5(t, u) {                                                          // « Mars: l'Espagne de Franco exécute un anarchiste… La guillotine ne sera abolie qu'en 1981. » + extrait 2
  moisScene(t, u, { t0: phr('a2'), mois: 'MARS', sous: 'PEINE DE MORT', idx: 2, icone: () => gavel(-6, -22, 0.56, -0.5), plus: () => {
    const k = eob(prog(t, T.abolie, T.abolie + 0.25)); if (k > 0) { X.save(); X.translate(386, 404); X.rotate(-0.05); X.scale(k, k); fillRR(-104, -19, 208, 38, 5, F.red); atext('ABOLIE EN 1981', 0, 9, 24, F.white, { stroke: 0, spacing: 1.5 }); X.restore(); }
  } });
}
function s6(t, u) {                                                          // « Juin: la France commémore le Débarquement. Renaud lui rappelle Vichy. » + extrait 3
  moisScene(t, u, { t0: phr('a3'), mois: 'JUIN', sous: 'DÉBARQUEMENT', idx: 5, icone: () => { helmet(0, 18, 0.9); for (let i = 0; i < 3; i++) line(-52 + i * 14, 46 + i * 5, -28 + i * 14, 46 + i * 5, '#4f77d6', 3); }, plus: () => stamp('VICHY', 386, 300, 0.12, t, T.vichy, 46) });
}
function s7(t, u) {                                                          // « Et le reste de l'année, tout y passe: les vacances, la voiture, la télé. »
  paris(t);
  shot(u, () => {
    const kh = eob(prog(t, phr('a4'), phr('a4') + 0.3)); X.save(); X.translate(270, 190); X.scale(kh, kh); X.translate(-270, -190);
    honey(t, 270, 190, 36, { fill: i => phr('a4') - 0.3 + i * 0.02, lit: -1 }); X.restore();
    for (const [x, t0, fn] of [[112, T.vacances, (x, y, s) => parasol(x, y + 18, s * 0.8)], [270, T.voiture, (x, y, s) => car(x, y, s)], [428, T.tele, (x, y, s) => tv(x, y, s, t)]]) {
      const k = eob(prog(t, t0 - 0.05, t0 + 0.3)); if (k <= 0) continue; X.save(); X.translate(x, 440); X.scale(k, k); fillRR(-72, -88, 144, 176, 24, 'rgba(10,14,40,0.35)'); fillRR(-76, -92, 144, 176, 24, 'rgba(240,235,220,0.94)'); strokeRR(-76, -92, 144, 176, 24, F.gold, 5); fn(-4, 0, 0.78); X.restore();
    }
  });
  shade(0.4);
}
function s8(t, u) {                                                          // « Pas étonnant que France Inter n'en ait pas voulu. »
  const off = t >= T.voulu;
  paris(t, { tint: off ? 'rgba(120,10,10,0.10)' : 'rgba(0,0,0,0)' });
  shot(u, () => {
    sign('ANTENNE', 372, 214, 220, 56, !off || (t - T.voulu < 0.25 && Math.sin(t * 60) > 0), t);
    if (!off) for (let i = 0; i < 3; i++) { const p = frac((t - phr('f0')) * 0.9 + i / 3); X.save(); X.globalAlpha *= (1 - p) * clamp((t - phr('f0')) * 3); X.strokeStyle = F.cream; X.lineWidth = 4; X.beginPath(); X.arc(372, 392, 70 + 90 * p, 0, TAU); X.stroke(); X.restore(); }
    mic(372, 372, 0.95, t);
    if (!off) for (let i = 0; i < 4; i++) { const p = frac((t - phr('f0')) * 0.8 + i / 4); X.save(); X.globalAlpha *= Math.sin(Math.PI * p) * clamp((t - phr('f0')) * 2); note(lerp(222, 310, p), 360 - 46 * Math.sin(Math.PI * p) - 20 * p, 1.2, [F.cream, '#4f77d6', F.red, F.gold][i], 0.2); X.restore(); }
    renaud(112, 372, 0.95, t, { pose: 'sing', mouth: off ? 0 : 0.35 + 0.45 * Math.abs(Math.sin(t * 9)), brow: off ? 1 : 0 });
    ban(372, 398, 104, eo(prog(t, T.voulu + 0.1, T.voulu + 0.35)));
  });
  shade(0.4);
}
function s9(t, u) {                                                          // « Et toi, quel couplet est encore vrai aujourd'hui ? Dis-le en commentaire. »
  paris(t);
  shot(u, () => {
    const k = eob(prog(t, phr('f1'), phr('f1') + 0.3)); X.save(); X.translate(346, 345); X.scale(k, k); X.translate(-346, -345);
    honey(t, 346, 345, 38, { q: true, lit: Math.floor((t - T.f1) * 4) % 12, litCol: F.gold }); X.restore();
    bubbleC(346, 508, 100, 46, t, T.comm - 0.1);
    { const kr = eob(prog(t, phr('f1'), phr('f1') + 0.4)); X.save(); X.globalAlpha *= clamp(kr * 1.4); renaud(94, 372 + (1 - kr) * 60, 0.82, t, { pose: 'shrug', brow: 1, mouth: 0.15 }); X.restore(); }
  });
  shade(0.4);
}
// ───────────────────────── montage ─────────────────────────
function buildScenes() {
  const w = wt;
  T = {
    y1975: w('i1', '1975'), chanson: w('i1', 'chanson'), ban: w('i1', 'interdite'),
    titre2: w('i2', 'titre'), hexa: w('i2', 'Hexagone'), prem: w('i2', 'premier'),
    passe: w('i3', 'passe'), chaque: w('i3', 'chaque'), accuse: w('i3', 'accuse'),
    abolie: w('a2b', 'abolie'), vichy: w('a3', 'Vichy'),
    vacances: w('a4', 'vacances'), voiture: w('a4', 'voiture'), tele: w('a4', 'télé'),
    voulu: w('f0', 'voulu'), f1: w('f1', 'toi'), comm: w('f2', 'commentaire'),
  };
  scene('s1', 0, s1);
  scene('s2', phr('i2') - 0.12, s2);
  scene('s3', phr('i3') - 0.12, s3);
  scene('s4', phr('a1') - 0.12, s4);
  scene('s5', phr('a2') - 0.12, s5);
  scene('s6', phr('a3') - 0.12, s6);
  scene('s7', phr('a4') - 0.12, s7);
  scene('s8', phr('f0') - 0.12, s8);
  scene('s9', phr('f1') - 0.12, s9);
  // événements sonores (voir score.mjs)
  for (const id of ['i2', 'i3', 'a1', 'a2', 'a3', 'a4', 'f0', 'f1']) ev(phr(id) - 0.12, 'whoosh', 0.8);
  ev(T.ban, 'stamp', 1); ev(T.ban + 0.02, 'off', 1);
  ev(T.hexa, 'pop', 1); ev(T.prem, 'pop', 0.7);
  for (let i = 0; i < 12; i++) ev(lerp(T.passe, T.chaque, i / 11), 'tick', i);
  ev(T.accuse, 'pop', 1);
  ev(T.abolie, 'pop', 1); ev(T.vichy, 'stamp', 0.8);
  ev(T.vacances, 'pop', 0.9); ev(T.voiture, 'pop', 0.9); ev(T.tele, 'pop', 0.9);
  ev(T.voulu, 'off', 1); ev(T.voulu + 0.1, 'stamp', 0.8);
  ev(T.comm, 'chime', 1);
}
