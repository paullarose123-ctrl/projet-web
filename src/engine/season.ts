// Saisons du jeu : un décor et des musiques de fête, aux mêmes dates chaque année (heure du joueur).
// Halloween, du 20 au 31 octobre : citrouilles, toiles d'araignée et cempasúchil dans l'interface, et la radio passe
// ses trois morceaux d'Halloween.
// Le Jour des morts (1er–7 novembre 2026 : calaveras, bougies, pan de muerto, monarques, musique mexicaine) est retiré :
// ses décors ne reviennent plus, mais ses couleurs (rose, turquoise, nuit indigo et magenta) sont restées celles du jeu
// en dehors des fêtes (voir App.tsx).
// Noël, du 1er décembre au 1er janvier à 8 h, heure de Paris (avec la Série 3 · Hiver) : la neige tombe, une guirlande lumineuse sous la barre
// du haut, des sapins décorés et des cadeaux dans les coins, des boules de Noël et du houx dans le ciel des en-têtes,
// et le calendrier de l'Avent sur l'accueil du 1er au 24 décembre (voir engine/avent.ts).

import { earlyAccess } from './series';

export type Season = 'halloween' | 'muertos' | 'noel';

/**
 * Aperçu d'une fête avant sa date, dans la version de développement et sur la page d'aperçu seulement
 * (`?saison=noel` ou `?saison=halloween` dans l'adresse) ; jamais sur le site public.
 */
function preview(): Season | null {
  if (!earlyAccess() || typeof location === 'undefined') return null;
  const value = new URLSearchParams(location.search).get('saison');
  return value === 'noel' || value === 'halloween' ? value : null;
}

/** La fête en cours, ou null hors saison. */
export function seasonAt(now: number = Date.now()): Season | null {
  const forced = preview();
  if (forced) return forced;
  if (fondPreview()) return null;
  const date = new Date(now);
  const month = date.getMonth();
  const day = date.getDate();
  if (month === 9 && day >= 20) return 'halloween';
  if (month === 11) return 'noel';
  // le 1er janvier, Noël s'arrête à 8 h, heure de Paris (le 31 décembre ailleurs, il dure jusqu'à minuit)
  if (month === 0 && day === 1 && now < finDeLHiver(date.getFullYear())) return 'noel';
  return null;
}

/**
 * Fin de l'hiver dans le décor : le 1er janvier à 8 h, heure de Paris (7 h UTC). La première fois, le 1er janvier 2027,
 * avec la sortie de la Série 4 · Photographes : la neige s'arrête, et le fond de l'hiver laisse la place au nouveau fond
 * du jeu (voir fondAt).
 */
function finDeLHiver(year: number): number {
  return Date.UTC(year, 0, 1, 7, 0, 0);
}

export const HIVER_FIN = finDeLHiver(2027);

/** Les fonds du jeu hors des fêtes (propositions de la nouvelle direction artistique). */
export type Fond = 'heure-doree' | 'sous-bois' | 'aube';

export const FONDS: Fond[] = ['heure-doree', 'sous-bois', 'aube'];

/** Le fond retenu pour l'après-hiver. */
export const FOND_PAR_DEFAUT: Fond = 'heure-doree';

/**
 * Aperçu d'un fond (`?fond=heure-doree`, `?fond=sous-bois`, `?fond=aube` dans l'adresse), dans la version de
 * développement et sur la page d'aperçu seulement : le fond s'affiche tout de suite, sans attendre la fin de l'hiver.
 */
function fondPreview(): Fond | null {
  if (!earlyAccess() || typeof location === 'undefined') return null;
  const value = new URLSearchParams(location.search).get('fond') as Fond | null;
  return value && FONDS.includes(value) ? value : null;
}

/**
 * Le fond du jeu hors des fêtes : le nouveau fond à partir de la fin de l'hiver, null avant (l'ancien décor
 * rose et turquoise de l'automne).
 */
export function fondAt(now: number = Date.now()): Fond | null {
  const forced = fondPreview();
  if (forced) return forced;
  return now >= HIVER_FIN ? FOND_PAR_DEFAUT : null;
}

/** Est-ce la saison d'Halloween ? */
export function isHalloween(now: number = Date.now()): boolean {
  return seasonAt(now) === 'halloween';
}
