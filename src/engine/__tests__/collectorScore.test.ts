import { describe, expect, it } from 'vitest';
import { ATHLETES } from '../../data/athletes';
import { baseValueOf, isIcon, rarityOf } from '../cards';
import { ICON_POINTS, SPECIES_POINTS, VARIANT_BONUS, collectionValue, collectorScore, speciesPoints } from '../collectorScore';

const commune = ATHLETES.find((a) => !isIcon(a) && rarityOf(a).id === 'commune')!;
const legendaire = ATHLETES.find((a) => !isIcon(a) && rarityOf(a).id === 'legendaire')!;
const icone = ATHLETES.find((a) => isIcon(a))!;

describe('score de collectionneur', () => {
  it('compte chaque espèce une seule fois, selon sa rareté', () => {
    expect(speciesPoints(commune.id)).toBe(SPECIES_POINTS[0]);
    expect(speciesPoints(legendaire.id)).toBe(SPECIES_POINTS[4]);
    expect(speciesPoints(icone.id)).toBe(ICON_POINTS);
    // trois exemplaires de base de la commune : comme un seul
    expect(collectorScore({ [commune.id]: [3, 0, 0, 0] })).toBe(SPECIES_POINTS[0]);
  });

  it('ajoute les bonus de finition, une fois par espèce', () => {
    expect(collectorScore({ [commune.id]: [1, 2, 1, 0] })).toBe(SPECIES_POINTS[0] + VARIANT_BONUS.reverse + VARIANT_BONUS.prime);
    // une Animée sans exemplaire de base : l'espèce compte quand même
    expect(collectorScore({ [legendaire.id]: [0, 0, 0, 1] })).toBe(SPECIES_POINTS[4] + VARIANT_BONUS.anime);
  });

  it('ignore les espèces inconnues et les lignes vides', () => {
    expect(collectorScore({ inconnue: [4, 0, 0, 0], [commune.id]: [0, 0, 0, 0] })).toBe(0);
  });

  it('additionne la valeur de chaque carte, doublons compris', () => {
    expect(collectionValue({ [commune.id]: [2, 0, 1, 0] })).toBe(2 * baseValueOf(commune) + baseValueOf(commune, 'prime'));
  });
});
