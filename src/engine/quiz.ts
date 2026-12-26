import { QUIZ, type QuizQuestion } from '../data/quiz';
import { ACTUS, type Actu } from '../data/actus';
import { hashString, mulberry32 } from './random';

// Question du jour : chaque jour (à minuit, heure du joueur), une question tirée de la banque (data/quiz.ts), la même
// pour tous. Une seule réponse : juste, un pack de la boutique qui s'ouvre aussitôt (Découverte en semaine, Pro le
// samedi, Élite le dimanche) ; fausse, quelques crédits. Sept bonnes réponses d'affilée (sur des jours qui se suivent)
// ouvrent un pack de plus, puis la série repart.
// Actu du jour : celle du jour dans data/actus.ts, ou la plus récente déjà passée.

/** Crédits de consolation pour une mauvaise réponse. */
export const QUIZ_CONSOLATION = 50;
/** Longueur de la série qui rapporte un booster de plus. */
export const QUIZ_STREAK = 7;

export interface QuizState {
  /** jour de la dernière réponse (AAAA-MM-JJ) */
  day: string;
  /** réponse donnée ce jour-là : sa place dans la liste de la banque (0 = la bonne) */
  picked: number | null;
  /** bonnes réponses d'affilée, jusqu'au dernier jour juste */
  streak: number;
  /** dernier jour de bonne réponse */
  lastRight: string;
}

export const EMPTY_QUIZ: QuizState = { day: '', picked: null, streak: 0, lastRight: '' };

/** Numéro du jour (jours depuis le 1er janvier 2026). */
export function dayNumber(day: string): number {
  const [y, m, d] = day.split('-').map(Number);
  return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(2026, 0, 1)) / 86_400_000);
}

/** La veille d'un jour (AAAA-MM-JJ). */
export function previousDay(day: string): string {
  const [y, m, d] = day.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d - 1));
  return date.toISOString().slice(0, 10);
}

// l'ordre de passage des questions : mélangé une fois pour toutes (une question ajoutée prend sa place sans tout bouger)
const ORDER = [...QUIZ].sort((a, b) => hashString(`quiz ${a.id}`) - hashString(`quiz ${b.id}`));
// le premier jour (26 décembre 2026), le cri du renard, la question de la maquette
const START = Math.max(0, ORDER.findIndex((q) => q.id === 'renard-cri')) - 359;

export interface DailyQuestion {
  question: QuizQuestion;
  /** ordre d'affichage des réponses : places dans la liste de la banque */
  order: number[];
}

/** La question d'un jour et l'ordre de ses réponses. */
export function questionOf(day: string): DailyQuestion {
  const n = dayNumber(day);
  const question = ORDER[((((n + START) % ORDER.length) + ORDER.length) % ORDER.length)];
  const rng = mulberry32(hashString(`quiz ${day}`));
  const order = question.choices.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return { question, order };
}

/** La série en cours (0 si le joueur a sauté un jour). */
export function currentStreak(state: QuizState, today: string): number {
  if (state.lastRight !== today && state.lastRight !== previousDay(today)) return 0;
  return state.streak;
}

/** Réponse du jour (ignorée si le joueur a déjà répondu aujourd'hui). */
export function answerQuiz(state: QuizState, today: string, choice: number): { state: QuizState; right: boolean; bonus: boolean } | null {
  if (state.day === today && state.picked !== null) return null;
  const right = choice === 0;
  if (!right) return { state: { ...state, day: today, picked: choice, streak: 0 }, right, bonus: false };
  const before = currentStreak(state, today);
  // une série complète repart de zéro
  const streak = (before >= QUIZ_STREAK ? 0 : before) + 1;
  return { state: { day: today, picked: choice, streak, lastRight: today }, right, bonus: streak === QUIZ_STREAK };
}

/** L'actu d'un jour : celle de ce jour, sinon la plus récente déjà passée. */
export function actuOf(day: string): Actu | undefined {
  let best: Actu | undefined;
  for (const actu of ACTUS) if (actu.date <= day && (!best || actu.date > best.date)) best = actu;
  return best;
}

/** Le pack de la boutique gagné ce jour-là : Découverte du lundi au vendredi, Pro le samedi, Élite le dimanche. */
export function quizPackOf(day: string): 'decouverte' | 'pro' | 'elite' {
  const [y, m, d] = day.split('-').map(Number);
  const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return weekday === 0 ? 'elite' : weekday === 6 ? 'pro' : 'decouverte';
}
