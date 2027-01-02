import { create } from 'zustand';
import type { CardFace, OwnedCard, SportId } from '../engine/types';
import type { Tier } from '../engine/cards';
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
  rarity: Tier | '';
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
  /** rareté demandée depuis l'accueil : la Collection s'ouvre sur « Mes cartes » filtrée sur elle, puis l'oublie */
  collectionRarity: Tier | '';
  setTab: (tab: Tab) => void;
  openDetail: (target: DetailTarget) => void;
  closeDetail: () => void;
  setMarketFilters: (patch: Partial<MarketFilters>) => void;
  setMarketTab: (tab: UiState['marketTab']) => void;
  searchMarketFor: (athleteName: string) => void;
  showCollectionRarity: (rarity: Tier) => void;
  clearCollectionRarity: () => void;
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
  collectionRarity: '',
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
  showCollectionRarity: (rarity) => {
    try {
      window.history.replaceState(null, '', '#collection');
    } catch {
      /* rien */
    }
    set({ tab: 'collection', collectionRarity: rarity, detail: null });
    window.scrollTo({ top: 0 });
  },
  clearCollectionRarity: () => set({ collectionRarity: '' }),
}));
