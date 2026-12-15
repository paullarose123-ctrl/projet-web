'use strict';
/* vec.js : moteur de la vidéo 9 (« Hexagone » de Renaud), dérivé de celui des vidéos 7 et 8. Toile 1080 × 1920 dessinée en unités de 540 × 960 ; render(f) est pure ; légende en haut, un mot géant par phrase, aucune sortie (la vidéo boucle sur son début). */
const W = 1080, H = 1920, FPS = 30, DW = 540, DH = 960;
const cv = document.getElementById('cv'), X = cv.getContext('2d');
// ───────────────────────── voix → temps (comme engine.js de la chaîne) ─────────────────────────
const TL = window.TL, P = {};
TL.phrases.forEach(p => P[p.id] = p);
const norm = s => s.toLowerCase().replace(/[.,:;!?…]/g, '');
const wt = (id, txt, k = 0) => { const w = P[id].words.filter(w => norm(w.w) === norm(txt))[k]; if (!w) throw new Error('mot ' + id + ' ' + txt); return w.t0; };
const wt1 = (id, txt, k = 0) => { const w = P[id].words.filter(w => norm(w.w) === norm(txt))[k]; if (!w) throw new Error('mot ' + id + ' ' + txt); return w.t1; };
const VOICE_END = TL.phrases[TL.phrases.length - 1].t1, TCARD = VOICE_END, TOUT = VOICE_END + 1.1;
const DUR = TOUT, NF = Math.ceil(DUR * FPS);
// ───────────────────────── palette ─────────────────────────
const C = {
  bg: '#05060a', bg2: '#0a0d16', grid: 'rgba(120,170,255,0.035)', iv: '#e8f1ff', ivD: '#a9bcd6', ivL: '#ffffff', ivDD: '#6f819c',
  acc: '#7fd8ff', accD: '#2a7fd6', accL: '#c7efff', amb: '#ffb347', ambD: '#d9791a', ambL: '#ffe0a8', grey: '#6d7686', greyL: '#9aa4b6', white: '#f2f6ff', card: '#0f1422', cardL: '#1a2236', cream: '#e8e2d2', ink: '#1d1c22', red: '#ff4d5e',
};
// ───────────────────────── mathématiques ─────────────────────────
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const prog = (t, a, b) => clamp((t - a) / (b - a));
const sm = k => k * k * (3 - 2 * k);
const eio = k => k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
const eo = k => 1 - Math.pow(1 - k, 3);
const eob = k => { if (k <= 0) return 0; if (k >= 1) return 1; const c = 1.70158; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };   // dépasse puis revient
const bump = (t, a, b, c, d) => sm(prog(t, a, b)) * (1 - sm(prog(t, c, d)));
const frac = v => v - Math.floor(v);
const TAU = Math.PI * 2;
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const hash = (i, s = 0) => { let h = Math.imul(i | 0, 374761393) + Math.imul(s | 0, 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
// ───────────────────────── primitives (unités de 540 × 960) ─────────────────────────
function rr(x, y, w, h, r) { X.beginPath(); X.moveTo(x + r, y); X.arcTo(x + w, y, x + w, y + h, r); X.arcTo(x + w, y + h, x, y + h, r); X.arcTo(x, y + h, x, y, r); X.arcTo(x, y, x + w, y, r); X.closePath(); }
function fillRR(x, y, w, h, r, col) { rr(x, y, w, h, r); X.fillStyle = col; X.fill(); }
function strokeRR(x, y, w, h, r, col, lw = 1) { rr(x, y, w, h, r); X.strokeStyle = col; X.lineWidth = lw; X.stroke(); }
function disc(x, y, r, col) { X.beginPath(); X.arc(x, y, Math.max(0, r), 0, TAU); X.fillStyle = col; X.fill(); }
function ring(x, y, r, col, lw = 1) { X.beginPath(); X.arc(x, y, Math.max(0, r), 0, TAU); X.strokeStyle = col; X.lineWidth = lw; X.stroke(); }
function ell(x, y, rx, ry, col, rot = 0) { X.beginPath(); X.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), rot, 0, TAU); X.fillStyle = col; X.fill(); }
function line(x0, y0, x1, y1, col, lw = 1, cap = 'round') { X.beginPath(); X.moveTo(x0, y0); X.lineTo(x1, y1); X.strokeStyle = col; X.lineWidth = lw; X.lineCap = cap; X.stroke(); }
function poly(pts, col) { X.beginPath(); pts.forEach((p, i) => i ? X.lineTo(p[0], p[1]) : X.moveTo(p[0], p[1])); X.closePath(); X.fillStyle = col; X.fill(); }
function glow(x, y, r, col, a = 1) { const g = X.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); X.save(); X.globalAlpha *= a; X.fillStyle = g; X.fillRect(x - r, y - r, 2 * r, 2 * r); X.restore(); }
function text(s, x, y, size, col, o = {}) {                                   // texte vectoriel ; o.align, o.weight, o.alpha, o.spacing
  X.save(); X.font = `${o.weight || 800} ${size}px Nunito, Inter, Arial, sans-serif`; X.textAlign = o.align || 'center'; X.textBaseline = o.base || 'alphabetic';
  if (o.alpha != null) X.globalAlpha *= o.alpha; X.fillStyle = col; if (o.spacing != null && 'letterSpacing' in X) X.letterSpacing = o.spacing + 'px'; X.fillText(s, x, y); X.restore();
}
function withAlpha(a, fn) { X.save(); X.globalAlpha *= a; fn(); X.restore(); }
// motif hachuré (le trait fin diagonal des mannequins) : créé une fois
let HATCH = null;
function hatchPattern() { if (HATCH) return HATCH; const c = document.createElement('canvas'); c.width = c.height = 8; const g = c.getContext('2d'); g.strokeStyle = 'rgba(0,0,0,0.16)'; g.lineWidth = 1; g.beginPath(); g.moveTo(-2, 10); g.lineTo(10, -2); g.stroke(); g.beginPath(); g.moveTo(-2, 6); g.lineTo(6, -2); g.stroke(); return HATCH = X.createPattern(c, 'repeat'); }
// ───────────────────────── fond ─────────────────────────
function bgDark(t, o = {}) {
  X.fillStyle = C.bg; X.fillRect(0, 0, DW, DH);
  const g = X.createRadialGradient(DW / 2, o.cy ?? 470, 40, DW / 2, o.cy ?? 470, 560); g.addColorStop(0, o.light || '#1c1b22'); g.addColorStop(1, C.bg); X.fillStyle = g; X.fillRect(0, 0, DW, DH);
  X.strokeStyle = C.grid; X.lineWidth = 1; X.beginPath();
  const gx = ((o.gx || 0) % 24 + 24) % 24; for (let x = -gx; x < DW; x += 24) { X.moveTo(x + 0.5, 0); X.lineTo(x + 0.5, DH); } for (let y = 0; y < DH; y += 24) { X.moveTo(0, y + 0.5); X.lineTo(DW, y + 0.5); }
  X.stroke();
}
function bgCream() { X.fillStyle = C.cream; X.fillRect(0, 0, DW, DH); const g = X.createRadialGradient(DW / 2, 480, 20, DW / 2, 480, 520); g.addColorStop(0, '#f3eee0'); g.addColorStop(1, C.cream); X.fillStyle = g; X.fillRect(0, 0, DW, DH); }
// ───────────────────────── scènes, légendes, barre ─────────────────────────
const SCENES = [], EV = [];
const scene = (id, t0, draw, o = {}) => SCENES.push({ id, t0, draw, ...o });
const ev = (t, type, v = 1) => EV.push([t, type, v]);
const TR = 0.10;                                                            // durée du fondu entre deux scènes
let CAPS = [];
const XLABEL = { e1: [['La', false], ['police', true]], e2: [['La', false], ['guillotine', true]], e3: [['Vichy', true]] };   // légende de chaque extrait (nos mots, pas les paroles)
const xwin = t => (TL.extraits || []).find(e => t >= e.t0 && t < e.t1);
const xmouth = t => { const e = xwin(t); if (!e) return 0; const r = t - e.t0; return e.mots.some(([a, b]) => r >= a && r <= b) ? 0.3 + 0.7 * Math.abs(Math.sin(r * 17)) : 0; };
const KEYW = new Set(['charonne', 'anarchiste', 'guillotine', '1981', '1962', 'vichy', 'accuse', 'vacances', 'voiture', 'télé', 'voulu', 'février', 'mars', 'juin', '1975', 'hexagone', 'renaud', 'interdite', "d'antenne", 'douze', 'couplets', 'mois', 'police', 'peine', 'mort', 'chili', 'radio', 'refuse', 'réécrit', 'abolie', 'couplet', 'colombie', 'rappeurs', 'rien', 'changé', 'vrai', 'commentaire', '2007', 'raisons', 'tête', 'têtes', 'premier', 'album']);
// légendes : morceaux de 1 à 3 mots, gros caractères Anton cernés de noir, au centre bas de l'image (comme le deuxième design de référence) ; le mot clé est en rouge
function buildCaptions() {
  const out = [];
  for (const p of TL.phrases) {
    let cur = [];
    const flush = () => { if (cur.length) out.push({ t0: cur[0].t0, words: cur, last: false }); cur = []; };
    p.words.forEach((w, i) => {
      const len = cur.reduce((s, x) => s + x.w.length + 1, 0) + w.w.length;
      if (cur.length && (cur.length >= 3 || len > 22)) flush();
      cur.push({ w: w.w, t0: w.t0, t1: w.t1, key: KEYW.has(norm(w.w)) });
      if (/[.,:;!?…]$/.test(w.w)) flush();
    });
    flush();
    out[out.length - 1].last = true;
  }
  for (let i = 0; i < out.length; i++) out[i].t1 = out[i].last ? out[i].words.at(-1).t1 + 0.3 : out[i + 1].t0;
  for (const e of (TL.extraits || [])) { const L = XLABEL[e.id] || []; out.push({ t0: e.t0 + 0.05, t1: e.t1, last: true, words: L.map(([w, key]) => ({ w, t0: e.t0, t1: e.t1, key })) }); }
  out.sort((a, b) => a.t0 - b.t0);
  CAPS = out;
}
function drawCaption(t) {
  const c = CAPS.find(p => t >= p.t0 - 0.02 && t < p.t1); if (!c) return;
  const u = t - c.t0, k = eob(prog(u, 0, 0.14)), fade = clamp(1 - (t - (c.t1 - 0.05)) / 0.05);
  X.save(); X.font = '400 100px Anton, Impact, sans-serif'; if ('letterSpacing' in X) X.letterSpacing = '1px';
  const txt = c.words.map(w => w.w.toUpperCase()), ws = txt.map(s => X.measureText(s).width), sp = X.measureText(' ').width * 0.9, tot = ws.reduce((a, b) => a + b, 0) + sp * (txt.length - 1);
  const size = Math.min(76, 76 * 470 / (tot * 0.76)); X.restore();
  const sc = size / 100, y = 662, W2 = tot * sc; let x = DW / 2 - W2 / 2 + (hash(Math.floor(u * 50), 4) - 0.5) * (u < 0.1 ? 3 : 0);
  X.save(); X.globalAlpha *= fade; X.translate(DW / 2, y - size * 0.3); X.scale(0.82 + 0.18 * k, 0.82 + 0.18 * k); X.rotate(-0.012); X.translate(-DW / 2, -(y - size * 0.3));
  txt.forEach((s, i) => { atext(s, x + ws[i] * sc / 2, y, size, c.words[i].key ? F.red : F.white, { shadow: 4, stroke: size * 0.2, spacing: 1 }); x += ws[i] * sc + sp * sc; });
  X.restore();
}
function drawTag(t) {                                                       // « ♪ Renaud · Hexagone · 1975 » pendant un extrait de la chanson
  const e = xwin(t); if (!e) return;
  const k = eob(prog(t, e.t0, e.t0 + 0.25)) * (1 - prog(t, e.t1 - 0.25, e.t1));
  X.save(); X.translate(DW / 2, 66); X.scale(k, k); fillRR(-132, -17, 264, 34, 17, 'rgba(8,12,30,0.78)'); strokeRR(-132, -17, 264, 34, 17, F.gold, 2);
  atext('♪ RENAUD · HEXAGONE · 1975', 0, 8, 19, F.cream, { stroke: 0, spacing: 1.5 }); X.restore();
}
const CH_T = [];                                                            // repères de chapitres de la barre de progression (début des scènes)
function drawBar(t, dark = true) {
  const x0 = 44, x1 = DW - 44, y = 776, p = clamp(t / TCARD);
  X.save(); X.globalAlpha = 0.9 * (1 - sm(prog(t, TCARD + 0.6, TCARD + 1.2)));
  line(x0, y, x1, y, dark ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.18)', 2, 'butt');
  line(x0, y, lerp(x0, x1, p), y, C.acc, 2, 'butt');
  for (const c of CH_T) { const xx = lerp(x0, x1, c / TCARD); line(xx, y - 4, xx, y + 4, dark ? 'rgba(255,255,255,0.3)' : 'rgba(0,0,0,0.3)', 1.5, 'butt'); }
  X.restore();
}
function vignette(a = 0.4) { const g = X.createRadialGradient(DW / 2, DH / 2, 280, DW / 2, DH / 2, 640); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${a})`); X.fillStyle = g; X.fillRect(0, 0, DW, DH); }
// ───────────────────────── rendu d'une image ─────────────────────────
let CREAM = () => false;
function finishScenes() {
  SCENES.sort((a, b) => a.t0 - b.t0);
  SCENES.forEach((s, i) => { s.t1 = i + 1 < SCENES.length ? SCENES[i + 1].t0 : TOUT; if (!(s.t1 > s.t0 + 0.4)) throw new Error('scène trop courte : ' + s.id); });
  CH_T.length = 0; SCENES.slice(1).forEach(s => CH_T.push(s.t0));
}
function render(f) {
  let t = f / FPS;
  X.setTransform(1, 0, 0, 1, 0, 0); X.globalAlpha = 1; X.globalCompositeOperation = 'source-over'; X.shadowBlur = 0; X.fillStyle = C.bg; X.fillRect(0, 0, W, H);
  X.setTransform(2, 0, 0, 2, 0, 0);
  const tt = Math.min(t, TOUT - 0.001); t = tt;
  let k = 0; while (k + 1 < SCENES.length && t >= SCENES[k + 1].t0) k++;
  const S = SCENES[k], u = t - S.t0;
  if (k > 0 && u < TR) {
    const Pv = SCENES[k - 1]; X.save(); Pv.draw(t, t - Pv.t0, Pv); X.restore();
    X.save(); X.globalAlpha = sm(u / TR); S.draw(t, u, S); X.restore();
  } else { X.save(); S.draw(t, u, S); X.restore(); }
  drawCaption(t); drawTag(t);
}
window.render = render; window.FPS = FPS; window.NF = NF; window.DUR = DUR;
