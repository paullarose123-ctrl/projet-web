/** Une carte en anglais : n = nom, f = anecdote, k = surnom, p = histoire de la version Prime, r = milieu de vie (s'il diffère
 * de la table des milieux), s = superficie et o = protection (cartes Habitat). */
export interface CardEn {
  n: string;
  f: string;
  k?: string;
  p?: string;
  r?: string;
  s?: string;
  o?: string;
}

/** Une fiche « En savoir plus » en anglais : m = menu, s = vie de groupe, p = petits, d = le savais-tu, v = précision sur la
 * vitesse, t = menaces, n = note sur le statut. */
export interface EncycloEn {
  m: string;
  s: string;
  p: string;
  d: string;
  v?: string;
  t?: string;
  n?: string;
}
