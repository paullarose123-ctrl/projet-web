import { tr } from '../i18n';

// Annonce de l'accueil : la Série 4 · Photographes arrive bientôt. Au milieu son booster « Objectif nature » ; de
// chaque côté une carte de la série, avec le nom de son photographe : la carte verte de Maxim Seddini (l'aigle des
// steppes) et la carte bleue de HD Wildpix (le paon bleu).

export type PhotoLook = 'eventail' | 'ligne';

const BASE = import.meta.env.BASE_URL;

function PhotoCard({ src, alt, tone, author }: { src: string; alt: string; tone: 'vert' | 'bleu'; author: string }) {
  return (
    <figure className={`photo-annonce__card photo-annonce__card--${tone}`}>
      <img className="photo-annonce__img" src={`${BASE}photos/annonce/${src}`} alt={alt} loading="lazy" decoding="async" />
      <figcaption>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 8h3l2-2.5h6L17 8h3v11H4Z M12 10.5a3.5 3.5 0 1 0 0.01 0" />
        </svg>
        {author}
      </figcaption>
    </figure>
  );
}

export function PhotoAnnonce({ look = 'eventail' }: { look?: PhotoLook }) {
  return (
    <section className={`photo-annonce photo-annonce--${look}`} aria-labelledby="photo-annonce-title">
      <div className="photo-annonce__text">
        <p className="eyebrow">{tr('Bientôt · Série 4', 'Coming soon · Series 4')}</p>
        <h2 id="photo-annonce-title">{tr('La Série Photographes arrive bientôt', 'The Photographers Series is coming soon')}</h2>
        <p className="photo-annonce__sub">
          {tr(
            'Des cartes illustrées par des photographes animaliers de la communauté : chaque carte porte le nom de celui ou celle qui a pris la photo.',
            'Cards illustrated by wildlife photographers from the community: each card bears the name of the person who took the photo.',
          )}
        </p>
      </div>
      <div className="photo-annonce__trio">
        <PhotoCard src="aigle-steppes-maxim-seddini.webp" alt={tr('Aigle des steppes, photo de Maxim Seddini', 'Steppe eagle, photo by Maxim Seddini')} tone="vert" author="Maxim Seddini" />
        <div className="photo-annonce__pack">
          <img className="photo-annonce__img" src={`${BASE}photos/annonce/booster-objectif-nature.webp`} alt={tr('Booster Objectif nature', 'Objectif nature booster')} loading="lazy" decoding="async" />
        </div>
        <PhotoCard src="paon-hd-wildpix.webp" alt={tr('Paon bleu, photo de HD Wildpix', 'Indian peafowl, photo by HD Wildpix')} tone="bleu" author="HD Wildpix" />
      </div>
    </section>
  );
}
