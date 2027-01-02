import type { Athlete, BaseRarityId, CardFace, Rarity, RarityId, Variant } from './types';
import { ANIMEES } from '../data/animees';
import { currentAthleteId } from '../data/remplacements';
import { SPORT_ORDER } from '../data/sports';
import { PHOTOGRAPHES } from '../data/photographes';
import { ATHLETES, ATHLETES_BY_ID } from '../data/athletes';
import { CHIENS_DANS_LE_MONDE, POPULATIONS } from '../data/populations';
import { clamp } from './random';
import { tr } from '../i18n';

// ───────────── Raretés ─────────────
// La rareté mélange deux choses : la célébrité de l'espèce (fame) et sa rareté dans la nature (le nombre
// d'individus encore vivants). Le lion reste Légendaire parce qu'il est très connu ET en déclin ; le loup
// d'Éthiopie, peu connu mais dont il reste 500 individus, monte ; le moineau, partout, reste commun.
// (les noms passent par des getters : ils se relisent dans la langue du joueur)
export const RARITIES: Record<RarityId, Rarity> = {
  commune: { id: 'commune', get name() { return tr('Commune', 'Common'); }, minScore: 0, baseValue: 150, order: 0 },
  'peu-commune': { id: 'peu-commune', get name() { return tr('Peu commune', 'Uncommon'); }, minScore: 43, baseValue: 450, order: 1 },
  rare: { id: 'rare', name: 'Rare', minScore: 58, baseValue: 1_500, order: 2 },
  epique: { id: 'epique', get name() { return tr('Épique', 'Epic'); }, minScore: 72, baseValue: 6_000, order: 3 },
  legendaire: { id: 'legendaire', get name() { return tr('Légendaire', 'Legendary'); }, minScore: 80, baseValue: 25_000, order: 4 },
  // les Icônes (espèces disparues) forment un palier à part, au-dessus de Légendaire : on y entre par l'extinction,
  // pas par le score
  icone: { id: 'icone', get name() { return tr('Icône', 'Icon'); }, minScore: 101, baseValue: 100_000, order: 5 },
};

/** Les cinq paliers des espèces vivantes, du plus courant au plus rare (chances des boosters). */
export const RARITY_ORDER: BaseRarityId[] = ['commune', 'peu-commune', 'rare', 'epique', 'legendaire'];

/** Tous les paliers, Icône comprise (filtres, résumés de collection). */
export const RARITY_TIERS: RarityId[] = [...RARITY_ORDER, 'icone'];

/**
 * Série 4 · Photographes : ses cartes n'ont pas de rareté. Partout où le jeu range ou compte les cartes par rareté
 * (accueil, collection, marché, échanges), elles forment un groupe à part, « Photographe ».
 */
export const isPhotoCard = (athlete: Athlete): boolean => athlete.serie === 4;

/** Le groupe d'une carte dans les comptes et les filtres : sa rareté, ou « photo » pour la Série 4. */
export type Tier = RarityId | 'photo';
export const tierOf = (athlete: Athlete): Tier => (isPhotoCard(athlete) ? 'photo' : rarityOf(athlete).id);
export const tierName = (tier: Tier): string => (tier === 'photo' ? tr('Photographe', 'Photographer') : RARITIES[tier].name);

/**
 * Rareté dans la nature (0-100), sur une échelle logarithmique : 1 000 individus → 100, 10 000 → 85,
 * 100 000 → 70, un million → 55, un milliard → 10.
 */
export function scarcityOf(population: number): number {
  return clamp(145 - 15 * Math.log10(Math.max(1, population)), 0, 100);
}

// Pour les cartes sans population (espèces éteintes, Habitats), la célébrité seule fixe la rareté : elle est
// ramenée sur l'échelle du score (anciens seuils 44 / 60 / 75 / 90 → nouveaux seuils 43 / 58 / 72 / 80).
const FAME_STEPS: Array<[number, number]> = [
  [0, 0],
  [44, 43],
  [60, 58],
  [75, 72],
  [90, 80],
  [100, 100],
];

function fameOnly(fame: number): number {
  for (let i = 1; i < FAME_STEPS.length; i++) {
    const [f0, s0] = FAME_STEPS[i - 1];
    const [f1, s1] = FAME_STEPS[i];
    if (fame <= f1) return s0 + ((fame - f0) / (f1 - f0)) * (s1 - s0);
  }
  return 100;
}

const scoreCache = new Map<string, number>();

/** Score de rareté (0-100) : moitié célébrité, moitié rareté dans la nature. */
export function rarityScore(athlete: Athlete): number {
  const cached = scoreCache.get(athlete.id);
  if (cached !== undefined) return cached;
  const population = athlete.retired ? undefined : athlete.race ? CHIENS_DANS_LE_MONDE : POPULATIONS[athlete.id];
  const score = population === undefined ? fameOnly(athlete.fame) : (athlete.fame + scarcityOf(population)) / 2;
  scoreCache.set(athlete.id, score);
  return score;
}

export function rarityOf(athlete: Athlete): Rarity {
  if (athlete.retired && !athlete.habitat) return RARITIES.icone;
  const score = rarityScore(athlete);
  for (let i = RARITY_ORDER.length - 1; i >= 0; i--) {
    const rarity = RARITIES[RARITY_ORDER[i]];
    if (score >= rarity.minScore) return rarity;
  }
  return RARITIES.commune;
}

/** Plage de score couverte par un palier d'espèces vivantes (pour graduer la rareté à l'intérieur du palier). */
function scoreSpan(rarity: Rarity): [number, number] {
  const next = RARITY_ORDER[rarity.order + 1];
  return [rarity.minScore, next ? RARITIES[next].minScore : 100];
}

/**
 * Poids de tirage d'une carte à l'intérieur de sa rareté : plus son score est haut, plus elle sort rarement.
 * Le panda sort environ 6 fois moins souvent que le loup.
 */
export function dropWeight(athlete: Athlete): number {
  // Icônes : d'après leur célébrité seule ; le lion de l'Atlas sort une quarantaine de fois moins que le bubale
  if (isIcon(athlete)) return Math.exp(-(rarityScore(athlete) - 30) / 14);
  const rarity = rarityOf(athlete);
  return Math.exp(-(rarityScore(athlete) - rarity.minScore) / 6);
}

// ───────────── Prime ─────────────
// Seules les espèces vedettes ont une version Prime : un individu célèbre de l'espèce,
// renseigné dans la base (Laïka 1957, Keiko 1993, Sue 1990…).
export function canBePrime(athlete: Athlete): boolean {
  return !!athlete.prime;
}

/** Chance qu'une de ces espèces vedettes, tirée dans un booster, sorte en version Prime. */
export const PRIME_CHANCE = 0.05;
export const PRIME_VALUE_MULTIPLIER = 12;
/** valeur minimale d'une carte Prime au marché : en rapport avec le Pack Prime (500 000 pour 3 cartes dont 1 Prime) */
export const PRIME_MIN_VALUE = 500_000;

// ───────────── Animée ─────────────
// Quelques espèces de la Série 1 (src/data/animees.ts) existent en version Animée : une vraie vidéo à la place de la
// photo, dans un contour rubis. Environ 1 carte sur 625 dans les boosters qui contiennent ces espèces : à peu près
// aussi rare qu'une Prime (1 sur 300 à 750 selon le booster), moins rare qu'une Icône (1 sur 1 000).
// C'est la carte la plus chère du jeu : plus d'un million, de 1,2 million (espèce Commune) à 2 millions (Légendaire).
export const ANIME_CHANCE = 0.0016;
export const ANIME_MIN_VALUE = 1_200_000;
export const ANIME_MAX_VALUE = 2_000_000;
/** Vente rapide d'une Animée : un prix fixe, plus d'un million. */
export const ANIME_QUICK_SELL = 1_100_000;

export function canBeAnimated(athlete: Athlete): boolean {
  return !!ANIMEES[athlete.id];
}

// ───────────── Reverse ─────────────
// Finition aquarelle : seules les cartes Rares, Épiques et Légendaires peuvent sortir en Reverse (environ 1 sur 20),
// identique à la classique, mais avec une cote plus élevée. Jamais une Commune, une Peu commune, une Icône ni un Habitat.
export const REVERSE_CHANCE = 0.05;
export const REVERSE_VALUE_MULTIPLIER = 2.5;

export function canBeReverse(athlete: Athlete): boolean {
  // Série 4 (Photographes) : pas de raretés, toutes ses photos peuvent sortir en Reverse
  if (athlete.serie === 4) return true;
  const order = rarityOf(athlete).order;
  return !athlete.habitat && order >= RARITIES.rare.order && order <= RARITIES.legendaire.order;
}

/**
 * Carte telle qu'elle existe aujourd'hui : l'espèce qui remplace une espèce retirée, et la version classique d'une
 * finition qui n'existe plus pour elle (Reverse d'une Commune, Peu commune ou Icône ; Prime d'une espèce sans Prime).
 * Sert aux cartes venues du serveur (marché en ligne, échanges, vitrines) ; les sauvegardes sont converties au chargement.
 */
export function currentFace<T extends CardFace>(card: T): T {
  const athleteId = currentAthleteId(card.athleteId);
  const athlete = ATHLETES_BY_ID[athleteId];
  if (!athlete) return { ...card, athleteId };
  const invalid =
    (card.variant === 'reverse' && !canBeReverse(athlete)) || (card.variant === 'prime' && !canBePrime(athlete)) || (card.variant === 'anime' && !canBeAnimated(athlete));
  return { ...card, athleteId, variant: invalid ? 'base' : card.variant };
}

// ───────────── Habitats ─────────────
// Grands lieux de la planète (Amazonie, Grande Barrière…) : environ 1 carte sur 30 dans les boosters.
export const HABITAT_CHANCE = 0.034;

export function isHabitat(athlete: Athlete): boolean {
  return !!athlete.habitat;
}

// ───────────── Icônes ─────────────
// Espèces disparues depuis 1800 (thylacine, lion de l'Atlas, loup du Japon…) : un palier de rareté à part, au-dessus
// de Légendaire. Un trésor, environ 1 carte sur 1 000 dans les boosters ordinaires. Le Pack Icônes, bien plus
// cher, en garantit une.
export const ICON_CHANCE = 0.001;
/** Une Icône vaut de ICON_MIN_VALUE (une espèce peu connue) à ICON_MAX_VALUE (la plus célèbre). */
// au-dessus de leur prix de vente rapide (ICON_QUICK_SELL) : une Icône achetée au marché ne se revend pas à perte… ni
// avec un bénéfice au comptoir
export const ICON_MIN_VALUE = 400_000;
export const ICON_MAX_VALUE = 900_000;

/** Poids de tirage d'une Icône : plus elle est célèbre, plus elle sort rarement. */
export function iconWeight(athlete: Athlete): number {
  return dropWeight(athlete);
}

/** Poids de tirage d'un Habitat selon sa rareté : les Légendaires sortent six fois moins que les Rares. */
export function habitatWeight(athlete: Athlete): number {
  const order = rarityOf(athlete).order;
  return order >= 4 ? 1 : order === 3 ? 3 : 6;
}

// ───────────── Valeur marchande ─────────────

/** Valeur de référence d'une carte en graines (sans les fluctuations du marché). */
export function baseValueOf(athlete: Athlete, variant: Variant = 'base'): number {
  // Série 4 : pas de rareté, toutes les photos valent pareil (le milieu des Rares)
  const photo = isPhotoCard(athlete);
  const rarity = photo ? RARITIES.rare : rarityOf(athlete);
  // une Animée est la carte la plus chère du jeu, quelle que soit son espèce : plus elle est rare, plus elle vaut
  if (variant === 'anime') return roundPrice(ANIME_MIN_VALUE + (clamp(rarity.order, 0, 4) / 4) * (ANIME_MAX_VALUE - ANIME_MIN_VALUE));
  const multiplier = variant === 'prime' ? PRIME_VALUE_MULTIPLIER : variant === 'reverse' ? REVERSE_VALUE_MULTIPLIER : 1;
  let value: number;
  if (isIcon(athlete)) {
    // une Icône (espèce disparue) est la carte la plus rare du jeu : elle vaut une fortune, d'autant plus qu'elle est célèbre
    value = ICON_MIN_VALUE + clamp((rarityScore(athlete) - 40) / 44, 0, 1) * (ICON_MAX_VALUE - ICON_MIN_VALUE);
  } else {
    const [lo, hi] = scoreSpan(rarity);
    const withinTier = photo ? 0.5 : clamp((rarityScore(athlete) - lo) / (hi - lo), 0, 1); // 0 → 1
    value = rarity.baseValue * (1 + withinTier * 1.5);
  }
  value *= multiplier;
  // une Prime est un individu unique et célèbre (Hachikō, Dolly…) : elle vaut cher même si son espèce est commune
  return roundPrice(variant === 'prime' ? Math.max(value, PRIME_MIN_VALUE) : value);
}

/** Arrondit un prix à une valeur "lisible" comme sur un vrai marché. */
export function roundPrice(value: number): number {
  if (value < 1_000) return Math.max(50, Math.round(value / 10) * 10);
  if (value < 10_000) return Math.round(value / 50) * 50;
  if (value < 100_000) return Math.round(value / 250) * 250;
  return Math.round(value / 1_000) * 1_000;
}

/** Vente rapide d'une Icône : un prix fixe, quelle que soit l'espèce. */
export const ICON_QUICK_SELL = 300_000;

/** Vente rapide d'une Prime : un prix fixe, 250 000 (le Pack Prime coûte 500 000 : pas de bénéfice à le revendre). */
export const PRIME_QUICK_SELL = 250_000;

/** Valeur de vente rapide (au comptoir) : immédiate mais moins intéressante que le marché. Une Animée se revend
 *  toujours 1 100 000, une Icône 300 000 et une Prime 250 000 ; une Légendaire 45 % de sa valeur ; les autres 30 %. */
export function quickSellValue(athlete: Athlete, variant: Variant = 'base'): number {
  if (variant === 'anime') return ANIME_QUICK_SELL;
  if (isIcon(athlete)) return ICON_QUICK_SELL;
  if (variant === 'prime') return PRIME_QUICK_SELL;
  const value = baseValueOf(athlete, variant);
  if (tierOf(athlete) === 'legendaire') return roundPrice(value * 0.45);
  return roundPrice(value * 0.3);
}

export function getAthlete(id: string): Athlete {
  const athlete = ATHLETES_BY_ID[id];
  if (!athlete) throw new Error(`Unknown animal: ${id}`);
  return athlete;
}

/** Icône : une espèce disparue depuis 1800 (thylacine, lion de l'Atlas, loup du Japon…). */
export function isIcon(athlete: Athlete): boolean {
  return !!athlete.retired;
}

/** Nom affiché. Pour un animal, tout le nom est dans « last » (« Grand requin blanc »). */
export function displayName(athlete: Athlete): string {
  if (!athlete.first) return athlete.last;
  return `${athlete.first} ${athlete.last}`;
}

/** Ligne des années d'une Icône : « Disparu en 1681 ». */
export function extinctionLabel(athlete: Athlete): string {
  if (!athlete.died) return '';
  return athlete.born ? `${athlete.born}–${athlete.died}` : tr(`Disparu en ${athlete.died}`, `Extinct in ${athlete.died}`);
}

export function athletesByRarity(): Record<RarityId, Athlete[]> {
  const out = { commune: [], 'peu-commune': [], rare: [], epique: [], legendaire: [], icone: [] } as Record<RarityId, Athlete[]>;
  // (sans les cartes Photographe, qui n'ont pas de rareté)
  for (const athlete of ATHLETES) if (!isPhotoCard(athlete)) out[rarityOf(athlete).id].push(athlete);
  return out;
}

// ───────────── Numéros de collection ─────────────
// Chaque espèce a son numéro dans l'album de sa série, famille par famille (dans l'ordre du jeu), sans trou :
// N° 001 à N° 4xx pour la Série 1, M1 à M116 pour la Série 2 (Mexique), G1 à G110 pour la Série 3 (Hiver). Dans
// chaque famille, ses Icônes (espèces disparues) viennent en dernier. Les Habitats de la Série 1 ont leur propre suite
// (H01, H02…) ; ceux des séries suivantes continuent la numérotation de la série après la dernière espèce.
// Série 4 (Photographes) : P1, P2… photographe par photographe (ordre de PHOTOGRAPHES), puis famille par famille.
let numbers: Map<string, string> | null = null;

export function collectionNumber(athlete: Athlete): string {
  if (!numbers) {
    numbers = new Map();
    // habitat(h, n) : n° du h-ième Habitat de la série, n étant le nombre d'espèces numérotées avant lui
    const series: Array<{ number: number; species: (n: number) => string; habitat: (h: number, n: number) => string }> = [
      { number: 1, species: (n) => String(n).padStart(3, '0'), habitat: (h) => `H${String(h).padStart(2, '0')}` },
      { number: 2, species: (n) => `M${n}`, habitat: (h, n) => `M${n + h}` },
      // G comme glace (H est déjà pris par les Habitats de la Série 1)
      { number: 3, species: (n) => `G${n}`, habitat: (h, n) => `G${n + h}` },
    ];
    for (const serie of series) {
      const cards = ATHLETES.filter((a) => (a.serie ?? 1) === serie.number);
      let n = 0;
      for (const sport of SPORT_ORDER) {
        for (const extinct of [false, true]) {
          for (const a of cards) if (a.sport === sport && !a.habitat && !!a.retired === extinct) numbers.set(a.id, serie.species(++n));
        }
      }
      let h = 0;
      for (const a of cards) if (a.habitat) numbers.set(a.id, serie.habitat(++h, n));
    }
    // Série 4 : les 5 cartes de chaque photographe se suivent
    const photos = ATHLETES.filter((a) => a.serie === 4);
    const rang = (a: Athlete) => {
      const i = PHOTOGRAPHES.indexOf(a.photographe ?? '');
      return i < 0 ? PHOTOGRAPHES.length : i;
    };
    const famille = (a: Athlete) => SPORT_ORDER.indexOf(a.sport);
    [...photos]
      .sort((a, b) => rang(a) - rang(b) || famille(a) - famille(b))
      .forEach((a, i) => numbers!.set(a.id, `P${i + 1}`));
  }
  return numbers.get(athlete.id) ?? '';
}
