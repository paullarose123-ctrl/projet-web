import { tr } from '../i18n';
import { PHOTOGRAPHES, RESEAUX_PHOTOGRAPHES } from '../data/photographes';
import { cardsOfSerie } from '../engine/series';
import { useGame } from '../store/game';
import { sfx } from '../audio/sfx';
import { Card } from './Card';

// Annonce de l'accueil : la Série 4 · Photographes arrive bientôt. Au milieu son booster « Objectif nature » ; de
// chaque côté une carte de la série, avec le nom de son photographe : la carte verte de Maxim Seddini (l'aigle des
// steppes) et la carte bleue de HD Wildpix (le paon bleu).

export type PhotoLook = 'eventail' | 'ligne';

const BASE = import.meta.env.BASE_URL;

function PhotoCard({ src, alt, tone }: { src: string; alt: string; tone: 'vert' | 'bleu' }) {
  return (
    <figure className={`photo-annonce__card photo-annonce__card--${tone}`}>
      <img className="photo-annonce__img" src={`${BASE}photos/annonce/${src}`} alt={alt} loading="lazy" decoding="async" />
    </figure>
  );
}

/**
 * Depuis la sortie (1er janvier 2027), le même bandeau vert, en haut de l'accueil : la série est arrivée, les huit
 * photographes, ce qu'est la série, et un bouton pour ouvrir tout de suite un booster Photographes.
 */
function PhotoArrivee() {
  const freePacks = useGame((s) => s.freePacks);
  const openFreePack = useGame((s) => s.openFreePack);
  const count = cardsOfSerie(4).length;
  return (
    <>
      <div className="photo-annonce__text">
        <p className="eyebrow">{tr('Nouveau · Série 4', 'New · Series 4')}</p>
        <h2 id="photo-annonce-title">{tr('La Série Photographes est arrivée', 'The Photographers Series is here')}</h2>
        <p className="photo-annonce__sub">
          {tr(
            `${count} cartes, ${count} vraies photos prises par ${PHOTOGRAPHES.length} photographes animaliers de la communauté. Ici, pas de rareté : la photo est la star, et chaque carte porte le nom et la couleur de celui ou celle qui l'a prise. Ouvre un booster Objectif nature pour toutes les collectionner.`,
            `${count} cards, ${count} real photos taken by ${PHOTOGRAPHES.length} wildlife photographers from the community. No rarities here: the photo is the star, and each card bears the name and colour of the person who took it. Open an Objectif nature booster to collect them all.`,
          )}
        </p>
        <ul className="photo-annonce__names" aria-label={tr('Les photographes', 'The photographers')}>
          {PHOTOGRAPHES.map((name) => (
            <li key={name}>
              {RESEAUX_PHOTOGRAPHES[name] ? (
                <a href={RESEAUX_PHOTOGRAPHES[name].url} target="_blank" rel="noreferrer" title={`${RESEAUX_PHOTOGRAPHES[name].site} @${RESEAUX_PHOTOGRAPHES[name].handle}`}>
                  {name}
                </a>
              ) : (
                name
              )}
            </li>
          ))}
        </ul>
        {freePacks > 0 && (
          <button
            type="button"
            className="btn btn--primary photo-annonce__cta"
            onClick={() => {
              sfx.whoosh();
              openFreePack(4);
            }}
          >
            {tr('Ouvrir un booster Photographes', 'Open a Photographers booster')}
          </button>
        )}
      </div>
      <Trio live />
    </>
  );
}

/** Une vraie carte de la série, dessinée par le jeu (toujours avec le contour actuel), à la place d'une image figée. */
function LiveCard({ id, tone }: { id: string; tone: 'vert' | 'bleu' }) {
  return (
    <figure className={`photo-annonce__card photo-annonce__card--${tone} photo-annonce__card--live`}>
      <div className="photo-annonce__img">
        <Card card={{ uid: id, athleteId: id, variant: 'base' }} size="sm" />
      </div>
    </figure>
  );
}

function Trio({ live = false }: { live?: boolean }) {
  return (
    <div className="photo-annonce__trio">
      {live ? (
        <LiveCard id="ph-renard-roux" tone="vert" />
      ) : (
        <PhotoCard src="aigle-steppes-maxim-seddini.webp" alt={tr('Aigle des steppes, photo de Maxim Seddini', 'Steppe eagle, photo by Maxim Seddini')} tone="vert" />
      )}
      <div className="photo-annonce__pack">
        <img className="photo-annonce__img" src={`${BASE}photos/annonce/booster-objectif-nature.webp`} alt={tr('Booster Objectif nature', 'Objectif nature booster')} loading="lazy" decoding="async" />
      </div>
      {live ? (
        <LiveCard id="ph-guepard" tone="bleu" />
      ) : (
        <PhotoCard src="paon-hd-wildpix.webp" alt={tr('Paon bleu, photo de HD Wildpix', 'Indian peafowl, photo by HD Wildpix')} tone="bleu" />
      )}
    </div>
  );
}

export function PhotoAnnonce({ look = 'eventail', arrived = false }: { look?: PhotoLook; arrived?: boolean }) {
  if (arrived)
    return (
      <section className={`photo-annonce photo-annonce--${look} photo-annonce--arrivee`} aria-labelledby="photo-annonce-title">
        <PhotoArrivee />
      </section>
    );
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
      <Trio />
    </section>
  );
}
