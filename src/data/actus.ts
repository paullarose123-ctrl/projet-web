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
];
