import type { Athlete, CardFace } from './types';
import { ATHLETES_BY_ID } from '../data/athletes';
import { releasedAthletes } from './series';
import { milieuCourt, milieuCourtFr } from '../data/milieux';
import { MESURES, formatLongevite, formatPoids, formatTaille } from '../data/mesures';
import { CHIENS_DANS_LE_MONDE, POPULATIONS, formatPopulation } from '../data/populations';
import { canBePrime, isHabitat } from './cards';
import { CONTINENTS_MULTIPLES, type Continent } from '../data/repartition';
import { ENCYCLOPEDIE, REGIMES, RYTHMES, UICN, type Encyclo, type RegimeId, type Uicn } from '../data/encyclopedie';
import { makeUid, pick, shuffle, type Rng } from './random';
import { DIVISION_COUNT } from './divisions';
import { HARD_DIVISION } from './league';
import { tr } from '../i18n';

// Duel de records : un jeu de culture générale sur les animaux, avec leurs vraies mesures.
// Un duel se joue en 5 manches ; chaque manche est une question tirée au sort : un record (le plus lourd, le plus
// petit, le plus menacé…) ou une question oui/non (« Vit en Afrique ? », « Pond des œufs ? », « Sait voler ? »,
// « Plus lourd qu'un humain ? »). Les questions sont rangées par thème (poids, régime, rythme de vie…) : un duel
// pioche cinq thèmes différents, avec au plus trois questions oui/non.
// Chaque joueur envoie un de ses 5 animaux, pas encore joué, sans voir ses mesures : il faut savoir.
// La vraie mesure la plus forte (ou la plus faible, selon le record) gagne ; pour une question, un « oui » bat un « non ».
// Les réponses viennent des mesures des cartes (data/mesures.ts), des populations, de la répartition et de
// l'encyclopédie des espèces (data/encyclopedie.ts), celle des fiches « En savoir plus ».

export const TEAM_SIZE = 5;
export const ROUNDS = 5;
/** Manches décisives au plus en cas d'égalité après les 5 manches ; si l'égalité tient encore, c'est un match nul. */
export const MAX_TIEBREAKS = 3;

export type RecordId =
  | 'lourd'
  | 'leger'
  | 'plus-lourd-qu-un-humain'
  | 'moins-d-un-kilo'
  | 'grand'
  | 'petit'
  | 'plus-grand-qu-un-humain'
  | 'vieux'
  | 'ephemere'
  | 'plus-de-20-ans'
  | 'nombreux'
  | 'rare'
  | 'plus-d-un-million'
  | 'menace'
  | 'menacee'
  | 'afrique'
  | 'asie'
  | 'amerique'
  | 'europe'
  | 'oceanie'
  | 'plusieurs-continents'
  | 'mammifere'
  | 'oiseau'
  | 'reptile'
  | 'poisson'
  | 'amphibien'
  | 'insecte'
  | 'carnivore'
  | 'herbivore'
  | 'omnivore'
  | 'insectivore'
  | 'piscivore'
  | 'nocturne'
  | 'diurne'
  | 'solitaire'
  | 'oeufs'
  | 'vole'
  | 'groupe'
  | 'mer'
  | 'foret'
  | 'montagne'
  | 'desert-savane'
  | 'eau-douce'
  | 'cotes'
;

/** Thèmes des questions : un duel n'en pose jamais deux du même thème. */
export type Theme =
  | 'poids'
  | 'taille'
  | 'longevite'
  | 'population'
  | 'menaces'
  | 'continent'
  | 'classe'
  | 'regime'
  | 'rythme'
  | 'vie-sociale'
  | 'petits'
  | 'vol'
  | 'milieu'
;

export const THEMES: Record<Theme, string> = {
  get poids() {
    return tr('Poids', 'Weight');
  },
  get taille() {
    return tr('Taille', 'Size');
  },
  get longevite() {
    return tr('Longévité', 'Lifespan');
  },
  get population() {
    return tr('Population', 'Population');
  },
  get menaces() {
    return tr('Menaces', 'Threats');
  },
  get continent() {
    return tr('Continents', 'Continents');
  },
  get classe() {
    return tr('Classe', 'Class');
  },
  get regime() {
    return tr('Régime', 'Diet');
  },
  get rythme() {
    return tr('Rythme de vie', 'Daily rhythm');
  },
  get 'vie-sociale'() {
    return tr('Vie sociale', 'Social life');
  },
  get petits() {
    return tr('Naissance', 'Birth');
  },
  get vol() {
    return tr('Vol', 'Flight');
  },
  get milieu() {
    return tr('Milieu de vie', 'Habitat');
  },
};

export interface RecordDef {
  id: RecordId;
  theme: Theme;
  name: string;
  desc: string;
  /** le plus grand chiffre gagne (max) ou le plus petit (min) */
  best: 'max' | 'min';
  /** question oui/non (valeur 1 ou 0) plutôt qu'un record chiffré */
  question?: boolean;
  value: (athlete: Athlete) => number | null;
  format: (value: number, athlete: Athlete) => string;
}

const extinct = (a: Athlete) => !!a.retired;

/** Individus encore vivants : 0 pour une espèce éteinte, les chiens du monde pour une race de chien. */
function population(a: Athlete): number | null {
  if (extinct(a)) return 0;
  if (a.race) return CHIENS_DANS_LE_MONDE;
  return POPULATIONS[a.id] ?? null;
}

const poids = (a: Athlete) => MESURES[a.id]?.[0] ?? null;
const taille = (a: Athlete) => MESURES[a.id]?.[1] ?? null;
const formatPop = (n: number, a: Athlete) => (n === 0 && extinct(a) ? 'Éteint' : a.race ? `${formatPopulation(n)} (tous les chiens)` : formatPopulation(n));

// ───── continents et classes, pour les questions oui/non ─────

/**
 * Continent du pays emblématique de l'espèce (la Russie compte pour l'Asie : ses espèces sont sibériennes).
 * Les espèces de plusieurs continents sont dans src/data/repartition.ts.
 */
const CONTINENT: Record<string, Continent> = Object.fromEntries(
  (
    [
      ['afrique', 'BW CD CG CM DZ EG ET GA GH KE KM LR MA MG MU NA RW SC SD SO TZ ZA'],
      ['asie', 'BD CN ID IN IR JP KZ LK MN MY NP PH SA SY TH TW VN RU'],
      ['europe', 'BE CH DE ES FI FR GB GB-ENG GB-SCT GB-WLS GR HR IE IS IT NL NO PL RO SI SE'],
      ['amerique', 'AR BO BR CA CL CO CR CU EC GT JM MX PA PE US GL'],
      ['oceanie', 'AU FJ MP NZ PG'],
    ] as Array<[Continent, string]>
  ).flatMap(([continent, codes]) => codes.split(' ').map((code) => [code, continent])),
);

type Classe = 'mammifere' | 'oiseau' | 'reptile' | 'poisson' | 'amphibien' | 'insecte' | 'autre';

const CLASSE_DES_FAMILLES: Partial<Record<Athlete['sport'], Classe>> = {
  felins: 'mammifere', canides: 'mammifere', ours: 'mammifere', primates: 'mammifere', geants: 'mammifere',
  ongules: 'mammifere', petits: 'mammifere', marsupiaux: 'mammifere', marins: 'mammifere',
  requins: 'poisson', poissons: 'poisson', rapaces: 'oiseau', oiseaux: 'oiseau', reptiles: 'reptile',
  amphibiens: 'amphibien', insectes: 'insecte',
};

/** Exceptions : les animaux de la ferme qui ne sont pas des mammifères, les araignées et les mille-pattes des insectes. */
const CLASSE_A_PART: Record<string, Classe> = {
  poule: 'oiseau', canard: 'oiseau', oie: 'oiseau', dindon: 'oiseau', pigeon: 'oiseau', perruche: 'oiseau',
  'poisson-rouge': 'poisson', escargot: 'autre', 'ver-a-soie': 'insecte',
  mygale: 'autre', 'mx-mygale': 'autre', scorpion: 'autre', 'veuve-noire': 'autre', epeire: 'autre', 'araignee-paon': 'autre',
  'mille-pattes': 'autre', 'scorpion-de-durango': 'autre', 'mygale-a-pattes-de-feu': 'autre',
  // la puce des neiges est un collembole : six pattes, mais pas un insecte
  'puce-des-neiges': 'autre',
};

export function classeOf(a: Athlete): Classe {
  if (CLASSE_A_PART[a.id]) return CLASSE_A_PART[a.id];
  if (a.sport === 'ferme') return 'mammifere';
  return CLASSE_DES_FAMILLES[a.sport] ?? 'autre';
}

const yesNo = (v: number) => (v ? tr('Oui', 'Yes') : tr('Non', 'No'));
const continentQuestion = (id: Continent, where: string): RecordDef => ({
  id,
  theme: 'continent',
  name: `Vit ${where}`,
  desc: `L’animal vit-il ${where} (à l’état sauvage, ou élevé partout pour un animal domestique) ? Les animaux de haute mer ne vivent sur aucun continent. Oui bat non.`,
  best: 'max',
  question: true,
  value: (a) => (continentsOf(a).includes(id) ? 1 : 0),
  format: (v, a) => `${yesNo(v)} · ${ouVitIl(a)}`,
});

const CONTINENT_NOMS: Record<Continent, [string, string]> = {
  afrique: ['Afrique', 'Africa'],
  asie: ['Asie', 'Asia'],
  amerique: ['Amérique', 'America'],
  europe: ['Europe', 'Europe'],
  oceanie: ['Océanie', 'Oceania'],
};
/** Où vit l'animal, pour la réponse : ses continents, ou la haute mer, ou l'Antarctique. */
function ouVitIl(a: Athlete): string {
  const list = continentsOf(a);
  if (list.length) return list.map((c) => tr(...CONTINENT_NOMS[c])).join(', ');
  return a.country === 'AQ' ? tr('Antarctique', 'Antarctica') : tr('Haute mer', 'Open sea');
}
const classeQuestion = (id: Exclude<Classe, 'autre'>, name: string, precision = ''): RecordDef => ({
  id,
  theme: 'classe',
  name: `Est ${name}`,
  desc: `L’animal est-il ${name} ?${precision} Oui bat non.`,
  best: 'max',
  question: true,
  value: (a) => (classeOf(a) === id ? 1 : 0),
  format: yesNo,
});

/** Territoires d'outre-mer : le continent n'est pas celui du drapeau (les Malouines sont en Amérique du Sud). */
const CONTINENT_A_PART: Record<string, Continent> = {};

/** Les continents où vit l'espèce : celui de son pays, et les autres pour une espèce de plusieurs continents. */
function continentsOf(a: Athlete): Continent[] {
  const own = CONTINENT_A_PART[a.id] ?? CONTINENT[a.country];
  return [...new Set([...(own ? [own] : []), ...(CONTINENTS_MULTIPLES[a.id] ?? [])])];
}

/** Question oui/non sur une mesure : « Plus lourd qu'un humain ? » ; la réponse montre la vraie mesure. */
const seuil = (
  id: RecordId,
  theme: Theme,
  name: string,
  desc: string,
  measure: (a: Athlete) => number | null,
  test: (v: number) => boolean,
  show: (v: number, a: Athlete) => string,
): RecordDef => ({
  id,
  theme,
  name,
  desc: `${desc} Oui bat non.`,
  best: 'max',
  question: true,
  value: (a) => {
    const v = measure(a);
    return v === null ? null : test(v) ? 1 : 0;
  },
  format: (v, a) => `${yesNo(v)} · ${show(measure(a) ?? 0, a)}`,
});

/** Question oui/non tirée de la fiche encyclopédique ; la réponse rappelle ce que dit la fiche. */
const fiche = (
  id: RecordId,
  theme: Theme,
  name: string,
  desc: string,
  test: (e: Encyclo, a: Athlete) => boolean,
  show?: (e: Encyclo) => string,
): RecordDef => ({
  id,
  theme,
  name,
  desc: `${desc} Oui bat non.`,
  best: 'max',
  question: true,
  value: (a) => {
    const e = ENCYCLOPEDIE[a.id];
    return e ? (test(e, a) ? 1 : 0) : null;
  },
  format: (v, a) => {
    const e = ENCYCLOPEDIE[a.id];
    return show && e ? `${yesNo(v)} · ${show(e)}` : yesNo(v);
  },
});


// ───── milieu de vie (le mot du losange de la carte), groupe ─────

const milieuQuestion = (id: RecordId, name: string, desc: string, milieux: string[], also?: (a: Athlete) => boolean): RecordDef => ({
  id,
  theme: 'milieu',
  name,
  desc: `${desc} Le milieu est celui écrit sur la carte. Oui bat non.`,
  best: 'max',
  question: true,
  value: (a) => (milieux.includes(milieuCourtFr(a)) || !!also?.(a) ? 1 : 0),
  format: (v, a) => `${yesNo(v)} · ${milieuCourt(a)}`,
});

/** Eau douce, d'après le milieu détaillé de la carte (« Fleuves », « Mares d'Amazonie », « Lac de Pátzcuaro »…). */
const EAU_DOUCE = /(?<!\p{L})(?:rivières?|fleuves?|lacs?|étangs?|mares|marais|amazone|sources|canaux)(?!\p{L})/iu;

// ───── ce qu'il mange : son régime, mais aussi son menu (le requin, carnivore, mange aussi des poissons) ─────

const mots = (words: string) => new RegExp(`(?<!\\p{L})(?:${words})(?!\\p{L})`, 'iu');
const POISSONS = mots('poissons?|saumons?|truites?|thons?|sardines?|harengs?|anchois|maquereaux?|morues?|carpes?|anguilles?|capelans?|lançons?');
const INSECTES = mots(
  'insectes?|fourmis|termites?|chenilles?|larves?|coléoptères?|criquets?|sauterelles?|mouches?|moustiques?|papillons?|abeilles?|guêpes?|cafards?|blattes?|grillons?|scarabées?|pucerons?|libellules?|moucherons?',
);
const PLANTES = mots(
  'plantes?|herbes?|feuilles?|feuillages?|fruits?|figues?|baies|graines?|racines?|tubercules?|bulbes?|nectar|pollen|bambous?|écorces?|fleurs?|bourgeons?|pousses?|céréales?|foin|glands?|noix|noisettes?|algues?|lichens?|mousses?|cactus|nopals?|eucalyptus|légumes?|tiges?|sève|champignons?|blé|maïs|riz|trèfle',
);

/** Le début du menu, pour la réponse (« Phoques, otaries, poissons… »). */
function menuCourt(menu: string): string {
  const first = menu.split(';')[0].trim();
  if (first.length <= 46) return first;
  const cut = first.slice(0, 46);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), 20)).replace(/[ ,;]+$/, '')}…`;
}

/** Mange-t-il de ceci ? Oui si c'est son régime, ou si son menu en contient (« Oui · Phoques, otaries, poissons… »). */
const mange = (id: RecordId, name: string, desc: string, regimes: RegimeId[], words: RegExp): RecordDef => ({
  id,
  theme: 'regime',
  name,
  desc: `${desc} Il suffit que ça fasse partie de son menu. Oui bat non.`,
  best: 'max',
  question: true,
  value: (a) => {
    const e = ENCYCLOPEDIE[a.id];
    return e ? (regimes.includes(e.regime) || words.test(e.menu) ? 1 : 0) : null;
  },
  format: (v, a) => {
    const e = ENCYCLOPEDIE[a.id];
    return e ? `${yesNo(v)} · ${menuCourt(e.menu)}` : yesNo(v);
  },
});

/** Vit en groupe : troupeau, meute, colonie, banc… (pas en solitaire, ni seulement en couple). */
const GROUPE = /groupe|troupeau|colonie|banc|meute|troupe|famille|harde|horde|clan|essaim|bande|grégaire|ruche|fourmilière|nuée|hordes/i;
const premierePartie = (text: string) => text.split(/[,;.(:]/)[0].trim();
// seule compte la première partie de la fiche (« Indépendant, mais tolère une colonie » : non)
const enGroupe = (e: Encyclo) => {
  const social = premierePartie(e.social);
  return !/^solitaire/i.test(social) && !/^en couples?\b/i.test(social) && GROUPE.test(social);
};

// ───── menaces : la Liste rouge de l'UICN ─────

/** Rang sur la Liste rouge, de 1 (préoccupation mineure) à 7 (éteinte) ; 0 pour un animal domestique ou non évalué. */
const RANG_UICN: Record<Uicn, number> = { DOM: 0, NE: 0, DD: 0, GRP: 0, LC: 1, NT: 2, VU: 3, EN: 4, CR: 5, EW: 6, EX: 7 };
const statut = (a: Athlete): Uicn | null => ENCYCLOPEDIE[a.id]?.uicn ?? (a.retired ? 'EX' : null);

// ───── naissance et vol ─────

/** Pond-il des œufs ? Ce que la fiche ne dit pas en toutes lettres (insectes, mammifères sans le mot « gestation »…). */
const PONTE_A_PART: Record<string, boolean> = {
  chevreuil: false, blaireau: false, melomys: false, numbat: false, salamandre: false, scorpion: false, 'crotale-du-mexique': false,
  // le requin-baleine garde ses œufs dans son ventre jusqu'à l'éclosion
  'requin-baleine': false, 'mx-requin-baleine': false,
  physalie: false, paradisier: true, cecilie: true, meduse: true, anemone: true,
  fourmi: true, 'fourmi-a-escamoles': true, paraponera: true, frelon: true, 'frelon-geant': true, bourdon: true, guepe: true, melipone: true,
  'dynaste-hercule': true, lucane: true, luciole: true, cigale: true, goliath: true,
};
function pondDesOeufs(e: Encyclo, a: Athlete): boolean {
  return PONTE_A_PART[a.id] ?? (/ponte|pond|œuf|incubation|couv/i.test(e.petits) && !/gestation/i.test(e.petits));
}

/** Oiseaux qui ne volent pas ; et parmi les autres animaux, ceux qui volent vraiment (planer ne compte pas). */
const OISEAUX_COUREURS = new Set([
  'manchot-empereur', 'autruche', 'autruche-d-arabie', 'kiwi', 'casoar', 'emeu', 'emeu-de-king-island',
  'hv-manchot-empereur', 'manchot-royal', 'manchot-adelie', 'manchot-a-jugulaire', 'gorfou-sauteur', 'grand-pingouin',
]);
const VOLANTS = new Set([
  'vampire', 'pipistrelle', 'chauve-souris-des-agaves',
  'abeille', 'monarque', 'mx-monarque', 'coccinelle', 'moustique', 'dynaste-hercule', 'lucane', 'libellule', 'luciole', 'cigale',
  'frelon', 'frelon-geant', 'criquet-pelerin', 'bourdon', 'morpho', 'guepe', 'goliath', 'melipone', 'bousier', 'mante-religieuse',
  'baronia', 'haricot-sauteur', 'ver-de-maguey', 'bourdon-polaire',
]);
const vole = (a: Athlete) => (classeOf(a) === 'oiseau' ? !OISEAUX_COUREURS.has(a.id) : VOLANTS.has(a.id));

export const RECORDS: Record<RecordId, RecordDef> = {
  // poids
  lourd: { id: 'lourd', theme: 'poids', name: 'Le plus lourd', desc: 'Le poids d’un adulte : le plus lourd gagne.', best: 'max', value: poids, format: (v) => formatPoids(v) },
  leger: { id: 'leger', theme: 'poids', name: 'Le plus léger', desc: 'Le poids d’un adulte : le plus léger gagne.', best: 'min', value: poids, format: (v) => formatPoids(v) },
  'plus-lourd-qu-un-humain': seuil('plus-lourd-qu-un-humain', 'poids', 'Lourd comme un humain', 'Un adulte pèse-t-il 70 kg ou plus ?', poids, (v) => v >= 70, (v) => formatPoids(v)),
  'moins-d-un-kilo': seuil('moins-d-un-kilo', 'poids', 'Pèse moins d’un kilo', 'Un adulte pèse-t-il moins d’un kilo ?', poids, (v) => v < 1, (v) => formatPoids(v)),
  // taille
  grand: {
    id: 'grand',
    theme: 'taille',
    name: 'Le plus grand',
    desc: 'Sa plus grande mesure (longueur, hauteur ou envergure) : le plus grand gagne.',
    best: 'max',
    value: taille,
    format: (v) => formatTaille(v),
  },
  petit: {
    id: 'petit',
    theme: 'taille',
    name: 'Le plus petit',
    desc: 'Sa plus grande mesure (longueur, hauteur ou envergure) : le plus petit gagne.',
    best: 'min',
    value: taille,
    format: (v) => formatTaille(v),
  },
  'plus-grand-qu-un-humain': seuil(
    'plus-grand-qu-un-humain',
    'taille',
    'Grand comme un humain',
    'Sa plus grande mesure (longueur, hauteur ou envergure) atteint-elle 1,75 m ou plus ?',
    taille,
    (v) => v >= 1.75,
    (v) => formatTaille(v),
  ),
  // longévité
  vieux: {
    id: 'vieux',
    theme: 'longevite',
    name: 'Vit le plus longtemps',
    desc: 'La longévité dans la nature : celui qui vit le plus vieux gagne.',
    best: 'max',
    value: (a) => MESURES[a.id]?.[3] ?? null,
    format: (v) => formatLongevite(v),
  },
  ephemere: {
    id: 'ephemere',
    theme: 'longevite',
    name: 'Vit le moins longtemps',
    desc: 'La longévité dans la nature : celui qui vit le moins longtemps gagne.',
    best: 'min',
    value: (a) => MESURES[a.id]?.[3] ?? null,
    format: (v) => formatLongevite(v),
  },
  'plus-de-20-ans': seuil(
    'plus-de-20-ans',
    'longevite',
    'Vit 20 ans ou plus',
    'Sa longévité dans la nature atteint-elle 20 ans ou plus ?',
    (a) => MESURES[a.id]?.[3] ?? null,
    (v) => v >= 20,
    (v) => formatLongevite(v),
  ),
  // population
  nombreux: {
    id: 'nombreux',
    theme: 'population',
    name: 'Le plus nombreux',
    desc: 'Le nombre d’individus encore vivants sur Terre : le plus nombreux gagne.',
    best: 'max',
    value: population,
    format: formatPop,
  },
  rare: {
    id: 'rare',
    theme: 'population',
    name: 'Le plus rare',
    desc: 'Le nombre d’individus encore vivants : le plus rare gagne. Une espèce éteinte n’en a plus aucun.',
    best: 'min',
    value: population,
    format: formatPop,
  },
  'plus-d-un-million': seuil(
    'plus-d-un-million',
    'population',
    'Un million ou plus sur Terre',
    'Reste-t-il au moins un million d’individus vivants ?',
    population,
    (v) => v >= 1_000_000,
    formatPop,
  ),
  // menaces
  menace: {
    id: 'menace',
    theme: 'menaces',
    name: 'Le plus menacé',
    desc: 'Sa catégorie sur la Liste rouge de l’UICN, de « préoccupation mineure » à « éteinte » : la plus grave gagne. Un animal domestique ou non évalué n’est pas sur l’échelle.',
    best: 'max',
    value: (a) => {
      const s = statut(a);
      return s ? RANG_UICN[s] : null;
    },
    format: (_, a) => UICN[statut(a) ?? 'NE'].label,
  },
  menacee: {
    id: 'menacee',
    theme: 'menaces',
    name: 'Est menacé',
    desc: 'L’espèce est-elle classée vulnérable, en danger ou en danger critique sur la Liste rouge de l’UICN ? Oui bat non.',
    best: 'max',
    question: true,
    value: (a) => {
      const s = statut(a);
      return s === null ? null : s === 'VU' || s === 'EN' || s === 'CR' ? 1 : 0;
    },
    format: (v, a) => `${yesNo(v)} · ${UICN[statut(a) ?? 'NE'].label}`,
  },
  // continents
  afrique: continentQuestion('afrique', 'en Afrique'),
  asie: continentQuestion('asie', 'en Asie'),
  amerique: continentQuestion('amerique', 'en Amérique'),
  europe: continentQuestion('europe', 'en Europe'),
  oceanie: continentQuestion('oceanie', 'en Océanie'),
  'plusieurs-continents': {
    id: 'plusieurs-continents',
    theme: 'continent',
    name: 'Vit sur plusieurs continents',
    desc: 'L’animal vit-il sur au moins deux continents (à l’état sauvage, ou élevé partout pour un animal domestique) ? Oui bat non.',
    best: 'max',
    question: true,
    value: (a) => (continentsOf(a).length >= 2 ? 1 : 0),
    format: (v, a) => `${yesNo(v)} · ${continentsOf(a).length} continent${continentsOf(a).length > 1 ? 's' : ''}`,
  },
  // classe
  mammifere: classeQuestion('mammifere', 'un mammifère'),
  oiseau: classeQuestion('oiseau', 'un oiseau'),
  reptile: classeQuestion('reptile', 'un reptile'),
  poisson: classeQuestion('poisson', 'un poisson', ' Les requins en sont, les dauphins et les baleines non.'),
  amphibien: classeQuestion('amphibien', 'un amphibien', ' Grenouilles, crapauds, salamandres, tritons…'),
  insecte: classeQuestion('insecte', 'un insecte', ' Six pattes : les araignées, les scorpions et les mille-pattes n’en sont pas.'),
  // régime
  carnivore: fiche(
    'carnivore',
    'regime',
    'Est carnivore',
    'Mange-t-il surtout d’autres animaux : viande, poissons, krill ou charognes (les mangeurs d’insectes ne comptent pas) ?',
    (e) => e.regime === 'carnivore' || e.regime === 'piscivore' || e.regime === 'charognard' || (e.regime === 'filtreur' && /krill|poissons?|crustacés|copépodes/i.test(e.menu)),
    (e) => menuCourt(e.menu),
  ),
  herbivore: mange(
    'herbivore',
    'Mange des plantes',
    'Mange-t-il des plantes : herbe, feuilles, fruits, graines, baies, nectar, algues… ?',
    ['herbivore', 'frugivore', 'nectarivore', 'omnivore'],
    PLANTES,
  ),
  omnivore: fiche('omnivore', 'regime', 'Mange de tout', 'Est-il omnivore, à la fois mangeur de plantes et d’animaux ?', (e) => e.regime === 'omnivore', (e) => REGIMES[e.regime]),
  insectivore: mange('insectivore', 'Mange des insectes', 'Mange-t-il des insectes : fourmis, termites, chenilles, larves… ?', ['insectivore'], INSECTES),
  piscivore: mange('piscivore', 'Mange du poisson', 'Mange-t-il des poissons ?', ['piscivore'], POISSONS),
  // rythme de vie
  nocturne: fiche(
    'nocturne',
    'rythme',
    'Actif la nuit',
    'Est-il actif la nuit : la nuit, à l’aube et au crépuscule, ou de jour comme de nuit ?',
    (e) => e.rythme === 'nuit' || e.rythme === 'jour-nuit' || e.rythme === 'crepuscule',
    (e) => RYTHMES[e.rythme],
  ),
  diurne: fiche(
    'diurne',
    'rythme',
    'Actif le jour',
    'Est-il actif le jour (surtout le jour, ou de jour comme de nuit) ? L’aube et le crépuscule ne comptent pas.',
    (e) => e.rythme === 'jour' || e.rythme === 'jour-nuit',
    (e) => RYTHMES[e.rythme],
  ),
  // vie sociale, naissance, vol
  solitaire: fiche('solitaire', 'vie-sociale', 'Vit seul', 'Vit-il en solitaire, en dehors de la saison des amours et de l’élevage des petits ?', (e) => /^solitaire/i.test(e.social)),
  oeufs: fiche(
    'oeufs',
    'petits',
    'Pond des œufs',
    'Ses petits sortent-ils d’un œuf pondu ? Attention aux pièges : l’ornithorynque pond, certains serpents et requins non.',
    pondDesOeufs,
  ),
  vole: {
    id: 'vole',
    theme: 'vol',
    name: 'Sait voler',
    desc: 'Vole-t-il, même sur une courte distance (la poule vole un peu, l’autruche jamais) ? Planer ne compte pas : écureuil volant, poisson volant. Oui bat non.',
    best: 'max',
    question: true,
    value: (a) => (vole(a) ? 1 : 0),
    format: yesNo,
  },
  // vie sociale (suite)
  groupe: fiche('groupe', 'vie-sociale', 'Vit en groupe', 'Vit-il en groupe : troupeau, meute, colonie, banc… (un couple ne suffit pas) ?', enGroupe, (e) => premierePartie(e.social)),
  // milieu de vie
  mer: milieuQuestion('mer', 'Vit en mer', 'Vit-il en mer : océan, récif ou abysses ?', ['Océan', 'Récif', 'Abysses'], (a) =>
    // un animal marin… sauf ceux des fleuves (dauphin rose)
    (a.sport === 'marins' || a.sport === 'requins') && !['Rivières', 'Marais', 'Jungle'].includes(milieuCourtFr(a)),
  ),
  foret: milieuQuestion('foret', 'Vit en forêt', 'Vit-il en forêt ou dans la jungle ?', ['Forêt', 'Jungle']),
  montagne: milieuQuestion('montagne', 'Vit en montagne', 'Vit-il en montagne ?', ['Montagne']),
  'desert-savane': milieuQuestion('desert-savane', 'Vit au chaud et au sec', 'Vit-il dans le désert ou la savane ?', ['Désert', 'Savane']),
  'eau-douce': {
    id: 'eau-douce',
    theme: 'milieu',
    name: 'Vit en eau douce',
    desc: 'Vit-il dans ou au bord des rivières, des fleuves, des lacs, des étangs ou des marais ? Oui bat non.',
    best: 'max',
    question: true,
    value: (a) => (EAU_DOUCE.test(a.roleFr ?? a.role) ? 1 : 0),
    format: (v, a) => `${yesNo(v)} · ${a.role}`,
  },
  cotes: milieuQuestion('cotes', 'Vit sur les côtes', 'Vit-il sur les côtes : plages, rochers, estuaires ou mangroves ?', ['Côtes']),
};

export const RECORD_ORDER = Object.keys(RECORDS) as RecordId[];

/** Au plus trois questions oui/non par duel : elles finissent plus souvent à égalité que les records. */
export const MAX_QUESTIONS = 3;

/** Les questions d'un thème. */
/** Les questions en anglais : nom et explication. */
const RECORDS_EN: Record<RecordId, [name: string, desc: string]> = {
  lourd: ["The heaviest", "The weight of an adult: the heaviest wins."],
  leger: ["The lightest", "The weight of an adult: the lightest wins."],
  "plus-lourd-qu-un-humain": ["As heavy as a human", "Does an adult weigh 70 kg or more? Yes beats no."],
  "moins-d-un-kilo": ["Weighs under a kilo", "Does an adult weigh less than a kilo? Yes beats no."],
  grand: ["The biggest", "Its largest measurement (length, height or wingspan): the biggest wins."],
  petit: ["The smallest", "Its largest measurement (length, height or wingspan): the smallest wins."],
  "plus-grand-qu-un-humain": ["As big as a human", "Does its largest measurement (length, height or wingspan) reach 1.75 m or more? Yes beats no."],
  vieux: ["Lives the longest", "Lifespan in the wild: the one that lives the longest wins."],
  ephemere: ["Lives the shortest", "Lifespan in the wild: the one that lives the shortest wins."],
  "plus-de-20-ans": ["Lives 20 years or more", "Does its lifespan in the wild reach 20 years or more? Yes beats no."],
  nombreux: ["The most numerous", "The number of individuals still alive on Earth: the most numerous wins."],
  rare: ["The rarest", "The number of individuals still alive: the rarest wins. An extinct species has none left."],
  "plus-d-un-million": ["A million or more on Earth", "Are there at least a million individuals alive? Yes beats no."],
  menace: ["The most threatened", "Its category on the IUCN Red List, from “least concern” to “extinct”: the most serious wins. A domestic or unevaluated animal is not on the scale."],
  menacee: ["Is threatened", "Is the species listed as vulnerable, endangered or critically endangered on the IUCN Red List? Yes beats no."],
  afrique: ["Lives in Africa", "Does the animal live in Africa (in the wild, or bred everywhere for a domestic animal)? Animals of the open sea live on no continent. Yes beats no."],
  asie: ["Lives in Asia", "Does the animal live in Asia (in the wild, or bred everywhere for a domestic animal)? Animals of the open sea live on no continent. Yes beats no."],
  amerique: ["Lives in America", "Does the animal live in America (in the wild, or bred everywhere for a domestic animal)? Animals of the open sea live on no continent. Yes beats no."],
  europe: ["Lives in Europe", "Does the animal live in Europe (in the wild, or bred everywhere for a domestic animal)? Animals of the open sea live on no continent. Yes beats no."],
  oceanie: ["Lives in Oceania", "Does the animal live in Oceania (in the wild, or bred everywhere for a domestic animal)? Animals of the open sea live on no continent. Yes beats no."],
  "plusieurs-continents": ["Lives on several continents", "Does the animal live on at least two continents (in the wild, or bred everywhere for a domestic animal)? Yes beats no."],
  mammifere: ["Is a mammal", "Is the animal a mammal? Yes beats no."],
  oiseau: ["Is a bird", "Is the animal a bird? Yes beats no."],
  reptile: ["Is a reptile", "Is the animal a reptile? Yes beats no."],
  poisson: ["Is a fish", "Is the animal a fish? Sharks are, dolphins and whales are not. Yes beats no."],
  amphibien: ["Is an amphibian", "Is the animal an amphibian? Frogs, toads, salamanders, newts… Yes beats no."],
  insecte: ["Is an insect", "Is the animal an insect? Six legs: spiders, scorpions and centipedes are not. Yes beats no."],
  carnivore: ["Is a carnivore", "Does it mostly eat other animals: meat, fish, krill or carrion (insect eaters do not count)? Yes beats no."],
  herbivore: ["Eats plants", "Does it eat plants: grass, leaves, fruit, seeds, berries, nectar, algae…? It only needs to be part of its diet. Yes beats no."],
  omnivore: ["Eats everything", "Is it an omnivore, eating both plants and animals? Yes beats no."],
  insectivore: ["Eats insects", "Does it eat insects: ants, termites, caterpillars, larvae…? It only needs to be part of its diet. Yes beats no."],
  piscivore: ["Eats fish", "Does it eat fish? It only needs to be part of its diet. Yes beats no."],
  nocturne: ["Active at night", "Is it active at night: at night, at dawn and dusk, or both day and night? Yes beats no."],
  diurne: ["Active by day", "Is it active by day (mostly by day, or both day and night)? Dawn and dusk do not count. Yes beats no."],
  solitaire: ["Lives alone", "Does it live alone, outside the mating season and raising its young? Yes beats no."],
  oeufs: ["Lays eggs", "Do its young hatch from a laid egg? Watch out for traps: the platypus lays eggs, some snakes and sharks do not. Yes beats no."],
  vole: ["Can fly", "Does it fly, even a short distance (the hen flies a little, the ostrich never)? Gliding does not count: flying squirrel, flying fish. Yes beats no."],
  groupe: ["Lives in a group", "Does it live in a group: herd, pack, colony, school… (a pair is not enough)? Yes beats no."],
  mer: ["Lives at sea", "Does it live at sea: ocean, reef or deep sea? The habitat is the one written on the card. Yes beats no."],
  foret: ["Lives in the forest", "Does it live in the forest or the jungle? The habitat is the one written on the card. Yes beats no."],
  montagne: ["Lives in the mountains", "Does it live in the mountains? The habitat is the one written on the card. Yes beats no."],
  "desert-savane": ["Lives where it is hot and dry", "Does it live in the desert or the savanna? The habitat is the one written on the card. Yes beats no."],
  "eau-douce": ["Lives in fresh water", "Does it live in or by rivers, lakes, ponds or marshes? Yes beats no."],
  cotes: ["Lives on the coast", "Does it live on the coast: beaches, rocks, estuaries or mangroves? The habitat is the one written on the card. Yes beats no."],
};

// le nom et l'explication de chaque question se relisent dans la langue du joueur
for (const def of Object.values(RECORDS)) {
  const fr = { name: def.name, desc: def.desc };
  const en = RECORDS_EN[def.id];
  Object.defineProperty(def, 'name', { get: () => tr(fr.name, en[0]), enumerable: true });
  Object.defineProperty(def, 'desc', { get: () => tr(fr.desc, en[1]), enumerable: true });
}

export const RECORDS_BY_THEME = Object.fromEntries(
  (Object.keys(THEMES) as Theme[]).map((theme) => [theme, RECORD_ORDER.filter((id) => RECORDS[id].theme === theme)]),
) as Record<Theme, RecordId[]>;

/**
 * Les 5 manches d'un duel : cinq thèmes tirés au hasard, une question de chaque thème, dont au plus MAX_QUESTIONS
 * questions oui/non. Les thèmes de mesures (poids, taille, longévité, population, menaces) ont tous un record chiffré :
 * même après trois questions oui/non, il en reste assez pour finir le duel.
 */
export function drawRecords(rng: Rng): RecordId[] {
  const out: RecordId[] = [];
  let questions = 0;
  for (const theme of shuffle(rng, Object.keys(THEMES) as Theme[])) {
    if (out.length >= ROUNDS) break;
    const choices = RECORDS_BY_THEME[theme].filter((id) => questions < MAX_QUESTIONS || !RECORDS[id].question);
    if (!choices.length) continue;
    const id = pick(rng, choices);
    if (RECORDS[id].question) questions += 1;
    out.push(id);
  }
  return out;
}

export interface DuelCard extends CardFace {
  uid: string;
}

export interface DuelSide {
  name: string;
  cards: DuelCard[];
  used: number[];
  score: number;
}

export interface DuelRound {
  round: number;
  record: RecordId;
  me: number;
  opp: number;
  /** valeurs mesurées (null : inconnue, la carte perd la manche) */
  myValue: number | null;
  oppValue: number | null;
  winner: 'me' | 'opp' | 'draw';
}

export interface DuelState {
  id: string;
  /** distingue un duel d'un ancien match d'Arène dans les sauvegardes */
  kind: 'duel';
  /** pseudo de l'ami défié (son équipe est sa vitrine) ; absent pour un duel de la ligue */
  friend?: string;
  division: number;
  records: RecordId[];
  round: number;
  me: DuelSide;
  opp: DuelSide;
  log: DuelRound[];
  finished: boolean;
}

const RIVALS = [
  'Les Explorateurs du Vercors', 'Le Club des Marais', 'Les Naturalistes de la Brousse', 'Les Pisteurs des Steppes',
  'Les Plongeurs du Récif', 'Les Botanistes des Collines', 'Les Guetteurs du Grand Chêne', 'Les Veilleurs de la Lande',
  'Les Arpenteurs de la Banquise', 'Les Rangers des Mangroves', 'Les Curieux du Désert', 'Les Ornithologues des Falaises',
  'Les Herboristes des Cèdres', 'Les Grimpeurs de la Canopée', 'Les Sondeurs des Abysses', 'Les Gardes du Baobab',
];

/** Les animaux qui peuvent jouer un duel (pas les cartes Habitat). */
export function canDuel(athlete: Athlete): boolean {
  return !isHabitat(athlete);
}

/**
 * Chance que l'adversaire joue sa meilleure carte pour le record : 35 % dans la plus basse division, 95 % à partir
 * de la Légende. Le reste du temps, il joue au hasard.
 */
export function aiSkill(division: number): number {
  return Math.min(0.95, 0.35 + (DIVISION_COUNT - division) * (0.6 / (DIVISION_COUNT - 2)));
}

/** Taille du vivier où l'adversaire d'une division dure (rubis et au-dessus) choisit ses animaux. */
const SCOUTED_POOL = 40;

/**
 * Équipe adverse d'une division dure : parmi un vivier d'animaux tirés au sort, le meilleur pour chaque question du duel.
 * Le joueur, lui, ne connaît pas les questions à l'avance.
 */
function scoutTeam(pool: Athlete[], records: RecordId[], count: number, rng: Rng): Athlete[] {
  const sample = shuffle(rng, pool).slice(0, SCOUTED_POOL);
  const chosen: Athlete[] = [];
  for (const record of records) {
    if (chosen.length >= count) break;
    const def = RECORDS[record];
    let best: Athlete | null = null;
    let bestScore = -Infinity;
    for (const athlete of sample) {
      if (chosen.includes(athlete)) continue;
      const v = def.value(athlete);
      if (v === null) continue;
      const score = def.best === 'max' ? v : -v;
      if (score > bestScore) {
        best = athlete;
        bestScore = score;
      }
    }
    if (best) chosen.push(best);
  }
  for (const athlete of sample) if (chosen.length < count && !chosen.includes(athlete)) chosen.push(athlete);
  return chosen;
}

export function createDuel(
  myCards: DuelCard[],
  division: number,
  rng: Rng,
  myName = tr('Mon équipe', 'My team'),
  friend?: { pseudo: string; cards: CardFace[] },
): DuelState {
  // contre un ami : les animaux de sa vitrine, complétés au hasard s'il en a moins de 5
  const given = (friend?.cards ?? []).filter((c) => ATHLETES_BY_ID[c.athleteId] && canDuel(ATHLETES_BY_ID[c.athleteId])).slice(0, TEAM_SIZE);
  const taken = new Set(given.map((c) => c.athleteId));
  // adversaires tirés parmi les cartes déjà sorties (aucune carte d'une série à venir)
  const pool = releasedAthletes().filter((a) => canDuel(a) && !taken.has(a.id));
  const records = drawRecords(rng);
  // dans les divisions dures, l'adversaire de la ligue compose son équipe pour les questions du duel
  const chosen = !friend && division <= HARD_DIVISION ? scoutTeam(pool, records, TEAM_SIZE - given.length, rng) : shuffle(rng, pool).slice(0, TEAM_SIZE - given.length);
  const oppCards = given.map((c) => ({ uid: makeUid('o'), athleteId: c.athleteId, variant: c.variant })).concat(chosen.map((athlete) => ({
    uid: makeUid('o'),
    athleteId: athlete.id,
    variant: division <= 7 && canBePrime(athlete) && rng() < 0.15 ? ('prime' as const) : ('base' as const),
  })));
  return {
    id: makeUid('duel'),
    kind: 'duel',
    ...(friend ? { friend: friend.pseudo } : {}),
    division,
    records,
    round: 0,
    me: { name: myName, cards: myCards, used: [], score: 0 },
    opp: { name: friend?.pseudo ?? pick(rng, RIVALS), cards: oppCards, used: [], score: 0 },
    log: [],
    finished: false,
  };
}

/** Valeur d'une carte pour un record (null si la mesure n'est pas connue). */
export function recordValue(card: CardFace, record: RecordId): number | null {
  return RECORDS[record].value(ATHLETES_BY_ID[card.athleteId]);
}

/** Qui gagne entre deux valeurs : une mesure inconnue (espèce disparue mal connue, corail…) donne match nul. */
export function compare(record: RecordId, mine: number | null, theirs: number | null): 'me' | 'opp' | 'draw' {
  if (mine === null || theirs === null) return 'draw';
  if (mine === theirs) return 'draw';
  const better = RECORDS[record].best === 'max' ? mine > theirs : mine < theirs;
  return better ? 'me' : 'opp';
}

/** Choix de l'adversaire : sa meilleure carte pour le record (selon son niveau), sinon une carte au hasard. */
export function aiChoose(state: DuelState, rng: Rng): number {
  const record = state.records[state.round];
  const free = state.opp.cards.map((_, i) => i).filter((i) => isFree(state, 'opp', i));
  if (rng() >= aiSkill(state.division)) return pick(rng, free);
  const score = (i: number) => {
    const v = recordValue(state.opp.cards[i], record);
    if (v === null) return -Infinity;
    return RECORDS[record].best === 'max' ? v : -v;
  };
  return free.reduce((best, i) => (score(i) > score(best) ? i : best), free[0]);
}

/** Manche décisive : après les 5 manches, en cas d'égalité. */
export function isSuddenDeath(state: Pick<DuelState, 'round'>): boolean {
  return state.round >= ROUNDS;
}

/** Une carte peut-elle jouer cette manche ? Chaque animal joue une fois ; en manche décisive, tous reviennent. */
export function isFree(state: Pick<DuelState, 'round' | 'me' | 'opp'>, side: 'me' | 'opp', index: number): boolean {
  return isSuddenDeath(state) || !state[side].used.slice(0, ROUNDS).includes(index);
}

/**
 * Question d'une manche décisive : un record chiffré (moins d'égalités qu'un oui/non), d'un thème pas encore joué
 * si possible, jamais une question déjà posée.
 */
export function drawTiebreak(rng: Rng, asked: RecordId[]): RecordId {
  const themes = new Set(asked.map((id) => RECORDS[id].theme));
  const numeric = RECORD_ORDER.filter((id) => !RECORDS[id].question && !asked.includes(id));
  const fresh = numeric.filter((id) => !themes.has(RECORDS[id].theme));
  return pick(rng, fresh.length ? fresh : numeric.length ? numeric : RECORD_ORDER);
}

export function playDuelRound(state: DuelState, myIndex: number, rng: Rng): { state: DuelState; log: DuelRound } {
  const record = state.records[state.round];
  const oppIndex = aiChoose(state, rng);
  const myValue = recordValue(state.me.cards[myIndex], record);
  const oppValue = recordValue(state.opp.cards[oppIndex], record);
  const winner = compare(record, myValue, oppValue);
  const log: DuelRound = { round: state.round, record, me: myIndex, opp: oppIndex, myValue, oppValue, winner };
  const round = state.round + 1;
  const me = { ...state.me, used: [...state.me.used, myIndex], score: state.me.score + (winner === 'me' ? 1 : 0) };
  const opp = { ...state.opp, used: [...state.opp.used, oppIndex], score: state.opp.score + (winner === 'opp' ? 1 : 0) };
  // après les 5 manches, une égalité se joue en manche décisive (au plus MAX_TIEBREAKS fois)
  let records = state.records;
  let finished = false;
  if (round >= ROUNDS) {
    if (me.score !== opp.score || round >= ROUNDS + MAX_TIEBREAKS) finished = true;
    else if (records.length <= round) records = [...records, drawTiebreak(rng, records)];
  }
  return {
    state: { ...state, records, round, me, opp, log: [...state.log, log], finished },
    log,
  };
}

export function duelResult(state: DuelState): 'win' | 'draw' | 'loss' {
  if (state.me.score > state.opp.score) return 'win';
  if (state.me.score < state.opp.score) return 'loss';
  return 'draw';
}

export function rewardFor(result: 'win' | 'draw' | 'loss', division: number): number {
  const scale = 1 + (DIVISION_COUNT - division) * 0.25;
  const base = result === 'win' ? 500 : result === 'draw' ? 200 : 80;
  return Math.round((base * scale) / 10) * 10;
}

/** Valeur affichée d'une carte pour un record (« 190 kg », « Éteint », « inconnu »). */
export function formatRecordValue(card: CardFace, record: RecordId, value = recordValue(card, record)): string {
  if (value === null) return 'inconnu';
  return RECORDS[record].format(value, ATHLETES_BY_ID[card.athleteId]);
}

/**
 * Équipe auto : cinq espèces différentes qui couvrent au mieux tous les records
 * (la plus lourde, la plus légère, la plus grande, la plus petite et celle qui vit le plus longtemps).
 */
export function autoTeamFrom(cards: DuelCard[], rng: Rng = Math.random, current: string[] = []): string[] {
  // un exemplaire par espèce, tirées au hasard
  const unique = new Map<string, DuelCard>();
  for (const card of cards) if (canDuel(ATHLETES_BY_ID[card.athleteId]) && !unique.has(card.athleteId)) unique.set(card.athleteId, card);
  const list = [...unique.values()];
  const draw = () => {
    const pool = list.slice();
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    return pool.slice(0, TEAM_SIZE).map((c) => c.uid);
  };
  // si la réserve le permet, jamais deux fois de suite exactement la même équipe
  const same = (team: string[]) => team.length === current.filter(Boolean).length && team.every((uid) => current.includes(uid));
  let team = draw();
  for (let tries = 0; tries < 12 && list.length > TEAM_SIZE && same(team); tries++) team = draw();
  return team;
}
