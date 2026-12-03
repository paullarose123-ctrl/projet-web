import { useId, type CSSProperties, type ReactNode } from 'react';
import { area, bird, circle, crown, draw, ellipse, frond, hashString, hills, lollipop, mix, mulberry32, peaks, spots } from '../art/kit';
import { baobab, branch, catta, cattaSun, chameleon, ravinala, sifaka, tsingy } from '../art/madagascar';
import { Logo } from './Logo';
import { Plastic } from './PackArt';

// Maquettes du booster de la Série 4 · Madagascar, sur le même sachet que les autres boosters (PackArt) :
// - « baobabs » : l'allée des baobabs à l'heure dorée, une piste de latérite rouge, deux makis catta qui traversent ;
// - « foret » : la forêt humide de l'Est au matin, ravinala dans la brume, un propithèque en plein bond et un
//   caméléon panthère sur sa branche ;
// - « tsingy » : l'aube violette sur les aiguilles de calcaire du Bemaraha, un maki catta qui prend le soleil.
// Repère 120 × 172 (le sachet).

export type MadagascarVariant = 'baobabs' | 'foret' | 'tsingy';

const W = 120;

interface Palette {
  sky: [string, string];
  sun: string;
  far: string;
  near: string;
}

export const MADAGASCAR_PALETTES: Record<MadagascarVariant, Palette> = {
  baobabs: { sky: ['#d9573f', '#ffd9a0'], sun: '#fff4dc', far: '#e08a5c', near: '#2b0f0b' },
  foret: { sky: ['#3fa58a', '#f3efb6'], sun: '#fffbe2', far: '#7fbf8c', near: '#05231a' },
  tsingy: { sky: ['#33275f', '#ffad86'], sun: '#fff1df', far: '#a47aa6', near: '#170d24' },
};

function Defs({ id, p, shadeFrom = 0.55 }: { id: string; p: Palette; shadeFrom?: number }) {
  return (
    <defs>
      <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={p.sky[0]} />
        <stop offset="0.7" stopColor={p.sky[1]} />
      </linearGradient>
      <radialGradient id={`${id}-glow`}>
        <stop offset="0" stopColor={p.sun} stopOpacity={0.6} />
        <stop offset="0.35" stopColor={p.sun} stopOpacity={0.22} />
        <stop offset="1" stopColor={p.sun} stopOpacity={0} />
      </radialGradient>
      <linearGradient id={`${id}-mist`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={p.sky[1]} stopOpacity={0} />
        <stop offset="1" stopColor={p.sky[1]} stopOpacity={0.85} />
      </linearGradient>
      <linearGradient id={`${id}-shade`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={p.near} stopOpacity={0} />
        <stop offset={shadeFrom} stopColor={p.near} stopOpacity={0.55} />
        <stop offset="1" stopColor={p.near} stopOpacity={0.92} />
      </linearGradient>
    </defs>
  );
}

function Sun({ id, p, x, y, r }: { id: string; p: Palette; x: number; y: number; r: number }) {
  return (
    <>
      <circle cx={x} cy={y} r={r * 3.4} fill={`url(#${id}-glow)`} />
      <circle cx={x} cy={y} r={r * 1.6} fill="none" stroke={p.sun} strokeOpacity={0.22} strokeWidth={0.5} />
      <circle cx={x} cy={y} r={r * 2.25} fill="none" stroke={p.sun} strokeOpacity={0.12} strokeWidth={0.5} />
      <circle cx={x} cy={y} r={r} fill={p.sun} />
    </>
  );
}

const Mist = ({ id, y0, y1, opacity }: { id: string; y0: number; y1: number; opacity: number }) => (
  <rect x={-2} y={y0} width={W + 4} height={y1 - y0} fill={`url(#${id}-mist)`} opacity={opacity} />
);

/** Queue annelée de maki : un trait sombre, puis des anneaux clairs en pointillé par-dessus. */
const RingTail = ({ d, width, ring, dark, light }: { d: string; width: number; ring: number; dark: string; light: string }) => (
  <>
    <path d={d} fill="none" stroke={dark} strokeWidth={width} strokeLinecap="round" />
    <path d={d} fill="none" stroke={light} strokeWidth={width * 0.8} strokeDasharray={`${ring} ${ring}`} strokeOpacity={0.55} />
  </>
);

// ───────────── A · l'allée des baobabs ─────────────

function Baobabs({ id }: { id: string }) {
  const p = MADAGASCAR_PALETTES.baobabs;
  const r = mulberry32(hashString('Série 4 · Madagascar · baobabs'));
  const tone = (t: number) => mix(p.far, p.near, t);
  const ridge = hills(r, 104, 2.2);
  const plain = hills(r, 110, 0.8);
  // l'allée : des paires de baobabs qui rapetissent vers le point de fuite, de part et d'autre de la piste
  const rows = [
    { dx: 45, y: 138, h: 82, t: 1 },
    { dx: 30, y: 124, h: 56, t: 0.82 },
    { dx: 21, y: 117, h: 40, t: 0.62 },
    { dx: 14.5, y: 113.4, h: 27, t: 0.45 },
    { dx: 10, y: 111.4, h: 18, t: 0.3 },
    { dx: 7, y: 110.4, h: 12, t: 0.18 },
  ].reverse();
  const trees = rows.flatMap(({ dx, y, h, t }) => [
    { ...baobab(r, 60 - dx - (r() - 0.5) * 3, y, h * (0.92 + r() * 0.12)), t },
    { ...baobab(r, 60 + dx + (r() - 0.5) * 3, y + 0.4, h * (0.92 + r() * 0.12)), t },
  ]);
  let birds = '';
  for (let i = 0; i < 4; i++) birds += bird(30 + i * 5 + r() * 3, 60 + (r() - 0.5) * 6, 1.1 * (0.6 + r() * 0.6), 0.6 + r() * 0.8);
  const lemurs = [catta(62, 120.5, 0.7), catta(73, 122.4, 0.8)];
  return (
    <>
      <Defs id={id} p={p} />
      <rect x={-2} y={-2} width={W + 4} height={176} fill={`url(#${id}-sky)`} />
      <Sun id={id} p={p} x={60} y={93} r={16} />
      <path d={ellipse(26, 66, 15, 0.9)} fill={p.sun} opacity={0.3} />
      <path d={ellipse(94, 58, 12, 0.8)} fill={p.sun} opacity={0.22} />
      <path d={birds} fill={tone(0.8)} />
      <path d={area(ridge, W)} fill={mix(p.far, p.sky[1], 0.35)} />
      <Mist id={id} y0={96} y1={112} opacity={0.6} />
      <path d={area(plain, W)} fill={tone(0.35)} />
      {/* la piste de latérite qui file vers le soleil */}
      <path d={`M57.6 110L62.4 110L${W + 30} 176L-30 176Z`} fill={mix('#c2512f', p.near, 0.25)} />
      <path d={`M59.4 110L60.6 110L66 176L54 176Z`} fill={p.sun} opacity={0.12} />
      {trees.map((tr, i) => (
        <g key={i} fill={tone(tr.t)}>
          <path d={tr.trunk} />
          <path d={tr.leaves} />
        </g>
      ))}
      {lemurs.map((l, i) => (
        <g key={i}>
          <RingTail d={l.tail} width={l.tailWidth} ring={l.ring} dark={tone(0.7)} light={p.sun} />
          <path d={l.body} fill={tone(0.7)} />
        </g>
      ))}
      <rect x={-2} y={112} width={W + 4} height={62} fill={`url(#${id}-shade)`} />
    </>
  );
}

// ───────────── B · la forêt humide ─────────────

function Foret({ id }: { id: string }) {
  const p = MADAGASCAR_PALETTES.foret;
  const r = mulberry32(hashString('Série 4 · Madagascar · forêt'));
  const tone = (t: number) => mix(p.far, p.near, t);
  const canopy = (base: number, amp: number, min: number, max: number, gap: number) => {
    const line = hills(r, base, amp);
    const list = spots(r, line, W, min, max, gap, 2);
    return { ground: area(line, W), trunks: draw(list, lollipop), crowns: draw(list, crown) };
  };
  const far = canopy(92, 4, 14, 22, 7);
  const mid = canopy(104, 3, 18, 28, 9);
  const palms = [ravinala(r, 22, 116, 58), ravinala(r, 100, 112, 44)];
  const leap = sifaka(58, 76, 1.5);
  const ferns = [frond(r, 2, 176, -60, 44, 6, 5), frond(r, 8, 176, -38, 40, -5, 4.6), frond(r, 118, 176, -118, 40, -6, 4.6)];
  const perch = branch(124, 110, 52, 121, 3.2, 1, -3);
  const twig = branch(80, 116.5, 68, 108, 0.9, 0.35, 1);
  const cham = chameleon(92, 112.6, 1.45);
  return (
    <>
      <Defs id={id} p={p} />
      <rect x={-2} y={-2} width={W + 4} height={176} fill={`url(#${id}-sky)`} />
      <Sun id={id} p={p} x={76} y={60} r={13} />
      <path d={ellipse(28, 50, 15, 0.9)} fill={p.sun} opacity={0.3} />
      <g fill={mix(p.far, p.sky[1], 0.3)}>
        <path d={far.ground} />
        <path d={far.trunks} />
        <path d={far.crowns} />
      </g>
      <Mist id={id} y0={70} y1={100} opacity={0.75} />
      {/* le propithèque, en plein bond d'un arbre à l'autre */}
      <g fill={tone(0.75)} stroke={tone(0.75)} strokeLinecap="round" strokeLinejoin="round">
        <path d={leap.tail} fill="none" strokeWidth={leap.tailWidth} />
        <path d={leap.limbs} fill="none" strokeWidth={leap.width} />
        <path d={leap.legs} fill="none" strokeWidth={leap.legWidth} />
        <path d={leap.blobs} stroke="none" />
      </g>
      <g fill={tone(0.45)}>
        <path d={mid.ground} />
        <path d={mid.trunks} />
        <path d={mid.crowns} />
      </g>
      <Mist id={id} y0={92} y1={116} opacity={0.4} />
      {palms.map((pl, i) => (
        <g key={i} fill={tone(0.72)}>
          <path d={pl.blades} />
          <path d={pl.stalks} stroke={tone(0.72)} strokeWidth={0.7} />
        </g>
      ))}
      <path d={area(hills(r, 120, 2), W)} fill={p.near} />
      {ferns.map((fr, i) => (
        <g key={i}>
          <path d={fr.stem} fill="none" stroke={p.near} strokeWidth={0.8} />
          <path d={fr.leaves} fill={p.near} />
        </g>
      ))}
      {/* le caméléon panthère sur sa branche : la seule touche de couleur vive */}
      <path d={perch + twig} fill={p.near} />
      <path d={cham.tail} fill="none" stroke="#25b59b" strokeWidth={cham.tailWidth} strokeLinecap="round" />
      <path d={cham.body} fill="#25b59b" />
      <path d={cham.stripes} fill="#ff8a4c" opacity={0.85} />
      <path d={cham.lip} fill="none" stroke="#fff4c8" strokeWidth={0.5} strokeLinecap="round" />
      <circle cx={cham.eye[0]} cy={cham.eye[1]} r={cham.eye[2]} fill="#ffcf5a" stroke={p.near} strokeWidth={0.3} />
      <circle cx={cham.eye[0] + 0.25} cy={cham.eye[1]} r={cham.eye[2] * 0.35} fill={p.near} />
      <rect x={-2} y={114} width={W + 4} height={60} fill={`url(#${id}-shade)`} />
    </>
  );
}

// ───────────── C · les tsingy à l'aube ─────────────

function Tsingy({ id }: { id: string }) {
  const p = MADAGASCAR_PALETTES.tsingy;
  const r = mulberry32(hashString('Série 4 · Madagascar · tsingy'));
  const tone = (t: number) => mix(p.far, p.near, t);
  const stars = ['', '', ''];
  for (let i = 0; i < 18; i++) stars[i % 3] += circle(r() * W, r() * 46, 0.2 + r() * 0.42);
  const ridge = peaks(r, 104, [[18, 18, 16], [50, 12, 18], [96, 15, 20]], 0.8);
  const rows = [tsingy(r, 104, 0, W, 6, 18, 5), tsingy(r, 117, 0, W, 8, 26, 6.5), tsingy(r, 133, 0, W, 10, 34, 8)];
  const far = baobab(r, 16, 101, 26);
  const far2 = baobab(r, 28, 103, 17);
  // le rocher du maki : une aiguille plus haute, tronquée en petite plate-forme
  const rock = 'M62 176L64.5 112L66.4 98.6L68 95.6L71.8 94.6L75.4 95.8L77.6 99.4L79.4 111L82.6 128L86 176Z';
  const rockLit = 'M62 176L64.5 112L66.4 98.6L68 95.6L71.8 94.6L70.6 120L69 176Z';
  const lemur = cattaSun(72.2, 95.1, 1.2);
  let birds = '';
  for (let i = 0; i < 3; i++) birds += bird(92 + i * 5 + r() * 3, 70 + (r() - 0.5) * 6, 1.1 * (0.6 + r() * 0.6), 0.6 + r() * 0.8);
  return (
    <>
      <Defs id={id} p={p} shadeFrom={0.45} />
      <rect x={-2} y={-2} width={W + 4} height={176} fill={`url(#${id}-sky)`} />
      {stars.map((d, i) => (
        <path key={i} d={d} fill="#ffffff" opacity={[0.75, 0.5, 0.28][i]} />
      ))}
      <Sun id={id} p={p} x={60} y={96} r={17} />
      <path d={ellipse(22, 72, 16, 0.9)} fill={p.sun} opacity={0.26} />
      <path d={ellipse(98, 64, 12, 0.8)} fill={p.sun} opacity={0.2} />
      <path d={birds} fill={tone(0.8)} />
      <path d={area(ridge, W)} fill={mix(p.far, p.sky[1], 0.35)} />
      <g fill={mix(p.far, p.sky[1], 0.35)}>
        <path d={far.trunk + far2.trunk} />
        <path d={far.leaves + far2.leaves} />
      </g>
      <Mist id={id} y0={92} y1={112} opacity={0.55} />
      {rows.map((row, i) => (
        <g key={i}>
          <path d={row.body} fill={tone([0.32, 0.6, 0.88][i])} />
          <path d={row.lit} fill={p.sun} opacity={[0.12, 0.08, 0.05][i]} />
          {i === 0 && <Mist id={id} y0={100} y1={122} opacity={0.35} />}
        </g>
      ))}
      <path d={rock} fill={tone(0.8)} />
      <path d={rockLit} fill={p.sun} opacity={0.1} />
      <RingTail d={lemur.tail} width={lemur.tailWidth} ring={lemur.ring} dark={tone(0.8)} light={p.sun} />
      <path d={lemur.body} fill={tone(0.8)} />
      <rect x={-2} y={110} width={W + 4} height={64} fill={`url(#${id}-shade)`} />
    </>
  );
}

const SCENES: Record<MadagascarVariant, (props: { id: string }) => ReactNode> = { baobabs: Baobabs, foret: Foret, tsingy: Tsingy };

interface PackArtMadagascarProps {
  variant: MadagascarVariant;
  className?: string;
  kicker?: string;
  name?: string;
  line?: string;
}

export function PackArtMadagascar({ variant, className = '', kicker = 'Édition spéciale', name = 'Madagascar', line = '5 cartes' }: PackArtMadagascarProps) {
  const id = `pmg${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const p = MADAGASCAR_PALETTES[variant];
  const Scene = SCENES[variant];
  const style = { '--near': p.near, '--ink': '#fff8ec', '--pk-title': `${Math.min(15, 128 / Math.max(name.length, 7))}cqw` } as CSSProperties;
  return (
    <div className={`pack-art pack-art--madagascar pack-art--mg-${variant} ${className}`} style={style}>
      <div className="pack-art__sachet">
        <svg className="pack-art__scene" viewBox="0 0 120 172" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <Scene id={id} />
        </svg>
        <div className="pack-art__grain" />
        <div className="pack-art__frame" />
        <div className="pack-art__logo">
          <Logo />
        </div>
        <div className="pack-art__series">Série 4 · Madagasikara</div>
        <div className="pack-art__kicker">{kicker}</div>
        <div className="pack-art__name">{name}</div>
        <div className="pack-art__line">
          <span>{line}</span>
        </div>
        <div className="pack-art__pillow" />
        <Plastic seed={`Série 4 · Madagascar · ${variant}`} />
        <div className="pack-art__seal pack-art__seal--top" />
        <div className="pack-art__seal pack-art__seal--bottom" />
        <div className="pack-art__gloss" />
        <div className="pack-art__shine" />
      </div>
    </div>
  );
}
