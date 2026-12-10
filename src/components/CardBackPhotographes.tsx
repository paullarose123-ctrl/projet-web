import { VISEUR_SCENE } from '../art/photographes';
import { Logo } from './Logo';

// Dos des cartes de la Série 4 (Photographes), dans le langage des autres dos : le décor du booster sans son renard, la forêt
// d'automne vue dans le viseur, avec en bas les réglages de l'appareil comme sur l'écran d'un reflex.

export function CardBackPhotographes({ className = '' }: { className?: string }) {
  return (
    <div className={`card-back card-back--photographes ${className}`}>
      {/* dessin fixe, écrit dans le code (aucune donnée extérieure) */}
      <svg className="card-back__scene" viewBox="0 0 120 172" preserveAspectRatio="xMidYMid slice" aria-hidden="true" dangerouslySetInnerHTML={{ __html: VISEUR_SCENE }} />
      <div className="card-back__grain" />
      <div className="card-back__gloss" />
      <div className="card-back__frame" />
      <div className="card-back__crest">
        <Logo />
        <small>Série 4 · Photographes</small>
      </div>
      <div className="card-back__exif">
        <span>
          <i /> AF-C
        </span>
        <span>1/1000 · f/4 · ISO 400</span>
      </div>
    </div>
  );
}
