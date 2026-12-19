import { LANG_READY, tr, useLang } from '../i18n';
import { sfx } from '../audio/sfx';
import { Flag } from './Flag';

/**
 * Le choix de la langue, dans la barre du haut à côté de la musique et du son : comme la photo de profil, une
 * pastille ovale avec dedans un rond au drapeau de l'autre langue (le Royaume-Uni quand le jeu est en français, la France quand il est en anglais), qui y passe d'un
 * clic. Cachée tant que la traduction n'est pas finie (voir i18n.ts), sauf pour l'essai avec ?lang=en dans l'adresse.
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
      className="chip lang-btn"
      onClick={() => {
        sfx.click();
        setLang(next);
      }}
      aria-label={tr('Play in English', 'Jouer en français')}
      title={tr('Play in English', 'Jouer en français')}
      lang={next}
    >
      <span className="lang-btn__rond">
        <Flag code={next === 'en' ? 'GB' : 'FR'} title={false} className="lang-btn__flag" />
      </span>
    </button>
  );
}
