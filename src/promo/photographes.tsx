import { createRoot } from 'react-dom/client';
import '../styles/fonts.css';
import '../styles/base.css';
import '../styles/card.css';
import '../styles/app.css';
import '../styles/motion.css';
import './promo.css';
import { ATHLETES } from '../data/athletes';
import { PHOTOGRAPHES } from '../data/photographes';
import { Card } from '../components/Card';
import { Logo } from '../components/Logo';
import { Landscape } from '../components/PackScene';
import { SITE_SCENE } from '../art/scenes';
import { tr } from '../i18n';

// Série 4 · Photographes, pour la com (seulement en développement : promo/photographes.html)
//   ?cartes            toutes les cartes de la série, une par bloc (#c-<id>), pour les captures envoyées aux photographes
//   ?cartes=<nom>      seulement celles d'un photographe
//   ?affiche&lang=fr|en  l'affiche A4 « La Série Photographes est arrivée » : une des plus belles cartes de chacun
const params = new URLSearchParams(location.search);

function Cartes({ photographe }: { photographe: string | null }) {
  const cards = ATHLETES.filter((a) => a.serie === 4 && (!photographe || a.photographe === photographe));
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 24, padding: 24 }}>
      {cards.map((a) => (
        <div key={a.id} id={`c-${a.id}`} data-photographe={a.photographe} style={{ padding: 6 }}>
          <Card card={{ uid: a.id, athleteId: a.id, variant: 'base' }} size="xl" />
        </div>
      ))}
    </div>
  );
}

/** Une des plus belles cartes de chaque photographe, dans l'ordre de l'album. */
const AFFICHE: [string, string][] = [
  ['Maxim Seddini', 'ph-aigle-des-steppes'],
  ['HD Wildpix', 'ph-paon'],
  ['tom_wildphotography', 'ph-chouette-hulotte'],
  ['Paul Photographe', 'ph-flamant-des-caraibes'],
  ['Jacob Krueger', 'ph-renard-roux'],
  ['maxpi.cture', 'ph-bouquetin'],
  ['FOCARYN', 'ph-rougegorge'],
  ['wildbypierre', 'ph-guepard'],
];

function Affiche() {
  const count = ATHLETES.filter((a) => a.serie === 4).length;
  return (
    <div className="flyer affiche-ph">
      <div className="flyer__sky">
        <Landscape className="flyer__scene" scene={SITE_SCENE} seed="sous-bois" maxWidth={800} />
      </div>
      <div className="flyer__logo affiche-ph__logo">
        <Logo />
      </div>
      <p className="flyer__kicker affiche-ph__kicker">{tr('Le jeu de cartes des animaux', 'The animal card game')}</p>
      <p className="affiche-ph__tag">{tr('Nouvelle série · Série 4', 'New series · Series 4')}</p>
      <h1 className="affiche-ph__title">
        {tr('La Série ', 'The ')}
        <em>{tr('Photographes', 'Photographers')}</em>
        {tr(' est arrivée !', ' Series is here!')}
      </h1>
      <p className="affiche-ph__sub">
        {tr(
          `${count} vraies photos de ${PHOTOGRAPHES.length} photographes animaliers, en cartes à collectionner. Chaque carte porte le nom de son photographe et un lien vers son compte.`,
          `${count} real photos by ${PHOTOGRAPHES.length} wildlife photographers, as collectible cards. Every card bears its photographer's name and a link to their account.`,
        )}
      </p>
      <div className="affiche-ph__grid">
        {AFFICHE.map(([name, id]) => (
          <figure key={id} className="affiche-ph__cell">
            <div className="affiche-ph__card">
              <Card card={{ uid: id, athleteId: id, variant: 'base' }} size="md" />
            </div>
            <figcaption>{name}</figcaption>
          </figure>
        ))}
      </div>
      <div className="flyer__qr affiche-ph__qr">
        <div className="flyer__qr-code">
          <img src="/promo/qr-animalcards.svg" alt="QR code animalcards.fr" />
        </div>
        <div className="flyer__qr-text">
          <p className="flyer__scan">{tr('Scanne et joue gratuitement !', 'Scan and play for free!')}</p>
          <p className="flyer__url">www.animalcards.fr</p>
          <p className="flyer__small">{tr('Gratuit · sans téléchargement · sur téléphone et ordinateur', 'Free · no download · on phone and computer')}</p>
        </div>
      </div>
    </div>
  );
}

function Page() {
  if (params.has('affiche')) return <Affiche />;
  if (params.has('cartes')) return <Cartes photographe={params.get('cartes') || null} />;
  return <p>{PHOTOGRAPHES.join(', ')}</p>;
}

createRoot(document.getElementById('root')!).render(<Page />);
