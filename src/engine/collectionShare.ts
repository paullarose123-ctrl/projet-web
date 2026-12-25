import { ATHLETES_BY_ID } from '../data/athletes';
import type { OwnedCard, Variant } from './types';
import { collectionValue, collectorScore } from './collectorScore';

// Collections des joueurs : ce que les autres joueurs voient de la collection d'un joueur. Seulement ses cartes
// (espèce et nombre d'exemplaires de chaque finition) et trois compteurs ; rien d'autre de sa sauvegarde.

/** ordre des finitions dans le tableau de chaque espèce */
export const SHARED_VARIANTS: Variant[] = ['base', 'reverse', 'prime', 'anime'];

export interface CollectionSummary {
  /** espèces différentes possédées */
  species: number;
  /** cartes possédées, doublons compris */
  cards: number;
  /** espèces découvertes depuis le début */
  discovered: number;
  /** boosters ouverts */
  packs: number;
  /** score de collectionneur (src/engine/collectorScore.ts) */
  score: number;
  /** valeur de la collection en graines */
  value: number;
}

export interface CollectionSnapshot {
  /** espèce → exemplaires possédés de chaque finition, dans l'ordre de SHARED_VARIANTS */
  cards: Record<string, number[]>;
  summary: CollectionSummary;
}

export function collectionSnapshot(collection: Pick<OwnedCard, 'athleteId' | 'variant'>[], discovered: number, packs: number): CollectionSnapshot {
  const cards: Record<string, number[]> = {};
  let count = 0;
  for (const card of collection) {
    const i = SHARED_VARIANTS.indexOf(card.variant);
    if (i < 0 || !ATHLETES_BY_ID[card.athleteId]) continue;
    const row = (cards[card.athleteId] ??= [0, 0, 0, 0]);
    row[i]++;
    count++;
  }
  return { cards, summary: { species: Object.keys(cards).length, cards: count, discovered, packs, score: collectorScore(cards), value: collectionValue(cards) } };
}

/** Relit une collection partagée (venue du serveur) : null si elle est absente ou abîmée. */
export function readCollection(raw: unknown): CollectionSnapshot | null {
  if (!raw || typeof raw !== 'object') return null;
  const { cards, summary } = raw as Partial<CollectionSnapshot>;
  if (!cards || typeof cards !== 'object') return null;
  const clean: Record<string, number[]> = {};
  for (const [id, row] of Object.entries(cards)) {
    if (!ATHLETES_BY_ID[id] || !Array.isArray(row)) continue;
    const counts = SHARED_VARIANTS.map((_, i) => Math.max(0, Math.floor(Number(row[i]) || 0)));
    if (counts.some((n) => n > 0)) clean[id] = counts;
  }
  return { cards: clean, summary: readSummary(summary) ?? { species: Object.keys(clean).length, cards: 0, discovered: 0, packs: 0, score: collectorScore(clean), value: collectionValue(clean) } };
}

export function readSummary(raw: unknown): CollectionSummary | null {
  if (!raw || typeof raw !== 'object') return null;
  const s = raw as Partial<Record<keyof CollectionSummary, unknown>>;
  const n = (v: unknown) => Math.max(0, Math.floor(Number(v) || 0));
  return { species: n(s.species), cards: n(s.cards), discovered: n(s.discovered), packs: n(s.packs), score: n(s.score), value: n(s.value) };
}

/** Exemplaires d'une espèce, toutes finitions confondues. */
export function copiesOf(snapshot: CollectionSnapshot, athleteId: string): number {
  return (snapshot.cards[athleteId] ?? []).reduce((a, b) => a + b, 0);
}

/** La plus belle finition possédée d'une espèce (Animée, puis Prime, Reverse, base). */
export function bestVariant(snapshot: CollectionSnapshot, athleteId: string): Variant {
  const row = snapshot.cards[athleteId] ?? [];
  for (const variant of ['anime', 'prime', 'reverse'] as const) if ((row[SHARED_VARIANTS.indexOf(variant)] ?? 0) > 0) return variant;
  return 'base';
}
