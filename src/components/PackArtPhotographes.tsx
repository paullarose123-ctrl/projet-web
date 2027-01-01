import booster from '../art/booster-photographes.webp';
import { tr } from '../i18n';

// Booster de la Série 4 · Photographes, « Objectif nature » : la forêt d'automne vue dans le viseur d'un appareil photo,
// avec son renard. Le sachet est une image (le même dessin que l'annonce de l'accueil), sachet et matière compris.

export function PackArtPhotographes({ className = '' }: { className?: string }) {
  return (
    <div className={`pack-art pack-art--photographes ${className}`}>
      <div className="pack-art__sachet">
        <img className="pack-art__photo" src={booster} alt={tr('Booster Objectif nature, Série 4 · Photographes', 'Objectif nature booster, Series 4 · Photographers')} draggable={false} />
      </div>
    </div>
  );
}
