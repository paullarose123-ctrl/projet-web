import { Card } from './Card';
import { PackArtPhoto } from './PackArtPhoto';
import { tr } from '../i18n';

// Annonce de l'accueil : la Série Photographe arrive bientôt. Au milieu son booster vert forêt ; de chaque côté une
// carte de la série, avec le nom de son photographe : la carte verte de Maxim (l'aigle royal) et la carte bleue de
// HD Production (le paon).

export type PhotoLook = 'eventail' | 'ligne';

const W = { ['--card-w' as string]: 'var(--photo-card-w)' };

function PhotoCard({ athleteId, tone, author }: { athleteId: string; tone: 'vert' | 'bleu'; author: string }) {
  return (
    <figure className={`photo-annonce__card photo-annonce__card--${tone}`}>
      <Card card={{ athleteId, variant: 'base' }} size="sm" className={`photo-card photo-card--${tone}`} style={W} />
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
        <p className="eyebrow">{tr('Bientôt · nouvelle série', 'Coming soon · new series')}</p>
        <h2 id="photo-annonce-title">{tr('La Série Photographe arrive bientôt', 'The Photographer Series is coming soon')}</h2>
        <p className="photo-annonce__sub">
          {tr(
            'Des cartes illustrées par des photographes animaliers : chaque carte portera le nom de celui ou celle qui a pris la photo.',
            'Cards illustrated by wildlife photographers: each card will bear the name of the person who took the photo.',
          )}
        </p>
      </div>
      <div className="photo-annonce__trio" aria-hidden="true">
        <PhotoCard athleteId="aigle-royal" tone="vert" author="Maxim" />
        <div className="photo-annonce__pack">
          <PackArtPhoto />
        </div>
        <PhotoCard athleteId="paon" tone="bleu" author="HD Production" />
      </div>
    </section>
  );
}
