import type { SceneDef } from '../components/PackScene';
import type { Athlete } from '../engine/types';
import { HERO_SCENE, SCREEN_SCENES } from './scenes';
import { NOUVEAUX, arenaScene } from './arenes';
import { HABITATS, HABITATS_HIVER, HABITATS_MEXIQUE } from '../data/habitats';
import { isReleased } from '../engine/series';
import { tr } from '../i18n';

// Bannière du profil : le joueur choisit le paysage peint derrière sa photo et son pseudo, parmi les décors du jeu.
// Les paysages des écrans et des duels sont libres ; ceux des cartes Habitat se débloquent quand on a découvert la carte.
// Le choix est gardé dans la partie et dans le profil public : les amis voient la bannière derrière son nom.

export type BanniereGroupe = 'jeu' | 'duel' | 'habitat';

export interface Banniere {
  /** identifiant gardé dans la sauvegarde et le profil public */
  id: string;
  name: string;
  scene: SceneDef;
  groupe: BanniereGroupe;
  /** carte Habitat à découvrir pour la débloquer */
  habitat?: string;
  /** série de la carte Habitat (pas proposée avant la sortie de la série) */
  serie?: number;
}

/** La bannière d'origine du profil. */
export const BANNIERE_DEFAUT = 'profil';

const ARENES_NOMS: Array<[number, string]> = [
  [14, 'Prairie au matin'],
  [13, 'Lisière en automne'],
  [12, 'Clair de lune sur la taïga'],
  [11, 'Forêt tropicale à l’aube'],
  [10, 'Savane dorée'],
  [9, 'Sommets au couchant'],
  [8, 'Aurore sur la banquise'],
  [7, 'Haute mer et dauphins'],
  [6, 'Jungle de nuit'],
  [5, 'Récif profond'],
  [4, 'Savane pourpre'],
  [3, 'Marais au soleil couchant'],
  [2, 'Volcan et ciel de braise'],
  [1, 'Océan sous les étoiles'],
];

const habitat = (a: Athlete): Banniere => ({
  id: a.id,
  // le nom de la carte Habitat, relu dans la langue du joueur
  get name() {
    return a.last;
  },
  scene: a.habitat!.scene,
  groupe: 'habitat',
  habitat: a.id,
  serie: a.serie ?? 1,
});

export const BANNIERES: Banniere[] = [
  { id: BANNIERE_DEFAUT, name: 'Forêt au crépuscule', scene: SCREEN_SCENES.profil, groupe: 'jeu' },
  { id: 'accueil', name: 'Sommets à l’aube', scene: HERO_SCENE, groupe: 'jeu' },
  { id: 'collection', name: 'Prairie aux lapins', scene: SCREEN_SCENES.collection, groupe: 'jeu' },
  { id: 'marche', name: 'Sous le récif', scene: SCREEN_SCENES.mercato, groupe: 'jeu' },
  { id: 'arene', name: 'Volcan et ptérosaures', scene: SCREEN_SCENES.matchs, groupe: 'jeu' },
  { id: 'boutique', name: 'Aurore boréale', scene: SCREEN_SCENES.boutique, groupe: 'jeu' },
  ...ARENES_NOMS.map(([division, name]): Banniere => ({ id: `ligue-${division}`, name, scene: arenaScene(division), groupe: 'duel' })),
  ...NOUVEAUX.map((n, i): Banniere => ({ id: `decor-${i}`, name: n.name, scene: n.scene, groupe: 'duel' })),
  ...[...HABITATS, ...HABITATS_MEXIQUE, ...HABITATS_HIVER].filter((a) => a.habitat).map(habitat),
];

/** Les noms des décors en anglais. */
const NOMS_EN: Record<string, string> = {
  "Prairie au matin": "Meadow in the morning",
  "Lisière en automne": "Forest edge in autumn",
  "Clair de lune sur la taïga": "Moonlight over the taiga",
  "Forêt tropicale à l’aube": "Rainforest at dawn",
  "Savane dorée": "Golden savanna",
  "Sommets au couchant": "Peaks at sunset",
  "Aurore sur la banquise": "Aurora over the pack ice",
  "Haute mer et dauphins": "Open sea and dolphins",
  "Jungle de nuit": "Jungle at night",
  "Récif profond": "Deep reef",
  "Savane pourpre": "Purple savanna",
  "Marais au soleil couchant": "Marsh at sunset",
  "Volcan et ciel de braise": "Volcano and ember sky",
  "Océan sous les étoiles": "Ocean under the stars",
  "Forêt au crépuscule": "Forest at dusk",
  "Sommets à l’aube": "Peaks at dawn",
  "Prairie aux lapins": "Rabbit meadow",
  "Sous le récif": "Under the reef",
  "Volcan et ptérosaures": "Volcano and pterosaurs",
  "Aurore boréale": "Northern lights",
  "Banquise au soleil de minuit": "Pack ice under the midnight sun",
  "Grand canyon au couchant": "Grand canyon at sunset",
  "Bambouseraie dans la brume": "Bamboo grove in the mist",
  "Chute d’eau tropicale": "Tropical waterfall",
  "Abysses lumineuses": "Glowing deep sea",
  "Grotte aux cristaux": "Crystal cave",
  "Lac de montagne": "Mountain lake",
  "Forêt sous la neige": "Forest under snow",
  "Cerisiers en fleurs": "Cherry blossoms",
  "Désert de cactus": "Cactus desert",
  "Bush australien": "Australian bush",
  "Lagon aux méduses": "Jellyfish lagoon",
  "Banc de poissons": "School of fish",
  "Cerf sous les étoiles": "Deer under the stars",
};

// le nom des décors du jeu et des duels se relit dans la langue du joueur (les habitats ont déjà le leur)
for (const b of BANNIERES) {
  if (b.groupe === 'habitat') continue;
  const fr = b.name;
  Object.defineProperty(b, 'name', { get: () => tr(fr, NOMS_EN[fr] ?? fr), enumerable: true });
}

const BY_ID: Record<string, Banniere> = Object.fromEntries(BANNIERES.map((b) => [b.id, b]));

/** La bannière choisie (celle d'origine si l'identifiant est vide ou inconnu). */
export function banniere(id: string | null | undefined): Banniere {
  return (id && BY_ID[id]) || BY_ID[BANNIERE_DEFAUT];
}

/** Bannières proposées aujourd'hui (les habitats d'une série pas encore sortie restent cachés). */
export function bannieresProposees(now: number = Date.now()): Banniere[] {
  return BANNIERES.filter((b) => !b.serie || isReleased(b.serie, now));
}

/** Le joueur peut-il prendre cette bannière ? */
export function banniereLibre(b: Banniere, discovered: Record<string, number>): boolean {
  return !b.habitat || !!discovered[b.habitat];
}
