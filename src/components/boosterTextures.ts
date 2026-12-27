// Images des boosters pour l'ouverture en 3D (Booster3D) : chaque sachet est photographié une fois pour toutes
// depuis PackArt par scripts/boosters/textures.mjs (même dessin qu'à l'écran), puis plaqué sur un sachet en volume.
// Un booster sans image (un nouveau pack, ou le jeu en anglais) garde l'ouverture d'avant.

const FILES = import.meta.glob<string>('../assets/boosters/*.webp', { query: '?url', import: 'default' });

/** Nom de fichier d'un booster : sa couleur, sa famille et son nom (le nom change avec la langue). */
export function boosterKey(tone: string, sport: string | undefined, packName: string): string {
  return `${tone}-${sport ?? ''}-${packName}`
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/** Dos des cartes d'une série (« mixte » : le dos de la Série 1 sans son étiquette). */
export function backKey(serie: number, mixed = false): string {
  return serie === 1 && mixed ? 'dos-1-mixte' : `dos-${serie}`;
}

/** Adresse de l'image, ou null si ce booster n'a pas encore la sienne. */
export async function boosterTexture(key: string): Promise<string | null> {
  const load = FILES[`../assets/boosters/${key}.webp`];
  return load ? load() : null;
}
