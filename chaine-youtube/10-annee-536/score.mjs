// node score.mjs build/score.wav : musique, ambiances et bruitages synthétisés de « 536 : la pire année de l'histoire ? ».
// Lit build/timeline.json (voix) et build/events.json (événements des scènes) ; écrit build/score.wav (somme), build/score_music.wav (musique + ambiances) et build/score_sfx.wav (bruitages),
// 48 kHz stéréo, comme rendu.sh les attend. Tout est synthétisé : nappes, piano doux, cloche, vent de cendres, grondement, bruitages ; aucune dépendance, aucun fichier tiers.
// Un accord de ré majeur clair s'éteint sur « éclat » ; ensuite ré mineur lent (Ré m – Si b – Sol m – La), piano grave, vent, grondement du volcan, pouls grave à l'arrivée de la peste, accord final sur « commentaire ».
import fs from 'fs';
const SR = 48000, OUT = process.argv[2] || 'build/score.wav';
const TL = JSON.parse(fs.readFileSync('build/timeline.json', 'utf8')), EVJ = JSON.parse(fs.readFileSync('build/events.json', 'utf8'));
const DUR = EVJ.dur, N = Math.ceil(DUR * SR), EVS = EVJ.events;
const norm = s => s.toLowerCase().replace(/[.,:;!?…]/g, '');
const P = {}; TL.phrases.forEach(p => P[p.id] = p);
const wordT = (id, m, k = 0) => { const p = P[id]; if (!p) return null; const w = p.words.filter(w => norm(w.w) === norm(m))[k]; return w ? w.t0 : p.t0; };
const phraseT = id => (P[id] ? P[id].t0 : null), phraseT1 = id => (P[id] ? P[id].t1 : null);
const VOICE_END = TL.phrases.at(-1).t1, TOUT = VOICE_END + 1.1;
const hash = (i, s = 0) => { let h = Math.imul(i | 0, 374761393) + Math.imul(s | 0, 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
const mk = () => [new Float32Array(N), new Float32Array(N)];
const MUS = mk(), AMB = mk(), SFX = mk(), SEND = mk();                        // SEND : envoi vers la réverbération (musique + bruitages)
// ───────────────────────── outils ─────────────────────────
function put(bus, t0, sig, g = 1, pan = 0, send = 0) {                        // mixe un signal mono dans un bus stéréo (loi de panoramique à puissance constante)
  const s0 = Math.round(t0 * SR), gl = g * Math.cos((pan + 1) * Math.PI / 4), gr = g * Math.sin((pan + 1) * Math.PI / 4);
  for (let i = 0; i < sig.length; i++) { const k = s0 + i; if (k < 0 || k >= N) continue; const v = sig[i]; bus[0][k] += v * gl; bus[1][k] += v * gr; if (send) { SEND[0][k] += v * gl * send; SEND[1][k] += v * gr * send; } }
}
const env = (n, a, r) => { const e = new Float32Array(n); for (let i = 0; i < n; i++) { const t = i / SR; e[i] = Math.min(1, t / a) * Math.min(1, (n - i) / SR / r); } return e; };
function lp1(x, fc) { const a = 1 - Math.exp(-2 * Math.PI * fc / SR); let y = 0; for (let i = 0; i < x.length; i++) { y += a * (x[i] - y); x[i] = y; } return x; }
function hp1(x, fc) { const a = Math.exp(-2 * Math.PI * fc / SR); let y = 0, xp = 0; for (let i = 0; i < x.length; i++) { const v = a * (y + x[i] - xp); xp = x[i]; y = v; x[i] = v; } return x; }
function noise(n, seed) { const x = new Float32Array(n); let s = (seed * 2654435761) >>> 0 || 1; for (let i = 0; i < n; i++) { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; x[i] = s / 2147483648 - 1; } return x; }
const sine = (f, n, ph = 0) => { const x = new Float32Array(n); for (let i = 0; i < n; i++) x[i] = Math.sin(2 * Math.PI * f * i / SR + ph); return x; };
// piano doux : partiels légèrement inharmoniques, attaque nette, déclin exponentiel, petit « marteau » filtré
function piano(f, dur, vel = 0.7, seed = 1) {
  const n = Math.round(dur * SR), x = new Float32Array(n), tau = 1.1 * Math.pow(220 / f, 0.35) + 0.25, B = 0.00018;
  for (let h = 1; h <= 7; h++) { const fr = f * h * Math.sqrt(1 + B * h * h); if (fr > 9000) break; const a = vel / Math.pow(h, 1.25) * (h % 2 ? 1 : 0.8), th = tau / (1 + 0.55 * (h - 1)); for (let i = 0; i < n; i++) { const t = i / SR; x[i] += a * Math.sin(2 * Math.PI * fr * t) * Math.exp(-t / th) * Math.min(1, t / 0.003); } }
  const hm = lp1(noise(Math.round(0.03 * SR), seed), 1800); for (let i = 0; i < hm.length && i < n; i++) x[i] += hm[i] * vel * 0.12 * Math.exp(-i / SR / 0.008);
  const rel = Math.min(n, Math.round(0.06 * SR)); for (let i = 0; i < rel; i++) x[n - 1 - i] *= i / rel;
  return x;
}
function pad(freqs, dur, vol = 0.4, a = 1.4, r = 1.8, fc = 1300) {            // nappe : trois oscillateurs désaccordés par note, adoucie
  const n = Math.round(dur * SR), x = new Float32Array(n), e = env(n, a, r);
  for (const f of freqs) for (const dt of [-0.004, 0, 0.0045]) { const ff = f * (1 + dt); for (let i = 0; i < n; i++) { const ph = (ff * i / SR) % 1; x[i] += (2 * ph - 1) * 0.5 * vol / (freqs.length * 3) + Math.sin(2 * Math.PI * ff * i / SR) * 0.5 * vol / (freqs.length * 3); } }
  lp1(x, fc); for (let i = 0; i < n; i++) x[i] *= e[i]; return x;
}
function bell(f, dur, vel = 0.5) { const n = Math.round(dur * SR), x = new Float32Array(n); for (const [r, a, d] of [[1, 1, 1], [2.76, 0.45, 0.6], [5.4, 0.2, 0.35], [8.93, 0.08, 0.2]]) for (let i = 0; i < n; i++) { const t = i / SR; x[i] += vel * a * Math.sin(2 * Math.PI * f * r * t) * Math.exp(-t / (dur * 0.28 * d)); } const m = Math.min(n, 200); for (let i = 0; i < m; i++) x[i] *= i / m; return x; }
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);                            // numéro MIDI → Hz
// réverbération (peignes + passe-tout) appliquée au bus SEND, puis ajoutée au bus de musique
function reverb(wet = 1) {
  const cs = [1557, 1617, 1491, 1422, 1277, 1356].map(v => Math.round(v * SR / 44100)), as = [225, 556].map(v => Math.round(v * SR / 44100)), out = mk();
  for (let ch = 0; ch < 2; ch++) {
    const x = SEND[ch], y = new Float32Array(N);
    for (const d0 of cs) { const d = d0 + ch * 23, buf = new Float32Array(d); let p = 0, lpv = 0; for (let i = 0; i < N; i++) { const o = buf[p]; lpv += 0.35 * (o - lpv); buf[p] = x[i] + lpv * 0.82; p = (p + 1) % d; y[i] += o * 0.16; } }
    for (const d of as) { const buf = new Float32Array(d); let p = 0; for (let i = 0; i < N; i++) { const o = buf[p], inp = y[i]; buf[p] = inp + o * 0.5; y[i] = o - inp * 0.5; p = (p + 1) % d; } }
    for (let i = 0; i < N; i++) out[ch][i] = y[i] * wet;
  }
  return out;
}
// ───────────────────────── repères de la voix ─────────────────────────
const tE = wordT('i1', 'éclat') ?? 2.5, tVol = wordT('k1', 'volcan') ?? 14, tCend = wordT('k2', 'cendres') ?? 26, tL = phraseT('l') ?? (VOICE_END - 12), tM = phraseT('m') ?? (VOICE_END - 6), tComm = wordT('f2', 'commentaire') ?? (VOICE_END - 0.6);
function TOUT0() { return VOICE_END + 1.1; }
// guitare à cordes nylon : corde pincée (Karplus-Strong) + corps en bois (deux résonances) ; ré-injection adoucie pour un son rond
function guitar(f, dur, vel = 0.6, seed = 1) {
  const n = Math.round(dur * SR), x = new Float32Array(n), L = Math.max(2, Math.round(SR / f)), buf = noise(L, seed + 7);
  let p = 0, prev = 0; lp1(buf, 3200);
  for (let i = 0; i < n; i++) { const o = buf[p], nx = buf[(p + 1) % L]; const y = 0.5 * (o + nx) * (0.9965 - 0.0000002 * f); buf[p] = y; p = (p + 1) % L; x[i] = o; }
  const body = new Float32Array(n); let b1 = 0, b2 = 0; for (let i = 0; i < n; i++) { b1 += 0.045 * (x[i] - b1); b2 += 0.012 * (x[i] - b2); body[i] = x[i] * 0.7 + (b1 - b2) * 1.2; }
  for (let i = 0; i < n; i++) body[i] *= vel * Math.min(1, i / (0.002 * SR)) * Math.min(1, (n - i) / (0.08 * SR));
  return body;
}
// musette : deux anches désaccordées, vibrato lent, passe-bande doux
function reed(freqs, dur, vol = 0.3, a = 0.5, r = 0.9) {
  const n = Math.round(dur * SR), x = new Float32Array(n), e = env(n, a, r);
  for (const f of freqs) for (const dt of [-0.0055, 0.0055]) { let ph = 0; for (let i = 0; i < n; i++) { const t = i / SR, ff = f * (1 + dt) * (1 + 0.0025 * Math.sin(2 * Math.PI * 5.2 * t)); ph += ff / SR; const s = 2 * (ph % 1) - 1; x[i] += (s * 0.6 + Math.sin(2 * Math.PI * ph) * 0.4) * vol / (freqs.length * 2); } }
  lp1(x, 1700); hp1(x, 220); for (let i = 0; i < n; i++) x[i] *= e[i]; return x;
}
// ───────────────────────── 1. musique : ré majeur clair qui s'éteint, puis ré mineur lent, piano grave et nappes ─────────────────────────
const lvl = t => 0.85 + 0.15 * Math.min(1, Math.max(0, (t - tVol) / 10));
function musique() {
  // avant « éclat » : accord clair et cloche aiguë (le soleil brille encore)
  put(MUS, 0, pad([hz(50), hz(57), hz(62), hz(66), hz(69)], tE + 0.9, 0.75, 0.2, 0.9, 3400), 0.5, 0, 0.5);
  [[0.12, 86], [0.62, 90], [1.12, 93], [1.62, 98]].forEach(([dt, m], j) => { if (dt < tE - 0.25) put(MUS, dt, bell(hz(m), 1.8, 0.32), 0.4, -0.3 + j * 0.2, 0.7); });
  // après « éclat » : boucle sombre, une mesure = 4 s (60 BPM)
  const BAR = 4, CH = [[38, [50, 53, 57]], [34, [46, 50, 53]], [43, [50, 55, 58]], [45, [49, 52, 57]]], t0 = tE + 0.1, nB = Math.ceil((tComm + 0.4 - t0) / BAR);
  for (let b = 0; b < nB; b++) {
    const tb = t0 + b * BAR, [bass, tri] = CH[b % CH.length], v = lvl(tb);
    put(MUS, tb, pad(tri.map(hz).concat([hz(bass + 12)]), BAR + 1.4, 0.55 * v, 1.1, 1.6, 640), 0.5, 0, 0.5);
    put(MUS, tb, piano(hz(bass), 3.2, 0.55 * v, b + 3), 0.5, -0.15, 0.35);
    put(MUS, tb + 2, piano(hz(bass + 7), 2.2, 0.4 * v, b + 30), 0.5, -0.1, 0.3);
    const mel = [[2.5, tri[2] + 12], [3.25, tri[1] + 12]];
    if (b >= 1) mel.forEach(([k, m], j) => put(MUS, tb + k, piano(hz(m), 1.8, 0.28 * v, b * 4 + j), 0.5, 0.2 + 0.1 * j, 0.55));
    if (b % 2 === 1) put(MUS, tb + 0.02, bell(hz(tri[2] + 24), 3, 0.18 * v), 0.4, 0.3, 0.8);
  }
  // pouls grave : deuxième éruption puis peste
  for (let t = tL; t < tM - 0.2; t += 1.0) { const n = Math.round(0.5 * SR), x = new Float32Array(n); let ph = 0; for (let k = 0; k < n; k++) { const tt = k / SR, f = 48 + 40 * Math.exp(-tt / 0.05); ph += 2 * Math.PI * f / SR; x[k] = Math.sin(ph) * Math.exp(-tt / 0.17); } put(MUS, t, x, 0.55, 0, 0.1); }
  // arrivée sur « commentaire » : accord de ré mineur ample puis fin douce
  put(MUS, tComm - 0.05, reed([hz(50), hz(57), hz(62), hz(65)], TOUT0() - tComm + 0.4, 0.55, 0.05, 1.6), 0.45, 0, 0.6);
  for (const [j, m] of [[0, 38], [1, 50], [2, 57], [3, 62], [4, 69]]) put(MUS, tComm + j * 0.07, piano(hz(m), 2.6, 0.5, 70 + j), 0.5, -0.3 + j * 0.15, 0.45);
}
// ───────────────────────── 2. ambiances : vent de cendres ─────────────────────────
function fade(x, a, r) { const n = x.length, ia = Math.round(a * SR), ir = Math.round(r * SR); for (let i = 0; i < n; i++) x[i] *= Math.min(1, i / ia, (n - i) / ir); return x; }
function windBed(t0, t1, g, seed) { const n = Math.round((t1 - t0) * SR), x = hp1(lp1(noise(n, seed), 1100), 140); for (let i = 0; i < n; i++) x[i] *= 3.2 * (0.55 + 0.3 * Math.sin(2 * Math.PI * i / SR * 0.13 + seed) + 0.15 * Math.sin(2 * Math.PI * i / SR * 0.41 + seed * 2)); put(AMB, t0, fade(x, 1.2, 1.5), g, 0, 0.1); }
function ambiances() {
  windBed(tE - 0.3, TOUT0(), 0.07, 5);
  windBed(tCend - 0.4, tL, 0.06, 9);
  // grésillement lointain pendant la peste : le soleil n'est plus qu'un disque pâle
}
function phr(id) { return phraseT(id) ?? 0; }
// ───────────────────────── 3. bruitages ─────────────────────────
const S = {
  whoosh(t, v) { const dur = 0.32, n = Math.round(dur * SR), x = noise(n, Math.round(t * 100)); let y = 0, y2 = 0; for (let k = 0; k < n; k++) { const fc = 600 + 2200 * Math.sin(Math.PI * k / n), a = 1 - Math.exp(-2 * Math.PI * fc / SR); y += a * (x[k] - y); y2 += a * (y - y2); x[k] = y2 * Math.sin(Math.PI * k / n) ** 2; } put(SFX, t - dur * 0.35, x, 0.4 * v, Math.sin(t * 3) * 0.4); },
  pop(t, v, i) { const n = Math.round(0.16 * SR), x = new Float32Array(n); let ph = 0; for (let k = 0; k < n; k++) { const tt = k / SR, f = 380 + 700 * Math.exp(-tt / 0.03); ph += 2 * Math.PI * f / SR; x[k] = Math.sin(ph) * Math.exp(-tt / 0.05); } put(SFX, t, x, 0.5 * v, 0, 0.25); put(SFX, t + 0.02, bell(hz(88 + (i % 3) * 2), 0.9, 0.07), 0.3 * v, 0.2, 0.7); },
  tick(t, v, i) { const n = Math.round(0.07 * SR), x = sine(520 + 70 * (v % 12), n); for (let k = 0; k < n; k++) x[k] *= 0.5 * Math.exp(-k / SR / 0.02); const c = lp1(noise(Math.round(0.01 * SR), i + 3), 4000); for (let k = 0; k < c.length; k++) x[k] += c[k] * 0.5; put(SFX, t, x, 0.34, -0.5 + 0.09 * (v % 12), 0.3); },
  stamp(t, v, i) { const n = Math.round(0.4 * SR), x = new Float32Array(n); let ph = 0; for (let k = 0; k < n; k++) { const tt = k / SR, f = 55 + 120 * Math.exp(-tt / 0.04); ph += 2 * Math.PI * f / SR; x[k] = Math.sin(ph) * Math.exp(-tt / 0.14) * 0.9; } const b = lp1(noise(Math.round(0.06 * SR), i + 9), 3500); for (let k = 0; k < b.length; k++) x[k] += b[k] * Math.exp(-k / SR / 0.015) * 0.6; put(SFX, t, x, 0.6 * v, 0, 0.3); },
  off(t) { const dur = 0.5, n = Math.round(dur * SR), x = new Float32Array(n); let ph = 0; for (let k = 0; k < n; k++) { const tt = k / SR, f = 1400 * Math.exp(-tt / 0.12) + 60; ph += 2 * Math.PI * f / SR; x[k] = (Math.sin(ph) + 0.4 * Math.sin(ph * 2.01)) * Math.exp(-tt / 0.2) * 0.4; } put(SFX, t, x, 0.4, 0.1, 0.2); const c = lp1(noise(Math.round(0.02 * SR), 5), 3000); put(SFX, t + 0.48, c, 0.6, 0, 0); },
  scribble(t) { const dur = 1.3, n = Math.round(dur * SR), x = hp1(lp1(noise(n, Math.round(t * 17)), 6500), 1800); for (let k = 0; k < n; k++) { const tt = k / SR; x[k] *= (0.35 + 0.65 * Math.abs(Math.sin(tt * 19))) * Math.min(1, tt / 0.04) * Math.min(1, (dur - tt) / 0.1) * 0.4; } put(SFX, t, x, 0.4, 0.2, 0.05); },
  chime(t, v) { put(SFX, t, bell(hz(93), 2.6, 0.3), 0.4 * v, 0.1, 0.8); put(SFX, t + 0.14, bell(hz(100), 2.2, 0.22), 0.34 * v, -0.2, 0.8); },
  dim(t, v) { const dur = 1.8, n = Math.round(dur * SR), x = new Float32Array(n); let ph = 0; for (let k = 0; k < n; k++) { const tt = k / SR, f = 70 + 800 * Math.exp(-tt / 0.45); ph += 2 * Math.PI * f / SR; x[k] = (Math.sin(ph) + 0.3 * Math.sin(ph * 2.01)) * Math.exp(-tt / 0.75) * Math.min(1, tt / 0.01) * 0.6; } put(SFX, t, x, 0.55 * v, 0, 0.5); },
  rumble(t, v) { const dur = 2.6, n = Math.round(dur * SR), x = lp1(noise(n, Math.round(t * 31)), 150); for (let k = 0; k < n; k++) { const tt = k / SR; x[k] = (x[k] * 4 * (0.65 + 0.35 * Math.sin(tt * 26)) + 0.4 * Math.sin(2 * Math.PI * 41 * tt)) * Math.min(1, tt / 0.3) * Math.min(1, (dur - tt) / 1.1); } put(SFX, t - 0.1, x, 0.7 * v, 0, 0.15); },
  crack(t, v) { let j = 0; for (const dt of [0, 0.06, 0.17]) { const n = Math.round(0.05 * SR), x = hp1(noise(n, Math.round(t * 50) + j), 2500); for (let k = 0; k < n; k++) x[k] *= Math.exp(-k / SR / 0.012); put(SFX, t + dt, x, (0.5 - 0.1 * j) * v, -0.3 + 0.3 * j, 0.25); j++; } put(SFX, t + 0.01, bell(hz(100 + (Math.round(t * 10) % 3)), 1.2, 0.08), 0.3 * v, 0.2, 0.8); },
  wind(t, v) { const dur = 1.7, n = Math.round(dur * SR), x = noise(n, Math.round(t * 70)); let y = 0, y2 = 0; for (let k = 0; k < n; k++) { const q = Math.sin(Math.PI * k / n), fc = 350 + 1500 * q, a = 1 - Math.exp(-2 * Math.PI * fc / SR); y += a * (x[k] - y); y2 += a * (y - y2); x[k] = y2 * q * q * 1.6; } put(SFX, t - 0.4, x, 0.35 * v, 0.1, 0.1); },
  drop(t, v) { const dur = 0.9, n = Math.round(dur * SR), x = new Float32Array(n); let ph = 0; for (let k = 0; k < n; k++) { const tt = k / SR, f = 170 + 560 * Math.exp(-tt / 0.3); ph += 2 * Math.PI * f / SR; x[k] = Math.sin(ph) * Math.exp(-tt / 0.45) * Math.min(1, tt / 0.01); } put(SFX, t, x, 0.4 * v, 0, 0.3); },
};
function sfx() { let si = 0; for (const [t, type, v] of EVS) { const f = S[type]; if (!f) { console.error('score : bruitage inconnu', type); continue; } f(t, v, si++); } }
// ───────────────────────── 4. assemblage, mesures, écriture ─────────────────────────
function wavWrite(file, L, R, gain = 1) {
  const n = L.length, buf = Buffer.alloc(44 + n * 4); buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 4, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22); buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(n * 4, 40);
  const fi = Math.round(0.01 * SR);
  for (let i = 0; i < n; i++) { const e = Math.min(1, i / fi, (n - i) / fi); buf.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(Math.tanh(L[i] * gain) * e * 32767))), 44 + i * 4); buf.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(Math.tanh(R[i] * gain) * e * 32767))), 46 + i * 4); }
  fs.writeFileSync(file, buf);
}
const rms = (b, t0 = 0, t1 = DUR) => { let s = 0, n = 0; for (let ch = 0; ch < 2; ch++) for (let i = Math.round(t0 * SR); i < Math.min(N, Math.round(t1 * SR)); i++) { s += b[ch][i] * b[ch][i]; n++; } return 10 * Math.log10(s / Math.max(1, n) + 1e-12); };
const peak = b => { let p = 0; for (let ch = 0; ch < 2; ch++) for (let i = 0; i < N; i++) p = Math.max(p, Math.abs(b[ch][i])); return p; };
musique(); ambiances(); sfx();
const REV = reverb(1.0);
for (let ch = 0; ch < 2; ch++) for (let i = 0; i < N; i++) { MUS[ch][i] += REV[ch][i] * 0.55; SFX[ch][i] += REV[ch][i] * 0.0; }
// niveaux : musique + ambiances ≈ −27 dBFS RMS sur la durée de la voix, bruitages crête ≈ −10 dBFS
const MA = [new Float32Array(N), new Float32Array(N)]; for (let ch = 0; ch < 2; ch++) for (let i = 0; i < N; i++) MA[ch][i] = MUS[ch][i] + AMB[ch][i];
const gM = Math.pow(10, (-27 - rms(MA, 3, VOICE_END)) / 20), gS = Math.pow(10, (-10 - 20 * Math.log10(peak(SFX) + 1e-9)) / 20);
for (let ch = 0; ch < 2; ch++) for (let i = 0; i < N; i++) { MA[ch][i] *= gM; SFX[ch][i] *= Math.min(gS, 1.2); }
const SUM = [new Float32Array(N), new Float32Array(N)]; for (let ch = 0; ch < 2; ch++) for (let i = 0; i < N; i++) SUM[ch][i] = MA[ch][i] + SFX[ch][i];
for (const b of [MA, SFX, SUM]) for (let ch = 0; ch < 2; ch++) for (let i = 0; i < N; i++) if (!Number.isFinite(b[ch][i])) throw new Error('score : NaN');
if (peak(SUM) < 0.01) throw new Error('score : silence');
const dir = OUT.replace(/[^/]*$/, '');
wavWrite(OUT, SUM[0], SUM[1]); wavWrite(dir + 'score_music.wav', MA[0], MA[1]); wavWrite(dir + 'score_sfx.wav', SFX[0], SFX[1]);
console.log(`score : ${OUT} ${DUR.toFixed(2)} s, crête ${peak(SUM).toFixed(3)} ; musique+ambiances ${rms(MA, 3, VOICE_END).toFixed(1)} dBFS RMS, bruitages crête ${(20 * Math.log10(peak(SFX))).toFixed(1)} dBFS`);

