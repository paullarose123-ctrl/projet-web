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
