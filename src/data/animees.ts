// Cartes Animées de la Série 1 : une vraie vidéo de l'animal, en boucle, à la place de sa photo, dans un contour rubis.
// Une version spéciale de la carte (comme la Prime), un peu plus rare qu'une Prime et un peu moins qu'une Icône.
// Vidéos de Gabriele Brancati (Pexels, licence Pexels : utilisation libre), recadrées au format de la carte
// (600 × 800), environ 9 secondes jouées à l'endroit, raccordées en fondu pour boucler sans à-coup.

export interface Animee {
  /** fichier dans public/videos/animees/ (sans extension : .mp4 et .webm) */
  file: string;
  author: string;
  license: string;
  /** page de la vidéo d'origine */
  page: string;
}

const PEXELS = 'Licence Pexels';
const BRANCATI = 'Gabriele Brancati';

export const ANIMEES: Record<string, Animee> = {
  'ours-brun': { file: 'ours-brun', author: BRANCATI, license: PEXELS, page: 'https://www.pexels.com/fr-fr/video/animal-animaux-ours-ours-brun-17368212/' },
  'lynx-pardelle': { file: 'lynx-pardelle', author: BRANCATI, license: PEXELS, page: 'https://www.pexels.com/fr-fr/video/lynx-iberique-sauvage-dans-son-habitat-naturel-30135188/' },
  'renard-roux': { file: 'renard-roux', author: BRANCATI, license: PEXELS, page: 'https://www.pexels.com/fr-fr/video/animal-renard-faune-photographie-animaliere-18832351/' },
  cerf: { file: 'cerf', author: BRANCATI, license: PEXELS, page: 'https://www.pexels.com/fr-fr/video/bois-animal-herbe-fourrure-15953921/' },
  hyene: { file: 'hyene', author: BRANCATI, license: PEXELS, page: 'https://www.pexels.com/fr-fr/video/nature-carnivore-animal-sauvage-couche-15750162/' },
};

/** Adresses de la vidéo d'une carte Animée (MP4 pour tous, WebM plus léger pour les navigateurs qui le lisent). */
export function animeeVideo(athleteId: string): { mp4: string; webm: string } | undefined {
  const animee = ANIMEES[athleteId];
  if (!animee) return undefined;
  const base = `${import.meta.env.BASE_URL}videos/animees/${animee.file}`;
  return { mp4: `${base}.mp4`, webm: `${base}.webm` };
}
