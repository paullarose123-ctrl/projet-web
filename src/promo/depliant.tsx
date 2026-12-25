import { createRoot } from 'react-dom/client';
import type { CSSProperties, ReactNode } from 'react';
import '../styles/fonts.css';
import '../styles/base.css';
import '../styles/card.css';
import '../styles/app.css';
import '../styles/motion.css';
import './promo.css';
import './depliant.css';
import { SITE_SCENE } from '../art/scenes';
import { Card } from '../components/Card';
import { Logo } from '../components/Logo';
import { PackArt } from '../components/PackArt';
import { Landscape } from '../components/PackScene';
import { FREE_PACK, FREE_PACK_HIVER, FREE_PACK_MEXIQUE } from '../engine/packs';

// Dépliant 3 volets à imprimer (A4 paysage, recto verso : 1123 × 794 px par face à 96 ppp), dans le style de l'affiche :
// ciel étoilé, montagnes, lune, vraies cartes du jeu. Rendu en PNG/PDF par une capture Playwright de promo/depliant.html.

type Pick = { id: string; variant: 'base' | 'prime'; serie?: number };

function C({ pick, w, style, glow }: { pick: Pick; w: number; style?: CSSProperties; glow?: string }) {
  return (
    <div className="dp-card" style={{ width: w, fontSize: w / 11.4, ...style, ...(glow ? ({ '--glow': glow } as CSSProperties) : {}) }}>
      <Card card={{ uid: pick.id, athleteId: pick.id, variant: pick.variant }} size="md" serie={pick.serie} />
    </div>
  );
}

const I: Record<string, ReactNode> = {
  booster: <path d="M7 3h10l-1 3 1 3-1 3 1 3-1 3 1 3H7l1-3-1-3 1-3-1-3 1-3Z M10 9h4 M10 13h4" />,
  rare: <path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7Z" />,
  duel: <path d="M8 4h8v5a4 4 0 0 1-8 0Z M8 6H5a3 3 0 0 0 3 4 M16 6h3a3 3 0 0 1-3 4 M12 13v4 M8 20h8" />,
  echange: <path d="M4 8h13l-3-3 M20 16H7l3 3" />,
  marche: <path d="M5 8h14l-1 12H6Z M9 8V6a3 3 0 0 1 6 0v2" />,
  monde: <path d="M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18Z M3 12h18 M12 3c3 3 3 15 0 18 M12 3c-3 3-3 15 0 18" />,
};

function Feat({ icon, title, sub }: { icon: string; title: string; sub: string }) {
  return (
    <li className="dp-feat">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        {I[icon]}
      </svg>
      <span>
        <b>{title}</b>
        {sub}
      </span>
    </li>
  );
}

function Sky({ seed, className = '' }: { seed: string; className?: string }) {
  return (
    <div className={`dp-sky ${className}`}>
      <Landscape className="dp-sky__scene" scene={SITE_SCENE} seed={seed} maxWidth={1200} />
    </div>
  );
}

const RARITIES: [string, string][] = [
  ['Commune', '#5fd0b4'],
  ['Peu commune', '#6fb0ff'],
  ['Rare', '#ff9d4d'],
  ['Épique', '#b77dff'],
  ['Légendaire', 'linear-gradient(135deg,#ff8a8a,#ffd36b,#7be0c3,#8ab4ff)'],
  ['Icône', '#e8c27a'],
];

function Exterieur() {
  return (
    <section className="dp-page">
      <Sky seed="depliant-ciel-2" className="dp-sky--full" />
      {/* rabat (se replie à l'intérieur) */}
      <div className="dp-pn dp-pn--center">
        <p className="dp-eyebrow">Des cartes rares</p>
        <h2 className="dp-h">
          Déniche les cartes
          <br />
          <em>Prime</em> et <em>Légendaires</em>
        </h2>
        <div className="dp-hero">
          <C pick={{ id: 'hv-ours-polaire', variant: 'prime', serie: 3 }} w={210} glow="rgba(150,220,255,.55)" />
        </div>
        <ul className="dp-rar">
          {RARITIES.map(([n, c]) => (
            <li key={n}>
              <i style={{ background: c }} />
              {n}
            </li>
          ))}
        </ul>
        <p className="dp-t">Chaque booster peut cacher une carte rare, une Icône ou une version Prime brillante.</p>
      </div>
      {/* dos */}
      <div className="dp-pn dp-pn--center">
        <p className="dp-eyebrow">Prêt à jouer&nbsp;?</p>
        <h2 className="dp-h dp-h--xl">
          Scanne et joue
          <br />
          gratuitement&nbsp;!
        </h2>
        <div className="dp-qr">
          <img src="/promo/qr-animalcards.svg" alt="QR code vers animalcards.fr" />
        </div>
        <p className="dp-url">www.animalcards.fr</p>
        <p className="dp-small">
          Gratuit · sans téléchargement
          <br />
          sur téléphone et ordinateur
        </p>
      </div>
      {/* couverture */}
      <div className="dp-pn dp-pn--center dp-cover">
        <div className="dp-logo">
          <Logo withPaw />
        </div>
        <p className="dp-kicker">Le jeu de cartes des animaux</p>
        <div className="dp-fan">
          <C pick={{ id: 'mx-jaguar', variant: 'prime' }} w={126} style={{ transform: 'translate(-80px,0) rotate(-11deg)' }} glow="rgba(110,230,170,.5)" />
          <C pick={{ id: 'guepard', variant: 'prime' }} w={126} style={{ transform: 'translate(80px,0) rotate(11deg)' }} glow="rgba(255,170,220,.45)" />
          <C pick={{ id: 'lion', variant: 'base' }} w={156} style={{ zIndex: 3 }} glow="rgba(255,210,140,.45)" />
        </div>
        <h1 className="dp-h dp-h--cover">
          Collectionne près de 700&nbsp;cartes d’animaux du monde entier&nbsp;!
        </h1>
        <p className="dp-free">Gratuit · sur téléphone et ordinateur</p>
      </div>
    </section>
  );
}

function Interieur() {
  return (
    <section className="dp-page">
      <Sky seed="depliant-int" className="dp-sky--low" />
      <div className="dp-pn">
        <p className="dp-eyebrow">Le jeu</p>
        <h2 className="dp-h">Ouvre tes boosters</h2>
        <p className="dp-t">Découvre des animaux du monde entier, carte après carte, et complète ta collection.</p>
        <div className="dp-pack">
          <PackArt tone={FREE_PACK.tone} name={FREE_PACK.name} title="Animaux du monde" size={FREE_PACK.size} />
        </div>
        <ul className="dp-feats">
          <Feat icon="booster" title="Un booster gratuit" sub="toutes les heures" />
          <Feat icon="rare" title="Cartes rares" sub="Légendaires, Icônes et Prime" />
          <Feat icon="monde" title="Carte du monde" sub="et vraies infos sur chaque espèce" />
        </ul>
      </div>
      <div className="dp-pn">
        <p className="dp-eyebrow">Les séries</p>
        <h2 className="dp-h">4 séries à collectionner</h2>
        <div className="dp-series">
          <div className="dp-serie">
            <div className="dp-mini"><div><PackArt tone={FREE_PACK.tone} name={FREE_PACK.name} title="Animaux du monde" size={FREE_PACK.size} /></div></div>
            <span>
              <small>Série 1</small>
              <b>Animaux du monde</b>plus de 450 cartes
            </span>
          </div>
          <div className="dp-serie">
            <div className="dp-mini"><div><PackArt tone={FREE_PACK_MEXIQUE.tone} name={FREE_PACK_MEXIQUE.name} title="Mexique" size={FREE_PACK_MEXIQUE.size} /></div></div>
            <span>
              <small>Série 2</small>
              <b>Mexique</b>plus de 100 cartes
            </span>
          </div>
          <div className="dp-serie">
            <div className="dp-mini"><div><PackArt tone={FREE_PACK_HIVER.tone} name={FREE_PACK_HIVER.name} title="Hiver" size={FREE_PACK_HIVER.size} /></div></div>
            <span>
              <small>Série 3</small>
              <b>Hiver</b>les animaux du grand froid
            </span>
          </div>
          <div className="dp-serie">
            <div className="dp-mini"><img src="/photos/annonce/booster-objectif-nature.webp" alt="" /></div>
            <span>
              <small>Série 4</small>
              <b>Photographes</b>les photos de la communauté
            </span>
          </div>
        </div>
      </div>
      <div className="dp-pn">
        <p className="dp-eyebrow">Entre amis</p>
        <h2 className="dp-h">Défie tes amis</h2>
        <p className="dp-t">Affronte-les en duel, échange tes doubles et fais grandir ta collection.</p>
        <div className="dp-swap">
          <C pick={{ id: 'tigre', variant: 'base' }} w={148} style={{ transform: 'translate(-66px,0) rotate(-8deg)' }} />
          <C pick={{ id: 'ara', variant: 'base' }} w={148} style={{ transform: 'translate(66px,0) rotate(8deg)' }} />
          <svg className="dp-swap__ic" viewBox="0 0 24 24" aria-hidden="true">
            {I.echange}
          </svg>
        </div>
        <ul className="dp-feats">
          <Feat icon="duel" title="Duels de culture générale" sub="en ligue, 10 divisions" />
          <Feat icon="echange" title="Échanges entre amis" sub="et défis en duel" />
          <Feat icon="marche" title="Un marché en ligne" sub="achète et revends tes cartes" />
        </ul>
      </div>
    </section>
  );
}

createRoot(document.getElementById('root')!).render(
  <>
    <Exterieur />
    <Interieur />
  </>,
);
