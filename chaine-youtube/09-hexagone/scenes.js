'use strict';
/* scenes.js : les dix scènes de « Hexagone de Renaud : pourquoi cette chanson marque ». Illustration à plat (flat.js), pluie sur Paris, un nid d'abeilles de 12 mois en fil rouge. */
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
function s3(t, u) {                                                          // « Pourquoi est-elle restée dans toutes les têtes ? Trois raisons. »
  paris(t, { tint: 'rgba(40,20,70,0.10)' });
  shot(u, () => {
    const k = eob(prog(t, phr('i3'), phr('i3') + 0.35)); X.save(); X.translate(270, 300); X.scale(k, k);
    disc(-92, 118, 10, '#f3f6ff'); disc(-118, 146, 6, '#f3f6ff'); cloud(0, 0, 1.5);
    hex(0, 6, 62, F.gold, F.goldD, 4); atext('♪', 0, 36, 90, F.ink, { stroke: 0 });
    for (let i = 0; i < 3; i++) { const a = t * 1.6 + i * TAU / 3; note(Math.cos(a) * 118, 6 + Math.sin(a) * 52, 1.1, [F.red, '#4f77d6', F.navy][i], 0.3 * Math.sin(a)); }
    X.restore();
    [150, 270, 390].forEach((x, i) => badge(i + 1, x, 498, 34, t, T.trois + i * 0.2));
  });
  shade(0.4);
}
function s4(t, u) {                                                          // « Première raison : douze couplets, douze mois, toute une année de France. »
  paris(t);
  shot(u, () => {
    const kh = eob(prog(t, phr('r1'), phr('r1') + 0.3)); X.save(); X.translate(270, 400); X.scale(kh, kh); X.translate(-270, -400);
    honey(t, 270, 400, 50, { fill: i => lerp(T.douze, T.mois + 0.1, i / 11) }); X.restore();
    badge(1, 66, 240, 32, t, phr('r1') + 0.1);
  });
  shade(0.4);
}
function s5(t, u) {                                                          // « Février, la police. Mars, la peine de mort. Septembre, le Chili. »
  paris(t);
  const cur = t >= T.sept ? 2 : t >= T.mars1 ? 1 : 0, t0 = [T.fev, T.mars1, T.sept][cur], k = eob(prog(t, t0 - 0.05, t0 + 0.25));
  shot(u, () => {
    X.save(); X.translate(270, 300); X.scale(0.85 + 0.15 * k, 0.85 + 0.15 * k); fillRR(-122, -92, 252, 192, 22, 'rgba(10,14,40,0.35)'); fillRR(-126, -96, 252, 192, 22, F.cream); strokeRR(-126, -96, 252, 192, 22, F.gold, 6);
    atext(['FÉVRIER', 'MARS', 'SEPTEMBRE'][cur], 0, -52, 34, F.navy, { stroke: 0, spacing: 2 });
    if (cur === 0) kepi(0, 40, 1.25); if (cur === 1) gavel(-8, -10, 0.85, -0.5); if (cur === 2) flagC('cl', -75, -34, 150, 100);
    X.restore();
    honey(t, 270, 482, 27, { fill: i => ({ 1: T.fev, 2: T.mars1, 8: T.sept })[i] ?? null, lit: [1, 2, 8][cur] });
  });
  shade(0.4);
}
function s6(t, u) {                                                          // « Deuxième raison : elle dit ce que la radio n'ose pas dire. Résultat, France Inter refuse de la passer. »
  const off = t >= T.refuse;
  paris(t, { tint: off ? 'rgba(120,10,10,0.10)' : 'rgba(0,0,0,0)' });
  shot(u, () => {
    badge(2, 66, 240, 32, t, phr('r2') + 0.1);
    sign('ANTENNE', 372, 214, 220, 56, !off || (t - T.refuse < 0.25 && Math.sin(t * 60) > 0), t);
    if (!off) for (let i = 0; i < 3; i++) { const p = frac((t - T.radio) * 0.9 + i / 3); X.save(); X.globalAlpha *= (1 - p) * clamp((t - T.radio) * 3); X.strokeStyle = F.cream; X.lineWidth = 4; X.beginPath(); X.arc(372, 392, 70 + 90 * p, 0, TAU); X.stroke(); X.restore(); }
    mic(372, 372, 0.95, t);
    if (!off) for (let i = 0; i < 4; i++) { const p = frac((t - T.radio) * 0.8 + i / 4); X.save(); X.globalAlpha *= Math.sin(Math.PI * p) * clamp((t - phr('r2')) * 2); note(lerp(222, 310, p), 360 - 46 * Math.sin(Math.PI * p) - 20 * p, 1.2, [F.cream, '#4f77d6', F.red, F.gold][i], 0.2); X.restore(); }
    renaud(112, 372, 0.95, t, { pose: 'sing', mouth: off ? 0 : 0.35 + 0.45 * Math.abs(Math.sin(t * 9)), brow: off ? 1 : 0 });
    ban(372, 398, 104, eo(prog(t, T.refuse + 0.1, T.refuse + 0.35)));
  });
  shade(0.4);
}
function s7(t, u) {                                                          // « Troisième raison : elle ne vieillit pas, parce que Renaud la réécrit. »
  paris(t);
  shot(u, () => {
    badge(3, 66, 240, 32, t, phr('r3') + 0.1);
    const kp = eob(prog(t, phr('r3'), phr('r3') + 0.35)); X.save(); X.translate(362, 395); X.rotate(-0.05); X.scale(kp, kp);
    fillRR(-104, -138, 216, 280, 6, 'rgba(10,14,40,0.35)'); fillRR(-110, -144, 216, 280, 6, F.cream); line(-84, -144, -84, 136, 'rgba(229,56,43,0.5)', 2);
    for (let j = 0; j < 9; j++) line(-110, -112 + j * 28, 106, -112 + j * 28, 'rgba(79,119,214,0.3)', 1.5);
    const p1 = prog(t, phr('r3') + 0.5, T.parce + 0.2), p2 = prog(t, T.reecrit - 0.1, T.reecrit + 0.9); let tip = null;
    const scrib = (j, p, col, dy = 0) => { const N = 52; let pen = false; X.strokeStyle = col; X.lineWidth = 2.6; X.lineJoin = 'round'; X.lineCap = 'round'; X.beginPath(); let last = null;
      for (let q = 0; q < N * p; q++) { const x = -72 + q * 3.5, y = -118 + j * 28 + dy + 4 * Math.sin(q * 1.3 + j * 2) + (hash(q, j) - 0.5) * 5, gap = hash(q, j + 40) > 0.85; if (gap || !pen) X.moveTo(x, y); else X.lineTo(x, y); pen = !gap; last = [x, y]; } X.stroke(); return last; };
    [0, 1, 2, 3, 4, 5].forEach(j => { const pj = clamp(p1 * 6 - j); if (pj > 0) { const l = scrib(j, pj, F.navy); if (pj < 1) tip = l; } });
    if (p2 > 0) { const sk = prog(p2, 0, 0.35); line(-76, -118 + 2 * 28, -76 + 156 * sk, -118 + 2 * 28, F.red, 4); if (p2 > 0.35) { const l = scrib(6, prog(p2, 0.35, 1), F.red); if (p2 < 1) tip = l; } }
    if (tip) { X.save(); X.translate(tip[0], tip[1]); X.rotate(-0.9); fillRR(-4, -62, 8, 54, 2, F.gold); X.fillStyle = '#f3c9a8'; X.beginPath(); X.moveTo(-4, -8); X.lineTo(4, -8); X.lineTo(0, 4); X.closePath(); X.fill(); fillRR(-4, -70, 8, 10, 2, '#e47a8a'); X.restore(); }
    X.restore();
    const tw = tip ? [362 + kp * (tip[0] * Math.cos(-0.05) - tip[1] * Math.sin(-0.05)), 395 + kp * (tip[0] * Math.sin(-0.05) + tip[1] * Math.cos(-0.05))] : [330, 380], rx = 100, ry = 380, rs = 0.95;
    { const kr = eob(prog(t, phr('r3') + 0.05, phr('r3') + 0.4)); X.save(); X.globalAlpha *= clamp(kr * 1.4); renaud(rx, ry + (1 - kr) * 60, rs, t, { pose: 'write', hand: [(tw[0] - 30 - rx) / rs, (tw[1] - 24 - ry) / rs], brow: 0.3 }); X.restore(); }
  });
  shade(0.4);
}
function s8(t, u) {                                                          // « Quand la peine de mort est abolie, le couplet de mars change. En 2007, une nouvelle version cite la Colombie. »
  paris(t);
  shot(u, () => {
    const k0 = eob(prog(t, phr('r3b'), phr('r3b') + 0.35)), f1 = eob(prog(t, T.abolie, T.abolie + 0.25)), f2 = eob(prog(t, T.y2007, T.y2007 + 0.25)), pu = 1 + (t > T.mars2 && t < T.mars2 + 0.6 ? 0.07 * Math.sin((t - T.mars2) * 16) : 0);
    X.save(); X.translate(150, 350); X.scale(k0 * pu * (1 + 0.08 * Math.max(0, 1 - (t - T.abolie) * 5) * (t >= T.abolie ? 1 : 0)), k0 * pu); hex(0, 6, 98, 'rgba(10,14,40,0.35)'); hex(0, 0, 98, t >= T.abolie ? F.gold : '#25356a', t >= T.abolie ? F.goldD : '#8fa6d8', 5); atext('MARS', 0, 20, 64, t >= T.abolie ? F.ink : F.cream, { stroke: 0 }); X.restore();
    X.save(); X.translate(150, 488); X.scale(f1, f1); atext('1981', 0, 0, 46, F.cream, { shadow: 4 }); X.restore();
    X.save(); X.translate(390, 350); X.scale(k0, k0); hex(0, 6, 98, 'rgba(10,14,40,0.35)'); hex(0, 0, 98, t >= T.y2007 ? F.gold : '#25356a', null);
    const kc = eo(prog(t, T.colombie - 0.1, T.colombie + 0.4)); if (kc > 0) { X.save(); hexPath(0, 0, 98); X.clip(); X.globalAlpha *= kc; flagC('co', -100, -70, 200, 140); X.restore(); }
    hex(0, 0, 98, null, t >= T.y2007 ? F.goldD : '#8fa6d8', 5); atext('SEPT.', 0, 66, 38, t >= T.y2007 ? F.white : F.cream, { stroke: t >= T.y2007 ? 7 : 0 }); X.restore();
    X.save(); X.translate(390, 488); X.scale(f2, f2); atext('2007', 0, 0, 46, F.cream, { shadow: 4 }); X.restore();
  });
  shade(0.4);
}
function s9(t, u) {                                                          // « Des rappeurs ont même repris Renaud, sur un album dont le titre finit par : rien n'a changé. »
  paris(t, { tint: 'rgba(30,10,60,0.10)' });
  shot(u, () => {
    const k = eob(prog(t, phr('r3c'), phr('r3c') + 0.35)), kt = eob(prog(t, phr('r3c') + 0.25, phr('r3c') + 0.55));
    X.save(); X.translate(230, 395); X.rotate(-0.05); X.scale(k, k); vinyl(96, 6, 104, t * 3);
    fillRR(-108, -108, 216, 216, 6, 'rgba(10,14,40,0.35)'); fillRR(-112, -112, 216, 216, 6, F.gold); hex(78, -76, 20, F.ink, null);
    X.save(); X.scale(kt, kt); atext('HEXAGONE 2001…', -8, -82, 22, F.ink, { stroke: 0, spacing: 1 }); atext('RIEN', -4, -28, 56, F.ink, { stroke: 0 }); atext("N'A", -4, 22, 56, F.ink, { stroke: 0 }); atext('CHANGÉ', -4, 72, 56, F.red, { stroke: 0 }); X.restore(); X.restore();
    for (let i = 0; i < 7; i++) { const h = 20 + 62 * (0.5 + 0.5 * Math.sin(t * 7 + i * 1.7)) * (0.6 + 0.4 * hash(i, 2)); fillRR(402 + i * 15, 500 - h, 10, h, 3, i % 2 ? F.gold : F.cream); }
  });
  shade(0.4);
}
function s10(t, u) {                                                         // « Et toi, quel couplet est encore vrai aujourd'hui ? Dis-le en commentaire. »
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
    trois: w('i3', 'Trois'),
    douze: w('r1', 'douze'), mois: w('r1', 'mois'), annee: w('r1', 'année'),
    fev: w('r1b', 'Février'), mars1: w('r1b', 'Mars'), sept: w('r1b', 'Septembre'),
    radio: w('r2', 'radio'), refuse: w('r2', 'refuse'),
    vieillit: w('r3', 'vieillit'), parce: w('r3', 'parce'), reecrit: w('r3', 'réécrit'),
    abolie: w('r3b', 'abolie'), mars2: w('r3b', 'mars'), y2007: w('r3b', '2007'), colombie: w('r3b', 'Colombie'),
    rien: w('r3c', 'Rien'), f1: w('f1', 'toi'), comm: w('f2', 'commentaire'),
  };
  scene('s1', 0, s1);
  scene('s2', phr('i2') - 0.12, s2);
  scene('s3', phr('i3') - 0.12, s3);
  scene('s4', phr('r1') - 0.12, s4);
  scene('s5', phr('r1b') - 0.12, s5);
  scene('s6', phr('r2') - 0.12, s6);
  scene('s7', phr('r3') - 0.12, s7);
  scene('s8', phr('r3b') - 0.12, s8);
  scene('s9', phr('r3c') - 0.12, s9);
  scene('s10', phr('f1') - 0.12, s10);
  // événements sonores (voir score.mjs)
  for (const id of ['i2', 'i3', 'r1', 'r1b', 'r2', 'r3', 'r3b', 'r3c', 'f1']) ev(phr(id) - 0.12, 'whoosh', 0.8);
  ev(T.ban, 'stamp', 1); ev(T.ban + 0.02, 'off', 1);
  ev(T.hexa, 'pop', 1); ev(T.prem, 'pop', 0.7);
  [0, 1, 2].forEach(i => ev(T.trois + i * 0.2, 'pop', 0.8));
  for (let i = 0; i < 12; i++) ev(lerp(T.douze, T.mois + 0.1, i / 11), 'tick', i);
  ev(T.fev, 'pop', 0.9); ev(T.mars1, 'pop', 0.9); ev(T.sept, 'pop', 0.9);
  ev(T.refuse, 'off', 1); ev(T.refuse + 0.1, 'stamp', 0.8);
  ev(T.vieillit, 'scribble', 1); ev(T.reecrit - 0.1, 'scribble', 1);
  ev(T.abolie, 'pop', 1); ev(T.y2007, 'pop', 1); ev(T.rien, 'pop', 0.8);
  ev(T.comm, 'chime', 1);
}
