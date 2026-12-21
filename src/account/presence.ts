import { accountsEnabled, call } from './supabase';

// Joueurs en ligne (table presence et fonction presence_ping de supabase/schema.sql), visibles des seuls administrateurs.
// Chaque navigateur reçoit un identifiant anonyme tiré au hasard, gardé dans le navigateur : le même joueur revenu
// dix fois dans la journée ne compte qu'une fois, qu'il ait un compte ou non. Rien d'autre n'est envoyé.

export interface PresenceCounts {
  /** visiteurs qui ont le jeu ouvert en ce moment */
  online: number;
  /** visiteurs passés au moins une fois depuis minuit (heure de Paris) */
  today: number;
  /** comptes créés : en tout, depuis minuit, sur 7 jours (absents tant que la base n'est pas à jour) */
  accounts?: number;
  accountsToday?: number;
  accountsWeek?: number;
  /** pseudos des joueurs en ligne connectés à leur compte, et nombre de joueurs en ligne sans compte (absents tant que la base n'est pas à jour) */
  players?: string[];
  guests?: number;
  /** joueurs avec compte venus depuis minuit (en ligne ou non), et nombre de joueurs du jour sans compte */
  playersToday?: TodayPlayer[];
  guestsToday?: number;
}

export interface TodayPlayer {
  pseudo: string;
  /** a le jeu ouvert en ce moment */
  online: boolean;
}

const VISITOR_KEY = 'animalcards-visiteur';
let memoryVisitor: string | null = null;

function randomId(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  // navigateurs sans randomUUID (page hors https) : un UUID v4 à la main
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/**
 * Ce navigateur compte-t-il comme un visiteur ? Ni un navigateur automatique, ni le jeu lancé en développement (npm run dev, tests et captures sur
 * ce poste) : chaque test ouvre un navigateur neuf, qui compterait comme un nouveau joueur du jour.
 */
function countsAsVisitor(): boolean {
  if (import.meta.env.DEV) return false;
  // navigateur piloté par un programme (vérifications automatiques du site en ligne) : pas un joueur
  if (navigator.webdriver) return false;
  const host = window.location.hostname;
  return host !== 'localhost' && host !== '127.0.0.1' && host !== '';
}

/** L'identifiant anonyme de ce navigateur (créé à la première visite). */
export function visitorId(): string {
  try {
    const saved = window.localStorage.getItem(VISITOR_KEY);
    if (saved) return saved;
    const id = randomId();
    window.localStorage.setItem(VISITOR_KEY, id);
    return id;
  } catch {
    // stockage indisponible (navigation privée, aperçu) : un identifiant le temps de la visite
    memoryVisitor ??= randomId();
    return memoryVisitor;
  }
}

/**
 * Signale que ce visiteur a le jeu ouvert (ou qu'il s'en va) et renvoie les compteurs, ou null s'il n'y a pas droit :
 * le serveur ne les donne qu'aux comptes administrateurs (table admins de supabase/schema.sql), reconnus à leur jeton.
 * Null aussi si le serveur ne répond pas.
 */
export async function pingPresence(online: boolean, token?: string): Promise<PresenceCounts | null> {
  if (!accountsEnabled() || !countsAsVisitor()) return null;
  try {
    const counts = await call<{
      online: number | null;
      today: number | null;
      accounts?: number;
      accountsToday?: number;
      accountsWeek?: number;
      players?: unknown;
      guests?: number;
      playersToday?: unknown;
      guestsToday?: number;
    }>('/rest/v1/rpc/presence_ping', {
      method: 'POST',
      body: { p_visitor: visitorId(), p_online: online },
      token,
      // le dernier signal part même si la page se ferme
      keepalive: !online,
    });
    if (!counts || typeof counts.online !== 'number' || typeof counts.today !== 'number') return null;
    const accounts =
      typeof counts.accounts === 'number'
        ? { accounts: counts.accounts, accountsToday: counts.accountsToday ?? 0, accountsWeek: counts.accountsWeek ?? 0 }
        : {};
    const players = Array.isArray(counts.players)
      ? { players: counts.players.filter((p): p is string => typeof p === 'string'), guests: counts.guests ?? 0 }
      : {};
    const today = Array.isArray(counts.playersToday)
      ? {
          playersToday: counts.playersToday
            .filter((p): p is TodayPlayer => !!p && typeof p === 'object' && typeof (p as TodayPlayer).pseudo === 'string')
            .map((p) => ({ pseudo: p.pseudo, online: p.online === true })),
          guestsToday: counts.guestsToday ?? 0,
        }
      : {};
    return { online: counts.online, today: counts.today, ...accounts, ...players, ...today };
  } catch {
    return null;
  }
}
