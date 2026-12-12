import type { Athlete } from '../engine/types';
import { tr } from '../i18n';

// Milieu de vie en un mot, écrit dans le losange de la carte au-dessus du numéro (« Ville », « Campagne », « Océan »…).
// Il se déduit du milieu détaillé de l'espèce (la plaque du bas de la carte). L'ordre compte : un pigeon des villes
// est en « Ville », un renard « Forêt et campagne » en « Campagne », un animal domestique jamais en « Forêt ».

/** Un des mots, en entier (les lettres accentuées comptent comme des lettres). */
const w = (words: string) => new RegExp(`(?<!\\p{L})(?:${words})(?!\\p{L})`, 'u');

const RULES: Array<[string, RegExp]> = [
  // avant « Océan » : la forêt atlantique du Brésil (tamarin-lion) n'est pas l'océan Atlantique
  ['Forêt', w('forêt atlantique')],
  ['Partout', w('partout')],
  ['Ville', w('villes?|maison|recoins|police')],
  ['Campagne', w('campagne|ferme|fermes|prés|pâturages|champs|bocage|vergers|haies|jardins|poulailler|ruches|rizières|mûriers|cage|bocal|volière|cynodromes|coteaux|talus|provence|villages|granges')],
  ['Récif', w('récifs?|corallien|lagons?')],
  ['Abysses', w('abysses|profondeurs|profonds')],
  // avant « Océan » : la toundra arctique, la banquise et les glaciers sont de la glace, pas la mer
  ['Glaces', w('toundra|banquise|glaciers?|gelées?|gelés?')],
  ['Océan', w('océans?|haute mer|mers?|antarctique|austral|australes|arctique|atlantique|béring|barents|pôle')],
  ['Côtes', w('côtes?|côtières?|plages?|rochers|estuaires?|mangroves?|lagunes?|herbiers|fonds|falaises marines')],
  ['Glaces', w('banquise|toundra|neige|enneigées')],
  ['Montagne', w('montagnes?|monts?|caucase|canyons|andes|himalaya|himalayenne|alpes|falaises|éboulis|plateaux?|cols|collines')],
  ['Désert', w('désert|déserts|kalahari|gobi')],
  ['Savane', w('savane|broussailles|maghreb|brousse|bush|cerrado')],
  ['Jungle', w('jungle|tropicale|équatoriale|amazonienne|amazonie|canopée|nuages|bornéo|congo|ituri|monteverde')],
  ['Marais', w('marais|marécages|everglades|floride')],
  // le fleuve Amazone (dauphin rose, piranha) : une rivière, pas la jungle
  ['Rivières', w('rivières?|sources?|fleuves?|lacs?|étangs|mares|bassins|yangzi|gironde|amazone')],
  ['Prairie', w('prairies?|landes|plaines|steppes?|garrigue|maquis')],
  ['Îles', w('îles?|island|haida gwaii|galápagos|kodiak|rottnest|tasmanie|maurice|sonde')],
  ['Sous terre', w('sous terre|terriers|grottes')],
  ['Forêt', w('forêts?|boisés?|boisées?|honshū|cát tiên|appalaches|taïga|boréale|bambous|eucalyptus|pinèdes|bois|chênes|białowieża|parcs|feuilles|californie')],
];

/** Les mêmes mots en anglais. */
const EN: Record<string, string> = {
  'Forêt': 'Forest',
  'Partout': 'Everywhere',
  'Ville': 'City',
  'Campagne': 'Countryside',
  'Récif': 'Reef',
  'Abysses': 'Deep sea',
  'Glaces': 'Ice',
  'Océan': 'Ocean',
  'Côtes': 'Coast',
  'Montagne': 'Mountain',
  'Désert': 'Desert',
  'Savane': 'Savanna',
  'Jungle': 'Jungle',
  'Marais': 'Marsh',
  'Rivières': 'Rivers',
  'Prairie': 'Grassland',
  'Îles': 'Islands',
  'Sous terre': 'Underground',
  'Nature': 'Wild',
};

/** Milieu en un mot pour le losange de la carte (déduit du milieu détaillé en français, écrit dans la langue du joueur). */
export function milieuCourt(athlete: Athlete): string {
  const label = milieuCourtFr(athlete);
  return tr(label, EN[label] ?? label);
}

/** Un mot de milieu (écrit en français dans le jeu), dans la langue du joueur. */
export function milieuLabel(fr: string): string {
  return tr(fr, EN[fr] ?? fr);
}

/** Le même mot, toujours en français : pour la logique du jeu (questions du duel, enclos de la réserve). */
export function milieuCourtFr(athlete: Athlete): string {
  const text = (athlete.roleFr ?? athlete.role).toLowerCase();
  for (const [label, re] of RULES) if (re.test(text)) return label;
  if (athlete.sport === 'marins' || athlete.sport === 'requins') return 'Océan';
  if (athlete.sport === 'ferme') return 'Campagne';
  return 'Nature';
}
