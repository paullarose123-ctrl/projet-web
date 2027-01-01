import type { Athlete } from './types';
import { ATHLETES } from '../data/athletes';
import { tr } from '../i18n';

// Les séries de cartes. La première rassemble les animaux du monde ; les suivantes partent chacune à la découverte
// d'un pays, une par mois. Une série sort à minuit (heure du joueur) le jour de sa sortie : avant, ses cartes ne
// sortent d'aucun booster, ne passent pas au marché, ne figurent ni dans l'album ni dans les duels.
// En développement, dans la version de test et dans la page d'aperçu du site (/apercu/), toutes les séries sont
// ouvertes, pour les essayer avant leur sortie.

export interface SerieDef {
  number: number;
  name: string;
  /** pays de la série (les séries de pays) */
  country?: string;
  /** nom du pays dans sa langue, sur les boosters et les dos de cartes (« México ») */
  local?: string;
  /** jour de sortie, à minuit heure du joueur */
  release: Date;
  /**
   * false tant que la série n'a pas ses cartes : elle est annoncée (compte à rebours, booster, dos des cartes) mais ne
   * sort pas, même à sa date ou dans la page d'aperçu (elle serait vide)
   */
  ready?: boolean;
  /** la phrase de son annonce sur l'accueil */
  teaser?: string;
}

// (noms et annonces en getters : ils suivent la langue du joueur)
export const SERIES_LIST: SerieDef[] = [
  {
    number: 1,
    get name() {
      return tr('Animaux du monde', 'Animals of the World');
    },
    release: new Date(2026, 0, 1),
  },
  {
    number: 2,
    get name() {
      return tr('Mexique', 'Mexico');
    },
    country: 'MX',
    local: 'México',
    release: new Date(2026, 10, 1),
  },
  {
    number: 3,
    get name() {
      return tr('Hiver', 'Winter');
    },
    release: new Date(2026, 11, 1),
    get teaser() {
      return tr(
        'Après le Mexique, cap sur le grand froid : les animaux qui vivent dans la neige et sur la glace, de l’ours polaire au harfang des neiges.',
        'After Mexico, off to the deep cold: the animals that live on snow and ice, from the polar bear to the snowy owl.',
      );
    },
  },
  {
    number: 4,
    get name() {
      return tr('Photographes', 'Photographers');
    },
    // le 1er janvier 2027 à 8 h, heure de Paris (7 h UTC), pour tous les joueurs
    release: new Date(Date.UTC(2027, 0, 1, 7)),
    get teaser() {
      return tr(
        'Des cartes illustrées par des photographes animaliers de la communauté : chaque carte porte le nom de celui ou celle qui a pris la photo.',
        'Cards illustrated by wildlife photographers from the community: each card bears the name of the person who took the photo.',
      );
    },
  },
];

/**
 * Séries à part : leurs cartes ne sortent que de leur propre booster, jamais des packs de la boutique (la Série 4 n'a
 * pas de raretés : un sachet de 3 photos tirées au hasard).
 */
export function isSerieAPart(number: number): boolean {
  return number === 4;
}

/** Version de développement, de test ou d'aperçu : les séries à venir sont déjà ouvertes. */
let EARLY = import.meta.env.DEV || import.meta.env.MODE === 'single' || import.meta.env.MODE === 'apercu';

/** Version de développement, de test ou d'aperçu ? (les nouveautés y arrivent en premier) */
export function earlyAccess(): boolean {
  return EARLY;
}

/** Pour les tests : se placer comme sur le site public, où les séries sortent à leur date. */
export function setEarlyAccessForTesting(on: boolean): void {
  EARLY = on;
  releasedCache = null;
}

export function serieOf(athlete: Athlete): number {
  return athlete.serie ?? 1;
}

export function serieDef(number: number): SerieDef {
  return SERIES_LIST.find((s) => s.number === number) ?? SERIES_LIST[0];
}

/** La série est-elle sortie ? */
export function isReleased(number: number, now: number = Date.now()): boolean {
  const def = serieDef(number);
  if (def.number === number && def.ready === false) return false;
  if (EARLY) return true;
  return now >= def.release.getTime();
}

/** Séries sorties, de la première à la plus récente. */
export function releasedSeries(now: number = Date.now()): SerieDef[] {
  return SERIES_LIST.filter((s) => isReleased(s.number, now));
}

/** La série la plus récente : celle du booster gratuit. */
export function currentSerie(now: number = Date.now()): SerieDef {
  const out = releasedSeries(now);
  return out[out.length - 1] ?? SERIES_LIST[0];
}

/** La prochaine série annoncée (aucune si la dernière connue est déjà sortie). */
export function nextSerie(now: number = Date.now()): SerieDef | undefined {
  return SERIES_LIST.find((s) => !isReleased(s.number, now));
}

/** Cartes d'une série. */
export function cardsOfSerie(number: number): Athlete[] {
  return ATHLETES.filter((athlete) => serieOf(athlete) === number);
}

let releasedCache: { count: number; athletes: Athlete[] } | null = null;

/** Cartes des séries déjà sorties (le marché, les duels, l'album et la carte du monde ne montrent qu'elles). */
export function releasedAthletes(now: number = Date.now()): Athlete[] {
  const count = releasedSeries(now).length;
  if (releasedCache?.count !== count) {
    releasedCache = { count, athletes: ATHLETES.filter((athlete) => isReleased(serieOf(athlete), now)) };
  }
  return releasedCache.athletes;
}

/** La carte est-elle déjà sortie ? */
export function isCardReleased(athlete: Athlete, now: number = Date.now()): boolean {
  return isReleased(serieOf(athlete), now);
}
