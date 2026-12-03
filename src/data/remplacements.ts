// Espèces retirées du jeu et remplacées par une autre : l'identifiant d'avant donne celui de l'espèce qui la remplace.
// Les sauvegardes sont converties à leur chargement (store/game.ts) ; les cartes venues du serveur (marché en ligne,
// échanges, vitrines des amis) passent par currentAthleteId.

/**
 * Icônes sans aucune vraie photo possible (disparues avant la photographie, ou jamais photographiées vivantes)
 * → espèce disparue récemment, photographiée vivante (sauvegardes < v7).
 */
export const ICONES_REMPLACEES: Record<string, string> = {
  dodo: 'thylacine',
  aurochs: 'melomys',
  moa: 'paruline-de-bachman',
  'grand-pingouin': 'canard-des-mariannes',
  aepyornis: 'cyprinodon-de-catarina',
  baiji: 'rainette-de-rabb',
  'rhytine-de-steller': 'crapaud-dore',
  'phoque-moine-des-caraibes': 'scinque-de-christmas',
};

/**
 * Icônes retirées du jeu en octobre 2026 → Icône restante de même rareté et, si possible, de même famille
 * (sauvegardes < v9). Il n'y a plus d'Icône Épique : les deux tigres deviennent le lion de l'Atlas (Légendaire).
 */
export const ICONES_RETIREES: Record<string, string> = {
  'tigre-de-java': 'thylacine',
  'tigre-de-la-caspienne': 'lion-de-l-atlas',
  'tigre-de-bali': 'lion-de-l-atlas',
  'panthere-de-formose': 'grizzly-de-californie',
  'cerf-de-schomburgk': 'wapiti-de-l-est',
  'tourte-voyageuse': 'tetras-des-bruyeres',
  'arlequin-de-chiriqui': 'crapaud-dore',
};

/**
 * Créatures préhistoriques retirées du jeu en octobre 2026 → Icône récente de même rareté (sauvegardes < v8) :
 * les Légendaires deviennent le lion de l'Atlas, les Épiques un tigre disparu, et ainsi de suite.
 */
export const PREHISTOIRE_REMPLACEE: Record<string, string> = {
  // Légendaires
  't-rex': 'lion-de-l-atlas',
  mammouth: 'lion-de-l-atlas',
  velociraptor: 'lion-de-l-atlas',
  // Épiques (plus d'Icône Épique : elles deviennent Légendaires)
  triceratops: 'lion-de-l-atlas',
  megalodon: 'lion-de-l-atlas',
  brachiosaure: 'lion-de-l-atlas',
  stegosaure: 'lion-de-l-atlas',
  spinosaure: 'lion-de-l-atlas',
  smilodon: 'lion-de-l-atlas',
  // Rares
  diplodocus: 'loup-du-japon',
  ankylosaure: 'loup-du-japon',
  allosaure: 'loup-du-japon',
  iguanodon: 'loup-du-japon',
  pteranodon: 'conure-de-caroline',
  mosasaure: 'conure-de-caroline',
  archeopteryx: 'conure-de-caroline',
  plesiosaure: 'conure-de-caroline',
  // Peu communes
  giganotosaure: 'bison-du-caucase',
  'ours-des-cavernes': 'bison-du-caucase',
  argentinosaure: 'rhinoceros-de-java-du-vietnam',
  titanoboa: 'autruche-d-arabie',
  quetzalcoatlus: 'autruche-d-arabie',
  dimetrodon: 'grizzly-de-californie',
  'lion-des-cavernes': 'grizzly-de-californie',
  ichtyosaure: 'loutre-du-japon',
  // Communes
  dunkleosteus: 'bubale',
  megaloceros: 'wapiti-de-l-est',
  trilobite: 'caribou-de-dawson',
  meganeura: 'tetras-des-bruyeres',
  deinosuchus: 'emeu-de-king-island',
};

/**
 * Espèces retirées de la Série 1 en novembre 2026 → espèce de la même famille, de même rareté et du même milieu
 * (sauvegardes < v20) : le pipa devient la grenouille volante.
 */
export const SERIE1_RETIREES: Record<string, string> = {
  pipa: 'rhacophore',
};

/**
 * Espèces retirées de la Série 1 en décembre 2026 (sauvegardes < v25) : le calmar géant, seule Rare des invertébrés,
 * devient le cachalot, son grand prédateur des profondeurs, Rare lui aussi.
 */
export const SERIE1_RETIREES_DEC: Record<string, string> = {
  'calmar-geant': 'cachalot',
};

/**
 * Espèces de la Série 2 (Mexique) remplacées avant sa sortie, faute de vraie photo libre → espèce de la même famille
 * et, pour l'Icône, Icône (sauvegardes < v11 de la page d'aperçu : la série n'était pas sortie sur le site public).
 */
export const SERIE2_REMPLACEES: Record<string, string> = {
  totoaba: 'xenotoca-a-queue-rouge',
  'fourmi-a-escamoles': 'ver-de-maguey',
  'quiscale-a-bec-fin': 'skiffia-dore',
};

/**
 * Cartes de la Série 3 (Hiver) retirées avant sa sortie, faute de vraie photo (page d'aperçu seulement) : ses Icônes
 * deviennent une Icône de la Série 1, les autres une espèce de l'hiver de la même famille. Le cormoran de Pallas et
 * l'otarie du Japon en sont sortis : ils sont revenus comme Icônes de la série, avec le grand pingouin (REVENUS).
 */
export const SERIE3_RETIREES: Record<string, string> = {
  'canard-du-labrador': 'canard-des-mariannes',
  'loup-des-malouines': 'loup-du-japon',
  'criquet-des-rocheuses': 'tetras-des-bruyeres',
  'poisson-des-glaces': 'loup-atlantique',
  'legine-antarctique': 'loup-atlantique',
  golomyanka: 'omble-chevalier',
  'calmar-colossal': 'meduse-a-criniere-de-lion',
};

/**
 * Retirés du jeu puis revenus : le phoque moine des Caraïbes est redevenu une Icône dans la Série 2, le grand pingouin
 * dans la Série 3 (avec le cormoran de Pallas et l'otarie du Japon, sortis de SERIE3_RETIREES).
 */
const REVENUS = new Set(['phoque-moine-des-caraibes', 'grand-pingouin']);

/**
 * Espèces retirées de la Série 2 (Mexique) après sa sortie → espèce proche (sauvegardes < v24) : le skiffia doré, faute
 * d'une belle photo, devient le cyprinodon de Catarina, autre petit poisson Icône du Mexique.
 */
export const SERIE2_RETIREES: Record<string, string> = {
  'skiffia-dore': 'cyprinodon-de-catarina',
};

/** Identifiant actuel d'une carte qui a pu être enregistrée avant un remplacement. */
export function currentAthleteId(id: string): string {
  const next = PREHISTOIRE_REMPLACEE[id] ?? (REVENUS.has(id) ? undefined : ICONES_REMPLACEES[id]) ?? id;
  const icon = ICONES_RETIREES[next] ?? next;
  const serie2 = SERIE2_REMPLACEES[icon] ?? icon;
  const serie2b = SERIE2_RETIREES[serie2] ?? serie2;
  const serie3 = SERIE3_RETIREES[serie2b] ?? serie2b;
  const serie1 = SERIE1_RETIREES[serie3] ?? serie3;
  return SERIE1_RETIREES_DEC[serie1] ?? serie1;
}
