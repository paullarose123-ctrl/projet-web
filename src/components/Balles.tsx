import { useEffect, useRef, useState } from 'react';
import { PawShape } from './Logo';
import { num, tr } from '../i18n';

// La monnaie du jeu : les « crédits » (le composant garde son nom d'AthletiCards).
// Une pièce couleur miel frappée de la patte du logo.
export function BallIcon({ className = '' }: { className?: string }) {
  return (
    <svg className={`ball-icon ${className}`} viewBox="0 0 20 20" aria-hidden="true">
      <circle cx={10} cy={10} r={9} fill="#d9a441" />
      <circle cx={10} cy={10} r={9} fill="url(#ball-shade)" />
      <circle cx={10} cy={10} r={7.4} fill="none" stroke="#fff3d1" strokeOpacity={0.45} strokeWidth={0.7} />
      {/* la patte du logo (trois doigts), frappée sur la pièce */}
      <g transform="translate(10 10.2) scale(0.115) translate(-50 -50)">
        <PawShape fill="#fff6dc" />
      </g>
      <defs>
        <radialGradient id="ball-shade" cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#fff" stopOpacity="0.45" />
          <stop offset="1" stopColor="#5e3b07" stopOpacity="0.4" />
        </radialGradient>
      </defs>
    </svg>
  );
}

/** au-delà, le solde est celui des crédits illimités (voir UNLIMITED_BALLES dans store/game.ts) */
const INFINITE = 99_999_999_999;

/**
 * compact : sur un petit écran (barre du haut d'un téléphone), un solde d'au moins un million s'écrit en abrégé
 * (« 28,6 M ») pour laisser la place au compte ; le nombre entier reste affiché partout ailleurs.
 */
export function Balles({ value, className = '', compact = false }: { value: number; className?: string; compact?: boolean }) {
  const infinite = value >= INFINITE;
  const short = compact && !infinite && value >= 1_000_000;
  // le solde saute vers le haut quand on gagne des graines, s'enfonce quand on en dépense
  const previous = useRef(value);
  const [move, setMove] = useState<{ dir: 'up' | 'down'; key: number } | null>(null);
  useEffect(() => {
    if (value === previous.current) return;
    setMove((m) => ({ dir: value > previous.current ? 'up' : 'down', key: (m?.key ?? 0) + 1 }));
    previous.current = value;
    const id = window.setTimeout(() => setMove(null), 700);
    return () => window.clearTimeout(id);
  }, [value]);
  return (
    <span className={`balles ${className}${short ? ' balles--compact' : ''}${move ? ` is-${move.dir}` : ''}`} key={move?.key}>
      <BallIcon />
      <span className="balles__value">{infinite ? '∞' : num(value)}</span>
      {short && (
        <span className="balles__value balles__value--court" aria-hidden="true">
          {num(value, { notation: 'compact', maximumFractionDigits: 1 })}
        </span>
      )}
      <span className="visually-hidden">{infinite ? tr(' crédits illimités', ' unlimited credits') : tr(' crédits', ' credits')}</span>
    </span>
  );
}
