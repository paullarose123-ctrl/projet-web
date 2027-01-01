import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { useGame, formatBalles } from '../store/game';
import { useUi } from '../store/ui';
import { ATHLETES_BY_ID } from '../data/athletes';
import { isIcon, quickSellValue, rarityOf } from '../engine/cards';
import type { CardFace } from '../engine/types';
import { Card } from '../components/Card';
import { ALL_PACK_SCENES, PackArt, boosterButton, packScene } from '../components/PackArt';
import { CardBack } from '../components/CardBack';
import { CardBackMexique } from '../components/CardBackMexique';
import { CardBackHiver } from '../components/CardBackHiver';
import { CardBackPhotographes } from '../components/CardBackPhotographes';
import { HABITATS_HIVER } from '../data/habitats';
import { serieDef, serieOf } from '../engine/series';
import { Landscape, type SceneDef } from '../components/PackScene';
import { MEXICO_SCENES, MexicoBackdrop, type MexicoScene } from '../components/MexicoBackdrop';
import { HERO_SCENE, SCREEN_SCENES } from '../art/scenes';
import { NOUVEAUX } from '../art/arenes';
import { Logo } from '../components/Logo';
import { CardStats } from '../components/CardStats';
import type { RevealTheme } from '../components/RevealFx';
import type { NatureShape } from '../components/natureShapes';
import { Confetti, type ConfettiHandle } from '../components/Confetti';
import { sfx } from '../audio/sfx';
import { useAccount } from '../store/account';
import { accountsEnabled } from '../account/supabase';
import { watchScene } from '../fluidite';
import { setCovered } from '../components/CardVideo';
import { Snowfall } from '../components/Snowfall';
import { tr } from '../i18n';
import { backKey, boosterKey, boosterTexture } from '../components/boosterTextures';

// l'ouverture en 3D (et sa bibliothèque, three.js) ne se télécharge qu'au premier booster ouvert
const Booster3D = lazy(() => import('../components/Booster3D').then((m) => ({ default: m.Booster3D })));

// pack : le sachet attend ; charging : il se charge et tremble ; tearing : il se déchire et les cartes sortent
type Stage = 'pack' | 'charging' | 'tearing' | 'cards' | 'summary';

/** Paysages possibles derrière une ouverture : tous ceux des boosters, des familles, des écrans et des nouveaux terrains de duel. */
const BACKDROPS: SceneDef[] = [...ALL_PACK_SCENES, HERO_SCENE, ...Object.values(SCREEN_SCENES), ...NOUVEAUX.map((n) => n.scene)];
/** Derrière le booster de l'Hiver : la nuit polaire de son sachet et les paysages de ses Habitats. */
const WINTER_BACKDROPS: SceneDef[] = [packScene('hiver'), ...HABITATS_HIVER.flatMap((h) => (h.habitat ? [h.habitat.scene] : []))];
let lastBackdrop = -1;
let lastMexico = -1;
let lastWinter = -1;

type Backdrop = { scene: SceneDef; seed: string; mexique?: undefined } | { mexique: MexicoScene; seed: string };

/** Un index au hasard dans [0, n), jamais deux fois de suite le même. */
function pickOther(n: number, last: number): number {
  let i = Math.floor(Math.random() * n);
  if (i === last) i = (i + 1 + Math.floor(Math.random() * (n - 1))) % n;
  return i;
}

/**
 * Un décor au hasard (jamais deux fois de suite le même), redessiné avec une graine neuve : un paysage du jeu ; pour
 * le booster du Mexique, un de ses décors (fête des morts ou nature du pays) ; pour celui de l'Hiver, un paysage
 * enneigé.
 */
function pickBackdrop(serie: number): Backdrop {
  const seed = `ouverture ${Math.random().toString(36).slice(2)}`;
  if (serie === 2) {
    lastMexico = pickOther(MEXICO_SCENES.length, lastMexico);
    return { mexique: MEXICO_SCENES[lastMexico], seed };
  }
  if (serie === 4) return { scene: packScene('photographes'), seed };
  if (serie === 3) {
    lastWinter = pickOther(WINTER_BACKDROPS.length, lastWinter);
    return { scene: WINTER_BACKDROPS[lastWinter], seed };
  }
  lastBackdrop = pickOther(BACKDROPS.length, lastBackdrop);
  return { scene: BACKDROPS[lastBackdrop], seed };
}

// Éclats projetés par la déchirure : papier crème, feuilles aux couleurs du paysage, étincelles de lumière (la même pour tous les boosters).
const BITS = Array.from({ length: 18 }, (_, i) => ({
  x: 6 + ((i * 53) % 88),
  dx: (i % 2 ? 1 : -1) * (24 + ((i * 29) % 110)),
  dy: -(70 + ((i * 41) % 130)),
  r: ((i * 73) % 300) - 150,
  d: (i % 6) * 0.025,
  s: 7 + (i % 4) * 3,
}));

// Découpe nette, bien droite, à 11,5 % du haut (plus de dents de scie) : le corps et la bande partagent le même tracé.
const TEAR_POINTS = ['0% 11.5%', '100% 11.5%'];
const BODY_CLIP = `polygon(${TEAR_POINTS.join(', ')}, 100% 100%, 0% 100%)`;
const STRIP_CLIP = `polygon(0% 0%, 100% 0%, ${TEAR_POINTS.slice().reverse().join(', ')})`;

// lueur de chaque palier, aux couleurs de sa palette de booster
const RARITY_GLOW: Record<string, string> = {
  commune: '#8fdcc5',
  'peu-commune': '#9ccbf5',
  rare: '#ffb257',
  epique: '#a98bff',
  legendaire: '#ff9a6a',
};

export function tierOf(card: CardFace): number {
  // la Série 4 (Photographes) n'a pas de raretés : toutes ses cartes se retournent simplement, sans grande révélation
  if (serieOf(ATHLETES_BY_ID[card.athleteId]) === 4) return 0;
  return rarityOf(ATHLETES_BY_ID[card.athleteId]).order;
}

export function isSpecial(card: CardFace): boolean {
  // les Habitats n'ont pas de révélation « animal » (drapeau, numéro) : ils se retournent sur place
  if (ATHLETES_BY_ID[card.athleteId].habitat) return false;
  // une Icône (espèce disparue) est la carte la plus rare du jeu : elle a toujours sa grande révélation
  return tierOf(card) >= 3 || card.variant === 'prime' || card.variant === 'anime' || isIcon(ATHLETES_BY_ID[card.athleteId]);
}

/**
 * Lumière dorée du sachet, la même pour tous les boosters : aucune couleur ne trahit la rareté des cartes avant
 * qu'on les retourne (l'intensité de la déchirure, elle, suit la meilleure carte).
 */
const MYSTERY_LIGHT = '#f6e3b0';

/** Durée de l'éclat (ms) : la lumière monte, la carte tourne et se pose, puis la lumière retombe. */
const ECLAT_MS = 5000;

/**
 * Révélation d'une carte rare : sur la nuit bleue de l'accueil où tombe la neige, une lueur douce de la couleur de la
 * carte (verte pour une Prime du Mexique, rouge pour une Animée, or pour une Légendaire…) s'allume derrière elle, et au
 * milieu la carte tourne en 3D sur elle-même, ralentit et se pose face à nous. Un toucher passe.
 */
function Eclat({ card, serie, onDone }: { card: CardFace; serie: number; onDone: () => void }) {
  const confetti = useRef<ConfettiHandle>(null);
  const done = useRef(onDone);
  done.current = onDone;
  // la carte se pose : explosion, fanfare, et feuilles, étoiles ou pétales de sa couleur projetés dans tous les sens.
  // Déclenché par la fin d'une animation CSS (et non un minuteur) pour tomber pile avec l'éclair et les rayons.
  const explode = () => {
    sfx.burst();
    sfx.fanfare();
    confetti.current?.burst(eclatConfetti(card), 180, SHOWER[themeOf(card)], true);
  };
  useEffect(() => {
    const end = window.setTimeout(() => done.current(), ECLAT_MS);
    return () => window.clearTimeout(end);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div
      className="eclat"
      style={{ ['--glow' as string]: eclatColor(card) }}
      aria-hidden="true"
      onClick={(event) => {
        event.stopPropagation();
        done.current();
      }}
    >
      {/* la nuit de l'accueil, sa neige, et derrière la carte une lueur douce de sa couleur */}
      <i className="eclat__night" />
      <Snowfall />
      <i className="eclat__glow" />
      <i className="eclat__rays" />
      <i className="eclat__flash" />
      <i className="eclat__cue" onAnimationEnd={explode} />
      <div className="eclat__stage">
        <div className="eclat__spin">
          {/* tranches de la carte : quand elle passe de profil, on voit son épaisseur */}
          <i className="eclat__edge eclat__edge--left" />
          <i className="eclat__edge eclat__edge--right" />
          {/* d'un côté le dos, de l'autre la carte en noir et blanc, qui s'éclaire à chaque tour ; la vraie face, en couleurs, n'arrive qu'au dernier tour */}
          <div className="eclat__face eclat__face--back">
            <BackOf serie={serie} />
            <i className="eclat__shade" />
          </div>
          <div className="eclat__face eclat__face--back2">
            <div className="eclat__mystery">
              <div className="eclat__blur">
                <Card card={card} size="xl" />
              </div>
            </div>
            <i className="eclat__shade" />
          </div>
          <div className="eclat__face eclat__face--front">
            <Card card={card} size="xl" />
            <i className="eclat__shade" />
          </div>
        </div>
      </div>
      <Confetti ref={confetti} />
    </div>
  );
}

/** Ordre des cartes spéciales pour choisir la lueur quand plusieurs sont révélées d'un coup. */
function specialRank(card: CardFace): number {
  if (card.variant === 'anime') return 7;
  if (card.variant === 'prime') return 6;
  if (isIcon(ATHLETES_BY_ID[card.athleteId])) return 5;
  return tierOf(card);
}

/** Couleur de la lumière de l'éclat sur la nuit bleue : comme le halo de la carte, mais plus franche pour qu'on la
 * reconnaisse d'un coup d'œil (violet pour une Épique, bleu pour une Prime de l'Hiver). */
function eclatColor(card: CardFace): string {
  if (card.variant === 'prime' && serieOf(ATHLETES_BY_ID[card.athleteId]) === 3) return '#4f9dff';
  if (card.variant === 'base' && !isIcon(ATHLETES_BY_ID[card.athleteId]) && tierOf(card) === 3) return '#9a5cff';
  return glowOf(card);
}

/** Confettis de l'explosion : ceux de la carte, en bleu glacier pour une Prime de l'Hiver. */
function eclatConfetti(card: CardFace): string[] {
  if (card.variant === 'prime' && serieOf(ATHLETES_BY_ID[card.athleteId]) === 3) return ['#4f9dff', '#9fd0ff', '#d6ecff', '#ffffff', '#2f6fd0'];
  return confettiColors(card);
}

export function glowOf(card: CardFace): string {
  // Prime : nacre rose (Série 1), verte (Mexique) ou bleue (Hiver), comme le halo de la carte
  if (card.variant === 'prime') {
    const serie = serieOf(ATHLETES_BY_ID[card.athleteId]);
    return serie === 2 ? '#7fe0a8' : serie === 3 ? '#9fd0ff' : '#f2b8cf';
  }
  if (card.variant === 'anime') return '#ff5a6e';
  if (card.variant === 'reverse') return '#e3c6ff';
  // Série 4 : la même lueur pour toutes les photos, aucune ne trahit une rareté
  if (serieOf(ATHLETES_BY_ID[card.athleteId]) === 4) return '#f6c08a';
  if (ATHLETES_BY_ID[card.athleteId].habitat) return '#e9c77b';
  // Icône : marbre blanc et or
  if (isIcon(ATHLETES_BY_ID[card.athleteId])) return '#f3dc9a';
  return RARITY_GLOW[rarityOf(ATHLETES_BY_ID[card.athleteId]).id];
}

export function confettiColors(card: CardFace): string[] {
  if (card.variant === 'prime') return ['#f2b8cf', '#f6dc95', '#a8e6d4', '#a0cdd7', '#c9aee8', '#ffffff'];
  // Animée : éclats de rubis
  if (card.variant === 'anime') return ['#d4142f', '#ff4d5e', '#ff9aa5', '#ffe3e3', '#ffffff', '#b8001f'];
  // Icône : poussière d'étoiles, ivoire, or et bleu de nuit claire
  if (isIcon(ATHLETES_BY_ID[card.athleteId])) return ['#fff3c4', '#ffffff', '#f3dc9a', '#cfe3ff', '#e0c27a'];
  // Légendaire : feuilles d'or et de feu
  if (tierOf(card) === 4) return ['#ffd76a', '#f5b041', '#ff9a6a', '#e0a93a', '#fff3c4', '#c97b2a'];
  return ['#b994ee', '#e3d2ff', '#cdb6ff', '#f0cf6a', '#a9cf7e', '#ffffff'];
}

/** Ambiance de la révélation : lucioles (Épique), feuilles d'or (Légendaire), étoiles (Icône), pétales (Prime). */
export function themeOf(card: CardFace): RevealTheme {
  if (card.variant === 'prime') return 'petales';
  if (card.variant === 'anime' || isIcon(ATHLETES_BY_ID[card.athleteId])) return 'etoiles';
  return tierOf(card) >= 4 ? 'feuilles' : 'lucioles';
}

/** Ce qui retombe à la révélation : des feuilles (lilas pour une Épique, d'or pour une Légendaire), des étoiles, des pétales. */
export const SHOWER: Record<RevealTheme, NatureShape> = { lucioles: 'feuille', feuilles: 'feuille', etoiles: 'etoile', petales: 'petale' };

// Particules de lumière qui flottent dans la scène (positions fixes, pour un rendu stable).
const DUST = Array.from({ length: 16 }, (_, i) => ({
  x: (i * 37 + 11) % 100,
  delay: -((i * 1.7) % 9),
  dur: 9 + ((i * 2.3) % 7),
  size: 2 + (i % 3),
}));

/**
 * Inclinaison 3D qui suit le pointeur : pilote --tx / --ty sur l'élément .tilt3d du conteneur. À la souris, au
 * survol ; au doigt, seulement pendant qu'il appuie (sinon l'inclinaison resterait figée après chaque toucher).
 * `strength` : 1 pour une carte, plus pour le sachet qu'on fait pivoter franchement entre ses doigts.
 */
function tilt3d(event: PointerEvent<HTMLElement>, strength = 1, around?: { left: number; top: number; width: number; height: number } | null) {
  if (event.pointerType !== 'mouse' && event.buttons === 0) return;
  const el = event.currentTarget.querySelector<HTMLElement>('.tilt3d');
  if (!el) return;
  // l'inclinaison se mesure autour de l'objet tenu (le sachet), sinon du conteneur
  const rect = around ?? event.currentTarget.getBoundingClientRect();
  const x = Math.max(-0.5, Math.min(0.5, (event.clientX - rect.left) / rect.width - 0.5));
  const y = Math.max(-0.5, Math.min(0.5, (event.clientY - rect.top) / rect.height - 0.5));
  el.style.setProperty('--tx', `${(-y * 18 * strength).toFixed(2)}deg`);
  el.style.setProperty('--ty', `${(x * 26 * strength).toFixed(2)}deg`);
  // le reflet du plastique glisse avec l'inclinaison
  el.style.setProperty('--gloss-x', `${(40 + x * 60).toFixed(1)}%`);
}

function untilt3d(event: PointerEvent<HTMLElement>) {
  const el = event.currentTarget.querySelector<HTMLElement>('.tilt3d');
  el?.style.setProperty('--tx', '0deg');
  el?.style.setProperty('--ty', '0deg');
  el?.style.removeProperty('--gloss-x');
}

/**
 * Place du sachet à l'écran, à sa taille réelle : centré là où on le voit, mais sans ses rotations (son cadre
 * transformé rétrécit quand il pivote, et le geste de déchirure raterait sa soudure).
 */
function restingRect(el: HTMLElement | null): { left: number; top: number; width: number; height: number; right: number } | null {
  if (!el) return null;
  const box = el.getBoundingClientRect();
  const width = el.offsetWidth;
  const height = el.offsetHeight;
  const left = box.left + box.width / 2 - width / 2;
  return { left, top: box.top + box.height / 2 - height / 2, width, height, right: left + width };
}

/** Petite vibration du téléphone (si l'appareil le permet). */
function buzzOnce(pattern: number | number[]) {
  try {
    navigator.vibrate?.(pattern);
  } catch {
    // vibreur indisponible
  }
}

/** Étiquette sous une carte révélée : Reverse, Nouvel habitat, sinon Nouveau ou Doublon (Habitats compris). */
function CardTag({ card }: { card: CardFace & { isNew?: boolean } }) {
  if (ATHLETES_BY_ID[card.athleteId].habitat && card.isNew) return <span className="tag tag--habitat">{tr('Nouvel habitat', 'New habitat')}</span>;
  if (card.variant === 'reverse') return <span className="tag tag--reverse">Reverse</span>;
  return <span className={`tag ${card.isNew ? 'tag--new' : 'tag--dupe'}`}>{card.isNew ? tr('Nouveau', 'New') : tr('Doublon', 'Duplicate')}</span>;
}

/** Dos de la carte : celui de sa série (le Mexique pour la Série 2, l'Hiver pour la Série 3). */
function BackOf({ serie, mixed = false }: { serie: number; mixed?: boolean }) {
  if (serie === 4) return <CardBackPhotographes />;
  if (serie === 3) return <CardBackHiver />;
  return serie === 2 ? <CardBackMexique /> : <CardBack label={mixed ? null : tr('Série 1', 'Series 1')} />;
}

export function PackOpening() {
  const opening = useGame((s) => s.opening);
  const close = useGame((s) => s.closeOpening);
  // sans compte, les cartes ne vivent que dans ce navigateur : on le dit au moment où on vient d'en gagner
  const guest = useAccount((s) => !s.session) && accountsEnabled();
  const setTab = useUi((s) => s.setTab);
  const quickSell = useGame((s) => s.quickSell);
  const freePacks = useGame((s) => s.freePacks);
  // boosters gagnés d'un coup (calendrier de l'Avent) : ils attendent leur tour après celui-ci
  const waiting = useGame((s) => s.nextOpenings.length);
  const openFreePack = useGame((s) => s.openFreePack);
  const collection = useGame((s) => s.collection);
  const openDetail = useUi((s) => s.openDetail);
  const [stage, setStage] = useState<Stage>('pack');
  const [revealed, setRevealed] = useState(0);
  // carte affichée en grand (une seule à la fois) et sortie en cours vers la suivante
  const [current, setCurrent] = useState(0);
  const [leaving, setLeaving] = useState(false);
  // carte rare retournée : une lueur de sa couleur éblouit tout l'écran
  const [eclat, setEclat] = useState<{ card: CardFace; id: number } | null>(null);
  const [soldDupes, setSoldDupes] = useState(false);
  // récapitulatif : carte dont la fiche express est affichée (par défaut la meilleure, la dernière)
  const [focus, setFocus] = useState<number | null>(null);
  const summaryStats = useRef<HTMLDivElement>(null);
  const confetti = useRef<ConfettiHandle>(null);
  // déchirure au doigt : part de la bande déjà arrachée (0 à 1), et le geste en cours
  const [rip, setRip] = useState(0);
  const ripGesture = useRef<{ startX: number; from: number; last: number; moved: boolean } | null>(null);
  // le clic qui suit un geste de déchirure ne doit pas relancer l'ouverture automatique
  const justSwiped = useRef(false);
  const packRef = useRef<HTMLButtonElement>(null);
  // ouverture en 3D : les images du booster et du dos des cartes, si ce booster a les siennes ; sinon (null)
  // l'ouverture d'avant. undefined : on les cherche encore.
  const [art3d, setArt3d] = useState<{ pack: string; back: string } | null | undefined>(undefined);

  // la première ouverture sert aussi à juger la fluidité du téléphone (mode léger à la fermeture si elle saccade)
  const isOpen = !!opening;
  useEffect(() => (isOpen ? watchScene() : undefined), [isOpen]);

  // une fois son fond opaque installé, l'ouverture cache tout le jeu : le téléphone ne dessine plus l'accueil, sa neige
  // et ses vidéos derrière elle (de la mémoire en moins pour la carte qui tourne). Rien ne change à l'écran.
  useEffect(() => {
    if (!isOpen) return;
    const timer = window.setTimeout(() => {
      document.documentElement.classList.add('sous-ouverture');
      setCovered('opening', true);
    }, 600);
    return () => {
      window.clearTimeout(timer);
      document.documentElement.classList.remove('sous-ouverture');
      setCovered('opening', false);
    };
  }, [isOpen]);

  // les images du sachet en 3D
  useEffect(() => {
    if (!opening) return;
    let live = true;
    setArt3d(undefined);
    const noWebgl = !document.createElement('canvas').getContext('webgl2');
    Promise.all([boosterTexture(boosterKey(opening.tone, opening.sport, opening.packName)), boosterTexture(backKey(opening.serie ?? 1, opening.mixed))])
      .then(([pack, back]) => live && setArt3d(pack && back && !noWebgl ? { pack, back } : null))
      .catch(() => live && setArt3d(null));
    return () => {
      live = false;
    };
  }, [opening]);

  // nouvelle ouverture : on repart du sachet fermé
  useEffect(() => {
    if (opening) {
      setStage('pack');
      setRevealed(0);
      setCurrent(0);
      setLeaving(false);
      setEclat(null);
      setSoldDupes(false);
      setFocus(null);
      setRip(0);
    }
  }, [opening]);

  const cards = opening?.cards ?? [];
  // intensité de la déchirure : 0 commune → 4 légendaire, 5 Icône ou Prime (sans couleur : rien ne dévoile la carte)
  const intensity = useMemo(() => Math.max(0, ...cards.map((c) => (c.variant === 'prime' || c.variant === 'anime' ? 5 : tierOf(c)))), [cards]);
  // un fond différent à chaque ouverture
  const backdrop = useMemo(() => (opening ? pickBackdrop(opening.serie ?? 1) : null), [opening]);

  /** Carte rare : tout l'écran s'illumine de sa couleur et elle tourne en 3D au milieu (la carte du plateau se
   *  retourne dessous, on la retrouve quand la lumière retombe). */
  const eclatFor = useCallback((card: CardFace) => {
    sfx.whoosh();
    setEclat({ card, id: Date.now() });
  }, []);

  const revealNext = useCallback(() => {
    if (!opening || revealed >= cards.length) return;
    const card = cards[revealed];
    sfx.flip();
    window.setTimeout(() => sfx.reveal(tierOf(card)), 250);
    if (isSpecial(card)) eclatFor(card);
    setRevealed((r) => r + 1);
  }, [opening, revealed, cards, eclatFor]);

  // un clic : retourne la carte affichée ; clic suivant : elle sort et la suivante entre
  const advance = useCallback(() => {
    if (stage !== 'cards' || leaving || !cards.length) return;
    if (revealed <= current) {
      revealNext();
      return;
    }
    if (current >= cards.length - 1) {
      setStage('summary');
      return;
    }
    setLeaving(true);
    sfx.deal();
    window.setTimeout(() => {
      setCurrent((c) => c + 1);
      setLeaving(false);
    }, 480);
  }, [stage, leaving, cards.length, revealed, current, revealNext]);

  const revealAll = useCallback(() => {
    if (revealed >= cards.length) return;
    sfx.flip();
    const rest = cards.slice(revealed);
    sfx.reveal(Math.max(...rest.map(tierOf)));
    // la lueur de la plus belle carte révélée d'un coup (Animée ou Prime d'abord, sinon la plus rare)
    const best = rest.filter(isSpecial).sort((a, b) => specialRank(b) - specialRank(a))[0];
    if (best) eclatFor(best);
    setRevealed(cards.length);
    setCurrent(cards.length - 1);
    window.setTimeout(() => setStage('summary'), best ? 5300 : 900);
  }, [revealed, cards, eclatFor]);

  useEffect(() => {
    if (!opening) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && stage === 'summary' && !useUi.getState().detail) close();
      const onButton = event.target instanceof HTMLElement && event.target.closest('button');
      if (stage === 'cards' && !onButton && (event.key === ' ' || event.key === 'Enter' || event.key === 'ArrowRight')) {
        event.preventDefault();
        advance();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [opening, stage, close, advance]);

  if (!opening) return null;

  // la bande arrachée, puis la suite : faisceau, éclats, les cartes qui sortent du sachet
  const burstOpen = () => {
    sfx.tear();
    buzzOnce([18, 40, 30]);
    setStage('tearing');
    window.setTimeout(() => sfx.burst(), 380);
    window.setTimeout(() => sfx.deal(), 700);
    window.setTimeout(() => {
      setStage('cards');
      sfx.deal();
    }, 1750);
  };

  // ouverture en 3D : la bande part (Booster3D a sa propre chronologie), puis les cartes quand le sachet a quitté l'écran
  const tear3d = () => {
    sfx.tear();
    buzzOnce([18, 40, 30]);
    setStage('tearing');
    window.setTimeout(() => sfx.burst(), 300);
    window.setTimeout(() => sfx.deal(), 900);
  };
  const done3d = () => {
    setStage('cards');
    sfx.deal();
  };

  const tear = () => {
    if (stage !== 'pack') return;
    // 1. le sachet se charge : il tremble de plus en plus, la couture s'illumine (même lumière pour tous les boosters)
    // 2. la bande s'arrache d'une découpe nette, des éclats volent, un faisceau de lumière jaillit
    // 3. les cartes montent hors du sachet, puis le sachet retombe et s'éloigne
    const charge = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 850;
    setStage('charging');
    if (charge) sfx.drumroll(charge / 1000);
    window.setTimeout(burstOpen, charge);
  };

  // Comme un vrai booster : on peut l'ouvrir en glissant le doigt (ou la souris, bouton appuyé) le long de la
  // soudure du haut. La bande se décolle à mesure, la lumière filtre par la fente ; passé les trois quarts, ou si on
  // lâche après la moitié, elle part d'un coup. Un simple toucher garde l'ouverture automatique.
  // Le geste part de n'importe où sur l'écran (le sachet penche et bouge : viser exactement sa soudure serait
  // difficile), pourvu qu'il commence dans la bande du haut du sachet, un peu débordée.
  const onPackDown = (event: PointerEvent<HTMLDivElement>) => {
    justSwiped.current = false;
    const rect = restingRect(packRef.current);
    if (stage !== 'pack' || !rect) return;
    const inBand =
      event.clientY > rect.top - rect.height * 0.12 &&
      event.clientY < rect.top + rect.height * 0.3 &&
      event.clientX > rect.left - rect.width * 0.12 &&
      event.clientX < rect.right + rect.width * 0.12;
    if (!inBand) return;
    // l'écran entier reçoit déjà les mouvements : pas besoin de capturer le pointeur
    ripGesture.current = { startX: event.clientX, from: rip, last: rip, moved: false };
  };
  const onPackMove = (event: PointerEvent<HTMLDivElement>) => {
    const gesture = ripGesture.current;
    // hors d'un geste de déchirure, le sachet s'incline sous le pointeur (et pivote sous le doigt)
    if (!gesture || stage !== 'pack') {
      tilt3d(event, 1.4, restingRect(packRef.current));
      return;
    }
    const width = restingRect(packRef.current)?.width ?? 250;
    const next = Math.min(1, Math.max(gesture.from, gesture.from + Math.abs(event.clientX - gesture.startX) / width));
    if (next - gesture.last >= 0.08) {
      sfx.rip();
      gesture.last = next;
    }
    if (next > gesture.from + 0.04) gesture.moved = true;
    setRip(next);
    if (next >= 0.75) {
      ripGesture.current = null;
      justSwiped.current = true;
      setRip(1);
      burstOpen();
    }
  };
  const onPackUp = (event: PointerEvent<HTMLDivElement>) => {
    untilt3d(event);
    const gesture = ripGesture.current;
    ripGesture.current = null;
    if (!gesture || stage !== 'pack' || !gesture.moved) return;
    justSwiped.current = true;
    if (rip >= 0.5) {
      setRip(1);
      burstOpen();
    }
  };
  const onPackClick = () => {
    if (justSwiped.current) return;
    tear();
  };

  // une Reverse n'est jamais comptée comme doublon à revendre
  const dupes = cards.filter((c) => !c.isNew && c.variant !== 'reverse');
  const ownedDupes = dupes.filter((c) => collection.some((o) => o.uid === c.uid && !o.locked));
  const dupesValue = ownedDupes.reduce((sum, c) => sum + quickSellValue(ATHLETES_BY_ID[c.athleteId], c.variant), 0);
  const isFree = opening.packName === 'Booster gratuit' || opening.packName === 'Free booster';
  const serie = opening.serie ?? 1;
  // dos et tranches du sachet aux couleurs de son paysage
  const palette = packScene(opening.tone, opening.sport).palette;
  const focusIndex = focus ?? cards.length - 1;
  const focusCard = cards[focusIndex];
  const focusOwned = focusCard ? collection.find((c) => c.uid === focusCard.uid) : undefined;
  const packStage = stage === 'pack' || stage === 'charging' || stage === 'tearing';
  const with3d = !!art3d && packStage;
  // le temps de savoir si la 3D est là, l'ancien sachet reste caché (il ne doit pas apparaître puis disparaître)
  const hide2d = art3d !== null;

  return (
    // le sachet s'ouvre toujours dans la même lumière dorée ; seule la force de la déchirure suit la meilleure carte
    <div
      className={`opening opening--${stage} opening--t${intensity}${hide2d ? ' opening--3d' : ''}${serie === 4 ? ' opening--photo' : ''}`}
      style={{ ['--teaser' as string]: MYSTERY_LIGHT }}
      // le sachet se manipule de tout l'écran : il penche sous le pointeur, et se déchire d'un geste sur sa soudure
      onPointerDown={packStage && !hide2d ? onPackDown : undefined}
      onPointerMove={packStage && !hide2d ? onPackMove : undefined}
      onPointerUp={packStage && !hide2d ? onPackUp : undefined}
      onPointerCancel={packStage && !hide2d ? onPackUp : undefined}
      onPointerLeave={packStage && !hide2d ? untilt3d : undefined}
    >
      {/* un décor tiré au hasard, en grand, derrière toute l'ouverture */}
      <div className="opening__backdrop" aria-hidden="true">
        {backdrop?.mexique && <MexicoBackdrop className="opening__scene" scene={backdrop.mexique} seed={backdrop.seed} />}
        {backdrop && !backdrop.mexique && <Landscape className="opening__scene" scene={backdrop.scene} seed={backdrop.seed} />}
      </div>
      <div className="opening__rays" aria-hidden="true" />
      <div className="opening__dust" aria-hidden="true">
        {DUST.map((d, i) => (
          <i key={i} style={{ left: `${d.x}%`, animationDelay: `${d.delay}s`, animationDuration: `${d.dur}s`, width: d.size, height: d.size }} />
        ))}
      </div>
      {with3d && (
        <Suspense fallback={null}>
          <Booster3D
            packUrl={art3d.pack}
            backUrl={art3d.back}
            near={palette.near}
            spot={packRef}
            onFail={() => setArt3d(null)}
            onRip={() => sfx.rip()}
            onTear={tear3d}
            onDone={done3d}
          />
        </Suspense>
      )}
      {packStage && (
        <div className="opening__stage">
          {/* halo derrière le sachet, onde au sol quand il atterrit, ombre portée qui suit son balancement */}
          <div className="opening__halo" aria-hidden="true" />
          <div className="opening__ring" aria-hidden="true" />
          <div className="opening__shadow3d" aria-hidden="true" />
          <button
            type="button"
            ref={packRef}
            className={`opening__pack3d${rip > 0 && stage === 'pack' ? ' is-ripping' : ''}`}
            onClick={onPackClick}
            aria-label={tr(`Ouvrir le ${opening.packName}`, `Open the ${opening.packName}`)}
            style={{ ['--pack-near' as string]: palette.near, ['--pack-far' as string]: palette.far, ['--rip' as string]: rip }}
          >
            {/* sachet en volume : face avant (corps + bande du haut qui s'arrache), face arrière, tranches */}
            <span className="pack3d-float">
              <span className="pack3d tilt3d">
                {/* les cartes, serrées dans le sachet entre les deux faces */}
                <span className="pack3d__cards" aria-hidden="true">
                  {Array.from({ length: 5 }, (_, i) => (
                    <BackOf key={i} serie={serie} mixed={opening.mixed} />
                  ))}
                </span>
                <span className="pack3d__face pack3d__front">
                  <span className="pack3d__body" style={{ clipPath: BODY_CLIP }}>
                    <PackArt tone={opening.tone} name={opening.packName} title={isFree ? serieDef(serie).name : undefined} sport={opening.sport} size={cards.length} />
                  </span>
                  <span className="pack3d__strip" aria-hidden="true" style={{ clipPath: STRIP_CLIP }}>
                    <PackArt tone={opening.tone} name={opening.packName} title={isFree ? serieDef(serie).name : undefined} sport={opening.sport} size={cards.length} />
                  </span>
                  {/* couture qui s'illumine pendant la charge */}
                  <span className="pack3d__seam" aria-hidden="true" />
                </span>
                <span className="pack3d__face pack3d__back" aria-hidden="true">
                  <Logo />
                  <small>Série {serie} · 2026</small>
                </span>
                <span className="pack3d__side pack3d__side--left" aria-hidden="true" />
                <span className="pack3d__side pack3d__side--right" aria-hidden="true" />
                <span className="pack3d__side pack3d__side--top" aria-hidden="true" />
                <span className="pack3d__side pack3d__side--bottom" aria-hidden="true" />
                {/* la fente qui s'ouvre sous le doigt, et la lumière qui en filtre */}
                <span className="pack3d__slit" aria-hidden="true" />
                <span className="pack3d__light" aria-hidden="true" />
                {/* faisceau qui jaillit de l'ouverture et éclats de la déchirure */}
                <span className="pack3d__beam" aria-hidden="true" />
                <span className="pack3d__bits" aria-hidden="true">
                  {BITS.map((b, i) => (
                    <i
                      key={i}
                      style={{
                        ['--x' as string]: `${b.x}%`,
                        ['--dx' as string]: `${b.dx}px`,
                        ['--dy' as string]: `${b.dy}px`,
                        ['--r' as string]: `${b.r}deg`,
                        ['--d' as string]: `${b.d}s`,
                        ['--s' as string]: `${b.s}px`,
                      }}
                    />
                  ))}
                </span>
              </span>
            </span>
          </button>
          <div className="opening__flash" aria-hidden="true" />
          <p className="opening__hint">{stage === 'pack' ? hide2d ? tr('Glisse le doigt sur le trait pour ouvrir le booster', 'Swipe along the line to open the pack') : tr('Glisse sur le haut du pack pour le déchirer, ou touche-le', 'Swipe across the top of the pack to tear it, or tap it') : ''}</p>
        </div>
      )}

      {stage === 'cards' && cards[current] && (
        <div className="opening__cards opening__cards--single">
          <p className="opening__progress">
            {opening.packName} · {tr(`carte ${current + 1} sur ${cards.length}`, `card ${current + 1} of ${cards.length}`)}
          </p>

          {/* une seule carte, en grand : clic pour la retourner, puis pour passer à la suivante */}
          <div className="opening__spot" onPointerMove={tilt3d} onPointerLeave={untilt3d}>
            {(() => {
              const card = cards[current];
              const flipped = revealed > current;
              return (
                <div
                  key={card.uid}
                  className={`stage-card${flipped ? ' is-flipped' : ''}${leaving ? ' is-leaving' : ''}${!flipped && isSpecial(card) ? ' is-special' : ''}${current === 0 && !flipped ? ' is-first' : ''}`}
                  style={{ ['--glow' as string]: glowOf(card) }}
                  onClick={advance}
                  role="button"
                  tabIndex={-1}
                  aria-label={flipped ? tr('Carte suivante', 'Next card') : tr('Retourner la carte', 'Flip the card')}
                >
                  {/* inclinaison qui suit la souris, flottement lent, puis retournement en 3D */}
                  <div className="stage-card__tilt tilt3d">
                    <div className="stage-card__float">
                      <div className="flip__inner">
                        <div className="flip__back">
                          {/* le dos du booster, pas celui de la carte : dans un pack qui mêle les séries, le dos ne dévoile rien */}
                          <BackOf serie={serie} mixed={opening.mixed} />
                        </div>
                        <div className="flip__front">
                          <Card card={card} size="xl" />
                          {flipped && <CardTag card={card} />}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}
            <div className="opening__shadow" aria-hidden="true" />
          </div>

          <p className="opening__hint opening__hint--cards">
            {revealed <= current
              ? tr('Touche la carte pour la retourner', 'Tap the card to flip it')
              : current < cards.length - 1
                ? tr('Touche pour la carte suivante', 'Tap for the next card')
                : tr('Touche pour voir le récapitulatif', 'Tap to see the summary')}
          </p>

          {/* les cartes du paquet en miniature : révélées, en cours, à venir */}
          <div className="opening__tray" aria-hidden="true">
            {cards.map((card, i) => (
              <div key={card.uid} className={`tray-slot${i === current ? ' is-current' : ''}${i < revealed ? ' is-revealed' : ''}`}>
                {i < revealed ? <Card card={card} size="xs" /> : <BackOf serie={serie} mixed={opening.mixed} />}
              </div>
            ))}
          </div>

          <div className="opening__actions">
            <button type="button" className={`btn btn--primary btn--lg ${boosterButton(serie)}`} onClick={advance} disabled={leaving}>
              {revealed <= current ? tr('Retourner', 'Flip') : current < cards.length - 1 ? tr('Suivante', 'Next') : tr('Récapitulatif', 'Summary')}
            </button>
            <button type="button" className="btn btn--ghost" onClick={revealAll} disabled={revealed >= cards.length}>
              {tr('Tout révéler', 'Reveal all')}
            </button>
          </div>
          {revealed > current && (
            <div className="opening__stats">
              <CardStats card={cards[current]}>
                {collection.some((c) => c.uid === cards[current].uid) && (
                  <div className="card-stats__actions">
                    <button
                      type="button"
                      className="btn btn--ghost btn--sm"
                      onClick={() => openDetail({ card: collection.find((c) => c.uid === cards[current].uid)! })}
                    >
                      {tr('Fiche complète', 'Full card')}
                    </button>
                  </div>
                )}
              </CardStats>
            </div>
          )}
        </div>
      )}

      {eclat && <Eclat key={eclat.id} card={eclat.card} serie={serie} onDone={() => setEclat(null)} />}

      {stage === 'summary' && (
        <div className="opening__summary" role="dialog" aria-modal="true" aria-labelledby="summary-heading">
          <h2 id="summary-heading">{opening.packName}</h2>
          <p className="muted">
            {tr(
              `${cards.filter((c) => c.isNew).length} nouvelle${cards.filter((c) => c.isNew).length > 1 ? 's' : ''} carte${cards.filter((c) => c.isNew).length > 1 ? 's' : ''} · ${dupes.length} doublon${dupes.length > 1 ? 's' : ''}`,
              `${cards.filter((c) => c.isNew).length} new card${cards.filter((c) => c.isNew).length === 1 ? '' : 's'} · ${dupes.length} duplicate${dupes.length === 1 ? '' : 's'}`,
            )}
          </p>
          {guest && (
            <div className="save-alert" role="alert">
              <p>
                {tr(
                  <>
                    <b>Tes cartes ne sont pas encore sauvegardées !</b> Crée un compte gratuit (un pseudo, un mot de passe) pour ne jamais les perdre et
                    les retrouver sur tous tes appareils.
                  </>,
                  <>
                    <b>Your cards are not saved yet!</b> Create a free account (a username, a password) so you never lose them and find them on all your
                    devices.
                  </>,
                )}
              </p>
              <button
                type="button"
                className="btn btn--danger btn--sm"
                onClick={() => {
                  close();
                  setTab('profil');
                }}
              >
                {tr('Créer mon compte', 'Create my account')}
              </button>
            </div>
          )}
          <div className="opening__grid">
            {cards.map((card, i) => (
              <div key={card.uid} className={`opening__cell${i === focusIndex ? ' is-focus' : ''}`}>
                <Card
                  card={card}
                  size="sm"
                  onClick={() => {
                    setFocus(i);
                    // sur téléphone, la fiche est sous les cartes : on l'amène à l'écran
                    const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
                    requestAnimationFrame(() => summaryStats.current?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'nearest' }));
                  }}
                />
                <CardTag card={card} />
              </div>
            ))}
          </div>
          <div className="opening__actions">
            {ownedDupes.length > 0 && !soldDupes && (
              <button
                type="button"
                className="btn btn--gold"
                onClick={() => {
                  quickSell(ownedDupes.map((c) => c.uid));
                  setSoldDupes(true);
                }}
              >
                {tr('Vendre les doublons', 'Sell the duplicates')} ({formatBalles(dupesValue)})
              </button>
            )}
            {waiting > 0 ? (
              <button
                type="button"
                className={`btn btn--primary ${boosterButton(serie)}`}
                onClick={() => {
                  sfx.whoosh();
                  close();
                }}
              >
                {tr('Booster suivant', 'Next booster')} ({waiting})
              </button>
            ) : isFree && freePacks > 0 && (
              <button
                type="button"
                className={`btn btn--primary ${boosterButton(serie)}`}
                onClick={() => {
                  sfx.whoosh();
                  openFreePack(serie);
                }}
              >
                {tr('Ouvrir le suivant', 'Open the next one')} ({freePacks})
              </button>
            )}
            {waiting === 0 && (
              <button type="button" className="btn btn--ghost" onClick={close}>
                {tr('Terminer', 'Done')}
              </button>
            )}
          </div>
          {focusCard && (
            <div ref={summaryStats} className="opening__stats">
              <CardStats card={focusCard}>
                {focusOwned && (
                  <div className="card-stats__actions">
                    <button type="button" className="btn btn--ghost btn--sm" onClick={() => openDetail({ card: focusOwned })}>
                      {tr('Fiche complète', 'Full card')}
                    </button>
                  </div>
                )}
              </CardStats>
            </div>
          )}
        </div>
      )}
      <Confetti ref={confetti} />
    </div>
  );
}
