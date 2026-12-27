import type { Athlete, ArchetypeId, SportId } from '../engine/types';
import { HABITATS, HABITATS_HIVER, HABITATS_MEXIQUE } from './habitats.ts';
import { CONTINENTS_MULTIPLES, MILIEU_CORRIGE, PAYS_PRINCIPAL } from './repartition.ts';
import { localize } from './en/index.ts';
import { ESPECE_PHOTO } from './photographes.ts';

// Base des espèces animales (le fichier garde son nom d'AthletiCards).
// - fame (0-100) : célébrité de l'espèce. Elle fixe la rareté.
// - level (0-100) : puissance naturelle. Elle place la note de la carte dans la plage de sa rareté.
// - country : pays emblématique de l'espèce (XO = océans, XW = monde entier).
// - role : milieu de vie.
// Les faits restent volontairement sobres et vérifiables.

type Extra = Partial<Omit<Athlete, 'id' | 'first' | 'last' | 'sport' | 'archetype' | 'role' | 'country' | 'fame' | 'level' | 'fact'>>;

function a(
  id: string,
  first: string,
  last: string,
  sport: SportId,
  archetype: ArchetypeId,
  role: string,
  country: string,
  fame: number,
  level: number,
  fact: string,
  extra: Extra = {},
): Athlete {
  return { id, first, last, sport, archetype, role, country, fame, level, fact, ...extra };
}

/** Une espèce : tout le nom est dans « last ». */
function x(
  id: string,
  name: string,
  sport: SportId,
  archetype: ArchetypeId,
  role: string,
  country: string,
  fame: number,
  level: number,
  fact: string,
  extra: Extra = {},
): Athlete {
  return a(id, '', name, sport, archetype, role, country, fame, level, fact, extra);
}

/** Version Prime : un individu célèbre de l'espèce. */
const P = (year: string, note: string) => ({ prime: { year, note } });

/** Espèce disparue (carte Icône), avec l'année de sa disparition si elle est connue. */
const D = (died?: number) => ({ retired: true as const, ...(died ? { died } : {}) });

/** Nom scientifique. */
const L = (latin: string) => ({ latin });

/** Les races de chien partagent le même nom scientifique. */
const C = { ...L('Canis lupus familiaris'), race: true as const };

const CURATED: Athlete[] = [
  // ───────────────────────── FÉLINS ─────────────────────────
  x('lion', 'Lion', 'felins', 'felin-puissant', 'Savane', 'KE', 100, 95, 'Le seul félin qui vit en groupe, la troupe. Son rugissement s’entend à 8 km.', { ...L('Panthera leo'), ...P('1960', 'Elsa, la lionne du livre « Vivre libre », élevée puis relâchée dans la nature au Kenya.'),
    nick: 'Roi des animaux',
  }),
  x('tigre', 'Tigre', 'felins', 'felin-puissant', 'Jungle', 'IN', 98, 96, 'Le plus grand des félins : le tigre de Sibérie peut approcher 300 kg. Ses rayures sont uniques, comme une empreinte digitale.', { ...L('Panthera tigris'), ...P('1997', 'Machli, la tigresse de Ranthambore, la plus photographiée du monde.'),
  }),
  x('guepard', 'Guépard', 'felins', 'felin-sprinteur', 'Savane', 'NA', 94, 90, 'L’animal terrestre le plus rapide : il dépasse 100 km/h en quelques secondes.', { ...L('Acinonyx jubatus'), ...P('2012', 'Sarah, la guépard du zoo de Cincinnati, chronométrée en 5"95 sur 100 m.'),
  }),
  x('jaguar', 'Jaguar', 'felins', 'felin-puissant', 'Forêt amazonienne', 'BR', 86, 92, 'Rapportée à sa taille, sa morsure est la plus puissante des félins : elle perce la carapace des tortues.', { ...L('Panthera onca'),
  }),
  x('leopard', 'Léopard', 'felins', 'felin-agile', 'Savane', 'ZA', 86, 90, 'Hisse dans les arbres des proies plus lourdes que lui pour les mettre à l’abri.', { ...L('Panthera pardus') }),
  x('panthere-des-neiges', 'Panthère des neiges', 'felins', 'felin-agile', 'Haute montagne', 'MN', 82, 88, 'Sa longue queue lui sert d’écharpe et de balancier sur les falaises d’Asie centrale.', { ...L('Panthera uncia') }),
  x('lynx', 'Lynx boréal', 'felins', 'felin-agile', 'Forêt', 'FR', 74, 80, 'Le plus grand félin d’Europe, reconnaissable aux pinceaux de poils de ses oreilles.', L('Lynx lynx')),
  x('puma', 'Puma', 'felins', 'felin-agile', 'Montagne', 'US', 72, 85, 'Record du nombre de noms : plus de 40 en anglais, de cougar à lion des montagnes.', L('Puma concolor')),
  x('panthere-noire', 'Panthère noire', 'felins', 'felin-agile', 'Jungle', 'IN', 74, 86, 'Un léopard ou un jaguar au pelage noir : au soleil, ses taches restent visibles.', L('Panthera pardus (forme noire)')),
  x('ocelot', 'Ocelot', 'felins', 'felin-agile', 'Forêt tropicale', 'BR', 62, 76, 'Chaque ocelot porte son propre motif de taches et de rosettes.', L('Leopardus pardalis')),
  x('caracal', 'Caracal', 'felins', 'felin-agile', 'Savane sèche', 'ZA', 58, 76, 'Bondit à plus de 3 m de haut pour attraper des oiseaux en plein vol.', { ...L('Caracal caracal') }),
  x('serval', 'Serval', 'felins', 'felin-agile', 'Savane humide', 'KE', 56, 75, 'Ses grandes oreilles entendent les rongeurs qui bougent sous terre.', L('Leptailurus serval')),
  x('panthere-nebuleuse', 'Panthère nébuleuse', 'felins', 'felin-agile', 'Jungle', 'TH', 52, 78, 'Rapportées à sa taille, les plus longues canines de tous les félins actuels.', L('Neofelis nebulosa')),
  x('lion-d-asie', 'Lion d’Asie', 'felins', 'felin-puissant', 'Forêt sèche', 'IN', 50, 82, 'Ne survit plus à l’état sauvage que dans la forêt de Gir, en Inde.', L('Panthera leo persica')),
  x('chat-forestier', 'Chat forestier', 'felins', 'felin-agile', 'Forêt', 'FR', 46, 66, 'Ressemble à un chat tigré, mais reste totalement sauvage et farouche.', L('Felis silvestris')),
  x('lynx-roux', 'Lynx roux', 'felins', 'felin-agile', 'Forêt', 'US', 45, 70, 'Doit son nom anglais, bobcat, à sa queue courte.', L('Lynx rufus')),
  x('chat-des-sables', 'Chat des sables', 'felins', 'felin-agile', 'Désert', 'DZ', 42, 68, 'Des poils sous les pattes le protègent du sable brûlant.', L('Felis margarita')),
  x('manul', 'Manul', 'felins', 'felin-agile', 'Steppe', 'MN', 40, 64, 'Le chat de Pallas a des pupilles rondes et l’un des pelages les plus touffus des félins.', L('Otocolobus manul')),
  x('margay', 'Margay', 'felins', 'felin-agile', 'Forêt tropicale', 'MX', 30, 68, 'Ses chevilles pivotent : il descend des arbres la tête la première.', L('Leopardus wiedii')),
  x('chat-a-pieds-noirs', 'Chat à pieds noirs', 'felins', 'felin-agile', 'Savane sèche', 'ZA', 28, 70, 'Le plus petit félin d’Afrique est l’un des chasseurs les plus efficaces : une proie toutes les 50 minutes.', L('Felis nigripes')),
  x('chat-viverrin', 'Chat viverrin', 'felins', 'felin-agile', 'Marais', 'TH', 26, 66, 'Le chat pêcheur plonge dans l’eau pour attraper des poissons.', L('Prionailurus viverrinus')),
  x('jaguarondi', 'Jaguarondi', 'felins', 'felin-agile', 'Forêt', 'MX', 24, 63, 'Un corps de belette, une queue de loutre, et il chasse surtout de jour.', L('Herpailurus yagouaroundi')),
  x('lynx-pardelle', 'Lynx pardelle', 'felins', 'felin-agile', 'Maquis andalou', 'ES', 22, 62, 'Le félin le plus menacé d’Europe : moins de 100 en 2002, plus de 2 000 aujourd’hui grâce à sa protection.', L('Lynx pardinus')),
  x('chat-rubigineux', 'Chat rubigineux', 'felins', 'felin-agile', 'Forêt', 'LK', 20, 60, 'L’un des plus petits félins du monde : à peine plus d’un kilo.', L('Prionailurus rubiginosus')),

  // ───────────────────────── CANIDÉS & HYÈNES ─────────────────────────
  x('loup', 'Loup gris', 'canides', 'canide-meute', 'Forêt et toundra', 'CA', 95, 90, 'Vit en meute familiale menée par un couple ; son hurlement porte à plus de 10 km.', { ...L('Canis lupus'), ...P('2011', 'OR-7, le loup qui a parcouru plus de 1 600 km jusqu’en Californie.'),
  }),
  x('renard-roux', 'Renard roux', 'canides', 'canide-ruse', 'Forêt et campagne', 'FR', 84, 74, 'Le carnivore sauvage le plus répandu au monde, jusque dans les grandes villes.', { ...L('Vulpes vulpes'),
  }),
  x('hyene', 'Hyène tachetée', 'canides', 'canide-meute', 'Savane', 'KE', 78, 86, 'Sa mâchoire broie les os ; son « rire » sert à communiquer dans un clan dirigé par les femelles.', { ...L('Crocuta crocuta') }),
  x('fennec', 'Fennec', 'canides', 'canide-ruse', 'Désert', 'DZ', 74, 68, 'Ses oreilles de 15 cm, les plus grandes des canidés par rapport à sa taille, évacuent la chaleur.', L('Vulpes zerda')),
  x('loup-arctique', 'Loup arctique', 'canides', 'canide-meute', 'Toundra', 'CA', 70, 86, 'Supporte des mois de nuit polaire et des températures sous −40 °C.', L('Canis lupus arctos')),
  x('coyote', 'Coyote', 'canides', 'canide-ruse', 'Prairie et villes', 'US', 66, 78, 'S’est installé jusque dans Los Angeles et Chicago.', L('Canis latrans')),
  x('lycaon', 'Lycaon', 'canides', 'canide-meute', 'Savane', 'BW', 62, 86, 'L’un des chasseurs les plus efficaces d’Afrique : jusqu’à 80 % de ses chasses réussissent.', L('Lycaon pictus')),
  x('renard-polaire', 'Renard polaire', 'canides', 'canide-ruse', 'Toundra', 'IS', 60, 76, 'Le seul mammifère terrestre originaire d’Islande ; son pelage devient blanc en hiver.', L('Vulpes lagopus')),
  x('dingo', 'Dingo', 'canides', 'canide-meute', 'Bush', 'AU', 58, 78, 'Un chien redevenu sauvage, arrivé en Australie il y a au moins 3 500 ans.', L('Canis lupus dingo')),
  x('loup-a-criniere', 'Loup à crinière', 'canides', 'canide-ruse', 'Savane du Cerrado', 'BR', 50, 72, 'Des pattes d’échassier pour voir par-dessus les hautes herbes ; il mange beaucoup de fruits.', L('Chrysocyon brachyurus')),
  x('chacal-dore', 'Chacal doré', 'canides', 'canide-ruse', 'Plaines', 'IN', 48, 72, 'En pleine expansion vers l’ouest : il a atteint la France en 2017.', L('Canis aureus')),
  x('loup-d-ethiopie', 'Loup d’Éthiopie', 'canides', 'canide-meute', 'Hauts plateaux', 'ET', 36, 74, 'Le canidé le plus menacé d’Afrique : moins de 500 adultes.', L('Canis simensis')),
  x('chien-viverrin', 'Chien viverrin', 'canides', 'canide-ruse', 'Forêt', 'JP', 34, 62, 'Le tanuki des légendes japonaises, seul canidé qui passe une partie de l’hiver en léthargie.', L('Nyctereutes procyonoides')),
  x('dhole', 'Dhole', 'canides', 'canide-meute', 'Forêt', 'IN', 32, 80, 'Le « chien siffleur » d’Asie chasse en meutes qui communiquent par sifflements.', L('Cuon alpinus')),
  x('otocyon', 'Otocyon', 'canides', 'canide-ruse', 'Savane sèche', 'BW', 30, 64, 'Le renard à oreilles de chauve-souris repère les termites à l’oreille.', L('Otocyon megalotis')),
  x('hyene-rayee', 'Hyène rayée', 'canides', 'canide-meute', 'Steppe', 'MA', 30, 72, 'Plus discrète que sa cousine tachetée, elle vit souvent seule.', L('Hyaena hyaena')),
  x('chacal-a-chabraque', 'Chacal à chabraque', 'canides', 'canide-ruse', 'Savane', 'ZA', 28, 68, 'Le couple reste uni pour la vie et partage la garde des petits.', L('Lupulella mesomelas')),
  x('protele', 'Protèle', 'canides', 'canide-ruse', 'Savane', 'ZA', 20, 58, 'Cousin des hyènes qui ne mange presque que des termites : jusqu’à 300 000 par nuit.', L('Proteles cristatus')),

  // ───────────────────────── OURS ─────────────────────────
  x('panda', 'Panda géant', 'ours', 'ours-grimpeur', 'Forêt de bambous', 'CN', 96, 70, 'Passe jusqu’à 14 heures par jour à manger du bambou.', { ...L('Ailuropoda melanoleuca'), ...P('1958', 'Chi Chi, la femelle du zoo de Londres qui a inspiré le logo du WWF.'),
  }),
  x('ours-polaire', 'Ours polaire', 'ours', 'ours-colosse', 'Banquise', 'NO', 94, 94, 'Le plus grand carnivore terrestre ; sa peau est noire sous une fourrure transparente.', { ...L('Ursus maritimus'), ...P('2006', 'Knut, l’ourson du zoo de Berlin devenu star mondiale.'),
  }),
  x('ours-brun', 'Ours brun', 'ours', 'ours-colosse', 'Forêt et montagne', 'US', 88, 92, 'Le grizzly et le kodiak sont des ours bruns ; il sent une odeur à plusieurs kilomètres.', { ...L('Ursus arctos'), ...P('1942', 'Wojtek, l’ours adopté par des soldats polonais, qui portait des caisses d’obus.'),
  }),
  x('ours-noir', 'Ours noir', 'ours', 'ours-grimpeur', 'Forêt', 'CA', 66, 82, 'Le « Teddy bear » doit son nom à un ours noir épargné par le président Theodore Roosevelt en 1902.', L('Ursus americanus')),
  x('kodiak', 'Ours kodiak', 'ours', 'ours-colosse', 'Île Kodiak', 'US', 62, 96, 'La plus grande sous-espèce d’ours brun : les grands mâles dépassent 600 kg.', { ...L('Ursus arctos middendorffi') }),
  x('ours-a-lunettes', 'Ours à lunettes', 'ours', 'ours-grimpeur', 'Andes', 'PE', 52, 76, 'Le seul ours d’Amérique du Sud, qui a inspiré Paddington.', L('Tremarctos ornatus')),
  x('grizzly-de-californie', 'Grizzly de Californie', 'ours', 'ours-colosse', 'Californie', 'US', 50, 90, 'Il figure sur le drapeau de la Californie ; le dernier a été vu en 1924.', { ...L('Ursus arctos californicus'), ...D(1924) }),
  x('ours-malais', 'Ours malais', 'ours', 'ours-grimpeur', 'Forêt tropicale', 'MY', 44, 72, 'Le plus petit des ours, avec une langue de 25 cm pour récolter le miel.', L('Helarctos malayanus')),
  x('ours-lippu', 'Ours lippu', 'ours', 'ours-grimpeur', 'Forêt', 'IN', 40, 76, 'C’est lui, Baloo, dans « Le Livre de la jungle » de Kipling.', L('Melursus ursinus')),
  x('ours-a-collier', 'Ours à collier', 'ours', 'ours-grimpeur', 'Forêt de montagne', 'JP', 34, 78, 'Reconnaissable au croissant blanc sur sa poitrine.', L('Ursus thibetanus')),
  x('ours-isabelle', 'Ours isabelle', 'ours', 'ours-colosse', 'Himalaya', 'NP', 22, 84, 'L’ours brun de l’Himalaya, souvent pris pour le yéti.', L('Ursus arctos isabellinus')),
  x('ours-de-gobi', 'Ours de Gobi', 'ours', 'ours-colosse', 'Désert de Gobi', 'MN', 18, 78, 'Le seul ours qui vit dans le désert : il en resterait une cinquantaine.', L('Ursus arctos gobiensis')),

  // ───────────────────────── PRIMATES ─────────────────────────
  x('gorille', 'Gorille', 'primates', 'primate-force', 'Forêt de montagne', 'RW', 92, 94, 'Le plus grand des primates : un mâle à dos argenté peut dépasser 200 kg.', { ...L('Gorilla'), ...P('1972', 'Koko, la femelle gorille qui communiquait en langue des signes.'),
  }),
  x('chimpanze', 'Chimpanzé', 'primates', 'primate-malin', 'Forêt tropicale', 'TZ', 87, 86, 'Partage environ 98 % de son ADN avec nous et fabrique des outils pour pêcher les termites.', { ...L('Pan troglodytes'), ...P('1961', 'Ham, le premier hominidé envoyé dans l’espace.'),
  }),
  x('orang-outan', 'Orang-outan', 'primates', 'primate-malin', 'Forêt de Bornéo', 'ID', 82, 84, 'Son nom signifie « homme de la forêt » en malais ; il se fabrique des parapluies avec des feuilles.', { ...L('Pongo pygmaeus'), ...P('2014', 'Sandra, l’orang-outan reconnue « personne non humaine » par la justice argentine.') }),
  x('lemur-catta', 'Maki catta', 'primates', 'primate-acrobate', 'Forêt sèche', 'MG', 70, 66, 'Prend un bain de soleil chaque matin, bras écartés, queue rayée dressée comme un drapeau.', L('Lemur catta')),
  x('mandrill', 'Mandrill', 'primates', 'primate-force', 'Forêt équatoriale', 'GA', 68, 80, 'Le plus grand des singes, et le visage bleu et rouge le plus coloré des mammifères.', L('Mandrillus sphinx')),
  x('macaque-japonais', 'Macaque japonais', 'primates', 'primate-malin', 'Montagnes enneigées', 'JP', 66, 72, 'Le « singe des neiges » se prélasse dans les sources chaudes en hiver.', L('Macaca fuscata')),
  x('bonobo', 'Bonobo', 'primates', 'primate-malin', 'Forêt du Congo', 'CD', 64, 78, 'Ne vit qu’au sud du fleuve Congo ; les conflits s’y règlent souvent par la réconciliation.', L('Pan paniscus')),
  x('babouin', 'Babouin chacma', 'primates', 'primate-force', 'Savane', 'ZA', 60, 76, 'Vit en troupes de plusieurs dizaines d’individus, à la hiérarchie stricte.', L('Papio ursinus')),
  x('capucin', 'Sapajou', 'primates', 'primate-malin', 'Forêt tropicale', 'BR', 52, 68, 'Casse les noix avec des pierres, un savoir transmis de génération en génération.', L('Sapajus')),
  x('gibbon', 'Gibbon à mains blanches', 'primates', 'primate-acrobate', 'Canopée', 'TH', 50, 74, 'Le plus rapide des primates dans les arbres : jusqu’à 55 km/h de branche en branche.', L('Hylobates lar')),
  x('aye-aye', 'Aye-aye', 'primates', 'primate-acrobate', 'Forêt tropicale', 'MG', 48, 70, 'Tapote le bois avec son long doigt et écoute pour trouver les larves.', L('Daubentonia madagascariensis')),
  x('ouistiti-pygmee', 'Ouistiti pygmée', 'primates', 'primate-acrobate', 'Amazonie', 'PE', 46, 60, 'Le plus petit singe du monde : environ 100 g.', L('Cebuella pygmaea')),
  x('tarsier', 'Tarsier des Philippines', 'primates', 'primate-acrobate', 'Forêt', 'PH', 46, 66, 'Chacun de ses yeux est aussi gros que son cerveau.', L('Carlito syrichta')),
  x('nasique', 'Nasique', 'primates', 'primate-acrobate', 'Mangrove de Bornéo', 'MY', 45, 64, 'Le long nez du mâle amplifie ses cris.', L('Nasalis larvatus')),
  x('singe-hurleur', 'Singe hurleur', 'primates', 'primate-acrobate', 'Forêt tropicale', 'CR', 42, 68, 'Le plus bruyant des primates : ses cris portent à près de 5 km.', L('Alouatta')),
  x('tamarin-lion', 'Tamarin-lion doré', 'primates', 'primate-acrobate', 'Forêt atlantique', 'BR', 38, 62, 'Une crinière orange comme un petit lion, et une espèce sauvée de justesse de l’extinction.', L('Leontopithecus rosalia')),
  x('atele', 'Atèle', 'primates', 'primate-acrobate', 'Forêt tropicale', 'CO', 36, 72, 'Le singe-araignée se sert de sa queue préhensile comme d’une cinquième main.', L('Ateles')),
  x('loris-lent', 'Loris lent', 'primates', 'primate-malin', 'Forêt tropicale', 'ID', 34, 58, 'L’un des rares primates venimeux : une glande près du coude produit son venin.', L('Nycticebus')),
  x('sifaka', 'Propithèque de Verreaux', 'primates', 'primate-acrobate', 'Forêt sèche', 'MG', 32, 70, 'Traverse les clairières en dansant de côté, par bonds.', L('Propithecus verreauxi')),
  x('colobe', 'Colobe guéréza', 'primates', 'primate-acrobate', 'Forêt', 'ET', 30, 64, 'N’a pas de pouce : ses mains sont de parfaits crochets pour les branches.', L('Colobus guereza')),
  x('gelada', 'Gélada', 'primates', 'primate-force', 'Hauts plateaux', 'ET', 30, 70, 'Le seul primate qui se nourrit presque uniquement d’herbe.', L('Theropithecus gelada')),
  x('saimiri', 'Saïmiri', 'primates', 'primate-acrobate', 'Forêt tropicale', 'BR', 28, 62, 'Le singe-écureuil a, pour sa taille, l’un des plus gros cerveaux des primates.', L('Saimiri')),

  // ───────────────────────── GÉANTS ─────────────────────────
  x('elephant', 'Éléphant d’Afrique', 'geants', 'geant-colosse', 'Savane', 'BW', 97, 97, 'Le plus grand animal terrestre : jusqu’à 6 tonnes. Sa trompe compte environ 40 000 muscles.', { ...L('Loxodonta africana'), ...P('1882', 'Jumbo, l’éléphant géant du zoo de Londres, vendu au cirque Barnum.'),
  }),
  x('girafe', 'Girafe', 'geants', 'geant-elance', 'Savane', 'KE', 88, 80, 'Le plus grand animal du monde, jusqu’à 5,5 m. Son cou compte sept vertèbres, comme le nôtre.', { ...L('Giraffa camelopardalis'),
  }),
  x('hippopotame', 'Hippopotame', 'geants', 'geant-colosse', 'Fleuves', 'TZ', 86, 92, 'Passe ses journées dans l’eau ; malgré ses 3 tonnes, il court à 30 km/h, plus vite qu’un humain.', { ...L('Hippopotamus amphibius'), ...P('2017', 'Fiona, née prématurée au zoo de Cincinnati, devenue star d’Internet.'),
  }),
  x('rhinoceros-blanc', 'Rhinocéros blanc', 'geants', 'geant-colosse', 'Savane', 'ZA', 85, 94, 'Jusqu’à 3,5 tonnes ; sa corne est faite de kératine, comme nos ongles.', { ...L('Ceratotherium simum'),
  }),
  x('elephant-d-asie', 'Éléphant d’Asie', 'geants', 'geant-colosse', 'Forêt', 'TH', 78, 92, 'Plus petit que son cousin d’Afrique, avec des oreilles plus rondes ; animal national de la Thaïlande.', L('Elephas maximus')),
  x('okapi', 'Okapi', 'geants', 'geant-elance', 'Forêt de l’Ituri', 'CD', 64, 72, 'Rayé comme un zèbre, c’est pourtant le seul proche parent vivant de la girafe.', L('Okapia johnstoni')),
  x('rhinoceros-noir', 'Rhinocéros noir', 'geants', 'geant-colosse', 'Brousse', 'NA', 62, 90, 'Plus petit et plus irascible que le rhinocéros blanc, il broute les buissons avec sa lèvre en crochet.', L('Diceros bicornis')),
  x('hippopotame-nain', 'Hippopotame pygmée', 'geants', 'geant-colosse', 'Forêt', 'LR', 58, 70, 'Dix fois plus léger que son grand cousin ; le bébé Moo Deng l’a rendu célèbre en 2024.', L('Choeropsis liberiensis')),
  x('rhinoceros-indien', 'Rhinocéros indien', 'geants', 'geant-colosse', 'Prairies humides', 'NP', 56, 90, 'Sa peau plissée lui donne l’air de porter une armure.', L('Rhinoceros unicornis')),
  x('tapir', 'Tapir', 'geants', 'geant-colosse', 'Forêt tropicale', 'BR', 44, 72, 'Sa petite trompe est un museau et une lèvre soudés ; c’est un excellent nageur.', L('Tapirus terrestris')),
  x('elephant-de-foret', 'Éléphant de forêt', 'geants', 'geant-colosse', 'Forêt équatoriale', 'GA', 36, 88, 'Plus petit que l’éléphant de savane, il sème les graines de nombreux arbres de la forêt.', L('Loxodonta cyclotis')),
  x('rhinoceros-noir-de-l-ouest', 'Rhinocéros noir de l’Ouest', 'geants', 'geant-colosse', 'Savane', 'CM', 32, 88, 'Sous-espèce du rhinocéros noir déclarée éteinte en 2011, victime du braconnage.', { ...L('Diceros bicornis longipes'), ...D(2011) }),
  x('rhinoceros-de-sumatra', 'Rhinocéros de Sumatra', 'geants', 'geant-colosse', 'Forêt tropicale', 'ID', 30, 84, 'Le plus petit et le plus poilu des rhinocéros, et l’un des plus menacés.', L('Dicerorhinus sumatrensis')),

  // ───────────────────────── ONGULÉS ─────────────────────────
  x('zebre', 'Zèbre', 'ongules', 'ongule-endurant', 'Savane', 'BW', 85, 76, 'Ses rayures sont uniques à chaque individu et brouillent la vue des prédateurs et des mouches.', L('Equus quagga')),
  x('dromadaire', 'Dromadaire', 'ongules', 'ongule-endurant', 'Désert', 'MA', 78, 72, 'Peut boire plus de 100 litres d’eau en quelques minutes ; sa bosse est une réserve de graisse.', { ...L('Camelus dromedarius') }),
  x('bison', 'Bison d’Amérique', 'ongules', 'ongule-costaud', 'Grandes Plaines', 'US', 76, 88, 'Le plus lourd mammifère terrestre d’Amérique, et pourtant il court à 55 km/h.', L('Bison bison')),
  x('renne', 'Renne', 'ongules', 'ongule-endurant', 'Toundra', 'FI', 74, 76, 'Le seul cervidé dont les femelles portent aussi des bois ; certains troupeaux migrent sur des milliers de kilomètres.', L('Rangifer tarandus')),
  x('cerf', 'Cerf élaphe', 'ongules', 'ongule-costaud', 'Forêt', 'FR', 70, 80, 'Ses bois tombent et repoussent chaque année ; il brame à l’automne.', L('Cervus elaphus')),
  x('lama', 'Lama', 'ongules', 'ongule-endurant', 'Andes', 'PE', 70, 64, 'Crache quand il est contrarié ; les Incas l’utilisaient comme animal de bât.', L('Lama glama')),
  x('elan', 'Élan', 'ongules', 'ongule-costaud', 'Forêt boréale', 'SE', 68, 84, 'Le plus grand des cervidés : jusqu’à 2 m au garrot.', L('Alces alces')),
  x('buffle', 'Buffle d’Afrique', 'ongules', 'ongule-costaud', 'Savane', 'ZA', 66, 88, 'Membre des « Big Five », il fait front en troupeau contre les lions.', L('Syncerus caffer')),
  x('gnou', 'Gnou', 'ongules', 'ongule-endurant', 'Savane', 'TZ', 64, 76, 'Plus d’un million de gnous traversent chaque année le Serengeti et le Masai Mara.', L('Connochaetes taurinus')),
  x('gazelle', 'Gazelle de Thomson', 'ongules', 'ongule-sprinteur', 'Savane', 'TZ', 62, 72, 'Bondit sur place, pattes raides, pour montrer aux prédateurs qu’elle est en pleine forme.', L('Eudorcas thomsonii')),
  x('phacochere', 'Phacochère', 'ongules', 'ongule-costaud', 'Savane', 'KE', 58, 72, 'S’agenouille pour brouter et recule dans son terrier pour garder ses défenses vers l’extérieur.', L('Phacochoerus africanus')),
  x('sanglier', 'Sanglier', 'ongules', 'ongule-costaud', 'Forêt', 'FR', 56, 78, 'L’ancêtre du cochon fouille le sol avec son groin à la recherche de racines.', L('Sus scrofa')),
  x('bouquetin', 'Bouquetin des Alpes', 'ongules', 'ongule-costaud', 'Montagne', 'IT', 54, 78, 'Escalade des parois presque verticales, jusque sur des barrages, pour lécher le sel.', L('Capra ibex')),
  x('yak', 'Yack', 'ongules', 'ongule-endurant', 'Plateau tibétain', 'CN', 52, 80, 'Vit à plus de 4 000 m d’altitude grâce à une toison épaisse.', L('Bos mutus')),
  x('chevreuil', 'Chevreuil', 'ongules', 'ongule-sprinteur', 'Forêt', 'FR', 52, 68, 'Le plus petit cervidé d’Europe de l’Ouest ; il « aboie » quand il est surpris.', L('Capreolus capreolus')),
  x('impala', 'Impala', 'ongules', 'ongule-sprinteur', 'Savane', 'KE', 50, 74, 'Bondit jusqu’à 3 m de haut et 10 m de long pour semer ses poursuivants.', L('Aepyceros melampus')),
  x('chamois', 'Chamois', 'ongules', 'ongule-sprinteur', 'Montagne', 'FR', 48, 74, 'Grimpe des pentes vertigineuses et saute plus de 2 m de haut.', L('Rupicapra rupicapra')),
  x('springbok', 'Springbok', 'ongules', 'ongule-sprinteur', 'Savane sèche', 'ZA', 46, 74, 'Emblème de l’Afrique du Sud, célèbre pour ses bonds verticaux, le « pronking ».', L('Antidorcas marsupialis')),
  x('antilocapre', 'Antilocapre', 'ongules', 'ongule-sprinteur', 'Prairie', 'US', 44, 80, 'Le meilleur coureur de fond des mammifères : 55 km/h pendant plusieurs kilomètres.', { ...L('Antilocapra americana') }),
  x('cheval-de-przewalski', 'Cheval de Przewalski', 'ongules', 'ongule-endurant', 'Steppe', 'MN', 42, 76, 'Le dernier cheval vraiment sauvage, réintroduit en Mongolie après avoir disparu de la nature.', L('Equus ferus przewalskii')),
  x('mouflon', 'Mouflon', 'ongules', 'ongule-costaud', 'Montagne', 'FR', 40, 72, 'Ancêtre probable du mouton domestique, il vit en Corse.', L('Ovis gmelini')),
  x('oryx', 'Oryx gazelle', 'ongules', 'ongule-endurant', 'Désert', 'NA', 40, 78, 'Ses cornes droites peuvent dépasser 1 m ; il survit des semaines sans boire.', L('Oryx gazella')),
  x('quagga', 'Quagga', 'ongules', 'ongule-endurant', 'Savane', 'ZA', 40, 74, 'Un zèbre rayé seulement à l’avant ; le dernier est mort au zoo d’Amsterdam en 1883.', { ...L('Equus quagga quagga'), ...D(1883) }),
  x('bison-d-europe', 'Bison d’Europe', 'ongules', 'ongule-costaud', 'Forêt de Białowieża', 'PL', 38, 86, 'Sauvé de l’extinction à partir d’une douzaine d’animaux de zoo.', L('Bison bonasus')),
  x('koudou', 'Grand koudou', 'ongules', 'ongule-sprinteur', 'Savane boisée', 'BW', 34, 74, 'Les cornes spiralées du mâle font deux tours et demi.', L('Tragelaphus strepsiceros')),
  x('dik-dik', 'Dik-dik', 'ongules', 'ongule-sprinteur', 'Brousse', 'KE', 32, 60, 'Une antilope naine qui ne dépasse pas 40 cm au garrot.', L('Madoqua')),
  x('saiga', 'Saïga', 'ongules', 'ongule-endurant', 'Steppe', 'KZ', 30, 68, 'Son gros nez filtre la poussière l’été et réchauffe l’air glacé l’hiver.', L('Saiga tatarica')),
  x('bouquetin-des-pyrenees', 'Bouquetin des Pyrénées', 'ongules', 'ongule-costaud', 'Montagne', 'ES', 30, 76, 'Disparu en 2000, il a été la première espèce « ressuscitée » par clonage, en 2003, pour quelques minutes.', { ...L('Capra pyrenaica pyrenaica'), ...D(2000) }),
  x('gerenuk', 'Gérénuk', 'ongules', 'ongule-sprinteur', 'Brousse', 'KE', 28, 66, 'La « gazelle-girafe » se dresse sur ses pattes arrière pour brouter les feuilles hautes.', L('Litocranius walleri')),
  x('bongo', 'Bongo', 'ongules', 'ongule-sprinteur', 'Forêt', 'KE', 26, 72, 'Grande antilope de forêt au pelage roux rayé de blanc.', L('Tragelaphus eurycerus')),

  // ───────────────────────── PETITS MAMMIFÈRES ─────────────────────────
  x('suricate', 'Suricate', 'petits', 'petit-agile', 'Désert du Kalahari', 'BW', 80, 62, 'Une sentinelle monte toujours la garde, debout sur ses pattes arrière.', { ...L('Suricata suricatta'),
  }),
  x('panda-roux', 'Panda roux', 'petits', 'petit-agile', 'Forêt himalayenne', 'NP', 78, 62, 'Le premier animal appelé « panda », bien avant le panda géant ; un faux pouce l’aide à tenir le bambou.', L('Ailurus fulgens')),
  x('paresseux', 'Paresseux à trois doigts', 'petits', 'petit-placide', 'Forêt tropicale', 'CR', 74, 52, 'Si lent que des algues poussent dans son pelage ; il descend de son arbre une fois par semaine.', L('Bradypus')),
  x('raton-laveur', 'Raton laveur', 'petits', 'petit-agile', 'Forêts et villes', 'US', 74, 66, 'Ses pattes avant très sensibles ouvrent les poubelles et même certains loquets.', L('Procyon lotor')),
  x('herisson', 'Hérisson', 'petits', 'petit-teigneux', 'Jardins', 'FR', 72, 56, 'Porte environ 6 000 piquants et se roule en boule au moindre danger.', L('Erinaceus europaeus')),
  x('capybara', 'Capybara', 'petits', 'petit-placide', 'Marais', 'BR', 72, 60, 'Le plus grand rongeur du monde, d’un calme légendaire : les autres animaux s’assoient sur lui.', { ...L('Hydrochoerus hydrochaeris') }),
  x('ecureuil-roux', 'Écureuil roux', 'petits', 'petit-agile', 'Forêt', 'FR', 70, 58, 'Enterre des milliers de noisettes chaque automne ; celles qu’il oublie deviennent des arbres.', L('Sciurus vulgaris')),
  x('lapin', 'Lapin de garenne', 'petits', 'petit-agile', 'Prairie', 'ES', 66, 56, 'Selon une hypothèse, l’Espagne lui doit son nom : « Hispania », la terre des lapins.', L('Oryctolagus cuniculus')),
  x('loutre', 'Loutre d’Europe', 'petits', 'petit-agile', 'Rivières', 'FR', 64, 70, 'Revenue dans de nombreuses rivières françaises après avoir failli disparaître.', L('Lutra lutra')),
  x('castor', 'Castor', 'petits', 'petit-teigneux', 'Rivières', 'CA', 62, 66, 'Bâtisseur de barrages : le plus long, au Canada, mesure 850 m et se voit depuis l’espace.', L('Castor canadensis')),
  x('ratel', 'Ratel', 'petits', 'petit-teigneux', 'Savane', 'ZA', 60, 80, 'Réputé l’animal le plus intrépide du monde : il tient tête aux lions et résiste au venin de cobra.', { ...L('Mellivora capensis'),
  }),
  x('vampire', 'Vampire commun', 'petits', 'petit-nocturne', 'Grottes', 'MX', 60, 66, 'Se nourrit de sang et partage ses repas avec les membres affamés de sa colonie.', L('Desmodus rotundus')),
  x('rat', 'Rat brun', 'petits', 'petit-agile', 'Partout', 'XW', 58, 62, 'Venu d’Asie, il a conquis toutes les villes du monde ; il rit quand on le chatouille.', L('Rattus norvegicus')),
  x('pangolin', 'Pangolin', 'petits', 'petit-placide', 'Forêt', 'CN', 56, 62, 'Le seul mammifère couvert d’écailles, et l’un des plus braconnés au monde.', L('Manis')),
  x('marmotte', 'Marmotte des Alpes', 'petits', 'petit-teigneux', 'Montagne', 'FR', 56, 62, 'Hiberne jusqu’à six mois et siffle pour alerter ses voisines.', L('Marmota marmota')),
  x('blaireau', 'Blaireau', 'petits', 'petit-teigneux', 'Forêt', 'FR', 54, 70, 'Creuse des terriers immenses, occupés par sa famille parfois pendant des siècles.', L('Meles meles')),
  x('fourmilier', 'Grand fourmilier', 'petits', 'petit-placide', 'Savane', 'BR', 54, 70, 'Avale jusqu’à 30 000 fourmis par jour avec une langue de 60 cm.', L('Myrmecophaga tridactyla')),
  x('souris', 'Souris grise', 'petits', 'petit-agile', 'Partout', 'XW', 54, 50, 'Se faufile dans un trou à peine plus large qu’un crayon.', L('Mus musculus')),
  x('glouton', 'Glouton', 'petits', 'petit-teigneux', 'Taïga', 'FI', 52, 78, 'Une force hors norme pour ses 15 kg : il s’attaque parfois à des rennes.', L('Gulo gulo')),
  x('porc-epic', 'Porc-épic', 'petits', 'petit-teigneux', 'Collines', 'IT', 52, 66, 'Ses piquants se détachent au contact, mais il ne peut pas les lancer.', L('Hystrix cristata')),
  x('lievre', 'Lièvre d’Europe', 'petits', 'petit-agile', 'Plaines', 'FR', 50, 64, 'Dépasse 70 km/h et change de direction en un éclair.', { ...L('Lepus europaeus') }),
  x('moufette', 'Mouffette rayée', 'petits', 'petit-teigneux', 'Forêt', 'US', 50, 58, 'Projette un liquide nauséabond à plus de 3 m, avec précision.', L('Mephitis mephitis')),
  x('mangouste', 'Mangouste grise', 'petits', 'petit-teigneux', 'Brousse', 'IN', 48, 70, 'Célèbre pour affronter les cobras grâce à sa vitesse et à une résistance partielle au venin.', L('Urva edwardsii')),
  x('tatou', 'Tatou à neuf bandes', 'petits', 'petit-placide', 'Prairie', 'US', 48, 62, 'Sa carapace est faite de plaques osseuses ; il retient son souffle six minutes.', L('Dasypus novemcinctus')),
  x('rat-taupe-nu', 'Rat-taupe nu', 'petits', 'petit-teigneux', 'Terriers', 'KE', 46, 58, 'Presque insensible à certaines douleurs, il vit plus de 30 ans, un record pour un rongeur.', L('Heterocephalus glaber')),
  x('hermine', 'Hermine', 'petits', 'petit-teigneux', 'Bocage', 'FR', 44, 66, 'Pelage blanc l’hiver, bout de queue toujours noir : l’emblème de la Bretagne.', L('Mustela erminea')),
  x('fossa', 'Fossa', 'petits', 'petit-teigneux', 'Forêt', 'MG', 44, 76, 'Le plus grand prédateur de Madagascar, spécialiste des lémuriens.', L('Cryptoprocta ferox')),
  x('chinchilla', 'Chinchilla', 'petits', 'petit-agile', 'Andes', 'CL', 42, 56, 'Son pelage est l’un des plus denses des mammifères : des dizaines de poils par follicule.', L('Chinchilla')),
  x('belette', 'Belette', 'petits', 'petit-teigneux', 'Prairie', 'FR', 40, 64, 'Le plus petit carnivore du monde : certaines pèsent à peine 50 g.', L('Mustela nivalis')),
  x('taupe', 'Taupe', 'petits', 'petit-nocturne', 'Sous terre', 'FR', 40, 56, 'Presque aveugle, elle creuse des centaines de mètres de galeries et stocke des vers vivants.', L('Talpa europaea')),
  x('chien-de-prairie', 'Chien de prairie', 'petits', 'petit-agile', 'Prairie', 'US', 36, 56, 'Vit dans de véritables « villes » souterraines qui comptaient autrefois des millions d’habitants.', L('Cynomys')),
  x('lemming', 'Lemming', 'petits', 'petit-agile', 'Toundra', 'NO', 34, 52, 'Il ne se suicide pas en masse : cette légende vient d’un documentaire truqué de 1958.', L('Lemmus lemmus')),
  x('pipistrelle', 'Pipistrelle commune', 'petits', 'petit-nocturne', 'Villes et villages', 'FR', 34, 60, 'La plus petite chauve-souris de France, 5 g, avale des milliers de moustiques par nuit.', L('Pipistrellus pipistrellus')),
  x('loir', 'Loir', 'petits', 'petit-nocturne', 'Forêt', 'FR', 30, 54, 'Hiberne jusqu’à sept mois : d’où l’expression « dormir comme un loir ».', L('Glis glis')),
  x('polatouche', 'Polatouche', 'petits', 'petit-nocturne', 'Forêt boréale', 'FI', 30, 60, 'L’écureuil volant plane d’arbre en arbre sur plus de 50 m grâce à une membrane.', L('Pteromys volans')),
  x('pika', 'Pika d’Amérique', 'petits', 'petit-agile', 'Éboulis de montagne', 'US', 26, 54, 'Cousin du lapin, il fait sécher de l’herbe au soleil tout l’été pour se constituer des meules de foin pour l’hiver.', L('Ochotona princeps')),
  x('melomys', 'Mélomys de Bramble Cay', 'petits', 'petit-nocturne', 'Îlot corallien', 'AU', 46, 50, 'La montée de la mer et les tempêtes ont détruit la végétation de son unique îlot : c’est le premier mammifère éteint à cause du réchauffement climatique.', { ...L('Melomys rubicola'), ...D(2009) }),

  // ───────────────────────── MARSUPIAUX & CIE ─────────────────────────
  x('kangourou', 'Kangourou roux', 'marsupiaux', 'marsu-sauteur', 'Bush', 'AU', 87, 82, 'Le plus grand marsupial fait des bonds de 8 m et ne sait pas reculer.', { ...L('Osphranter rufus'),
  }),
  x('koala', 'Koala', 'marsupiaux', 'marsu-placide', 'Forêt d’eucalyptus', 'AU', 86, 52, 'Dort jusqu’à 20 heures par jour : les feuilles d’eucalyptus apportent très peu d’énergie.', { ...L('Phascolarctos cinereus'),
  }),
  x('ornithorynque', 'Ornithorynque', 'marsupiaux', 'marsu-chasseur', 'Rivières', 'AU', 74, 62, 'Un mammifère qui pond des œufs, avec un bec de canard et un éperon venimeux chez le mâle.', L('Ornithorhynchus anatinus')),
  x('diable-de-tasmanie', 'Diable de Tasmanie', 'marsupiaux', 'marsu-chasseur', 'Tasmanie', 'AU', 68, 76, 'Le plus puissant des marsupiaux carnivores : il broie les os avec ses mâchoires.', L('Sarcophilus harrisii')),
  x('quokka', 'Quokka', 'marsupiaux', 'marsu-placide', 'Île Rottnest', 'AU', 64, 52, 'Surnommé « l’animal le plus heureux du monde » pour son air souriant.', { ...L('Setonix brachyurus') }),
  x('thylacine', 'Thylacine', 'marsupiaux', 'marsu-chasseur', 'Tasmanie', 'AU', 62, 82, 'Le « tigre de Tasmanie » ; le dernier connu est mort au zoo de Hobart en 1936.', { ...L('Thylacinus cynocephalus'), ...D(1936),
  }),
  x('wombat', 'Wombat', 'marsupiaux', 'marsu-placide', 'Bush', 'AU', 62, 66, 'Le seul animal connu qui fait des crottes en forme de cube.', L('Vombatus ursinus')),
  x('wallaby', 'Wallaby de Bennett', 'marsupiaux', 'marsu-sauteur', 'Forêt', 'AU', 52, 70, 'Cousin plus petit du kangourou ; une colonie vit en liberté dans la forêt de Rambouillet.', L('Notamacropus rufogriseus')),
  x('echidne', 'Échidné', 'marsupiaux', 'marsu-placide', 'Bush', 'AU', 50, 60, 'Un mammifère à piquants qui pond des œufs, comme l’ornithorynque.', L('Tachyglossus aculeatus')),
  x('opossum', 'Opossum de Virginie', 'marsupiaux', 'marsu-placide', 'Forêt', 'US', 48, 60, 'Le seul marsupial d’Amérique du Nord fait le mort pendant des heures quand il est menacé.', L('Didelphis virginiana')),
  x('phalanger-volant', 'Phalanger volant', 'marsupiaux', 'marsu-sauteur', 'Forêt', 'AU', 40, 60, 'Plane jusqu’à 50 m entre les arbres grâce à une membrane.', L('Petaurus breviceps')),
  x('numbat', 'Numbat', 'marsupiaux', 'marsu-chasseur', 'Forêt d’eucalyptus', 'AU', 30, 62, 'Mange environ 20 000 termites par jour.', L('Myrmecobius fasciatus')),
  x('dendrolague', 'Dendrolague', 'marsupiaux', 'marsu-sauteur', 'Forêt tropicale', 'PG', 28, 64, 'Un kangourou qui vit dans les arbres de Nouvelle-Guinée.', L('Dendrolagus')),
  x('bilby', 'Grand bilby', 'marsupiaux', 'marsu-placide', 'Désert', 'AU', 26, 56, 'En Australie, ce marsupial aux grandes oreilles remplace le lapin de Pâques.', L('Macrotis lagotis')),
  x('quoll', 'Quoll tacheté', 'marsupiaux', 'marsu-chasseur', 'Forêt', 'AU', 24, 70, 'Le plus grand marsupial carnivore du continent australien, tacheté de blanc.', L('Dasyurus maculatus')),

  // ───────────────────────── MAMMIFÈRES MARINS ─────────────────────────
  x('orque', 'Orque', 'marins', 'marin-chasseur', 'Océans', 'NO', 93, 96, 'Super-prédateur des mers : ses techniques de chasse se transmettent de mère en fille.', { ...L('Orcinus orca'), ...P('1993', 'Keiko, la vedette du film « Sauvez Willy », relâchée en Islande.'),
  }),
  x('dauphin', 'Grand dauphin', 'marins', 'marin-chasseur', 'Océans', 'XO', 93, 84, 'Chaque dauphin a son propre sifflement, comme un prénom, que les autres reconnaissent.', { ...L('Tursiops truncatus'), ...P('2005', 'Winter, la dauphine à la queue prothétique, héroïne du film « L’Incroyable Histoire de Winter ».'),
  }),
  x('baleine-bleue', 'Baleine bleue', 'marins', 'marin-geant', 'Océans', 'XO', 92, 88, 'Le plus grand animal ayant jamais vécu : jusqu’à 30 m et plus de 150 tonnes.', { ...L('Balaenoptera musculus'),
  }),
  x('cachalot', 'Cachalot', 'marins', 'marin-geant', 'Haute mer', 'XO', 82, 92, 'Le plus grand prédateur à dents : il plonge à plus de 2 000 m pour chasser le calmar géant.', { ...L('Physeter macrocephalus'),
  }),
  x('baleine-a-bosse', 'Baleine à bosse', 'marins', 'marin-geant', 'Océans', 'AU', 82, 86, 'Ses chants peuvent durer plus de 20 minutes et changent d’une année à l’autre.', { ...L('Megaptera novaeangliae'), ...P('1991', 'Migaloo, la baleine à bosse toute blanche observée chaque hiver le long de l’Australie.') }),
  x('loutre-de-mer', 'Loutre de mer', 'marins', 'marin-pinnipede', 'Côtes du Pacifique', 'US', 80, 62, 'Dort en tenant la patte de ses voisines pour ne pas dériver, et casse les coquillages avec des pierres.', { ...L('Enhydra lutris'),
  }),
  x('narval', 'Narval', 'marins', 'marin-chasseur', 'Arctique', 'GL', 74, 80, 'Sa « corne » est une dent de plus de 2 m ; elle aurait inspiré la légende de la licorne.', L('Monodon monoceros')),
  x('morse', 'Morse', 'marins', 'marin-pinnipede', 'Banquise', 'NO', 72, 84, 'Se sert de ses défenses pour se hisser sur la glace.', L('Odobenus rosmarus')),
  x('phoque', 'Phoque veau-marin', 'marins', 'marin-pinnipede', 'Côtes', 'FR', 72, 68, 'La baie de Somme abrite la plus grande colonie de phoques veaux-marins de France.', L('Phoca vitulina')),
  x('beluga', 'Béluga', 'marins', 'marin-chasseur', 'Arctique', 'CA', 70, 76, 'Surnommé le « canari des mers » pour ses nombreux sifflements.', L('Delphinapterus leucas')),
  x('otarie', 'Otarie de Californie', 'marins', 'marin-pinnipede', 'Côtes du Pacifique', 'US', 66, 72, 'Contrairement au phoque, elle marche sur ses nageoires quand elle est à terre.', L('Zalophus californianus')),
  x('lamantin', 'Lamantin', 'marins', 'marin-pinnipede', 'Lagunes de Floride', 'US', 62, 58, 'Les marins le prenaient parfois pour une sirène.', L('Trichechus manatus')),
  x('elephant-de-mer', 'Éléphant de mer', 'marins', 'marin-pinnipede', 'Côtes australes', 'AR', 54, 86, 'Le plus grand des phoques : un mâle peut dépasser 4 tonnes.', L('Mirounga leonina')),
  x('leopard-de-mer', 'Léopard de mer', 'marins', 'marin-chasseur', 'Antarctique', 'AQ', 52, 86, 'Prédateur des manchots, c’est le seul phoque qui chasse régulièrement d’autres phoques.', L('Hydrurga leptonyx')),
  x('dauphin-rose', 'Dauphin de l’Amazone', 'marins', 'marin-chasseur', 'Amazone', 'BR', 50, 72, 'Le plus grand dauphin d’eau douce ; il devient rose en vieillissant.', L('Inia geoffrensis')),
  x('dugong', 'Dugong', 'marins', 'marin-pinnipede', 'Herbiers marins', 'AU', 48, 58, 'Broute les herbiers sous-marins comme une vache des mers.', L('Dugong dugon')),
  x('phoque-du-groenland', 'Phoque du Groenland', 'marins', 'marin-pinnipede', 'Banquise', 'CA', 46, 66, 'Ses bébés naissent avec un pelage blanc qui les camoufle sur la glace.', L('Pagophilus groenlandicus')),
  x('rorqual-commun', 'Rorqual commun', 'marins', 'marin-geant', 'Haute mer', 'XO', 40, 88, 'Le deuxième plus grand animal du monde, jusqu’à 25 m, surnommé le « lévrier des mers » : il nage à 40 km/h.', L('Balaenoptera physalus')),
  x('marsouin', 'Marsouin commun', 'marins', 'marin-chasseur', 'Côtes', 'NL', 38, 70, 'Le plus petit cétacé des côtes européennes, souvent observé en Manche et en mer du Nord.', L('Phocoena phocoena')),
  x('baleine-boreale', 'Baleine boréale', 'marins', 'marin-geant', 'Arctique', 'GL', 36, 88, 'Peut vivre plus de 200 ans, le record des mammifères.', L('Balaena mysticetus')),
  x('dauphin-de-commerson', 'Dauphin de Commerson', 'marins', 'marin-chasseur', 'Côtes de Patagonie', 'AR', 30, 60, 'Noir et blanc comme une petite orque, il ne mesure que 1,5 m et nage en bondissant près des côtes de Patagonie.', L('Cephalorhynchus commersonii')),

  // ───────────────────────── REQUINS & RAIES ─────────────────────────
  x('requin-blanc', 'Grand requin blanc', 'requins', 'requin-predateur', 'Océans', 'ZA', 95, 94, 'Environ 300 dents en plusieurs rangées, et des capteurs qui sentent les champs électriques de ses proies.', { ...L('Carcharodon carcharias'), ...P('2013', 'Deep Blue, l’un des plus grands requins blancs jamais filmés : plus de 6 m.'),
  }),
  x('requin-marteau', 'Grand requin-marteau', 'requins', 'requin-curieux', 'Récifs', 'EC', 82, 86, 'Sa tête en marteau écarte ses yeux et lui offre une vision presque à 360°.', L('Sphyrna mokarran')),
  x('requin-baleine', 'Requin-baleine', 'requins', 'requin-curieux', 'Mers chaudes', 'PH', 82, 80, 'Le plus grand poisson du monde, jusqu’à 18 m, ne mange que du plancton.', { ...L('Rhincodon typus'),
  }),
  x('raie-manta', 'Raie manta', 'requins', 'requin-curieux', 'Haute mer', 'MX', 74, 74, 'Jusqu’à 7 m d’envergure, et le plus gros cerveau des poissons.', L('Mobula birostris')),
  x('requin-tigre', 'Requin-tigre', 'requins', 'requin-predateur', 'Mers chaudes', 'XO', 74, 88, 'La « poubelle des mers » : on a trouvé de tout dans son estomac, jusqu’à des plaques d’immatriculation.', L('Galeocerdo cuvier')),
  x('requin-mako', 'Requin-mako', 'requins', 'requin-rapide', 'Haute mer', 'XO', 62, 84, 'Le requin le plus rapide : il dépasserait 70 km/h et saute hors de l’eau.', { ...L('Isurus oxyrinchus') }),
  x('requin-bouledogue', 'Requin-bouledogue', 'requins', 'requin-predateur', 'Fleuves et côtes', 'ZA', 60, 86, 'Remonte les fleuves en eau douce, parfois à des milliers de kilomètres de la mer.', L('Carcharhinus leucas')),
  x('poisson-scie', 'Poisson-scie', 'requins', 'requin-curieux', 'Estuaires', 'AU', 54, 70, 'C’est une raie, pas un requin : son rostre denté détecte et tranche ses proies.', L('Pristis')),
  x('pastenague', 'Pastenague', 'requins', 'requin-curieux', 'Fonds sableux', 'FR', 50, 64, 'Se cache dans le sable, avec un aiguillon venimeux sur la queue.', L('Dasyatis pastinaca')),
  x('requin-citron', 'Requin-citron', 'requins', 'requin-curieux', 'Mangroves', 'US', 46, 76, 'Sa peau jaunâtre le camoufle sur les fonds de sable ; ses petits grandissent à l’abri des mangroves.', L('Negaprion brevirostris')),
  x('requin-oceanique', 'Requin océanique', 'requins', 'requin-predateur', 'Haute mer', 'XO', 44, 70, 'Ses longues nageoires arrondies, à pointe blanche, le rendent reconnaissable en pleine mer.', L('Carcharhinus longimanus')),
  x('requin-pelerin', 'Requin pèlerin', 'requins', 'requin-curieux', 'Côtes de Bretagne', 'FR', 40, 70, 'Le deuxième plus grand poisson du monde, jusqu’à 10 m, observé l’été au large de la Bretagne.', L('Cetorhinus maximus')),
  x('peau-bleue', 'Peau bleue', 'requins', 'requin-rapide', 'Haute mer', 'XO', 34, 76, 'Grand voyageur, il traverse l’Atlantique au gré des courants.', L('Prionace glauca')),
  x('requin-a-pointes-noires', 'Requin à pointes noires', 'requins', 'requin-rapide', 'Lagons', 'FJ', 30, 72, 'Patrouille dans les lagons, l’aileron noir hors de l’eau.', L('Carcharhinus melanopterus')),
  x('requin-nourrice', 'Requin-nourrice', 'requins', 'requin-curieux', 'Récifs', 'BR', 28, 66, 'Paisible, il passe ses journées posé au fond, sous les coraux.', L('Ginglymostoma cirratum')),
  x('torpille', 'Torpille marbrée', 'requins', 'requin-curieux', 'Fonds sableux', 'FR', 26, 62, 'Une raie qui assomme ses proies avec des décharges électriques.', L('Torpedo marmorata')),
  x('petite-roussette', 'Petite roussette', 'requins', 'requin-curieux', 'Côtes', 'FR', 24, 58, 'Le petit requin des côtes françaises pond des œufs en forme de bourse.', L('Scyliorhinus canicula')),

  // ───────────────────────── POISSONS ─────────────────────────
  x('poisson-clown', 'Poisson-clown', 'poissons', 'poisson-etrange', 'Récif corallien', 'AU', 84, 56, 'Vit à l’abri des anémones ; tous naissent mâles, et le plus grand du groupe devient femelle.', { ...L('Amphiprion ocellaris'),
  }),
  x('piranha', 'Piranha', 'poissons', 'poisson-coriace', 'Amazone', 'BR', 78, 70, 'Ses dents triangulaires coupent comme des rasoirs, mais il se nourrit souvent de restes.', { ...L('Pygocentrus nattereri'),
  }),
  x('hippocampe', 'Hippocampe', 'poissons', 'poisson-etrange', 'Herbiers', 'FR', 74, 52, 'C’est le mâle qui porte les œufs et donne naissance aux petits.', L('Hippocampus')),
  x('poisson-lune', 'Poisson-lune', 'poissons', 'poisson-etrange', 'Haute mer', 'XO', 70, 60, 'Le plus lourd des poissons osseux, plus de 2 tonnes ; une femelle pond des centaines de millions d’œufs.', L('Mola mola')),
  x('saumon', 'Saumon atlantique', 'poissons', 'poisson-coriace', 'Rivières et mer', 'NO', 70, 72, 'Remonte la rivière où il est né, en sautant les cascades.', { ...L('Salmo salar') }),
  x('espadon', 'Espadon', 'poissons', 'poisson-rapide', 'Haute mer', 'XO', 66, 84, 'Réchauffe ses yeux et son cerveau pour chasser dans les eaux froides.', L('Xiphias gladius')),
  x('fugu', 'Fugu', 'poissons', 'poisson-etrange', 'Mers chaudes', 'JP', 60, 56, 'Se gonfle comme un ballon ; sa tétrodotoxine est l’un des poisons les plus violents.', L('Takifugu rubripes')),
  x('silure', 'Silure glane', 'poissons', 'poisson-coriace', 'Fleuves', 'FR', 58, 80, 'Le plus grand poisson d’eau douce d’Europe : plus de 2,5 m.', L('Silurus glanis')),
  x('carpe-koi', 'Carpe koï', 'poissons', 'poisson-coriace', 'Bassins', 'JP', 56, 52, 'Sélectionnée au Japon pour ses couleurs, elle peut vivre plus d’un demi-siècle.', L('Cyprinus')),
  x('thon-rouge', 'Thon rouge', 'poissons', 'poisson-rapide', 'Haute mer', 'ES', 54, 88, 'Dépasse 70 km/h, traverse l’Atlantique et peut peser plus de 600 kg.', L('Thunnus thynnus')),
  x('voilier', 'Voilier', 'poissons', 'poisson-rapide', 'Haute mer', 'XO', 52, 88, 'Souvent présenté comme le poisson le plus rapide du monde, à 110 km/h ; les mesures scientifiques donnent plutôt des pointes d’environ 35 km/h.', { ...L('Istiophorus platypterus') }),
  x('baudroie', 'Baudroie abyssale', 'poissons', 'poisson-etrange', 'Abysses', 'XO', 52, 62, 'Agite un leurre lumineux au-dessus de sa bouche pour attirer ses proies dans le noir.', L('Melanocetus johnsonii')),
  x('gymnote', 'Gymnote', 'poissons', 'poisson-coriace', 'Amazone', 'BR', 52, 74, 'L’« anguille électrique » produit des décharges de plus de 800 volts.', L('Electrophorus electricus')),
  x('coelacanthe', 'Cœlacanthe', 'poissons', 'poisson-etrange', 'Grandes profondeurs', 'ZA', 50, 68, 'Fossile vivant : on le croyait disparu depuis 66 millions d’années, jusqu’en 1938.', L('Latimeria chalumnae')),
  x('brochet', 'Brochet', 'poissons', 'poisson-coriace', 'Lacs et rivières', 'FR', 46, 74, 'Le « requin d’eau douce » chasse à l’affût dans les herbiers.', L('Esox lucius')),
  x('anguille', 'Anguille européenne', 'poissons', 'poisson-etrange', 'Rivières et mer', 'FR', 44, 66, 'Naît dans la mer des Sargasses et traverse l’Atlantique pour rejoindre nos rivières.', L('Anguilla anguilla')),
  x('chirurgien-bleu', 'Chirurgien bleu', 'poissons', 'poisson-etrange', 'Récif corallien', 'AU', 44, 52, 'Doit son nom à l’épine tranchante comme un scalpel près de sa queue.', L('Paracanthurus hepatus')),
  x('exocet', 'Poisson volant', 'poissons', 'poisson-rapide', 'Mers chaudes', 'XO', 42, 64, 'Plane au-dessus de l’eau sur des dizaines de mètres grâce à ses grandes nageoires.', L('Exocoetidae')),
  x('barracuda', 'Grand barracuda', 'poissons', 'poisson-rapide', 'Récifs', 'CU', 40, 76, 'Attaque par surprise, en une accélération fulgurante.', L('Sphyraena barracuda')),
  x('poisson-perroquet', 'Poisson-perroquet', 'poissons', 'poisson-etrange', 'Récif corallien', 'AU', 40, 56, 'Broute le corail et rejette du sable blanc : il fabrique les plages des tropiques.', L('Scaridae')),
  x('poisson-pierre', 'Poisson-pierre', 'poissons', 'poisson-etrange', 'Récif corallien', 'AU', 38, 66, 'Le poisson le plus venimeux du monde, camouflé en caillou.', L('Synanceia verrucosa')),
  x('poisson-archer', 'Poisson-archer', 'poissons', 'poisson-etrange', 'Mangroves', 'TH', 36, 62, 'Abat les insectes posés sur les feuilles en leur crachant un jet d’eau.', L('Toxotes')),
  x('esturgeon', 'Esturgeon européen', 'poissons', 'poisson-coriace', 'Estuaire de la Gironde', 'FR', 34, 72, 'Ses œufs donnent le caviar ; il peut vivre plus de 100 ans.', L('Acipenser sturio')),
  x('cyprinodon-de-catarina', 'Cyprinodon de Catarina', 'poissons', 'poisson-etrange', 'Source', 'MX', 32, 46, 'Minuscule poisson d’une seule source du Mexique ; le dernier mâle, élevé en aquarium, est mort en 2014.', { ...L('Megupsilon aporus'), ...D(2014) }),

  // ───────────────────────── RAPACES ─────────────────────────
  x('aigle-royal', 'Aigle royal', 'rapaces', 'rapace-aigle', 'Montagne', 'MX', 91, 92, 'Fond sur ses proies à près de 300 km/h ; il figure sur le drapeau du Mexique.', { ...L('Aquila chrysaetos'),
  }),
  x('faucon-pelerin', 'Faucon pèlerin', 'rapaces', 'rapace-faucon', 'Falaises et cathédrales', 'FR', 84, 90, 'L’animal le plus rapide du monde : plus de 380 km/h en piqué.', { ...L('Falco peregrinus'),
  }),
  x('pygargue', 'Pygargue à tête blanche', 'rapaces', 'rapace-aigle', 'Lacs et côtes', 'US', 84, 88, 'Emblème des États-Unis ; son nid peut peser plus d’une tonne.', L('Haliaeetus leucocephalus')),
  x('harfang', 'Harfang des neiges', 'rapaces', 'rapace-nocturne', 'Toundra', 'CA', 78, 80, 'La grande chouette blanche de la toundra, qui chasse aussi en plein jour.', L('Bubo scandiacus')),
  x('grand-duc', 'Grand-duc d’Europe', 'rapaces', 'rapace-nocturne', 'Falaises', 'FR', 72, 84, 'Le plus grand rapace nocturne d’Europe : près de 1,80 m d’envergure.', L('Bubo bubo')),
  x('condor', 'Condor des Andes', 'rapaces', 'rapace-planeur', 'Andes', 'PE', 70, 80, 'L’un des plus grands oiseaux volants : plus de 3 m d’envergure.', L('Vultur gryphus')),
  x('harpie', 'Harpie féroce', 'rapaces', 'rapace-aigle', 'Forêt amazonienne', 'BR', 68, 92, 'Ses serres sont plus longues que les griffes d’un grizzly ; elle chasse singes et paresseux.', L('Harpia harpyja')),
  x('effraie', 'Effraie des clochers', 'rapaces', 'rapace-nocturne', 'Granges et clochers', 'FR', 66, 74, 'Le disque de son visage dirige les sons vers ses oreilles : elle chasse dans le noir complet.', L('Tyto alba')),
  x('vautour-fauve', 'Vautour fauve', 'rapaces', 'rapace-planeur', 'Montagne', 'ES', 60, 72, 'Plane des heures sans un battement d’ailes et nettoie la nature des carcasses.', L('Gyps fulvus')),
  x('balbuzard', 'Balbuzard pêcheur', 'rapaces', 'rapace-aigle', 'Lacs et côtes', 'FR', 52, 80, 'Plonge pattes en avant pour attraper des poissons, qu’il porte tête vers l’avant.', L('Pandion haliaetus')),
  x('buse', 'Buse variable', 'rapaces', 'rapace-planeur', 'Campagne', 'FR', 50, 70, 'Le rapace le plus commun de France, souvent perché sur les piquets au bord des routes.', L('Buteo buteo')),
  x('crecerelle', 'Faucon crécerelle', 'rapaces', 'rapace-faucon', 'Champs', 'FR', 48, 74, 'Fait du « vol sur place » au-dessus des champs pour repérer les campagnols.', L('Falco tinnunculus')),
  x('milan-royal', 'Milan royal', 'rapaces', 'rapace-planeur', 'Campagne', 'FR', 46, 72, 'Reconnaissable à sa longue queue fourchue.', L('Milvus milvus')),
  x('serpentaire', 'Serpentaire', 'rapaces', 'rapace-aigle', 'Savane', 'SD', 46, 78, 'Tue les serpents à coups de pattes ; il figure sur les armoiries du Soudan.', L('Sagittarius serpentarius')),
  x('gypaete', 'Gypaète barbu', 'rapaces', 'rapace-planeur', 'Haute montagne', 'FR', 44, 80, 'Se nourrit d’os, qu’il lâche de très haut pour les briser.', L('Gypaetus barbatus')),
  x('cheveche', 'Chevêche d’Athéna', 'rapaces', 'rapace-nocturne', 'Vergers', 'GR', 38, 68, 'Symbole d’Athéna et de la sagesse, elle figure sur la pièce grecque d’un euro.', L('Athene noctua')),
  x('pithecophage', 'Pithécophage des Philippines', 'rapaces', 'rapace-aigle', 'Forêt tropicale', 'PH', 34, 90, 'Oiseau national des Philippines, l’un des plus grands aigles du monde.', L('Pithecophaga jefferyi')),
  x('autour', 'Autour des palombes', 'rapaces', 'rapace-faucon', 'Forêt', 'DE', 30, 80, 'Chasseur des forêts, il slalome entre les arbres à grande vitesse.', L('Accipiter gentilis')),
  x('circaete', 'Circaète Jean-le-Blanc', 'rapaces', 'rapace-aigle', 'Garrigue', 'FR', 24, 74, 'Spécialiste des serpents, qu’il avale en entier.', L('Circaetus gallicus')),

  // ───────────────────────── OISEAUX ─────────────────────────
  x('manchot-empereur', 'Manchot empereur', 'oiseaux', 'oiseau-voyageur', 'Antarctique', 'AQ', 85, 78, 'Le mâle couve l’œuf sur ses pattes pendant deux mois d’hiver polaire, sans manger.', { ...L('Aptenodytes forsteri'),
  }),
  x('autruche', 'Autruche', 'oiseaux', 'oiseau-coureur', 'Savane', 'KE', 80, 80, 'Le plus grand oiseau du monde court à 70 km/h et pond des œufs de 1,5 kg.', { ...L('Struthio camelus'),
  }),
  x('flamant-rose', 'Flamant rose', 'oiseaux', 'oiseau-paradeur', 'Camargue', 'FR', 80, 58, 'Sa couleur rose vient des petits crustacés et des algues qu’il mange.', L('Phoenicopterus roseus')),
  x('ara', 'Ara macao', 'oiseaux', 'oiseau-malin', 'Forêt tropicale', 'BR', 78, 62, 'Son bec puissant casse les noix les plus dures, et il peut vivre plus de 50 ans.', { ...L('Ara macao') }),
  x('colibri', 'Colibri', 'oiseaux', 'oiseau-paradeur', 'Forêt tropicale', 'EC', 76, 60, 'Ses ailes battent jusqu’à 80 fois par seconde : il peut voler en arrière.', { ...L('Trochilidae') }),
  x('corbeau', 'Grand corbeau', 'oiseaux', 'oiseau-malin', 'Falaises et villes', 'GB-ENG', 74, 74, 'Reconnaît les visages et résout des énigmes ; six corbeaux gardent la tour de Londres.', { ...L('Corvus corax'),
  }),
  x('paon', 'Paon bleu', 'oiseaux', 'oiseau-paradeur', 'Forêt', 'IN', 74, 56, 'Oiseau national de l’Inde ; sa traîne compte plus de 150 plumes ocellées.', { ...L('Pavo cristatus'),
  }),
  x('toucan', 'Toucan toco', 'oiseaux', 'oiseau-paradeur', 'Forêt tropicale', 'BR', 72, 58, 'Son bec énorme est creux et léger, et lui sert de radiateur.', L('Ramphastos toco')),
  x('kiwi', 'Kiwi', 'oiseaux', 'oiseau-coureur', 'Forêt', 'NZ', 68, 58, 'Pond l’œuf le plus gros du monde par rapport à sa taille : environ 20 % du poids de la femelle.', L('Apteryx')),
  x('albatros', 'Albatros hurleur', 'oiseaux', 'oiseau-voyageur', 'Océans austraux', 'NZ', 66, 80, 'La plus grande envergure des oiseaux, jusqu’à 3,5 m : il peut faire le tour de la Terre.', L('Diomedea exulans')),
  x('cygne', 'Cygne tuberculé', 'oiseaux', 'oiseau-paradeur', 'Lacs', 'GB-ENG', 66, 66, 'Au Royaume-Uni, les cygnes sauvages sans marque appartiennent au souverain.', L('Cygnus olor')),
  x('pelican', 'Pélican blanc', 'oiseaux', 'oiseau-voyageur', 'Lagunes', 'RO', 64, 66, 'Sa poche sous le bec peut contenir une dizaine de litres d’eau.', L('Pelecanus onocrotalus')),
  x('cigogne', 'Cigogne blanche', 'oiseaux', 'oiseau-voyageur', 'Villages', 'FR', 64, 74, 'Emblème de l’Alsace, elle migre jusqu’en Afrique chaque hiver.', L('Ciconia ciconia')),
  x('macareux', 'Macareux moine', 'oiseaux', 'oiseau-voyageur', 'Falaises marines', 'IS', 62, 62, 'Rapporte plus de dix petits poissons en travers du bec en un seul voyage.', L('Fratercula arctica')),
  x('casoar', 'Casoar à casque', 'oiseaux', 'oiseau-coureur', 'Forêt tropicale', 'AU', 60, 84, 'Souvent présenté comme l’oiseau le plus dangereux du monde : ses griffes font 12 cm.', L('Casuarius casuarius')),
  x('hirondelle', 'Hirondelle rustique', 'oiseaux', 'oiseau-voyageur', 'Campagne', 'FR', 54, 62, 'Parcourt plus de 10 000 km pour passer l’hiver en Afrique.', L('Hirundo rustica')),
  x('pie', 'Pie bavarde', 'oiseaux', 'oiseau-malin', 'Campagne et villes', 'FR', 52, 66, 'L’un des rares animaux qui se reconnaissent dans un miroir.', L('Pica pica')),
  x('rougegorge', 'Rougegorge', 'oiseaux', 'oiseau-paradeur', 'Jardins', 'FR', 52, 52, 'Chante même la nuit en ville et défend farouchement son territoire.', L('Erithacus rubecula')),
  x('emeu', 'Émeu', 'oiseaux', 'oiseau-coureur', 'Bush', 'AU', 52, 76, 'En 1932, l’Australie a envoyé l’armée contre les émeus… et a perdu cette « guerre ».', L('Dromaius novaehollandiae')),
  x('moineau', 'Moineau domestique', 'oiseaux', 'oiseau-malin', 'Partout', 'XW', 50, 50, 'Vit près des humains sur tous les continents sauf l’Antarctique.', L('Passer domesticus')),
  x('paradisier', 'Paradisier', 'oiseaux', 'oiseau-paradeur', 'Forêt tropicale', 'PG', 50, 56, 'Les mâles exécutent des danses spectaculaires pour séduire les femelles.', L('Paradisaeidae')),
  x('martin-pecheur', 'Martin-pêcheur', 'oiseaux', 'oiseau-paradeur', 'Rivières', 'FR', 50, 66, 'Son bec a inspiré le nez du train à grande vitesse japonais Shinkansen.', L('Alcedo atthis')),
  x('kea', 'Kéa', 'oiseaux', 'oiseau-malin', 'Montagnes', 'NZ', 44, 60, 'Le seul perroquet des montagnes, connu pour démonter les voitures.', L('Nestor notabilis')),
  x('quetzal', 'Quetzal resplendissant', 'oiseaux', 'oiseau-paradeur', 'Forêt de nuages', 'GT', 44, 58, 'Oiseau national du Guatemala, qui a donné son nom à la monnaie du pays.', L('Pharomachrus mocinno')),
  x('pic-vert', 'Pic vert', 'oiseaux', 'oiseau-malin', 'Forêt et parcs', 'FR', 42, 62, 'Sa très longue langue s’enroule autour de son crâne.', L('Picus viridis')),
  x('sterne-arctique', 'Sterne arctique', 'oiseaux', 'oiseau-voyageur', 'D’un pôle à l’autre', 'IS', 42, 76, 'Le record de migration : environ 70 000 km par an, d’un pôle à l’autre.', { ...L('Sterna paradisaea') }),
  x('martinet', 'Martinet noir', 'oiseaux', 'oiseau-voyageur', 'Ciel des villes', 'FR', 40, 70, 'Peut rester en vol dix mois sans se poser.', L('Apus apus')),
  x('calao', 'Calao bicorne', 'oiseaux', 'oiseau-paradeur', 'Forêt', 'IN', 40, 62, 'La femelle s’emmure dans un arbre creux pendant la couvaison, nourrie par le mâle.', L('Buceros bicornis')),
  x('grue', 'Grue cendrée', 'oiseaux', 'oiseau-voyageur', 'Marais', 'FR', 40, 72, 'Des dizaines de milliers font étape chaque automne au lac du Der.', L('Grus grus')),
  x('paruline-de-bachman', 'Paruline de Bachman', 'oiseaux', 'oiseau-voyageur', 'Marais boisés', 'US', 38, 52, 'Petit oiseau migrateur qui hivernait à Cuba ; les États-Unis l’ont déclarée éteinte en 2023.', { ...L('Vermivora bachmanii'), ...D() }),
  x('canard-des-mariannes', 'Canard des Mariannes', 'oiseaux', 'oiseau-voyageur', 'Marais', 'MP', 36, 56, 'Les derniers ont été capturés pour tenter de sauver l’espèce ; le dernier est mort en captivité en 1981.', { ...L('Anas oustaleti'), ...D(1981) }),
  x('menure', 'Ménure superbe', 'oiseaux', 'oiseau-malin', 'Forêt', 'AU', 34, 60, 'Imite tous les sons, jusqu’aux appareils photo et aux tronçonneuses.', L('Menura novaehollandiae')),

  // ───────────────────────── REPTILES ─────────────────────────
  x('crocodile-du-nil', 'Crocodile du Nil', 'reptiles', 'reptile-mastodonte', 'Fleuves', 'EG', 90, 94, 'Sa mâchoire se referme avec l’une des morsures les plus puissantes du règne animal.', { ...L('Crocodylus niloticus'),
  }),
  x('dragon-de-komodo', 'Dragon de Komodo', 'reptiles', 'reptile-mastodonte', 'Îles de la Sonde', 'ID', 84, 88, 'Le plus grand lézard du monde, jusqu’à 3 m ; sa morsure contient du venin.', { ...L('Varanus komodoensis'),
  }),
  x('cobra-royal', 'Cobra royal', 'reptiles', 'reptile-venimeux', 'Forêt', 'IN', 83, 84, 'Le plus long serpent venimeux du monde, jusqu’à 5,5 m ; il se dresse à hauteur d’homme.', { ...L('Ophiophagus hannah'),
  }),
  x('anaconda', 'Anaconda vert', 'reptiles', 'reptile-mastodonte', 'Marais d’Amazonie', 'BR', 80, 86, 'Le serpent le plus lourd du monde, plus de 200 kg ; il étouffe ses proies.', { ...L('Eunectes murinus'),
  }),
  x('tortue-geante', 'Tortue géante des Seychelles', 'reptiles', 'reptile-tortue', 'Îles', 'SC', 76, 70, 'Elle peut vivre bien plus de 150 ans.', { ...L('Aldabrachelys gigantea'), ...P('1832', 'Jonathan, éclos vers 1832, le plus vieil animal terrestre connu, à Sainte-Hélène.'),
  }),
  x('cameleon', 'Caméléon panthère', 'reptiles', 'reptile-lezard', 'Forêt', 'MG', 76, 60, 'Change de couleur pour communiquer ; ses yeux bougent indépendamment l’un de l’autre.', { ...L('Furcifer pardalis'),
  }),
  x('tortue-luth', 'Tortue luth', 'reptiles', 'reptile-tortue', 'Haute mer', 'FR', 72, 80, 'La plus grande tortue du monde, jusqu’à 900 kg ; elle plonge à plus de 1 000 m.', L('Dermochelys coriacea')),
  x('alligator', 'Alligator d’Amérique', 'reptiles', 'reptile-mastodonte', 'Marais de Floride', 'US', 72, 88, 'Survit au gel en se laissant prendre dans la glace, le museau dehors pour respirer.', L('Alligator mississippiensis')),
  x('crocodile-marin', 'Crocodile marin', 'reptiles', 'reptile-mastodonte', 'Estuaires', 'AU', 70, 96, 'Le plus grand reptile vivant, plus de 6 m et une tonne ; il nage en pleine mer.', { ...L('Crocodylus porosus') }),
  x('mamba-noir', 'Mamba noir', 'reptiles', 'reptile-venimeux', 'Savane', 'ZA', 66, 84, 'L’un des serpents les plus rapides, jusqu’à 20 km/h ; l’intérieur de sa bouche est noir.', L('Dendroaspis polylepis')),
  x('iguane-marin', 'Iguane marin', 'reptiles', 'reptile-lezard', 'Galápagos', 'EC', 60, 66, 'Le seul lézard au monde qui se nourrit en plongeant dans la mer.', L('Amblyrhynchus cristatus')),
  x('python-reticule', 'Python réticulé', 'reptiles', 'reptile-mastodonte', 'Forêt tropicale', 'ID', 60, 82, 'Le plus long serpent du monde : plus de 7 m.', L('Malayopython reticulatus')),
  x('crotale', 'Crotale diamantin', 'reptiles', 'reptile-venimeux', 'Pinèdes', 'US', 60, 80, 'Agite la sonnette de sa queue pour avertir avant de mordre.', L('Crotalus adamanteus')),
  x('gecko', 'Gecko tokay', 'reptiles', 'reptile-lezard', 'Forêt et maisons', 'TH', 58, 58, 'Des millions de poils microscopiques sous ses doigts lui permettent de marcher au plafond.', L('Gekko gecko')),
  x('tortue-d-hermann', 'Tortue d’Hermann', 'reptiles', 'reptile-tortue', 'Maquis', 'FR', 52, 56, 'La seule tortue terrestre sauvage de France, dans le Var et en Corse.', L('Testudo hermanni')),
  x('basilic', 'Basilic', 'reptiles', 'reptile-lezard', 'Rivières', 'CR', 52, 62, 'Surnommé « lézard Jésus-Christ » : il court sur l’eau.', L('Basiliscus basiliscus')),
  x('vipere-aspic', 'Vipère aspic', 'reptiles', 'reptile-venimeux', 'Coteaux', 'FR', 50, 66, 'Reconnaissable à sa pupille verticale, elle mord rarement et préfère fuir.', L('Vipera aspis')),
  x('gavial', 'Gavial du Gange', 'reptiles', 'reptile-mastodonte', 'Fleuves', 'NP', 48, 80, 'Son long museau fin est taillé pour attraper des poissons.', L('Gavialis gangeticus')),
  x('taipan', 'Taïpan du désert', 'reptiles', 'reptile-venimeux', 'Désert', 'AU', 46, 80, 'Le serpent terrestre au venin le plus puissant, pourtant très discret.', L('Oxyuranus microlepidotus')),
  x('tortue-alligator', 'Tortue alligator', 'reptiles', 'reptile-tortue', 'Rivières', 'US', 44, 74, 'Attire les poissons avec un leurre en forme de ver sur sa langue.', L('Macrochelys temminckii')),
  x('heloderme', 'Monstre de Gila', 'reptiles', 'reptile-venimeux', 'Désert', 'US', 42, 68, 'L’un des rares lézards venimeux ; un médicament contre le diabète vient de sa salive.', L('Heloderma suspectum')),
  x('tuatara', 'Tuatara', 'reptiles', 'reptile-lezard', 'Îles', 'NZ', 40, 62, 'Dernier survivant d’un groupe de reptiles apparu avec les dinosaures.', L('Sphenodon punctatus')),
  x('tortue-de-pinta', 'Tortue de Pinta', 'reptiles', 'reptile-tortue', 'Galápagos', 'EC', 40, 68, 'Son dernier représentant, Lonesome George, est mort en 2012.', { ...L('Chelonoidis abingdonii'), ...D(2012), nick: 'Lonesome George' }),
  x('scinque-de-christmas', 'Scinque de l’île Christmas', 'reptiles', 'reptile-lezard', 'Forêt', 'AU', 24, 50, 'Le dernier individu connu, surnommé Gump, est mort en captivité en 2014.', { ...L('Emoia nativitatis'), ...D(2014), nick: 'Gump' }),
  x('moloch', 'Diable cornu', 'reptiles', 'reptile-lezard', 'Désert', 'AU', 36, 58, 'Ses écailles guident l’eau de la rosée jusqu’à sa bouche.', L('Moloch horridus')),
  x('lezard-vert', 'Lézard vert', 'reptiles', 'reptile-lezard', 'Haies et talus', 'FR', 34, 58, 'Au printemps, le mâle prend une gorge bleu vif.', L('Lacerta bilineata')),
  x('couleuvre', 'Couleuvre à collier', 'reptiles', 'reptile-lezard', 'Mares', 'FR', 30, 56, 'Inoffensive, elle fait la morte en cas de danger.', L('Natrix helvetica')),

  // ───────────────────────── AMPHIBIENS ─────────────────────────
  x('axolotl', 'Axolotl', 'amphibiens', 'amphibien-etrange', 'Lacs de Mexico', 'MX', 82, 48, 'Reste toute sa vie à l’état de larve et régénère ses pattes, son cœur et une partie de son cerveau.', { ...L('Ambystoma mexicanum'),
  }),
  x('phyllobate', 'Phyllobate terrible', 'amphibiens', 'amphibien-toxique', 'Forêt tropicale', 'CO', 74, 58, 'Une seule de ces petites grenouilles dorées contient de quoi tuer dix humains.', { ...L('Phyllobates terribilis'),
  }),
  x('rainette-aux-yeux-rouges', 'Rainette aux yeux rouges', 'amphibiens', 'amphibien-sauteur', 'Forêt tropicale', 'CR', 70, 56, 'Ouvre brusquement ses yeux rouges pour surprendre les prédateurs.', L('Agalychnis callidryas')),
  x('salamandre', 'Salamandre tachetée', 'amphibiens', 'amphibien-toxique', 'Forêt humide', 'FR', 60, 52, 'Au Moyen Âge, on la croyait capable de vivre dans le feu.', L('Salamandra salamandra')),
  x('crapaud-buffle', 'Crapaud buffle', 'amphibiens', 'amphibien-toxique', 'Partout en Australie', 'AU', 56, 60, 'Introduit en Australie en 1935 contre des scarabées, il est devenu une invasion géante.', L('Rhinella marina')),
  x('salamandre-geante', 'Salamandre géante de Chine', 'amphibiens', 'amphibien-etrange', 'Rivières de montagne', 'CN', 52, 70, 'Le plus grand amphibien du monde : jusqu’à 1,8 m.', L('Andrias davidianus')),
  x('grenouille-verte', 'Grenouille verte', 'amphibiens', 'amphibien-sauteur', 'Mares', 'FR', 50, 54, 'Ses coassements animent les mares les soirs de printemps.', L('Pelophylax')),
  x('grenouille-goliath', 'Grenouille goliath', 'amphibiens', 'amphibien-sauteur', 'Rivières', 'CM', 48, 66, 'La plus grande grenouille du monde : plus de 3 kg.', L('Conraua goliath')),
  x('rainette-verte', 'Rainette verte', 'amphibiens', 'amphibien-sauteur', 'Haies et roseaux', 'FR', 46, 52, 'Grimpe aux arbres grâce aux ventouses de ses doigts.', L('Hyla arborea')),
  x('ouaouaron', 'Ouaouaron', 'amphibiens', 'amphibien-sauteur', 'Étangs', 'US', 44, 62, 'La « grenouille-taureau » saute près de dix fois la longueur de son corps.', L('Lithobates catesbeianus')),
  x('crapaud-commun', 'Crapaud commun', 'amphibiens', 'amphibien-toxique', 'Jardins et forêts', 'FR', 40, 54, 'Revient chaque printemps pondre dans la mare où il est né.', L('Bufo bufo')),
  x('grenouille-de-verre', 'Grenouille de verre', 'amphibiens', 'amphibien-sauteur', 'Forêt tropicale', 'EC', 40, 50, 'Sa peau transparente laisse voir son cœur battre.', L('Centrolenidae')),
  x('crapaud-dore', 'Crapaud doré', 'amphibiens', 'amphibien-toxique', 'Monteverde', 'CR', 38, 52, 'Vu pour la dernière fois en 1989 dans la forêt de nuages de Monteverde.', { ...L('Incilius periglenes'), ...D(1989) }),
  x('rainette-de-rabb', 'Rainette de Rabb', 'amphibiens', 'amphibien-sauteur', 'Canopée', 'PA', 38, 58, 'Elle planait d’arbre en arbre ; le dernier individu connu, surnommé Toughie, est mort en 2016.', { ...L('Ecnomiohyla rabborum'), ...D(2016), nick: 'Toughie' }),
  x('triton-crete', 'Triton crêté', 'amphibiens', 'amphibien-etrange', 'Mares', 'FR', 36, 52, 'Au printemps, le mâle arbore une crête dentelée.', L('Triturus cristatus')),
  x('protee', 'Protée anguillard', 'amphibiens', 'amphibien-etrange', 'Grottes', 'SI', 30, 56, 'Aveugle, il vit dans les grottes et peut rester des années sans manger.', L('Proteus anguinus')),
  x('rhacophore', 'Grenouille volante', 'amphibiens', 'amphibien-sauteur', 'Forêt tropicale', 'MY', 26, 56, 'Plane d’arbre en arbre grâce à ses grandes pattes palmées.', L('Rhacophorus nigropalmatus')),
  x('cecilie', 'Cécilie', 'amphibiens', 'amphibien-etrange', 'Sous terre', 'CM', 22, 50, 'Un amphibien sans pattes qui ressemble à un ver géant.', L('Gymnophiona')),

  // ───────────────────────── INSECTES & ARAIGNÉES ─────────────────────────
  x('abeille', 'Abeille domestique', 'insectes', 'insecte-colonie', 'Ruches et prairies', 'FR', 83, 66, 'Une colonie visite des millions de fleurs pour faire son miel ; les abeilles communiquent en dansant.', { ...L('Apis mellifera'),
  }),
  x('fourmi', 'Fourmi', 'insectes', 'insecte-colonie', 'Partout', 'XW', 80, 62, 'Porte des charges bien plus lourdes qu’elle ; certaines colonies comptent des millions d’ouvrières.', { ...L('Formicidae'),
  }),
  x('mante-religieuse', 'Mante religieuse', 'insectes', 'insecte-guerrier', 'Prairies', 'FR', 78, 66, 'Tourne la tête à 180° et attrape ses proies en un éclair avec ses pattes ravisseuses.', { ...L('Mantis religiosa'),
  }),
  x('monarque', 'Monarque', 'insectes', 'insecte-voltigeur', 'Prairies', 'MX', 74, 56, 'Migre sur des milliers de kilomètres, du Canada aux forêts du Mexique.', { ...L('Danaus plexippus') }),
  x('mygale', 'Mygale à genoux rouges', 'insectes', 'arachnide', 'Désert', 'MX', 74, 62, 'Peut vivre plus de 25 ans ; elle projette des poils urticants pour se défendre.', L('Brachypelma hamorii')),
  x('scorpion', 'Scorpion empereur', 'insectes', 'arachnide', 'Forêt tropicale', 'GH', 74, 70, 'Comme tous les scorpions, il brille d’un bleu-vert fluorescent sous la lumière ultraviolette.', L('Pandinus imperator')),
  x('coccinelle', 'Coccinelle à sept points', 'insectes', 'insecte-guerrier', 'Jardins', 'FR', 72, 48, 'Elle dévore des milliers de pucerons au cours de sa vie : l’alliée des jardiniers.', L('Coccinella septempunctata')),
  x('veuve-noire', 'Veuve noire', 'insectes', 'arachnide', 'Recoins sombres', 'US', 70, 62, 'Son venin est l’un des plus puissants des araignées ; la femelle mange parfois le mâle.', L('Latrodectus mactans')),
  x('moustique', 'Moustique', 'insectes', 'insecte-voltigeur', 'Partout', 'XW', 66, 54, 'L’animal le plus mortel pour l’homme, par les maladies qu’il transmet.', L('Culicidae')),
  x('dynaste-hercule', 'Scarabée Hercule', 'insectes', 'insecte-guerrier', 'Forêt tropicale', 'FR', 64, 72, 'L’un des plus grands coléoptères du monde, jusqu’à 17 cm cornes comprises, en Guadeloupe et en Martinique.', { ...L('Dynastes hercules') }),
  x('lucane', 'Lucane cerf-volant', 'insectes', 'insecte-guerrier', 'Forêt de chênes', 'FR', 62, 64, 'Le plus grand coléoptère d’Europe ; ses « bois » sont des mandibules.', L('Lucanus cervus')),
  x('libellule', 'Libellule', 'insectes', 'insecte-voltigeur', 'Étangs', 'FR', 62, 60, 'Une chasseuse redoutable : plus de 90 % de ses attaques réussissent.', L('Anax imperator')),
  x('luciole', 'Luciole', 'insectes', 'insecte-voltigeur', 'Prairies humides', 'JP', 60, 46, 'Produit sa lumière par une réaction chimique, sans chaleur.', L('Lampyridae')),
  x('cigale', 'Cigale', 'insectes', 'insecte-voltigeur', 'Provence', 'FR', 54, 50, 'Son chant symbolise l’été en Provence ; ses larves vivent des années sous terre.', L('Cicadidae')),
  x('frelon', 'Frelon européen', 'insectes', 'insecte-guerrier', 'Forêt', 'FR', 54, 66, 'La plus grande guêpe d’Europe, active même la nuit.', L('Vespa crabro')),
  x('frelon-geant', 'Frelon géant', 'insectes', 'insecte-guerrier', 'Forêt', 'JP', 52, 74, 'La plus grande guêpe du monde : environ 5 cm.', L('Vespa mandarinia')),
  x('phasme', 'Phasme', 'insectes', 'insecte-voltigeur', 'Forêt tropicale', 'MY', 52, 50, 'Imite si bien une brindille qu’il se balance comme une branche dans le vent.', L('Phasmatodea')),
  x('criquet-pelerin', 'Criquet pèlerin', 'insectes', 'insecte-colonie', 'Déserts', 'EG', 50, 60, 'Ses essaims peuvent compter des milliards d’individus.', L('Schistocerca gregaria')),
  x('termite', 'Termite', 'insectes', 'insecte-colonie', 'Savane', 'AU', 50, 56, 'Bâtit des termitières de plusieurs mètres, naturellement ventilées.', L('Isoptera')),
  x('bourdon', 'Bourdon terrestre', 'insectes', 'insecte-colonie', 'Prairies', 'FR', 50, 54, 'Vole même par temps froid en faisant vibrer ses muscles pour se réchauffer.', L('Bombus terrestris')),
  x('morpho', 'Morpho bleu', 'insectes', 'insecte-voltigeur', 'Forêt tropicale', 'BR', 48, 50, 'Le bleu de ses ailes n’est pas un pigment : c’est la lumière qui joue sur leurs écailles.', L('Morpho')),
  x('araignee-paon', 'Araignée-paon', 'insectes', 'arachnide', 'Bush', 'AU', 46, 54, 'Le mâle déploie un éventail coloré et danse pour séduire la femelle.', L('Maratus volans')),
  x('bousier', 'Bousier', 'insectes', 'insecte-guerrier', 'Savane', 'ZA', 46, 58, 'S’oriente grâce à la Voie lactée pour rouler sa boule de bouse en ligne droite.', L('Scarabaeinae')),
  x('guepe', 'Guêpe commune', 'insectes', 'insecte-colonie', 'Jardins', 'FR', 46, 56, 'Fabrique son nid en papier en mâchant du bois.', L('Vespula vulgaris')),
  x('paraponera', 'Fourmi balle de fusil', 'insectes', 'insecte-guerrier', 'Forêt tropicale', 'BR', 44, 62, 'Sa piqûre est réputée la plus douloureuse de tous les insectes.', L('Paraponera clavata')),
  x('puce', 'Puce', 'insectes', 'insecte-guerrier', 'Partout', 'XW', 40, 52, 'Saute plus de cent fois la longueur de son corps.', L('Siphonaptera')),
  x('epeire', 'Épeire diadème', 'insectes', 'arachnide', 'Jardins', 'FR', 38, 52, 'Tisse une nouvelle toile presque chaque jour et recycle l’ancienne en la mangeant.', L('Araneus diadematus')),
  x('mille-pattes', 'Mille-pattes', 'insectes', 'insecte-guerrier', 'Sous les feuilles', 'XW', 36, 48, 'Aucun n’avait mille pattes, jusqu’à la découverte en 2021 d’une espèce australienne qui en a 1 306.', L('Diplopoda')),
  x('goliath', 'Scarabée goliath', 'insectes', 'insecte-guerrier', 'Forêt tropicale', 'CM', 34, 64, 'L’un des insectes les plus lourds du monde : sa larve peut atteindre 100 g.', L('Goliathus')),

  // ───────────────────────── INVERTÉBRÉS MARINS ─────────────────────────
  x('pieuvre', 'Pieuvre', 'invertebres', 'cephalopode', 'Fonds rocheux', 'XO', 84, 68, 'Trois cœurs, du sang bleu et des neurones jusque dans ses huit bras.', { ...L('Octopus vulgaris'), ...P('2010', 'Paul, le poulpe d’Oberhausen qui a prédit huit résultats sur huit au Mondial 2010.'),
  }),
  x('meduse', 'Méduse', 'invertebres', 'invertebre-etrange', 'Océans', 'XO', 76, 52, 'Sans cerveau ni cœur, les méduses dérivent dans les océans depuis plus de 500 millions d’années.', L('Medusozoa')),
  x('etoile-de-mer', 'Étoile de mer', 'invertebres', 'invertebre-etrange', 'Rochers', 'FR', 72, 46, 'Fait repousser un bras perdu ; chez certaines espèces, un bras peut redonner un animal entier.', L('Asteroidea')),
  x('crevette-mante', 'Crevette-mante', 'invertebres', 'crustace', 'Récif corallien', 'AU', 66, 76, 'Son coup de massue est si rapide qu’il fait bouillir l’eau et brise les vitres d’aquarium.', { ...L('Odontodactylus scyllarus'),
  }),
  x('tardigrade', 'Tardigrade', 'invertebres', 'invertebre-etrange', 'Partout, jusque dans l’espace', 'XW', 64, 60, 'Survit au vide spatial, au gel et à la chaleur extrême en se desséchant.', { ...L('Tardigrada'),
  }),
  x('seiche', 'Seiche', 'invertebres', 'cephalopode', 'Côtes', 'FR', 62, 62, 'Change de couleur en une fraction de seconde pour hypnotiser ses proies.', L('Sepia officinalis')),
  x('homard', 'Homard européen', 'invertebres', 'crustace', 'Fonds rocheux', 'FR', 60, 66, 'Peut vivre plus de 50 ans et grandit toute sa vie.', L('Homarus gammarus')),
  x('corail', 'Corail', 'invertebres', 'invertebre-etrange', 'Récif corallien', 'AU', 60, 40, 'Un animal bâtisseur : la Grande Barrière de corail se voit depuis l’espace.', L('Anthozoa')),
  x('crabe-de-cocotier', 'Crabe de cocotier', 'invertebres', 'crustace', 'Îles tropicales', 'AU', 58, 72, 'Le plus grand arthropode terrestre : il ouvre les noix de coco avec ses pinces.', L('Birgus latro')),
  x('poulpe-a-anneaux-bleus', 'Poulpe à anneaux bleus', 'invertebres', 'cephalopode', 'Récifs', 'AU', 58, 62, 'Pas plus gros qu’une balle de golf, mais son venin peut tuer un humain.', L('Hapalochlaena')),
  x('nautile', 'Nautile', 'invertebres', 'cephalopode', 'Récifs profonds', 'PH', 52, 54, 'Un fossile vivant à coquille spiralée, presque inchangé depuis des millions d’années.', L('Nautilus pompilius')),
  x('crabe-royal', 'Crabe royal', 'invertebres', 'crustace', 'Mer de Barents', 'NO', 50, 68, 'Ses pattes peuvent dépasser 1,5 m d’envergure.', L('Paralithodes camtschaticus')),
  x('physalie', 'Galère portugaise', 'invertebres', 'invertebre-etrange', 'Haute mer', 'XO', 50, 60, 'Ce n’est pas une méduse, mais une colonie d’organismes qui vivent ensemble.', L('Physalia physalis')),
  x('bernard-l-ermite', 'Bernard-l’ermite', 'invertebres', 'crustace', 'Plages', 'FR', 50, 48, 'Emprunte des coquilles vides et déménage quand il grandit.', L('Paguroidea')),
  x('poulpe-dumbo', 'Poulpe dumbo', 'invertebres', 'cephalopode', 'Abysses', 'XO', 46, 48, 'Vit à des milliers de mètres de profondeur et nage avec des nageoires en forme d’oreilles.', L('Grimpoteuthis')),
  x('oursin', 'Oursin', 'invertebres', 'invertebre-etrange', 'Rochers', 'FR', 44, 48, 'Marche sur ses épines ; sa bouche s’appelle la « lanterne d’Aristote ».', L('Echinoidea')),
  x('limule', 'Limule', 'invertebres', 'crustace', 'Plages', 'US', 40, 56, 'Son sang bleu sert à vérifier la sécurité des vaccins et des médicaments.', L('Limulus polyphemus')),
  x('krill', 'Krill antarctique', 'invertebres', 'crustace', 'Océan Austral', 'AQ', 38, 44, 'Sa masse totale est l’une des plus importantes de la planète : c’est le repas des baleines.', L('Euphausia superba')),
  x('isopode-geant', 'Isopode géant', 'invertebres', 'crustace', 'Abysses', 'XO', 36, 56, 'Un cloporte des abysses de 40 cm, capable de jeûner pendant des années.', L('Bathynomus giganteus')),
  x('anemone', 'Anémone de mer', 'invertebres', 'invertebre-etrange', 'Rochers', 'FR', 34, 40, 'Fixée sur son rocher, elle capture ses proies avec ses tentacules urticants.', L('Actiniaria')),

  // ───────────────────────── FERME & COMPAGNIE ─────────────────────────
  // races de chien : une seule espèce (Canis familiaris), des centaines de races façonnées par l'élevage
  x('berger-allemand', 'Berger allemand', 'ferme', 'ferme-compagnon', 'Police et secours', 'DE', 80, 82, 'Chien policier, de secours et guide d’aveugle : il apprend vite et adore travailler avec l’humain.', { ...C, ...P('1918', 'Rintintin, chiot sauvé d’un village bombardé en France en 1918, devenu une star du cinéma à Hollywood.') }),
  x('labrador', 'Labrador retriever', 'ferme', 'ferme-compagnon', 'Maison', 'CA', 82, 74, 'Ses pattes palmées et sa grosse queue en gouvernail en font un excellent nageur : il vient de Terre-Neuve, au Canada.', C),
  x('husky', 'Husky de Sibérie', 'ferme', 'ferme-trait', 'Neige', 'RU', 80, 80, 'Tire des traîneaux sur des centaines de kilomètres par grand froid ; ses yeux sont souvent bleus, parfois un de chaque couleur.', { ...C, ...P('1925', 'Balto, qui mena le dernier relais de la course du sérum contre la diphtérie jusqu’à Nome, en Alaska.') }),
  x('akita', 'Akita inu', 'ferme', 'ferme-compagnon', 'Montagnes du Japon', 'JP', 66, 76, 'Monument naturel du Japon : on offre une statuette d’akita à la naissance d’un enfant pour lui souhaiter santé et bonheur.', { ...C, ...P('1925', 'Hachikō, qui attendit son maître à la gare de Shibuya chaque jour pendant près de dix ans après sa mort.') }),
  x('saint-bernard', 'Saint-bernard', 'ferme', 'ferme-trait', 'Cols des Alpes', 'CH', 72, 74, 'Élevé par les moines de l’hospice du col du Grand-Saint-Bernard pour retrouver les voyageurs perdus dans la neige.', { ...C, ...P('1800', 'Barry, qui sauva plus de 40 personnes dans les Alpes ; il est exposé au musée d’histoire naturelle de Berne.') }),
  x('border-collie', 'Border collie', 'ferme', 'ferme-trait', 'Pâturages', 'GB', 62, 78, 'Chien de berger réputé le plus doué pour apprendre : il mène un troupeau de moutons d’un simple coup d’œil.', { ...C, ...P('2011', 'Chaser, la border collie qui connaissait le nom de plus de 1 000 jouets différents.') }),
  x('chihuahua', 'Chihuahua', 'ferme', 'ferme-compagnon', 'Maison', 'MX', 74, 52, 'La plus petite race de chien du monde : souvent moins de 3 kg. Elle porte le nom d’un État du Mexique.', C),
  x('dalmatien', 'Dalmatien', 'ferme', 'ferme-compagnon', 'Maison', 'HR', 74, 70, 'Les chiots naissent tout blancs : leurs taches n’apparaissent qu’au bout de deux semaines.', C),
  x('caniche', 'Caniche', 'ferme', 'ferme-compagnon', 'Maison', 'FR', 70, 66, 'Avant d’être un chien de salon, c’était un chien d’eau : sa coupe célèbre gardait au chaud ses articulations en nageant.', C),
  x('beagle', 'Beagle', 'ferme', 'ferme-compagnon', 'Campagne', 'GB', 68, 68, 'Son flair est si fin qu’il travaille dans les aéroports pour repérer la viande et les fruits cachés dans les bagages.', C),
  x('greyhound', 'Lévrier greyhound', 'ferme', 'ferme-compagnon', 'Cynodromes', 'GB', 60, 80, 'Le chien le plus rapide : il atteint 70 km/h en quelques foulées, mais adore dormir le reste de la journée.', C),
  x('bouvier-bernois', 'Bouvier bernois', 'ferme', 'ferme-trait', 'Fermes suisses', 'CH', 58, 72, 'Chien de ferme suisse qui tirait de petites charrettes de lait et de fromage jusqu’au marché.', C),
  x('chat', 'Chat', 'ferme', 'ferme-compagnon', 'Maison', 'EG', 89, 72, 'Domestiqué il y a près de 10 000 ans, il dort environ 15 heures par jour.', { ...L('Felis catus'), ...P('1963', 'Félicette, la chatte française partie dans l’espace.'),
  }),
  x('cheval', 'Cheval', 'ferme', 'ferme-trait', 'Prés', 'FR', 88, 86, 'Peut dormir debout grâce à un mécanisme qui bloque ses articulations.', { ...L('Equus caballus'), ...P('1988', 'Jappeloup, champion olympique de saut d’obstacles à Séoul avec Pierre Durand.'),
  }),
  x('vache', 'Vache', 'ferme', 'ferme-trait', 'Prairie', 'FR', 76, 62, 'Son estomac a quatre compartiments ; une laitière peut donner plus de 30 litres de lait par jour.', L('Bos taurus')),
  x('cochon', 'Cochon', 'ferme', 'ferme-basse-cour', 'Ferme', 'FR', 74, 62, 'Très intelligent, il se roule dans la boue pour se rafraîchir car il transpire très peu.', { ...L('Sus domesticus') }),
  x('mouton', 'Mouton', 'ferme', 'ferme-basse-cour', 'Pâturages', 'NZ', 70, 56, 'En Nouvelle-Zélande, il y a plusieurs moutons pour chaque habitant.', { ...L('Ovis aries'), ...P('1996', 'Dolly, le premier mammifère cloné à partir d’une cellule adulte, en Écosse.') }),
  x('poule', 'Poule', 'ferme', 'ferme-basse-cour', 'Poulailler', 'FR', 70, 48, 'Descendante des dinosaures : ses protéines ressemblent à celles retrouvées sur un fossile de T. rex.', L('Gallus gallus domesticus')),
  x('chevre', 'Chèvre', 'ferme', 'ferme-basse-cour', 'Montagne et ferme', 'FR', 66, 60, 'Au Maroc, elle grimpe jusque dans les arganiers pour en manger les fruits.', { ...L('Capra hircus') }),
  x('poisson-rouge', 'Poisson rouge', 'ferme', 'ferme-compagnon', 'Bocal et bassin', 'CN', 66, 38, 'Sa mémoire dépasse largement trois secondes : il retient des choses pendant des mois.', L('Carassius auratus')),
  x('ane', 'Âne', 'ferme', 'ferme-trait', 'Prés', 'FR', 64, 66, 'Plus prudent qu’entêté : il refuse d’avancer quand il sent un danger.', L('Equus asinus')),
  x('hamster', 'Hamster doré', 'ferme', 'ferme-compagnon', 'Cage et champs', 'SY', 64, 44, 'La plupart des hamsters dorés de compagnie descendent de quelques animaux capturés en Syrie en 1930.', L('Mesocricetus auratus')),
  x('cochon-d-inde', 'Cochon d’Inde', 'ferme', 'ferme-compagnon', 'Maison', 'PE', 62, 42, 'Domestiqué dans les Andes il y a des milliers d’années ; il fait des petits bonds de joie.', L('Cavia porcellus')),
  x('alpaga', 'Alpaga', 'ferme', 'ferme-basse-cour', 'Andes', 'PE', 60, 56, 'Élevé pour sa laine, plus chaude et plus légère que celle du mouton.', L('Vicugna pacos')),
  x('canard', 'Canard colvert', 'ferme', 'ferme-basse-cour', 'Mares', 'FR', 60, 56, 'Ancêtre de presque tous les canards domestiques ; il peut dormir un œil ouvert.', L('Anas platyrhynchos')),
  x('pigeon', 'Pigeon biset', 'ferme', 'ferme-compagnon', 'Villes', 'XW', 56, 62, 'Retrouve son chemin sur des centaines de kilomètres ; il a porté des messages pendant les guerres.', { ...L('Columba livia') }),
  x('perruche', 'Perruche ondulée', 'ferme', 'ferme-compagnon', 'Volière', 'AU', 52, 48, 'Elle vient d’Australie, où elle vit en immenses volées vertes.', L('Melopsittacus undulatus')),
  x('oie', 'Oie', 'ferme', 'ferme-basse-cour', 'Ferme', 'FR', 50, 56, 'Selon la légende, les oies du Capitole auraient sauvé Rome d’une attaque surprise.', L('Anser anser domesticus')),
  x('dindon', 'Dindon', 'ferme', 'ferme-basse-cour', 'Ferme', 'MX', 50, 54, 'Domestiqué par les peuples du Mexique bien avant l’arrivée des Européens.', L('Meleagris gallopavo')),
  x('furet', 'Furet', 'ferme', 'ferme-compagnon', 'Maison', 'FR', 46, 58, 'Utilisé depuis l’Antiquité pour chasser le lapin dans les terriers.', L('Mustela furo')),
  x('buffle-d-eau', 'Buffle domestique', 'ferme', 'ferme-trait', 'Rizières', 'IN', 40, 76, 'En Inde, près de la moitié du lait vient de lui.', L('Bubalus bubalis')),
  x('escargot', 'Escargot de Bourgogne', 'ferme', 'ferme-basse-cour', 'Jardins', 'FR', 38, 30, 'Quand il fait trop sec, il peut dormir des mois dans sa coquille.', L('Helix pomatia')),
  x('ver-a-soie', 'Ver à soie', 'ferme', 'ferme-basse-cour', 'Mûriers', 'CN', 36, 40, 'Sa chenille produit un fil de soie qui peut mesurer plus d’un kilomètre.', L('Bombyx mori')),
];

// Icônes ajoutées en octobre 2026, à la place des créatures préhistoriques : des espèces ou sous-espèces disparues
// depuis 1800, chassées, braconnées ou privées de leur milieu. Quand il n'existe pas de photo de l'animal lui-même,
// la carte montre un animal vivant de la même espèce (comme pour le rhinocéros noir de l'Ouest). Dans l'album, elles
// sont numérotées à la fin de leur famille.
const RECENT_ICONS: Athlete[] = [
  x('lion-de-l-atlas', 'Lion de l’Atlas', 'felins', 'felin-puissant', 'Monts Atlas', 'MA', 92, 96, 'Le lion d’Afrique du Nord, à la crinière sombre, que les Romains faisaient combattre dans les arènes ; le dernier lion sauvage connu a été abattu au Maroc en 1942.', { ...L('Panthera leo leo'), ...D(1942) }),
  x('loup-du-japon', 'Loup du Japon', 'canides', 'canide-meute', 'Honshū', 'JP', 62, 74, 'Le plus petit des loups, vénéré comme le gardien des récoltes ; le dernier connu a été tué en 1905 dans la préfecture de Nara.', { ...L('Canis lupus hodophilax'), ...D(1905) }),
  x('rhinoceros-de-java-du-vietnam', 'Rhinocéros de Java du Vietnam', 'geants', 'geant-colosse', 'Cát Tiên', 'VN', 50, 86, 'Le dernier, une femelle, a été tué par des braconniers en 2010 pour sa corne. Il ne reste qu’environ 80 rhinocéros de Java, tous sur l’île de Java.', { ...L('Rhinoceros sondaicus annamiticus'), ...D(2010) }),
  x('bison-du-caucase', 'Bison du Caucase', 'ongules', 'ongule-costaud', 'Caucase', 'RU', 50, 86, 'Les trois derniers bisons sauvages du Caucase ont été tués par des braconniers en 1927 ; ses gènes survivent chez certains bisons d’Europe.', { ...L('Bison bonasus caucasicus'), ...D(1927) }),
  x('bubale', 'Bubale', 'ongules', 'ongule-sprinteur', 'Maghreb', 'MA', 36, 74, 'Cette antilope d’Afrique du Nord, peinte par les Égyptiens, a été massacrée par troupeaux entiers ; la dernière connue a été abattue au Maroc en 1925.', { ...L('Alcelaphus buselaphus buselaphus'), ...D(1925) }),
  x('wapiti-de-l-est', 'Wapiti de l’Est', 'ongules', 'ongule-costaud', 'Appalaches', 'US', 42, 82, 'Il peuplait les forêts de l’est de l’Amérique du Nord ; le dernier a été abattu en Pennsylvanie en 1877.', { ...L('Cervus canadensis canadensis'), ...D(1877) }),
  x('caribou-de-dawson', 'Caribou de Dawson', 'ongules', 'ongule-endurant', 'Haida Gwaii', 'CA', 34, 70, 'Un petit caribou de l’archipel Haida Gwaii, au Canada ; les derniers ont été vus en 1908.', { ...L('Rangifer tarandus dawsoni'), ...D(1908) }),
  x('loutre-du-japon', 'Loutre du Japon', 'petits', 'petit-agile', 'Rivières', 'JP', 46, 68, 'Vue pour la dernière fois en 1979 sur l’île de Shikoku ; le Japon l’a déclarée éteinte en 2012.', { ...L('Lutra lutra whiteleyi'), ...D(1979) }),
  x('conure-de-caroline', 'Conure de Caroline', 'oiseaux', 'oiseau-malin', 'Forêts', 'US', 64, 52, 'Le seul perroquet des États-Unis ; le dernier, Incas, est mort en 1918 au zoo de Cincinnati, dans la cage où était morte Martha, la dernière tourte voyageuse.', { ...L('Conuropsis carolinensis'), ...D(1918), nick: 'Incas' }),
  x('tetras-des-bruyeres', 'Tétras des bruyères', 'oiseaux', 'oiseau-paradeur', 'Landes', 'US', 38, 50, 'Ce tétras de la Nouvelle-Angleterre a fini sur une seule île, Martha’s Vineyard ; le dernier, Booming Ben, a été vu en 1932.', { ...L('Tympanuchus cupido cupido'), ...D(1932), nick: 'Booming Ben' }),
  x('autruche-d-arabie', 'Autruche d’Arabie', 'oiseaux', 'oiseau-coureur', 'Désert', 'SA', 50, 74, 'Les fusils et les voitures ont eu raison d’elle : l’une des dernières a été abattue et mangée par des ouvriers d’un oléoduc vers 1941.', { ...L('Struthio camelus syriacus'), ...D(1941) }),
  x('emeu-de-king-island', 'Émeu de King Island', 'oiseaux', 'oiseau-coureur', 'King Island', 'AU', 40, 60, 'Un émeu nain de 87 cm, sombre, de l’île King au sud de l’Australie ; les deux derniers sont morts en captivité à Paris en 1822.', { ...L('Dromaius novaehollandiae minor'), ...D(1822) }),
];

// ───────────────────────── SÉRIE 2 · MEXIQUE ─────────────────────────
// Sortie le 1er novembre 2026. Les animaux du Mexique : des espèces nouvelles, et des « versions Mexique » d'espèces
// déjà dans la Série 1 (axolotl, jaguar, monarque…), avec d'autres anecdotes. Identifiants préfixés « mx- » pour
// les reprises. Le drapeau est celui du Mexique pour toute la série.

/** Une carte de la Série 2. */
const mx = (athlete: Athlete): Athlete => ({ ...athlete, serie: 2 });

const MEXIQUE: Athlete[] = [
  // félins
  x('mx-jaguar', 'Jaguar', 'felins', 'felin-puissant', 'Jungle du Yucatán', 'MX', 86, 92, 'Le plus grand félin des Amériques. Pour les Mayas, il régnait sur la nuit et le monde souterrain, et leurs rois portaient sa peau.', { ...L('Panthera onca'), ...P('2011', 'El Jefe, photographié en 2011 dans les montagnes de l’Arizona, le seul jaguar sauvage connu alors aux États-Unis ; il a été revu en 2021 dans le Sonora, au Mexique.') }),
  x('mx-margay', 'Margay', 'felins', 'felin-agile', 'Forêt tropicale', 'MX', 30, 68, 'Le plus acrobate des félins : il peut rester suspendu à une branche par une seule patte arrière.', L('Leopardus wiedii')),
  // canidés
  x('mx-coyote', 'Coyote', 'canides', 'canide-ruse', 'Déserts et plaines', 'MX', 66, 78, 'Son nom vient du nahuatl « coyotl », la langue des Aztèques ; leur dieu de la musique et de la fête s’appelait Huehuecóyotl, le « vieux coyote ».', L('Canis latrans')),
  x('loup-du-mexique', 'Loup du Mexique', 'canides', 'canide-meute', 'Montagnes de la Sierra Madre', 'MX', 58, 76, 'Le plus petit loup d’Amérique. Tous ceux qui vivent aujourd’hui descendent de sept loups capturés pour un élevage, quand l’espèce avait disparu de la nature.', L('Canis lupus baileyi')),
  // primates
  x('singe-hurleur-noir', 'Singe hurleur noir', 'primates', 'primate-acrobate', 'Jungle du Yucatán', 'MX', 40, 62, 'À l’aube, les mâles hurlent pour annoncer leur territoire : on les entend à des kilomètres, jusque sur les ruines mayas de Palenque.', L('Alouatta pigra')),
  // géants
  x('tapir-de-baird', 'Tapir de Baird', 'geants', 'geant-colosse', 'Forêt tropicale', 'MX', 50, 70, 'Le plus grand mammifère sauvage d’Amérique centrale ; sa courte trompe attrape feuilles et fruits, et lui sert de tuba quand il nage.', L('Tapirus bairdii')),
  // ongulés
  x('pecari-a-collier', 'Pécari à collier', 'ongules', 'ongule-costaud', 'Déserts et forêts', 'MX', 38, 60, 'Il croque les raquettes de figuier de Barbarie, épines comprises ; la harde se reconnaît à l’odeur d’une glande sur son dos.', L('Dicotyles tajacu')),
  x('mouflon-du-desert', 'Mouflon du désert', 'ongules', 'ongule-costaud', 'Montagnes du désert', 'MX', 44, 74, 'Les mâles se chargent tête baissée ; le choc de leurs cornes, qui pèsent plus que tout leur squelette, résonne dans les canyons.', L('Ovis canadensis')),
  // petits mammifères
  x('lapin-des-volcans', 'Lapin des volcans', 'petits', 'petit-placide', 'Montagnes autour de Mexico', 'MX', 46, 40, 'L’un des plus petits lapins du monde, aux oreilles rondes ; il ne vit que sur les pentes de quelques volcans autour de Mexico, dont le Popocatépetl.', { ...L('Romerolagus diazi'), nick: 'Zacatuche' }),
  x('coati', 'Coati à nez blanc', 'petits', 'petit-agile', 'Forêts et canyons', 'MX', 44, 58, 'Il dresse sa longue queue rayée comme une antenne : la bande ne se perd pas de vue dans les hautes herbes.', L('Nasua narica')),
  x('chauve-souris-des-agaves', 'Chauve-souris des agaves', 'petits', 'petit-nocturne', 'Déserts et grottes', 'MX', 36, 34, 'La nuit, elle pollinise les fleurs d’agave ; des producteurs de tequila laissent fleurir une partie de leurs plants pour elle.', L('Leptonycteris yerbabuenae')),
  x('chien-de-prairie-du-mexique', 'Chien de prairie du Mexique', 'petits', 'petit-placide', 'Prairies du nord du Mexique', 'MX', 34, 40, 'Il ne vit plus que sur un petit territoire du nord-est du Mexique ; ses sentinelles sifflent dès qu’un aigle approche.', L('Cynomys mexicanus')),
  x('bassaris', 'Bassaris rusé', 'petits', 'petit-nocturne', 'Canyons et falaises', 'MX', 30, 52, 'Les chercheurs d’or l’apprivoisaient pour chasser les souris de leurs cabanes : on l’appelait le « chat des mineurs ».', { ...L('Bassariscus astutus'), nick: 'Cacomixtle' }),
  // mammifères marins
  x('vaquita', 'Vaquita', 'marins', 'marin-chasseur', 'Mer de Cortés', 'MX', 70, 50, 'Le plus petit et le plus menacé des cétacés : en 2024, on n’en a compté que 6 à 8, tous dans le nord de la mer de Cortés.', { ...L('Phocoena sinus'), nick: 'Marsouin du Pacifique' }),
  x('baleine-grise', 'Baleine grise', 'marins', 'marin-geant', 'Lagunes de Basse-Californie', 'MX', 66, 84, 'Chaque hiver, elle nage jusqu’à 10 000 km depuis l’Arctique pour mettre bas dans les lagunes chaudes de Basse-Californie.', L('Eschrichtius robustus')),
  // requins et raies
  x('mx-requin-baleine', 'Requin-baleine', 'requins', 'requin-curieux', 'Mer des Caraïbes', 'MX', 82, 80, 'Chaque été, des centaines se rassemblent au large de l’isla Mujeres et de Holbox pour avaler les œufs que les thonines pondent par millions.', { ...L('Rhincodon typus'), ...P('2007', 'Rio Lady, une femelle équipée d’une balise en 2007 au large d’Isla Mujeres : elle a nagé près de 8 000 km, jusqu’au milieu de l’Atlantique, entre le Brésil et l’Afrique.') }),
  x('mx-raie-manta', 'Raie manta', 'requins', 'requin-curieux', 'Mer autour des îles Revillagigedo', 'MX', 74, 74, 'Aux îles Revillagigedo, les mantas géantes viennent tourner autour des plongeurs, comme si elles cherchaient le contact.', L('Mobula birostris')),
  x('mx-requin-blanc', 'Grand requin blanc', 'requins', 'requin-predateur', 'Mer autour de l’île Guadalupe', 'MX', 95, 94, 'Chaque automne, l’île Guadalupe, au large de la Basse-Californie, attire l’un des plus grands rassemblements de requins blancs du monde.', { ...L('Carcharodon carcharias'), ...P('2013', 'Deep Blue, une femelle d’environ 6 m, l’un des plus grands requins blancs jamais filmés : le biologiste mexicain Mauricio Hoyos Padilla l’a filmée au large de l’île Guadalupe.') }),
  // poissons
  x('tetra-aveugle', 'Tétra aveugle', 'poissons', 'poisson-etrange', 'Grottes de la Huasteca', 'MX', 40, 30, 'Dans les grottes du Mexique, il a perdu ses yeux et sa couleur ; il se repère aux vibrations de l’eau.', { ...L('Astyanax mexicanus'), wiki: 'Astyanax mexicanus' }),
  x('porte-epee', 'Porte-épée', 'poissons', 'poisson-etrange', 'Rivières de l’est du Mexique', 'MX', 40, 26, 'Ce poisson d’aquarium vient des rivières de l’est du Mexique ; le mâle porte une longue « épée » au bas de la queue.', L('Xiphophorus hellerii')),
  // rapaces
  x('mx-aigle-royal', 'Aigle royal', 'rapaces', 'rapace-aigle', 'Montagnes et plateaux', 'MX', 91, 92, 'Au centre du drapeau mexicain : selon la légende, les Aztèques ont fondé Tenochtitlan là où un aigle dévorait un serpent, posé sur un cactus.', L('Aquila chrysaetos')),
  x('caracara-du-nord', 'Caracara du Nord', 'rapaces', 'rapace-faucon', 'Plaines et déserts', 'MX', 36, 60, 'Un faucon qui marche plus qu’il ne vole ; certains historiens pensent que l’oiseau de la légende de Tenochtitlan était un caracara.', L('Caracara cheriway')),
  x('condor-de-californie', 'Condor de Californie', 'rapaces', 'rapace-planeur', 'Montagnes de Basse-Californie', 'MX', 66, 80, 'Il n’en restait que 27 en 1987, tous capturés pour un élevage ; depuis 2002, il plane de nouveau au Mexique, dans la sierra de San Pedro Mártir.', L('Gymnogyps californianus')),
  // oiseaux
  x('mx-quetzal', 'Quetzal resplendissant', 'oiseaux', 'oiseau-paradeur', 'Forêts de nuages du Chiapas', 'MX', 44, 58, 'Il a donné son nom au dieu Quetzalcóatl, le « serpent à plumes » des Aztèques ; il vit encore dans les forêts de nuages du Chiapas, au sud du Mexique.', L('Pharomachrus mocinno')),
  x('ara-militaire', 'Ara militaire', 'oiseaux', 'oiseau-malin', 'Canyons et forêts sèches', 'MX', 48, 56, 'Il niche dans les falaises, jusqu’au fond du Sótano del Barro, un gouffre de plus de 400 m de profondeur.', L('Ara militaris')),
  x('dindon-ocelle', 'Dindon ocellé', 'oiseaux', 'oiseau-paradeur', 'Jungle du Yucatán', 'MX', 40, 52, 'Le cousin sauvage du Yucatán du dindon : sa queue porte des ocelles bleus et bronze, comme celle d’un paon.', L('Meleagris ocellata')),
  x('geocoucou', 'Grand géocoucou', 'oiseaux', 'oiseau-coureur', 'Déserts', 'MX', 58, 54, 'Le vrai Bip Bip : il court à plus de 30 km/h et attrape lézards et serpents à sonnette.', { ...L('Geococcyx californianus'), nick: 'Bip Bip' }),
  x('fou-a-pattes-bleues', 'Fou à pattes bleues', 'oiseaux', 'oiseau-paradeur', 'Îles du golfe de Californie', 'MX', 60, 50, 'Le mâle parade en levant ses pattes bleues l’une après l’autre : plus elles sont vives, plus il plaît.', L('Sula nebouxii')),
  x('motmot', 'Motmot à sourcils bleus', 'oiseaux', 'oiseau-paradeur', 'Forêts sèches du Yucatán', 'MX', 30, 40, 'Quand il repère un prédateur, il balance sa queue en raquette comme un essuie-glace : une façon de dire « je t’ai vu ».', L('Eumomota superciliosa')),
  x('toucan-a-carene', 'Toucan à carène', 'oiseaux', 'oiseau-malin', 'Forêt tropicale', 'MX', 54, 50, 'Pour dormir, il tourne la tête et pose son grand bec arc-en-ciel sur son dos, puis rabat sa queue par-dessus.', L('Ramphastos sulfuratus')),
  // reptiles
  x('heloderme-perle', 'Héloderme perlé', 'reptiles', 'reptile-venimeux', 'Forêts sèches du Pacifique', 'MX', 46, 64, 'L’un des rares lézards venimeux : son venin coule le long des sillons de ses dents pendant qu’il mâchonne sa proie.', L('Heloderma horridum')),
  x('crocodile-de-morelet', 'Crocodile de Morelet', 'reptiles', 'reptile-mastodonte', 'Marais du golfe du Mexique', 'MX', 40, 80, 'Presque disparu dans les années 1970, chassé pour sa peau, il est revenu en nombre grâce à sa protection.', L('Crocodylus moreletii')),
  x('tortue-de-kemp', 'Tortue de Kemp', 'reptiles', 'reptile-tortue', 'Plages du Tamaulipas', 'MX', 50, 50, 'La plus petite et la plus menacée des tortues marines ; presque toutes viennent pondre sur les plages du Tamaulipas, autour de Rancho Nuevo.', L('Lepidochelys kempii')),
  x('tortue-olivatre', 'Tortue olivâtre', 'reptiles', 'reptile-tortue', 'Plages de l’Oaxaca', 'MX', 44, 48, 'À La Escobilla, dans l’Oaxaca, des centaines de milliers de femelles viennent pondre en quelques nuits : la plus grande « arribada » du monde.', L('Lepidochelys olivacea')),
  x('iguane-noir', 'Iguane noir', 'reptiles', 'reptile-lezard', 'Côtes et ruines mayas', 'MX', 34, 50, 'Le lézard le plus rapide mesuré : près de 35 km/h. Au Yucatán, il se dore au soleil sur les pyramides mayas.', L('Ctenosaura similis')),
  x('crotale-du-mexique', 'Crotale du Mexique', 'reptiles', 'reptile-venimeux', 'Forêts sèches du Pacifique', 'MX', 38, 70, 'Le Mexique compte plus d’espèces de serpents à sonnette que tout autre pays ; celui-ci, long de près de 2 m, est l’un des plus grands.', L('Crotalus basiliscus')),
  // amphibiens
  x('mx-axolotl', 'Axolotl', 'amphibiens', 'amphibien-etrange', 'Lacs et canaux de Xochimilco', 'MX', 82, 48, 'Il doit son nom à Xólotl, le dieu aztèque à tête de chien qui, selon la légende, s’est changé en axolotl pour échapper aux autres dieux.', L('Ambystoma mexicanum')),
  x('achoque', 'Achoque', 'amphibiens', 'amphibien-etrange', 'Lac de Pátzcuaro', 'MX', 30, 44, 'Les religieuses d’un couvent de Pátzcuaro en tirent un sirop contre la toux depuis plus d’un siècle ; leur élevage aide aujourd’hui à sauver l’espèce.', { ...L('Ambystoma dumerilii'), wiki: 'Ambystoma dumerilii' }),
  x('crapaud-du-sonora', 'Crapaud du Sonora', 'amphibiens', 'amphibien-toxique', 'Désert de Sonora', 'MX', 32, 46, 'L’un des plus gros crapauds d’Amérique du Nord ; il passe la saison sèche enterré et sort en masse avec les pluies d’été.', { ...L('Incilius alvarius'), wiki: 'Incilius alvarius' }),
  // insectes et araignées
  x('mx-monarque', 'Monarque', 'insectes', 'insecte-voltigeur', 'Forêts de sapins du Michoacán', 'MX', 74, 56, 'Des millions de monarques passent l’hiver serrés sur les sapins de quelques montagnes du Michoacán : les branches ploient sous leur poids.', L('Danaus plexippus')),
  x('mx-mygale', 'Mygale à genoux rouges', 'insectes', 'arachnide', 'Forêts sèches du Pacifique', 'MX', 74, 62, 'Elle ne vit que sur la côte Pacifique du Mexique ; tant recherchée pour les terrariums, elle a été en 1985 l’une des premières mygales protégées dans le monde.', L('Brachypelma hamorii')),
  x('cochenille', 'Cochenille du nopal', 'insectes', 'insecte-colonie', 'Champs de nopals', 'MX', 36, 20, 'Écrasée, elle donne le carmin, un rouge vif que les Aztèques recevaient en tribut ; il colore encore des bonbons et des rouges à lèvres.', L('Dactylopius coccus')),
  x('chapulin', 'Chapulín', 'insectes', 'insecte-voltigeur', 'Champs de l’Oaxaca', 'MX', 32, 28, 'Grillés avec du citron, de l’ail et du piment, les chapulines se vendent par paniers entiers sur les marchés de l’Oaxaca.', { ...L('Sphenarium purpurascens'), wiki: 'Sphenarium purpurascens' }),
  x('melipone', 'Mélipone du Yucatán', 'insectes', 'insecte-colonie', 'Forêts du Yucatán', 'MX', 34, 22, 'Cette abeille sans dard était élevée par les Mayas dans des troncs creux ; son miel servait de remède et d’offrande.', { ...L('Melipona beecheii'), wiki: 'Melipona beecheii' }),
  // invertébrés marins
  x('calmar-de-humboldt', 'Calmar de Humboldt', 'invertebres', 'cephalopode', 'Mer de Cortés', 'MX', 48, 72, 'Les pêcheurs l’appellent « diablo rojo » : il chasse en bancs de centaines et vire au rouge quand il s’excite.', L('Dosidicus gigas')),
  // chiens
  x('mx-chihuahua', 'Chihuahua', 'ferme', 'ferme-compagnon', 'Maison', 'MX', 74, 52, 'Ses ancêtres seraient les techichis, de petits chiens que les Toltèques puis les Aztèques élevaient il y a plus de 1 000 ans.', { ...C, ...P('1997', 'Gidget, la chienne des publicités Taco Bell, devenue une vedette de la télévision américaine.') }),
  x('xoloitzcuintle', 'Xoloitzcuintle', 'ferme', 'ferme-compagnon', 'Maison', 'MX', 50, 50, 'Un chien presque sans poils, sacré chez les Aztèques : on croyait qu’il guidait l’âme des morts jusqu’au Mictlán, le monde des défunts.', { ...C, nick: 'Chien nu du Mexique', ...P('1949', 'Señor Xólotl, le chien de la peintre Frida Kahlo, qu’elle a peint à ses pieds dans « L’Étreinte d’amour de l’univers » en 1949.') }),

  // petits mammifères (endémiques)
  x('raton-laveur-de-cozumel', 'Raton laveur de Cozumel', 'petits', 'petit-agile', 'Mangroves de l’île Cozumel', 'MX', 28, 38, 'Le plus petit raton laveur du monde ne vit que sur l’île Cozumel, au large du Yucatán.', L('Procyon pygmaeus')),
  x('souris-des-volcans', 'Souris des volcans', 'petits', 'petit-placide', 'Prairies d’altitude des volcans', 'MX', 14, 16, 'Elle ne vit que dans les prairies d’altitude des volcans du centre du Mexique, au-dessus de 2 600 mètres.', L('Neotomodon alstoni')),
  x('rat-kangourou-de-phillips', 'Rat-kangourou de Phillips', 'petits', 'petit-agile', 'Prairies sèches du plateau central', 'MX', 16, 20, 'Il bondit sur ses longues pattes arrière comme un kangourou miniature, et ne boit presque jamais.', L('Dipodomys phillipsii')),
  x('ecureuil-a-ventre-roux', 'Écureuil à ventre roux', 'petits', 'petit-agile', 'Forêts et parcs du centre et de l’est', 'MX', 18, 18, 'L’écureuil des parcs de Mexico : certains sont gris et roux, d’autres entièrement noirs.', L('Sciurus aureogaster')),
  x('lapin-du-mexique', 'Lapin du Mexique', 'petits', 'petit-placide', 'Forêts et prairies du centre et de l’ouest', 'MX', 20, 30, 'Le plus grand des lapins à queue blanche : il ne vit qu’au Mexique, de la côte Pacifique jusqu’aux volcans du centre.', L('Sylvilagus cunicularius')),
  x('spermophile-a-queue-annelee', 'Spermophile à queue annelée', 'petits', 'petit-agile', 'Forêts sèches de la côte Pacifique', 'MX', 16, 22, 'Cet écureuil terrestre à la longue queue rayée de noir ne vit que dans les forêts sèches de l’ouest du Mexique.', L('Notocitellus annulatus')),
  // mammifères marins (endémiques)
  // oiseaux (endémiques)
  x('conure-a-front-brun', 'Conure à front brun', 'oiseaux', 'oiseau-malin', 'Falaises de la Sierra Madre orientale', 'MX', 26, 44, 'Elle niche par centaines dans les trous d’immenses falaises calcaires, et se nourrit de graines de pin.', L('Rhynchopsitta terrisi')),
  x('amazone-a-joues-vertes', 'Amazone à joues vertes', 'oiseaux', 'oiseau-malin', 'Forêts du Tamaulipas', 'MX', 34, 46, 'Capturée pour être vendue, elle est devenue plus nombreuse dans certaines villes des États-Unis, où des oiseaux échappés se sont installés, que dans la nature au Mexique.', L('Amazona viridigenalis')),
  x('amazone-a-couronne-lilas', 'Amazone à couronne lilas', 'oiseaux', 'oiseau-malin', 'Forêts sèches de la côte Pacifique', 'MX', 30, 44, 'Ce perroquet à calotte mauve ne vit que sur la côte Pacifique du Mexique, du Sonora à l’Oaxaca.', L('Amazona finschi')),
  x('conure-de-socorro', 'Conure de Socorro', 'oiseaux', 'oiseau-malin', 'Forêts de l’île Socorro', 'MX', 14, 30, 'Ce perroquet vert ne vit que sur l’île Socorro, perdue dans l’océan Pacifique.', L('Psittacara brevipes')),
  x('moqueur-de-socorro', 'Moqueur de Socorro', 'oiseaux', 'oiseau-malin', 'Forêts de l’île Socorro', 'MX', 16, 30, 'Il ne vit que sur l’île Socorro ; les chats et les moutons introduits ont failli le faire disparaître.', L('Mimus graysoni')),
  x('moqueur-bleu', 'Moqueur bleu', 'oiseaux', 'oiseau-malin', 'Forêts et jardins du centre et de l’ouest', 'MX', 16, 22, 'Bleu ardoise avec des yeux rouges, il imite les cris des autres oiseaux depuis le fond des buissons.', L('Melanotis caerulescens')),
  x('colibri-heloise', 'Colibri héloïse', 'oiseaux', 'oiseau-paradeur', 'Forêts de montagne', 'MX', 30, 24, 'L’un des plus petits oiseaux du monde : à peine 7 cm et moins de 3 grammes.', L('Selasphorus heloisa')),
  x('coquette-du-guerrero', 'Coquette du Guerrero', 'oiseaux', 'oiseau-paradeur', 'Forêts de la sierra de Atoyac', 'MX', 16, 20, 'On ne la trouve que le long de quelques dizaines de kilomètres d’une route de montagne du Guerrero.', L('Lophornis brachylophus')),
  x('colibri-d-elisa', 'Colibri d’Elisa', 'oiseaux', 'oiseau-paradeur', 'Broussailles côtières du Yucatán et du Veracruz', 'MX', 18, 20, 'Le mâle a une longue queue fourchue et une gorge violette ; il ne vit que sur deux bouts de côte du Mexique.', L('Doricha eliza')),
  x('geai-panache', 'Geai panaché', 'oiseaux', 'oiseau-malin', 'Forêts de la Sierra Madre occidentale', 'MX', 24, 36, 'Une crête noire dressée, un manteau bleu et une queue blanche : il ne vit que dans quelques vallées boisées du Sinaloa et du Durango.', L('Cyanocorax dickeyi')),
  x('geai-nain', 'Geai nain', 'oiseaux', 'oiseau-malin', 'Forêts de pins et de chênes', 'MX', 14, 24, 'Le plus petit geai du monde, bleu avec un masque noir, vit dans les forêts de montagne du centre du Mexique.', L('Cyanolyca nanus')),
  x('geai-a-face-noire', 'Geai à face noire', 'oiseaux', 'oiseau-malin', 'Forêts sèches du nord-ouest', 'MX', 26, 30, 'Sa queue bleue est plus longue que tout le reste de son corps : il mesure jusqu’à 75 cm de long.', L('Calocitta colliei')),
  x('paruline-rouge', 'Paruline rouge', 'oiseaux', 'oiseau-paradeur', 'Forêts de pins et de chênes', 'MX', 24, 22, 'Toute rouge avec une joue blanc argenté : l’un des plus beaux passereaux du Mexique, qui ne vit nulle part ailleurs.', L('Cardellina rubra')),
  x('passerin-arc-en-ciel', 'Passerin arc-en-ciel', 'oiseaux', 'oiseau-paradeur', 'Broussailles de la côte Pacifique', 'MX', 22, 22, 'Le mâle a le dos turquoise et le ventre jaune orangé : on dirait un oiseau peint.', L('Passerina leclancherii')),
  x('bruant-de-worthen', 'Bruant de Worthen', 'oiseaux', 'oiseau-voyageur', 'Prairies du Coahuila et du Nuevo León', 'MX', 16, 18, 'L’un des oiseaux les plus rares d’Amérique du Nord : il n’en reste qu’une centaine, dans quelques prairies du nord du Mexique.', L('Spizella wortheni')),
  x('colin-elegant', 'Colin élégant', 'oiseaux', 'oiseau-coureur', 'Broussailles du nord-ouest', 'MX', 22, 30, 'Une caille à huppe rousse qui court entre les cactus du Sonora et du Sinaloa.', L('Callipepla douglasii')),
  x('pic-elegant', 'Pic élégant', 'oiseaux', 'oiseau-malin', 'Forêts sèches de la côte Pacifique', 'MX', 18, 26, 'Des joues jaune d’or et un dos rayé noir et blanc : ce pic ne vit que sur la côte Pacifique du Mexique.', L('Melanerpes chrysogenys')),
  x('trogon-citrin', 'Trogon citrin', 'oiseaux', 'oiseau-paradeur', 'Forêts sèches de la côte Pacifique', 'MX', 20, 26, 'Un cousin du quetzal au ventre jaune citron et aux yeux jaunes, qui ne vit que sur la côte Pacifique du Mexique.', L('Trogon citreolus')),
  x('troglodyte-du-yucatan', 'Troglodyte du Yucatán', 'oiseaux', 'oiseau-malin', 'Dunes et broussailles de la côte nord du Yucatán', 'MX', 14, 20, 'Il ne vit que sur une étroite bande de côte au nord du Yucatán.', L('Campylorhynchus yucatanicus')),
  x('quetzal-oreillard', 'Quetzal oreillard', 'oiseaux', 'oiseau-paradeur', 'Canyons boisés de la Sierra Madre occidentale', 'MX', 24, 34, 'Le cousin mexicain du quetzal : vert émeraude au ventre rouge, il vit dans les canyons boisés de la Sierra Madre occidentale.', L('Euptilotis neoxenus')),
  x('oriole-d-abeille', 'Oriole d’Abeillé', 'oiseaux', 'oiseau-paradeur', 'Forêts et vallées du centre', 'MX', 16, 22, 'Orange vif et noir, il passe l’hiver dans les forêts de sapins du Michoacán, au milieu des monarques… qu’il mange.', L('Icterus abeillei')),
  x('pic-alezan', 'Pic alezan', 'oiseaux', 'oiseau-malin', 'Broussailles et forêts de cactus du centre et du sud', 'MX', 16, 24, 'Il se perche tout en haut des grands cactus pour guetter, et creuse son nid dans leurs troncs.', L('Melanerpes hypopolius')),
  x('geai-a-dos-violet', 'Geai à dos violet', 'oiseaux', 'oiseau-malin', 'Forêts sèches du Sinaloa et du Sonora', 'MX', 18, 30, 'Noir et bleu violet avec des yeux jaunes, il vit en bandes bruyantes dans les forêts sèches du nord-ouest du Mexique.', L('Cyanocorax beecheii')),
  x('tohi-a-calotte-rousse', 'Tohi à calotte rousse', 'oiseaux', 'oiseau-malin', 'Forêts de montagne du centre', 'MX', 12, 18, 'Ce petit oiseau au ventre jaune et à la casquette rousse fouille les feuilles mortes sous les buissons des montagnes mexicaines.', L('Atlapetes pileatus')),
  x('granatelle-multicolore', 'Granatelle multicolore', 'oiseaux', 'oiseau-paradeur', 'Forêts sèches de la côte Pacifique', 'MX', 16, 20, 'Le mâle a la gorge blanche et la poitrine rouge vif ; il ne vit que sur la côte Pacifique du Mexique.', L('Granatellus venustus')),
  x('cardinal-a-collier', 'Cardinal à collier', 'oiseaux', 'oiseau-paradeur', 'Forêts et broussailles du nord-est', 'MX', 16, 24, 'Le mâle est noir avec un collier rouge sombre ; il ne vit que dans le nord-est du Mexique.', L('Rhodothraupis celaeno')),
  x('grive-azteque', 'Grive aztèque', 'oiseaux', 'oiseau-paradeur', 'Forêts de pins et de chênes des montagnes', 'MX', 16, 22, 'Le mâle, noir et blanc, montre de grandes taches blanches en vol ; elle ne niche que dans les montagnes du Mexique.', L('Ridgwayia pinicola')),
  // rapaces (endémiques)
  x('petit-duc-du-balsas', 'Petit-duc du Balsas', 'rapaces', 'rapace-nocturne', 'Forêts sèches du bassin du Balsas', 'MX', 12, 28, 'Ce petit hibou à aigrettes ne vit que dans les forêts sèches du bassin du fleuve Balsas.', L('Megascops seductus')),
  x('chevechette-du-colima', 'Chevêchette du Colima', 'rapaces', 'rapace-nocturne', 'Forêts sèches de la côte Pacifique', 'MX', 14, 28, 'Une chouette à peine plus grosse qu’un moineau, qui ne vit que dans les forêts sèches de l’ouest du Mexique.', L('Glaucidium palmarum')),
  // reptiles (endémiques)
  x('tortue-du-bolson', 'Tortue du Bolsón', 'reptiles', 'reptile-tortue', 'Désert du Bolsón de Mapimí', 'MX', 26, 50, 'La plus grande tortue terrestre d’Amérique du Nord : elle creuse des terriers de plusieurs mètres pour fuir la chaleur du désert.', L('Gopherus flavomarginatus')),
  x('tortue-boite-de-coahuila', 'Tortue-boîte de Coahuila', 'reptiles', 'reptile-tortue', 'Marais de Cuatro Ciénegas', 'MX', 18, 30, 'La seule tortue-boîte qui vit dans l’eau, dans les marais d’une seule vallée du désert de Coahuila.', L('Terrapene coahuila')),
  x('crotale-de-santa-catalina', 'Crotale de Santa Catalina', 'reptiles', 'reptile-venimeux', 'Île Santa Catalina, golfe de Californie', 'MX', 26, 40, 'Le serpent à sonnette… sans sonnette : sa queue ne garde pas ses anneaux, et il chasse en silence.', L('Crotalus catalinensis')),
  x('bipes', 'Bipes de Basse-Californie', 'reptiles', 'reptile-lezard', 'Sols sableux de Basse-Californie', 'MX', 26, 26, 'On dirait un ver de terre rose… avec deux petites pattes à l’avant, qui lui servent à creuser.', L('Bipes biporus')),
  x('abronia', 'Lézard alligator vert', 'reptiles', 'reptile-lezard', 'Forêts de nuages du Veracruz et de Puebla', 'MX', 24, 30, 'Ce lézard vert émeraude vit tout en haut des arbres des forêts de nuages, et s’accroche aux branches avec sa queue.', L('Abronia graminea')),
  x('lezard-cornu-du-plateau', 'Lézard cornu du plateau', 'reptiles', 'reptile-lezard', 'Plateaux du centre du Mexique', 'MX', 24, 30, 'Pour effrayer un renard ou un coyote, il peut projeter un jet de sang par le coin de ses yeux.', L('Phrynosoma orbiculare')),
  // amphibiens (endémiques)
  x('rainette-geante-du-mexique', 'Rainette géante du Mexique', 'amphibiens', 'amphibien-sauteur', 'Forêts sèches de la côte Pacifique', 'MX', 26, 26, 'Ses grands yeux argentés sont rayés de noir ; elle marche le long des branches plus qu’elle ne saute.', L('Agalychnis dacnicolor')),
  x('salamandre-de-bell', 'Salamandre de Bell', 'amphibiens', 'amphibien-etrange', 'Forêts de montagne du centre', 'MX', 14, 26, 'L’une des plus grandes salamandres sans poumons du monde : elle respire par la peau.', L('Isthmura bellii')),
  x('grenouille-de-montezuma', 'Grenouille de Montezuma', 'amphibiens', 'amphibien-sauteur', 'Lacs et marais des hauts plateaux', 'MX', 16, 22, 'Cette grenouille léopard vit dans les lacs et les marais des hauts plateaux du centre du Mexique, jusqu’autour de Mexico.', L('Lithobates montezumae')),
  // poissons (endémiques)
  x('poisson-de-tequila', 'Poisson de Tequila', 'poissons', 'poisson-etrange', 'Rivière Teuchitlán, au pied du volcan de Tequila', 'MX', 18, 16, 'Disparu de la nature, il y a été relâché en 2014 grâce à des chercheurs et aux habitants du village de Teuchitlán.', L('Zoogoneticus tequila')),
  x('ameca-papillon', 'Améca papillon', 'poissons', 'poisson-etrange', 'Rivière Ameca, Jalisco', 'MX', 18, 18, 'Comme ses cousins mexicains, il ne pond pas : la mère nourrit ses petits dans son ventre grâce à une sorte de cordon.', L('Ameca splendens')),
  x('cichlide-de-cuatro-cienegas', 'Cichlidé de Cuatro Ciénegas', 'poissons', 'poisson-etrange', 'Bassins de Cuatro Ciénegas', 'MX', 14, 22, 'Dans un même bassin, certains ont des dents plates pour broyer les escargots, d’autres des dents fines pour brouter les algues.', L('Herichthys minckleyi')),
  x('molly-des-sources-soufrees', 'Molly des sources soufrées', 'poissons', 'poisson-etrange', 'Sources sulfureuses du Tabasco', 'MX', 14, 14, 'Il vit dans des sources chargées de soufre, un poison mortel pour presque tous les autres poissons.', L('Poecilia sulphuraria')),
  x('molly-voile', 'Molly voilé du Yucatán', 'poissons', 'poisson-etrange', 'Lagunes et cénotes du Yucatán', 'MX', 24, 18, 'Pour séduire, le mâle déploie une immense nageoire sur son dos, haute comme une voile.', L('Poecilia velifera')),
  x('characodon-arc-en-ciel', 'Characodon arc-en-ciel', 'poissons', 'poisson-etrange', 'Sources et marais autour de Durango', 'MX', 12, 16, 'Ce petit poisson aux flancs bleus et rouges ne vit plus que dans quelques sources et marais autour de la ville de Durango.', L('Characodon lateralis')),
  x('xenotoca-a-queue-rouge', 'Xénotoca à queue rouge', 'poissons', 'poisson-etrange', 'Rivières du Nayarit et du Jalisco', 'MX', 14, 16, 'Seul le mâle a la queue rouge orangé, et une bosse sur la nuque qui grossit avec l’âge.', L('Xenotoca eiseni')),
  // insectes et araignées (endémiques)
  x('scorpion-de-durango', 'Scorpion de Durango', 'insectes', 'arachnide', 'Déserts et villes du Durango', 'MX', 24, 40, 'L’un des scorpions les plus venimeux du monde ; la ville de Durango en a fait son emblème.', L('Centruroides suffusus')),
  x('mygale-a-pattes-de-feu', 'Mygale à pattes de feu', 'insectes', 'arachnide', 'Forêts sèches du Guerrero', 'MX', 22, 30, 'Ses pattes sont rouge orangé ; pour se défendre, elle projette des poils urticants avec ses pattes arrière.', L('Brachypelma boehmei')),
  x('baronia', 'Baronia', 'insectes', 'insecte-voltigeur', 'Forêts sèches du sud-ouest', 'MX', 16, 18, 'Le plus primitif des papillons porte-queue : sa lignée remonte au temps des dinosaures.', L('Baronia brevicornis')),
  x('haricot-sauteur', 'Carpocapse des haricots sauteurs', 'insectes', 'insecte-voltigeur', 'Collines du Sonora et du Chihuahua', 'MX', 26, 14, 'Sa chenille vit dans une graine qu’elle fait sauter en se contractant, pour la pousser à l’ombre quand il fait trop chaud.', L('Cydia saltitans')),
  x('ver-de-maguey', 'Ver de maguey', 'insectes', 'insecte-voltigeur', 'Champs d’agaves du centre', 'MX', 30, 12, 'Sa chenille blanche creuse les feuilles d’agave ; on la mange grillée en tacos depuis l’époque aztèque.', L('Aegiale hesperiaris')),
  // invertébrés (endémiques)
  x('ecrevisse-naine-de-patzcuaro', 'Écrevisse naine de Pátzcuaro', 'invertebres', 'crustace', 'Lac de Pátzcuaro', 'MX', 18, 12, 'Pas plus grande qu’un pouce, elle ne vit à l’état sauvage que dans le lac de Pátzcuaro ; sa variété orange vif a été créée en aquarium.', L('Cambarellus patzcuarensis')),

  // Icônes : espèces du Mexique disparues depuis 1800
  x('grizzli-du-mexique', 'Grizzli du Mexique', 'ours', 'ours-colosse', 'Montagnes du Chihuahua', 'MX', 52, 88, 'Le plus méridional des grizzlis : il n’en restait qu’une trentaine en 1960 dans les montagnes du Chihuahua, et on l’a déclaré disparu en 1964.', { ...L('Ursus arctos nelsoni'), ...D(1964) }),
  x('phoque-moine-des-caraibes', 'Phoque moine des Caraïbes', 'marins', 'marin-pinnipede', 'Récifs du Yucatán', 'MX', 50, 60, 'Le seul phoque des Caraïbes, qui se reposait sur les récifs du Yucatán ; chassé pour son huile, il a été vu pour la dernière fois en 1952.', { ...L('Neomonachus tropicalis'), ...D(1952) }),
  x('caracara-de-guadalupe', 'Caracara de Guadalupe', 'rapaces', 'rapace-faucon', 'Île Guadalupe', 'MX', 40, 58, 'Accusé de tuer les chevreaux, il a été exterminé par les éleveurs de l’île Guadalupe ; les derniers ont été abattus en 1900 par un collectionneur.', { ...L('Caracara lutosa'), ...D(1900) }),
  x('colombe-de-socorro', 'Tourterelle de Socorro', 'oiseaux', 'oiseau-voyageur', 'Île Socorro', 'MX', 34, 40, 'Disparue de son île, Socorro, en 1972, chassée par les chats et privée de ses sous-bois par les moutons ; elle survit dans quelques élevages, en attendant d’y revenir.', { ...L('Zenaida graysoni'), ...D(1972) }),
  x('petrel-de-guadalupe', 'Pétrel de Guadalupe', 'oiseaux', 'oiseau-voyageur', 'Île Guadalupe', 'MX', 12, 30, 'Ce petit oiseau de mer nichait dans des terriers sur l’île Guadalupe ; les chats introduits l’ont fait disparaître.', { ...L('Hydrobates macrodactylus'), ...D(1912) }),
].map(mx);

// ───────────────────────── SÉRIE 3 · HIVER ─────────────────────────
// Sortie le 1er décembre 2026. Les animaux du froid : banquise, toundra, taïga, montagnes enneigées et mers
// glacées des deux pôles. Des espèces nouvelles, et des « versions Hiver » d'espèces déjà dans la Série 1
// (ours polaire, manchot empereur, harfang…), avec d'autres anecdotes. Identifiants préfixés « hv- » pour les
// reprises. Icônes : des espèces du froid disparues depuis 1800.

/** Une carte de la Série 3. */
const hv = (athlete: Athlete): Athlete => ({ ...athlete, serie: 3 });

const HIVER: Athlete[] = [
  // félins
  x('hv-panthere-des-neiges', 'Panthère des neiges', 'felins', 'felin-agile', 'Montagnes enneigées d’Asie centrale', 'CN', 88, 88, 'Elle vit jusqu’à 5 500 mètres d’altitude ; son nez large réchauffe l’air glacé avant qu’il n’arrive à ses poumons.', L('Panthera uncia')),
  x('tigre-de-l-amour', 'Tigre de l’Amour', 'felins', 'felin-puissant', 'Forêts enneigées de l’Extrême-Orient russe', 'RU', 90, 98, 'Le plus grand des tigres vit dans la neige : une couche de graisse de 5 cm sur les flancs et le ventre le protège jusqu’à −40 °C.', L('Panthera tigris altaica')),
  x('leopard-de-l-amour', 'Léopard de l’Amour', 'felins', 'felin-agile', 'Forêts de l’Extrême-Orient russe', 'RU', 76, 86, 'L’un des félins les plus rares du monde ; son pelage d’hiver, long de 7 cm, est plus pâle que celui des autres léopards.', L('Panthera pardus orientalis')),
  x('lynx-du-canada', 'Lynx du Canada', 'felins', 'felin-agile', 'Forêts boréales', 'CA', 56, 74, 'Ses pattes énormes et poilues lui servent de raquettes ; son nombre monte et descend tous les dix ans, comme celui des lièvres qu’il chasse.', L('Lynx canadensis')),
  // canidés
  x('hv-loup-arctique', 'Loup arctique', 'canides', 'canide-meute', 'Toundra des îles arctiques du Canada', 'CA', 70, 82, 'Ses oreilles sont petites et son museau court, pour perdre moins de chaleur ; des poils poussent même entre ses coussinets.', L('Canis lupus arctos')),
  x('hv-renard-polaire', 'Renard polaire', 'canides', 'canide-ruse', 'Toundra et banquise', 'NO', 62, 70, 'L’hiver, il suit les ours polaires sur la banquise pour finir leurs restes, parfois à des centaines de kilomètres des côtes.', L('Vulpes lagopus')),
  x('renard-du-tibet', 'Renard du Tibet', 'canides', 'canide-ruse', 'Hauts plateaux du Tibet', 'CN', 46, 58, 'Sa tête carrée aux petits yeux plissés en fait une star d’Internet ; il vit entre 3 500 et 5 200 mètres d’altitude.', L('Vulpes ferrilata')),
  x('renard-corsac', 'Renard corsac', 'canides', 'canide-ruse', 'Steppes enneigées d’Asie centrale', 'KZ', 34, 54, 'Il creuse mal : il s’installe dans les terriers abandonnés des marmottes et des écureuils terrestres pour passer l’hiver.', L('Vulpes corsac')),
  // ours
  x('hv-ours-polaire', 'Ours polaire', 'ours', 'ours-colosse', 'Banquise arctique', 'CA', 98, 96, 'Il sent un phoque à plus d’un kilomètre, et même caché sous un mètre de neige.', { ...L('Ursus maritimus'), ...P('1988', 'Gus, l’ours polaire du zoo de Central Park, à New York, qui nageait des heures en rond : en 1994, on lui a fait voir un psychologue pour animaux.') }),
  x('ours-bleu-du-tibet', 'Ours bleu du Tibet', 'ours', 'ours-colosse', 'Hauts plateaux du Tibet', 'CN', 46, 84, 'Un ours brun si rare et si discret qu’on le connaît surtout par des peaux ; certains y voient l’origine de la légende du yéti.', L('Ursus arctos pruinosus')),
  // primates
  x('hv-macaque-japonais', 'Macaque japonais', 'primates', 'primate-malin', 'Montagnes enneigées du Japon', 'JP', 72, 64, 'Après l’homme, c’est le primate qui vit le plus au nord : il supporte −20 °C dans la neige des Alpes japonaises.', L('Macaca fuscata')),
  x('rhinopitheque-de-roxellane', 'Rhinopithèque de Roxellane', 'primates', 'primate-acrobate', 'Forêts de montagne enneigées de Chine', 'CN', 56, 58, 'Avec sa fourrure dorée et son visage bleu, il passe la moitié de l’année dans la neige ; l’hiver, il mange des lichens et de l’écorce.', L('Rhinopithecus roxellana')),
  x('rhinopitheque-du-yunnan', 'Rhinopithèque du Yunnan', 'primates', 'primate-acrobate', 'Forêts de sapins à plus de 4 000 mètres', 'CN', 40, 52, 'Le primate qui vit le plus haut du monde, après l’homme : jusqu’à 4 700 mètres, dans des forêts de sapins où il neige souvent.', L('Rhinopithecus bieti')),
  // ongulés
  x('hv-renne', 'Renne', 'ongules', 'ongule-endurant', 'Toundra et taïga de Laponie', 'NO', 76, 74, 'Ses sabots changent avec les saisons : spongieux l’été sur la toundra molle, durs et coupants l’hiver pour gratter la glace.', L('Rangifer tarandus')),
  x('boeuf-musque', 'Bœuf musqué', 'ongules', 'ongule-costaud', 'Toundra arctique', 'CA', 66, 82, 'Face aux loups, les adultes forment un cercle, cornes en avant, avec les petits au milieu.', L('Ovibos moschatus')),
  x('mouflon-de-dall', 'Mouflon de Dall', 'ongules', 'ongule-endurant', 'Montagnes de l’Alaska', 'US', 40, 66, 'Le seul mouflon tout blanc ; ses cornes en spirale grandissent toute sa vie, et leurs anneaux disent son âge.', L('Ovis dalli')),
  x('chevre-des-rocheuses', 'Chèvre des montagnes Rocheuses', 'ongules', 'ongule-endurant', 'Falaises enneigées des Rocheuses', 'CA', 48, 66, 'Ce n’est pas une vraie chèvre mais un cousin du chamois ; ses sabots ont un coussinet qui ne glisse pas sur la roche verglacée.', L('Oreamnos americanus')),
  x('takin', 'Takin', 'ongules', 'ongule-costaud', 'Forêts de montagne de l’Himalaya', 'CN', 50, 72, 'L’animal national du Bhoutan, entre la vache, la chèvre et l’élan ; son gros nez réchauffe l’air glacé qu’il respire.', L('Budorcas taxicolor')),
  x('argali', 'Argali', 'ongules', 'ongule-endurant', 'Montagnes de l’Altaï et du Pamir', 'MN', 50, 74, 'Le plus grand mouton sauvage du monde : les cornes enroulées d’un vieux mâle peuvent peser plus de 20 kilos.', L('Ovis ammon')),
  x('bharal', 'Bharal', 'ongules', 'ongule-endurant', 'Falaises de l’Himalaya', 'NP', 36, 60, 'Le « mouton bleu » de l’Himalaya, au pelage gris-bleu, est la proie préférée de la panthère des neiges.', L('Pseudois nayaur')),
  x('chirou', 'Antilope du Tibet', 'ongules', 'ongule-sprinteur', 'Hauts plateaux du Tibet, à 5 000 mètres', 'CN', 44, 66, 'Sa laine, la plus fine du monde, servait à tisser des châles qui passaient dans une bague ; le braconnage a failli la faire disparaître.', L('Pantholops hodgsonii')),
  x('porte-musc-de-siberie', 'Porte-musc de Sibérie', 'ongules', 'ongule-sprinteur', 'Taïga de Sibérie', 'RU', 40, 54, 'Ce petit cerf sans bois a de longues canines qui dépassent de sa bouche, comme des crocs de vampire.', L('Moschus moschiferus')),
  // petits mammifères
  x('hv-glouton', 'Glouton', 'petits', 'petit-teigneux', 'Taïga et toundra', 'SE', 58, 76, 'Il parcourt jusqu’à 30 km par jour dans la neige et cache de la viande sous la neige, qui lui sert de garde-manger glacé.', L('Gulo gulo')),
  x('hv-hermine', 'Hermine', 'petits', 'petit-agile', 'Toundra et forêts enneigées', 'FI', 48, 58, 'Son manteau blanc d’hiver, au bout de queue noir, bordait les habits des rois : il fallait des centaines de peaux pour un seul manteau.', L('Mustela erminea')),
  x('lievre-arctique', 'Lièvre arctique', 'petits', 'petit-agile', 'Toundra arctique', 'CA', 50, 56, 'Il peut se dresser et bondir sur ses pattes arrière, comme un kangourou, jusqu’à 60 km/h.', L('Lepus arcticus')),
  x('lievre-variable', 'Lièvre variable', 'petits', 'petit-agile', 'Montagnes et toundra d’Europe', 'FI', 44, 52, 'Il change de pelage deux fois par an : blanc l’hiver, brun l’été ; dans les Alpes, on l’appelle le lièvre blanc.', L('Lepus timidus')),
  x('zibeline', 'Zibeline', 'petits', 'petit-agile', 'Taïga de Sibérie', 'RU', 46, 58, 'Sa fourrure, la plus précieuse du monde, a poussé les trappeurs russes à explorer la Sibérie jusqu’au Pacifique.', L('Martes zibellina')),
  x('spermophile-arctique', 'Spermophile arctique', 'petits', 'petit-placide', 'Toundra de l’Alaska et de Sibérie', 'US', 34, 40, 'Pendant son hibernation, son corps descend à −3 °C, le record de tous les mammifères.', L('Urocitellus parryii')),
  x('tamia-de-siberie', 'Tamia de Sibérie', 'petits', 'petit-agile', 'Taïga et forêts de Sibérie', 'RU', 40, 38, 'À l’automne, il remplit ses bajoues et entasse jusqu’à 6 kilos de graines dans son terrier pour l’hiver.', L('Eutamias sibiricus')),
  x('hamster-de-siberie', 'Hamster de Sibérie', 'petits', 'petit-placide', 'Steppes de Sibérie et de Mongolie', 'RU', 46, 30, 'On l’appelle aussi hamster russe : l’hiver, son pelage gris devient presque blanc, pour se cacher dans la neige.', L('Phodopus sungorus')),
  x('lemming-a-collier', 'Lemming à collier', 'petits', 'petit-agile', 'Toundra arctique', 'CA', 30, 40, 'Le seul rongeur qui devient blanc l’hiver ; ses griffes de devant poussent alors en forme de pelles pour creuser la neige.', L('Dicrostonyx groenlandicus')),
  // mammifères marins
  x('hv-morse', 'Morse', 'marins', 'marin-pinnipede', 'Banquise et côtes arctiques', 'RU', 78, 84, 'Son nom scientifique, Odobenus, veut dire « qui marche avec ses dents » ; ses défenses peuvent dépasser un mètre.', { ...L('Odobenus rosmarus'), ...P('2022', 'Freya, une jeune femelle qui avait pris ses quartiers sur les bateaux de plaisance du fjord d’Oslo à l’été 2022 ; une statue lui a été dédiée.') }),
  x('hv-narval', 'Narval', 'marins', 'marin-chasseur', 'Océan Arctique', 'GL', 80, 72, 'Il passe l’hiver sous la banquise de la baie de Baffin et plonge à plus de 1 500 mètres pour chasser le flétan dans le noir.', L('Monodon monoceros')),
  x('hv-beluga', 'Béluga', 'marins', 'marin-chasseur', 'Mers arctiques et estuaires', 'CA', 74, 66, 'L’été, des milliers de bélugas se rassemblent dans l’estuaire de la Churchill, au Canada, et viennent nager autour des kayaks.', { ...L('Delphinapterus leucas'), ...P('2019', 'Hvaldimir, un béluga apprivoisé portant un harnais russe, apparu en Norvège en 2019 : on l’a surnommé « le béluga espion ».') }),
  x('hv-phoque-du-groenland', 'Phoque du Groenland', 'marins', 'marin-pinnipede', 'Banquise de l’Atlantique Nord', 'CA', 52, 56, 'Il migre chaque année sur des milliers de kilomètres entre l’Arctique et les côtes du Canada, où les femelles mettent bas sur la glace.', L('Pagophilus groenlandicus')),
  x('hv-leopard-de-mer', 'Léopard de mer', 'marins', 'marin-pinnipede', 'Banquise antarctique', 'AQ', 66, 86, 'Il guette les manchots au bord de la glace, mais chasse aussi le krill, qu’il filtre entre ses dents comme une baleine.', L('Hydrurga leptonyx')),
  x('phoque-barbu', 'Phoque barbu', 'marins', 'marin-pinnipede', 'Banquise arctique', 'CA', 46, 70, 'Ses longues moustaches fouillent la vase ; sous l’eau, le mâle chante de longs trilles qui portent à 20 km.', { ...L('Erignathus barbatus'), ...P('2002', 'Tama-chan, un phoque barbu égaré dans la rivière Tama, à Tokyo, en 2002 : des foules venaient le voir, et la ville de Yokohama l’a fait habitant d’honneur.') }),
  x('phoque-du-saimaa', 'Phoque du Saimaa', 'marins', 'marin-pinnipede', 'Lac Saimaa, en Finlande', 'FI', 40, 48, 'Un phoque d’eau douce, enfermé dans un lac de Finlande depuis la fin de l’ère glaciaire ; ses petits naissent dans des abris de neige sur la glace.', L('Pusa hispida saimensis')),
  x('phoque-de-weddell', 'Phoque de Weddell', 'marins', 'marin-pinnipede', 'Sous la banquise antarctique', 'AQ', 44, 66, 'Le mammifère qui vit le plus au sud de la planète : il garde ouverts ses trous de respiration en râpant la glace avec ses dents.', L('Leptonychotes weddellii')),
  x('phoque-crabier', 'Phoque crabier', 'marins', 'marin-pinnipede', 'Banquise antarctique', 'AQ', 36, 52, 'Il ne mange presque jamais de crabes, mais du krill, qu’il filtre avec ses dents découpées comme une passoire.', L('Lobodon carcinophaga')),
  x('phoque-du-baikal', 'Phoque du Baïkal', 'marins', 'marin-pinnipede', 'Lac Baïkal', 'RU', 46, 46, 'Le seul phoque qui vit toute sa vie en eau douce ; personne ne sait comment ses ancêtres sont arrivés jusqu’au lac Baïkal.', L('Pusa sibirica')),
  x('phoque-a-capuchon', 'Phoque à capuchon', 'marins', 'marin-pinnipede', 'Banquise de l’Atlantique Nord', 'GL', 40, 70, 'Pour impressionner, le mâle gonfle un « capuchon » noir sur sa tête et fait sortir de son nez un ballon rouge.', L('Cystophora cristata')),
  x('otarie-a-fourrure-antarctique', 'Otarie à fourrure antarctique', 'marins', 'marin-pinnipede', 'Îles de l’océan Austral', 'AQ', 42, 60, 'Chassée pour sa fourrure jusqu’à presque disparaître vers 1830, elle est aujourd’hui des millions sur l’île de Géorgie du Sud.', L('Arctocephalus gazella')),
  x('lion-de-mer-de-steller', 'Lion de mer de Steller', 'marins', 'marin-pinnipede', 'Côtes du Pacifique Nord', 'US', 50, 82, 'La plus grande des otaries : le mâle pèse jusqu’à une tonne et porte une crinière comme un lion.', L('Eumetopias jubatus')),
  x('petit-rorqual-antarctique', 'Petit rorqual de l’Antarctique', 'marins', 'marin-geant', 'Océan Austral, au bord de la banquise', 'AQ', 40, 70, 'Il se faufile sous la banquise, là où les grandes baleines ne vont pas, et respire dans les fissures de la glace.', L('Balaenoptera bonaerensis')),
  // requins
  x('requin-du-groenland', 'Requin du Groenland', 'requins', 'requin-curieux', 'Eaux glacées de l’Arctique', 'GL', 62, 70, 'Le vertébré qui vit le plus longtemps : certains auraient près de 400 ans, et il ne grandit que d’un centimètre par an.', L('Somniosus microcephalus')),
  x('requin-taupe', 'Requin-taupe commun', 'requins', 'requin-rapide', 'Eaux froides de l’Atlantique Nord', 'XO', 38, 72, 'Ses muscles chauffent son sang : son corps reste jusqu’à 10 °C plus chaud que l’eau glacée qui l’entoure.', L('Lamna nasus')),
  // poissons
  x('omble-chevalier', 'Omble chevalier', 'poissons', 'poisson-rapide', 'Lacs et rivières du Grand Nord', 'IS', 36, 46, 'Le poisson d’eau douce qui vit le plus au nord ; dans les lacs des Alpes, il est arrivé avec les glaciers de l’ère glaciaire.', L('Salvelinus alpinus')),
  x('lompe', 'Lompe', 'poissons', 'poisson-etrange', 'Eaux froides de l’Atlantique Nord', 'IS', 34, 28, 'Ce poisson rond comme une boule porte sous le ventre une ventouse, pour s’accrocher aux rochers malgré les vagues.', L('Cyclopterus lumpus')),
  x('loup-atlantique', 'Loup atlantique', 'poissons', 'poisson-coriace', 'Fonds rocheux de l’Atlantique Nord', 'NO', 36, 48, 'Une sorte d’antigel l’empêche de geler dans l’eau à −1 °C ; ses grosses dents broient oursins et coquillages.', L('Anarhichas lupus')),
  // rapaces
  x('hv-harfang', 'Harfang des neiges', 'rapaces', 'rapace-nocturne', 'Toundra arctique', 'CA', 82, 72, 'Les années où les lemmings abondent, un couple peut élever 11 petits ; les mauvaises années, il ne niche pas du tout.', L('Bubo scandiacus')),
  x('pygargue-de-steller', 'Pygargue de Steller', 'rapaces', 'rapace-aigle', 'Côtes gelées d’Hokkaidō et du Kamtchatka', 'RU', 64, 84, 'Le plus lourd des aigles, jusqu’à 9 kilos ; l’hiver, des centaines viennent pêcher sur la glace de mer d’Hokkaidō.', L('Haliaeetus pelagicus')),
  x('gerfaut', 'Faucon gerfaut', 'rapaces', 'rapace-faucon', 'Toundra et falaises arctiques', 'IS', 52, 80, 'Le plus grand des faucons ; au Moyen Âge, chasser avec un gerfaut blanc était réservé aux rois.', L('Falco rusticolus')),
  x('chouette-lapone', 'Chouette lapone', 'rapaces', 'rapace-nocturne', 'Taïga de Laponie et du Canada', 'FI', 48, 64, 'Elle entend un campagnol sous 50 cm de neige, puis plonge et l’attrape à travers la neige.', L('Strix nebulosa')),
  x('grand-duc-de-blakiston', 'Grand-duc de Blakiston', 'rapaces', 'rapace-nocturne', 'Rivières d’Hokkaidō et de Sibérie', 'JP', 50, 74, 'L’un des plus grands hiboux du monde pêche des saumons l’hiver dans les rivières qui ne gèlent pas.', L('Bubo blakistoni')),
  x('buse-pattue', 'Buse pattue', 'rapaces', 'rapace-planeur', 'Toundra arctique', 'NO', 34, 56, 'Ses pattes sont couvertes de plumes jusqu’aux doigts, comme des chaussettes contre le froid.', L('Buteo lagopus')),
  x('chouette-eperviere', 'Chouette épervière', 'rapaces', 'rapace-nocturne', 'Taïga', 'FI', 30, 50, 'Elle ressemble à un épervier et chasse en plein jour, perchée à la cime des épicéas.', L('Surnia ulula')),
  // oiseaux
  x('hv-manchot-empereur', 'Manchot empereur', 'oiseaux', 'oiseau-coureur', 'Banquise antarctique', 'AQ', 90, 80, 'Pour aller de la mer à sa colonie, il glisse sur le ventre en se poussant avec ses pattes : c’est plus rapide qu’en marchant.', { ...L('Aptenodytes forsteri'), ...P('2011', 'Happy Feet, un jeune manchot égaré sur une plage de Nouvelle-Zélande en 2011, à plus de 3 000 km de chez lui ; soigné au zoo de Wellington, il a été relâché en mer.') }),
  x('manchot-royal', 'Manchot royal', 'oiseaux', 'oiseau-coureur', 'Îles de l’océan Austral', 'AQ', 70, 72, 'Le deuxième plus grand manchot ; ses poussins, couverts de duvet brun, passent tout l’hiver austral à attendre leurs parents.', { ...L('Aptenodytes patagonicus'), ...P('2008', 'Sir Nils Olav, un manchot royal du zoo d’Édimbourg, mascotte de la garde royale norvégienne : il a été fait chevalier en 2008, puis général.') }),
  x('manchot-adelie', 'Manchot Adélie', 'oiseaux', 'oiseau-coureur', 'Côtes de l’Antarctique', 'AQ', 60, 54, 'Il porte le nom de la femme de l’explorateur Dumont d’Urville ; pour bâtir son nid, il vole parfois les cailloux de ses voisins.', L('Pygoscelis adeliae')),
  x('manchot-a-jugulaire', 'Manchot à jugulaire', 'oiseaux', 'oiseau-coureur', 'Îles et côtes de l’Antarctique', 'AQ', 44, 52, 'La fine bande noire sous son menton lui donne l’air de porter un casque ; il fait plus de 10 000 micro-siestes de 4 secondes par jour.', L('Pygoscelis antarcticus')),
  x('gorfou-sauteur', 'Gorfou sauteur', 'oiseaux', 'oiseau-coureur', 'Îles rocheuses de l’océan Austral', 'AR', 46, 50, 'Avec ses sourcils jaunes en plumeau, il se déplace en sautant à pieds joints de rocher en rocher.', L('Eudyptes chrysocome')),
  x('lagopede-alpin', 'Lagopède alpin', 'oiseaux', 'oiseau-paradeur', 'Toundra et sommets enneigés', 'IS', 44, 48, 'Blanc l’hiver, brun l’été : il mue trois fois par an, et ses pieds couverts de plumes lui servent de raquettes.', L('Lagopus muta')),
  x('bruant-des-neiges', 'Bruant des neiges', 'oiseaux', 'oiseau-voyageur', 'Toundra arctique', 'GL', 36, 34, 'Le passereau qui niche le plus au nord du monde, jusqu’à la pointe nord du Groenland.', L('Plectrophenax nivalis')),
  x('grue-du-japon', 'Grue du Japon', 'oiseaux', 'oiseau-paradeur', 'Marais enneigés d’Hokkaidō', 'JP', 62, 56, 'Les couples dansent dans la neige en sautant, s’inclinant et lançant des brindilles ; au Japon, elle porte bonheur et longue vie.', L('Grus japonensis')),
  x('cygne-chanteur', 'Cygne chanteur', 'oiseaux', 'oiseau-voyageur', 'Lacs de la taïga et de l’Islande', 'IS', 44, 58, 'Son cri sonne comme une trompette ; chaque automne, il vole de l’Islande à l’Écosse au-dessus de l’océan, d’une seule traite.', L('Cygnus cygnus')),
  x('eider-a-duvet', 'Eider à duvet', 'oiseaux', 'oiseau-voyageur', 'Côtes arctiques', 'IS', 42, 46, 'La femelle tapisse son nid de son propre duvet, l’un des plus isolants du monde ; en Islande, on le récolte après le départ des petits.', L('Somateria mollissima')),
  x('mergule-nain', 'Mergule nain', 'oiseaux', 'oiseau-voyageur', 'Falaises de l’Arctique', 'GL', 32, 38, 'Ce petit pingouin de la taille d’un merle est l’un des oiseaux les plus nombreux de l’Arctique : des dizaines de millions.', L('Alle alle')),
  x('mouette-ivoire', 'Mouette ivoire', 'oiseaux', 'oiseau-voyageur', 'Banquise arctique', 'GL', 34, 36, 'La seule mouette toute blanche : elle suit les ours polaires sur la banquise pour finir leurs restes.', L('Pagophila eburnea')),
  x('oie-des-neiges', 'Oie des neiges', 'oiseaux', 'oiseau-voyageur', 'Toundra arctique', 'CA', 42, 46, 'Chaque printemps et chaque automne, des centaines de milliers font halte au Québec, sur les rives du Saint-Laurent.', L('Anser caerulescens')),
  x('petrel-des-neiges', 'Pétrel des neiges', 'oiseaux', 'oiseau-voyageur', 'Montagnes et banquise de l’Antarctique', 'AQ', 36, 40, 'Tout blanc, il niche jusqu’à des centaines de kilomètres à l’intérieur de l’Antarctique, sur des pics qui dépassent de la glace.', L('Pagodroma nivea')),
  x('labbe-antarctique', 'Labbe antarctique', 'oiseaux', 'oiseau-malin', 'Côtes de l’Antarctique', 'AQ', 34, 62, 'Un oiseau pirate : il vole les poissons des autres oiseaux et guette les œufs et les poussins des manchots.', L('Stercorarius maccormicki')),
  x('plongeon-imbrin', 'Plongeon imbrin', 'oiseaux', 'oiseau-voyageur', 'Lacs du Grand Nord canadien', 'CA', 40, 52, 'Son cri, entre le rire et le hurlement de loup, résonne la nuit sur les lacs ; il figure sur la pièce canadienne de 1 dollar, le « huard ».', L('Gavia immer')),
  x('jaseur-boreal', 'Jaseur boréal', 'oiseaux', 'oiseau-voyageur', 'Taïga', 'FI', 38, 32, 'L’hiver, des bandes descendent du Grand Nord pour manger les baies des sorbiers ; il peut en avaler un millier par jour.', L('Bombycilla garrulus')),
  x('grand-tetras', 'Grand tétras', 'oiseaux', 'oiseau-paradeur', 'Forêts de pins et taïga', 'FI', 48, 60, 'L’hiver, il ne mange presque que des aiguilles de pin ; au printemps, le mâle parade, la queue en éventail, en claquant du bec.', L('Tetrao urogallus')),
  x('cincle-plongeur', 'Cincle plongeur', 'oiseaux', 'oiseau-malin', 'Torrents de montagne', 'NO', 34, 40, 'Le seul passereau qui marche sous l’eau : il arpente le fond des torrents glacés, même en plein hiver, pour chasser les larves.', L('Cinclus cinclus')),
  x('mesange-a-tete-noire', 'Mésange à tête noire', 'oiseaux', 'oiseau-malin', 'Forêts du Canada', 'CA', 32, 30, 'Pour passer les nuits à −40 °C, elle cache des milliers de graines à l’automne et se souvient de chaque cachette.', L('Poecile atricapillus')),
  x('bec-croise-des-sapins', 'Bec-croisé des sapins', 'oiseaux', 'oiseau-malin', 'Forêts de conifères', 'FI', 30, 30, 'Son bec aux pointes croisées ouvre les pommes de pin ; il peut nicher en plein hiver, quand les graines abondent.', L('Loxia curvirostra')),
  // reptiles
  x('vipere-peliade', 'Vipère péliade', 'reptiles', 'reptile-venimeux', 'Landes et forêts jusqu’au cercle polaire', 'SE', 38, 44, 'Le serpent qui vit le plus au nord du monde, au-delà du cercle polaire ; il hiberne parfois 8 mois par an.', L('Vipera berus')),
  x('lezard-vivipare', 'Lézard vivipare', 'reptiles', 'reptile-lezard', 'Tourbières et landes jusqu’au cercle polaire', 'FI', 32, 26, 'Le reptile qui vit le plus au nord : dans le froid, il ne pond pas, ses petits naissent vivants.', L('Zootoca vivipara')),
  // amphibiens
  x('grenouille-des-bois', 'Grenouille des bois', 'amphibiens', 'amphibien-etrange', 'Forêts du Canada et de l’Alaska', 'CA', 46, 30, 'L’hiver, elle gèle entièrement : son cœur s’arrête, puis repart au printemps quand elle dégèle.', L('Lithobates sylvaticus')),
  x('salamandre-de-siberie', 'Salamandre de Sibérie', 'amphibiens', 'amphibien-etrange', 'Taïga et toundra de Sibérie', 'RU', 34, 26, 'Elle survit gelée à −35 °C pendant des mois, puis se remet à marcher au dégel.', L('Salamandrella keyserlingii')),
  // insectes et cousins
  x('bourdon-polaire', 'Bourdon polaire', 'insectes', 'insecte-colonie', 'Toundra arctique', 'CA', 30, 22, 'Pour voler par 0 °C, il fait vibrer ses muscles sans bouger les ailes et réchauffe son corps jusqu’à 35 °C.', L('Bombus polaris')),
  x('puce-des-neiges', 'Puce des neiges', 'insectes', 'insecte-colonie', 'Neige des forêts', 'US', 30, 12, 'Ce minuscule collembole sautille par milliers sur la neige à la fin de l’hiver, comme du poivre noir qui bougerait.', L('Hypogastrura nivicola')),
  x('moucheron-de-l-antarctique', 'Moucheron de l’Antarctique', 'insectes', 'insecte-voltigeur', 'Rochers gelés de l’Antarctique', 'AQ', 30, 10, 'Le seul insecte vraiment de l’Antarctique : il n’a pas d’ailes, car le vent l’emporterait.', L('Belgica antarctica')),
  x('chenille-laineuse-arctique', 'Chenille laineuse arctique', 'insectes', 'insecte-voltigeur', 'Toundra du Groenland et du Canada', 'GL', 30, 16, 'Elle gèle chaque hiver et met jusqu’à 7 ans pour devenir papillon, en ne mangeant que quelques semaines par été.', L('Gynaephora groenlandica')),
  // invertébrés
  x('ange-de-mer', 'Ange de mer', 'invertebres', 'invertebre-etrange', 'Mers glacées des deux pôles', 'XO', 34, 14, 'Ce petit escargot de mer sans coquille nage en battant de deux ailes transparentes, comme un ange.', L('Clione limacina')),
  x('araignee-de-mer-geante', 'Araignée de mer géante', 'invertebres', 'invertebre-etrange', 'Fonds de l’océan Austral', 'AQ', 30, 24, 'Dans le froid de l’Antarctique, ces cousines des araignées deviennent géantes : leurs pattes s’étendent sur 70 cm.', L('Colossendeis megalonyx')),
  x('meduse-a-criniere-de-lion', 'Méduse à crinière de lion', 'invertebres', 'invertebre-etrange', 'Mers froides de l’Arctique', 'NO', 40, 40, 'La plus grande méduse du monde : ses tentacules peuvent dépasser 30 mètres, plus qu’une baleine bleue.', L('Cyanea capillata')),
  x('ver-des-glaciers', 'Ver des glaciers', 'invertebres', 'invertebre-etrange', 'Glaciers de l’Alaska et du Canada', 'US', 28, 10, 'Ce petit ver noir vit dans la glace des glaciers et meurt si la température dépasse quelques degrés.', L('Mesenchytraeus solifugus')),
  // ferme et compagnie
  x('hv-husky', 'Husky de Sibérie', 'ferme', 'ferme-trait', 'Neige et traîneaux', 'RU', 72, 64, 'Les Tchouktches de Sibérie l’ont élevé pour tirer des traîneaux sur de longues distances, en mangeant peu.', { ...C, ...P('1925', 'Togo, le chien de tête qui a couru la plus longue étape de la course du sérum de 1925, pour sauver les enfants de Nome, en Alaska, de la diphtérie.') }),
  x('samoyede', 'Samoyède', 'ferme', 'ferme-compagnon', 'Neige et maisons', 'RU', 52, 50, 'Les Nénètses de Sibérie l’élevaient pour garder les rennes et tirer les traîneaux ; il dormait sous la tente pour tenir chaud à la famille.', C),
  x('malamute', 'Malamute d’Alaska', 'ferme', 'ferme-trait', 'Neige et traîneaux', 'US', 50, 66, 'Plus lourd et plus fort que le husky, il tirait de lourdes charges sur la glace pour le peuple inupiat des Malemiut.', C),
  x('cheval-yakoute', 'Cheval yakoute', 'ferme', 'ferme-trait', 'Plaines gelées de la Iakoutie', 'RU', 40, 60, 'Il passe l’hiver dehors par −50 °C, sans écurie : il trouve l’herbe en grattant la neige avec ses sabots.', L('Equus caballus')),
  // Icônes : espèces du froid disparues ; photo d'époque (noir et blanc) ou peinture pour celles jamais photographiées
  x('grand-pingouin', 'Grand pingouin', 'oiseaux', 'oiseau-coureur', 'Îles de l’Atlantique Nord', 'IS', 66, 60, 'Le vrai « pingouin », qui ne volait pas ; les deux derniers ont été tués en 1844 sur l’îlot d’Eldey, en Islande, pour un collectionneur.', { ...L('Pinguinus impennis'), ...D(1844) }),
  x('cormoran-de-pallas', 'Cormoran de Pallas', 'oiseaux', 'oiseau-voyageur', 'Îles du Commandeur', 'RU', 34, 46, 'Le plus grand des cormorans, presque incapable de voler, découvert par Steller en 1741 ; mangé par les chasseurs de fourrures, il a disparu vers 1850.', { ...L('Urile perspicillatus'), ...D(1850) }),
  x('otarie-du-japon', 'Otarie du Japon', 'marins', 'marin-pinnipede', 'Côtes de la mer du Japon', 'JP', 44, 62, 'Elle vivait des côtes de la Corée à celles d’Hokkaidō ; chassée pour sa graisse et sa peau, et capturée pour les cirques, la dernière a été vue en 1974, près de l’île de Rebun.', { ...L('Zalophus japonicus'), ...D(1974) }),

].map(hv);

// ───────────────────────── SÉRIE 4 · PHOTOGRAPHES ─────────────────────────
// Des photographes animaliers de la communauté : chaque carte porte la photo de l'un d'eux, et son nom. Une espèce
// déjà dans le jeu y revient avec sa photo (reprise) : mêmes textes, sans l'individu célèbre de la version Prime.
// Les espèces nouvelles ont leurs propres fiches, mesures et populations ; ESPECE_PHOTO (photographes.ts) relie les
// reprises à leur espèce.

const ph =
  (photographe: string) =>
  (athlete: Athlete): Athlete => ({ ...athlete, serie: 4, photographe });

/** Une espèce déjà dans le jeu, avec une nouvelle photo : ses textes, sans histoire Prime ni surnom. */
function reprise(id: string, espece: string, patch: Partial<Athlete> = {}): Athlete {
  const base = [...CURATED, ...HIVER].find((athlete) => athlete.id === espece);
  if (!base) throw new Error(`Série 4 : espèce inconnue ${espece}`);
  const { prime: _prime, nick: _nick, serie: _serie, ...rest } = base;
  return { ...rest, id, ...patch };
}

const PHOTOGRAPHIES: Athlete[] = [
  ...[
    x('ph-aigle-des-steppes', 'Aigle des steppes', 'rapaces', 'rapace-aigle', 'Steppe', 'KZ', 50, 86, 'Migre chaque automne des steppes d’Asie centrale jusqu’en Afrique de l’Est.', L('Aquila nipalensis')),
    reprise('ph-chat-forestier', 'chat-forestier'),
    reprise('ph-effraie-maxim', 'effraie'),
    reprise('ph-chevreuil', 'chevreuil'),
    x('ph-martre-des-pins', 'Martre des pins', 'petits', 'petit-agile', 'Forêt', 'FR', 38, 64, 'Agile comme un écureuil, elle le poursuit de branche en branche jusqu’à la cime des arbres.', L('Martes martes')),
  ].map(ph('Maxim Seddini')),
  ...[
    reprise('ph-paon', 'paon'),
    x('ph-foulque-macroule', 'Foulque macroule', 'oiseaux', 'oiseau-voyageur', 'Étangs', 'FR', 30, 40, 'Sa plaque blanche sur le front lui a valu son nom ; ses doigts sont bordés de lobes pour nager.', L('Fulica atra')),
    x('ph-aigrette-garzette', 'Aigrette garzette', 'oiseaux', 'oiseau-paradeur', 'Marais', 'FR', 36, 50, 'Ses pieds jaunes au bout de pattes noires lui servent à remuer la vase pour faire sortir les poissons.', L('Egretta garzetta')),
    reprise('ph-canard-colvert', 'canard'),
    reprise('ph-oie', 'oie'),
    x('ph-oie-cendree', 'Oie cendrée', 'oiseaux', 'oiseau-voyageur', 'Marais', 'FR', 40, 52, 'L’ancêtre de presque toutes les oies de nos fermes ; elle cacarde fort pour défendre son nid.', L('Anser anser')),
    x('ph-grand-cormoran', 'Grand cormoran', 'oiseaux', 'oiseau-voyageur', 'Lacs et côtes', 'FR', 34, 56, 'Ses plumes se mouillent pour mieux plonger : après la pêche, il les sèche ailes ouvertes au soleil.', L('Phalacrocorax carbo')),
  ].map(ph('HD Wildpix')),
  ...[
    reprise('ph-cerf-silhouette', 'cerf'),
    reprise('ph-cerf-daguet', 'cerf', { fact: 'Le jeune mâle s’appelle un daguet : ses premiers bois n’ont qu’une seule pointe.' }),
    reprise('ph-ecureuil-roux', 'ecureuil-roux'),
    reprise('ph-effraie-tom', 'effraie'),
    reprise('ph-chouette-lapone', 'chouette-lapone'),
    x('ph-chouette-hulotte', 'Chouette hulotte', 'rapaces', 'rapace-nocturne', 'Forêts et parcs', 'FR', 46, 62, 'Son « hou-hou » est en fait un duo : la femelle répond au mâle par un « kiwitt » aigu.', L('Strix aluco')),
    x('ph-mesange-bleue', 'Mésange bleue', 'oiseaux', 'oiseau-malin', 'Vergers et jardins', 'FR', 44, 30, 'Elle ne pèse que 11 grammes et peut nourrir plus de dix petits à la fois.', L('Cyanistes caeruleus')),
    reprise('ph-cheval-tom', 'cheval'),
  ].map(ph('tom_wildphotography')),
  ...[
    reprise('ph-maki-catta', 'lemur-catta'),
    reprise('ph-saimiri', 'saimiri'),
    reprise('ph-cerfs-elaphes', 'cerf', { fact: 'À l’automne, pendant le brame, les mâles croisent leurs bois pour garder leur harde.' }),
    x('ph-cerf-axis', 'Cerf axis', 'ongules', 'ongule-sprinteur', 'Forêts d’Inde', 'IN', 40, 70, 'Il garde ses taches blanches toute sa vie ; il suit les singes langurs pour manger les fruits qu’ils font tomber.', L('Axis axis')),
    reprise('ph-chevaux', 'cheval', { fact: 'Les chevaux se saluent nez contre nez : ils se reconnaissent à l’odeur de leur souffle.' }),
    x('ph-flamant-des-caraibes', 'Flamant des Caraïbes', 'oiseaux', 'oiseau-paradeur', 'Lagunes', 'CU', 40, 60, 'Le plus rouge des flamants : sa couleur vient des crevettes et des algues qu’il filtre avec son bec.', L('Phoenicopterus ruber')),
    x('ph-mouette-rieuse', 'Mouette rieuse', 'oiseaux', 'oiseau-voyageur', 'Lacs et côtes', 'FR', 40, 44, 'En hiver, son capuchon brun disparaît : il ne lui reste qu’une petite tache noire derrière l’œil.', L('Chroicocephalus ridibundus')),
    x('ph-pic-epeiche', 'Pic épeiche', 'oiseaux', 'oiseau-malin', 'Forêt', 'FR', 42, 56, 'Il tambourine sur les troncs jusqu’à vingt coups par seconde pour marquer son territoire.', L('Dendrocopos major')),
    reprise('ph-grue-cendree', 'grue'),
  ].map(ph('Paul Photographe')),
  ...[
    reprise('ph-chevre-des-montagnes', 'chevre-des-rocheuses', { last: 'Chèvre des montagnes', role: 'Falaises des Rocheuses' }),
    reprise('ph-renard-roux', 'renard-roux'),
    reprise('ph-lynx-roux', 'lynx-roux'),
    x('ph-colibri-a-gorge-rubis', 'Colibri à gorge rubis', 'oiseaux', 'oiseau-paradeur', 'Forêts et jardins', 'US', 40, 40, 'Chaque automne, ce colibri de 3 grammes traverse le golfe du Mexique d’une traite : plus de 800 km sans se poser.', L('Archilochus colubris')),
    reprise('ph-chouette-lapone-jacob', 'chouette-lapone', { fact: 'Son immense disque de plumes autour des yeux renvoie les moindres bruits vers ses oreilles.' }),
    x('ph-milan-des-marais', 'Milan des marais', 'rapaces', 'rapace-planeur', 'Marais', 'BR', 30, 56, 'Il ne mange presque que des escargots d’eau : son bec très crochu les sort de leur coquille.', L('Rostrhamus sociabilis')),
  ].map(ph('Jacob Krueger')),
  ...[
    reprise('ph-chamois', 'chamois'),
    reprise('ph-bouquetin', 'bouquetin'),
    reprise('ph-chevreuils', 'chevreuil', { fact: 'La chevrette garde ses petits de l’année avec elle jusqu’au printemps suivant.' }),
    reprise('ph-ecureuil-maxpi', 'ecureuil-roux'),
  ].map(ph('maxpi.cture')),
  ...[
    x('ph-roitelet-huppe', 'Roitelet huppé', 'oiseaux', 'oiseau-malin', 'Forêts de conifères', 'FR', 36, 28, 'Le plus petit oiseau d’Europe : il pèse 5 à 6 grammes, à peine plus qu’un morceau de sucre.', L('Regulus regulus')),
    x('ph-mesange-charbonniere', 'Mésange charbonnière', 'oiseaux', 'oiseau-malin', 'Forêts et jardins', 'FR', 46, 32, 'La plus grande mésange d’Europe : la cravate noire du mâle est plus large que celle de la femelle.', L('Parus major')),
    x('ph-rougegorge', 'Rougegorge familier', 'oiseaux', 'oiseau-malin', 'Jardins et sous-bois', 'FR', 50, 30, 'Il chante même en plein hiver, et parfois la nuit près des lampadaires des villes.', L('Erithacus rubecula')),
  ].map(ph('FOCARYN')),
  ...[
    reprise('ph-guepard', 'guepard'),
    reprise('ph-leopard', 'leopard'),
    reprise('ph-hyene', 'hyene'),
    reprise('ph-zebre', 'zebre'),
    x('ph-macaque-crabier', 'Macaque crabier', 'primates', 'primate-malin', 'Mangroves', 'TH', 52, 62, 'Malgré son nom, il mange surtout des fruits ; il nage et plonge très bien dans les mangroves.', L('Macaca fascicularis')),
    reprise('ph-serpentaire', 'serpentaire'),
    reprise('ph-baleine-a-bosse', 'baleine-a-bosse'),
  ].map(ph('wildbypierre')),
];

/** L'espèce d'une carte : elle-même, ou celle qu'une carte de la Série 4 reprend avec une autre photo. */
const espece = (athlete: Athlete) => ESPECE_PHOTO[athlete.id] ?? athlete.id;

// une espèce présente sur plusieurs continents porte le logo « Plusieurs continents » (XW) au lieu d'un drapeau
// chaque carte devient bilingue : ses textes se relisent dans la langue du joueur (voir data/en)
export const ATHLETES: Athlete[] = [...CURATED, ...RECENT_ICONS, ...HABITATS, ...MEXIQUE, ...HABITATS_MEXIQUE, ...HIVER, ...HABITATS_HIVER, ...PHOTOGRAPHIES].map((a) =>
  localize({
    ...a,
    // drapeau : un globe si l'espèce vit sur plusieurs continents, sinon le pays où elle est la plus présente
    country: CONTINENTS_MULTIPLES[espece(a)] ? 'XW' : (PAYS_PRINCIPAL[espece(a)] ?? a.country),
    role: MILIEU_CORRIGE[espece(a)] ?? a.role,
  }),
);

export const ATHLETES_BY_ID: Record<string, Athlete> = Object.fromEntries(ATHLETES.map((athlete) => [athlete.id, athlete]));
