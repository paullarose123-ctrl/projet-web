import { LANG_READY, tr, useLang } from '../i18n';
import { sfx } from '../audio/sfx';

/**
 * Le choix de la langue, dans la barre du haut à côté de la musique et du son : une pastille ronde qui montre la langue
 * en cours (FR ou EN) et passe à l'autre d'un clic. Cachée tant que la traduction n'est pas finie (voir i18n.ts), sauf
 * pour l'essai avec ?lang=en dans l'adresse.
 */
export function LangButton() {
  const lang = useLang((s) => s.lang);
  const setLang = useLang((s) => s.setLang);
  const preview = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('lang');
  if (!LANG_READY && !preview) return null;
  const next = lang === 'fr' ? 'en' : 'fr';
  return (
    <button
      type="button"
      className="icon-btn lang-btn"
      onClick={() => {
        sfx.click();
        setLang(next);
      }}
      aria-label={tr('Langue : français. Passer en anglais', 'Language: English. Switch to French')}
      title={tr('Play in English', 'Jouer en français')}
      lang={lang}
    >
      {lang.toUpperCase()}
    </button>
  );
}
