import { RESEAUX_PHOTOGRAPHES } from '../data/photographes';
import { tr } from '../i18n';

function IconeInstagram() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

function IconeTiktok() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M14 3h3c.2 1.9 1.6 3.4 3.5 3.6v3c-1.3 0-2.5-.4-3.5-1v6.2A5.8 5.8 0 1 1 11.2 9v3.1a2.8 2.8 0 1 0 2.8 2.8V3z" />
    </svg>
  );
}

/** Série 4 : un bouton vers le compte Instagram ou TikTok du photographe de la carte (rien s'il n'en a pas). */
export function PhotographeLien({ name, className = '' }: { name?: string; className?: string }) {
  const compte = name ? RESEAUX_PHOTOGRAPHES[name] : undefined;
  if (!compte) return null;
  return (
    <a
      className={`photographe-lien ${className}`}
      href={compte.url}
      target="_blank"
      rel="noreferrer"
      onClick={(e) => e.stopPropagation()}
      aria-label={tr(`Voir le compte ${compte.site} de ${name}`, `See ${name}'s ${compte.site} account`)}
    >
      {compte.site === 'TikTok' ? <IconeTiktok /> : <IconeInstagram />}@{compte.handle}
      <span className="photographe-lien__go" aria-hidden="true">↗</span>
    </a>
  );
}
