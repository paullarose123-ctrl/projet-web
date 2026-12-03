import { type Pt, type Rng, circle, ellipse, f, poly } from './kit';

// Formes de la Série 4 · Madagascar (maquettes du booster) : baobabs de Grandidier, ravinala (l'arbre du voyageur),
// tsingy (les aiguilles de calcaire), et quelques silhouettes d'animaux endémiques : maki catta, propithèque,
// caméléon. Même repère que le reste du kit : les pieds à y = 0, tournés vers la droite.

/** Tronc effilé qui part de (x0, y0) dans la direction `angle` (degrés), légèrement courbé vers le haut. */
function limb(x0: number, y0: number, angle: number, len: number, w0: number, w1: number, lift = 0): string {
  const a = (angle * Math.PI) / 180;
  const dx = Math.cos(a);
  const dy = Math.sin(a);
  const nx = -dy;
  const ny = dx;
  const x1 = x0 + dx * len;
  const y1 = y0 + dy * len - lift;
  const cx = (x0 + x1) / 2 + nx * lift * 0.2;
  const cy = (y0 + y1) / 2 - lift * 0.6;
  return `M${f(x0 + nx * w0)} ${f(y0 + ny * w0)}Q${f(cx + nx * (w0 + w1) * 0.5)} ${f(cy + ny * (w0 + w1) * 0.5)} ${f(x1 + nx * w1)} ${f(y1 + ny * w1)}L${f(x1 - nx * w1)} ${f(y1 - ny * w1)}Q${f(cx - nx * (w0 + w1) * 0.5)} ${f(cy - ny * (w0 + w1) * 0.5)} ${f(x0 - nx * w0)} ${f(y0 - ny * w0)}Z`;
}

/**
 * Baobab de Grandidier : un fût droit et lisse, à peine renflé, et tout en haut une couronne plate de branches
 * courtes qui partent en étoile, chacune terminée par un bouquet de feuilles.
 */
export function baobab(r: Rng, x: number, y: number, h: number): { trunk: string; leaves: string } {
  const b = h * 0.072; // demi-largeur au pied
  const top = y - h * 0.8;
  const t = h * 0.048; // demi-largeur en haut du fût
  const lean = (r() - 0.5) * h * 0.03;
  let trunk =
    `M${f(x - b * 1.25)} ${f(y + 0.6)}` +
    `C${f(x - b)} ${f(y - h * 0.08)} ${f(x - b * 1.08)} ${f(y - h * 0.4)} ${f(x - t + lean)} ${f(top)}` +
    `L${f(x + t + lean)} ${f(top)}` +
    `C${f(x + b * 1.08)} ${f(y - h * 0.4)} ${f(x + b)} ${f(y - h * 0.08)} ${f(x + b * 1.25)} ${f(y + 0.6)}Z`;
  // dôme au sommet du fût, d'où partent les branches
  trunk += ellipse(x + lean, top, t * 1.05, t * 0.55);
  let leaves = '';
  const n = 6 + Math.floor(r() * 3);
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1);
    const angle = -168 + u * 156 + (r() - 0.5) * 12;
    const len = h * (0.15 + r() * 0.08) * (0.8 + Math.sin(Math.PI * u) * 0.35);
    const x0 = x + lean + (u - 0.5) * t * 1.4;
    const y0 = top + 0.3;
    trunk += limb(x0, y0, angle, len, h * 0.016, h * 0.005, len * 0.18);
    const a = (angle * Math.PI) / 180;
    const ex = x0 + Math.cos(a) * len;
    const ey = y0 + Math.sin(a) * len - len * 0.18;
    // petit rameau secondaire
    if (r() < 0.7) trunk += limb(x0 + Math.cos(a) * len * 0.55, y0 + Math.sin(a) * len * 0.55 - len * 0.1, angle + (r() < 0.5 ? -30 : 30), len * 0.4, h * 0.007, h * 0.003, len * 0.05);
    leaves += ellipse(ex, ey - h * 0.006, h * (0.026 + r() * 0.014), h * (0.014 + r() * 0.006));
  }
  leaves += ellipse(x + lean, top - h * 0.07, h * 0.04, h * 0.018);
  return { trunk, leaves };
}

/** Ravinala, l'arbre du voyageur : un tronc nu et un grand éventail de feuilles en pagaie, bien à plat. */
export function ravinala(r: Rng, x: number, y: number, h: number): { stalks: string; blades: string } {
  const w = h * 0.032;
  const cy = y - h * 0.48;
  let stalks = poly([
    [x - w * 1.2, y + 0.5],
    [x - w * 0.8, cy],
    [x + w * 0.8, cy],
    [x + w * 1.2, y + 0.5],
  ]);
  stalks += ellipse(x, cy, w * 1.6, w * 2.2);
  let blades = '';
  const n = 13;
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1);
    const angle = ((-176 + u * 172 + (r() - 0.5) * 4) * Math.PI) / 180;
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    const stalk = h * 0.2;
    const blade = h * (0.3 + r() * 0.04) * (0.85 + Math.sin(Math.PI * u) * 0.2);
    const bw = h * 0.045;
    const sx = x + dx * stalk;
    const sy = cy + dy * stalk;
    stalks += `M${f(x)} ${f(cy)}L${f(sx)} ${f(sy)}`;
    const ex = sx + dx * blade;
    const ey = sy + dy * blade;
    const nx = -dy;
    const ny = dx;
    const m1 = [sx + dx * blade * 0.3, sy + dy * blade * 0.3];
    const m2 = [sx + dx * blade * 0.8, sy + dy * blade * 0.8];
    blades +=
      `M${f(sx)} ${f(sy)}` +
      `C${f(m1[0] + nx * bw)} ${f(m1[1] + ny * bw)} ${f(m2[0] + nx * bw)} ${f(m2[1] + ny * bw)} ${f(ex)} ${f(ey)}` +
      `C${f(m2[0] - nx * bw * 0.9)} ${f(m2[1] - ny * bw * 0.9)} ${f(m1[0] - nx * bw * 0.9)} ${f(m1[1] - ny * bw * 0.9)} ${f(sx)} ${f(sy)}Z`;
  }
  return { stalks, blades };
}

/** Tsingy : une rangée d'aiguilles de calcaire tranchantes, serrées, parfois fendues en deux pointes. */
export function tsingy(r: Rng, base: number, x0: number, x1: number, min: number, max: number, gap: number): { body: string; lit: string } {
  const top: Pt[] = [[x0 - 2, base + 40]];
  const lit: string[] = [];
  let x = x0 - 2;
  let prev: Pt = [x, base - min * 0.3];
  top.push(prev);
  while (x < x1 + 2) {
    const wide = gap * (0.6 + r() * 0.8);
    const h = min + r() ** 1.4 * (max - min);
    const peakX = x + wide * (0.35 + r() * 0.3);
    const peak: Pt = [peakX, base - h];
    const valley: Pt = [x + wide, base - h * (0.15 + r() * 0.35)];
    // flancs déchiquetés : deux crans sur chaque côté de l'aiguille
    const side = (a: Pt, b: Pt): Pt[] => [0.35, 0.68].map((t): Pt => [a[0] + (b[0] - a[0]) * t + (r() - 0.5) * wide * 0.22, a[1] + (b[1] - a[1]) * t]);
    top.push(...side(prev, [peakX - wide * 0.06, base - h]));
    if (r() < 0.35) {
      // aiguille fendue : deux pointes
      top.push([peakX - wide * 0.12, base - h * 0.93], [peakX - wide * 0.04, base - h * 0.74], peak);
    } else top.push([peakX - wide * 0.05, base - h * 0.97], peak);
    top.push(...side(peak, valley), valley);
    // face éclairée, à gauche de chaque aiguille
    lit.push(poly([prev, peak, [peakX + (valley[0] - peakX) * 0.15, valley[1] + (peak[1] - valley[1]) * 0.1], [peakX - wide * 0.05, base + 4], [prev[0], base + 4]]));
    prev = valley;
    x += wide;
  }
  top.push([x1 + 2, base + 40]);
  return { body: poly(top), lit: lit.join('') };
}

// ───────────── animaux ─────────────

/** Maki catta à quatre pattes, la queue dressée en point d'interrogation (corps plein + queue tracée en trait). */
export function catta(x: number, y: number, s: number) {
  const P = (px: number, py: number) => `${f(x + px * s)} ${f(y + py * s)}`;
  const body =
    `M${P(-5, -6)}C${P(-3, -7.6)} ${P(1, -7.6)} ${P(3, -6.6)}C${P(4, -7)} ${P(5, -7.6)} ${P(6, -7.4)}L${P(5.7, -9)}L${P(6.6, -7.6)}` +
    `C${P(7.3, -7.2)} ${P(7.9, -6.6)} ${P(8.8, -6)}L${P(8.7, -5.5)}C${P(7.6, -5.1)} ${P(6.6, -4.9)} ${P(5.6, -4.6)}C${P(4.8, -4.2)} ${P(4.1, -3.6)} ${P(3.9, -2.4)}` +
    `L${P(3.8, 0)}L${P(2.9, 0)}L${P(2.6, -2.2)}L${P(2.2, -2.2)}L${P(1.9, 0)}L${P(1, 0)}L${P(1.1, -2.4)}` +
    `C${P(-0.5, -2.2)} ${P(-2, -2.1)} ${P(-2.8, -2.3)}L${P(-2.3, 0)}L${P(-3.2, 0)}L${P(-3.8, -1.9)}L${P(-4.3, 0)}L${P(-5.2, 0)}L${P(-5.4, -3.6)}C${P(-5.8, -4.6)} ${P(-5.6, -5.6)} ${P(-5, -6)}Z`;
  const tail = `M${P(-5, -5.6)}C${P(-8, -6)} ${P(-9.6, -10)} ${P(-9.2, -14)}C${P(-8.8, -18)} ${P(-5.8, -20)} ${P(-3.8, -18.8)}C${P(-2.6, -17.8)} ${P(-3, -16.2)} ${P(-4.2, -16.4)}`;
  return { body, tail, tailWidth: 1.6 * s, ring: 1.1 * s };
}

/** Maki catta assis qui prend le soleil, bras ouverts, la queue qui pend derrière son rocher. */
export function cattaSun(x: number, y: number, s: number) {
  const P = (px: number, py: number) => `${f(x + px * s)} ${f(y + py * s)}`;
  const body =
    // jambes repliées, ventre, épaules
    `M${P(-3.4, 0)}C${P(-3.8, -2)} ${P(-3.4, -3.4)} ${P(-2.4, -4)}C${P(-2.8, -6.5)} ${P(-2.6, -9)} ${P(-1.6, -10.6)}` +
    // bras gauche ouvert
    `L${P(-4.6, -9.4)}L${P(-6.2, -7.2)}L${P(-5.6, -6.9)}L${P(-4.2, -8.4)}L${P(-1.6, -9.2)}` +
    `C${P(-1.2, -9.6)} ${P(-1, -10.6)} ${P(-1.1, -11)}` +
    // tête, museau pointu vers la droite, oreilles
    `C${P(-1.8, -11.6)} ${P(-1.6, -13)} ${P(-0.8, -13.4)}L${P(-1, -14.3)}L${P(-0.1, -13.7)}C${P(0.4, -13.8)} ${P(0.9, -13.7)} ${P(1.2, -13.5)}L${P(1.8, -14.2)}L${P(1.8, -13.1)}` +
    `C${P(2.4, -12.7)} ${P(2.9, -12.4)} ${P(3.2, -12)}L${P(3, -11.6)}C${P(2.4, -11.5)} ${P(1.6, -11.1)} ${P(1.2, -10.6)}` +
    // bras droit ouvert
    `L${P(1.8, -9.4)}L${P(4.4, -8.6)}L${P(5.8, -7)}L${P(5.2, -6.7)}L${P(4, -7.8)}L${P(1.6, -8.4)}` +
    `C${P(2.4, -6.6)} ${P(2.4, -5)} ${P(1.8, -3.8)}C${P(3, -3.2)} ${P(3.4, -1.6)} ${P(3.2, 0)}Z`;
  const tail = `M${P(-2.6, -0.6)}C${P(-5, 0)} ${P(-6.4, 3)} ${P(-6, 7)}C${P(-5.8, 10)} ${P(-6.8, 12.4)} ${P(-8.4, 13.4)}`;
  return { body, tail, tailWidth: 1.6 * s, ring: 1.05 * s };
}

/**
 * Propithèque (sifaka) en plein bond, comme il saute d'un tronc à l'autre : le corps dressé, les bras levés
 * au-dessus de la tête, les longues jambes lancées devant, la queue qui traîne derrière. Centré sur ses hanches.
 */
export function sifaka(x: number, y: number, s: number, tilt = -28) {
  const a = (tilt * Math.PI) / 180;
  const R = (px: number, py: number): [number, number] => [x + (px * Math.cos(a) - py * Math.sin(a)) * s, y + (px * Math.sin(a) + py * Math.cos(a)) * s];
  const P = (px: number, py: number) => R(px, py).map(f).join(' ');
  const body = `M${P(0, 2.4)}C${P(-2.6, 2)} ${P(-2.6, -3)} ${P(-1.4, -6.4)}C${P(-0.6, -7.6)} ${P(1.4, -7.6)} ${P(1.8, -6)}C${P(2.4, -3)} ${P(2.4, 1.6)} ${P(0, 2.4)}Z`;
  const [hx, hy] = R(0.3, -8.6);
  const head = circle(hx, hy, 1.75 * s) + `M${P(1.4, -9.6)}L${P(3.3, -8.6)}L${P(1.6, -7.6)}Z`;
  const arms = `M${P(-0.6, -6.6)}L${P(-2.6, -10.6)}L${P(-2.2, -13.4)}M${P(0.8, -6.8)}L${P(0.2, -11)}L${P(1.2, -13.6)}`;
  const legs = `M${P(0.4, 1)}L${P(5, -0.6)}L${P(8.6, 1.6)}M${P(0.2, 1.8)}L${P(4.6, 1.6)}L${P(7.6, 4)}`;
  const tail = `M${P(-0.8, 2.2)}C${P(-1.6, 6)} ${P(-3.4, 9.6)} ${P(-6.4, 12)}`;
  return { blobs: body + head, limbs: arms, legs, tail, width: 0.95 * s, legWidth: 1.4 * s, tailWidth: 1.05 * s };
}

/** Caméléon de profil sur sa branche : casque, crête, pattes en pince et queue enroulée. */
export function chameleon(x: number, y: number, s: number) {
  const P = (px: number, py: number) => `${f(x + px * s)} ${f(y + py * s)}`;
  const body =
    `M${P(-5.4, -2.6)}C${P(-6, -5.4)} ${P(-3.2, -7.9)} ${P(0, -8.1)}C${P(2, -8.2)} ${P(3.4, -7.5)} ${P(4.2, -6.8)}L${P(4.8, -9.6)}` +
    `C${P(6, -8.6)} ${P(7.6, -6.6)} ${P(8.7, -4.6)}C${P(8.4, -3.4)} ${P(7.2, -2.8)} ${P(5.8, -2.5)}C${P(4.6, -2)} ${P(3.2, -1.8)} ${P(2.2, -1.8)}` +
    `C${P(0, -1.4)} ${P(-3, -1.4)} ${P(-5.4, -2.6)}Z` +
    // pattes avant et arrière, en pince sur la branche
    `M${P(2.4, -2.2)}L${P(3.9, -0.5)}L${P(3.4, 0.4)}L${P(2.4, 0.4)}L${P(2.9, -0.4)}L${P(1.4, -1.9)}Z` +
    `M${P(-3.2, -2.1)}L${P(-4.4, -0.4)}L${P(-3.8, 0.4)}L${P(-2.8, 0.4)}L${P(-3.3, -0.3)}L${P(-2.2, -1.9)}Z`;
  // crête dentelée le long du dos
  let crest = '';
  for (let i = 0; i < 7; i++) {
    const t = i / 6;
    const px = -4.6 + t * 8.4;
    const py = -2.6 - Math.sin(Math.PI * (0.15 + t * 0.75)) * 5.4 - (t > 0.9 ? 0 : 0);
    crest += `M${P(px - 0.5, py + 0.1)}L${P(px, py - 0.9)}L${P(px + 0.5, py + 0.1)}Z`;
  }
  const tail = `M${P(-5.2, -3)}C${P(-8.4, -2.8)} ${P(-9.6, 0)} ${P(-9.4, 2.6)}C${P(-9.2, 5)} ${P(-6.6, 5.6)} ${P(-5.7, 4.1)}C${P(-5, 2.8)} ${P(-6.4, 2)} ${P(-7.2, 2.9)}`;
  // bandes du flanc (caméléon panthère) et œil
  const stripes =
    `M${P(-2.6, -7.2)}L${P(-1.6, -7.6)}L${P(-1.2, -1.6)}L${P(-2.2, -1.6)}Z` +
    `M${P(0.6, -8)}L${P(1.6, -7.9)}L${P(1.4, -1.7)}L${P(0.4, -1.6)}Z` +
    `M${P(-4.8, -5.4)}L${P(-4, -6.2)}L${P(-3.8, -2)}L${P(-4.6, -2.2)}Z`;
  return { body: body + crest, tail, tailWidth: 1.1 * s, stripes, eye: [x + 6.2 * s, y - 5.4 * s, 1.15 * s] as const, lip: `M${P(8.4, -4.2)}C${P(7.4, -3.8)} ${P(6.4, -3.8)} ${P(5.4, -3.4)}` };
}

/** Branche effilée, un peu tordue, de (x0, y0) à (x1, y1). */
export function branch(x0: number, y0: number, x1: number, y1: number, w0: number, w1: number, sag: number): string {
  const nx = -(y1 - y0);
  const ny = x1 - x0;
  const l = Math.hypot(nx, ny);
  const ux = nx / l;
  const uy = ny / l;
  const cx = (x0 + x1) / 2 + ux * sag;
  const cy = (y0 + y1) / 2 + uy * sag;
  return `M${f(x0 + ux * w0)} ${f(y0 + uy * w0)}Q${f(cx + ux * (w0 + w1) / 2)} ${f(cy + uy * (w0 + w1) / 2)} ${f(x1 + ux * w1)} ${f(y1 + uy * w1)}L${f(x1 - ux * w1)} ${f(y1 - uy * w1)}Q${f(cx - ux * (w0 + w1) / 2)} ${f(cy - uy * (w0 + w1) / 2)} ${f(x0 - ux * w0)} ${f(y0 - uy * w0)}Z`;
}
