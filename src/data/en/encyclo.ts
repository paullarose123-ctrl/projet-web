import type { EncycloEn } from './types';
import { ENCYCLO_EN_1 } from './encyclo1';
import { ENCYCLO_EN_2 } from './encyclo2';
import { ENCYCLO_EN_3 } from './encyclo3';
import { ENCYCLO_EN_4 } from './encyclo4';
import { ENCYCLO_EN_5 } from './encyclo5';
import { ENCYCLO_EN_6 } from './encyclo6';
import { ENCYCLO_EN_7 } from './encyclo7';
import { ENCYCLO_EN_8 } from './encyclo8';
import { ENCYCLO_EN_9 } from './encyclo9';
import { withPhotoCards } from '../photographes';

// Les fiches « En savoir plus » en anglais. Le texte français de data/encyclopedie.ts reste la référence.
export const ENCYCLO_EN: Record<string, EncycloEn> = {
  ...ENCYCLO_EN_1,
  ...ENCYCLO_EN_2,
  ...ENCYCLO_EN_3,
  ...ENCYCLO_EN_4,
  ...ENCYCLO_EN_5,
  ...ENCYCLO_EN_6,
  ...ENCYCLO_EN_7,
  ...ENCYCLO_EN_8,
  ...ENCYCLO_EN_9,
};
withPhotoCards(ENCYCLO_EN);
