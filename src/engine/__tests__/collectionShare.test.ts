import { describe, expect, it } from 'vitest';
import { ATHLETES } from '../../data/athletes';
import { bestVariant, collectionSnapshot, copiesOf, readCollection } from '../collectionShare';

const [a, b] = ATHLETES;

describe('collections partagées', () => {
  it('compte les exemplaires de chaque finition, sans rien d’autre de la carte', () => {
    const snap = collectionSnapshot(
      [
        { athleteId: a.id, variant: 'base' },
        { athleteId: a.id, variant: 'base' },
        { athleteId: a.id, variant: 'prime' },
        { athleteId: b.id, variant: 'reverse' },
        { athleteId: 'espece-inconnue', variant: 'base' },
      ],
      12,
      40,
    );
    expect(snap.cards[a.id]).toEqual([2, 0, 1, 0]);
    expect(snap.cards[b.id]).toEqual([0, 1, 0, 0]);
    expect(snap.cards['espece-inconnue']).toBeUndefined();
    expect(snap.summary).toMatchObject({ species: 2, cards: 4, discovered: 12, packs: 40 });
    expect(copiesOf(snap, a.id)).toBe(3);
    expect(bestVariant(snap, a.id)).toBe('prime');
    expect(bestVariant(snap, b.id)).toBe('reverse');
  });

  it('relit une collection venue du serveur en ignorant ce qui est abîmé', () => {
    expect(readCollection(null)).toBeNull();
    expect(readCollection({ cards: 'x' })).toBeNull();
    const snap = readCollection({ cards: { [a.id]: [1, '2', -3, 0], [b.id]: [0, 0, 0, 0], inconnue: [5] }, summary: { species: 1, cards: 3, discovered: 9, packs: 2 } });
    expect(snap?.cards).toEqual({ [a.id]: [1, 2, 0, 0] });
    expect(snap?.summary.discovered).toBe(9);
  });
});
