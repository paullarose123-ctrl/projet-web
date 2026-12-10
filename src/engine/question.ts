import type { RecordDef, RecordId } from './duel';
import { tr } from '../i18n';

// La question d'une manche, telle qu'on l'annonce au joueur : une vraie question courte (« Qui est le plus lourd ? »),
// la règle qui départage (« Le plus lourd gagne », « Le OUI l'emporte ») et les précisions utiles, en petit.
// Le nom du record (« Le plus lourd ») reste le titre court du thème ; la description complète reste dans les règles.

export interface Ask {
  /** la question, courte, terminée par un point d'interrogation */
  question: string;
  /** ce qui gagne la manche */
  rule: string;
  /** précisions (ce qui compte, les pièges), ou chaîne vide */
  more: string;
}

const YES = (): string => tr('Le OUI l’emporte', 'YES wins');
const WHERE = 'À l’état sauvage, ou élevé partout pour un animal domestique.';

const ASKS: Record<RecordId, [question: string, more?: string, rule?: string]> = {
  lourd: ['Qui est le plus lourd ?', 'Le poids d’un adulte.', 'Le plus lourd gagne'],
  leger: ['Qui est le plus léger ?', 'Le poids d’un adulte.', 'Le plus léger gagne'],
  'plus-lourd-qu-un-humain': ['Pèse-t-il 70 kg ou plus ?', 'Le poids d’un adulte, comme un humain.'],
  'moins-d-un-kilo': ['Pèse-t-il moins d’un kilo ?', 'Le poids d’un adulte.'],
  grand: ['Qui est le plus grand ?', 'Sa plus grande mesure : longueur, hauteur ou envergure.', 'Le plus grand gagne'],
  petit: ['Qui est le plus petit ?', 'Sa plus grande mesure : longueur, hauteur ou envergure.', 'Le plus petit gagne'],
  'plus-grand-qu-un-humain': ['Mesure-t-il 1,75 m ou plus ?', 'Sa plus grande mesure : longueur, hauteur ou envergure.'],
  vieux: ['Qui vit le plus longtemps ?', 'La longévité dans la nature.', 'Le plus vieux gagne'],
  ephemere: ['Qui vit le moins longtemps ?', 'La longévité dans la nature.', 'Le plus éphémère gagne'],
  'plus-de-20-ans': ['Vit-il 20 ans ou plus ?', 'Sa longévité dans la nature.'],
  nombreux: ['Qui est le plus nombreux sur Terre ?', 'Le nombre d’individus encore vivants.', 'Le plus nombreux gagne'],
  rare: ['Qui est le plus rare ?', 'Le nombre d’individus encore vivants. Une espèce éteinte n’en a plus aucun.', 'Le plus rare gagne'],
  'plus-d-un-million': ['Sont-ils plus d’un million sur Terre ?', 'Le nombre d’individus encore vivants.'],
  menace: [
    'Qui est le plus menacé ?',
    'Sa catégorie sur la Liste rouge de l’UICN. Un animal domestique ou non évalué n’est pas sur l’échelle.',
    'Le plus menacé gagne',
  ],
  menacee: ['Son espèce est-elle menacée ?', 'Vulnérable, en danger ou en danger critique sur la Liste rouge de l’UICN.'],
  afrique: ['Vit-il en Afrique ?', `${WHERE} Les animaux de haute mer ne vivent sur aucun continent.`],
  asie: ['Vit-il en Asie ?', `${WHERE} Les animaux de haute mer ne vivent sur aucun continent.`],
  amerique: ['Vit-il en Amérique ?', `${WHERE} Les animaux de haute mer ne vivent sur aucun continent.`],
  europe: ['Vit-il en Europe ?', `${WHERE} Les animaux de haute mer ne vivent sur aucun continent.`],
  oceanie: ['Vit-il en Océanie ?', `${WHERE} Les animaux de haute mer ne vivent sur aucun continent.`],
  'plusieurs-continents': ['Vit-il sur plusieurs continents ?', `Au moins deux. ${WHERE}`],
  mammifere: ['Est-ce un mammifère ?'],
  oiseau: ['Est-ce un oiseau ?'],
  reptile: ['Est-ce un reptile ?'],
  poisson: ['Est-ce un poisson ?', 'Les requins en sont, les dauphins et les baleines non.'],
  amphibien: ['Est-ce un amphibien ?', 'Grenouilles, crapauds, salamandres, tritons…'],
  insecte: ['Est-ce un insecte ?', 'Six pattes : les araignées, les scorpions et les mille-pattes n’en sont pas.'],
  carnivore: ['Est-il carnivore ?', 'Il mange surtout d’autres animaux : viande, poissons, krill ou charognes. Les mangeurs d’insectes ne comptent pas.'],
  herbivore: ['Mange-t-il des plantes ?', 'Herbe, feuilles, fruits, graines, nectar, algues… Il suffit que ça fasse partie de son menu.'],
  omnivore: ['Mange-t-il de tout ?', 'À la fois des plantes et des animaux.'],
  insectivore: ['Mange-t-il des insectes ?', 'Fourmis, termites, chenilles, larves… Il suffit que ça fasse partie de son menu.'],
  piscivore: ['Mange-t-il du poisson ?', 'Il suffit que ça fasse partie de son menu.'],
  nocturne: ['Est-il actif la nuit ?', 'La nuit, à l’aube et au crépuscule, ou de jour comme de nuit.'],
  diurne: ['Est-il actif le jour ?', 'Surtout le jour, ou de jour comme de nuit. L’aube et le crépuscule ne comptent pas.'],
  solitaire: ['Vit-il seul ?', 'En dehors de la saison des amours et de l’élevage des petits.'],
  oeufs: ['Pond-il des œufs ?', 'Attention aux pièges : l’ornithorynque pond, certains serpents et requins non.'],
  vole: ['Sait-il voler ?', 'Même un peu (la poule oui, l’autruche jamais). Planer ne compte pas.'],
  groupe: ['Vit-il en groupe ?', 'Troupeau, meute, colonie, banc… Un couple ne suffit pas.'],
  mer: ['Vit-il en mer ?', 'Océan, récif ou abysses : le milieu écrit sur la carte.'],
  foret: ['Vit-il en forêt ?', 'Forêt ou jungle : le milieu écrit sur la carte.'],
  montagne: ['Vit-il en montagne ?', 'Le milieu écrit sur la carte.'],
  'desert-savane': ['Vit-il au chaud et au sec ?', 'Désert ou savane : le milieu écrit sur la carte.'],
  'eau-douce': ['Vit-il en eau douce ?', 'Rivières, fleuves, lacs, étangs ou marais.'],
  cotes: ['Vit-il sur les côtes ?', 'Plages, rochers, estuaires ou mangroves : le milieu écrit sur la carte.'],
};

/** Les mêmes questions en anglais. */
const ASKS_EN: Record<RecordId, [question: string, more?: string, rule?: string]> = {
  lourd: ["Who is the heaviest?", "The weight of an adult.", "The heaviest wins"],
  leger: ["Who is the lightest?", "The weight of an adult.", "The lightest wins"],
  "plus-lourd-qu-un-humain": ["Does it weigh 70 kg or more?", "The weight of an adult, like a human."],
  "moins-d-un-kilo": ["Does it weigh less than a kilo?", "The weight of an adult."],
  grand: ["Who is the biggest?", "Its largest measurement: length, height or wingspan.", "The biggest wins"],
  petit: ["Who is the smallest?", "Its largest measurement: length, height or wingspan.", "The smallest wins"],
  "plus-grand-qu-un-humain": ["Does it measure 1.75 m or more?", "Its largest measurement: length, height or wingspan."],
  vieux: ["Who lives the longest?", "Lifespan in the wild.", "The oldest wins"],
  ephemere: ["Who lives the shortest?", "Lifespan in the wild.", "The shortest-lived wins"],
  "plus-de-20-ans": ["Does it live 20 years or more?", "Its lifespan in the wild."],
  nombreux: ["Who is the most numerous on Earth?", "The number of individuals still alive.", "The most numerous wins"],
  rare: ["Who is the rarest?", "The number of individuals still alive. An extinct species has none left.", "The rarest wins"],
  "plus-d-un-million": ["Are there more than a million on Earth?", "The number of individuals still alive."],
  menace: ["Who is the most threatened?", "Its category on the IUCN Red List. A domestic or unevaluated animal is not on the scale.", "The most threatened wins"],
  menacee: ["Is its species threatened?", "Vulnerable, endangered or critically endangered on the IUCN Red List."],
  afrique: ["Does it live in Africa?", "In the wild, or bred everywhere for a domestic animal. Animals of the open sea live on no continent."],
  asie: ["Does it live in Asia?", "In the wild, or bred everywhere for a domestic animal. Animals of the open sea live on no continent."],
  amerique: ["Does it live in America?", "In the wild, or bred everywhere for a domestic animal. Animals of the open sea live on no continent."],
  europe: ["Does it live in Europe?", "In the wild, or bred everywhere for a domestic animal. Animals of the open sea live on no continent."],
  oceanie: ["Does it live in Oceania?", "In the wild, or bred everywhere for a domestic animal. Animals of the open sea live on no continent."],
  "plusieurs-continents": ["Does it live on several continents?", "At least two. In the wild, or bred everywhere for a domestic animal."],
  mammifere: ["Is it a mammal?"],
  oiseau: ["Is it a bird?"],
  reptile: ["Is it a reptile?"],
  poisson: ["Is it a fish?", "Sharks are, dolphins and whales are not."],
  amphibien: ["Is it an amphibian?", "Frogs, toads, salamanders, newts…"],
  insecte: ["Is it an insect?", "Six legs: spiders, scorpions and centipedes are not."],
  carnivore: ["Is it a carnivore?", "It mostly eats other animals: meat, fish, krill or carrion. Insect eaters do not count."],
  herbivore: ["Does it eat plants?", "Grass, leaves, fruit, seeds, nectar, algae… It only needs to be part of its diet."],
  omnivore: ["Does it eat everything?", "Both plants and animals."],
  insectivore: ["Does it eat insects?", "Ants, termites, caterpillars, larvae… It only needs to be part of its diet."],
  piscivore: ["Does it eat fish?", "It only needs to be part of its diet."],
  nocturne: ["Is it active at night?", "At night, at dawn and dusk, or both day and night."],
  diurne: ["Is it active by day?", "Mostly by day, or both day and night. Dawn and dusk do not count."],
  solitaire: ["Does it live alone?", "Outside the mating season and raising its young."],
  oeufs: ["Does it lay eggs?", "Watch out for traps: the platypus lays eggs, some snakes and sharks do not."],
  vole: ["Can it fly?", "Even a little (the hen yes, the ostrich never). Gliding does not count."],
  groupe: ["Does it live in a group?", "Herd, pack, colony, school… A pair is not enough."],
  mer: ["Does it live at sea?", "Ocean, reef or deep sea: the habitat written on the card."],
  foret: ["Does it live in the forest?", "Forest or jungle: the habitat written on the card."],
  montagne: ["Does it live in the mountains?", "The habitat written on the card."],
  "desert-savane": ["Does it live where it is hot and dry?", "Desert or savanna: the habitat written on the card."],
  "eau-douce": ["Does it live in fresh water?", "Rivers, lakes, ponds or marshes."],
  cotes: ["Does it live on the coast?", "Beaches, rocks, estuaries or mangroves: the habitat written on the card."],
};

/** La question annoncée pour un record, dans la langue du joueur. */
export function askOf(record: RecordDef): Ask {
  const entry = tr(ASKS[record.id], ASKS_EN[record.id]);
  if (!entry) return { question: record.name, rule: record.question ? YES() : '', more: record.desc };
  const [question, more = '', rule] = entry;
  return { question, more, rule: rule ?? YES() };
}
