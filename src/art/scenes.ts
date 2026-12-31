import type { SceneDef } from '../components/PackScene';

// Paysages du site, dans le même langage que les boosters : chaque écran a son affiche.

/** Fond de page : sous-bois de sapins sous un ciel de nuit, en tons sourds pour ne pas gêner la lecture. */
export const SITE_SCENE: SceneDef = {
  kind: 'foret',
  stars: true,
  palette: { sky: ['#0a1411', '#23402f'], sun: '#efe1b8', far: '#2b4a3a', near: '#08110d', accent: '#ffffff' },
};

/** Le même sous-bois pendant Halloween : ciel violet et grosse lune orange. */
export const SITE_SCENE_HALLOWEEN: SceneDef = {
  kind: 'foret',
  stars: true,
  palette: { sky: ['#110a20', '#3a1f46'], sun: '#ffb35c', far: '#2e2142', near: '#0a0712', accent: '#ffffff' },
};

/** Le même sous-bois pendant le Jour des morts : nuit bleu marine virant au rose mexicain, collines turquoise, lune dorée. */
export const SITE_SCENE_MUERTOS: SceneDef = {
  kind: 'foret',
  stars: true,
  palette: { sky: ['#06182e', '#8a1d63'], sun: '#ffd166', far: '#17485a', near: '#05101a', accent: '#ffffff' },
};

/** Le fond du site pendant Noël : une nuit d'hiver bleue sous la lune, des collines enneigées et des sapins poudrés. */
export const SITE_SCENE_NOEL: SceneDef = {
  kind: 'neige',
  stars: true,
  palette: { sky: ['#061430', '#24507e'], sun: '#f4fbff', far: '#5d7fa8', near: '#06101f', accent: '#e9f3ff' },
};

/**
 * Les nouveaux fonds du jeu après l'hiver (à partir du 1er janvier 2027, 8 h, avec la Série 4 · Photographes).
 * - heure-doree : l'heure dorée des photographes animaliers, une lisière de forêt sous un soleil bas couleur miel,
 *   ciel bleu canard qui vire à l'ambre ;
 * - sous-bois : le retour au sous-bois vert du carnet de naturaliste, le tout premier décor du jeu ;
 * - aube : une aube de printemps sur des prés en fleurs : bleu ardoise, rose poudré et brume.
 */
export const FOND_SCENES = {
  'heure-doree': {
    kind: 'foret',
    palette: { sky: ['#10262b', '#c97a3a'], sun: '#ffd58a', far: '#3d4a35', near: '#0b130f', accent: '#ffe6b0' },
  },
  'sous-bois': SITE_SCENE,
  aube: {
    kind: 'printemps',
    stars: true,
    palette: { sky: ['#141a33', '#c98a9a'], sun: '#fff1dc', far: '#4c5878', near: '#0b0f1e', accent: '#f3d6dc' },
  },
} satisfies Record<string, SceneDef>;

/**
 * Les teintes possibles du fond Heure dorée : la même lisière de forêt, sous d'autres couleurs de ciel et de collines
 * (l'interface garde ses couleurs). La teinte retenue est TEINTE_HEURE_DOREE ; en développement et sur la page
 * d'aperçu, `?teinte=soir` (etc.) en montre une autre.
 */
const foret = (palette: SceneDef['palette']): SceneDef => ({ kind: 'foret', palette });
export const TEINTES_HEURE_DOREE = {
  // bleu canard et ambre (la première proposition)
  ambre: FOND_SCENES['heure-doree'],
  // un soir rose et violet
  soir: foret({ sky: ['#1a1636', '#d4788c'], sun: '#ffe0c8', far: '#4a3b5c', near: '#0d0b18', accent: '#ffd9df' }),
  // un sous-bois vert tendre, au soleil
  emeraude: foret({ sky: ['#0d2620', '#9cc06a'], sun: '#fff2b0', far: '#2e5a3c', near: '#08140e', accent: '#f4ffd0' }),
  // pourpre et cuivre, un couchant d'automne
  cuivre: foret({ sky: ['#1e0f1c', '#c0532c'], sun: '#ffc27a', far: '#4d2a2c', near: '#120809', accent: '#ffd8b0' }),
  // turquoise et pêche, un couchant tropical
  lagon: foret({ sky: ['#0b2a33', '#f2a27c'], sun: '#fff0d4', far: '#2a5a5c', near: '#071518', accent: '#ffe4d0' }),
} satisfies Record<string, SceneDef>;

export type TeinteHeureDoree = keyof typeof TEINTES_HEURE_DOREE;

/** La teinte retenue pour le fond Heure dorée. */
export const TEINTE_HEURE_DOREE: TeinteHeureDoree = 'lagon';

/** Le fond du site pour un fond donné (avec, pour l'heure dorée, l'aperçu d'une autre teinte dans l'adresse). */
export function fondScene(fond: keyof typeof FOND_SCENES, early: boolean): SceneDef {
  if (fond !== 'heure-doree') return FOND_SCENES[fond];
  const asked = early && typeof location !== 'undefined' ? new URLSearchParams(location.search).get('teinte') : null;
  const key = asked && asked in TEINTES_HEURE_DOREE ? (asked as TeinteHeureDoree) : TEINTE_HEURE_DOREE;
  return TEINTES_HEURE_DOREE[key];
}

/** Accueil (boosters gratuits) : sommets à l'aube et un aigle. */
export const HERO_SCENE: SceneDef = {
  kind: 'montagne',
  creature: 'aigle',
  palette: { sky: ['#1a2c4e', '#f4a06a'], sun: '#ffe7bd', far: '#8a8fb0', near: '#101528', accent: '#fdf2e6' },
};

/** Accueil pendant Halloween : les mêmes sommets sous un ciel de nuit, une grosse lune orange. */
export const HERO_SCENE_HALLOWEEN: SceneDef = {
  kind: 'montagne',
  stars: true,
  palette: { sky: ['#120a24', '#7a2f4a'], sun: '#ffa94d', far: '#4b3463', near: '#0c0716', accent: '#b9a3d6' },
};

/** Accueil pendant le Jour des morts : les mêmes sommets sous un crépuscule magenta et turquoise, une lune dorée. */
export const HERO_SCENE_MUERTOS: SceneDef = {
  kind: 'montagne',
  stars: true,
  palette: { sky: ['#08213f', '#d1347a'], sun: '#ffd166', far: '#1d5d6e', near: '#071422', accent: '#7fe0d0' },
};

/** Accueil pendant Noël : des sommets enneigés sous un ciel de nuit bleu, une grosse lune blanche. */
export const HERO_SCENE_NOEL: SceneDef = {
  kind: 'neige',
  stars: true,
  palette: { sky: ['#0a1a3c', '#3d6c9c'], sun: '#f4fbff', far: '#7795bd', near: '#0a1628', accent: '#f1f7ff' },
};

/** Bannières des écrans */
export const SCREEN_SCENES = {
  // collection : prairie au crépuscule, un lapin dans les fleurs
  collection: {
    kind: 'collines',
    creature: 'lapin',
    palette: { sky: ['#203a5c', '#f6b26b'], sun: '#fff0cf', far: '#7d9a6a', near: '#12200f', accent: '#ff8fb1' },
  },
  // marché : sous la surface d'un récif, un banc de poissons dans les rayons de lumière
  mercato: {
    kind: 'recif',
    creature: 'banc',
    palette: { sky: ['#6fe0ea', '#2470b0'], sun: '#f2feff', far: '#4aa6d6', near: '#0c3364', accent: '#ffd166' },
  },
  // arène : volcan en éruption et ptérosaures
  matchs: {
    kind: 'volcan',
    creature: 'pteros',
    palette: { sky: ['#2a0e1e', '#e2574c'], sun: '#ffd7a0', far: '#8a3a3e', near: '#160709', accent: '#ffb347' },
  },
  // profil : forêt au crépuscule, comme le dos des cartes
  profil: {
    kind: 'foret',
    palette: { sky: ['#14273f', '#f0a468'], sun: '#fff0cf', far: '#6b7f6a', near: '#0b170f', accent: '#ffffff' },
  },
  // boutique : aurore boréale
  boutique: {
    kind: 'aurore',
    palette: { sky: ['#070f1f', '#2a2266'], sun: '#f0eeff', far: '#3e3f86', near: '#070917', accent: '#5ff2c0', accent2: '#d27bff' },
  },
} satisfies Record<string, SceneDef>;
