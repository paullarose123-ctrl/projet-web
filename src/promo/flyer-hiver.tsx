import { createRoot } from 'react-dom/client';
import type { ReactNode } from 'react';
import '../styles/fonts.css';
import '../styles/base.css';
import '../styles/card.css';
import '../styles/app.css';
import '../styles/motion.css';
import './promo.css';
import { WinterScene } from '../art/hiver';
import { Card } from '../components/Card';
import { Logo } from '../components/Logo';
import { PackArtHiver } from '../components/PackArtHiver';

// Flyer à imprimer de la Série 3 · Hiver (A4, rendu par scripts/promo/flyer.mjs --url …/promo/flyer-hiver.html) :
// la nuit polaire du booster en plein format, cinq vraies cartes de l'Hiver en éventail, ce que contient la série,
// ce qu'on fait dans le jeu et un QR code vers animalcards.fr (promo/qr-animalcards-hiver.svg,
// ?utm_campaign=flyer-hiver pour compter les visites venues de ce flyer).

const FAN: { id: string; variant: 'base' | 'prime' }[] = [
  { id: 'hv-renard-polaire', variant: 'base' },
  { id: 'hv-harfang', variant: 'base' },
  { id: 'hv-ours-polaire', variant: 'base' },
  { id: 'hv-panthere-des-neiges', variant: 'base' },
  { id: 'hv-manchot-empereur', variant: 'base' },
];

const ICONS: Record<string, ReactNode> = {
  booster: <path d="M7 3h10l-1 3 1 3-1 3 1 3-1 3 1 3H7l1-3-1-3 1-3-1-3 1-3Z M10 9h4 M10 13h4" />,
  duel: <path d="M8 4h8v5a4 4 0 0 1-8 0Z M8 6H5a3 3 0 0 0 3 4 M16 6h3a3 3 0 0 1-3 4 M12 13v4 M8 20h8" />,
  echange: <path d="M4 8h13l-3-3 M20 16H7l3 3" />,
  album: <path d="M4 5h7v14H4Z M13 5h7v14h-7Z M6.5 9h2 M15.5 9h2" />,
  flocon: <path d="M12 2v20 M3.3 7l17.4 10 M3.3 17L20.7 7 M9.5 3.5 12 6l2.5-2.5 M9.5 20.5 12 18l2.5 2.5" />,
  etoile: <path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7Z" />,
  montagne: <path d="M2 20 9 7l4 7 2-3 7 9Z M7.2 10.3 9 12l1.8-1.7" />,
};

const SERIE: [keyof typeof ICONS, string, string][] = [
  ['flocon', '97 animaux du froid', 'ours polaire, narval, renne, morse…'],
  ['etoile', '7 Primes célèbres', 'Togo, Hvaldimir, Sir Nils Olav…'],
  ['montagne', '6 Habitats glacés', 'Svalbard, Laponie, lac Baïkal…'],
];

const FEATURES: [keyof typeof ICONS, string, string][] = [
  ['booster', 'Un booster gratuit', 'toutes les heures'],
  ['duel', 'Des duels en ligue', '10 divisions à grimper'],
  ['echange', 'Marché et échanges', 'entre joueurs'],
  ['album', 'Près de 700 cartes', 'trois séries à compléter'],
];

const Svg = ({ icon }: { icon: keyof typeof ICONS }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    {ICONS[icon]}
  </svg>
);

function FlyerHiver() {
  return (
    <div className="flyer flyer--hiver">
      <svg className="flyer-hv__scene" viewBox="0 0 120 170" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <WinterScene w={120} h={170} id="fhv" seed="flyer Hiver 2" moon={[0.8, 0.2]} moonSize={0.8} />
      </svg>
      <div className="flyer-hv__veil" />
      <div className="flyer__logo">
        <Logo />
      </div>
      <p className="flyer__kicker">Le jeu de cartes des animaux</p>
      <div className="flyer-hv__head">
        <p className="flyer-hv__tag">Nouvelle série</p>
        <h1 className="flyer-hv__title">Hiver</h1>
        <p className="flyer-hv__sub">Série 3 · disponible maintenant</p>
      </div>
      <div className="flyer__fan flyer-hv__fan">
        {FAN.map(({ id, variant }, i) => (
          <div key={id} className="flyer__card" style={{ transform: `translateX(${(i - 2) * 108}px) translateY(${Math.abs(i - 2) * 18}px) rotate(${(i - 2) * 7}deg)`, zIndex: 10 - Math.abs(i - 2) }}>
            <Card card={{ uid: id, athleteId: id, variant }} size="md" serie={3} />
          </div>
        ))}
      </div>
      <p className="flyer-hv__teaser">Cap sur le grand froid&nbsp;: les animaux de la neige et de la glace&nbsp;!</p>
      <div className="flyer-hv__serie">
        <div className="flyer-hv__pack">
          <PackArtHiver />
        </div>
        <ul>
          {SERIE.map(([icon, title, sub]) => (
            <li key={title}>
              <Svg icon={icon} />
              <span>
                <b>{title}</b> {sub}
              </span>
            </li>
          ))}
        </ul>
      </div>
      <ul className="flyer__features flyer-hv__features">
        {FEATURES.map(([icon, title, sub]) => (
          <li key={icon}>
            <Svg icon={icon} />
            <span>
              <b>{title}</b> {sub}
            </span>
          </li>
        ))}
      </ul>
      <div className="flyer__qr flyer-hv__qr">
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

createRoot(document.getElementById('root')!).render(<FlyerHiver />);
