// Actu biodiversité du jour : une vraie information récente, résumée, avec sa source et une photo.
// Une entrée par jour (date au format AAAA-MM-JJ, heure du joueur). S'il n'y a rien pour aujourd'hui, l'accueil
// montre la plus récente déjà passée. La liste est complétée chaque semaine par une tâche programmée.
// Photo : un fichier libre de droits dans public/actus/ (avec son crédit), ou la photo de la carte d'une espèce du jeu.

export interface Actu {
  date: string;
  titre: [fr: string, en: string];
  /** une phrase */
  chapo: [fr: string, en: string];
  /** la suite, ouverte par « Lire la suite » */
  suite: [fr: string, en: string];
  source: { nom: string; url: string; date: string };
  /** photo libre (public/actus/…) et son crédit */
  /** cadrage : hauteur gardée dans le bandeau (0 = haut, 100 = bas, 50 par défaut) */
  image?: { file: string; credit: string; alt: [fr: string, en: string]; cadrage?: number };
  /** sinon, la photo de la carte de cette espèce */
  animal?: string;
}

export const ACTUS: Actu[] = [
  {
    date: '2026-12-26',
    titre: ['Wisdom, 75 ans, prépare encore un nid', 'Wisdom, 75, is still building a nest'],
    chapo: ['Le plus vieil oiseau sauvage connu est de retour à Midway.', 'The oldest known wild bird is back on Midway.'],
    suite: [
      'Baguée en 1956, cette femelle albatros de Laysan a déjà élevé une trentaine de poussins. Elle a été revue avec un nouveau partenaire, en train de préparer un nid.',
      'Banded in 1956, this female Laysan albatross has raised around thirty chicks. She was seen with a new partner, preparing a nest.',
    ],
    source: { nom: 'Futura', url: 'https://www.futura-sciences.com/planete/actualites/oiseaux-1956-ornithologue-bague-wisdom-imaginer-cet-albatros-lui-survivrait-70-ans-plus-tard-elle-prepare-encore-nid-140161/', date: '2026-12-14' },
    image: { file: 'wisdom.webp', credit: 'Kiah Walker / USFWS', alt: ['Wisdom et son partenaire sur l’atoll de Midway', 'Wisdom and her partner on Midway Atoll'] },
  },
  {
    date: '2026-12-27',
    titre: ['Les lamantins reviennent aux Antilles', 'Manatees are returning to the Caribbean'],
    chapo: ['On en revoit jusqu’en Guadeloupe, après des générations d’absence.', 'They are being seen again as far as Guadeloupe, after generations away.'],
    suite: [
      'Depuis 2025, des lamantins ont été observés en Guadeloupe, à Anguilla, à Antigua et à Saint-Barthélemy. Il en resterait environ 7 300 dans toute la Caraïbe.',
      'Since 2025, manatees have been seen in Guadeloupe, Anguilla, Antigua and Saint Barthélemy. About 7,300 are thought to remain across the Caribbean.',
    ],
    source: { nom: 'Mongabay', url: 'https://news.mongabay.com/2026/12/as-manatees-reappear-across-the-caribbean-conservationists-push-for-regional-cooperation/', date: '2026-12-25' },
    animal: 'lamantin',
  },
  {
    date: '2026-12-28',
    titre: ['Le Népal compte 429 tigres sauvages', 'Nepal now has 429 wild tigers'],
    chapo: ['Presque quatre fois plus qu’il y a seize ans.', 'Almost four times more than sixteen years ago.'],
    suite: [
      'Ils étaient 355 il y a quatre ans. Les nouveaux venus s’installent surtout dans les parcs nationaux les plus récents, près de villages qui n’ont pas l’habitude de vivre avec eux.',
      'There were 355 four years ago. The newcomers mostly settle in the newest national parks, near villages not used to living alongside them.',
    ],
    source: { nom: 'Mongabay', url: 'https://news.mongabay.com/2026/12/in-2026-tigers-grab-headlines-among-big-cats-in-nepal/', date: '2026-12-25' },
    animal: 'tigre',
  },
  {
    date: '2026-12-29',
    titre: ['Un bébé pour Lulingu, gorille sauvée', 'A baby for Lulingu, a rescued gorilla'],
    chapo: ['Une première pour un gorille de Grauer remis en liberté.', 'A first for a rewilded Grauer’s gorilla.'],
    suite: [
      'Enlevée à sa famille à 18 mois, Lulingu a été soignée puis relâchée dans le parc des Virunga, au Congo. Elle vient de donner naissance à une petite femelle, en pleine nature.',
      'Taken from her family at 18 months old, Lulingu was cared for and released in Virunga Park, Congo. She has just given birth to a baby girl in the wild.',
    ],
    source: { nom: 'Mongabay', url: 'https://news.mongabay.com/short-article/2026/12/congos-endangered-gorillas-get-a-ray-of-hope/', date: '2026-12-25' },
    animal: 'gorille',
  },
  {
    date: '2026-12-30',
    titre: ['Les bousiers, jardiniers des chimpanzés', 'Dung beetles, the chimps’ gardeners'],
    chapo: ['En Côte d’Ivoire, ils enterrent les graines que les chimpanzés rejettent.', 'In Ivory Coast, they bury the seeds chimpanzees leave behind.'],
    suite: [
      'Dans le parc de Taï, une graine enterrée à quelques centimètres germe 55 à 65 fois mieux qu’une graine restée au sol. Chimpanzés et bousiers replantent la forêt ensemble.',
      'In Taï Park, a seed buried a few centimetres deep is 55 to 65 times more likely to sprout than one left on the ground. Chimps and beetles replant the forest together.',
    ],
    source: { nom: 'Mongabay', url: 'https://news.mongabay.com/short-article/2026/12/giant-dung-beetles-help-chimpanzees-regenerate-rainforests/', date: '2026-12-25' },
    animal: 'chimpanze',
  },
  {
    date: '2026-12-31',
    titre: ['Bonne nouvelle pour le rorqual boréal', 'Good news for the sei whale'],
    chapo: ['La Liste rouge de l’UICN le juge moins menacé.', 'The IUCN Red List now rates it less threatened.'],
    suite: [
      'Sa population adulte a environ triplé en 50 ans : il passe de « en danger » à « vulnérable ». L’oryx d’Arabie, lui, n’est plus considéré comme menacé.',
      'Its adult population has roughly tripled in 50 years, moving it from Endangered to Vulnerable. The Arabian oryx is no longer considered threatened.',
    ],
    source: { nom: 'Euronews', url: 'https://fr.euronews.com/2026/12/04/baleine-sei-et-oryx-darabie-mieux-classes-sur-la-liste-rouge-grace-a-la-conservation', date: '2026-12-04' },
    image: { file: 'rorqual-boreal.webp', credit: 'Christin Khan / NOAA', alt: ['Un rorqual boréal et son petit vus du ciel', 'A sei whale and her calf seen from above'] },
  },
  {
    date: '2027-01-01',
    titre: ['Les singes patas sont toujours là', 'Patas monkeys are still there'],
    chapo: ['On les croyait presque disparus de l’ouest du Serengeti.', 'They were feared almost gone from the western Serengeti.'],
    suite: [
      'Aucun n’avait été vu depuis 2023. Depuis mai 2025, les chercheurs les ont repérés 19 fois, en groupes allant jusqu’à 40, dont six femelles avec un petit.',
      'None had been seen since 2023. Since May 2025, researchers have spotted them 19 times, in groups of up to 40, including six females carrying babies.',
    ],
    source: { nom: 'Mongabay', url: 'https://news.mongabay.com/short-article/2026/12/feared-nearly-extinct-rare-patas-monkeys-spotted-again-in-western-serengeti/', date: '2026-12-11' },
    image: { file: 'patas-serengeti.webp', credit: 'Kristof Zyskowski / iNaturalist, CC BY 4.0', alt: ['Un singe patas d’Afrique de l’Est perché dans un arbre', 'An East African patas monkey perched in a tree'], cadrage: 15 },
  },
  {
    date: '2027-01-02',
    titre: ['Une caméra sur le dos du requin-baleine', 'A camera on a whale shark’s back'],
    chapo: ['Le plus grand poisson ne mange pas qu’en surface.', 'The biggest fish does not only feed at the surface.'],
    suite: [
      'Au large de l’Australie, des caméras fixées sur de jeunes requins-baleines les ont filmés en train de se nourrir jusqu’à 70 m de fond. Les chercheurs ont décrit 36 comportements différents.',
      'Off Australia, cameras attached to young whale sharks filmed them feeding as deep as 70 m. Researchers described 36 different behaviours.',
    ],
    source: { nom: 'ScienceDaily', url: 'https://www.sciencedaily.com/releases/2026/12/261210215202.htm', date: '2026-12-12' },
    animal: 'requin-baleine',
  },
  {
    date: '2027-01-03',
    titre: ['Une nouvelle musaraigne aux États-Unis', 'A new shrew in the United States'],
    chapo: ['Le premier mammifère terrestre décrit dans le pays depuis 1938.', 'The first new land mammal described in the country since 1938.'],
    suite: [
      'Trouvée dans les montagnes du Colorado, la musaraigne Miipʉvʉchi (« minuscule » en langue ute) pèse moins qu’une pièce de 5 cents. Seuls 9 individus ont été capturés.',
      'Found in Colorado’s mountains, the Miipʉvʉchi shrew (“tiny” in the Ute language) weighs less than a nickel. Only 9 individuals have been caught.',
    ],
    source: { nom: 'Mongabay', url: 'https://news.mongabay.com/2026/12/tiny-colorado-shrew-is-the-first-new-us-land-mammal-named-in-88-years/', date: '2026-12-21' },
    image: { file: 'musaraigne.webp', credit: 'Jacob W. Frank / NPS', alt: ['Une musaraigne cendrée, proche cousine de la nouvelle espèce', 'A masked shrew, a close cousin of the new species'] },
  },
  {
    date: '2027-01-04',
    titre: ['Une grenouille volante inconnue à Sulawesi', 'An unknown flying frog on Sulawesi'],
    chapo: ['Elle vivait près d’un lac, à presque 1 900 m d’altitude.', 'It lived by a lake, almost 1,900 m up.'],
    suite: [
      'Rhacophorus kurniatiae plane d’arbre en arbre grâce à ses grandes pattes palmées. Elle pond ses œufs dans une gelée accrochée aux plantes, au-dessus de l’eau.',
      'Rhacophorus kurniatiae glides from tree to tree on its large webbed feet. It lays its eggs in a jelly stuck to plants above the water.',
    ],
    source: { nom: 'Mongabay', url: 'https://news.mongabay.com/2026/12/new-flying-frog-species-discovered-at-a-lake-high-in-sulawesis-rainforest-mountains/', date: '2026-12-22' },
    animal: 'rhacophore',
  },
  {
    date: '2027-01-05',
    titre: ['Une espèce sur deux ne vit que dans un pays', 'Half of species live in just one country'],
    chapo: ['Et ces espèces sont quatre fois plus souvent menacées.', 'And those species are four times more often threatened.'],
    suite: [
      'Sur 114 848 espèces étudiées, 53,7 % n’existent que dans un seul pays, et près de la moitié d’entre elles sont menacées. À Madagascar, 101 espèces de lémuriens sur 106 sont en danger.',
      'Of 114,848 species studied, 53.7% exist in only one country, and nearly half of them are threatened. In Madagascar, 101 of 106 lemur species are at risk.',
    ],
    source: { nom: 'UICN', url: 'https://iucn.org/press-release/202612/over-half-assessed-species-are-national-endemics-new-research', date: '2026-12-24' },
    animal: 'lemur-catta',
  },
  {
    date: '2027-01-06',
    titre: ['Des babouins qui aiment les défis', 'Baboons that like a challenge'],
    chapo: ['Deux babouins préfèrent les exercices difficiles à la nourriture facile.', 'Two baboons prefer hard puzzles to easy food.'],
    suite: [
      'Au CNRS, près d’Aix-en-Provence, 22 babouins de Guinée ont choisi 1 500 fois entre des jeux sur écran faciles ou difficiles. Mako et Lome prenaient souvent les plus durs, comme si apprendre leur faisait plaisir.',
      'At a CNRS station near Aix-en-Provence, 22 Guinea baboons chose 1,500 times between easy and hard touchscreen games. Mako and Lome often picked the hardest, as if learning itself was rewarding.',
    ],
    source: { nom: 'ScienceDaily', url: 'https://www.sciencedaily.com/releases/2026/12/261222065115.htm', date: '2026-12-24' },
    image: { file: 'babouin-guinee.webp', credit: 'Lucy Keith-Diagne / iNaturalist, CC BY 4.0', alt: ['Un babouin de Guinée assis dans un arbre', 'A Guinea baboon sitting in a tree'] },
  },
  {
    date: '2027-01-07',
    titre: ['Le daman de Zanzibar en danger', 'Zanzibar’s tree hyrax in danger'],
    chapo: ['Ce petit cousin de l’éléphant serait une espèce à part.', 'This little cousin of the elephant may be a species of its own.'],
    suite: [
      'Il en resterait moins de 200, sur moins de 100 hectares de la forêt de Jozani. Privé des grands arbres creux abattus, il se cache dans de petites grottes de corail fossile.',
      'Fewer than 200 are thought to remain, in under 100 hectares of Jozani forest. With the big hollow trees cut down, it hides in small caves of fossil coral.',
    ],
    source: { nom: 'Mongabay', url: 'https://news.mongabay.com/2026/12/strange-laughter-zanzibars-small-furry-elephant-cousin-could-fall-silent/', date: '2026-12-25' },
    image: { file: 'daman-zanzibar.webp', credit: 'Valentin Moser / iNaturalist, CC BY 4.0', alt: ['Un daman arboricole de Tanzanie, proche parent de celui de Zanzibar', 'A tree hyrax from mainland Tanzania, a close relative of Zanzibar’s'] },
  },
];
