// node score.mjs build/score.wav : musique, ambiances et bruitages synthétisés de « À qui ressemblent les candidats ? ».
// Lit build/timeline.json (voix) et build/events.json (événements des scènes) ; écrit build/score.wav (somme), build/score_music.wav (musique + ambiances) et build/score_sfx.wav (bruitages),
// 48 kHz stéréo, comme rendu.sh les attend. Tout est synthétisé : piano doux, nappe, cloche, bruits filtrés ; aucune dépendance, aucun fichier tiers.
// Musique froide et sobre : nappe grave en ré mineur, notes de piano rares, impacts sur chaque mot géant, montée vers « hiver », cloche de givre à la fin.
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
const tHiver = wordT('d2', 'commentaire') ?? (VOICE_END - 0.6), tF1 = wordT('d1', 'toi') ?? (VOICE_END - 2.5);
// ───────────────────────── 1. musique : ré mineur, très épurée ─────────────────────────
const lvl = t => { let v = 0.9; v *= 1 + 0.5 * Math.max(0, Math.min(1, (t - (tF1 - 0.6)) / 1.0)) * (t < tHiver ? 1 : 0.0); v *= (t > tHiver ? 1.0 : 1); return v; };
function musique() {
  const BEAT = 60 / 92, BAR = 4 * BEAT, CH = [[38, [50, 53, 57]], [34, [46, 50, 53]], [36, [48, 52, 55]], [33, [45, 48, 52]]];      // ré mineur – si♭ – do – la mineur
  const nB = Math.ceil((tHiver + 0.2) / BAR);
  for (let b = 0; b < nB; b++) {
    const tb = b * BAR, [bass, tri] = CH[b % 4], v = lvl(tb + 1);
    put(MUS, tb - 0.1, pad(tri.map(hz).concat([hz(bass)]), BAR + 0.5, 0.55 * v, 1.4, 1.4, 900), 0.45, 0, 0.45);
    put(MUS, tb, piano(hz(bass), BAR, 0.62 * v, b), 0.5, -0.1, 0.2);
    for (const k of [1.5, 2.5, 3]) if (b > 0 || k > 2) put(MUS, tb + k * BEAT, piano(hz(tri[Math.floor(hash(b * 7 + k * 3, 2) * 3)] + 12), 2.4, 0.28 * v, b * 11 + k), 0.5, 0.2 + 0.4 * (k - 2), 0.5);
  }
  // pouls discret : grosse caisse sourde et tic de charleston sur chaque temps (tension de duel), coupé avant la montée finale
  for (let k = 0, tb = 0.5; tb < tF1 - 0.4; k++, tb += BEAT) { const v = lvl(tb); const n = Math.round(0.14 * SR), x = sine(52, n); for (let i = 0; i < n; i++) x[i] *= Math.exp(-i / SR / 0.05); put(MUS, tb, x, 0.22 * v * (k % 2 ? 0.6 : 1), 0, 0.05);
    const h = hp1(noise(Math.round(0.02 * SR), k + 3), 6000); for (let i = 0; i < h.length; i++) h[i] *= Math.exp(-i / SR / 0.006); put(MUS, tb + BEAT / 2, h, 0.05 * v, 0.3, 0.05); }
  // montée vers la question finale : bruit filtré qui monte, puis silence net
  const t0 = tF1 + 0.3, n = Math.round((tHiver - t0) * SR), x = noise(n, 21); let y = 0; for (let i = 0; i < n; i++) { const k = i / n, fc = 400 + 5200 * k * k, a = 1 - Math.exp(-2 * Math.PI * fc / SR); y += a * (x[i] - y); x[i] = y * k * k * 1.4; }
  put(MUS, t0, x, 0.4, 0, 0.2);
  // arrivée sur « hiver » : accord de ré mineur ample, cloche de givre
  put(MUS, tHiver, pad([hz(38), hz(50), hz(57), hz(62), hz(65)], TOUT0() - tHiver + 0.4, 0.8, 0.05, 1.4, 2600), 0.5, 0, 0.7);
  put(MUS, tHiver + 0.02, piano(hz(62), 4, 0.5, 91), 0.5, 0.1, 0.8); put(MUS, tHiver + 0.05, bell(hz(98), 3.6, 0.35), 0.45, 0.3, 0.9);
}
function TOUT0() { return VOICE_END + 1.1; }
// ───────────────────────── 2. ambiances : vent d'hiver, intérieur, neige ─────────────────────────
function fade(x, a, r) { const n = x.length, ia = Math.round(a * SR), ir = Math.round(r * SR); for (let i = 0; i < n; i++) x[i] *= Math.min(1, i / ia, (n - i) / ir); return x; }
function wind(t0, t1, g, seed, fc = 900) { const n = Math.round((t1 - t0) * SR), x = lp1(noise(n, seed), fc); for (let i = 0; i < n; i++) x[i] *= 0.55 + 0.45 * Math.sin(2 * Math.PI * i / SR * 0.13 + seed) * Math.sin(2 * Math.PI * i / SR * 0.07 + 1); put(AMB, t0, fade(x, 1.2, 1.2), g, 0, 0.12); }
function ambiances() { wind(0, TOUT0(), 0.02, 4, 650); }
// ───────────────────────── 3. bruitages ─────────────────────────
const S = {
  hit(t, v, i) { const n = Math.round(0.5 * SR), x = new Float32Array(n); let ph = 0; for (let k = 0; k < n; k++) { const tt = k / SR, f = 46 + 110 * Math.exp(-tt / 0.045); ph += 2 * Math.PI * f / SR; x[k] = Math.sin(ph) * Math.exp(-tt / 0.16) * 0.9; }
    const b = lp1(noise(Math.round(0.08 * SR), i + 5), 5000); for (let k = 0; k < b.length; k++) x[k] += b[k] * Math.exp(-k / SR / 0.02) * 0.5; put(SFX, t, x, 0.55 * v, 0, 0.25); put(SFX, t, bell(hz(62), 1.4, 0.12), 0.25 * v, 0.2, 0.7); },
  slash(t, v) { const n = Math.round(0.22 * SR), x = hp1(noise(n, Math.round(t * 91)), 1800); for (let k = 0; k < n; k++) x[k] *= Math.sin(Math.PI * k / n) ** 2 * 0.5; put(SFX, t, x, 0.5 * v, 0.3); },
  whoosh(t, v) { const dur = 0.3 + 0.4 * Math.min(1, v), n = Math.round(dur * SR), x = noise(n, Math.round(t * 100)); let y = 0, y2 = 0; for (let k = 0; k < n; k++) { const fc = 500 + 2400 * Math.sin(Math.PI * k / n), a = 1 - Math.exp(-2 * Math.PI * fc / SR); y += a * (x[k] - y); y2 += a * (y - y2); x[k] = y2 * Math.sin(Math.PI * k / n) ** 2; } put(SFX, t - dur * 0.3, x, 0.45, Math.sin(t * 3) * 0.4); },
  glow(t) { put(SFX, t - 0.1, pad([hz(74), hz(81), hz(86)], 1.8, 0.5, 0.25, 1.2, 4000), 0.28, 0, 0.8); },
  alarm(t) { for (let j = 0; j < 8; j++) { const n = Math.round(0.07 * SR), x = sine(2400, n); for (let k = 0; k < n; k++) x[k] *= 0.4 * Math.sin(Math.PI * k / n); put(SFX, t + j * 0.11 + (j >= 4 ? 0.12 : 0), x, 0.4, 0.1); } },
  step(t, v, i) { const n = Math.round(0.1 * SR), x = lp1(noise(n, i + 31), 600); for (let k = 0; k < n; k++) x[k] *= Math.exp(-k / SR / 0.03); const th = sine(80 + 14 * hash(i, 2), n); for (let k = 0; k < n; k++) x[k] += th[k] * 0.5 * Math.exp(-k / SR / 0.035); put(SFX, t, x, 0.18 * v, -0.15 + 0.3 * (i % 2)); },
  bar(t, v, i) { const n = Math.round(0.06 * SR), x = sine(900 + 90 * (i % 8), n); for (let k = 0; k < n; k++) x[k] *= 0.4 * Math.exp(-k / SR / 0.02); put(SFX, t, x, 0.35 * v, -0.4 + 0.1 * (i % 8), 0.3); },
  drone(t) { put(SFX, t, pad([hz(26), hz(33)], 2.8, 0.7, 0.4, 1.8, 400), 0.3, 0, 0.2); },
  flame(t) { const n = Math.round(4.6 * SR), x = hp1(lp1(noise(n, 61), 2500), 500); for (let k = 0; k < n; k++) { const c = hash(Math.floor(k / 900), 17) > 0.86 ? 1 : 0.18; x[k] *= c * 0.3; } put(SFX, t, fade(x, 0.4, 0.6), 0.3, 0.05, 0.1); },
  door(t) { const n = Math.round(0.9 * SR), x = new Float32Array(n); let ph = 0; for (let k = 0; k < n; k++) { const tt = k / SR, f = 180 + 120 * Math.sin(tt * 3.2) + 90 * tt; ph += 2 * Math.PI * f / SR; x[k] = (Math.sin(ph) + 0.5 * Math.sin(ph * 2.01)) * Math.sin(Math.PI * tt / 0.9) * 0.2; } lp1(x, 1400); put(SFX, t, x, 0.5, 0.2, 0.2); const th = sine(70, Math.round(0.2 * SR)); for (let k = 0; k < th.length; k++) th[k] *= Math.exp(-k / SR / 0.06) * 0.6; put(SFX, t + 0.85, th, 0.5, 0); },
  chime(t, v) { put(SFX, t, bell(hz(91), 2.6, 0.3), 0.4 * v, 0.1, 0.8); put(SFX, t + 0.12, bell(hz(98), 2.2, 0.22), 0.34 * v, -0.2, 0.8); },
  frost(t, v) { for (let j = 0; j < 9; j++) put(SFX, t + j * 0.045, bell(hz(96 + [0, 4, 7, 12, 16, 19, 24, 12, 7][j]), 1.8, 0.16), 0.3 * Math.min(1, v), -0.7 + 0.18 * j, 0.9); },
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

