'use strict';
/* ═════════════════════════════════════════════════════════════════════════════════════════════
   vec.js : moteur VECTORIEL (pas de pixel art) de « Pourquoi on écoute de la musique triste quand on est triste ».
   Toile 1080 × 1920 dessinée en unités de 540 × 960 (échelle ×2). render(f) est une fonction pure du temps (aucun Math.random, aucun Date).
   Style : fond presque noir, mannequin crème sans visage, un accent violet (la musique, le monde intérieur) et un accent ambre (la lumière du réel),
   texte en haut (mots dits en blanc, mots à venir en gris, mots clés en violet), barre de progression fine en bas.
   ═════════════════════════════════════════════════════════════════════════════════════════════ */
const W = 1080, H = 1920, FPS = 30, DW = 540, DH = 960;
const cv = document.getElementById('cv'), X = cv.getContext('2d');
// ───────────────────────── voix → temps (comme engine.js de la chaîne) ─────────────────────────
const TL = window.TL, P = {};
TL.phrases.forEach(p => P[p.id] = p);
const norm = s => s.toLowerCase().replace(/[.,:;!?…]/g, '');
const wt = (id, txt, k = 0) => { const w = P[id].words.filter(w => norm(w.w) === norm(txt))[k]; if (!w) throw new Error('mot ' + id + ' ' + txt); return w.t0; };
const wt1 = (id, txt, k = 0) => { const w = P[id].words.filter(w => norm(w.w) === norm(txt))[k]; if (!w) throw new Error('mot ' + id + ' ' + txt); return w.t1; };
const VOICE_END = TL.phrases[TL.phrases.length - 1].t1, CARD_T = 2.0, OUT_T = 4.2, TCARD = VOICE_END, TOUT = VOICE_END + CARD_T;
const DUR = TOUT + OUT_T, NF = Math.ceil(DUR * FPS);
// ───────────────────────── palette ─────────────────────────
const C = {
  bg: '#111215', bg2: '#17161c', grid: 'rgba(255,255,255,0.028)', iv: '#d9d2c0', ivD: '#b3ab96', ivL: '#efe9d8', ivDD: '#8f8873',
  acc: '#a58cf0', accD: '#6d4fd0', accL: '#cbb9ff', amb: '#f2a83b', ambD: '#c9791c', ambL: '#ffd58a', grey: '#6f6f78', greyL: '#9a9aa3', white: '#f4f2ea',
  card: '#1b1a21', cardL: '#26252e', cream: '#e8e2d2', ink: '#1d1c22', red: '#e0604a',
};
// ───────────────────────── mathématiques ─────────────────────────
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const prog = (t, a, b) => clamp((t - a) / (b - a));
const sm = k => k * k * (3 - 2 * k);
const eio = k => k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
const eo = k => 1 - Math.pow(1 - k, 3);
const eob = k => { const c = 1.70158; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };   // dépasse puis revient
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
const TR = 0.45;                                                            // durée du fondu entre deux scènes
let CAPS = [];
const KEYW = new Set(['triste', 'tristes', 'tristesse', 'joie', 'larmes', 'chercheurs', 'enquête', 'nostalgie', 'imagination', 'régulation', 'émotions', 'empathie', 'empathiques', 'conséquence', 'danger', 'boucle', 'ressasser', 'sauvé', 'musique', 'chanson', 'absurde', 'pourquoi']);
function buildCaptions() {
  X.save(); X.font = '800 38px Nunito, Inter, Arial, sans-serif';
  const maxW = 430, sp = X.measureText(' ').width, pages = [];
  for (const p of TL.phrases) {
    let page = null, line = null, lw = 0;
    p.words.forEach((w, i) => {
      const ww = X.measureText(w.w).width;
      if (!page) { page = { t0: w.t0, lines: [], words: [] }; pages.push(page); line = []; page.lines.push(line); lw = 0; }
      if (lw + ww > maxW && line.length) {
        if (page.lines.length === 2) { page = { t0: w.t0, lines: [], words: [] }; pages.push(page); }
        line = []; page.lines.push(line); lw = 0;
      }
      const o = { w: w.w, t0: w.t0, t1: w.t1, width: ww, key: KEYW.has(norm(w.w)) }; line.push(o); lw += ww + sp;
    });
  }
  for (let i = 0; i < pages.length; i++) pages[i].t1 = i + 1 < pages.length ? pages[i + 1].t0 : pages[i].lines.at(-1).at(-1).t1 + 0.35;
  CAPS = pages; X.restore();
}
function drawCaption(t) {
  const pg = CAPS.find(p => t >= p.t0 - 0.04 && t < p.t1); if (!pg) return;
  const a = sm(prog(t, pg.t0 - 0.04, pg.t0 + 0.1)) * (1 - sm(prog(t, pg.t1 - 0.08, pg.t1)));
  X.save(); X.globalAlpha = a; X.font = '800 38px Nunito, Inter, Arial, sans-serif'; X.textAlign = 'left'; X.textBaseline = 'alphabetic';
  const sp = X.measureText(' ').width, y0 = 150 + (pg.lines.length === 1 ? 23 : 0), cr = CREAM(t);
  pg.lines.forEach((ln, li) => {
    const tw = ln.reduce((s, w) => s + w.width, 0) + sp * (ln.length - 1); let x = DW / 2 - tw / 2;
    for (const w of ln) {
      const said = t >= w.t0, k = said ? 1 : 0;
      X.fillStyle = cr ? (said ? (w.key ? C.accD : C.ink) : '#a39d8b') : (said ? (w.key ? C.acc : C.white) : C.grey);
      const pop = said ? 1 + 0.05 * Math.exp(-(t - w.t0) * 9) : 1;
      X.save(); X.translate(x + w.width / 2, y0 + li * 46); X.scale(pop, pop); X.fillText(w.w, -w.width / 2, 0); X.restore();
      x += w.width + sp;
    }
  });
  X.restore();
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
let OUTRO = null, CREAM = () => false;
function finishScenes() {
  SCENES.sort((a, b) => a.t0 - b.t0);
  SCENES.forEach((s, i) => { s.t1 = i + 1 < SCENES.length ? SCENES[i + 1].t0 : TOUT; if (!(s.t1 > s.t0 + 0.4)) throw new Error('scène trop courte : ' + s.id); });
  CH_T.length = 0; SCENES.slice(1).forEach(s => CH_T.push(s.t0));
}
function render(f) {
  const t = f / FPS;
  X.setTransform(1, 0, 0, 1, 0, 0); X.globalAlpha = 1; X.globalCompositeOperation = 'source-over'; X.shadowBlur = 0; X.fillStyle = C.bg; X.fillRect(0, 0, W, H);
  X.setTransform(2, 0, 0, 2, 0, 0);
  if (t >= TOUT) { OUTRO(t - TOUT); return; }
  let k = 0; while (k + 1 < SCENES.length && t >= SCENES[k + 1].t0) k++;
  const S = SCENES[k], u = t - S.t0;
  if (k > 0 && u < TR) {
    const Pv = SCENES[k - 1]; X.save(); Pv.draw(t, t - Pv.t0, Pv); X.restore();
    X.save(); X.globalAlpha = sm(u / TR); S.draw(t, u, S); X.restore();
  } else { X.save(); S.draw(t, u, S); X.restore(); }
  drawCaption(t); drawBar(t, !CREAM(t));
}
window.render = render; window.FPS = FPS; window.NF = NF; window.DUR = DUR;
