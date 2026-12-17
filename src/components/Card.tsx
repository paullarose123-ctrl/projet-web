import { memo, useCallback, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import type { CardFace, OwnedCard } from '../engine/types';
import { collectionNumber, displayName, extinctionLabel, getAthlete, isIcon, rarityOf } from '../engine/cards';
import { SPORTS } from '../data/sports';
import { mesuresOf, type MesuresAffichees } from '../data/mesures';
import { populationOf, type PopulationAffichee } from '../data/populations';
import { milieuCourt } from '../data/milieux';
import { noMiniPhotos, usePhoto } from '../photos';
import { Flag } from './Flag';
import { Bust } from './Bust';
import { SportIcon } from './SportIcon';
import { PackScene } from './PackScene';
import { serieOf } from '../engine/series';
import { animeeVideo } from '../data/animees';
import { CardVideo } from './CardVideo';
import { tr } from '../i18n';

// Carte au style « cadre de naturaliste » : palette de booster selon le palier (forêt, cimes, savane…),
// cadre sombre avec un onglet en haut à gauche, losange avec le numéro de collection, famille écrite à la verticale,
// photo dans une fenêtre, médaillon de la famille, bandeau du nom et plaque du milieu de vie.
// 1em = largeur de la carte / 24. Le cadre est un SVG en 100 × 140 (proportions de la carte).

export type CardSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

const WIDTHS: Record<CardSize, number> = { xs: 104, sm: 140, md: 196, lg: 250, xl: 300 };


interface CardProps {
  card: CardFace | OwnedCard;
  size?: CardSize;
  /** inclinaison 3D + reflet qui suit le doigt / la souris */
  tilt?: boolean;
  /** carte non possédée (album) */
  locked?: boolean;
  /** cache le bandeau des mesures et le drapeau (duel de culture générale) */
  hideFacts?: boolean;
  onClick?: () => void;
  className?: string;
  style?: CSSProperties;
  /** affiche la carte dans le style d'une autre série (maquettes des séries à venir) */
  serie?: number;
  /** carte animée : une courte vidéo en boucle à la place de la photo (sources : mp4, et webm plus léger) */
  video?: { mp4: string; webm?: string };
}

/** Taille du nom : le serif est plus large qu'une police condensée, on réduit pour les noms longs. */
function nameSize(name: string): number {
  return Math.min(1.9, 20.5 / Math.max(name.length, 1));
}

/** Cadre sombre percé de deux fenêtres (photo et plaque du poste). */
const PANEL =
  'M6.8 2.6 H93.2 Q96.4 2.6 96.4 5.8 V133.8 Q96.4 137 93.2 137 H6.8 Q3.6 137 3.6 133.8 V5.8 Q3.6 2.6 6.8 2.6 Z';
const WINDOW =
  'M9.4 14 Q9.4 11.2 12.2 11.2 H15.5 C19.8 11.2 20.4 4.6 25 4.6 H91.6 Q94.2 4.6 94.2 7.2 V113.4 Q94.2 116 91.6 116 H12 Q9.4 116 9.4 113.4 Z';
const PLATE = 'M20 128.2 H92.4 Q94.2 128.2 94.2 130 V133 Q94.2 134.8 92.4 134.8 H20 Z';

// Cadre des cartes du Mexique : les mêmes pièces, taillées en gradins comme les pyramides (coins à degrés, onglet
// en escalier) ; le rail de la famille devient une frise en créneaux et son losange un losange à degrés.
const pt = (x: number, y: number) => `${x.toFixed(2)} ${y.toFixed(2)}`;

/** Rectangle aux coins taillés en deux degrés de côté s. */
function steppedRect(x: number, y: number, w: number, h: number, s: number): string {
  const r = x + w;
  const b = y + h;
  return (
    `M${pt(x, y + 2 * s)}H${x + s}V${y + s}H${x + 2 * s}V${y}H${r - 2 * s}V${y + s}H${r - s}V${y + 2 * s}H${r}` +
    `V${b - 2 * s}H${r - s}V${b - s}H${r - 2 * s}V${b}H${x + 2 * s}V${b - s}H${x + s}V${b - 2 * s}H${x}Z`
  );
}

/** Losange à degrés centré en (x, y), de demi-largeur 2,5 s. */
function steppedDiamond(x: number, y: number, s: number): string {
  return `M${pt(x - s / 2, y - 3 * s)}h${s}v${s}h${s}v${s}h${s}v${s * 2}h${-s}v${s}h${-s}v${s}h${-s * 2}v${-s}h${-s}v${-s}h${-s}v${-s * 2}h${s}v${-s}h${s}v${-s}Z`;
}

/** Ligne en créneaux le long du rail, de y1 à y2. */
function crenelLine(y1: number, y2: number): string {
  let d = `M6.5 ${y1}`;
  for (let y = y1, side = 1; y + 1.2 <= y2 + 0.01; y += 1.2, side = -side) d += `H${6.5 + 0.55 * side}V${(y + 1.2).toFixed(2)}`;
  return `${d}H6.5`;
}

const MX = {
  panel: steppedRect(3.6, 2.6, 92.8, 134.4, 1.6),
  window:
    'M9.4 13.8 H10.7 V12.5 H12 V11.2 H16.5 V9 H19.5 V6.8 H22.5 V4.6 H91.6 V5.9 H92.9 V7.2 H94.2 V113.4 H92.9 V114.7 H91.6 V116 H12 V114.7 H10.7 V113.4 H9.4 Z',
  plate: 'M20 128.2 H92.6 V129.4 H94.2 V133.6 H92.6 V134.8 H20 Z',
  thin: steppedRect(4.7, 3.7, 90.6, 132.2, 1.1),
  banner: steppedRect(25.5, 117.6, 68.7, 9.2, 0.7),
  // le haut du rail (de part et d'autre du nom de la famille) est tracé par .card__sport, à la longueur du nom
  rail: crenelLine(91.6, 105),
  diamond: steppedDiamond(6.5, 86, 0.5),
};

// Glaçons de l'hiver (Série 3), pendus sous le haut du cadre, au-dessus de la photo.
const ICICLES = (() => {
  let d = '';
  const spans: [number, number, number][] = [
    [26, 91, 4.6],
    [12.5, 15.5, 11.2],
  ];
  for (const [x0, x1, y] of spans) {
    for (let x = x0, i = 0; x + 1.6 <= x1; x += 2.3 + (i % 3) * 0.5, i++) {
      const len = [1.6, 2.6, 1.1, 2.1, 1.4][i % 5];
      d += `M${pt(x, y - 0.2)}L${pt(x + 0.75, y + len)}L${pt(x + 1.5, y - 0.2)}Z`;
    }
  }
  return d;
})();

function Frame({ mexique = false, hiver = false }: { mexique?: boolean; hiver?: boolean }) {
  if (mexique) {
    return (
      <svg className="card__frame" viewBox="0 0 100 140" preserveAspectRatio="none" aria-hidden="true">
        {/* la plaque du sous-titre reste pleine, de la couleur du cadre, pour que le texte clair s'y lise */}
        <path className="card__panel" d={`${MX.panel} ${MX.window}`} fillRule="evenodd" />
        <path className="card__trim" d={MX.panel} />
        <path className="card__trim card__trim--thin" d={MX.thin} />
        <path className="card__trim card__trim--window" d={MX.window} />
        <path className="card__trim card__trim--thin" d={MX.banner} />
        <path className="card__trim" d={MX.plate} />
        <g className="card__rail">
          <path d={MX.rail} />
          <path className="card__diamond" d={MX.diamond} />
        </g>
      </svg>
    );
  }
  return (
    <svg className="card__frame" viewBox="0 0 100 140" preserveAspectRatio="none" aria-hidden="true">
      <path className="card__panel" d={`${PANEL} ${WINDOW} ${PLATE}`} fillRule="evenodd" />
      <path className="card__trim" d={PANEL} />
      <rect className="card__trim card__trim--thin" x="4.7" y="3.7" width="90.6" height="132.2" rx="2.4" />
      <path className="card__trim card__trim--window" d={WINDOW} />
      <rect className="card__trim card__trim--thin" x="25.5" y="117.6" width="68.7" height="9.2" rx="1.2" />
      <path className="card__trim" d={PLATE} />
      {hiver && <path className="card__icicles" d={ICICLES} />}
      <g className="card__rail">
        {/* le haut du rail, de part et d'autre du nom de la famille, est tracé par .card__sport */}
        <path d="M6.5 91 V105" />
        <path className="card__diamond" d="M6.5 83.2 L7.7 86 L6.5 88.8 L5.3 86 Z" />
      </g>
    </svg>
  );
}

// Frise aztèque des cartes de la Série 2 (Mexique) : la greca escalonada des palais de Mitla, un escalier qui monte
// et finit en crochet, répétée tout autour de la carte dans la bordure, avec un losange à degrés dans chaque coin.
// Deux tailles : la bordure moyenne des cartes ordinaires (cadre réduit à 97,5 %, entre la Série 1 et l'ancienne
// bordure : 4,8 unités sur les côtés, 4,3 en haut, 4,7 en bas), et la bordure large des Icônes et des Prime, dont le
// cadre est réduit à 95 % comme en Série 1 (voir card.css) : elle fait alors 6 unités sur 100.
interface Bordure {
  /** épaisseur de la bordure : haut, droite, bas, gauche */
  bands: [number, number, number, number];
  /** hauteur du motif */
  motif: number;
  /** longueur visée d'un motif le long du bord */
  repeat: number;
  /** distance au bord où la frise s'arrête, de chaque côté des coins */
  corner: number;
  /** pas du losange des coins */
  cornerSize: number;
  /** centre des losanges des coins : distance au bord gauche (et droit), au haut, au bas */
  cornerAt: [number, number, number];
}

const BORDURE_LARGE: Bordure = { bands: [5.97, 5.92, 6.35, 5.92], motif: 3.6, repeat: 6.7, corner: 6.4, cornerSize: 0.5, cornerAt: [3.3, 3.3, 3.4] };
const BORDURE_MOYENNE: Bordure = { bands: [4.29, 4.76, 4.68, 4.76], motif: 2.75, repeat: 5.1, corner: 5.1, cornerSize: 0.4, cornerAt: [2.5, 2.3, 2.45] };

function greca({ bands: [top, right, bottom, left], motif, repeat, corner, cornerSize, cornerAt: [cx, ct, cb] }: Bordure): string {
  // un motif en 8 × 4 cases : de 0 (bord de la carte) à 4 (côté du cadre)
  const STEP = [
    [0, 4], [0, 3.3], [1, 3.3], [1, 2.3], [2, 2.3], [2, 1.3], [3, 1.3], [3, 0.3], [7.4, 0.3], [7.4, 3], [4.6, 3], [4.6, 1.6],
    [5.9, 1.6], [5.9, 2.3], [6.6, 2.3], [6.6, 1], [3.9, 1], [3.9, 2], [2.9, 2], [2.9, 3], [1.9, 3], [1.9, 4],
  ];
  // chaque côté, dans le sens des aiguilles d'une montre : départ, direction, vers l'intérieur, épaisseur de la bordure
  const sides = [
    { from: [corner, 0], along: [1, 0], inward: [0, 1], length: 100 - 2 * corner, band: top },
    { from: [100, corner], along: [0, 1], inward: [-1, 0], length: 140 - 2 * corner, band: right },
    { from: [100 - corner, 140], along: [-1, 0], inward: [0, -1], length: 100 - 2 * corner, band: bottom },
    { from: [0, 140 - corner], along: [0, -1], inward: [1, 0], length: 140 - 2 * corner, band: left },
  ];
  let d = '';
  for (const side of sides) {
    const count = Math.round(side.length / repeat);
    const cell = side.length / count / 8;
    const outer = (side.band - motif) / 2;
    for (let i = 0; i < count; i++) {
      d += STEP.map(([a, b], k) => {
        const u = i * 8 * cell + a * cell;
        const v = outer + (b * motif) / 4;
        return `${k ? 'L' : 'M'}${pt(side.from[0] + u * side.along[0] + v * side.inward[0], side.from[1] + u * side.along[1] + v * side.inward[1])}`;
      }).join('');
      d += 'Z';
    }
  }
  // les coins : un losange à degrés, percé d'un carré, au milieu de la bordure
  const h = cornerSize / 2;
  for (const [x, y] of [[cx, ct], [100 - cx, ct], [100 - cx, 140 - cb], [cx, 140 - cb]]) {
    d += steppedDiamond(x, y, cornerSize);
    d += `M${pt(x - h, y - h)}v${cornerSize}h${cornerSize}v${-cornerSize}Z`;
  }
  return d;
}

const GRECA = { moyenne: greca(BORDURE_MOYENNE), large: greca(BORDURE_LARGE) };

// Frise de givre des cartes de la Série 3 (Hiver) : des flocons à six branches tout autour de la carte, dans la
// bordure, et un plus grand flocon dans chaque coin. Les mêmes deux tailles de bordure qu'au Mexique.
function givre(large: boolean): string {
  const flake = (x: number, y: number, r: number) => {
    let d = '';
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 - Math.PI / 2;
      const [cx, cy] = [Math.cos(a), Math.sin(a)];
      d += `M${pt(x, y)}L${pt(x + cx * r, y + cy * r)}`;
      // deux petites branches en V aux deux tiers du bras
      const [bx, by] = [x + cx * r * 0.62, y + cy * r * 0.62];
      for (const s of [-1, 1]) {
        const b = a + (s * Math.PI) / 4;
        d += `M${pt(bx, by)}L${pt(bx + Math.cos(b) * r * 0.32, by + Math.sin(b) * r * 0.32)}`;
      }
    }
    return d;
  };
  // flocons au milieu de la bordure : haut, droite, bas, gauche
  const [top, right, bottom, left] = large ? [3, 3, 3, 3] : [2.15, 2.4, 2.35, 2.4];
  const [big, small, corner, gap, end] = large ? [1.15, 0.9, 2.1, 7, 10] : [1, 0.78, 1.75, 5.8, 8];
  let d = '';
  for (const [from, to, fixed, horizontal] of [
    [end, 100 - end, top, true],
    [end, 100 - end, 140 - bottom, true],
    [end + 1, 140 - end - 1, 100 - right, false],
    [end + 1, 140 - end - 1, left, false],
  ] as [number, number, number, boolean][]) {
    const count = Math.round((to - from) / gap);
    for (let i = 0; i <= count; i++) {
      const u = from + ((to - from) * i) / count;
      d += horizontal ? flake(u, fixed, i % 2 ? small : big) : flake(fixed, u, i % 2 ? small : big);
    }
  }
  const c = large ? [3.6, 3.6, 3.6, 3.6] : [2.9, 2.9, 2.9, 2.9];
  for (const [x, y] of [[c[0], c[1]], [100 - c[2], c[1]], [100 - c[2], 140 - c[3]], [c[0], 140 - c[3]]]) d += flake(x, y, corner);
  return d;
}

// Série 4 · Photographes : la carte vue dans un viseur. Quatre repères de mise au point verts dans les coins de la
// bordure et, au milieu des bords, les petites graduations d'une bague d'objectif.
const VISEUR = (() => {
  // les coins se tiennent au milieu de la bordure, entre le bord de la carte et le cadre, et s'arrondissent comme elle
  // bordure « entre-deux » (cadre réduit à 97,5 %, comme les séries 2 et 3) : 4,8 unités sur les côtés, 4,3 en haut,
  // 4,7 en bas
  const [l, r] = [5.5, 1.4];
  const [x0, y0, x1, y1] = [2.4, 2.15, 97.6, 137.65];
  const corners =
    `M${x0} ${y0 + l}V${y0 + r}Q${x0} ${y0} ${x0 + r} ${y0}H${x0 + l}` +
    `M${x1 - l} ${y0}H${x1 - r}Q${x1} ${y0} ${x1} ${y0 + r}V${y0 + l}` +
    `M${x1} ${y1 - l}V${y1 - r}Q${x1} ${y1} ${x1 - r} ${y1}H${x1 - l}` +
    `M${x0 + l} ${y1}H${x0 + r}Q${x0} ${y1} ${x0} ${y1 - r}V${y1 - l}`;
  let ticks = '';
  for (let i = -3; i <= 3; i++) {
    const long = i % 3 === 0;
    ticks += `M${50 + i * 2.4} ${y0 - 0.6}v${long ? 1.4 : 0.8}M${50 + i * 2.4} ${y1 + 0.6}v${long ? -1.4 : -0.8}`;
    ticks += `M${x0 - 0.6} ${70 + i * 2.4}h${long ? 1.4 : 0.8}M${x1 + 0.6} ${70 + i * 2.4}h${long ? -1.4 : -0.8}`;
  }
  return { corners, ticks };
})();

function Viseur() {
  return (
    <svg className="card__viseur" viewBox="0 0 100 140" preserveAspectRatio="none" aria-hidden="true">
      <path className="card__viseur-ticks" d={VISEUR.ticks} />
      <path className="card__viseur-corners" d={VISEUR.corners} />
    </svg>
  );
}

const GIVRE = { moyenne: givre(false), large: givre(true) };

function Givre({ large }: { large: boolean }) {
  return (
    <svg className="card__givre" viewBox="0 0 100 140" preserveAspectRatio="none" aria-hidden="true">
      <path d={large ? GIVRE.large : GIVRE.moyenne} />
    </svg>
  );
}

// Fleurs de givre de la Série 3 : des plumes de glace qui poussent depuis les quatre coins de la carte, comme sur une
// vitre gelée (une tige, et des barbes de chaque côté qui raccourcissent vers la pointe). Toujours les mêmes.
const FERNS = (() => {
  let seed = 7;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const feather = (x: number, y: number, angle: number, length: number) => {
    const [dx, dy] = [Math.cos(angle), Math.sin(angle)];
    let d = `M${pt(x, y)}L${pt(x + dx * length, y + dy * length)}`;
    const steps = Math.floor(length / 0.85);
    for (let i = 1; i < steps; i++) {
      const u = (i / steps) * length;
      const [bx, by] = [x + dx * u, y + dy * u];
      const barb = (1 - i / steps) * length * 0.34 + 0.25;
      for (const s of [-1, 1]) {
        const b = angle + s * 0.95;
        d += `M${pt(bx, by)}L${pt(bx + Math.cos(b) * barb, by + Math.sin(b) * barb)}`;
      }
    }
    return d;
  };
  let d = '';
  // chaque coin : cinq plumes en éventail ; les plus longues longent les bords (dans la bordure), les plus courtes
  // partent en diagonale vers le cadre
  for (const [x, y, base] of [
    [0.4, 0.4, Math.PI / 4],
    [99.6, 0.4, (3 * Math.PI) / 4],
    [99.6, 139.6, (-3 * Math.PI) / 4],
    [0.4, 139.6, -Math.PI / 4],
  ] as [number, number, number][]) {
    for (let k = 0; k < 5; k++) {
      const off = (k - 2) * 0.33;
      const angle = base + off + (rnd() - 0.5) * 0.12;
      // la plume du milieu reste courte : elle ne doit pas mordre sur la photo
      d += feather(x, y, angle, 6 + Math.abs(off) * 14 + rnd() * 2);
    }
  }
  return d;
})();

function Ferns() {
  return (
    <svg className="card__ferns" viewBox="0 0 100 140" preserveAspectRatio="none" aria-hidden="true">
      <path className="card__ferns-glow" d={FERNS} />
      <path d={FERNS} />
    </svg>
  );
}

function Greca({ large }: { large: boolean }) {
  return (
    <svg className="card__greca" viewBox="0 0 100 140" preserveAspectRatio="none" aria-hidden="true">
      <path d={large ? GRECA.large : GRECA.moyenne} fillRule="evenodd" />
    </svg>
  );
}

export const Card = memo(function Card({ card, size = 'md', tilt = false, locked = false, hideFacts = false, onClick, className = '', style, serie, video }: CardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const frame = useRef(0);
  const [photoFailed, setPhotoFailed] = useState(false);
  const [miniFailed, setMiniFailed] = useState(false);
  const athlete = getAthlete(card.athleteId);
  const variant = card.variant;
  const rarity = rarityOf(athlete);
  const icon = isIcon(athlete);
  const prime = variant === 'prime';
  const reverse = variant === 'reverse';
  const anime = variant === 'anime';
  // carte Animée : sa vidéo en boucle (une carte encore à découvrir, ou le mode léger des téléphones lents, garde la photo)
  const clip = video ?? (anime && !locked ? animeeVideo(athlete.id) : undefined);
  const sport = SPORTS[athlete.sport];
  const width = WIDTHS[size];
  const tiny = size === 'xs';
  const compact = size === 'xs' || size === 'sm';
  const cardSerie = serie ?? serieOf(athlete);
  const mexique = cardSerie === 2;
  const hiver = cardSerie === 3;
  const photographes = cardSerie === 4;
  const photo = usePhoto(athlete);
  const showPhoto = !!photo.src && !photoFailed;
  const useMini = compact && !!photo.mini && !miniFailed;
  const fullName = compact ? athlete.last : displayName(athlete);
  const habitat = athlete.habitat;
  // bordure large (cadre réduit à 95 %) des Icônes et des Prime, comme en Série 1 ; les autres cartes ont la bordure moyenne
  const largeBorder = prime || (icon && !reverse && !habitat);
  const mesures = habitat ? null : mesuresOf(athlete.id);
  const population = populationOf(athlete);
  // losange : les versions spéciales gardent leur nom, sinon le milieu de vie en un mot (Ville, Campagne, Océan…)
  const tier = habitat ? 'Habitat' : prime ? 'Prime' : reverse ? 'Reverse' : anime ? tr('Animée', 'Animated') : icon ? tr('Icône', 'Icon') : milieuCourt(athlete);
  // le losange porte le numéro de la carte dans l'album
  const number = collectionNumber(athlete);
  const subtitle = [athlete.role, extinctionLabel(athlete)].filter(Boolean).join(' · ');

  const handleMove = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      if (!tilt || !ref.current) return;
      const rect = ref.current.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width;
      const y = (event.clientY - rect.top) / rect.height;
      cancelAnimationFrame(frame.current);
      frame.current = requestAnimationFrame(() => {
        const el = ref.current;
        if (!el) return;
        el.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`);
        el.style.setProperty('--my', `${(y * 100).toFixed(1)}%`);
        el.style.setProperty('--rx', `${((0.5 - y) * 16).toFixed(2)}deg`);
        el.style.setProperty('--ry', `${((x - 0.5) * 20).toFixed(2)}deg`);
        // parallaxe : la photo glisse un peu à l'opposé, comme si elle était au fond du cadre
        el.style.setProperty('--px', (x - 0.5).toFixed(3));
        el.style.setProperty('--py', (y - 0.5).toFixed(3));
        el.dataset.active = 'true';
      });
    },
    [tilt],
  );

  const handleLeave = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    cancelAnimationFrame(frame.current);
    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--ry', '0deg');
    el.style.setProperty('--px', '0');
    el.style.setProperty('--py', '0');
    el.dataset.active = 'false';
  }, []);

  const classes = [
    'card',
    `card--${size}`,
    // la Série 4 n'a pas de raretés : toutes ses cartes ont le même habillage (la Reverse prend la couleur du photographe)
    photographes ? 'r-epique' : `r-${rarity.id}`,
    `s-${athlete.sport}`,
    icon ? 'is-icon' : '',
    prime ? 'is-prime' : '',
    reverse ? 'is-reverse' : '',
    anime ? 'is-anime' : '',
    habitat ? 'is-habitat' : '',
    // les cartes du Mexique : bordure pastel et frise aztèque, cadre à gradins, pyramide sur l'horizon
    mexique ? 'serie-2' : '',
    // les cartes de l'hiver : bordure de givre et flocons, glaçons sous le cadre, montagnes et sapins enneigés
    hiver ? 'serie-3' : '',
    // les cartes des photographes : repères de mise au point verts dans les coins
    photographes ? 'serie-4' : '',
    // une couleur de carte par photographe (classe ph-<nom>, voir card.css) ; sans couleur dédiée, le vert sapin
    photographes && athlete.photographe ? `ph-${slugPhotographe(athlete.photographe)}` : '',
    compact ? 'is-compact' : '',
    tiny ? 'is-tiny' : '',
    locked ? 'is-locked' : '',
    tilt ? 'has-tilt' : '',
    onClick ? 'is-clickable' : '',
    showPhoto ? (photo.cutout ? 'has-cutout' : 'has-photo') : habitat ? 'has-landscape' : 'has-bust',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const ariaLabel = habitat
    ? tr(`${athlete.last}, carte Habitat n° ${number}, ${athlete.role}`, `${athlete.last}, Habitat card no. ${number}, ${athlete.role}`)
    : `${displayName(athlete)}, ${rarity.name}${prime ? ' Prime' : ''}${reverse ? ' Reverse' : ''}${anime ? tr(' Animée', ' Animated') : ''}, ${tr('n°', 'no.')} ${number}`;

  return (
    <div
      ref={ref}
      className={classes}
      style={{ ['--card-w' as string]: `${width}px`, ['--sport' as string]: sport.color, ...style }}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      onClick={onClick}
      role={onClick ? 'button' : 'img'}
      tabIndex={onClick ? 0 : undefined}
      aria-label={ariaLabel}
      onKeyDown={
        onClick
          ? (event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                onClick();
              }
            }
          : undefined
      }
    >
      <div className="card__body">
        <div className="card__bg" />
        {mexique && <Greca large={largeBorder} />}
        {hiver && <Givre large={largeBorder} />}
        {photographes && <Viseur />}

        {/* le cadre et tout ce qu'il porte (réduit sur les cartes du Mexique, pour élargir la bordure) */}
        <div className="card__inner">
          <div className="card__window">
            <div className="card__scene" />
            <div className="card__player">
              {habitat && !showPhoto ? (
                // en attendant sa photo, un Habitat montre son paysage peint
                <PackScene scene={habitat.scene} seed={athlete.id} className="card__landscape" shade={false} />
              ) : showPhoto && clip ? (
                // carte animée : la vidéo en boucle, muette, la photo en attendant qu'elle charge
                <CardVideo key={clip.mp4} mp4={clip.mp4} webm={clip.webm} poster={photo.src} />
              ) : showPhoto ? (
                <img
                  className="card__photo"
                  src={photo.src}
                  // petite carte : la miniature suffit (bien moins de mémoire) ; le navigateur prend la photo entière si la carte est affichée en grand
                  srcSet={useMini ? `${photo.mini} 360w, ${photo.src} 600w` : undefined}
                  sizes={useMini ? `auto, ${Math.round(width * 0.86)}px` : undefined}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  draggable={false}
                  onError={() => {
                    if (useMini) {
                      noMiniPhotos();
                      setMiniFailed(true);
                    } else setPhotoFailed(true);
                  }}
                />
              ) : (
                <Bust color={sport.color} sport={athlete.sport} className="card__bust" />
              )}
            </div>
          </div>

          <Frame mexique={mexique} hiver={hiver} />
          <div className="card__hills" aria-hidden="true" />

          <div className="card__badge">
            <span className="card__tier" style={tier.length > 7 ? { fontSize: `${(0.86 * 6.6) / tier.length}em` } : undefined}>
              <i>{tier}</i>
            </span>
            <span className="card__rating" title={tr(`Carte n° ${number}`, `Card no. ${number}`)}>
              <b className="metal-text">{number}</b>
            </span>
          </div>

          {/* en duel, le drapeau donnerait la réponse aux questions de continent */}
          {!tiny && !hideFacts && <Flag code={athlete.country} className="card__flag" />}
          {/* Série 4 : le nom du photographe de la communauté, en italique, à côté du drapeau */}
          {photographes && athlete.photographe && !compact && (
            <span className="card__photographe">{athlete.photographe}</span>
          )}

          {/* le nom de la famille sur le rail de gauche, entre deux traits qui s'arrêtent avant ses lettres */}
          <div className={`card__sport${sport.name.length > 14 ? ' is-long' : ''}`} aria-hidden="true" style={{ fontSize: `${sport.name.length > 12 ? 0.62 : 0.8}em` }}>
            {!tiny && <span>{sport.name}</span>}
          </div>

          <div className="card__medal" title={sport.name}>
            <span>
              <SportIcon sport={athlete.sport} />
            </span>
          </div>

          {!tiny && !hideFacts && habitat && <HabitatFacts especes={habitat.especes.length} />}
          {!tiny && !hideFacts && !habitat && (mesures || population) && <Facts mesures={mesures} population={population} compact={compact} />}

          <div className="card__banner">
            <span className="card__name metal-text" style={{ fontSize: `${nameSize(fullName) * (compact ? 1.08 : 1)}em` }}>
              {fullName}
            </span>
          </div>

          {!tiny && (
            <div className="card__subtitle">
              <span>{subtitle}</span>
            </div>
          )}

          {!compact && athlete.latin && <div className="card__latin">{athlete.latin}</div>}
        </div>

        {hiver && <Ferns />}
        <div className="card__holo" aria-hidden="true" />
        <div className="card__shine" aria-hidden="true" />
        {/* Prime et Reverse : un reflet de lumière balaie la carte de temps en temps (voir card.css) */}
        {(prime || reverse || anime) && <div className="card__glint" aria-hidden="true" />}
      </div>
    </div>
  );
});

/** Pictogrammes des mesures, au trait (viewBox 16 × 16). */
const FACT_ICONS = {
  // poids : un poids de balance à anse
  poids: 'M5.5 5.5 C5.5 3.2 10.5 3.2 10.5 5.5 M3.5 6.5 H12.5 L14 13.5 H2 Z',
  // longueur : une flèche à deux pointes, horizontale
  L: 'M1.5 8 H14.5 M4 5.5 L1.5 8 L4 10.5 M12 5.5 L14.5 8 L12 10.5',
  // hauteur : la même, verticale
  H: 'M8 1.5 V14.5 M5.5 4 L8 1.5 L10.5 4 M5.5 12 L8 14.5 L10.5 12',
  // envergure : deux ailes déployées
  E: 'M8 9.5 C6 6 3.5 5.5 1 6.5 C3 7.5 5 8.5 8 9.5 C11 8.5 13 7.5 15 6.5 C12.5 5.5 10 6 8 9.5 Z',
  // longévité : un sablier
  vie: 'M4 1.5 H12 M4 14.5 H12 M5 1.5 C5 6 11 6 11 8 C11 10 5 10 5 14.5 M11 1.5 C11 6 5 6 5 8 C5 10 11 10 11 14.5',
  // population restante : la Terre, méridien et parallèle
  pop: 'M8 1.5 A6.5 6.5 0 1 1 7.99 1.5 Z M1.5 8 H14.5 M8 1.5 C5 4 5 12 8 14.5 C11 12 11 4 8 1.5',
  // espèce éteinte : une croix
  eteint: 'M4 4 L12 12 M12 4 L4 12',
  // espèces d'un habitat : une empreinte de patte
  especes: 'M8 9.5 C5 9.5 4 13.5 6 14 C7 14.2 7.5 13.4 8 13.4 C8.5 13.4 9 14.2 10 14 C12 13.5 11 9.5 8 9.5 Z M4 7 A1.3 1.6 0 1 1 4 7.01 M6.6 4.5 A1.3 1.6 0 1 1 6.6 4.51 M9.4 4.5 A1.3 1.6 0 1 1 9.4 4.51 M12 7 A1.3 1.6 0 1 1 12 7.01',
} as const;

function FactIcon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

/**
 * Bandeau des mesures en bas de la photo : poids, taille et population restante sur Terre
 * (les petites cartes gardent le poids et la population).
 */
function Facts({ mesures, population, compact }: { mesures: MesuresAffichees | null; population: PopulationAffichee | null; compact: boolean }) {
  const sens = mesures?.sens ?? 'L';
  const items: Array<{ key: string; icon: string; value: string; label: string; extinct?: boolean }> = [];
  if (mesures?.poids) items.push({ key: 'poids', icon: FACT_ICONS.poids, value: mesures.poids, label: tr('Poids', 'Weight') });
  if (!compact && mesures?.taille) items.push({ key: 'taille', icon: FACT_ICONS[sens], value: mesures.taille, label: mesures.tailleLabel });
  if (population)
    items.push({
      key: 'pop',
      icon: population.extinct ? FACT_ICONS.eteint : FACT_ICONS.pop,
      value: population.value,
      label: population.extinct ? tr('Espèce éteinte', 'Extinct species') : tr(`${population.label} estimée`, `Estimated ${population.label.toLowerCase()}`),
      extinct: population.extinct,
    });
  if (!items.length) return null;
  return (
    <div className="card__facts" aria-label={items.map((item) => `${item.label} ${item.value}`).join(', ')}>
      {items.map((item) => (
        <span key={item.key} className={`card__fact card__fact--${item.key}${item.extinct ? ' is-extinct' : ''}`} title={item.label}>
          <FactIcon d={item.icon} />
          {item.value}
        </span>
      ))}
    </div>
  );
}

/** Bandeau d'une carte Habitat : le nombre d'espèces du jeu qui y vivent (la superficie est dans la fiche). */
function HabitatFacts({ especes }: { especes: number }) {
  return (
    <div className="card__facts" aria-label={tr(especes > 1 ? `${especes} espèces du jeu y vivent` : `${especes} espèce du jeu y vit`, `${especes} species from the game live here`)}>
      <span className="card__fact" title={tr('Espèces du jeu qui y vivent', 'Species from the game that live here')}>
        <FactIcon d={FACT_ICONS.especes} />
        {tr(`${especes} espèce${especes > 1 ? 's' : ''}`, `${especes} species`)}
      </span>
    </div>
  );
}

/** « HD Wildpix » → « hd-wildpix » : le nom du photographe en classe CSS (Série 4). */
function slugPhotographe(nom: string): string {
  return nom
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}
