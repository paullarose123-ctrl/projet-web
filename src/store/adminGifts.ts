import { useGame } from './game';
import { ANIMEES } from '../data/animees';
import { ATHLETES_BY_ID } from '../data/athletes';

// Cadeaux des comptes administrateurs (table admins de supabase/schema.sql) : le serveur ne renvoie les compteurs de
// présence qu'à eux ; dès qu'il les reconnaît, leur partie reçoit une fois chacune des cartes ci-dessous (retenues dans
// onlineDone, comme les autres cadeaux en ligne), puis la sauvegarde du compte les garde.

/** Les cinq cartes Animées de la Série 1. */
const GIFTS = Object.keys(ANIMEES).map((athleteId) => ({ key: `admin:animee:${athleteId}`, athleteId }));

function give(): void {
  const game = useGame.getState();
  for (const { key, athleteId } of GIFTS) {
    const athlete = ATHLETES_BY_ID[athleteId];
    if (athlete) game.receiveOnce(key, { athleteId, variant: 'anime' }, `Cadeau d’administrateur : ${athlete.last} en version Animée`);
  }
}

/** Donne les cadeaux d'administrateur qui manquent, une fois la partie chargée. */
export function giveAdminGifts(): void {
  if (useGame.persist.hasHydrated()) give();
  else {
    const stop = useGame.persist.onFinishHydration(() => {
      stop();
      give();
    });
  }
}
