import { FORET_SCENE } from '../art/photographes';
import { Logo } from './Logo';

// Dos des cartes de la Série 4 (Photographes), dans le langage des autres dos : le décor du booster (la forêt d'automne
// au lever du soleil), sans son renard ni les repères de l'appareil photo.

export function CardBackPhotographes({ className = '' }: { className?: string }) {
  return (
    <div className={`card-back card-back--photographes ${className}`}>
      {/* dessin fixe, écrit dans le code (aucune donnée extérieure) */}
      <svg className="card-back__scene" viewBox="0 0 120 172" preserveAspectRatio="xMidYMid slice" aria-hidden="true" dangerouslySetInnerHTML={{ __html: FORET_SCENE }} />
      <div className="card-back__grain" />
      <div className="card-back__gloss" />
      <div className="card-back__frame" />
      <div className="card-back__crest">
        <Logo />
        <small>Série 4 · Photographes</small>
      </div>
    </div>
  );
}
