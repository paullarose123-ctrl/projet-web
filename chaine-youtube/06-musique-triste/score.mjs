// node score.mjs build/score.wav : musique, ambiances et bruitages synthétisés de « Pourquoi on écoute de la musique triste quand on est triste ».
// Lit build/timeline.json (voix) et build/events.json (événements des scènes) ; écrit build/score.wav (somme), build/score_music.wav (musique + ambiances) et build/score_sfx.wav (bruitages),
// 48 kHz stéréo, comme rendu.sh les attend. Tout est synthétisé : piano doux, nappe, cloche, bruits filtrés ; aucune dépendance, aucun fichier tiers.
// La chanson « triste » que le personnage lance sur son téléphone (la mineur : la – fa – do – sol, 72 bpm) est LA musique du film : elle démarre sur « lances » et accompagne la voix.
import fs from 'fs';
const SR = 48000, OUT = process.argv[2] || 'build/score.wav';
const TL = JSON.parse(fs.readFileSync('build/timeline.json', 'utf8')), EVJ = JSON.parse(fs.readFileSync('build/events.json', 'utf8'));
const DUR = EVJ.dur, N = Math.ceil(DUR * SR), EVS = EVJ.events;
const norm = s => s.toLowerCase().replace(/[.,:;!?…]/g, '');
const P = {}; TL.phrases.forEach(p => P[p.id] = p);
const wordT = (id, m, k = 0) => { const p = P[id]; if (!p) return null; const w = p.words.filter(w => norm(w.w) === norm(m))[k]; return w ? w.t0 : p.t0; };
const phraseT = id => (P[id] ? P[id].t0 : null), phraseT1 = id => (P[id] ? P[id].t1 : null);
const VOICE_END = TL.phrases.at(-1).t1, TOUT = VOICE_END + 2.0;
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
const tPlay = wordT('i2', 'lances') ?? 3, tNos = wordT('b2', 'nostalgie') ?? 25, tDanger = wordT('d1', 'danger') ?? 40, tEmpa = wordT('d2', 'empathiques') ?? 43, tRess = wordT('fin', 'ressasser') ?? 48, tApa = wordT('fin', "l'apaiser") ?? 51, tChan = wordT('fin2', 'chanson') ?? 53;
const tBoucle = phraseT('fin') ?? 46, tS8 = phraseT('d1') ?? 37, tS9 = phraseT('d2') ?? 41.5;
// ───────────────────────── 1. la chanson : la – fa – do – sol (72 bpm), du « lances » à la fin de la voix ─────────────────────────
const BEAT = 60 / 72, BAR = 4 * BEAT;
const CH = [{ bass: 45, arp: [57, 60, 64], mel: [[76, 2], [74, 1], [72, 1]], pad: [57, 60, 64] },                 // la mineur
            { bass: 41, arp: [53, 57, 60], mel: [[72, 2], [69, 2]], pad: [53, 57, 60] },                         // fa
            { bass: 48, arp: [60, 64, 67], mel: [[76, 2], [79, 1], [76, 1]], pad: [55, 60, 64] },               // do
            { bass: 43, arp: [55, 59, 62], mel: [[74, 3], [71, 1]], pad: [55, 59, 62] }];                       // sol
const lvlSong = t => {                                                          // courbe de niveau de la chanson (1 = niveau de base)
  let v = 1; v *= 1 - 0.28 * Math.max(0, 1 - Math.abs(t - (wordT('i3', 'Pourquoi') ?? 6)) / 1.2);
  v *= 1 + 0.55 * Math.max(0, Math.min(1, (t - tNos + 0.3) / 0.9)) * Math.max(0, Math.min(1, (tNos + 4.2 - t) / 1.6));      // gonfle sur « nostalgie »
  v *= 1 + 0.45 * Math.max(0, Math.min(1, (t - tDanger + 0.4) / 0.5)) * Math.max(0, Math.min(1, (tS9 - t + 0.3) / 0.8));    // le plan clair
  v *= 1 - 0.18 * (t > tRess - 0.3 && t < tApa - 0.3 ? 1 : 0);
  return v * (t > TOUT ? 0 : 1);
};
function song() {
  const t0 = tPlay + 0.1;
  const nBars = Math.ceil((TOUT + 0.5 - t0) / BAR);
  for (let b = 0; b < nBars; b++) {
    const tb = t0 + b * BAR; if (tb > TOUT) break;
    let c = CH[b % 4], relief = false;
    if (tb > tApa - 0.2 && tb < TOUT) { c = { bass: 48, arp: [60, 64, 67], mel: [[79, 2], [76, 2]], pad: [55, 60, 64, 71] }; relief = true; }  // « l'apaiser » : do majeur
    const lv = lvlSong(tb + 1.2), boucle = tb > tRess - 0.4 && tb < tApa - 0.2;
    // pad
    put(MUS, tb - 0.15, pad(c.pad.map(hz), BAR + 0.6, 0.55 * lv, 1.1, 1.4, relief ? 1900 : 1200), 0.42, 0, 0.35);
    // basse
    put(MUS, tb, piano(hz(c.bass), BAR * 0.9, 0.7 * lv, b), 0.5, -0.1, 0.12);
    // arpège en croches (croche pointée aux temps forts)
    for (let k = 0; k < 8; k++) { const m = c.arp[[0, 1, 2, 1, 0, 1, 2, 1][k]] + (k === 6 ? 12 : 0), vel = (k % 2 ? 0.34 : 0.46) * lv; put(MUS, tb + k * BEAT / 2, piano(hz(m), 1.6, vel, b * 9 + k), 0.55, -0.25 + 0.5 * (k % 3) / 2, 0.28); }
    // mélodie (la chanson triste) : notes longues, un peu en retard comme jouées à la main
    let tm = tb;
    for (const [m, beats] of c.mel) { const mm = boucle ? [76, 74][Math.floor((tm - tb) / BEAT) % 2] : m, hold = beats * BEAT; put(MUS, tm + 0.012 * hash(Math.floor(tm * 10), b), piano(hz(mm), hold + 1.2, 0.62 * lv, b * 5 + beats), 0.62, 0.2, 0.45); tm += hold; }
  }
  // avant la chanson : quelques notes seules, très espacées (la rue)
  const pre = [[57, 0.7], [64, 2.0], [60, 3.1]]; for (const [m, tt] of pre) if (tt < tPlay - 0.2) put(MUS, tt, piano(hz(m), 2.5, 0.28, m), 0.55, 0.1, 0.5);
  put(MUS, 0.3, pad([hz(45), hz(52)], Math.min(tPlay + 1.5, 8), 0.5, 1.5, 1.6, 600), 0.32, 0, 0.3);
  // clôture : do majeur tenu pendant le carton final, puis silence avant la sortie
  put(MUS, TCARD0(), pad([hz(48), hz(55), hz(60), hz(64), hz(71)], TOUT - TCARD0() + 0.5, 0.6, 0.6, 1.2, 2000), 0.36, 0, 0.5);
  put(MUS, TCARD0() + 0.1, piano(hz(84), 3, 0.35, 77), 0.45, 0.15, 0.6);
}
function TCARD0() { return VOICE_END - 0.05; }
// ───────────────────────── 2. ambiances ─────────────────────────
function fade(x, a, r) { const n = x.length, ia = Math.round(a * SR), ir = Math.round(r * SR); for (let i = 0; i < n; i++) x[i] *= Math.min(1, i / ia, (n - i) / ir); return x; }
function room(t0, t1, g, seed, fc = 700) { const n = Math.round((t1 - t0) * SR); const x = lp1(noise(n, seed), fc); for (let i = 0; i < n; i++) x[i] *= 0.6 + 0.4 * Math.sin(2 * Math.PI * i / SR * 0.11 + seed); put(AMB, t0, fade(x, 1.0, 1.0), g, 0, 0.1); }
function rain(t0, t1, g, seed, fc = 5500, shape = null) { const n = Math.round((t1 - t0) * SR); let x = hp1(lp1(noise(n, seed), fc), 1200); const y = noise(n, seed + 9); for (let i = 0; i < n; i++) { const s = shape ? shape((t0 + i / SR)) : 1; x[i] = (x[i] * 0.8 + (hash(Math.floor(i / 160), seed) > 0.97 ? y[i] * 0.6 : 0)) * s; } put(AMB, t0, fade(x, 0.8, 1.0), g, 0, 0.05); }
function ambiances() {
  const tS2 = (phraseT('i2') ?? 2.2) - 0.1;
  room(0, tS2 + 0.5, 0.05, 3, 500); rain(0.2, tS2 + 0.5, 0.012, 5, 4500);                                     // rue, nuit
  room(tS2, tS8, 0.02, 4, 400);                                                                               // chambre
  rain(tS8 - 0.2, tS9 + 0.2, 0.03, 8, 5200, t => 0.4 + 0.6 * Math.min(1, Math.max(0, (t - tDanger + 0.6) / 1.5) * 0 + 1));
  rain(tBoucle, tApa + 1.2, 0.032, 12, 5200, t => Math.min(1, Math.max(0, (t - tBoucle) / 3.2)) * Math.max(0, 1 - Math.max(0, t - tApa) / 1.0));
}
// ───────────────────────── 3. bruitages ─────────────────────────
const S = {
  step(t, v, i) { const n = Math.round(0.09 * SR), x = lp1(noise(n, i + 31), 700 + 200 * hash(i, 1)); for (let k = 0; k < n; k++) x[k] *= Math.exp(-k / SR / 0.025); const th = sine(86 + 12 * hash(i, 2), n); for (let k = 0; k < n; k++) x[k] += th[k] * 0.5 * Math.exp(-k / SR / 0.03); put(SFX, t, x, 0.16 * v, -0.15 + 0.3 * (i % 2)); },
  tap(t, v) { const n = Math.round(0.07 * SR), a = sine(1900, n), b = sine(420, n); for (let k = 0; k < n; k++) a[k] = (a[k] * 0.4 * Math.exp(-k / SR / 0.004) + b[k] * 0.5 * Math.exp(-k / SR / 0.02)); put(SFX, t, a, 0.5 * v, 0.1); },
  play(t) { const n = Math.round(0.22 * SR), x = new Float32Array(n); let ph = 0; for (let k = 0; k < n; k++) { const f = 300 + 520 * (k / n); ph += 2 * Math.PI * f / SR; x[k] = Math.sin(ph) * Math.sin(Math.PI * k / n) * 0.35; } put(SFX, t, x, 0.4, 0, 0.3); },
  whoosh(t, v) { const dur = 0.35 + 0.5 * Math.min(1, v), n = Math.round(dur * SR), x = noise(n, Math.round(t * 100)); let y = 0, y2 = 0; for (let k = 0; k < n; k++) { const fc = 400 + 2600 * Math.sin(Math.PI * k / n) * 0.6 + 500, a = 1 - Math.exp(-2 * Math.PI * fc / SR); y += a * (x[k] - y); y2 += a * (y - y2); x[k] = y2 * Math.sin(Math.PI * k / n) ** 2; } put(SFX, t - dur * 0.3, x, 0.5, Math.sin(t * 3) * 0.4); },
  question(t) { put(SFX, t - 0.05, bell(hz(76), 1.6, 0.3), 0.45, -0.1, 0.8); put(SFX, t + 0.12, bell(hz(83), 1.8, 0.3), 0.4, 0.1, 0.8); },
  chime(t, v) { put(SFX, t, bell(hz(81), 2.2, 0.35), 0.4 * v, 0, 0.8); },
  drop(t, v) { const n = Math.round(0.22 * SR), x = new Float32Array(n); let ph = 0; for (let k = 0; k < n; k++) { const tt = k / SR, f = 380 + 1300 * Math.exp(-tt / 0.03) * 0.4 + 520 * Math.exp(-tt / 0.012); ph += 2 * Math.PI * f / SR; x[k] = Math.sin(ph) * Math.exp(-tt / 0.07) * 0.5; } put(SFX, t, x, 0.5 * v, 0.15, 0.6); },
  pop(t, v) { const n = Math.round(0.08 * SR), x = new Float32Array(n); let ph = 0; for (let k = 0; k < n; k++) { const tt = k / SR, f = 420 + 900 * Math.min(1, tt / 0.03); ph += 2 * Math.PI * f / SR; x[k] = Math.sin(ph) * Math.exp(-tt / 0.03) * 0.5; } put(SFX, t, x, 0.4 * v, 0, 0.3); },
  reveal(t, v) { for (let j = 0; j < 4; j++) put(SFX, t + j * 0.07, bell(hz(79 + [0, 4, 7, 12][j]), 1.8, 0.2), 0.34 * v, -0.4 + 0.27 * j, 0.9); },
  tick(t, v) { const n = Math.round(0.012 * SR), x = sine(3200, n); for (let k = 0; k < n; k++) x[k] *= 0.3 * Math.exp(-k / SR / 0.004); put(SFX, t, x, 0.3 * v, 0); },
  ding(t) { put(SFX, t, bell(hz(88), 1.4, 0.3), 0.45, 0.1, 0.7); },
  swell(t) { const n = Math.round(2.6 * SR), x = lp1(noise(n, 77), 1500); for (let k = 0; k < n; k++) x[k] *= Math.pow(Math.sin(Math.PI * k / n), 2) * 0.5; put(SFX, t - 1.0, x, 0.32, 0, 0.6); },
  sparkle(t) { for (let j = 0; j < 6; j++) put(SFX, t + j * 0.06 + 0.02 * hash(j, 4), bell(hz(88 + [0, 3, 7, 10, 12, 15][j]), 1.0, 0.18), 0.35, -0.6 + 0.24 * j, 0.7); },
  heartbeat(t, v) { for (let b = 0; b < 3; b++) for (const [dt, a] of [[0, 1], [0.27, 0.7]]) { const n = Math.round(0.14 * SR), x = sine(58, n); for (let k = 0; k < n; k++) x[k] *= a * Math.exp(-k / SR / 0.045) * Math.min(1, k / 80); put(SFX, t + b * 0.9 + dt, x, 0.5 * v, 0); } },
  dread(t) { const n = Math.round((tApa - t + 0.4) * SR), x = new Float32Array(n), a = sine(55, n), b = sine(58.2, n), c = lp1(noise(n, 5), 300); for (let k = 0; k < n; k++) { const e = Math.min(1, k / SR / 2.5) * Math.min(1, (n - k) / SR / 0.5); x[k] = (a[k] * 0.5 + b[k] * 0.5 + c[k] * 0.3) * e; } put(SFX, t - 0.3, x, 0.34, 0, 0.2); },
  relief(t) { put(SFX, t - 0.05, pad([hz(60), hz(64), hz(67), hz(72)], 3.2, 0.6, 0.15, 2.0, 2500), 0.4, 0, 0.7); put(SFX, t, bell(hz(84), 2.5, 0.3), 0.35, 0.1, 0.8); },
  endCard(t) { put(SFX, t, bell(hz(60), 3.2, 0.4), 0.4, 0, 0.8); },
  logo(t) { put(SFX, t, bell(hz(74), 2.4, 0.35), 0.5, 0, 0.7); put(SFX, t + 0.35, bell(hz(81), 2.0, 0.25), 0.4, 0.1, 0.7); },
  letters(t) { for (let i = 0; i < 7; i++) put(SFX, t + i * 0.07, bell(hz(74 + [0, 2, 4, 5, 7, 9, 11][i]), 0.9, 0.22), 0.34, -0.5 + i / 7, 0.5); },
  label(t) { put(SFX, t, bell(hz(86), 1.4, 0.28), 0.4, 0.1, 0.6); },
};
function sfx() { let si = 0; for (const [t, type, v] of EVS) { if (type === 'wind') continue; const f = S[type]; if (!f) { console.error('score : bruitage inconnu', type); continue; } f(t, v, si++); } }
// ───────────────────────── 4. assemblage, mesures, écriture ─────────────────────────
function wavWrite(file, L, R, gain = 1) {
  const n = L.length, buf = Buffer.alloc(44 + n * 4); buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 4, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22); buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(n * 4, 40);
  const fi = Math.round(0.01 * SR);
  for (let i = 0; i < n; i++) { const e = Math.min(1, i / fi, (n - i) / fi); buf.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(Math.tanh(L[i] * gain) * e * 32767))), 44 + i * 4); buf.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(Math.tanh(R[i] * gain) * e * 32767))), 46 + i * 4); }
  fs.writeFileSync(file, buf);
}
const rms = (b, t0 = 0, t1 = DUR) => { let s = 0, n = 0; for (let ch = 0; ch < 2; ch++) for (let i = Math.round(t0 * SR); i < Math.min(N, Math.round(t1 * SR)); i++) { s += b[ch][i] * b[ch][i]; n++; } return 10 * Math.log10(s / Math.max(1, n) + 1e-12); };
const peak = b => { let p = 0; for (let ch = 0; ch < 2; ch++) for (let i = 0; i < N; i++) p = Math.max(p, Math.abs(b[ch][i])); return p; };
song(); ambiances(); sfx();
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
