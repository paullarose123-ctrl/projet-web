import { create } from 'zustand';

// Langue du jeu : français ou anglais.
// - Le texte français reste écrit dans le code, l'anglais à côté : tr('Ouvrir un booster', 'Open a booster').
// - Le choix du joueur est retenu sur son appareil ; sans choix, l'anglais pour un navigateur qui n'est pas en français.
// - Au changement de langue, App redessine tout l'écran (clé sur la racine) : tr() se relit à chaque rendu.
// - Les textes calculés une seule fois au chargement (constantes de module) passent par des fonctions ou des getters.

export type Lang = 'fr' | 'en';

/**
 * Le bouton de langue est visible, et un navigateur qui n'est pas en français arrive en anglais. (À false, le bouton se
 * cache et le jeu reste en français ; l'anglais s'essaie alors avec ?lang=en dans l'adresse.)
 */
export const LANG_READY = true;

const KEY = 'animalcards:lang';

function fromUrl(): Lang | null {
  try {
    const value = new URLSearchParams(window.location.search).get('lang');
    return value === 'fr' || value === 'en' ? value : null;
  } catch {
    return null;
  }
}

function initial(): Lang {
  // tests (node) : français, comme le texte écrit dans le code
  if (typeof window === 'undefined') return 'fr';
  const forced = fromUrl();
  if (forced) return forced;
  if (!LANG_READY) return 'fr';
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === 'fr' || saved === 'en') return saved;
  } catch {
    // stockage indisponible : on suit le navigateur
  }
  const wanted = navigator.languages?.length ? navigator.languages : [navigator.language];
  return wanted.some((one) => one?.toLowerCase().startsWith('fr')) ? 'fr' : 'en';
}

interface LangState {
  lang: Lang;
  setLang: (lang: Lang) => void;
}

export const useLang = create<LangState>((set) => ({
  lang: initial(),
  setLang: (lang) => {
    try {
      localStorage.setItem(KEY, lang);
    } catch {
      // stockage indisponible : la langue tient pour cette visite
    }
    set({ lang });
  },
}));

/** La langue en cours (hors composant, ou dans un composant redessiné au changement de langue). */
export function lang(): Lang {
  return useLang.getState().lang;
}

export function isEn(): boolean {
  return lang() === 'en';
}

/** Le texte dans la langue du joueur : tr('Boutique', 'Shop'). Marche aussi pour des morceaux de JSX. */
export function tr<T>(fr: T, en: T): T {
  return lang() === 'en' ? en : fr;
}

/** Locale des nombres et des dates : « 1 000 » en français, « 1,000 » en anglais. */
export function locale(): string {
  return lang() === 'en' ? 'en-US' : 'fr-FR';
}

/** Un nombre écrit à la manière de la langue du joueur. */
export function num(value: number, options?: Intl.NumberFormatOptions): string {
  return value.toLocaleString(locale(), options);
}

/** Accord simple : plural(3, 'booster', 'boosters'). Le français garde le singulier pour 0 et 1, l'anglais pour 1 seul. */
export function plural(count: number, one: string, many: string): string {
  if (lang() === 'en') return Math.abs(count) === 1 ? one : many;
  return Math.abs(count) >= 2 ? many : one;
}
