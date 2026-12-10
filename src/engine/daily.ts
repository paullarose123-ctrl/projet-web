import { hashString, mulberry32, pick, type Rng } from './random';
import { tr } from '../i18n';

// Objectifs du jour : chaque jour (à minuit, heure du joueur), trois défis tirés au sort, un par catégorie : ouvrir
// des boosters, enrichir sa collection, jouer en duel. Le tirage ne dépend que de la date : tous les joueurs ont les
// mêmes défis le même jour. Chacun rapporte des crédits, et les trois réussis débloquent un bonus.

/** Ce que l'on compte pendant la journée (remis à zéro à minuit). */
export interface DailyCounts {
  /** boosters et packs ouverts */
  packs: number;
  /** espèces jamais obtenues avant */
  newSpecies: number;
  /** cartes Rares ou mieux (Prime et Icônes comprises) */
  rare: number;
  /** cartes de la Série 2 · Mexique */
  mexique: number;
  /** cartes de la Série 3 · Hiver */
  hiver: number;
  /** cartes vendues au comptoir */
  quickSold: number;
  /** duels joués */
  played: number;
  /** duels gagnés */
  won: number;
}

export interface DailyState {
  /** jour de ces compteurs (AAAA-MM-JJ, heure du joueur) */
  day: string;
  counts: DailyCounts;
  /** objectifs du jour dont la récompense a été récupérée */
  claimed: string[];
  /** bonus des trois objectifs récupéré */
  bonus: boolean;
}

export interface DailyObjective {
  id: string;
  title: string;
  /** compteur suivi, et nombre à atteindre */
  count: keyof DailyCounts;
  goal: number;
  reward: number;
}

/** Récompense quand les trois objectifs du jour sont récupérés. */
export const DAILY_BONUS = 3_000;

/** Un objectif du jour : son titre en français et en anglais, relu dans la langue du joueur. */
function daily(id: string, fr: string, en: string, count: DailyObjective['count'], goal: number, reward: number): DailyObjective {
  return {
    id,
    get title() {
      return tr(fr, en);
    },
    count,
    goal,
    reward,
  };
}

const BOOSTERS: DailyObjective[] = [
  daily('packs-2', 'Ouvrir 2 boosters', 'Open 2 boosters', 'packs', 2, 600),
  daily('packs-3', 'Ouvrir 3 boosters', 'Open 3 boosters', 'packs', 3, 900),
  daily('packs-5', 'Ouvrir 5 boosters', 'Open 5 boosters', 'packs', 5, 1_500),
];

const COLLECTION: DailyObjective[] = [
  daily('new-2', 'Trouver 2 nouvelles espèces', 'Find 2 new species', 'newSpecies', 2, 800),
  daily('new-4', 'Trouver 4 nouvelles espèces', 'Find 4 new species', 'newSpecies', 4, 1_400),
  daily('rare-1', 'Obtenir une carte Rare ou mieux', 'Get a Rare card or better', 'rare', 1, 1_000),
  daily('sell-3', 'Vendre 3 cartes au comptoir', 'Sell 3 cards at the counter', 'quickSold', 3, 600),
];

/** Seulement une fois la Série 2 sortie. */
const MEXIQUE: DailyObjective = daily('mexique-5', 'Obtenir 5 cartes du Mexique', 'Get 5 cards from Mexico', 'mexique', 5, 900);

/** Seulement une fois la Série 3 sortie. */
const HIVER: DailyObjective = daily('hiver-5', 'Obtenir 5 cartes de l’Hiver', 'Get 5 Winter cards', 'hiver', 5, 900);

const DUELS: DailyObjective[] = [
  daily('play-2', 'Jouer 2 duels', 'Play 2 duels', 'played', 2, 700),
  daily('win-1', 'Gagner un duel', 'Win a duel', 'won', 1, 900),
  daily('win-2', 'Gagner 2 duels', 'Win 2 duels', 'won', 2, 1_600),
];

export const ALL_DAILY: DailyObjective[] = [...BOOSTERS, ...COLLECTION, MEXIQUE, HIVER, ...DUELS];

/** Le jour d'une date, à l'heure du joueur (AAAA-MM-JJ). */
export function dayKey(now: number): string {
  const d = new Date(now);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Minuit suivant, à l'heure du joueur : l'heure des prochains objectifs. */
export function nextMidnight(now: number): number {
  const d = new Date(now);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime();
}

/** Semaine de lancement de l'Hiver : chaque jour, l'objectif de collection est d'obtenir des cartes de l'Hiver. */
const HIVER_LAUNCH = ['2026-12-01', '2026-12-07'];

/** Les trois objectifs d'un jour : un booster, un de collection, un de duel (cartes d'une série : une fois sortie). */
export function dailyObjectives(day: string, mexiqueOut = true, hiverOut = false): DailyObjective[] {
  const rng: Rng = mulberry32(hashString(`objectifs ${day}`));
  const collection = [...COLLECTION, ...(mexiqueOut ? [MEXIQUE] : []), ...(hiverOut ? [HIVER] : [])];
  const booster = pick(rng, BOOSTERS);
  const drawn = pick(rng, collection);
  const launch = hiverOut && day >= HIVER_LAUNCH[0] && day <= HIVER_LAUNCH[1];
  return [booster, launch ? HIVER : drawn, pick(rng, DUELS)];
}

export function emptyDaily(day: string): DailyState {
  return { day, counts: { packs: 0, newSpecies: 0, rare: 0, mexique: 0, hiver: 0, quickSold: 0, played: 0, won: 0 }, claimed: [], bonus: false };
}

/** L'état du jour : celui enregistré s'il est d'aujourd'hui, sinon une journée neuve. */
export function dailyFor(daily: DailyState | undefined, now: number): DailyState {
  const day = dayKey(now);
  return daily && daily.day === day ? daily : emptyDaily(day);
}

/** Progression d'un objectif : [fait, à faire]. */
export function dailyProgress(objective: DailyObjective, daily: DailyState): [number, number] {
  // ?? 0 : un compteur ajouté depuis (journée enregistrée avant la mise à jour)
  return [Math.min(objective.goal, daily.counts[objective.count] ?? 0), objective.goal];
}

export function isDailyDone(objective: DailyObjective, daily: DailyState): boolean {
  return (daily.counts[objective.count] ?? 0) >= objective.goal;
}
