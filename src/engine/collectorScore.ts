import { ATHLETES_BY_ID } from '../data/athletes';
import { baseValueOf, isIcon, rarityOf } from './cards';
import type { Variant } from './types';

// Classement des collectionneurs : le score d'une collection. Chaque espèce possédée rapporte des points selon sa
// rareté, une seule fois (les doublons ne comptent pas) ; posséder sa Reverse, sa Prime ou son Animée ajoute un bonus.
// On grimpe donc en découvrant des espèces et en trouvant des finitions rares, pas en ouvrant des boosters à la chaîne.

/** points d'une espèce possédée, selon son palier : commune, peu commune, rare, épique, légendaire */
export const SPECIES_POINTS = [1, 2, 4, 8, 15] as const;
/** points d'une Icône (espèce disparue) */
export const ICON_POINTS = 25;
/** bonus d'une espèce dont on possède au moins un exemplaire de cette finition */
export const VARIANT_BONUS: Record<Exclude<Variant, 'base'>, number> = { reverse: 2, prime: 10, anime: 30 };

/** ordre des finitions dans les tableaux de la collection partagée (src/engine/collectionShare.ts) */
const ORDER: Variant[] = ['base', 'reverse', 'prime', 'anime'];

export function speciesPoints(athleteId: string): number {
  const athlete = ATHLETES_BY_ID[athleteId];
  if (!athlete) return 0;
  return isIcon(athlete) ? ICON_POINTS : SPECIES_POINTS[Math.min(4, Math.max(0, rarityOf(athlete).order))];
}

/** Score de collectionneur : espèce → exemplaires de chaque finition [base, reverse, prime, anime]. */
export function collectorScore(cards: Record<string, number[]>): number {
  let score = 0;
  for (const [id, row] of Object.entries(cards)) {
    if (!row.some((n) => n > 0)) continue;
    score += speciesPoints(id);
    for (const variant of ['reverse', 'prime', 'anime'] as const) if ((row[ORDER.indexOf(variant)] ?? 0) > 0) score += VARIANT_BONUS[variant];
  }
  return score;
}

/** Valeur de la collection en graines : la valeur de référence de chaque carte, doublons compris. */
export function collectionValue(cards: Record<string, number[]>): number {
  let value = 0;
  for (const [id, row] of Object.entries(cards)) {
    const athlete = ATHLETES_BY_ID[id];
    if (!athlete) continue;
    ORDER.forEach((variant, i) => {
      const n = row[i] ?? 0;
      if (n > 0) value += n * baseValueOf(athlete, variant);
    });
  }
  return value;
}
