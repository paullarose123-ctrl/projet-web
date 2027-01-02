import { create } from 'zustand';
import { createJSONStorage, persist, type PersistStorage, type StateStorage } from 'zustand/middleware';
import type { CardFace, OwnedCard } from '../engine/types';
import { ATHLETES, ATHLETES_BY_ID } from '../data/athletes';
import { ICONES_REMPLACEES, ICONES_RETIREES, PREHISTOIRE_REMPLACEE, SERIE1_RETIREES, SERIE1_RETIREES_DEC, SERIE2_REMPLACEES, SERIE2_RETIREES } from '../data/remplacements';
import { SPORTS, SPORT_ORDER } from '../data/sports';
import { canBePrime, canBeReverse, isPhotoCard, quickSellValue, rarityOf, rarityScore } from '../engine/cards';
import { FREE_PACK, MAX_FREE_PACKS, NO_DUPE_WINDOW, SHOP_PACKS, addFreePacks, freePackById, freePackOf, openPack, sportPack, type PackDef } from '../engine/packs';
import { isReleased, releasedAthletes, serieOf } from '../engine/series';
import { EMPTY_QUIZ, QUIZ_CONSOLATION, answerQuiz as answerQuizOf, quizPackOf, type QuizState } from '../engine/quiz';
import { PIOCHE_MAX, PIOCHE_INTERVAL, emptyPioche, piocheOffer, rechargePioche, spendPioche, type PiocheState } from '../engine/pioche';
import { AVENT, AVENT_ENERGY_CREDITS, EMPTY_AVENT, canOpenAvent, markAvent, type AventDay, type AventState } from '../engine/avent';
import { DAILY_BONUS, dailyFor, dailyObjectives, dayKey, emptyDaily, isDailyDone, type DailyCounts, type DailyState } from '../engine/daily';
import {
  MAX_MY_LISTINGS,
  advanceMarket,
  createMarket,
  createMyListing,
  netAfterTax,
  nextMinBid,
  type MarketEvent,
  type MarketState,
} from '../engine/market';
import { TEAM_SIZE, autoTeamFrom, canDuel, createDuel, duelResult, playDuelRound, rewardFor, type DuelState } from '../engine/duel';
import { makeUid } from '../engine/random';
import { DIVISION_COUNT, divisionName } from '../engine/divisions';
import {
  applyLeaguePoints,
  divisionFromDuels,
  leaguePoints,
  seasonKey,
  seasonLabel,
  seasonReward,
  seasonStartDivision,
  streakMultiplier,
} from '../engine/league';
import { dueBoosterMilestone, newBadges } from '../engine/badges';
import {
  ENCLOS_BY_ID,
  MAX_PLACES,
  START_PLACES,
  billetterie,
  canLiveIn,
  emptyReserve,
  placePrice,
  reserveRate,
  reservedUids,
  busyUids,
  levelRewardsDue,
  BILLETTERIE_STEPS,
  dailyRequests,
  requestProgress,
  levelOf,
  MAX_EXPEDITIONS,
  EXPEDITIONS_BY_ID,
  canExplore,
  expeditionEnd,
  expeditionCredits,
  rollExpeditionPack,
  type ExpeditionDef,
  type EnclosId,
  type ReserveState,
} from '../engine/reserve';
import { num, tr } from '../i18n';

/** un booster gratuit par heure */
export const FREE_PACK_INTERVAL = 60 * 60_000;
/** nombre de cartes de la vitrine du profil */
export const FAVORITES_SIZE = 5;
/**
 * nom de la sauvegarde dans le stockage du navigateur ; la page d'aperçu (/apercu/, même domaine que le jeu) a la
 * sienne, pour ne jamais toucher à la vraie partie
 */
const SAVE_NAME = import.meta.env.MODE === 'apercu' ? 'animalcards-apercu' : 'animalcards-save';
/** Version du format de la sauvegarde (voir `migrate` plus bas). */
export const SAVE_VERSION = 25;
export { MAX_FREE_PACKS };
export const START_BALLES = 5_000;
/** solde affiché « ∞ » quand les crédits illimités sont activées */
export const UNLIMITED_BALLES = 99_999_999_999;
export { leaguePoints };
/** Division à atteindre pour recevoir une carte Prime en cadeau de promotion : la Légende. */
const PRIME_DIVISION = 2;

/** Graines d'un duel : le barème de la division, +25 % à partir de 3 victoires d'affilée en ligue. */
export function duelReward(result: 'win' | 'draw' | 'loss', division: number, streak = 0): number {
  const base = rewardFor(result, division);
  return result === 'win' ? Math.round((base * streakMultiplier(streak)) / 10) * 10 : base;
}

/** Graines rendues pour chaque carte d'une espèce retirée du jeu (sauvegardes < v4). */
const REMOVED_CARD_REFUND = 2_000;

/** Anciennes cartes Mythe (sanctuaires, divinités…) → créature fantastique qui les remplace (sauvegardes < v3). */
const MYTHES_REMPLACES: Record<string, string> = {
  sphinx: 'lion-aile',
  sirene: 'long',
  'arche-de-noe': 'tortue-monde',
  serengeti: 'cerf-blanc',
  galapagos: 'quetzalcoatl',
  'grande-barriere': 'kitsune',
  yellowstone: 'grande-ourse',
  amazonie: 'salamandre',
  madagascar: 'hydre',
  kruger: 'behemoth',
  antarctique: 'jormungand',
  'ile-kangourou': 'bunyip',
  ganesh: 'simurgh',
  bastet: 'tigre-blanc',
  anubis: 'cerbere',
  horus: 'oiseau-tonnerre',
  sobek: 'fenrir',
  apis: 'taureau-de-crete',
  khepri: 'jorogumo',
};

/**
 * Version 6 : la carte Chien devient une race (le bouvier bernois, dont c'était la photo) ; les cartes Mythe
 * deviennent des cartes Habitat de même rareté. Les cartes Prime devenues impossibles (Laïka) redeviennent des
 * cartes classiques.
 */
const CARTES_REMPLACEES_V6: Record<string, string> = {
  chien: 'bouvier-bernois',
  'mythe-dragon': 'habitat-galapagos',
  'mythe-phenix': 'habitat-amazonie',
  'mythe-licorne': 'habitat-serengeti',
  'mythe-griffon': 'habitat-antarctique',
  'mythe-pegase': 'habitat-grande-barriere',
  'mythe-kraken': 'habitat-mariannes',
  'mythe-yeti': 'habitat-himalaya',
  'mythe-nessie': 'habitat-borneo',
  'mythe-hydre': 'habitat-sundarbans',
  'mythe-cerbere': 'habitat-yellowstone',
  'mythe-leviathan': 'habitat-banquise',
  'mythe-fenrir': 'habitat-banquise',
  'mythe-kitsune': 'habitat-madagascar',
  'mythe-quetzalcoatl': 'habitat-congo',
  'mythe-long': 'habitat-borneo',
  'mythe-gevaudan': 'habitat-yellowstone',
  'mythe-oiseau-tonnerre': 'habitat-himalaya',
  'mythe-simurgh': 'habitat-sahara',
  'mythe-tigre-blanc': 'habitat-taiga',
  'mythe-lion-aile': 'habitat-okavango',
  'mythe-jormungand': 'habitat-sargasses',
  'mythe-grande-ourse': 'habitat-taiga',
  'mythe-lapin-de-jade': 'habitat-gobi',
  'mythe-salamandre': 'habitat-camargue',
  'mythe-tortue-monde': 'habitat-everglades',
  'mythe-behemoth': 'habitat-pantanal',
  'mythe-cerf-blanc': 'habitat-bialowieza',
  'mythe-dakuwaqa': 'habitat-patagonie',
  'mythe-jorogumo': 'habitat-monteverde',
  'mythe-taureau-de-crete': 'habitat-camargue',
  'mythe-bunyip': 'habitat-outback',
};

/** Espèces sans photo correcte → espèce de la même famille qui les remplace (sauvegardes < v5). */
const ESPECES_REMPLACEES: Record<string, string> = {
  'chat-dore': 'lynx-pardelle',
  musaraigne: 'pika',
  vaquita: 'dauphin-de-commerson',
  'requin-du-groenland': 'requin-citron',
  'requin-lutin': 'requin-oceanique',
};

export type ToastKind = 'success' | 'info' | 'warn' | 'error' | 'gold';
export interface Toast {
  id: string;
  kind: ToastKind;
  text: string;
}

export interface Objective {
  id: string;
  title: string;
  reward: number;
  progress: (state: GameState) => [number, number];
}

export interface Opening {
  packName: string;
  tone: PackDef['tone'];
  /** famille du pack, pour son paysage */
  sport?: PackDef['sport'];
  /** série du booster (dos des cartes, dos du sachet) */
  serie?: number;
  /** pack de la boutique qui mêle les séries : le dos des cartes ne dit pas de quelle série elles sont */
  mixed?: boolean;
  cards: Array<CardFace & { uid: string; isNew: boolean }>;
}

export interface GameStats {
  packsOpened: number;
  cardsSold: number;
  cardsBought: number;
  matchesPlayed: number;
  matchesWon: number;
  bestPull?: CardFace;
}

export interface GameState {
  balles: number;
  collection: OwnedCard[];
  /** espèces déjà obtenues au moins une fois (album) */
  discovered: Record<string, number>;
  primesFound: Record<string, number>;
  freePacks: number;
  nextFreePackAt: number;
  market: MarketState;
  watchlist: string[];
  team: string[];
  division: number;
  divisionPoints: number;
  /** meilleure division jamais atteinte : chaque nouvelle division rapporte un booster (une seule fois) */
  bestDivision: number;
  /** victoires d'affilée en ligue (bonus de graines à partir de 3) */
  winStreak: number;
  /** saison de ligue en cours (« 2026-11 ») et duels de ligue joués pendant cette saison */
  leagueSeason: string;
  seasonPlayed: number;
  /** division rendue par la réparation de novembre 2026 (à annoncer au joueur, puis effacé) */
  leagueRepaired?: number;
  /** duel de records en cours */
  match: DuelState | null;
  stats: GameStats;
  claimed: string[];
  /** objectifs du jour : compteurs de la journée et récompenses déjà récupérées (voir engine/daily.ts) */
  daily: DailyState;
  muted: boolean;
  /** musique de fond coupée (les effets sonores restent) */
  musicOff: boolean;
  /** crédits illimités : ancienne commande de triche, supprimée (une partie restée dans ce mode est remise à zéro) */
  unlimited: boolean;
  /** espèces des derniers boosters ouverts : elles ne ressortent pas avant NO_DUPE_WINDOW boosters */
  recentPacks: string[][];
  /** vitrine du profil : les cartes préférées du joueur (uid), FAVORITES_SIZE emplacements, chaîne vide si libre */
  favorites: string[];
  /** photo de profil : l'espèce dont la photo est affichée (chaîne vide : l'initiale du pseudo) */
  avatar: string;
  /** bannière du profil : le décor peint derrière la photo et le pseudo (voir art/bannieres.ts ; vide : celle d'origine) */
  banner: string;
  /** badges de collection : famille complétée → date d'obtention (gardés même si la famille s'agrandit) */
  badges: Record<string, number>;
  /** Ma Réserve : enclos, animaux installés et billetterie (voir engine/reserve.ts) */
  reserve: ReserveState;
  /** pioche miracle : énergie et boosters où le joueur a déjà pioché (voir engine/pioche.ts) */
  pioche: PiocheState;
  /** calendrier de l'Avent : les cases ouvertes cette année (voir engine/avent.ts) */
  avent: AventState;
  /** question du jour : réponse du jour et série de bonnes réponses (voir engine/quiz.ts) */
  quiz: QuizState;
  /**
   * Nombre d'actions du joueur sur cet appareil et ceux dont il a repris la partie (voir PASSIVE plus bas). Quand
   * deux appareils ont chacun changé la partie, la sauvegarde garde celle du joueur le plus actif (store/account.ts).
   */
  actions: number;
  opening: Opening | null;
  /** boosters gagnés d'un coup (calendrier de l'Avent…) qui s'ouvrent l'un après l'autre, après celui à l'écran */
  nextOpenings: Opening[];
  toasts: Toast[];

  tick: (now?: number) => void;
  /** ouvre un booster gratuit de la série choisie (la Série 1 par défaut) */
  openFreePack: (serie?: number) => boolean;
  /**
   * pioche miracle : dépense l'énergie du booster et prend une de ses 5 cartes au hasard ; renvoie la carte obtenue
   * et sa place dans le booster (null si la pioche est impossible)
   */
  /**
   * question du jour : enregistre la réponse (sa place dans la liste de la banque, 0 = la bonne) et donne la
   * récompense (bonne réponse : le pack du jour s'ouvre aussitôt, deux au bout de la série) ; null si le joueur a
   * déjà répondu aujourd'hui
   */
  answerQuiz: (choice: number) => { right: boolean; packs: number } | null;
  piocher: (offerId: string) => { card: CardFace & { uid: string; isNew: boolean }; index: number } | null;
  buyPack: (packId: string) => boolean;
  closeOpening: () => void;
  quickSell: (uids: string[]) => number;
  listCard: (uid: string, startPrice: number, buyNow: number, durationMin: number) => boolean;
  cancelListing: (listingId: string) => void;
  clearFinishedListings: () => void;
  buyListing: (listingId: string) => boolean;
  placeBid: (listingId: string, amount: number) => boolean;
  toggleWatch: (listingId: string) => void;
  setTeamSlot: (slot: number, uid: string | null) => void;
  /** compose toute l'équipe d'un coup (jusqu'à 5 cartes, dans l'ordre) */
  setTeam: (uids: string[]) => void;
  autoTeam: () => void;
  /** retire les cinq animaux de l'équipe d'un coup */
  clearTeam: () => void;
  /** lance un duel de la ligue, ou contre la vitrine d'un ami */
  startMatch: (friend?: { pseudo: string; cards: CardFace[] }) => boolean;
  playMatchRound: (index: number) => void;
  finishMatch: () => void;
  /** fin d'un duel en direct contre un ami : récompense et statistiques, une seule fois par duel */
  finishLiveDuel: (id: string, result: 'win' | 'draw' | 'loss', opponent: string) => void;
  abandonMatch: () => void;
  toggleLock: (uid: string) => void;
  /** installe une carte dans un enclos de la réserve (une par espèce, dans son milieu, s'il reste une place) */
  reserveInstall: (enclos: EnclosId, uid: string) => boolean;
  /** retire une carte de la réserve (elle redevient vendable et échangeable) */
  reserveRemove: (uid: string) => void;
  /** récolte la billetterie : les crédits des visiteurs ; renvoie le montant */
  reserveCollect: (now?: number) => number;
  reserveUnlock: (enclos: EnclosId) => boolean;
  reserveBuyPlace: (enclos: EnclosId) => boolean;
  /** agrandit la billetterie d'un cran (8 h → 12 h → 24 h de visites) */
  reserveUpgradeCaisse: () => boolean;
  /** tire les demandes des visiteurs du jour, si ce n'est pas déjà fait */
  reserveRefreshRequests: (now?: number) => void;
  /** récupère la récompense d'une demande remplie */
  reserveClaimRequest: (index: number) => boolean;
  /** envoie un animal en expédition */
  reserveSendExpedition: (uid: string, kind: ExpeditionDef['id']) => boolean;
  /** fait revenir un animal d'expédition : ses gains si elle est finie (renvoyés pour les montrer), rien si on le rappelle avant */
  reserveEndExpedition: (uid: string, now?: number) => { credits: number; card: OwnedCard | null; pack: string | null } | null;
  /** ouvre un pack rapporté d'expédition */
  reserveOpenGiftPack: (packId: string) => boolean;
  /** visiteurs offerts par un ami : ils passent à la billetterie */
  reserveReceiveVisitors: (visitors: number) => void;
  setFavorite: (slot: number, uid: string | null) => void;
  setAvatar: (athleteId: string) => void;
  setBanner: (bannerId: string) => void;
  claimObjective: (id: string) => void;
  /** récupère la récompense d'un objectif du jour rempli */
  claimDaily: (id: string) => void;
  /** récupère le bonus des trois objectifs du jour */
  claimDailyBonus: () => void;
  toggleMute: () => void;
  toggleMusic: () => void;
  toast: (kind: ToastKind, text: string) => void;
  dismissToast: (id: string) => void;
  resetGame: () => void;
  /** ouvre la case du jour du calendrier de l'Avent et donne son cadeau (null si elle ne peut pas s'ouvrir) */
  openAvent: (day: number) => AventDay | null;
  /** 500, 1000 ou 2000 boosters ouverts : donne le badge du palier et ouvre son pack offert (false si aucun n'est dû) */
  claimBoosterBadge: () => boolean;
  /** marché en ligne : ventes, achats et retours déjà réglés dans cette partie (clé « rôle:id ») */
  onlineDone: string[];
  /** retire une carte de la réserve pour la mettre en vente en ligne (null si elle n'est pas vendable) */
  escrowCard: (uid: string) => OwnedCard | null;
  /** rend une carte retirée par escrowCard (la mise en vente a échoué) */
  restoreCard: (card: OwnedCard) => void;
  /** règle une annonce en ligne dans la partie, une seule fois : carte achetée, graines d'une vente ou carte rendue */
  /** reçoit une carte une seule fois (clé déjà réglée : rien), avec une notification */
  receiveOnce: (key: string, card: CardFace, toast: string) => boolean;
  /** pack de la boutique offert par l'administrateur, ouvert à l'écran (une fois par `key`) ; false si un pack est déjà à l'écran */
  receiveAdminPack: (key: string, packId: string) => boolean;
  /** crédits offerts par l'administrateur (une fois par `key`) */
  receiveAdminCredits: (key: string, amount: number) => boolean;
  settleOnline: (role: 'buy' | 'sell' | 'back', listing: { id: string; card: CardFace; price: number; buyer?: string | null; expired?: boolean }) => boolean;
}

// Le stockage du navigateur peut être indisponible (navigation privée, aperçu) : on retombe sur la mémoire.
const memory = new Map<string, string>();
const safeStorage: StateStorage = {
  getItem: (name) => {
    try {
      return window.localStorage.getItem(name) ?? memory.get(name) ?? null;
    } catch {
      return memory.get(name) ?? null;
    }
  },
  setItem: (name, value) => {
    memory.set(name, value);
    try {
      window.localStorage.setItem(name, value);
    } catch {
      /* stockage plein ou bloqué : la partie continue en mémoire */
    }
  },
  removeItem: (name) => {
    memory.delete(name);
    try {
      window.localStorage.removeItem(name);
    } catch {
      /* rien */
    }
  },
};

// La partie change souvent (le marché avance toutes les 4 secondes, chaque action compte) : la réécrire en entier dans
// le stockage du navigateur à chaque fois fait saccader les téléphones. Elle est écrite au plus une fois par seconde,
// et tout de suite quand le jeu passe en arrière-plan ou se ferme (ou quand on relit la sauvegarde).
const SAVE_DELAY = 1000;
let flushPending: () => void = () => {};

/** Écrit tout de suite la sauvegarde en attente. */
export function flushSave(): void {
  flushPending();
}

function deferredStorage<S>(base: PersistStorage<S> | undefined): PersistStorage<S> | undefined {
  if (!base) return base;
  let pending: { name: string; value: Parameters<PersistStorage<S>['setItem']>[1] } | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  flushPending = () => {
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
    if (!pending) return;
    const { name, value } = pending;
    pending = null;
    base.setItem(name, value);
  };
  if (typeof window !== 'undefined') {
    window.addEventListener('pagehide', flushSave);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') flushSave();
    });
  }
  return {
    getItem: (name) => {
      flushSave();
      return base.getItem(name);
    },
    setItem: (name, value) => {
      pending = { name, value };
      if (timer === undefined) timer = setTimeout(flushSave, SAVE_DELAY);
    },
    removeItem: (name) => {
      pending = null;
      base.removeItem(name);
    },
  };
}

function toOwned(face: CardFace, now: number): OwnedCard {
  return { uid: makeUid('c'), athleteId: face.athleteId, variant: face.variant, obtainedAt: now, ...(face.record ? { record: face.record } : {}) };
}

/** Nom de l'équipe en duel : le pseudo du joueur connecté (lu dans la session gardée par store/account.ts). */
function playerName(): string {
  try {
    const saved = JSON.parse(window.localStorage.getItem('animalcards-compte') ?? 'null') as { state?: { session?: { pseudo?: string } } } | null;
    return saved?.state?.session?.pseudo ?? tr('Mon équipe', 'My team');
  } catch {
    return tr('Mon équipe', 'My team');
  }
}

/** Message quand des boosters gratuits ne tiennent plus dans la réserve et sont payés en crédits. */
function overflowText(overflow: number, credits: number): string {
  const s = overflow > 1 ? 's' : '';
  return tr(
    `Tu as déjà ${MAX_FREE_PACKS} boosters, le maximum : ${overflow} booster${s} en trop converti${s} en ${formatBalles(credits)}`,
    `You already have ${MAX_FREE_PACKS} boosters, the maximum: ${overflow} extra booster${s} turned into ${formatBalles(credits)}`,
  );
}

function formatBalles(value: number): string {
  return tr(`${num(value)} crédits`, `${num(value)} credits`);
}

function initialState(now: number) {
  return {
    balles: START_BALLES,
    collection: [] as OwnedCard[],
    discovered: {} as Record<string, number>,
    primesFound: {} as Record<string, number>,
    freePacks: 5,
    nextFreePackAt: now + FREE_PACK_INTERVAL,
    market: createMarket(now, Math.random),
    watchlist: [] as string[],
    team: [] as string[],
    division: DIVISION_COUNT,
    divisionPoints: 0,
    bestDivision: DIVISION_COUNT,
    winStreak: 0,
    leagueSeason: seasonKey(now),
    seasonPlayed: 0,
    match: null as DuelState | null,
    stats: { packsOpened: 0, cardsSold: 0, cardsBought: 0, matchesPlayed: 0, matchesWon: 0 } as GameStats,
    claimed: [] as string[],
    daily: emptyDaily(dayKey(now)),
    onlineDone: [] as string[],
    muted: false,
    musicOff: false,
    unlimited: false,
    recentPacks: [] as string[][],
    favorites: [] as string[],
    avatar: '',
    banner: '',
    badges: {} as Record<string, number>,
    reserve: emptyReserve(now),
    pioche: emptyPioche(now),
    avent: EMPTY_AVENT,
    quiz: EMPTY_QUIZ,
    actions: 0,
    opening: null as Opening | null,
    nextOpenings: [] as Opening[],
    toasts: [] as Toast[],
  };
}

/** Visiteurs par heure de la réserve, d'après les cartes encore dans la collection. */
export function reserveRateOf(state: Pick<GameState, 'reserve' | 'collection'>): number {
  const byUid = new Map(state.collection.map((c) => [c.uid, c]));
  return reserveRate(state.reserve, (uid) => byUid.get(uid));
}

/** La billetterie compte ce qui est dû au rythme actuel, avant que ce rythme change. */
function bankReserve(state: Pick<GameState, 'reserve' | 'collection'>, now: number): ReserveState {
  return { ...state.reserve, pending: billetterie(state.reserve, reserveRateOf(state), now), since: now };
}

function uniqueCount(state: Pick<GameState, 'discovered'>): number {
  return Object.keys(state.discovered).length;
}

function hasRarity(state: Pick<GameState, 'discovered'>, order: number): boolean {
  // (les cartes Photographe n'ont pas de rareté : elles ne comptent pas)
  return Object.keys(state.discovered).some((id) => !isPhotoCard(ATHLETES_BY_ID[id]) && rarityOf(ATHLETES_BY_ID[id]).order >= order);
}

function bestSportCompletion(state: Pick<GameState, 'discovered'>): [number, number] {
  let best: [number, number] = [0, 1];
  for (const sport of SPORT_ORDER) {
    // les familles de l'album de la Série 1 (la Série 2 a son propre album)
    const all = ATHLETES.filter((a) => a.sport === sport && !a.habitat && serieOf(a) === 1);
    const owned = all.filter((a) => state.discovered[a.id]).length;
    if (owned / all.length > best[0] / best[1]) best = [owned, all.length];
  }
  return best;
}

// (titres en getters : ils suivent la langue du joueur)
export const OBJECTIVES: Objective[] = [
  {
    id: 'open-3',
    get title() {
      return tr('Ouvrir 3 boosters', 'Open 3 boosters');
    },
    reward: 1_000,
    progress: (s) => [Math.min(3, s.stats.packsOpened), 3],
  },
  {
    id: 'collect-25',
    get title() {
      return tr('Obtenir 25 espèces différentes', 'Get 25 different species');
    },
    reward: 2_000,
    progress: (s) => [Math.min(25, uniqueCount(s)), 25],
  },
  {
    id: 'first-sale',
    get title() {
      return tr('Vendre une carte sur le marché', 'Sell a card on the market');
    },
    reward: 1_000,
    progress: (s) => [Math.min(1, s.stats.cardsSold), 1],
  },
  {
    id: 'first-buy',
    get title() {
      return tr('Acheter une carte sur le marché', 'Buy a card on the market');
    },
    reward: 1_000,
    progress: (s) => [Math.min(1, s.stats.cardsBought), 1],
  },
  {
    id: 'first-win',
    get title() {
      return tr('Gagner un duel de records', 'Win a records duel');
    },
    reward: 1_500,
    progress: (s) => [Math.min(1, s.stats.matchesWon), 1],
  },
  {
    id: 'first-epic',
    get title() {
      return tr('Obtenir une carte Épique', 'Get an Epic card');
    },
    reward: 2_500,
    progress: (s) => [hasRarity(s, 3) ? 1 : 0, 1],
  },
  {
    id: 'collect-100',
    get title() {
      return tr('Obtenir 100 espèces différentes', 'Get 100 different species');
    },
    reward: 10_000,
    progress: (s) => [Math.min(100, uniqueCount(s)), 100],
  },
  {
    id: 'division-5',
    get title() {
      return tr(`Atteindre la division ${divisionName(DIVISION_COUNT - 5)}`, `Reach the ${divisionName(DIVISION_COUNT - 5)} division`);
    },
    reward: 8_000,
    progress: (s) => [Math.min(5, DIVISION_COUNT - s.division), 5],
  },
  {
    id: 'first-legend',
    get title() {
      return tr('Obtenir une carte Légendaire', 'Get a Legendary card');
    },
    reward: 10_000,
    progress: (s) => [hasRarity(s, 4) ? 1 : 0, 1],
  },
  {
    id: 'first-prime',
    get title() {
      return tr('Obtenir une carte Prime', 'Get a Prime card');
    },
    reward: 10_000,
    progress: (s) => [Object.keys(s.primesFound).length ? 1 : 0, 1],
  },
  {
    id: 'sport-complete',
    get title() {
      return tr('Compléter une famille de l’album', 'Complete a family in the album');
    },
    reward: 20_000,
    progress: (s) => bestSportCompletion(s),
  },
];

export function packById(id: string): PackDef | undefined {
  const free = freePackById(id);
  if (free) return free;
  if (id.startsWith('sport-')) {
    const sport = SPORTS[id.slice(6) as keyof typeof SPORTS];
    return sport ? sportPack(sport.id) : undefined;
  }
  return SHOP_PACKS.find((pack) => pack.id === id);
}

/**
 * Les finitions qui n'existent plus pour une espèce redeviennent des cartes classiques : une Prime d'espèce sans Prime,
 * une Reverse de Commune, de Peu commune ou d'Icône (les Reverse sont réservées aux Rares, Épiques et Légendaires).
 */
function dropInvalidPrimes(state: GameState): GameState {
  const fix = <T extends CardFace>(card: T): T => {
    const athlete = ATHLETES_BY_ID[card.athleteId];
    if (!athlete) return card;
    const invalid = (card.variant === 'prime' && !canBePrime(athlete)) || (card.variant === 'reverse' && !canBeReverse(athlete));
    return invalid ? { ...card, variant: 'base' } : card;
  };
  state.collection = state.collection.map(fix);
  state.market = {
    ...state.market,
    listings: state.market.listings.map((listing) => ({ ...listing, card: fix(listing.card) })),
    myListings: state.market.myListings.map((listing) => ({ ...listing, card: fix(listing.card) })),
  };
  state.primesFound = Object.fromEntries(
    Object.entries(state.primesFound ?? {}).filter(([id]) => ATHLETES_BY_ID[id] && canBePrime(ATHLETES_BY_ID[id])),
  );
  if (state.stats.bestPull) state.stats = { ...state.stats, bestPull: fix(state.stats.bestPull) };
  return state;
}

// Objectifs du jour remplis pendant l'ouverture d'un booster : leur notification attend que le booster soit refermé.
const heldDailyToasts: string[] = [];

export const useGame = create<GameState>()(
  persist(
    (set, get) => {
      const pushToast = (kind: ToastKind, text: string) => {
        const toast = { id: makeUid('t'), kind, text };
        set((s) => ({ toasts: [...s.toasts.slice(-3), toast] }));
      };

      // Objectifs du jour : ajoute aux compteurs de la journée (remis à zéro à minuit) et prévient quand un objectif
      // vient d'être rempli ; la récompense se récupère sur l'accueil.
      const bumpDaily = (delta: Partial<DailyCounts>) => {
        const now = Date.now();
        const before = dailyFor(get().daily, now);
        const counts = { ...before.counts };
        for (const [key, value] of Object.entries(delta) as [keyof DailyCounts, number][]) counts[key] = (counts[key] ?? 0) + value;
        const after: DailyState = { ...before, counts };
        set({ daily: after });
        for (const objective of dailyObjectives(after.day, isReleased(2, now), isReleased(3, now))) {
          if (!isDailyDone(objective, before) && isDailyDone(objective, after)) {
            const text = tr(
              `Objectif du jour réussi : ${objective.title}. Récupère ${formatBalles(objective.reward)} sur l’accueil`,
              `Daily goal done: ${objective.title}. Claim ${formatBalles(objective.reward)} on the home screen`,
            );
            if (get().opening) heldDailyToasts.push(text);
            else pushToast('gold', text);
          }
        }
      };

      // tirage d'un booster sans aucune espèce sortie dans les NO_DUPE_WINDOW boosters précédents
      const drawPack = (pack: PackDef): CardFace[] => {
        const recent = get().recentPacks ?? [];
        const cards = openPack(pack, Math.random, new Set(recent.flat()));
        set({ recentPacks: [...recent, cards.map((c) => c.athleteId)].slice(-(NO_DUPE_WINDOW - 1)) });
        return cards;
      };

      /** Donne les cartes d'un pack et l'ouvre à l'écran ; avec `queue`, si un pack est déjà à l'écran, celui-ci attend son tour. */
      const addCards = (faces: CardFace[], pack: PackDef, queue = false) => {
        const now = Date.now();
        const state = get();
        const discovered = { ...state.discovered };
        const primesFound = { ...state.primesFound };
        const owned: Opening['cards'] = [];
        const newCards: OwnedCard[] = [];
        let best = state.stats.bestPull;
        for (const face of faces) {
          const card = toOwned(face, now);
          // une Animée est nouvelle tant qu'on n'a pas déjà l'Animée de cette espèce
          const isNew =
            face.variant === 'prime'
              ? !primesFound[face.athleteId]
              : face.variant === 'anime'
                ? !state.collection.some((c) => c.athleteId === face.athleteId && c.variant === 'anime')
                : !discovered[face.athleteId];
          discovered[face.athleteId] = (discovered[face.athleteId] ?? 0) + 1;
          if (face.variant === 'prime') primesFound[face.athleteId] = (primesFound[face.athleteId] ?? 0) + 1;
          owned.push({ ...face, uid: card.uid, isNew });
          newCards.push(card);
          const rank = (c: CardFace) =>
            rarityOf(ATHLETES_BY_ID[c.athleteId]).order * 100 + (c.variant === 'anime' ? 80 : c.variant === 'prime' ? 50 : c.variant === 'reverse' ? 20 : 0) + rarityScore(ATHLETES_BY_ID[c.athleteId]);
          if (!best || rank(face) > rank(best)) best = face;
        }
        const opening: Opening = { packName: pack.name, tone: pack.tone, sport: pack.sport, serie: pack.serie ?? 1, mixed: !pack.serie && isReleased(2, now), cards: owned };
        set((s) => ({
          collection: [...s.collection, ...newCards],
          discovered,
          primesFound,
          ...(queue && s.opening ? { nextOpenings: [...s.nextOpenings, opening] } : { opening }),
          stats: { ...s.stats, packsOpened: s.stats.packsOpened + 1, bestPull: best },
        }));
        bumpDaily({
          packs: 1,
          newSpecies: new Set(faces.map((f) => f.athleteId).filter((id) => !state.discovered[id])).size,
          rare: faces.filter((f) => f.variant === 'prime' || f.variant === 'anime' || (!isPhotoCard(ATHLETES_BY_ID[f.athleteId]) && rarityOf(ATHLETES_BY_ID[f.athleteId]).order >= 2)).length,
          mexique: faces.filter((f) => serieOf(ATHLETES_BY_ID[f.athleteId]) === 2).length,
          hiver: faces.filter((f) => serieOf(ATHLETES_BY_ID[f.athleteId]) === 3).length,
        });
      };

      const applyMarketEvents = (events: MarketEvent[]) => {
        if (!events.length) return;
        const now = Date.now();
        let balles = 0;
        let sold = 0;
        let bought = 0;
        const returned: OwnedCard[] = [];
        const won: OwnedCard[] = [];
        const discovered = { ...get().discovered };
        const primesFound = { ...get().primesFound };
        for (const event of events) {
          switch (event.type) {
            case 'sold':
              balles += event.net;
              sold += 1;
              pushToast(
                'success',
                tr(
                  `${ATHLETES_BY_ID[event.listing.card.athleteId].last} : vendu ${formatBalles(event.listing.soldPrice ?? 0)} (${formatBalles(event.net)} après la taxe de 5 %)`,
                  `${ATHLETES_BY_ID[event.listing.card.athleteId].last}: sold for ${formatBalles(event.listing.soldPrice ?? 0)} (${formatBalles(event.net)} after the 5% fee)`,
                ),
              );
              break;
            case 'expired':
              returned.push(event.listing.card);
              pushToast(
                'info',
                tr(
                  `Personne n’a acheté ${ATHLETES_BY_ID[event.listing.card.athleteId].last} : la carte revient dans tes cartes`,
                  `Nobody bought ${ATHLETES_BY_ID[event.listing.card.athleteId].last}: the card is back with your cards`,
                ),
              );
              break;
            case 'outbid':
              balles += event.refund;
              pushToast(
                'warn',
                tr(
                  `Surenchère sur ${ATHLETES_BY_ID[event.listing.card.athleteId].last} : ${formatBalles(event.refund)} remboursées`,
                  `Outbid on ${ATHLETES_BY_ID[event.listing.card.athleteId].last}: ${formatBalles(event.refund)} refunded`,
                ),
              );
              break;
            case 'won': {
              const card = toOwned(event.card, now);
              won.push(card);
              bought += 1;
              discovered[card.athleteId] = (discovered[card.athleteId] ?? 0) + 1;
              if (card.variant === 'prime') primesFound[card.athleteId] = (primesFound[card.athleteId] ?? 0) + 1;
              pushToast('gold', tr(`Enchère remportée : ${ATHLETES_BY_ID[event.card.athleteId].last} rejoint tes cartes`, `Auction won: ${ATHLETES_BY_ID[event.card.athleteId].last} joins your cards`));
              break;
            }
            case 'bid-on-mine':
              break;
            case 'news':
              break;
          }
        }
        set((s) => ({
          balles: s.balles + balles,
          collection: [...s.collection, ...returned, ...won],
          discovered,
          primesFound,
          stats: { ...s.stats, cardsSold: s.stats.cardsSold + sold, cardsBought: s.stats.cardsBought + bought },
        }));
      };

      return {
        ...initialState(Date.now()),

        tick: (now = Date.now()) => {
          let state = get();
          // une réserve de boosters au-dessus du maximum (anciennes sauvegardes, où les cadeaux s'ajoutaient sans
          // limite) : le surplus est payé en crédits, rien n'est perdu
          if (state.freePacks > MAX_FREE_PACKS) {
            const capped = addFreePacks(state.freePacks, 0);
            set((s) => ({ freePacks: capped.freePacks, balles: s.balles + capped.credits }));
            pushToast('info', overflowText(capped.overflow, capped.credits));
            state = get();
          }
          // boosters gratuits
          if (state.freePacks < MAX_FREE_PACKS && now >= state.nextFreePackAt) {
            const earned = Math.floor((now - state.nextFreePackAt) / FREE_PACK_INTERVAL) + 1;
            const freePacks = Math.min(MAX_FREE_PACKS, state.freePacks + earned);
            set({ freePacks, nextFreePackAt: freePacks >= MAX_FREE_PACKS ? now + FREE_PACK_INTERVAL : state.nextFreePackAt + earned * FREE_PACK_INTERVAL });
          } else if (state.freePacks >= MAX_FREE_PACKS && state.nextFreePackAt < now) {
            set({ nextFreePackAt: now + FREE_PACK_INTERVAL });
          }
          // fin de la saison de ligue : récompense selon la division atteinte (si on a joué), puis 2 divisions plus bas
          const season = seasonKey(now);
          if (state.leagueSeason !== season) {
            const played = state.seasonPlayed > 0;
            const reward = played ? seasonReward(state.division) : { balles: 0, boosters: 0 };
            const division = seasonStartDivision(state.division);
            const packs = addFreePacks(get().freePacks, reward.boosters);
            set((s) => ({
              leagueSeason: season,
              seasonPlayed: 0,
              division,
              divisionPoints: 0,
              winStreak: 0,
              balles: s.balles + reward.balles + packs.credits,
              freePacks: packs.freePacks,
            }));
            if (packs.overflow) pushToast('info', overflowText(packs.overflow, packs.credits));
            if (played) {
              const boosters = reward.boosters ? tr(` et ${reward.boosters} booster${reward.boosters > 1 ? 's' : ''}`, ` and ${reward.boosters} booster${reward.boosters > 1 ? 's' : ''}`) : '';
              pushToast(
                'gold',
                tr(
                  `Fin de la saison ${seasonLabel(state.leagueSeason)} en division ${divisionName(state.division)} : +${formatBalles(reward.balles)}${boosters}. Nouvelle saison en division ${divisionName(division)}`,
                  `End of the ${seasonLabel(state.leagueSeason)} season in the ${divisionName(state.division)} division: +${formatBalles(reward.balles)}${boosters}. New season in the ${divisionName(division)} division`,
                ),
              );
            }
          }
          // énergie de la pioche miracle
          const pioche = rechargePioche(get().pioche ?? emptyPioche(now), now);
          if (pioche !== get().pioche) set({ pioche });
          // marché
          const { state: market, events } = advanceMarket(get().market, now, Math.random);
          const listingIds = new Set(market.listings.map((l) => l.id));
          set((s) => ({ market, watchlist: s.watchlist.filter((id) => listingIds.has(id)) }));
          applyMarketEvents(events);
        },

        openFreePack: (serie = 1) => {
          const state = get();
          if (state.freePacks <= 0) return false;
          // une seule réserve de boosters gratuits, à ouvrir dans la série de son choix
          const pack = freePackOf(serie);
          const cards = drawPack(pack);
          set({ freePacks: state.freePacks - 1, nextFreePackAt: state.freePacks >= MAX_FREE_PACKS ? Date.now() + FREE_PACK_INTERVAL : state.nextFreePackAt });
          addCards(cards, pack);
          return true;
        },

        answerQuiz: (choice) => {
          const today = dayKey(Date.now());
          const result = answerQuizOf(get().quiz ?? EMPTY_QUIZ, today, choice);
          if (!result) return null;
          if (!result.right) {
            set((s) => ({ quiz: result.state, balles: s.balles + QUIZ_CONSOLATION }));
            return { right: false, packs: 0 };
          }
          // le pack de la boutique du jour s'ouvre tout de suite (même avec la réserve de boosters pleine) ; au bout
          // de la série, un deuxième suit
          set({ quiz: result.state });
          const pack = packById(quizPackOf(today))!;
          addCards(drawPack(pack), pack);
          if (result.bonus) addCards(drawPack(pack), pack, true);
          return { right: true, packs: result.bonus ? 2 : 1 };
        },
        piocher: (offerId) => {
          const now = Date.now();
          const state = get();
          const pioche = rechargePioche(state.pioche ?? emptyPioche(now), now);
          const offer = piocheOffer(offerId, now);
          if (!offer || pioche.used.includes(offer.id)) return null;
          if (pioche.energy < offer.cost) {
            pushToast('error', tr(`Il te faut ${offer.cost} énergie${offer.cost > 1 ? 's' : ''} miracle pour cette pioche`, `You need ${offer.cost} miracle energy for this draw`));
            return null;
          }
          // les cartes ont été mélangées face cachée : celle que le joueur touche est l'une des cinq, au hasard
          const index = Math.floor(Math.random() * offer.cards.length);
          const face = offer.cards[index];
          const card = toOwned(face, now);
          const isNew = face.variant === 'prime' ? !state.primesFound[face.athleteId] : !state.discovered[face.athleteId];
          set((s) => ({
            pioche: spendPioche(pioche, offer, now),
            collection: [...s.collection, card],
            discovered: { ...s.discovered, [face.athleteId]: (s.discovered[face.athleteId] ?? 0) + 1 },
            primesFound: face.variant === 'prime' ? { ...s.primesFound, [face.athleteId]: (s.primesFound[face.athleteId] ?? 0) + 1 } : s.primesFound,
          }));
          const athlete = ATHLETES_BY_ID[face.athleteId];
          bumpDaily({
            newSpecies: state.discovered[face.athleteId] ? 0 : 1,
            rare: face.variant === 'prime' || (!isPhotoCard(athlete) && rarityOf(athlete).order >= 2) ? 1 : 0,
            mexique: serieOf(athlete) === 2 ? 1 : 0,
            hiver: serieOf(athlete) === 3 ? 1 : 0,
          });
          return { card: { ...face, uid: card.uid, isNew }, index };
        },

        buyPack: (packId) => {
          const pack = packById(packId);
          const state = get();
          if (!pack) return false;
          if (state.balles < pack.price) {
            pushToast('error', tr(`Il te manque ${formatBalles(pack.price - state.balles)} pour ce pack`, `You are ${formatBalles(pack.price - state.balles)} short for this pack`));
            return false;
          }
          set({ balles: state.balles - pack.price });
          addCards(drawPack(pack), pack);
          return true;
        },

        closeOpening: () => set((s) => ({ opening: s.nextOpenings[0] ?? null, nextOpenings: s.nextOpenings.slice(1) })),

        quickSell: (uids) => {
          const state = get();
          const set_ = new Set(uids);
          const reserved = busyUids(state.reserve);
          const sellable = state.collection.filter((c) => set_.has(c.uid) && !c.locked && !reserved.has(c.uid));
          const total = sellable.reduce((sum, c) => sum + quickSellValue(ATHLETES_BY_ID[c.athleteId], c.variant), 0);
          if (!sellable.length) return 0;
          const sold = new Set(sellable.map((c) => c.uid));
          set((s) => ({
            balles: s.balles + total,
            collection: s.collection.filter((c) => !sold.has(c.uid)),
            team: s.team.filter((uid) => !sold.has(uid)),
          }));
          pushToast(
            'success',
            tr(
              `${sellable.length} carte${sellable.length > 1 ? 's' : ''} vendue${sellable.length > 1 ? 's' : ''} au comptoir pour ${formatBalles(total)}`,
              `${sellable.length} card${sellable.length > 1 ? 's' : ''} sold at the counter for ${formatBalles(total)}`,
            ),
          );
          bumpDaily({ quickSold: sellable.length });
          return total;
        },

        listCard: (uid, startPrice, buyNow, durationMin) => {
          const state = get();
          const card = state.collection.find((c) => c.uid === uid);
          if (!card || card.locked || busyUids(get().reserve).has(uid)) return false;
          const active = state.market.myListings.filter((l) => l.status === 'active').length;
          if (active >= MAX_MY_LISTINGS) {
            pushToast('error', tr(`Tu as déjà ${MAX_MY_LISTINGS} cartes en vente. Attends qu’une vente se termine.`, `You already have ${MAX_MY_LISTINGS} cards for sale. Wait for a sale to end.`));
            return false;
          }
          if (buyNow <= startPrice) {
            pushToast('error', tr('Le prix d’achat immédiat doit être supérieur à l’enchère de départ', 'The buy-now price must be higher than the starting bid'));
            return false;
          }
          const listing = createMyListing(card, startPrice, buyNow, durationMin, Date.now());
          set((s) => ({
            collection: s.collection.filter((c) => c.uid !== uid),
            team: s.team.filter((t) => t !== uid),
            market: { ...s.market, myListings: [listing, ...s.market.myListings] },
          }));
          pushToast('info', tr(`${ATHLETES_BY_ID[card.athleteId].last} est en vente sur le marché`, `${ATHLETES_BY_ID[card.athleteId].last} is for sale on the market`));
          return true;
        },

        cancelListing: (listingId) => {
          const state = get();
          const listing = state.market.myListings.find((l) => l.id === listingId);
          if (!listing || listing.status !== 'active') return;
          if (listing.currentBid !== null) {
            pushToast('error', tr('Impossible de retirer une carte qui a déjà reçu une enchère', 'You cannot withdraw a card that already has a bid'));
            return;
          }
          set((s) => ({
            collection: [...s.collection, listing.card],
            market: { ...s.market, myListings: s.market.myListings.filter((l) => l.id !== listingId) },
          }));
        },

        clearFinishedListings: () =>
          set((s) => ({ market: { ...s.market, myListings: s.market.myListings.filter((l) => l.status === 'active') } })),

        buyListing: (listingId) => {
          const state = get();
          const listing = state.market.listings.find((l) => l.id === listingId);
          if (!listing) {
            pushToast('error', tr('Trop tard : cette carte vient d’être vendue', 'Too late: this card has just been sold'));
            return false;
          }
          const refund = listing.bidder === 'me' ? listing.currentBid ?? 0 : 0;
          if (state.balles + refund < listing.buyNow) {
            pushToast('error', tr(`Il te manque ${formatBalles(listing.buyNow - state.balles - refund)}`, `You are ${formatBalles(listing.buyNow - state.balles - refund)} short`));
            return false;
          }
          const card = toOwned(listing.card, Date.now());
          set((s) => ({
            balles: s.balles + refund - listing.buyNow,
            collection: [...s.collection, card],
            discovered: { ...s.discovered, [card.athleteId]: (s.discovered[card.athleteId] ?? 0) + 1 },
            primesFound: card.variant === 'prime' ? { ...s.primesFound, [card.athleteId]: (s.primesFound[card.athleteId] ?? 0) + 1 } : s.primesFound,
            market: { ...s.market, listings: s.market.listings.filter((l) => l.id !== listingId) },
            watchlist: s.watchlist.filter((id) => id !== listingId),
            stats: { ...s.stats, cardsBought: s.stats.cardsBought + 1 },
          }));
          pushToast('gold', tr(`${ATHLETES_BY_ID[card.athleteId].last} rejoint tes cartes pour ${formatBalles(listing.buyNow)}`, `${ATHLETES_BY_ID[card.athleteId].last} joins your cards for ${formatBalles(listing.buyNow)}`));
          return true;
        },

        placeBid: (listingId, amount) => {
          const state = get();
          const listing = state.market.listings.find((l) => l.id === listingId);
          if (!listing) {
            pushToast('error', tr('Cette enchère est terminée', 'This auction is over'));
            return false;
          }
          if (amount < nextMinBid(listing)) {
            pushToast('error', tr(`L’enchère minimale est de ${formatBalles(nextMinBid(listing))}`, `The minimum bid is ${formatBalles(nextMinBid(listing))}`));
            return false;
          }
          if (amount >= listing.buyNow) return get().buyListing(listingId);
          const refund = listing.bidder === 'me' ? listing.currentBid ?? 0 : 0;
          if (state.balles + refund < amount) {
            pushToast('error', tr(`Il te manque ${formatBalles(amount - state.balles - refund)}`, `You are ${formatBalles(amount - state.balles - refund)} short`));
            return false;
          }
          set((s) => ({
            balles: s.balles + refund - amount,
            market: {
              ...s.market,
              listings: s.market.listings.map((l) =>
                l.id === listingId
                  ? { ...l, currentBid: amount, bidder: 'me' as const, bidCount: l.bidCount + 1, expiresAt: Math.max(l.expiresAt, Date.now() + 30_000) }
                  : l,
              ),
            },
            watchlist: s.watchlist.includes(listingId) ? s.watchlist : [...s.watchlist, listingId],
          }));
          pushToast('info', tr(`Enchère de ${formatBalles(amount)} placée. Tu seras remboursé si quelqu’un surenchérit.`, `Bid of ${formatBalles(amount)} placed. You will be refunded if someone outbids you.`));
          return true;
        },

        toggleWatch: (listingId) =>
          set((s) => ({ watchlist: s.watchlist.includes(listingId) ? s.watchlist.filter((id) => id !== listingId) : [...s.watchlist, listingId] })),

        setTeamSlot: (slot, uid) =>
          set((s) => {
            const team = s.team.slice(0, TEAM_SIZE);
            while (team.length < TEAM_SIZE) team.push('');
            if (uid) {
              const existing = team.indexOf(uid);
              if (existing >= 0) team[existing] = '';
            }
            team[slot] = uid ?? '';
            return { team };
          }),

        setTeam: (uids) => set({ team: Array.from({ length: TEAM_SIZE }, (_, i) => uids[i] ?? '') }),

        autoTeam: () => set((s) => ({ team: autoTeamFrom(s.collection, Math.random, s.team) })),

        clearTeam: () => set({ team: Array.from({ length: TEAM_SIZE }, () => '') }),

        startMatch: (friend) => {
          const state = get();
          const cards = state.team
            .map((uid) => state.collection.find((c) => c.uid === uid))
            .filter((c): c is OwnedCard => !!c && canDuel(ATHLETES_BY_ID[c.athleteId]));
          if (cards.length < TEAM_SIZE) {
            pushToast('error', tr(`Il faut ${TEAM_SIZE} animaux dans ton équipe pour jouer`, `You need ${TEAM_SIZE} animals in your team to play`));
            return false;
          }
          const match = createDuel(
            cards.map((c) => ({ uid: c.uid, athleteId: c.athleteId, variant: c.variant })),
            state.division,
            Math.random,
            playerName(),
            friend,
          );
          set({ match });
          return true;
        },

        playMatchRound: (index) => {
          const state = get();
          if (!state.match || state.match.finished) return;
          set({ match: playDuelRound(state.match, index, Math.random).state });
        },

        finishLiveDuel: (id, result, opponent) => {
          const key = `live:${id}`;
          if (get().onlineDone.includes(key)) return;
          const reward = rewardFor(result, get().division);
          set((s) => ({
            balles: s.balles + reward,
            onlineDone: [key, ...s.onlineDone].slice(0, 400),
            stats: { ...s.stats, matchesPlayed: s.stats.matchesPlayed + 1, matchesWon: s.stats.matchesWon + (result === 'win' ? 1 : 0) },
          }));
          pushToast(
            result === 'win' ? 'gold' : 'info',
            tr(
              `${result === 'win' ? 'Victoire' : result === 'draw' ? 'Match nul' : 'Défaite'} contre ${opponent} : +${formatBalles(reward)}`,
              `${result === 'win' ? 'Victory' : result === 'draw' ? 'Draw' : 'Defeat'} against ${opponent}: +${formatBalles(reward)}`,
            ),
          );
          bumpDaily({ played: 1, won: result === 'win' ? 1 : 0 });
        },

        finishMatch: () => {
          const state = get();
          const match = state.match;
          if (!match || !match.finished) return;
          const result = duelResult(match);
          const league = !match.friend;
          // un duel entre amis rapporte des graines mais ne compte ni pour la ligue ni pour la série de victoires
          const winStreak = league ? (result === 'win' ? state.winStreak + 1 : 0) : state.winStreak;
          const reward = duelReward(result, match.division, league ? winStreak : 0);
          const step = league
            ? applyLeaguePoints(state.division, state.divisionPoints, leaguePoints(result))
            : { division: state.division, points: state.divisionPoints, promoted: false, relegated: false };
          // première fois dans cette division : un booster offert, et une carte Prime en arrivant en Légende
          const firstTime = step.promoted && step.division < state.bestDivision;
          const packs = addFreePacks(state.freePacks, firstTime ? 1 : 0);
          set((s) => ({
            match: null,
            balles: s.balles + reward + packs.credits,
            division: step.division,
            divisionPoints: step.points,
            bestDivision: Math.min(s.bestDivision, step.division),
            winStreak,
            seasonPlayed: s.seasonPlayed + (league ? 1 : 0),
            freePacks: packs.freePacks,
            stats: { ...s.stats, matchesPlayed: s.stats.matchesPlayed + 1, matchesWon: s.stats.matchesWon + (result === 'win' ? 1 : 0) },
          }));
          const bonus = league && result === 'win' && streakMultiplier(winStreak) > 1 ? tr(` (série de ${winStreak} victoires : +25 %)`, ` (${winStreak}-win streak: +25%)`) : '';
          pushToast(
            result === 'win' ? 'gold' : 'info',
            tr(
              `${result === 'win' ? 'Victoire' : result === 'draw' ? 'Match nul' : 'Défaite'} : +${formatBalles(reward)}${bonus}`,
              `${result === 'win' ? 'Victory' : result === 'draw' ? 'Draw' : 'Defeat'}: +${formatBalles(reward)}${bonus}`,
            ),
          );
          const gift = firstTime
            ? packs.overflow
              ? tr(` : un booster offert, converti en ${formatBalles(packs.credits)} (réserve pleine)`, `: a free booster, turned into ${formatBalles(packs.credits)} (stock full)`)
              : tr(' : un booster gratuit t’attend', ': a free booster is waiting for you')
            : '';
          if (step.promoted) pushToast('gold', tr(`Promotion ! Bienvenue en division ${divisionName(step.division)}${gift}`, `Promotion! Welcome to the ${divisionName(step.division)} division${gift}`));
          if (step.relegated) pushToast('error', tr(`Relégation : retour en division ${divisionName(step.division)}`, `Relegation: back to the ${divisionName(step.division)} division`));
          if (firstTime && step.division <= PRIME_DIVISION) {
            const primes = releasedAthletes().filter((a) => canBePrime(a) && canDuel(a));
            const athlete = primes[Math.floor(Math.random() * primes.length)];
            if (athlete) get().receiveOnce(`ligue:prime:${step.division}`, { athleteId: athlete.id, variant: 'prime' }, tr(`Cadeau de la Légende : ${athlete.last} en version Prime !`, `Legend gift: ${athlete.last} in its Prime version!`));
          }
          bumpDaily({ played: 1, won: result === 'win' ? 1 : 0 });
        },

        abandonMatch: () => set({ match: null }),

        toggleLock: (uid) => set((s) => ({ collection: s.collection.map((c) => (c.uid === uid ? { ...c, locked: !c.locked } : c)) })),

        reserveInstall: (enclosId, uid) => {
          const s = get();
          const enclos = s.reserve.enclos[enclosId];
          const card = s.collection.find((c) => c.uid === uid);
          const athlete = card && ATHLETES_BY_ID[card.athleteId];
          if (!enclos || !card || !athlete || enclos.uids.length >= enclos.places || !canLiveIn(athlete, enclosId)) return false;
          // un animal parti en expédition attend son retour
          if ((s.reserve.expeditions ?? []).some((e) => e.uid === uid)) return false;
          const byUid = new Map(s.collection.map((c) => [c.uid, c]));
          // une seule carte par espèce dans toute la réserve
          for (const other of reservedUids(s.reserve)) if (other === uid || byUid.get(other)?.athleteId === card.athleteId) return false;
          const reserve = bankReserve(s, Date.now());
          set({ reserve: { ...reserve, enclos: { ...reserve.enclos, [enclosId]: { ...enclos, uids: [...enclos.uids, uid] } } } });
          return true;
        },

        reserveRemove: (uid) => {
          const s = get();
          if (!reservedUids(s.reserve).has(uid)) return;
          const reserve = bankReserve(s, Date.now());
          const enclos = Object.fromEntries(Object.entries(reserve.enclos).map(([id, e]) => [id, { ...e!, uids: e!.uids.filter((u) => u !== uid) }]));
          set({ reserve: { ...reserve, enclos } });
        },

        reserveCollect: (now = Date.now()) => {
          const s = get();
          const amount = billetterie(s.reserve, reserveRateOf(s), now);
          const visitors = s.reserve.visitors + amount;
          // les récompenses des niveaux gagnés avec ces visiteurs
          const due = levelRewardsDue(s.reserve.levelPaid ?? 1, visitors);
          const packs = addFreePacks(s.freePacks, due.boosters);
          set({
            balles: s.balles + amount + due.credits + packs.credits,
            freePacks: packs.freePacks,
            reserve: { ...s.reserve, pending: 0, since: now, visitors, levelPaid: Math.max(due.level, s.reserve.levelPaid ?? 1) },
          });
          if (due.credits || due.boosters) {
            const gifts = [
              due.credits ? formatBalles(due.credits) : '',
              due.boosters ? tr(`${due.boosters} booster${due.boosters > 1 ? 's' : ''} gratuit${due.boosters > 1 ? 's' : ''}`, `${due.boosters} free booster${due.boosters > 1 ? 's' : ''}`) : '',
            ]
              .filter(Boolean)
              .join(tr(' et ', ' and '));
            pushToast('gold', tr(`Ta réserve passe au niveau ${due.level} ! Récompense : ${gifts}.`, `Your reserve reaches level ${due.level}! Reward: ${gifts}.`));
          }
          if (packs.overflow) pushToast('info', overflowText(packs.overflow, packs.credits));
          return amount;
        },

        reserveUpgradeCaisse: () => {
          const s = get();
          const next = BILLETTERIE_STEPS[(s.reserve.caisse ?? 0) + 1];
          if (!next || s.balles < next.price) return false;
          // ce qui a déjà été compté reste à la billetterie
          const reserve = bankReserve(s, Date.now());
          set({ balles: s.balles - next.price, reserve: { ...reserve, caisse: (s.reserve.caisse ?? 0) + 1 } });
          return true;
        },

        reserveRefreshRequests: (now = Date.now()) => {
          const s = get();
          const day = dayKey(now);
          if (s.reserve.requests?.day === day) return;
          const away = new Set((s.reserve.expeditions ?? []).map((e) => e.uid));
          const list = dailyRequests(day, s.reserve, s.collection.filter((c) => !away.has(c.uid)), levelOf(s.reserve.visitors).level);
          set({ reserve: { ...s.reserve, requests: { day, list, done: [] } } });
        },

        reserveClaimRequest: (index) => {
          const s = get();
          const requests = s.reserve.requests;
          const request = requests?.list[index];
          if (!requests || !request || requests.done.includes(index) || requests.day !== dayKey(Date.now())) return false;
          const byUid = new Map(s.collection.map((c) => [c.uid, c]));
          const { have, need } = requestProgress(request, s.reserve, (uid) => byUid.get(uid));
          if (have < need) return false;
          set({ balles: s.balles + request.reward, reserve: { ...s.reserve, requests: { ...requests, done: [...requests.done, index] } } });
          pushToast('gold', tr(`Demande remplie : +${formatBalles(request.reward)}`, `Request fulfilled: +${formatBalles(request.reward)}`));
          return true;
        },

        reserveSendExpedition: (uid, kind) => {
          const s = get();
          const card = s.collection.find((c) => c.uid === uid);
          const away = s.reserve.expeditions ?? [];
          if (!card || !EXPEDITIONS_BY_ID[kind] || !canExplore(ATHLETES_BY_ID[card.athleteId]) || busyUids(s.reserve).has(uid) || away.length >= MAX_EXPEDITIONS) return false;
          set({ reserve: { ...s.reserve, expeditions: [...away, { uid, kind, start: Date.now() }] }, team: s.team.map((t) => (t === uid ? '' : t)) });
          return true;
        },

        reserveEndExpedition: (uid, now = Date.now()) => {
          const s = get();
          const trip = (s.reserve.expeditions ?? []).find((e) => e.uid === uid);
          if (!trip) return null;
          const reserve = { ...s.reserve, expeditions: (s.reserve.expeditions ?? []).filter((e) => e.uid !== uid) };
          const card = s.collection.find((c) => c.uid === uid);
          if (now < expeditionEnd(trip) || !card) {
            set({ reserve });
            return null;
          }
          const credits = expeditionCredits(card, trip.kind);
          const found = Math.random() < EXPEDITIONS_BY_ID[trip.kind].cardChance ? openPack({ ...FREE_PACK, size: 1 }, Math.random)[0] : null;
          const extra = found ? [toOwned(found, now)] : [];
          const discovered = found ? { ...s.discovered, [found.athleteId]: (s.discovered[found.athleteId] ?? 0) + 1 } : s.discovered;
          const pack = rollExpeditionPack(trip.kind, Math.random);
          const giftPacks = pack && packById(pack) ? [...(reserve.giftPacks ?? []), pack] : reserve.giftPacks;
          set({ reserve: { ...reserve, giftPacks }, balles: s.balles + credits, collection: [...s.collection, ...extra], discovered });
          return { credits, card: extra[0] ?? null, pack: pack && packById(pack) ? pack : null };
        },

        reserveOpenGiftPack: (packId) => {
          const s = get();
          const list = s.reserve.giftPacks ?? [];
          const i = list.indexOf(packId);
          const pack = packById(packId);
          if (i < 0 || !pack || s.opening) return false;
          set({ reserve: { ...s.reserve, giftPacks: [...list.slice(0, i), ...list.slice(i + 1)] } });
          addCards(drawPack(pack), pack);
          return true;
        },

        reserveReceiveVisitors: (visitors) => {
          if (visitors <= 0) return;
          set((s) => ({ reserve: { ...s.reserve, pending: s.reserve.pending + Math.round(visitors) } }));
        },

        reserveUnlock: (enclosId) => {
          const s = get();
          const def = ENCLOS_BY_ID[enclosId];
          if (!def || s.reserve.enclos[enclosId] || s.balles < def.price) return false;
          set({ balles: s.balles - def.price, reserve: { ...s.reserve, enclos: { ...s.reserve.enclos, [enclosId]: { places: START_PLACES, uids: [] } } } });
          return true;
        },

        reserveBuyPlace: (enclosId) => {
          const s = get();
          const enclos = s.reserve.enclos[enclosId];
          if (!enclos || enclos.places >= MAX_PLACES) return false;
          const price = placePrice(enclos.places);
          if (s.balles < price) return false;
          set({ balles: s.balles - price, reserve: { ...s.reserve, enclos: { ...s.reserve.enclos, [enclosId]: { ...enclos, places: enclos.places + 1 } } } });
          return true;
        },

        setAvatar: (athleteId) => set({ avatar: athleteId }),
        setBanner: (bannerId) => set({ banner: bannerId }),

        setFavorite: (slot, uid) =>
          set((s) => {
            const favorites = Array.from({ length: FAVORITES_SIZE }, (_, i) => s.favorites[i] ?? '');
            // une carte n'occupe qu'un emplacement : elle quitte l'ancien si on la place ailleurs
            const next = favorites.map((current) => (uid && current === uid ? '' : current));
            next[slot] = uid ?? '';
            return { favorites: next };
          }),

        claimObjective: (id) => {
          const state = get();
          const objective = OBJECTIVES.find((o) => o.id === id);
          if (!objective || state.claimed.includes(id)) return;
          const [done, total] = objective.progress(state);
          if (done < total) return;
          set((s) => ({ balles: s.balles + objective.reward, claimed: [...s.claimed, id] }));
          pushToast('gold', tr(`Objectif réussi : +${formatBalles(objective.reward)}`, `Goal done: +${formatBalles(objective.reward)}`));
        },

        claimDaily: (id) => {
          const now = Date.now();
          const daily = dailyFor(get().daily, now);
          const objective = dailyObjectives(daily.day, isReleased(2, now), isReleased(3, now)).find((o) => o.id === id);
          if (!objective || daily.claimed.includes(id) || !isDailyDone(objective, daily)) return;
          set((s) => ({ balles: s.balles + objective.reward, daily: { ...daily, claimed: [...daily.claimed, id] } }));
          pushToast('gold', tr(`Objectif du jour : +${formatBalles(objective.reward)}`, `Daily goal: +${formatBalles(objective.reward)}`));
        },

        claimDailyBonus: () => {
          const now = Date.now();
          const daily = dailyFor(get().daily, now);
          const all = dailyObjectives(daily.day, isReleased(2, now), isReleased(3, now));
          if (daily.bonus || !all.every((o) => daily.claimed.includes(o.id))) return;
          set((s) => ({ balles: s.balles + DAILY_BONUS, daily: { ...daily, bonus: true } }));
          pushToast('gold', tr(`Les trois objectifs du jour sont remplis : bonus de ${formatBalles(DAILY_BONUS)} !`, `All three daily goals done: ${formatBalles(DAILY_BONUS)} bonus!`));
        },

        toggleMute: () => set((s) => ({ muted: !s.muted })),
        toggleMusic: () => set((s) => ({ musicOff: !s.musicOff })),
        toast: pushToast,
        dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
        resetGame: () => set({ ...initialState(Date.now()) }),

        claimBoosterBadge: () => {
          const state = get();
          const due = dueBoosterMilestone(state.stats.packsOpened, state.badges ?? {});
          const pack = due && packById(due.pack);
          if (!due || !pack || state.opening) return false;
          set((s) => ({ badges: { ...s.badges, [due.badge]: Date.now() } }));
          pushToast(
            'gold',
            tr(
              `Badge ${due.count} boosters : tu as ouvert ${due.count} boosters ! Cadeau : un ${pack.name} offert`,
              `${due.count} boosters badge: you opened ${due.count} boosters! Gift: a free ${pack.name}`,
            ),
          );
          addCards(drawPack(pack), pack);
          return true;
        },

        openAvent: (day) => {
          const now = Date.now();
          const state = get();
          const entry = AVENT[day - 1];
          if (!entry || state.opening || !canOpenAvent(state.avent, day, now)) return null;
          set({ avent: markAvent(state.avent, day, now) });
          const reward = entry.reward;
          const label = tr(`Calendrier de l’Avent, ${day === 1 ? '1er' : day} décembre`, `Advent calendar, December ${day}`);
          if (reward.kind === 'credits') {
            set((s) => ({ balles: s.balles + reward.amount }));
            pushToast('gold', `${label} : +${formatBalles(reward.amount)}`);
          } else if (reward.kind === 'boosters') {
            // ceux qui tiennent dans la réserve y vont ; les autres ne sont pas changés en crédits : ils s'ouvrent tout de
            // suite, chacun son booster, l'un après l'autre
            const packs = addFreePacks(get().freePacks, reward.count);
            set({ freePacks: packs.freePacks });
            if (packs.overflow) {
              const pack = freePackOf(3, now);
              for (let i = 0; i < packs.overflow; i++) addCards(drawPack(pack), pack, true);
              if (packs.overflow < reward.count) {
                const n = reward.count - packs.overflow;
                pushToast('gold', tr(`${label} : ${n} booster${n > 1 ? 's' : ''} gratuit${n > 1 ? 's' : ''} dans ta réserve`, `${label}: ${n} free booster${n > 1 ? 's' : ''} in your stock`));
              }
            } else {
              pushToast('gold', tr(`${label} : ${reward.count} boosters gratuits`, `${label}: ${reward.count} free boosters`));
            }
          } else if (reward.kind === 'energie') {
            const pioche = rechargePioche(get().pioche ?? emptyPioche(now), now);
            if (pioche.energy >= PIOCHE_MAX) {
              // jauge déjà pleine : des crédits à la place
              set((s) => ({ pioche, balles: s.balles + AVENT_ENERGY_CREDITS }));
              pushToast('gold', tr(`${label} : ton énergie miracle était déjà pleine, voici +${formatBalles(AVENT_ENERGY_CREDITS)}`, `${label}: your miracle energy was already full, here is +${formatBalles(AVENT_ENERGY_CREDITS)}`));
            } else {
              set({ pioche: { ...pioche, energy: PIOCHE_MAX, nextAt: now + PIOCHE_INTERVAL } });
              pushToast('gold', tr(`${label} : énergie miracle au maximum`, `${label}: miracle energy at maximum`));
            }
          } else {
            addCards(drawPack(reward.pack), reward.pack);
          }
          return entry;
        },

        escrowCard: (uid) => {
          const card = get().collection.find((c) => c.uid === uid);
          if (!card || card.locked || busyUids(get().reserve).has(uid)) return null;
          set((s) => ({
            collection: s.collection.filter((c) => c.uid !== uid),
            team: s.team.map((t) => (t === uid ? '' : t)),
            favorites: s.favorites.map((f) => (f === uid ? '' : f)),
          }));
          return card;
        },

        restoreCard: (card) => set((s) => ({ collection: s.collection.some((c) => c.uid === card.uid) ? s.collection : [...s.collection, card] })),

        receiveOnce: (key, face, text) => {
          if (get().onlineDone.includes(key) || !ATHLETES_BY_ID[face.athleteId]) return false;
          const card = toOwned(face, Date.now());
          set((s) => ({
            collection: [...s.collection, card],
            discovered: { ...s.discovered, [card.athleteId]: (s.discovered[card.athleteId] ?? 0) + 1 },
            primesFound: card.variant === 'prime' ? { ...s.primesFound, [card.athleteId]: (s.primesFound[card.athleteId] ?? 0) + 1 } : s.primesFound,
            onlineDone: [key, ...s.onlineDone].slice(0, 400),
          }));
          pushToast('gold', text);
          return true;
        },

        receiveAdminCredits: (key, amount) => {
          if (get().onlineDone.includes(key) || !(amount > 0)) return false;
          set((s) => ({ balles: s.balles + amount, onlineDone: [key, ...s.onlineDone].slice(0, 400) }));
          pushToast('gold', tr(`Cadeau de l’administrateur : ${formatBalles(amount)} offerts !`, `Gift from the administrator: ${formatBalles(amount)} for free!`));
          return true;
        },

        receiveAdminPack: (key, packId) => {
          const state = get();
          const pack = packById(packId);
          if (state.onlineDone.includes(key) || !pack || state.opening) return false;
          set((s) => ({ onlineDone: [key, ...s.onlineDone].slice(0, 400) }));
          pushToast('gold', tr(`Cadeau de l’administrateur : un ${pack.name} offert !`, `Gift from the administrator: a free ${pack.name}!`));
          addCards(drawPack(pack), pack);
          return true;
        },

        settleOnline: (role, listing) => {
          const key = `${role}:${listing.id}`;
          if (get().onlineDone.includes(key)) return false;
          const athlete = ATHLETES_BY_ID[listing.card.athleteId];
          if (!athlete) return false;
          const done = (s: GameState) => [key, ...s.onlineDone].slice(0, 400);
          if (role === 'sell') {
            const net = netAfterTax(listing.price);
            set((s) => ({ balles: s.balles + net, onlineDone: done(s), stats: { ...s.stats, cardsSold: s.stats.cardsSold + 1 } }));
            pushToast('gold', tr(`${listing.buyer ?? 'Un joueur'} a acheté ton ${athlete.last} : +${formatBalles(net)}`, `${listing.buyer ?? 'A player'} bought your ${athlete.last}: +${formatBalles(net)}`));
            return true;
          }
          const card = toOwned(listing.card, Date.now());
          if (role === 'buy') {
            set((s) => ({
              balles: Math.max(0, s.balles - listing.price),
              collection: [...s.collection, card],
              discovered: { ...s.discovered, [card.athleteId]: (s.discovered[card.athleteId] ?? 0) + 1 },
              primesFound: card.variant === 'prime' ? { ...s.primesFound, [card.athleteId]: (s.primesFound[card.athleteId] ?? 0) + 1 } : s.primesFound,
              onlineDone: done(s),
              stats: { ...s.stats, cardsBought: s.stats.cardsBought + 1 },
            }));
            pushToast('gold', tr(`${athlete.last} rejoint tes cartes pour ${formatBalles(listing.price)}`, `${athlete.last} joins your cards for ${formatBalles(listing.price)}`));
            return true;
          }
          set((s) => ({ collection: [...s.collection, card], onlineDone: done(s) }));
          pushToast(
            'info',
            listing.expired
              ? tr(`${athlete.last} n’a pas trouvé preneur : la carte revient dans tes cartes`, `${athlete.last} found no buyer: the card is back with your cards`)
              : tr(`${athlete.last} est retiré du marché et revient dans tes cartes`, `${athlete.last} is off the market and back with your cards`),
          );
          return true;
        },
      };
    },
    {
      // AnimalCards a sa propre sauvegarde (même si AthletiCards est publié sur le même domaine)
      name: SAVE_NAME,
      version: SAVE_VERSION,
      storage: deferredStorage(createJSONStorage(() => safeStorage)),
      migrate: (persisted, version) => {
        let state = persisted as GameState;
        // versions 5, 7, 8, 9, 11, 20, 24 et 25 : des espèces sont remplacées par une autre ; les cartes déjà obtenues deviennent
        // la nouvelle espèce (identifiants remplacés partout dans la sauvegarde). Avant le nettoyage des espèces
        // inconnues (versions 4 et 11).
        const replacements = {
          ...(version < 5 ? ESPECES_REMPLACEES : {}),
          ...(version < 7 ? ICONES_REMPLACEES : {}),
          ...(version < 8 ? PREHISTOIRE_REMPLACEE : {}),
          ...(version < 9 ? ICONES_RETIREES : {}),
          ...(version < 11 ? SERIE2_REMPLACEES : {}),
          ...(version < 20 ? SERIE1_RETIREES : {}),
          ...(version < 24 ? SERIE2_RETIREES : {}),
          ...(version < 25 ? SERIE1_RETIREES_DEC : {}),
        };
        if (Object.keys(replacements).length) {
          let text = JSON.stringify(state);
          for (const [from, to] of Object.entries(replacements)) text = text.replaceAll(`"${from}"`, `"${to}"`);
          state = JSON.parse(text) as GameState;
        }
        // version 8 : le T. rex et le mammouth avaient une version Prime, pas le lion de l'Atlas qui les remplace ;
        // version 10 : plus de Reverse pour les Communes, les Peu communes et les Icônes (elles deviennent classiques) ;
        // version 11 : une espèce remplacée de la Série 2 n'a pas forcément la rareté de celle d'avant
        if (version < 11) state = dropInvalidPrimes(state);
        if (version < 3) {
          // version 3 : les cartes Mythe ne sont plus que des créatures fantastiques. Chaque sanctuaire ou divinité
          // déjà obtenu devient la créature de la même famille (identifiants remplacés partout dans la sauvegarde).
          let text = JSON.stringify(state);
          for (const [from, to] of Object.entries(MYTHES_REMPLACES)) text = text.replaceAll(`"mythe-${from}"`, `"mythe-${to}"`);
          state = JSON.parse(text) as GameState;
          // un match en cours avec d'anciens Mythes est abandonné
          state.match = null;
        }
        if (version < 6) {
          let text = JSON.stringify(state);
          for (const [from, to] of Object.entries(CARTES_REMPLACEES_V6)) text = text.replaceAll(`"${from}"`, `"${to}"`);
          state = dropInvalidPrimes(JSON.parse(text) as GameState);
          // l'Arène devient le Duel de records : un ancien match en cours est abandonné, l'emplacement Mythe disparaît
          if (state.match && (state.match as { kind?: string }).kind !== 'duel') state.match = null;
          delete (state as { mythe?: string }).mythe;
        }
        if (version < 2) {
          // avant la version 2, n'importe quelle carte pouvait sortir en Prime :
          // seules les espèces vedettes gardent la leur
          state = dropInvalidPrimes(state);
        }
        if (version < 15 && state.match) {
          // version 15 : « Vit près des humains », « Carte du Mexique » et « Animal domestique » sont retirées ;
          // dans un duel en cours, elles deviennent « Le plus lourd »
          let text = JSON.stringify(state.match);
          for (const id of ['pres-des-humains', 'mexique', 'domestique']) text = text.replaceAll(`"${id}"`, '"lourd"');
          state.match = JSON.parse(text) as GameState['match'];
        }
        if (version < 14 && state.match) {
          // version 14 : les questions sur le nom sont retirées ; dans un duel en cours, elles deviennent « Le plus lourd »
          state.match = JSON.parse(JSON.stringify(state.match).replaceAll('"nom-long"', '"lourd"').replaceAll('"nom-court"', '"lourd"')) as GameState['match'];
        }
        if (version < 13 && state.match) {
          // version 13 : la question « Le nom le plus court » est retirée ; dans un duel en cours, elle devient
          // « Le nom le plus long »
          state.match = JSON.parse(JSON.stringify(state.match).replaceAll('"nom-court"', '"nom-long"')) as GameState['match'];
        }
        if (version < 12 && state.match) {
          // version 12 : la question « Le plus célèbre » est retirée des duels ; dans un duel en cours, elle devient
          // « Le plus lourd »
          state.match = JSON.parse(JSON.stringify(state.match).replaceAll('"celebre"', '"lourd"')) as GameState['match'];
        }
        if (version < 11) {
          // version 4 : des espèces ont été retirées du jeu. Leurs cartes disparaissent de la réserve, du marché,
          // de l'équipe et de l'album, et les graines de leur revente rapide sont rendues au joueur. Refait en
          // version 11 : une carte inconnue restée dans une sauvegarde empêcherait le jeu de s'ouvrir.
          const known = (id: string) => !!ATHLETES_BY_ID[id];
          const gone = state.collection.filter((card) => !known(card.athleteId));
          const goneUids = new Set(gone.map((card) => card.uid));
          state.balles += gone.length * REMOVED_CARD_REFUND;
          state.collection = state.collection.filter((card) => known(card.athleteId));
          state.team = (state.team ?? []).map((uid) => (goneUids.has(uid) ? '' : uid));
          state.discovered = Object.fromEntries(Object.entries(state.discovered ?? {}).filter(([id]) => known(id)));
          state.primesFound = Object.fromEntries(Object.entries(state.primesFound ?? {}).filter(([id]) => known(id)));
          state.recentPacks = (state.recentPacks ?? []).map((ids) => ids.filter(known));
          state.market = {
            ...state.market,
            listings: state.market.listings.filter((listing) => known(listing.card.athleteId)),
            myListings: state.market.myListings.filter((listing) => known(listing.card.athleteId)),
          };
          if (state.stats.bestPull && !known(state.stats.bestPull.athleteId)) state.stats = { ...state.stats, bestPull: undefined };
          if (version < 4 || gone.length) state.match = null;
        }
        // version 16 : Ma Réserve (forêt et savane ouvertes, rien d'installé)
        if (version < 16 || !state.reserve) state.reserve = emptyReserve(Date.now());
        // version 17 : 5 places au plus par enclos (8 avant) ; les places en trop sont remboursées et les derniers
        // animaux installés en trop retournent dans la collection
        if (version < 17) {
          for (const enclos of Object.values(state.reserve.enclos)) {
            if (!enclos || enclos.places <= MAX_PLACES) continue;
            for (let p = MAX_PLACES; p < enclos.places; p++) state.balles += placePrice(p);
            enclos.places = MAX_PLACES;
            enclos.uids = enclos.uids.slice(0, MAX_PLACES);
          }
        }
        // version 19 : la Maison nocturne devient l'enclos de la Montagne (même place, mêmes places achetées) ; les
        // animaux qui vivaient sous terre retournent dans la collection, à réinstaller dans l'enclos de leur région
        if (version < 19) {
          const enclos = state.reserve.enclos as Record<string, { places: number; uids: string[] } | undefined>;
          const old = enclos.nocturne;
          delete enclos.nocturne;
          if (old && !enclos.montagne) enclos.montagne = { places: old.places, uids: [] };
        }
        // version 21 : les décors payants de la réserve (vendus quelques heures) sont retirés et remboursés
        if (version < 21) {
          const PRICES: Record<string, number> = { fontaine: 2_000, glaces: 4_000, piquenique: 7_000, jeux: 12_000, fleurs: 20_000, statue: 35_000 };
          const old = state.reserve as ReserveState & { decor?: string[] };
          for (const id of old.decor ?? []) state.balles += PRICES[id] ?? 0;
          delete old.decor;
        }
        // version 18 : chaque enclos n'accueille plus que les animaux de ses milieux (fin des espèces « partout » dans
        // tous les enclos et des animaux de nuit dans la Maison nocturne) : les autres retournent dans la collection
        if (version < 18) {
          const byUid = new Map(state.collection.map((card) => [card.uid, card]));
          for (const [id, enclos] of Object.entries(state.reserve.enclos)) {
            if (!enclos) continue;
            enclos.uids = enclos.uids.filter((uid) => {
              const athlete = ATHLETES_BY_ID[byUid.get(uid)?.athleteId ?? ''];
              return !!athlete && canLiveIn(athlete, id as EnclosId);
            });
          }
        }
        // version 22 : la ligue passe de 10 à 14 divisions (Requin de diamant, rubis et Baleine bleue mythique ajoutés
        // au-dessus du Tigre de diamant) : les numéros sont décalés de 4, chacun garde son blason (le Lion légendaire
        // devient le Requin de diamant, juste au-dessus du Tigre) ; la première saison de ligue commence
        // Le décalage ne se fait qu'une fois : une partie déjà passée aux 14 divisions a un `bestDivision`. Un onglet
        // resté ouvert avec l'ancien jeu (version 21) pouvait reprendre une partie à 14 divisions puis la renvoyer
        // marquée « version 21 » : sans ce garde-fou, elle était décalée une deuxième fois (Platine → Bronze).
        if (version < 22 && state.bestDivision === undefined) {
          const shift = DIVISION_COUNT - 10;
          state.division = Math.min(DIVISION_COUNT, (state.division ?? 10) + shift);
          state.bestDivision = state.division;
          state.winStreak = 0;
          state.leagueSeason = seasonKey(Date.now());
          state.seasonPlayed = 0;
          if (state.match) state.match = { ...state.match, division: Math.min(DIVISION_COUNT, state.match.division + shift) };
        }
        // version 23 : réparation des parties décalées deux fois (voir plus haut). La division perdue n'a laissé aucune
        // trace : on rend celle que les duels joués permettent d'atteindre (règles identiques sous le rubis), si elle est
        // meilleure. Seulement pendant la première saison (novembre 2026), avant toute descente de fin de saison.
        if (version < 23 && state.leagueSeason === '2026-11' && state.stats) {
          const earned = divisionFromDuels(state.stats.matchesPlayed ?? 0, state.stats.matchesWon ?? 0);
          if (earned < state.division) {
            state.division = earned;
            state.divisionPoints = 0;
            state.bestDivision = Math.min(state.bestDivision ?? earned, earned);
            state.leagueRepaired = earned;
          }
        }
        return state;
      },
      partialize: (state) => {
        // les notifications et l'ouverture en cours ne sont pas sauvegardées
        const { toasts: _toasts, opening: _opening, nextOpenings: _nextOpenings, ...rest } = state;
        void _toasts;
        void _opening;
        void _nextOpenings;
        return rest;
      },
    },
  ),
);

// Actions du joueur : chaque action qui change la partie compte une fois, sauf celles que le jeu fait tout seul
// (le temps qui passe, les notifications, les règlements du marché et des échanges en ligne, les visiteurs offerts…).
const PASSIVE = new Set([
  'tick',
  'toast',
  'dismissToast',
  'closeOpening',
  'settleOnline',
  'receiveOnce',
  'restoreCard',
  'reserveReceiveVisitors',
  'reserveRefreshRequests',
  'claimBoosterBadge',
]);
{
  const counted: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(useGame.getState())) {
    if (typeof value !== 'function' || PASSIVE.has(key)) continue;
    const action = value as (...args: unknown[]) => unknown;
    counted[key] = (...args: unknown[]) => {
      const before = useGame.getState();
      const result = action(...args);
      const after = useGame.getState();
      if (after !== before) useGame.setState({ actions: (after.actions ?? 0) + 1 });
      return result;
    };
  }
  useGame.setState(counted as Partial<GameState>);
}

// Badges de collection : dès qu'une famille de l'album est complète (booster, marché, échange, partie rechargée…),
// son badge est gagné pour de bon, avec une notification.
function awardBadges(state: GameState) {
  const earned = newBadges(state.discovered, state.badges ?? {});
  if (!earned.length) return;
  const now = Date.now();
  useGame.setState({ badges: { ...state.badges, ...Object.fromEntries(earned.map((badge) => [badge.id, now])) } });
  for (const badge of earned) useGame.getState().toast('gold', badge.text);
}

// Pendant l'ouverture d'un booster, le badge attend que le booster soit refermé : sa notification dévoilerait
// sinon les cartes avant qu'on les ait retournées.
useGame.subscribe((state, previous) => {
  if (state.opening) return;
  if (previous.opening) for (const text of heldDailyToasts.splice(0)) state.toast('gold', text);
  if (state.discovered !== previous.discovered || previous.opening) awardBadges(state);
  // 500e, 1000e ou 2000e booster refermé : son badge, et son pack offert s'ouvre aussitôt
  if (state.stats.packsOpened !== previous.stats.packsOpened || previous.opening || state.badges !== previous.badges) claimBoosterBadge();
});
// la sauvegarde du navigateur est relue avant cet abonnement : on vérifie aussi la partie chargée
awardBadges(useGame.getState());

/** Badge d'ouverture, s'il en est un de dû et qu'aucun booster n'est à l'écran. */
function claimBoosterBadge() {
  const state = useGame.getState();
  if (!state.opening && dueBoosterMilestone(state.stats.packsOpened, state.badges ?? {})) state.claimBoosterBadge();
}
claimBoosterBadge();

// Réparation de la ligue (version 23) : on prévient le joueur une fois, dès que sa partie réparée est chargée
// (au démarrage ou en reprenant celle du compte).
function announceLeagueRepair(state: GameState) {
  if (!state.leagueRepaired) return;
  const division = state.leagueRepaired;
  useGame.setState({ leagueRepaired: undefined });
  state.toast('gold', tr(`Ligue réparée : une erreur de sauvegarde t’avait fait redescendre. Te revoilà en division ${divisionName(division)} !`, `League fixed: a save error had sent you down. You are back in the ${divisionName(division)} division!`));
}
useGame.subscribe((state) => announceLeagueRepair(state));
announceLeagueRepair(useGame.getState());

/**
 * Graines offertes à la compilation : VITE_GRAINES=100000000 (page d'aperçu, version de test) fixe ce solde une seule
 * fois par navigateur, au premier lancement ; ensuite les graines se dépensent normalement. Il n'existe aucune commande
 * pour se donner des graines (ni dans l'adresse, ni dans la console) : sur le site public, les joueurs échangent au
 * marché en ligne.
 */
const OFFERED = Number(import.meta.env.VITE_GRAINES ?? 0);

/** Fixe le solde à un montant précis. */
function setSolde(amount: number) {
  const value = Math.max(0, Math.round(amount));
  useGame.setState({ unlimited: false, balles: value });
  useGame.getState().toast('gold', tr(`Solde fixé à ${formatBalles(value)}`, `Balance set to ${formatBalles(value)}`));
}

// Une partie restée en crédits illimités (l'ancienne commande de triche) repart au solde de départ, ou aux graines
// offertes de cette version.
const leaveUnlimited = (state: GameState) => {
  if (state.unlimited) useGame.setState({ unlimited: false, balles: OFFERED > 0 ? OFFERED : START_BALLES });
};
useGame.subscribe(leaveUnlimited);
// la sauvegarde du navigateur est relue avant cet abonnement : on vérifie aussi la partie chargée
leaveUnlimited(useGame.getState());

if (typeof window !== 'undefined' && OFFERED > 0) {
  const key = 'animalcards-graines-offertes';
  let already: string | null = null;
  try {
    already = window.localStorage.getItem(key);
  } catch {
    // stockage indisponible : on offre les graines à chaque lancement
  }
  if (already !== String(OFFERED)) {
    setSolde(OFFERED);
    try {
      window.localStorage.setItem(key, String(OFFERED));
    } catch {
      // idem
    }
  }
}

/** La sauvegarde telle qu'elle est stockée (« { state, version } » en JSON), pour l'envoyer au compte du joueur. */
export function readSave(): string | null {
  flushSave();
  return safeStorage.getItem(SAVE_NAME) as string | null;
}

/** Remplace la partie par une sauvegarde venue du compte du joueur (migrée si elle vient d'une ancienne version). */
export async function writeSave(raw: string): Promise<void> {
  // la partie en attente d'écriture est remplacée : elle est écrite d'abord, puis écrasée
  flushSave();
  safeStorage.setItem(SAVE_NAME, raw);
  await useGame.persist.rehydrate();
}

export { formatBalles };
