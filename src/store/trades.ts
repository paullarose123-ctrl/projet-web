import { create } from 'zustand';
import { AccountError } from '../account/supabase';
import { acceptTrade, cancelTrade, declineTrade, fetchTrades, proposeTrade, tradeDone, type Trade } from '../account/trades';
import { busyUids } from '../engine/reserve';
import { ATHLETES_BY_ID } from '../data/athletes';
import { tierOf } from '../engine/cards';
import type { CardFace, OwnedCard } from '../engine/types';
import { freshSession, useAccount } from './account';
import { useGame } from './game';
import { tr } from '../i18n';

// Échanges de cartes entre amis, de même rareté. La carte proposée quitte la réserve tant que l'échange attend ;
// elle revient si l'ami refuse ou si on annule. À l'acceptation, chacun reçoit la carte de l'autre.

export const MAX_PENDING_TRADES = 10;

/** Deux cartes peuvent s'échanger si leurs espèces ont la même rareté (les cartes Photographe entre elles). */
export function sameRarity(a: string, b: string): boolean {
  const x = ATHLETES_BY_ID[a];
  const y = ATHLETES_BY_ID[b];
  return !!x && !!y && tierOf(x) === tierOf(y);
}

/** L'exemplaire que je donnerais pour une espèce demandée : non verrouillé, de préférence le plus simple. */
export function copyToGive(collection: OwnedCard[], athleteId: string, reserved: Set<string> = new Set()): OwnedCard | undefined {
  const rank = { base: 0, reverse: 1, prime: 2, anime: 3 } as const;
  // jamais une carte verrouillée, une carte installée dans la réserve, ni une Animée (le serveur ne l'échange pas encore)
  return collection
    .filter((c) => c.athleteId === athleteId && !c.locked && !reserved.has(c.uid) && c.variant !== 'anime')
    .sort((a, b) => rank[a.variant] - rank[b.variant])[0];
}

const name = (id: string) => ATHLETES_BY_ID[id]?.last ?? tr('une carte', 'a card');
const message = (error: unknown) => (error instanceof AccountError ? error.message : tr('Les échanges ne répondent pas. Réessaie dans un moment.', 'Trades are not responding. Try again in a moment.'));

interface TradesState {
  trades: Trade[];
  error: string | null;
  pending: string | null;
  sync: () => Promise<void>;
  propose: (toId: string, uid: string, wantId: string) => Promise<boolean>;
  accept: (trade: Trade) => Promise<boolean>;
  decline: (trade: Trade) => Promise<boolean>;
  cancel: (trade: Trade) => Promise<boolean>;
}

let syncing: Promise<void> | null = null;

/** Règle dans la partie les échanges conclus pour moi, puis le confirme au serveur. */
async function settle(trades: Trade[]): Promise<void> {
  const session = await freshSession();
  if (!session) return;
  const game = useGame.getState();
  const me = session.userId;
  for (const t of trades) {
    try {
      if (t.fromId === me && !t.fromDone && t.status !== 'pending') {
        if (t.status === 'accepted' && t.given) game.receiveOnce(`trade-in:${t.id}`, t.given, `${t.to} a accepté l’échange : ${name(t.given.athleteId)} rejoint tes cartes`);
        else game.receiveOnce(`trade-back:${t.id}`, t.offer, `${name(t.offer.athleteId)} revient dans tes cartes (échange ${t.status === 'declined' ? 'refusé' : 'annulé'})`);
        await tradeDone(session, t.id);
      } else if (t.toId === me && !t.toDone && t.status === 'accepted') {
        game.receiveOnce(`trade-in:${t.id}`, t.offer, `${name(t.offer.athleteId)} rejoint tes cartes`);
        await tradeDone(session, t.id);
      }
    } catch {
      // réessayé à la prochaine synchronisation (chaque règlement n'est appliqué qu'une fois)
    }
  }
}

export const useTrades = create<TradesState>()((set, get) => ({
  trades: [],
  error: null,
  pending: null,

  sync: () => {
    syncing ??= (async () => {
      try {
        const session = await freshSession().catch(() => null);
        if (!session) {
          set({ trades: [], error: null });
          return;
        }
        const trades = await fetchTrades(session);
        await settle(trades);
        set({ trades, error: null });
      } catch (error) {
        set({ error: message(error) });
      } finally {
        syncing = null;
      }
    })();
    return syncing;
  },

  propose: async (toId, uid, wantId) => {
    const game = useGame.getState();
    const session = await freshSession().catch(() => null);
    if (!session) return false;
    const offered = game.collection.find((c) => c.uid === uid);
    if (!offered || !sameRarity(offered.athleteId, wantId)) {
      game.toast('error', tr('On ne peut échanger que deux cartes de même rareté.', 'You can only trade two cards of the same rarity.'));
      return false;
    }
    if (get().trades.filter((t) => t.fromId === session.userId && t.status === 'pending').length >= MAX_PENDING_TRADES) {
      game.toast('error', tr(`Tu as déjà ${MAX_PENDING_TRADES} propositions d’échange en attente.`, `You already have ${MAX_PENDING_TRADES} pending trade offers.`));
      return false;
    }
    // la carte proposée quitte la réserve le temps de l'échange
    const card = game.escrowCard(uid);
    if (!card) {
      game.toast('error', tr('Cette carte ne peut pas être échangée (elle est verrouillée ou dans ta réserve).', 'This card cannot be traded (it is locked or in your reserve).'));
      return false;
    }
    try {
      const trade = await proposeTrade(session, toId, card as CardFace, wantId);
      set((s) => ({ trades: [trade, ...s.trades] }));
      void useAccount.getState().saveNow();
      game.toast('info', tr(`Proposition envoyée à ${trade.to} : ${name(card.athleteId)} contre ${name(wantId)}.`, `Offer sent to ${trade.to}: ${name(card.athleteId)} for ${name(wantId)}.`));
      return true;
    } catch (error) {
      useGame.getState().restoreCard(card);
      game.toast('error', message(error));
      return false;
    }
  },

  accept: async (trade) => {
    const game = useGame.getState();
    const session = await freshSession().catch(() => null);
    if (!session) return false;
    const mine = copyToGive(game.collection, trade.wantId, busyUids(game.reserve));
    if (!mine) {
      game.toast('error', tr(`Tu n’as pas de ${name(trade.wantId)} à donner (ou il est verrouillé, ou dans ta réserve).`, `You have no ${name(trade.wantId)} to give (or it is locked, or in your reserve).`));
      return false;
    }
    const given = game.escrowCard(mine.uid);
    if (!given) return false;
    set({ pending: trade.id });
    try {
      const done = await acceptTrade(session, trade.id, given);
      useGame.getState().receiveOnce(`trade-in:${done.id}`, done.offer, `Échange conclu avec ${done.from} : ${name(done.offer.athleteId)} rejoint tes cartes`);
      await tradeDone(session, done.id).catch(() => undefined);
      set((s) => ({ trades: s.trades.map((t) => (t.id === done.id ? { ...done, toDone: true } : t)) }));
      void useAccount.getState().saveNow();
      return true;
    } catch (error) {
      useGame.getState().restoreCard(given);
      game.toast('error', message(error));
      return false;
    } finally {
      set({ pending: null });
      void get().sync();
    }
  },

  decline: async (trade) => {
    const session = await freshSession().catch(() => null);
    if (!session) return false;
    set({ pending: trade.id });
    try {
      const done = await declineTrade(session, trade.id);
      set((s) => ({ trades: s.trades.map((t) => (t.id === done.id ? done : t)) }));
      return true;
    } catch (error) {
      useGame.getState().toast('error', message(error));
      return false;
    } finally {
      set({ pending: null });
    }
  },

  cancel: async (trade) => {
    const session = await freshSession().catch(() => null);
    if (!session) return false;
    set({ pending: trade.id });
    try {
      const done = await cancelTrade(session, trade.id);
      useGame.getState().receiveOnce(`trade-back:${done.id}`, done.offer, `${name(done.offer.athleteId)} revient dans tes cartes`);
      await tradeDone(session, done.id).catch(() => undefined);
      set((s) => ({ trades: s.trades.map((t) => (t.id === done.id ? { ...done, fromDone: true } : t)) }));
      void useAccount.getState().saveNow();
      return true;
    } catch (error) {
      useGame.getState().toast('error', message(error));
      return false;
    } finally {
      set({ pending: null });
    }
  },
}));
