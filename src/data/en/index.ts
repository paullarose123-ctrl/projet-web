import type { Athlete } from '../../engine/types';
import { tr } from '../../i18n';
import type { CardEn } from './types';
import { CARDS_EN_1 } from './cards1';
import { CARDS_EN_2 } from './cards2';
import { CARDS_EN_3 } from './cards3';
import { CARDS_EN_4 } from './cards4';
import { CARDS_EN_5 } from './cards5';
import { CARDS_EN_6 } from './cards6';
import { CARDS_EN_7 } from './cards7';
import { CARDS_EN_8 } from './cards8';
import { CARDS_EN_9 } from './cards9';
import { CARDS_EN_10 } from './cards10';
import { ESPECE_PHOTO } from '../photographes.ts';
import { ROLES_EN_1 } from './roles1';
import { ROLES_EN_2 } from './roles2';

// Les cartes en anglais : nom, anecdote, surnom, histoire de la Prime, milieu de vie, superficie et protection des
// Habitats. Le texte français reste la référence : la logique du jeu (questions du duel, enclos de la Réserve, dessins
// des animaux) lit toujours le français, par lastFr et roleFr.

export const CARDS_EN: Record<string, CardEn> = {
  ...CARDS_EN_1,
  ...CARDS_EN_2,
  ...CARDS_EN_3,
  ...CARDS_EN_4,
  ...CARDS_EN_5,
  ...CARDS_EN_6,
  ...CARDS_EN_7,
  ...CARDS_EN_8,
  ...CARDS_EN_9,
  ...CARDS_EN_10,
};
// les cartes de la Série 4 qui reprennent une espèce du jeu : son nom et, si elles la gardent, son anecdote
for (const [id, espece] of Object.entries(ESPECE_PHOTO)) CARDS_EN[id] = { ...CARDS_EN[espece], ...CARDS_EN[id] };

export const ROLES_EN: Record<string, string> = { ...ROLES_EN_1, ...ROLES_EN_2 };

/** Un texte relu dans la langue du joueur : le français, ou l'anglais quand il existe. */
function both(card: object, key: string, fr: string | undefined, en: string | undefined): void {
  if (fr === undefined) return;
  Object.defineProperty(card, key, { get: () => (en ? tr(fr, en) : fr), enumerable: true, configurable: true });
}

/**
 * Rend une carte bilingue : ses textes deviennent des getters relus dans la langue du joueur, et ses textes français
 * restent lisibles par lastFr et roleFr.
 */
export function localize(card: Athlete): Athlete {
  const en = CARDS_EN[card.id];
  Object.defineProperty(card, 'lastFr', { value: card.last, enumerable: false });
  Object.defineProperty(card, 'roleFr', { value: card.role, enumerable: false });
  both(card, 'role', card.role, en?.r ?? ROLES_EN[card.role]);
  if (!en) return card;
  both(card, 'last', card.last, en.n);
  both(card, 'fact', card.fact, en.f);
  both(card, 'nick', card.nick, en.k);
  if (card.prime) {
    const prime = { ...card.prime };
    both(prime, 'note', card.prime.note, en.p);
    card.prime = prime;
  }
  if (card.habitat) {
    const habitat = { ...card.habitat };
    both(habitat, 'superficie', card.habitat.superficie, en.s);
    both(habitat, 'protection', card.habitat.protection, en.o);
    card.habitat = habitat;
  }
  return card;
}
