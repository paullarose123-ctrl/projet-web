import { createRoot } from 'react-dom/client';
import type { CSSProperties, ReactNode } from 'react';
import '../styles/fonts.css';
import '../styles/base.css';
import '../styles/card.css';
import '../styles/app.css';
import '../styles/motion.css';
import './promo.css';
import './affiche-jeu.css';
import { SITE_SCENE } from '../art/scenes';
import { Card } from '../components/Card';
import { Logo } from '../components/Logo';
import { PackArt } from '../components/PackArt';
import { PackArtPhotographes } from '../components/PackArtPhotographes';
import { Landscape } from '../components/PackScene';
import { FREE_PACK, FREE_PACK_HIVER, FREE_PACK_MEXIQUE } from '../engine/packs';

// Affiche A4 (794 × 1123 px à 96 ppp) qui présente le jeu : ciel du site, une vraie carte de chaque série en éventail,
// ce qu'on fait dans le jeu, les 4 séries à égalité (la Série 4 · Photographes avec sa pastille « Nouveau ») et le QR code.

type Pick = { id: string; variant: 'base' | 'prime'; serie?: number; glow: string };
const FAN: Pick[] = [
  { id: 'lion', variant: 'base', glow: 'rgba(255,200,130,.45)' },
  { id: 'mx-jaguar', variant: 'prime', glow: 'rgba(110,230,170,.5)' },
  { id: 'hv-ours-polaire', variant: 'prime', serie: 3, glow: 'rgba(150,220,255,.6)' },
  { id: 'ph-renard-roux', variant: 'base', glow: 'rgba(255,210,140,.4)' },
  { id: 'guepard', variant: 'prime', glow: 'rgba(255,170,220,.45)' },
];

const I: Record<string, ReactNode> = {
  booster: <path d="M7 3h10l-1 3 1 3-1 3 1 3-1 3 1 3H7l1-3-1-3 1-3-1-3 1-3Z M10 9h4 M10 13h4" />,
  rare: <path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7Z" />,
  duel: <path d="M8 4h8v5a4 4 0 0 1-8 0Z M8 6H5a3 3 0 0 0 3 4 M16 6h3a3 3 0 0 1-3 4 M12 13v4 M8 20h8" />,
  echange: <path d="M4 8h13l-3-3 M20 16H7l3 3" />,
  marche: <path d="M5 8h14l-1 12H6Z M9 8V6a3 3 0 0 1 6 0v2" />,
  monde: <path d="M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18Z M3 12h18 M12 3c3 3 3 15 0 18 M12 3c-3 3-3 15 0 18" />,
};

const FEATURES: [string, string, string][] = [
  ['booster', 'Un booster gratuit', 'toutes les heures'],
  ['rare', 'Cartes rares', 'Légendaires, Icônes et Prime'],
  ['duel', 'Duels de culture générale', 'en ligue, 10 divisions'],
  ['marche', 'Un marché en ligne', 'achète et revends tes cartes'],
  ['echange', 'Échanges entre amis', 'et défis en duel'],
  ['monde', 'Carte du monde', 'et vraies infos sur chaque espèce'],
];

function Serie({ n, name, sub, pack, fresh }: { n: number; name: string; sub: string; pack: ReactNode; fresh?: boolean }) {
  return (
    <div className="aj-serie">
      {fresh && <b className="aj-serie__new">Nouveau</b>}
      <div className="aj-mini">
        <div>{pack}</div>
      </div>
      <span>
        <small>Série {n}</small>
        <b>{name}</b>
        {sub}
      </span>
    </div>
  );
}

function Affiche() {
  return (
    <div className="aj">
      <div className="aj-sky">
        <Landscape className="aj-sky__scene" scene={SITE_SCENE} seed="affiche-jeu" maxWidth={900} />
      </div>
      <div className="aj-logo">
        <Logo withPaw />
      </div>
      <p className="aj-kicker">Le jeu de cartes des animaux</p>
      <div className="aj-fan">
        {FAN.map((p, i) => {
          const d = i - 2;
          return (
            <div
              key={p.id}
              className="aj-card"
              style={{ transform: `translateX(${d * 112}px) translateY(${Math.abs(d) * 18}px) rotate(${d * 7}deg)`, zIndex: 10 - Math.abs(d), '--glow': p.glow } as CSSProperties}
            >
              <Card card={{ uid: p.id, athleteId: p.id, variant: p.variant }} size="md" serie={p.serie} />
            </div>
          );
        })}
      </div>
      <h1 className="aj-title">Collectionne plus de 700 cartes d’animaux du monde entier&nbsp;!</h1>
      <p className="aj-lead">Ouvre des boosters, découvre de vraies espèces et défie tes amis.</p>
      <ul className="aj-feats">
        {FEATURES.map(([icon, title, sub]) => (
          <li key={icon}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              {I[icon]}
            </svg>
            <span>
              <b>{title}</b>
              {sub}
            </span>
          </li>
        ))}
      </ul>
      <div className="aj-series">
        <Serie n={1} name="Animaux du monde" sub="près de 450 cartes" pack={<PackArt tone={FREE_PACK.tone} name={FREE_PACK.name} title="Animaux du monde" size={FREE_PACK.size} />} />
        <Serie n={2} name="Mexique" sub="plus de 100 cartes" pack={<PackArt tone={FREE_PACK_MEXIQUE.tone} name={FREE_PACK_MEXIQUE.name} title="Mexique" size={FREE_PACK_MEXIQUE.size} />} />
        <Serie n={3} name="Hiver" sub="plus de 100 cartes" pack={<PackArt tone={FREE_PACK_HIVER.tone} name={FREE_PACK_HIVER.name} title="Hiver" size={FREE_PACK_HIVER.size} />} />
        <Serie n={4} name="Photographes" sub="49 vraies photos" fresh pack={<PackArtPhotographes />} />
      </div>
      <div className="aj-qr">
        <div className="aj-qr__code">
          <img src="/promo/qr-animalcards.svg" alt="QR code vers animalcards.fr" />
        </div>
        <div>
          <p className="aj-qr__scan">Scanne et joue gratuitement&nbsp;!</p>
          <p className="aj-qr__url">www.animalcards.fr</p>
          <p className="aj-qr__small">Gratuit · sans téléchargement · sur téléphone et ordinateur</p>
        </div>
      </div>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<Affiche />);
