import { RESEAUX_PHOTOGRAPHES } from '../data/photographes';
import { tr } from '../i18n';

/** Série 4 : un bouton vers le compte Instagram ou TikTok du photographe de la carte (rien s'il n'en a pas). */
export function PhotographeLien({ name, className = '' }: { name?: string; className?: string }) {
  const compte = name ? RESEAUX_PHOTOGRAPHES[name] : undefined;
  if (!compte) return null;
  return (
    <a
      className={`photographe-lien photographe-lien--${compte.site.toLowerCase()} ${className}`}
      href={compte.url}
      target="_blank"
      rel="noreferrer"
      onClick={(e) => e.stopPropagation()}
      aria-label={tr(`Voir le compte ${compte.site} de ${name}`, `See ${name}'s ${compte.site} account`)}
    >
      <span className="photographe-lien__site">{compte.site}</span> @{compte.handle}
    </a>
  );
}
