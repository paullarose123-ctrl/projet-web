import { create } from 'zustand';
import { pingPresence, type TodayPlayer } from '../account/presence';
import { freshSession } from './account';
import { giveAdminGifts } from './adminGifts';

// Compteurs de joueurs : en ligne maintenant, et passés aujourd'hui (visibles des seuls administrateurs). Tant que le jeu est affiché, il envoie un
// signal toutes les minutes ; quand l'onglet passe en arrière-plan ou se ferme, un dernier signal le retire des
// joueurs en ligne (sinon il en sort tout seul 2 min 30 après son dernier signal).

export const PRESENCE_EVERY = 60_000;

interface PresenceState {
  /** null tant que le serveur n'a pas répondu (le compteur reste caché) */
  online: number | null;
  today: number | null;
  /** comptes créés : en tout, depuis minuit, sur 7 jours (null : inconnu) */
  accounts: number | null;
  accountsToday: number | null;
  accountsWeek: number | null;
  /** pseudos des joueurs en ligne connectés à leur compte (null : inconnu) et nombre de joueurs en ligne sans compte */
  players: string[] | null;
  guests: number | null;
  /** joueurs avec compte venus depuis minuit, ceux en ligne d'abord (null : inconnu), et nombre de joueurs du jour sans compte */
  playersToday: TodayPlayer[] | null;
  guestsToday: number | null;
}

const EMPTY: PresenceState = { online: null, today: null, accounts: null, accountsToday: null, accountsWeek: null, players: null, guests: null, playersToday: null, guestsToday: null };

export const usePresence = create<PresenceState>()(() => EMPTY);

/** Lance les signaux de présence ; renvoie de quoi les arrêter. */
export function startPresence(): () => void {
  let timer: number | undefined;
  // dernier état envoyé : on ne signale pas deux fois de suite un départ
  let sent: 'online' | 'away' | null = null;

  const ping = async (online: boolean) => {
    if (!online && sent === 'away') return;
    sent = online ? 'online' : 'away';
    if (!online) {
      void pingPresence(false);
      return;
    }
    // connecté : le jeton du compte, pour que le serveur reconnaisse un administrateur
    let token: string | undefined;
    try {
      token = (await freshSession())?.accessToken;
    } catch {
      token = undefined;
    }
    // compteurs réservés aux administrateurs : null pour tous les autres, et le compteur reste caché
    const counts = await pingPresence(true, token);
    usePresence.setState({ ...EMPTY, ...(counts ?? {}) });
    // un administrateur (le seul à qui le serveur donne les compteurs) reçoit ses cadeaux, une fois chacun
    if (token && counts && counts.online != null) giveAdminGifts();
  };

  const onVisibility = () => {
    window.clearInterval(timer);
    if (document.visibilityState === 'visible') {
      void ping(true);
      timer = window.setInterval(() => void ping(true), PRESENCE_EVERY);
    } else {
      void ping(false);
    }
  };
  const onLeave = () => void ping(false);

  onVisibility();
  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('pagehide', onLeave);
  return () => {
    window.clearInterval(timer);
    document.removeEventListener('visibilitychange', onVisibility);
    window.removeEventListener('pagehide', onLeave);
  };
}
