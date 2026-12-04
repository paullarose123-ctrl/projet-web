import { createRoot } from 'react-dom/client';
import type { ReactNode } from 'react';
import '../styles/fonts.css';
import '../styles/base.css';
import '../styles/card.css';
import '../styles/app.css';
import '../styles/motion.css';
import './promo.css';
import { SITE_SCENE } from '../art/scenes';
import { Card } from '../components/Card';
import { Logo } from '../components/Logo';
import { PackArt } from '../components/PackArt';
import { PackArtHiver } from '../components/PackArtHiver';
import { PackArtMexique } from '../components/PackArtMexique';
import { Landscape } from '../components/PackScene';

// Flyer à imprimer qui présente tout le jeu (A4, rendu par scripts/promo/flyer.mjs --url …/promo/flyer-jeu.html) :
// le nouveau logo (la patte en relief, palette Forêt), le sous-bois du site, des cartes des trois séries en éventail, les trois boosters (la Série 3 · Hiver en
// nouveauté), ce qu'on fait dans le jeu et un QR code vers animalcards.fr (promo/qr-animalcards-hiver.svg,
// ?utm_campaign=flyer-hiver pour compter les visites venues de ce flyer).

// Les cinq cartes de l'accueil du jeu (SHOWCASE_HIVER dans screens/Home.tsx), dans le même ordre et les mêmes versions.
const FAN: { id: string; variant: 'base' | 'prime' }[] = [
  { id: 'lion', variant: 'base' },
  { id: 'mx-jaguar', variant: 'prime' },
  { id: 'hv-ours-polaire', variant: 'prime' },
  { id: 'guepard', variant: 'prime' },
  { id: 'orang-outan', variant: 'base' },
];

const ICONS: Record<string, ReactNode> = {
  booster: <path d="M7 3h10l-1 3 1 3-1 3 1 3-1 3 1 3H7l1-3-1-3 1-3-1-3 1-3Z M10 9h4 M10 13h4" />,
  rare: <path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7Z" />,
  duel: <path d="M8 4h8v5a4 4 0 0 1-8 0Z M8 6H5a3 3 0 0 0 3 4 M16 6h3a3 3 0 0 1-3 4 M12 13v4 M8 20h8" />,
  marche: <path d="M4 9h16l-1.5 11h-13Z M8 9V7a4 4 0 0 1 8 0v2" />,
  echange: <path d="M4 8h13l-3-3 M20 16H7l3 3" />,
  monde: <path d="M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18Z M3 12h18 M12 3c3 3 3 15 0 18 M12 3c-3 3-3 15 0 18" />,
};

const FEATURES: [keyof typeof ICONS, string, string][] = [
  ['booster', 'Un booster gratuit', 'toutes les heures'],
  ['rare', 'Cartes rares', 'Légendaires, Icônes et Prime'],
  ['duel', 'Duels de culture générale', 'en ligue, 10 divisions'],
  ['marche', 'Un marché en ligne', 'achète et revends tes cartes'],
  ['echange', 'Échanges entre amis', 'et défis en duel'],
  ['monde', 'Carte du monde', 'et vraies infos sur chaque espèce'],
];

function FlyerJeu() {
  return (
    <div className="flyer flyer--jeu">
      <div className="flyer__sky">
        <Landscape className="flyer__scene" scene={SITE_SCENE} seed="sous-bois" maxWidth={800} />
      </div>
      <div className="flyer__logo">
        <Logo withPaw />
      </div>
      <p className="flyer__kicker">Le jeu de cartes des animaux</p>
      <div className="flyer__fan">
        {FAN.map(({ id, variant }, i) => (
          <div key={id} className="flyer__card" style={{ transform: `translateX(${(i - 2) * 108}px) translateY(${Math.abs(i - 2) * 18}px) rotate(${(i - 2) * 7}deg)`, zIndex: 10 - Math.abs(i - 2) }}>
            <Card card={{ uid: id, athleteId: id, variant }} size="md" />
          </div>
        ))}
      </div>
      <h1 className="flyer__title">Collectionne près de 700 cartes d’animaux du monde entier&nbsp;!</h1>
      <div className="fj__series">
        <figure>
          <div className="fj__pack">
            <PackArt tone="bronze" name="Booster gratuit" size={5} title="Animaux du monde" />
          </div>
          <figcaption>
            <b>Série 1 · Animaux du monde</b> plus de 450 cartes
          </figcaption>
        </figure>
        <figure>
          <div className="fj__pack">
            <PackArtMexique />
          </div>
          <figcaption>
            <b>Série 2 · Mexique</b> plus de 100 cartes
          </figcaption>
        </figure>
        <figure className="fj__new">
          <span className="fj__tag">Nouveau</span>
          <div className="fj__pack">
            <PackArtHiver />
          </div>
          <figcaption>
            <b>Série 3 · Hiver</b> plus de 100 cartes du grand froid
          </figcaption>
        </figure>
      </div>
      <ul className="flyer__features fj__features">
        {FEATURES.map(([icon, title, sub]) => (
          <li key={icon}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              {ICONS[icon]}
            </svg>
            <span>
              <b>{title}</b> {sub}
            </span>
          </li>
        ))}
      </ul>
      <div className="flyer__qr fj__qr">
        <div className="flyer__qr-code">
          <img src="/promo/qr-animalcards-hiver.svg" alt="QR code vers animalcards.fr" />
        </div>
        <div className="flyer__qr-text">
          <p className="flyer__scan">Scanne et joue gratuitement&nbsp;!</p>
          <p className="flyer__url">www.animalcards.fr</p>
          <p className="flyer__small">Gratuit · sans téléchargement · sur téléphone et ordinateur</p>
        </div>
      </div>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<FlyerJeu />);
