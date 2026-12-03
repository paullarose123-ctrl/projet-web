import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { useGame, formatBalles } from '../store/game';
import { useUi } from '../store/ui';
import { ATHLETES_BY_ID } from '../data/athletes';
import { SPORTS } from '../data/sports';
import { collectionNumber, isIcon, quickSellValue, rarityOf } from '../engine/cards';
import type { CardFace } from '../engine/types';
import { Card } from '../components/Card';
import { ALL_PACK_SCENES, PackArt, boosterButton, packScene } from '../components/PackArt';
import { CardBack } from '../components/CardBack';
import { CardBackMexique } from '../components/CardBackMexique';
import { CardBackHiver } from '../components/CardBackHiver';
import { HABITATS_HIVER } from '../data/habitats';
import { serieDef, serieOf } from '../engine/series';
import { Landscape, type SceneDef } from '../components/PackScene';
import { MEXICO_SCENES, MexicoBackdrop, type MexicoScene } from '../components/MexicoBackdrop';
import { HERO_SCENE, SCREEN_SCENES } from '../art/scenes';
import { NOUVEAUX } from '../art/arenes';
import { Logo } from '../components/Logo';
import { Flag, countryName } from '../components/Flag';
import { CardStats } from '../components/CardStats';
import { SportIcon } from '../components/SportIcon';
import { RevealFx, type RevealTheme } from '../components/RevealFx';
import type { NatureShape } from '../components/natureShapes';
import { Confetti, type ConfettiHandle } from '../components/Confetti';
import { sfx } from '../audio/sfx';
import { usePhoto } from '../photos';
import { useAccount } from '../store/account';
import { accountsEnabled } from '../account/supabase';
import { watchScene } from '../fluidite';

// pack : le sachet attend ; charging : il se charge et tremble ; tearing : il se déchire et les cartes sortent
type Stage = 'pack' | 'charging' | 'tearing' | 'cards' | 'walkout' | 'summary';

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

// Déchirure en dents de scie à 11,5 % du haut : le corps et la bande partagent le même tracé.
const TEAR_POINTS = Array.from({ length: 21 }, (_, i) => `${i * 5}% ${(11.5 + (i % 2 ? 0.9 : -0.6) * (i % 3 ? 1 : 0.6)).toFixed(2)}%`);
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
/** étincelles de la révélation avant que la carte se retourne : dorées, quelle que soit la rareté */
const MYSTERY_FX = [MYSTERY_LIGHT, '#ffffff', '#f3dc9a', '#e9c77b'];

export function glowOf(card: CardFace): string {
  // Prime : nacre rose (Série 1), verte (Mexique) ou bleue (Hiver), comme le halo de la carte
  if (card.variant === 'prime') {
    const serie = serieOf(ATHLETES_BY_ID[card.athleteId]);
    return serie === 2 ? '#7fe0a8' : serie === 3 ? '#9fd0ff' : '#f2b8cf';
  }
  if (card.variant === 'anime') return '#ff5a6e';
  if (card.variant === 'reverse') return '#e3c6ff';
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
  if (ATHLETES_BY_ID[card.athleteId].habitat && card.isNew) return <span className="tag tag--habitat">Nouvel habitat</span>;
  if (card.variant === 'reverse') return <span className="tag tag--reverse">Reverse</span>;
  return <span className={`tag ${card.isNew ? 'tag--new' : 'tag--dupe'}`}>{card.isNew ? 'Nouveau' : 'Doublon'}</span>;
}

/** Dos de la carte : celui de sa série (le Mexique pour la Série 2, l'Hiver pour la Série 3). */
function BackOf({ serie, mixed = false }: { serie: number; mixed?: boolean }) {
  if (serie === 3) return <CardBackHiver />;
  return serie === 2 ? <CardBackMexique /> : <CardBack label={mixed ? null : 'Série 1'} />;
}

function Walkout({ card, serie, onDone }: { card: CardFace; serie: number; onDone: () => void }) {
  const athlete = ATHLETES_BY_ID[card.athleteId];
  const rarity = rarityOf(athlete);
  const [step, setStep] = useState(0);
  const confetti = useRef<ConfettiHandle>(null);
  const prime = card.variant === 'prime';
  const anime = card.variant === 'anime';
  const icon = isIcon(athlete);
  const title = prime ? 'PRIME' : anime ? 'ANIMÉE' : icon ? 'ICÔNE' : rarity.name.toUpperCase();
  const photo = usePhoto(athlete);
  const silhouette = photo.src && photo.cutout ? photo.src : null;
  // étapes : 0 pays, 1 famille, 2 numéro, (2.5 ombre de l'animal si photo détourée), 3 la carte tourne et se révèle
  const [shadow, setShadow] = useState(false);
  // à l'étape 3 : « spin » la carte tourne sur son dos, « landed » elle est retournée face à nous
  const [landed, setLanded] = useState(false);
  // la couleur de la carte n'éclate qu'au moment où elle se montre (un peu après le début du retournement)
  const [bright, setBright] = useState(false);
  const theme = themeOf(card);
  const fxColors = useMemo(() => [glowOf(card), ...confettiColors(card)], [card]);
  // téléphone : la carte seule, bien centrée ; la fiche s'ouvre à la demande
  const phone = typeof window !== 'undefined' && window.matchMedia?.('(max-width: 760px)').matches;
  const calm = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const [showStats, setShowStats] = useState(false);

  useEffect(() => {
    if (step >= 3) return;
    if (step === 0) sfx.drumroll(silhouette ? 3.6 : 2.6);
    const id = window.setTimeout(
      () => {
        if (step === 2 && silhouette && !shadow) {
          setShadow(true);
          return;
        }
        setStep((s) => s + 1);
      },
      step === 0 ? 1100 : 950,
    );
    return () => window.clearTimeout(id);
  }, [step, silhouette, shadow]);

  useEffect(() => {
    if (!shadow) return;
    sfx.burst();
    const id = window.setTimeout(() => setStep(3), 1100);
    return () => window.clearTimeout(id);
  }, [shadow]);

  // la carte tourne de plus en plus vite sur son dos, puis ralentit et se retourne face à nous
  useEffect(() => {
    if (step !== 3 || landed) return;
    const id = window.setTimeout(() => setLanded(true), calm ? 0 : 1150);
    return () => window.clearTimeout(id);
  }, [step, landed, calm]);

  useEffect(() => {
    if (step > 0 && step < 3) sfx.pulse();
    if (step === 3 && !landed) sfx.whoosh();
  }, [step, landed]);

  useEffect(() => {
    if (!landed || bright) return;
    const id = window.setTimeout(() => setBright(true), calm ? 0 : 550);
    return () => window.clearTimeout(id);
  }, [landed, bright, calm]);

  useEffect(() => {
    if (!bright) return;
    sfx.fanfare();
    confetti.current?.burst(confettiColors(card), rarity.order === 4 || prime || icon ? 70 : 44, SHOWER[themeOf(card)]);
  }, [bright, card, prime, icon, rarity.order]);

  const skip = useCallback(() => {
    if (step < 3) setStep(3);
    else if (!landed) setLanded(true);
    else onDone();
  }, [step, landed, onDone]);

  // jusqu'à la révélation, une lumière dorée qui ne trahit pas la rareté ; ensuite, la couleur de la carte
  const mystery = !bright;
  const look = mystery ? 'mystere' : prime || anime ? 'prime' : rarity.id;
  // trois indices sous la carte, un de plus à chaque étape (le pays tout de suite)
  const hints = [
    { key: 'pays', shown: true, body: <><Flag code={athlete.country} className="walkout__hint-flag" /> {countryName(athlete.country)}</> },
    { key: 'famille', shown: step >= 1, body: <><SportIcon sport={athlete.sport} className="walkout__hint-icon" /> {SPORTS[athlete.sport].name}</> },
    { key: 'numero', shown: step >= 2, body: <>N° {collectionNumber(athlete)}</> },
  ];

  return (
    <div
      className={`walkout walkout--${look}${anime && !mystery ? ' walkout--anime' : ''} walkout--step-${step}${step === 3 ? (landed ? ' is-landed' : ' is-spinning') : ''}`}
      style={{ ['--beam' as string]: mystery ? MYSTERY_LIGHT : glowOf(card), ['--charge' as string]: shadow ? 4 : step }}
      role="dialog"
      aria-modal="true"
      aria-label={`Révélation ${title}`}
      onClick={skip}
    >
      {/* le paysage de la famille, d'abord dans la pénombre, puis éclairé quand la carte se retourne */}
      <Landscape className="walkout__scene" scene={packScene('sport', athlete.sport)} seed={`Pack ${SPORTS[athlete.sport].name}`} />
      <div className="walkout__sky" aria-hidden="true" />
      {/* rayons et soleil cerclé d'anneaux, comme sur les boosters : il se lève quand la carte se retourne */}
      <div className="walkout__rays" aria-hidden="true" />
      <div className="walkout__sun" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
      {/* étincelles aspirées vers la carte, puis gerbe et ambiance de la rareté (lucioles, feuilles d'or, étoiles, pétales) */}
      <RevealFx phase={bright ? 'burst' : 'charge'} colors={bright ? fxColors : MYSTERY_FX} intensity={rarity.order === 4 || prime || icon ? 1.5 : 1} theme={theme} />
      <div className="walkout__floor" aria-hidden="true" />
      <div className="walkout__wave" key={`wave-${step}-${shadow}-${bright}`} aria-hidden="true" />
      {bright && <div className="walkout__flash" aria-hidden="true" />}
      <div className="walkout__reveal">
        <div className="walkout__crest">
          {landed && (
            <p className="walkout__title" data-text={title}>
              {title}
            </p>
          )}
        </div>
        <div className="walkout__body">
          <div className="walkout__hero">
            {landed && <div className="walkout__aura" aria-hidden="true" />}
            {/* la carte, vue de dos : elle flotte, frémit à chaque indice, puis tourne et se retourne */}
            <div className="walkout__float" key={step < 3 ? `tick-${step}-${shadow}` : 'reveal'}>
              <div className="walkout__spin">
                <div className="walkout__face walkout__face--back" aria-hidden="true">
                  <BackOf serie={serie} />
                  <div className="walkout__seep" />
                  {shadow && silhouette && (
                    <div className="walkout__shade">
                      <img src={silhouette} alt="" />
                    </div>
                  )}
                </div>
                <div className="walkout__face walkout__face--front">
                  <Card card={card} size="xl" tilt={landed} className="walkout__card" />
                </div>
              </div>
            </div>
          </div>
          {/* lire la fiche ne ferme pas la révélation ; sur téléphone, elle s'ouvre à la demande */}
          {landed && (showStats || !phone) && (
            <div className="walkout__stats" onClick={(event) => event.stopPropagation()}>
              <CardStats card={card} />
            </div>
          )}
        </div>
        {!landed && (
          <ul className="walkout__hints" aria-live="polite">
            {hints.map((hint) => (
              <li key={hint.key} className={`walkout__hint${hint.shown ? ' is-shown' : ''}`}>
                {hint.shown ? hint.body : '?'}
              </li>
            ))}
          </ul>
        )}
        {landed && (
          <div className="walkout__actions">
            <button type="button" className={`btn btn--primary ${boosterButton(serie)}`} onClick={onDone}>
              Continuer
            </button>
            {phone && !showStats && (
              <button
                type="button"
                className="btn btn--ghost"
                onClick={(event) => {
                  event.stopPropagation();
                  setShowStats(true);
                }}
              >
                Voir la fiche
              </button>
            )}
          </div>
        )}
      </div>
      {!landed && (
        <button
          type="button"
          className="walkout__skip"
          onClick={(event) => {
            event.stopPropagation();
            if (step < 3) setStep(3);
            else setLanded(true);
          }}
        >
          Passer
        </button>
      )}
      <Confetti ref={confetti} />
    </div>
  );
}

export function PackOpening() {
  const opening = useGame((s) => s.opening);
  const close = useGame((s) => s.closeOpening);
  // sans compte, les cartes ne vivent que dans ce navigateur : on le dit au moment où on vient d'en gagner
  const guest = useAccount((s) => !s.session) && accountsEnabled();
  const setTab = useUi((s) => s.setTab);
  const quickSell = useGame((s) => s.quickSell);
  const freePacks = useGame((s) => s.freePacks);
  const openFreePack = useGame((s) => s.openFreePack);
  const collection = useGame((s) => s.collection);
  const openDetail = useUi((s) => s.openDetail);
  const [stage, setStage] = useState<Stage>('pack');
  const [revealed, setRevealed] = useState(0);
  // carte affichée en grand (une seule à la fois) et sortie en cours vers la suivante
  const [current, setCurrent] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const [walkoutIndex, setWalkoutIndex] = useState<number | null>(null);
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

  // la première ouverture sert aussi à juger la fluidité du téléphone (mode léger à la fermeture si elle saccade)
  const isOpen = !!opening;
  useEffect(() => (isOpen ? watchScene() : undefined), [isOpen]);

  // nouvelle ouverture : on repart du sachet fermé
  useEffect(() => {
    if (opening) {
      setStage('pack');
      setRevealed(0);
      setCurrent(0);
      setLeaving(false);
      setWalkoutIndex(null);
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

  const revealNext = useCallback(() => {
    if (!opening || revealed >= cards.length) return;
    const card = cards[revealed];
    if (isSpecial(card)) {
      setWalkoutIndex(revealed);
      setStage('walkout');
      return;
    }
    sfx.flip();
    window.setTimeout(() => sfx.reveal(tierOf(card)), 250);
    setRevealed((r) => r + 1);
  }, [opening, revealed, cards]);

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
    // révèle tout jusqu'à la prochaine carte spéciale (qui a droit à sa mise en scène)
    let next = revealed;
    while (next < cards.length && !isSpecial(cards[next])) next += 1;
    if (next > revealed) {
      sfx.flip();
      sfx.reveal(tierOf(cards[next - 1]));
      setRevealed(next);
      setCurrent(next - 1);
    }
    if (next < cards.length) {
      window.setTimeout(
        () => {
          setCurrent(next);
          setWalkoutIndex(next);
          setStage('walkout');
        },
        next > revealed ? 600 : 0,
      );
    } else {
      window.setTimeout(() => setStage('summary'), 900);
    }
  }, [revealed, cards]);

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

  const tear = () => {
    if (stage !== 'pack') return;
    // 1. le sachet se charge : il tremble de plus en plus, la couture s'illumine (même lumière pour tous les boosters)
    // 2. la bande s'arrache en dents de scie, des éclats volent, un faisceau de lumière jaillit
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
  const isFree = opening.packName === 'Booster gratuit';
  const serie = opening.serie ?? 1;
  // dos et tranches du sachet aux couleurs de son paysage
  const palette = packScene(opening.tone, opening.sport).palette;
  const focusIndex = focus ?? cards.length - 1;
  const focusCard = cards[focusIndex];
  const focusOwned = focusCard ? collection.find((c) => c.uid === focusCard.uid) : undefined;
  const packStage = stage === 'pack' || stage === 'charging' || stage === 'tearing';

  return (
    // le sachet s'ouvre toujours dans la même lumière dorée ; seule la force de la déchirure suit la meilleure carte
    <div
      className={`opening opening--${stage} opening--t${intensity}`}
      style={{ ['--teaser' as string]: MYSTERY_LIGHT }}
      // le sachet se manipule de tout l'écran : il penche sous le pointeur, et se déchire d'un geste sur sa soudure
      onPointerDown={packStage ? onPackDown : undefined}
      onPointerMove={packStage ? onPackMove : undefined}
      onPointerUp={packStage ? onPackUp : undefined}
      onPointerCancel={packStage ? onPackUp : undefined}
      onPointerLeave={packStage ? untilt3d : undefined}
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
            aria-label={`Ouvrir le ${opening.packName}`}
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
          <p className="opening__hint">{stage === 'pack' ? 'Glisse sur le haut du pack pour le déchirer, ou touche-le' : ''}</p>
        </div>
      )}

      {(stage === 'cards' || stage === 'walkout') && cards[current] && (
        <div className="opening__cards opening__cards--single">
          <p className="opening__progress">
            {opening.packName} · carte {current + 1} sur {cards.length}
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
                  aria-label={flipped ? 'Carte suivante' : 'Retourner la carte'}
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
              ? 'Touche la carte pour la retourner'
              : current < cards.length - 1
                ? 'Touche pour la carte suivante'
                : 'Touche pour voir le récapitulatif'}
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
              {revealed <= current ? 'Retourner' : current < cards.length - 1 ? 'Suivante' : 'Récapitulatif'}
            </button>
            <button type="button" className="btn btn--ghost" onClick={revealAll} disabled={revealed >= cards.length}>
              Tout révéler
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
                      Fiche complète
                    </button>
                  </div>
                )}
              </CardStats>
            </div>
          )}
        </div>
      )}

      {stage === 'walkout' && walkoutIndex !== null && (
        <Walkout
          card={cards[walkoutIndex]}
          serie={serie}
          onDone={() => {
            setRevealed(walkoutIndex + 1);
            setCurrent(walkoutIndex);
            setWalkoutIndex(null);
            setStage('cards');
          }}
        />
      )}

      {stage === 'summary' && (
        <div className="opening__summary" role="dialog" aria-modal="true" aria-labelledby="summary-heading">
          <h2 id="summary-heading">{opening.packName}</h2>
          <p className="muted">
            {cards.filter((c) => c.isNew).length} nouvelle{cards.filter((c) => c.isNew).length > 1 ? 's' : ''} carte
            {cards.filter((c) => c.isNew).length > 1 ? 's' : ''} · {dupes.length} doublon{dupes.length > 1 ? 's' : ''}
          </p>
          {guest && (
            <div className="save-alert" role="alert">
              <p>
                <b>Tes cartes ne sont pas encore sauvegardées !</b> Crée un compte gratuit (un pseudo, un mot de passe) pour ne jamais les perdre et les
                retrouver sur tous tes appareils.
              </p>
              <button
                type="button"
                className="btn btn--danger btn--sm"
                onClick={() => {
                  close();
                  setTab('profil');
                }}
              >
                Créer mon compte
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
                Vendre les doublons ({formatBalles(dupesValue)})
              </button>
            )}
            {isFree && freePacks > 0 && (
              <button
                type="button"
                className={`btn btn--primary ${boosterButton(serie)}`}
                onClick={() => {
                  sfx.whoosh();
                  openFreePack(serie);
                }}
              >
                Ouvrir le suivant ({freePacks})
              </button>
            )}
            <button type="button" className="btn btn--ghost" onClick={close}>
              Terminer
            </button>
          </div>
          {focusCard && (
            <div ref={summaryStats} className="opening__stats">
              <CardStats card={focusCard}>
                {focusOwned && (
                  <div className="card-stats__actions">
                    <button type="button" className="btn btn--ghost btn--sm" onClick={() => openDetail({ card: focusOwned })}>
                      Fiche complète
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
