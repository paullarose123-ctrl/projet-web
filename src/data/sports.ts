import type { SportDef, SportId } from '../engine/types';
import { tr } from '../i18n';

type Labels = [name: string, short: string, group: string, of: string];

/** Une famille : ses libellés en français et en anglais, relus dans la langue du joueur à chaque lecture. */
function family(id: SportId, color: string, fr: Labels, en: Labels, ink?: string): SportDef {
  return {
    id,
    color,
    ...(ink ? { ink } : {}),
    get name() {
      return tr(fr[0], en[0]);
    },
    get short() {
      return tr(fr[1], en[1]);
    },
    get group() {
      return tr(fr[2], en[2]);
    },
    get of() {
      return tr(fr[3], en[3]);
    },
  };
}

// Les familles d'animaux : nom, couleur et emblème (src/components/SportIcon.tsx).
export const SPORTS: Record<SportId, SportDef> = {
  felins: family('felins', '#f6a623', ['Félins', 'FÉLINS', 'les félins', 'des félins'], ['Cats', 'CATS', 'cats', 'cats']),
  canides: family('canides', '#90a4ae', ['Canidés & hyènes', 'CANIDÉS', 'les canidés et les hyènes', 'des canidés'], ['Canids & hyenas', 'CANIDS', 'canids and hyenas', 'canids and hyenas']),
  ours: family('ours', '#8d6e63', ['Ours', 'OURS', 'les ours', 'des ours'], ['Bears', 'BEARS', 'bears', 'bears']),
  primates: family('primates', '#e57373', ['Primates', 'PRIMATES', 'les primates', 'des primates'], ['Primates', 'PRIMATES', 'primates', 'primates']),
  geants: family('geants', '#9575cd', ['Géants', 'GÉANTS', 'les géants', 'des géants'], ['Giants', 'GIANTS', 'giants', 'giants']),
  ongules: family('ongules', '#c8a165', ['Ongulés', 'ONGULÉS', 'les ongulés', 'des ongulés'], ['Ungulates', 'UNGULATES', 'ungulates', 'ungulates']),
  petits: family('petits', '#f48fb1', ['Petits mammifères', 'PETITS', 'les petits mammifères', 'des petits mammifères'], ['Small mammals', 'SMALL', 'small mammals', 'small mammals']),
  marsupiaux: family('marsupiaux', '#e8590c', ['Marsupiaux & cie', 'MARSUPIAUX', 'les marsupiaux et leurs cousins', 'des marsupiaux'], ['Marsupials & co', 'MARSUPIALS', 'marsupials and their cousins', 'marsupials and their cousins']),
  marins: family('marins', '#1e66d0', ['Mammifères marins', 'MARINS', 'les mammifères marins', 'des mammifères marins'], ['Marine mammals', 'MARINE', 'marine mammals', 'marine mammals']),
  requins: family('requins', '#26a69a', ['Requins & raies', 'REQUINS', 'les requins et les raies', 'des requins'], ['Sharks & rays', 'SHARKS', 'sharks and rays', 'sharks and rays']),
  poissons: family('poissons', '#29b6f6', ['Poissons', 'POISSONS', 'les poissons', 'des poissons'], ['Fish', 'FISH', 'fish', 'fish']),
  rapaces: family('rapaces', '#b5651d', ['Rapaces', 'RAPACES', 'les rapaces', 'des rapaces'], ['Birds of prey', 'RAPTORS', 'birds of prey', 'birds of prey']),
  oiseaux: family('oiseaux', '#ab47bc', ['Oiseaux', 'OISEAUX', 'les oiseaux', 'des oiseaux'], ['Birds', 'BIRDS', 'birds', 'birds']),
  reptiles: family('reptiles', '#43a047', ['Reptiles', 'REPTILES', 'les reptiles', 'des reptiles'], ['Reptiles', 'REPTILES', 'reptiles', 'reptiles']),
  amphibiens: family('amphibiens', '#9ccc65', ['Amphibiens', 'AMPHIBIENS', 'les amphibiens', 'des amphibiens'], ['Amphibians', 'AMPHIBIANS', 'amphibians', 'amphibians'], '#16260a'),
  insectes: family('insectes', '#fdd835', ['Insectes & araignées', 'INSECTES', 'les insectes et les araignées', 'des insectes'], ['Insects & spiders', 'INSECTS', 'insects and spiders', 'insects and spiders'], '#2b2300'),
  invertebres: family('invertebres', '#ec407a', ['Invertébrés marins', 'INVERTÉBRÉS', 'les invertébrés marins', 'des invertébrés marins'], ['Sea invertebrates', 'INVERTEBRATES', 'sea invertebrates', 'sea invertebrates']),
  ferme: family('ferme', '#d84343', ['Ferme & compagnie', 'FERME', 'les animaux de la ferme et de compagnie', 'de la ferme'], ['Farm & pets', 'FARM', 'farm animals and pets', 'farm animals and pets']),
};

export const SPORT_ORDER: SportId[] = [
  'felins', 'canides', 'ours', 'primates', 'geants', 'ongules', 'petits', 'marsupiaux',
  'marins', 'requins', 'poissons', 'rapaces', 'oiseaux', 'reptiles', 'amphibiens', 'insectes',
  'invertebres', 'ferme',
];
