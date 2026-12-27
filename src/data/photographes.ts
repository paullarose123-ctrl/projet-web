// Série 4 · Photographes : les photographes de la communauté, dans l'ordre de l'album. Leurs cartes sont numérotées
// à la suite (P1, P2… pour le premier, puis le deuxième…). Sa couleur de carte est dans card.css (classe ph-<nom>).
export const PHOTOGRAPHES: readonly string[] = ['Maxim Seddini', 'HD Wildpix', 'tom_wildphotography', 'Paul Photographe', 'Jacob Krueger', 'maxpi.cture', 'FOCARYN', 'wildbypierre'];

/**
 * Cartes de la Série 4 dont l'espèce est déjà dans le jeu : identifiant de la carte → identifiant de l'espèce. Elles
 * reprennent sa fiche « En savoir plus », ses mesures, sa population et ses continents (une même espèce peut avoir
 * plusieurs cartes, une par photo : trois cerfs élaphes, deux effraies, deux chevaux, deux chouettes lapones).
 */
export const ESPECE_PHOTO: Readonly<Record<string, string>> = {
  'ph-chat-forestier': 'chat-forestier',
  'ph-effraie-maxim': 'effraie',
  'ph-chevreuil': 'chevreuil',
  'ph-paon': 'paon',
  'ph-canard-colvert': 'canard',
  'ph-sanglier': 'sanglier',
  'ph-cerf-silhouette': 'cerf',
  'ph-cerf-daguet': 'cerf',
  'ph-ecureuil-roux': 'ecureuil-roux',
  'ph-effraie-tom': 'effraie',
  'ph-chouette-lapone': 'chouette-lapone',
  'ph-cheval-tom': 'cheval',
  'ph-maki-catta': 'lemur-catta',
  'ph-saimiri': 'saimiri',
  'ph-cerfs-elaphes': 'cerf',
  'ph-chevaux': 'cheval',
  'ph-grue-cendree': 'grue',
  'ph-chevre-des-montagnes': 'chevre-des-rocheuses',
  'ph-renard-roux': 'renard-roux',
  'ph-lynx-roux': 'lynx-roux',
  'ph-chouette-lapone-jacob': 'chouette-lapone',
  'ph-chamois': 'chamois',
  'ph-bouquetin': 'bouquetin',
  'ph-chevreuils': 'chevreuil',
  'ph-ecureuil-maxpi': 'ecureuil-roux',
  'ph-guepard': 'guepard',
  'ph-leopard': 'leopard',
  'ph-hyene': 'hyene',
  'ph-zebre': 'zebre',
  'ph-serpentaire': 'serpentaire',
  'ph-baleine-a-bosse': 'baleine-a-bosse',
};

/** Complète une table de données par espèce avec les cartes de la Série 4 qui reprennent une espèce du jeu. */
export function withPhotoCards<T>(table: Record<string, T>): Record<string, T> {
  for (const [id, espece] of Object.entries(ESPECE_PHOTO)) {
    if (table[id] === undefined && table[espece] !== undefined) table[id] = table[espece];
  }
  return table;
}
