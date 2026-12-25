import { create } from 'zustand';
import type { CardFace, OwnedCard, RarityId, SportId } from '../engine/types';
import { reserveEnabled } from '../engine/reserve';

export type Tab = 'boosters' | 'collection' | 'reserve' | 'mercato' | 'matchs' | 'boutique' | 'profil';

export interface DetailTarget {
  card: CardFace | OwnedCard;
  /** annonce du marché d'où vient la carte */
  listingId?: string;
  /** carte de l'album pas encore obtenue : elle reste sombre dans la fiche */
  unknown?: boolean;
}

export interface MarketFilters {
  query: string;
  sport: SportId | '';
  rarity: RarityId | '';
  prime: boolean;
  icons: boolean;
  maxPrice: number | null;
  /** seulement les espèces pas encore découvertes */
  missing: boolean;
  /** 0 : toutes les séries */
  serie: number;
  sort: 'ending' | 'deal' | 'price-asc' | 'price-desc' | 'number';
}

interface UiState {
  tab: Tab;
  detail: DetailTarget | null;
  marketFilters: MarketFilters;
  marketTab: 'buy' | 'mine' | 'watch';
  setTab: (tab: Tab) => void;
  openDetail: (target: DetailTarget) => void;
  closeDetail: () => void;
  setMarketFilters: (patch: Partial<MarketFilters>) => void;
  setMarketTab: (tab: UiState['marketTab']) => void;
  searchMarketFor: (athleteName: string) => void;
  /** joueur dont la collection est ouverte dans l'onglet Joueurs de la collection (null : la liste des joueurs) */
  viewedPlayer: string | null;
  /** ouvre la collection d'un joueur (null : revient à la liste) */
  viewPlayer: (id: string | null) => void;
}

const TABS: Tab[] = ['boosters', 'collection', 'reserve', 'mercato', 'matchs', 'boutique', 'profil'];

function tabFromHash(): Tab {
  try {
    const hash = window.location.hash.replace('#', '') as Tab;
    if (hash === 'reserve' && !reserveEnabled()) return 'boosters';
    return TABS.includes(hash) ? hash : 'boosters';
  } catch {
    return 'boosters';
  }
}

export const DEFAULT_FILTERS: MarketFilters = { query: '', sport: '', rarity: '', prime: false, icons: false, maxPrice: null, missing: false, serie: 0, sort: 'ending' };

export const useUi = create<UiState>()((set) => ({
  tab: tabFromHash(),
  detail: null,
  marketFilters: DEFAULT_FILTERS,
  marketTab: 'buy',
  setTab: (tab) => {
    try {
      window.history.replaceState(null, '', `#${tab}`);
    } catch {
      /* rien */
    }
    set({ tab });
    window.scrollTo({ top: 0 });
  },
  openDetail: (detail) => set({ detail }),
  closeDetail: () => set({ detail: null }),
  setMarketFilters: (patch) => set((s) => ({ marketFilters: { ...s.marketFilters, ...patch } })),
  setMarketTab: (marketTab) => set({ marketTab }),
  searchMarketFor: (athleteName) =>
    set({ tab: 'mercato', marketTab: 'buy', detail: null, marketFilters: { ...DEFAULT_FILTERS, query: athleteName } }),
  viewedPlayer: null,
  viewPlayer: (viewedPlayer) => {
    if (viewedPlayer) {
      try {
        window.history.replaceState(null, '', '#collection');
      } catch {
        /* rien */
      }
      set({ tab: 'collection', viewedPlayer, detail: null });
      window.scrollTo({ top: 0 });
    } else set({ viewedPlayer: null });
  },
}));
