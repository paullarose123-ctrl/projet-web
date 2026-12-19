'use strict';
/* core.js : temps, rendu 3D (three.js) puis habillage 2D (titres dorés, légendes mot à mot, cartouche du lieu, sous-titre, jauges) de la vidéo 11. Toutes les coordonnées 2D sont en pixels du film (1080 × 1920). */
const W = 1080, H = 1920, FPS = 30;
const cv = document.getElementById('cv'), X = cv.getContext('2d');
const TL = window.TL, P = {}; TL.phrases.forEach(p => P[p.id] = p);
const norm = s => s.toLowerCase().replace(/’/g, "'").replace(/[.,:;!?…]/g, '');
const wt = (id, txt, k = 0) => { const w = P[id].words.filter(w => norm(w.w) === norm(txt))[k]; if (!w) throw new Error('mot ' + id + ' ' + txt + ' ' + k + ' absent de ' + P[id].words.map(w => w.w).join(' ')); return w.t0; };
const VOICE_END = TL.phrases[TL.phrases.length - 1].t1, DUR = VOICE_END + 0.03, NF = Math.ceil(DUR * FPS);
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, prog = (t, a, b) => clamp((t - a) / (b - a)), sm = k => k * k * (3 - 2 * k);
const eio = k => k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2, eo = k => 1 - Math.pow(1 - k, 3);
const eob = k => { if (k <= 0) return 0; if (k >= 1) return 1; const c = 1.70158; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
const DEG = Math.PI / 180;
// ───────────────────────── 3D ─────────────────────────
const GL = document.createElement('canvas'); GL.width = W; GL.height = H;
const R3 = new THREE.WebGLRenderer({ canvas: GL, antialias: true, preserveDrawingBuffer: true });
R3.setPixelRatio(1); R3.setSize(W, H, false); R3.shadowMap.enabled = true; R3.shadowMap.type = THREE.PCFSoftShadowMap;
const CAM = new THREE.PerspectiveCamera(30, W / H, 1, 8000);
function newScene(o = {}) {
  const sc = new THREE.Scene(), sky = o.sky || '#79b7ee';
  sc.background = new THREE.Color(sky); sc.fog = new THREE.Fog(o.fog || '#cfe3f3', o.fogN ?? 420, o.fogF ?? 1500);
  const sun = new THREE.DirectionalLight(o.sunC || '#fff0d2', o.sunI ?? 1.25), p = o.sun || [-140, 230, 110]; sun.position.set(...p); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  const r = o.shadowR || 190, c = sun.shadow.camera; c.left = -r; c.right = r; c.top = r; c.bottom = -r; c.near = o.shadowNear ?? 10; c.far = o.shadowFar ?? 900; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.6;
  sun.target.position.set(...(o.target || [0, 0, 0])); sc.add(sun, sun.target);
  sc.add(new THREE.HemisphereLight(o.hemiS || '#d9ecff', o.hemiG || '#8c9a5a', o.hemiI ?? 0.82));
  sc.userData.sun = sun; return sc;
}
// ───────────────────────── scènes ─────────────────────────
const SCENES = [], EV = [];
const ev = (t, type, v = 1) => EV.push([t, type, v]);
function scene(id, t0, o) { SCENES.push({ id, t0, ...o }); }
function finishScenes() { SCENES.sort((a, b) => a.t0 - b.t0); SCENES.forEach((s, i) => { s.t1 = i + 1 < SCENES.length ? SCENES[i + 1].t0 : DUR; }); }
// ───────────────────────── texte et formes 2D ─────────────────────────
const FONT = 'Montserrat, "Arial Black", sans-serif';
function rrect(x, y, w, h, r) { X.beginPath(); X.moveTo(x + r, y); X.arcTo(x + w, y, x + w, y + h, r); X.arcTo(x + w, y + h, x, y + h, r); X.arcTo(x, y + h, x, y, r); X.arcTo(x, y, x + w, y, r); X.closePath(); }
function txt(s, x, y, size, fill, o = {}) {                                   // (x, y) = centre horizontal et ligne de base
  X.save(); X.font = `${o.weight || 900} ${size}px ${FONT}`; X.textAlign = o.align || 'center'; X.textBaseline = 'alphabetic'; if (o.spacing) X.letterSpacing = o.spacing + 'px';
  X.globalAlpha *= o.alpha ?? 1; if (o.rot) { X.translate(x, y); X.rotate(o.rot); x = 0; y = 0; }
  if (o.shadow) { X.shadowColor = o.shadowColor || 'rgba(0,0,0,0.5)'; X.shadowBlur = o.shadow; X.shadowOffsetY = o.shadowY ?? o.shadow * 0.5; }
  if (o.stroke) { X.lineJoin = 'round'; X.lineWidth = o.stroke; X.strokeStyle = o.strokeColor || '#2a1a05'; X.strokeText(s, x, y); X.shadowColor = 'transparent'; }
  X.fillStyle = fill; X.fillText(s, x, y); X.restore();
}
const tw = (s, size, weight = 900, spacing = 0) => { X.save(); X.font = `${weight} ${size}px ${FONT}`; if (spacing) X.letterSpacing = spacing + 'px'; const w = X.measureText(s).width; X.restore(); return w; };
const GOLD = ['#fff0a0', '#ffd23f', '#e89b0c'], ICE = ['#ffffff', '#cfe6ff', '#7fb0e8'], FIRE = ['#fff3a0', '#ffb62e', '#e5481c'], MINT = ['#eaffd0', '#9fe27a', '#3f9b3a'];
function title(s, t, t0, o = {}) {                                              // grand mot doré en haut, légèrement penché, qui rebondit à l'arrivée
  const k = eob(prog(t, t0, t0 + 0.22)); if (k <= 0.01) return; const size = o.size || (s.length > 11 ? 112 : 136), pal = o.pal || GOLD, y = o.y ?? 250;
  X.save(); X.translate(W / 2 + (o.dx || 0), y); X.rotate((o.rot ?? -0.025) + (1 - k) * 0.08); X.scale(k, k); X.globalAlpha *= clamp(k * 3);
  X.font = `900 ${size}px ${FONT}`; X.textAlign = 'center'; X.textBaseline = 'alphabetic'; X.lineJoin = 'round';
  const wdt = Math.min(X.measureText(s).width, 980), sc = X.measureText(s).width > 980 ? 980 / X.measureText(s).width : 1; X.scale(sc, sc);
  X.shadowColor = 'rgba(10,20,50,0.45)'; X.shadowBlur = 22; X.shadowOffsetY = 12; X.lineWidth = size * 0.17; X.strokeStyle = o.stroke || '#4a2f05'; X.strokeText(s, 0, 0); X.shadowColor = 'transparent';
  const g = X.createLinearGradient(0, -size * 0.8, 0, size * 0.05); g.addColorStop(0, pal[0]); g.addColorStop(0.5, pal[1]); g.addColorStop(1, pal[2]); X.fillStyle = g; X.fillText(s, 0, 0);
  X.restore();
}
function pill(s, x, y, o = {}) {                                                // petit cartouche (compteur, étiquette) : fond doré, texte sombre
  const size = o.size || 38, w = tw(s, size) + 56, h = size * 1.7; X.save(); X.translate(x, y); const k = o.k ?? 1; X.scale(k, k);
  X.shadowColor = 'rgba(0,0,0,0.35)'; X.shadowBlur = 14; X.shadowOffsetY = 6; rrect(-w / 2, -h / 2, w, h, h / 2); X.fillStyle = o.fill || '#f6c63c'; X.fill(); X.shadowColor = 'transparent'; X.lineWidth = 4; X.strokeStyle = o.border || '#7a5200'; X.stroke();
  txt(s, 0, size * 0.36, size, o.color || '#241503'); X.restore();
}
function card(x, y, w, h, k = 1) { X.save(); X.translate(x, y); X.scale(k, k); X.shadowColor = 'rgba(0,0,0,0.4)'; X.shadowBlur = 24; X.shadowOffsetY = 10; rrect(-w / 2, -h / 2, w, h, 26); X.fillStyle = 'rgba(20,21,26,0.92)'; X.fill(); X.shadowColor = 'transparent'; X.lineWidth = 2; X.strokeStyle = 'rgba(255,255,255,0.12)'; X.stroke(); X.restore(); }
function bar(x, y, w, h, frac, col, label, value) {                             // une ligne de jauge : libellé à gauche, valeur à droite, piste grise, remplissage
  txt(label, x, y - 20, 30, '#ffffff', { align: 'left', weight: 800 }); if (value != null) txt(value, x + w, y - 20, 30, col === '#ffffff' ? '#ffffff' : '#ffc83d', { align: 'right', weight: 800 });
  rrect(x, y, w, h, h / 2); X.fillStyle = 'rgba(255,255,255,0.14)'; X.fill(); if (frac > 0.005) { rrect(x, y, Math.max(h, w * frac), h, h / 2); X.fillStyle = col; X.fill(); }
}
// ───────────────────────── légendes mot à mot ─────────────────────────
let CAPS = [];
function buildCaptions() {
  const words = []; TL.phrases.forEach(p => p.words.forEach(w => words.push({ ...w, pid: p.id })));
  words.sort((a, b) => a.t0 - b.t0);
  let cur = [], chunks = []; const flush = () => { if (cur.length) { chunks.push(cur); cur = []; } };
  words.forEach((w, i) => { const s = w.w.replace(/[.,:;!?…]+$/, '').toUpperCase(); cur.push({ ...w, s });
    const len = cur.map(x => x.s).join(' ').length; const nx = words[i + 1], end = /[.,:;!?…]$/.test(w.w);
    if (cur.length >= 3 || len > 17 || (end && cur.length >= 2) || (nx && nx.pid !== w.pid) || (end && /[.!?…]$/.test(w.w))) flush(); });
  flush();
  CAPS = chunks.map((c, i) => ({ words: c, t0: c[0].t0, t1: i + 1 < chunks.length ? Math.max(c[c.length - 1].t1 + 0.05, Math.min(chunks[i + 1][0][0] ? 0 : 9e9, 9e9)) : c[c.length - 1].t1 + 0.3 }));
  CAPS.forEach((c, i) => { const nx = CAPS[i + 1]; c.t1 = nx ? Math.min(nx.t0, c.words[c.words.length - 1].t1 + 0.45) : c.words[c.words.length - 1].t1 + 0.3; });
}
function drawCaption(t) {
  const c = CAPS.find(c => t >= c.t0 - 0.02 && t < c.t1); if (!c) return;
  const ws = c.words, size = 88, gap = 26, y = 1395; X.save(); X.font = `900 ${size}px ${FONT}`;
  const widths = ws.map(w => X.measureText(w.s).width), pad = 26; let tot = widths.reduce((a, b) => a + b, 0) + gap * (ws.length - 1) + pad * 2;
  let sc = Math.min(1, 980 / tot); const cx = W / 2; X.translate(cx, y); X.scale(sc, sc); X.textAlign = 'left'; X.textBaseline = 'alphabetic'; let x = -tot / 2 + pad;
  const popk = eob(prog(t, c.t0, c.t0 + 0.16)); X.globalAlpha *= clamp(popk * 4);
  const ic = ws.findIndex((w, i) => t >= w.t0 - 0.02 && (i + 1 === ws.length || t < ws[i + 1].t0 - 0.02)), cur = ic < 0 ? 0 : ic;
  ws.forEach((w, i) => { const wd = widths[i];
    if (i === cur) { const k = 1 + 0.06 * (1 - prog(t, w.t0, w.t0 + 0.12)); X.save(); X.translate(x + wd / 2, -size * 0.34); X.scale(k, k); X.shadowColor = 'rgba(0,0,0,0.45)'; X.shadowBlur = 18; X.shadowOffsetY = 8; rrect(-wd / 2 - 22, -size * 0.72, wd + 44, size * 1.28, 24); const g = X.createLinearGradient(0, -size * 0.72, 0, size * 0.56); g.addColorStop(0, '#ffd24a'); g.addColorStop(1, '#f2a91c'); X.fillStyle = g; X.fill(); X.shadowColor = 'transparent'; X.lineWidth = 4; X.strokeStyle = '#8a5a05'; X.stroke(); X.restore();
      X.fillStyle = '#2a1a05'; X.fillText(w.s, x, 0); }
    else { X.save(); X.shadowColor = 'rgba(0,0,0,0.6)'; X.shadowBlur = 14; X.shadowOffsetY = 6; X.lineJoin = 'round'; X.lineWidth = 9; X.strokeStyle = 'rgba(0,0,0,0.55)'; X.globalAlpha *= (i < cur ? 1 : 0.5); X.strokeText(w.s, x, 0); X.shadowColor = 'transparent'; X.fillStyle = i < cur ? '#ffffff' : '#e6e9f2'; X.fillText(w.s, x, 0); X.restore(); }
    x += wd + gap; });
  X.restore();
}
function drawSub(t, S) {                                                         // sous-titre discret : la phrase en cours, en minuscules, sur fond gris translucide (à gauche)
  const p = TL.phrases.find(p => t >= p.t0 - 0.05 && t <= p.t1 + 0.25); if (!p || !p.text) return;
  let s = p.words.map(w => w.w).join(' ').replace(/\s+/g, ' '); s = s.charAt(0).toLowerCase() + s.slice(1);
  X.save(); X.font = `800 31px ${FONT}`; const maxw = 760, lines = []; let line = '';
  s.split(' ').forEach(w => { const q = line ? line + ' ' + w : w; if (X.measureText(q).width > maxw && line) { lines.push(line); line = w; } else line = q; }); lines.push(line);
  const wd = Math.max(...lines.map(l => X.measureText(l).width)) + 44, h = lines.length * 44 + 22, x = 56, y = 1545; X.globalAlpha *= clamp(prog(t, p.t0 - 0.05, p.t0 + 0.1));
  rrect(x, y, wd, h, 20); X.fillStyle = 'rgba(74,76,82,0.80)'; X.fill(); X.fillStyle = '#ffffff'; X.textAlign = 'left'; lines.forEach((l, i) => X.fillText(l, x + 22, y + 44 + i * 44 - 6)); X.restore();
}
function drawPill(S, t) {                                                        // cartouche du lieu + points de progression
  if (!S.place) return; const s = S.place.toUpperCase(), n = PLACES.length, size = 30, w = tw(s, size, 800, 1) + 64, h = 78, x = W / 2, y = 1256;
  X.save(); X.translate(x, y); const ent = S.noEnter ? 1 : 0; X.globalAlpha *= S.noEnter ? 1 : clamp(prog(t, S.t0, S.t0 + 0.18)); const k = S.noEnter ? 1 : eob(prog(t, S.t0, S.t0 + 0.22)); X.scale(0.9 + 0.1 * k, 0.9 + 0.1 * k);
  X.shadowColor = 'rgba(0,0,0,0.45)'; X.shadowBlur = 20; X.shadowOffsetY = 8; rrect(-w / 2, -h / 2, w, h, 16); X.fillStyle = 'rgba(17,18,22,0.90)'; X.fill(); X.shadowColor = 'transparent'; X.lineWidth = 3; X.strokeStyle = '#d9a52a'; X.stroke();
  txt(s, 0, -4, size, '#ffffff', { weight: 800, spacing: 1 });
  const gp = 16, x0 = -(n - 1) * gp / 2; for (let i = 0; i < n; i++) disc(x0 + i * gp, 22, i === S.idx ? 5.5 : 4, i === S.idx ? '#f6c63c' : 'rgba(170,170,176,0.75)');
  X.restore();
}
function disc(x, y, r, c) { X.beginPath(); X.arc(x, y, Math.max(0, r), 0, Math.PI * 2); X.fillStyle = c; X.fill(); }
const PLACES = ['Beauvais', 'Amiens', 'Laon', 'Strasbourg', 'Chartres', 'Bordeaux', 'Albi', 'Toulouse', 'Paris'];
// ───────────────────────── rendu d'une image ─────────────────────────
function render(f) {
  const t = Math.min(f / FPS, DUR - 0.001);
  let k = 0; while (k + 1 < SCENES.length && t >= SCENES[k + 1].t0) k++;
  const S = SCENES[k], u = t - S.t0, sc = S.get();
  S.cam(u, t, CAM); if (S.upd) S.upd(u, t); R3.render(sc, CAM);
  X.setTransform(1, 0, 0, 1, 0, 0); X.globalAlpha = 1; X.globalCompositeOperation = 'source-over'; X.shadowBlur = 0; X.drawImage(GL, 0, 0);
  X.save(); if (S.ui) S.ui(u, t); X.restore();
  X.save(); drawPill(S, t); drawCaption(t); drawSub(t, S); X.restore();
}
window.render = render; window.FPS = FPS; window.NF = NF; window.DUR = DUR;
