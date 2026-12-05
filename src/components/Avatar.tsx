import { useState, type CSSProperties } from 'react';
import cadrage from '../data/avatar-cadrage.json';
import { ATHLETES_BY_ID } from '../data/athletes';
import { serieOf } from '../engine/series';
import { noMiniPhotos, usePhoto } from '../photos';

// Photo de profil d'un joueur : la photo d'un animal de sa collection, dans un rond entouré d'un cercle pastel
// de la couleur de sa série (vert pour la Série 1, rouge pour la Série 2, bleu pour la Série 3).
// Sans animal choisi (ou sans photo), l'initiale du pseudo.

/**
 * Cadrage de chaque photo dans le rond : [gauche, haut, côté] du carré gardé, en millièmes de la largeur
 * de la photo (les photos font 600 × 800). Sans cadrage, le carré du milieu.
 * Calculé d'après la position de l'animal détectée dans chaque photo, puis vérifié et retouché à la main.
 */
const CADRAGE = cadrage as Record<string, number[]>;
const CADRAGE_MILIEU = [0, 167, 1000];

function cadrageStyle(athleteId: string): CSSProperties {
  const [left, top, side] = CADRAGE[athleteId] ?? CADRAGE_MILIEU;
  const pct = (n: number) => `${((n / side) * 100).toFixed(2)}%`;
  return { width: pct(1000), left: pct(-left), top: pct(-top) };
}

interface AvatarProps {
  athleteId?: string;
  pseudo?: string;
  className?: string;
}

export function Avatar({ athleteId, pseudo, className = '' }: AvatarProps) {
  const athlete = athleteId ? ATHLETES_BY_ID[athleteId] : undefined;
  return athlete ? <PhotoAvatar athleteId={athlete.id} pseudo={pseudo} className={className} /> : <Initial pseudo={pseudo} className={className} />;
}

function PhotoAvatar({ athleteId, pseudo, className }: { athleteId: string; pseudo?: string; className: string }) {
  const photo = usePhoto(ATHLETES_BY_ID[athleteId]);
  const [miniFailed, setMiniFailed] = useState(false);
  if (!photo.src) return <Initial pseudo={pseudo} className={className} />;
  return (
    <span className={`avatar avatar--photo avatar--s${serieOf(ATHLETES_BY_ID[athleteId])} ${className}`}>
      {/* la miniature suffit pour une photo de profil ; sans elle (serveur de développement), la photo entière */}
      <img src={miniFailed || !photo.mini || className.includes('avatar--big') ? photo.src : photo.mini} alt="" draggable={false} style={cadrageStyle(athleteId)} onError={() => (noMiniPhotos(), setMiniFailed(true))} />
    </span>
  );
}

function Initial({ pseudo, className }: { pseudo?: string; className: string }) {
  return (
    <span className={`avatar avatar--initial ${className}`}>
      {pseudo ? (
        pseudo.charAt(0).toUpperCase()
      ) : (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx={12} cy={8.5} r={3.6} />
          <path d="M5,20 C6,15.5 9,14 12,14 C15,14 18,15.5 19,20" />
        </svg>
      )}
    </span>
  );
}
