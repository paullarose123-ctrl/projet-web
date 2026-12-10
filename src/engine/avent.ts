import { FREE_ODDS, FREE_PACK_HIVER, SHOP_PACKS, sportPack, type PackDef } from './packs';
import type { BaseRarityId, SportId } from './types';
import { earlyAccess } from './series';
import { tr } from '../i18n';

// Calendrier de l'Avent, sur l'accueil du 1er au 24 décembre (heure du joueur) : une case par jour, chacune avec son
// cadeau. Seule la case du jour s'ouvre : une case oubliée reste fermée. Les cadeaux montent jusqu'au réveillon :
// crédits, boosters gratuits, énergie de la pioche miracle, packs de la boutique (ouverts aussitôt), cartes de
// l'Hiver garanties, et le Pack Icônes le 24.

export const AVENT_DAYS = 24;

export type AventReward =
  | { kind: 'credits'; amount: number }
  /** boosters gratuits ajoutés à la réserve (au-delà de la limite : des crédits) */
  | { kind: 'boosters'; count: number }
  /** la jauge de la pioche miracle remplie */
  | { kind: 'energie' }
  /** un pack ouvert aussitôt */
  | { kind: 'pack'; pack: PackDef };

export interface AventDay {
  day: number;
  /** le cadeau, en toutes lettres */
  title: string;
  /** le cadeau en quelques mots, dans la case ouverte (sinon tiré du cadeau lui-même) */
  short?: string;
  /** un mot de la fête du jour */
  note?: string;
  reward: AventReward;
}

/** Cases ouvertes cette année (une partie qui date d'une autre année repart d'un calendrier fermé). */
export interface AventState {
  year: number;
  opened: number[];
}

export const EMPTY_AVENT: AventState = { year: 0, opened: [] };

/** Énergie déjà pleine le jour où le calendrier la remplit : ces crédits à la place. */
export const AVENT_ENERGY_CREDITS = 3_000;

const shop = (id: string): AventReward => ({ kind: 'pack', pack: SHOP_PACKS.find((pack) => pack.id === id)! });
const family = (sport: SportId): AventReward => ({ kind: 'pack', pack: sportPack(sport) });

/** Une carte de l'Hiver garantie : un « pack » d'une seule carte, de la rareté promise (ou une Prime). */
function hiverCard(id: string, min: BaseRarityId, prime = false): AventReward {
  return {
    kind: 'pack',
    pack: {
      id: `avent-${id}`,
      get name() {
        return tr('Cadeau de l’Avent', 'Advent gift');
      },
      get tagline() {
        return tr('Une carte de l’Hiver garantie', 'A guaranteed Winter card');
      },
      price: 0,
      size: 1,
      odds: FREE_ODDS,
      primeChance: 0,
      guaranteed: prime ? { min, prime: true } : { min, odds: { [min]: 1 } },
      serie: 3,
      tone: 'hiver',
    },
  };
}

/** Une case : le cadeau en toutes lettres (et sa note, son titre court), en français et en anglais. */
function gift(day: number, title: [string, string], reward: AventReward, more: { note?: [string, string]; short?: [string, string] } = {}): AventDay {
  return {
    day,
    reward,
    get title() {
      return tr(...title);
    },
    get note() {
      return more.note && tr(...more.note);
    },
    get short() {
      return more.short && tr(...more.short);
    },
  };
}

export const AVENT: AventDay[] = [
  gift(1, ['Un booster de l’Hiver', 'A Winter booster'], { kind: 'pack', pack: FREE_PACK_HIVER }, {
    short: ['Booster de l’Hiver', 'Winter booster'],
    note: ['La Série 3 · Hiver sort aujourd’hui', 'Series 3 · Winter comes out today'],
  }),
  gift(2, ['2 500 crédits', '2,500 credits'], { kind: 'credits', amount: 2_500 }),
  gift(3, ['Un Pack Pro', 'A Pro Pack'], shop('pro')),
  gift(4, ['2 boosters gratuits', '2 free boosters'], { kind: 'boosters', count: 2 }),
  gift(5, ['L’énergie miracle au maximum', 'Miracle energy at maximum'], { kind: 'energie' }),
  gift(6, ['Un Pack Élite', 'An Elite Pack'], shop('elite'), { note: ['C’est la Saint-Nicolas', 'It is Saint Nicholas Day'] }),
  gift(7, ['5 000 crédits', '5,000 credits'], { kind: 'credits', amount: 5_000 }),
  gift(8, ['Une Épique de l’Hiver', 'A Winter Epic'], hiverCard('epique', 'epique')),
  gift(9, ['Un Pack Ongulés', 'An Ungulates Pack'], family('ongules'), { note: ['La famille des rennes', 'The reindeer family'] }),
  gift(10, ['3 boosters gratuits', '3 free boosters'], { kind: 'boosters', count: 3 }),
  gift(11, ['Un Pack Ours', 'A Bears Pack'], family('ours'), { note: ['La famille de l’ours polaire', 'The polar bear family'] }),
  gift(12, ['8 000 crédits', '8,000 credits'], { kind: 'credits', amount: 8_000 }),
  gift(13, ['Une Légendaire de l’Hiver', 'A Winter Legendary'], hiverCard('legendaire', 'legendaire'), {
    note: ['La Sainte-Lucie, fête de la lumière', 'Saint Lucy’s Day, the festival of light'],
  }),
  gift(14, ['Un Pack Oiseaux', 'A Birds Pack'], family('oiseaux'), { note: ['La famille du rouge-gorge', 'The robin family'] }),
  gift(15, ['12 000 crédits', '12,000 credits'], { kind: 'credits', amount: 12_000 }),
  gift(16, ['5 boosters gratuits', '5 free boosters'], { kind: 'boosters', count: 5 }),
  gift(17, ['Un Pack Légende', 'A Legend Pack'], shop('legende')),
  gift(18, ['20 000 crédits', '20,000 credits'], { kind: 'credits', amount: 20_000 }),
  gift(19, ['Un Pack Mammifères marins', 'A Marine Mammals Pack'], family('marins'), { note: ['Phoques, morses et bélugas', 'Seals, walruses and belugas'] }),
  gift(20, ['Une Prime de l’Hiver', 'A Winter Prime'], hiverCard('prime', 'rare', true), { note: ['Un animal célèbre', 'A famous animal'] }),
  gift(21, ['30 000 crédits', '30,000 credits'], { kind: 'credits', amount: 30_000 }, {
    note: ['Le solstice d’hiver, la plus longue nuit', 'The winter solstice, the longest night'],
  }),
  gift(22, ['Un Pack Prime', 'A Prime Pack'], shop('prime')),
  gift(23, ['50 000 crédits', '50,000 credits'], { kind: 'credits', amount: 50_000 }),
  gift(24, ['Un Pack Icônes', 'An Icons Pack'], shop('icones'), { note: ['Le grand cadeau du réveillon', 'The big Christmas Eve gift'] }),
];

/** Place des cases dans le calendrier, mélangées comme sur un vrai calendrier de l'Avent. */
export const AVENT_LAYOUT = [13, 2, 20, 7, 24, 16, 9, 1, 18, 11, 5, 22, 3, 15, 8, 21, 12, 6, 17, 10, 23, 4, 19, 14];

/** Aperçu, dans la version de développement et sur la page d'aperçu seulement : `?avent=5` se place au 5 décembre. */
function preview(): number | null {
  if (!earlyAccess() || typeof location === 'undefined') return null;
  const day = Number(new URLSearchParams(location.search).get('avent'));
  return Number.isInteger(day) && day >= 1 && day <= AVENT_DAYS ? day : null;
}

/** La case du jour (1 à 24, heure du joueur), ou null hors de l'Avent. */
export function aventDay(now: number = Date.now()): number | null {
  const forced = preview();
  if (forced) return forced;
  const date = new Date(now);
  return date.getMonth() === 11 && date.getDate() <= AVENT_DAYS ? date.getDate() : null;
}

/** Les cases ouvertes cette année. */
export function aventOpened(state: AventState | undefined, now: number = Date.now()): number[] {
  return state && state.year === new Date(now).getFullYear() ? state.opened : [];
}

/** La case `day` peut-elle s'ouvrir maintenant ? (c'est la case du jour, pas encore ouverte) */
export function canOpenAvent(state: AventState | undefined, day: number, now: number = Date.now()): boolean {
  return aventDay(now) === day && !aventOpened(state, now).includes(day);
}

/** Note la case `day` ouverte. */
export function markAvent(state: AventState | undefined, day: number, now: number = Date.now()): AventState {
  return { year: new Date(now).getFullYear(), opened: [...aventOpened(state, now), day] };
}
