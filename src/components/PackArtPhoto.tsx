import type { CSSProperties } from 'react';
import { Logo } from './Logo';
import { PackScene, type SceneDef } from './PackScene';
import { Plastic } from './PackArt';
import { tr } from '../i18n';

// Booster de la Série Photographe (à venir), sur le même sachet que les autres boosters : une forêt vert sapin au
// petit matin, et par-dessus les repères d'un viseur d'appareil photo (quatre coins et le point de mise au point).

/** Vert forêt du sachet, repris par le bandeau de l'annonce. */
export const PHOTO_NEAR = '#0c2a1c';

export const PHOTO_SCENE: SceneDef = {
  kind: 'foret',
  palette: { sky: ['#1d5a3c', '#cfe8bf'], sun: '#f6ffe8', far: '#3f7d58', near: PHOTO_NEAR, accent: '#f6ffe8' },
};

const styleFor = (name: string) => ({ '--near': PHOTO_NEAR, '--ink': '#f6ffe8', '--pk-title': `${Math.min(15, 128 / Math.max(name.length, 7))}cqw` }) as CSSProperties;

export function PackArtPhoto({ className = '', kicker = 'Booster', name = tr('Photographe', 'Photographer'), line = tr('5 cartes', '5 cards') }: { className?: string; kicker?: string; name?: string; line?: string }) {
  return (
    <div className={`pack-art pack-art--photo ${className}`} style={styleFor(name)}>
      <div className="pack-art__sachet">
        <PackScene scene={PHOTO_SCENE} seed="Série Photographe" />
        {/* le viseur : quatre coins et le point de mise au point, au centre de la forêt */}
        <svg className="pack-art__viseur" viewBox="0 0 120 172" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <path d="M24 46V36H34 M86 36H96V46 M96 110V120H86 M34 120H24V110" />
          <circle cx={60} cy={78} r={7} />
          <path d="M60 66V71 M60 85V90 M48 78H53 M67 78H72" />
        </svg>
        <div className="pack-art__grain" />
        <div className="pack-art__frame" />
        <div className="pack-art__logo">
          <Logo />
        </div>
        <div className="pack-art__series">{tr('Série Photographe', 'Photographer Series')}</div>
        <div className="pack-art__kicker">{kicker}</div>
        <div className="pack-art__name">{name}</div>
        <div className="pack-art__line">
          <span>{line}</span>
        </div>
        <div className="pack-art__pillow" />
        <Plastic seed="Série Photographe" />
        <div className="pack-art__seal pack-art__seal--top" />
        <div className="pack-art__seal pack-art__seal--bottom" />
        <div className="pack-art__gloss" />
        <div className="pack-art__shine" />
      </div>
    </div>
  );
}
