import { tr } from '../i18n';
// Les divisions de la Ligue des naturalistes : de la 14 (débutants) à la 1 (élite), chacune porte le nom d'un animal
// et d'un métal, du « Hérisson de bronze » à la « Baleine bleue mythique ». L'emblème de l'animal orne le médaillon.
// Avant la version 22 de la sauvegarde, la ligue n'avait que 10 divisions (du Hérisson au Lion) : les numéros ont été
// décalés de 4 pour ajouter le Requin de diamant, le rubis et la Baleine bleue mythique au-dessus du Tigre.

export type DivisionTier = 'bronze' | 'argent' | 'or' | 'platine' | 'diamant' | 'rubis' | 'legende' | 'mythique';

/** Nombre de divisions : la plus basse porte ce numéro, l'élite le numéro 1. */
export const DIVISION_COUNT = 14;
/** Numéro de la plus haute division (pas de promotion au-dessus : on y gagne des étoiles). */
export const TOP_DIVISION = 1;

export interface DivisionInfo {
  /** numéro interne, 10 → 1 */
  number: number;
  /** nom complet : « Gorille d'argent » */
  name: string;
  /** espèce de l'emblème */
  athleteId: string;
  tier: DivisionTier;
}

/** Une division : son nom en français et en anglais, relu dans la langue du joueur. */
function division(number: number, fr: string, en: string, athleteId: string, tier: DivisionTier): DivisionInfo {
  return {
    number,
    get name() {
      return tr(fr, en);
    },
    athleteId,
    tier,
  };
}

const DIVISIONS: DivisionInfo[] = [
  division(14, 'Hérisson de bronze', 'Bronze Hedgehog', 'herisson', 'bronze'),
  division(13, 'Renard de bronze', 'Bronze Fox', 'renard-roux', 'bronze'),
  division(12, 'Loup d’argent', 'Silver Wolf', 'loup', 'argent'),
  division(11, 'Gorille d’argent', 'Silver Gorilla', 'gorille', 'argent'),
  division(10, 'Guépard d’or', 'Gold Cheetah', 'guepard', 'or'),
  division(9, 'Aigle d’or', 'Gold Eagle', 'aigle-royal', 'or'),
  division(8, 'Ours de platine', 'Platinum Bear', 'ours-polaire', 'platine'),
  division(7, 'Orque de platine', 'Platinum Orca', 'orque', 'platine'),
  division(6, 'Tigre de diamant', 'Diamond Tiger', 'tigre', 'diamant'),
  division(5, 'Requin de diamant', 'Diamond Shark', 'requin-blanc', 'diamant'),
  division(4, 'Éléphant de rubis', 'Ruby Elephant', 'elephant', 'rubis'),
  division(3, 'Crocodile de rubis', 'Ruby Crocodile', 'crocodile-du-nil', 'rubis'),
  division(2, 'Lion légendaire', 'Legendary Lion', 'lion', 'legende'),
  division(1, 'Baleine bleue mythique', 'Mythic Blue Whale', 'baleine-bleue', 'mythique'),
];

/** Les numéros des divisions, de la plus basse à l'élite (14 → 1). */
export const DIVISION_NUMBERS = DIVISIONS.map((d) => d.number);

export const TIER_NAMES: Record<DivisionTier, string> = {
  bronze: 'Bronze',
  get argent() {
    return tr('Argent', 'Silver');
  },
  get or() {
    return tr('Or', 'Gold');
  },
  get platine() {
    return tr('Platine', 'Platinum');
  },
  get diamant() {
    return tr('Diamant', 'Diamond');
  },
  get rubis() {
    return tr('Rubis', 'Ruby');
  },
  get legende() {
    return tr('Légende', 'Legend');
  },
  get mythique() {
    return tr('Mythique', 'Mythic');
  },
};

/** La division d'après son numéro (14 = la plus basse, 1 = l'élite). */
export function divisionInfo(number: number): DivisionInfo {
  return DIVISIONS.find((d) => d.number === number) ?? DIVISIONS[0];
}

/** « division Gorille d'argent » */
export function divisionName(number: number): string {
  return divisionInfo(number).name;
}
