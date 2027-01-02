import type { CSSProperties, ReactNode } from 'react';
import { Card } from '../components/Card';
import { Logo } from '../components/Logo';
import { photoCredit } from '../photos';
import type { Variant } from '../engine/types';
import { air, bass, boom, marimba, midi, tick, type Bus } from '../audio/engine';
import { mountPromo } from './mount';
import { backOut, clamp, easeInOut, easeOut, span } from './anim';
import './pub-pokemon.css';

// Pub TikTok « Et si les Pokémon étaient des Animalcards ? » (seulement en développement : promo/pub-pokemon.html).
// Montage rythmé façon Canva, à 120 temps par minute : une mesure (2 s) par Pokémon. Le nom du Pokémon claque à
// l'écran, puis la vraie carte AnimalCards de l'animal qui lui ressemble arrive sur le 2e temps.
// Aucun visuel Pokémon : seulement leur nom, en texte. Le texte « POV » du haut se règle avec ?pov=… dans l'adresse.

const BAR = 2;
const INTRO = 0;
const PAIRS_AT = 2;

interface Pair {
  pokemon: string;
  type: 'eau' | 'electrik' | 'feu' | 'normal' | 'plante';
  id: string;
  variant: Variant;
  animal: string;
  tag: string;
  bg: string;
  ink: string;
}

const PAIRS: Pair[] = [
  { pokemon: 'Tiplouf', type: 'eau', id: 'manchot-empereur', variant: 'base', animal: 'Manchot empereur', tag: 'couve son œuf 2 mois sans manger', bg: '#2f7bff', ink: '#0b2a6b' },
  { pokemon: 'Pikachu', type: 'electrik', id: 'pika', variant: 'base', animal: 'Pika', tag: 'oui, le pika existe vraiment', bg: '#ffcf1f', ink: '#6b4a00' },
  { pokemon: 'Salamèche', type: 'feu', id: 'salamandre', variant: 'base', animal: 'Salamandre', tag: 'on la croyait capable de vivre dans le feu', bg: '#ff6a2b', ink: '#6e1d00' },
  { pokemon: 'Carapuce', type: 'eau', id: 'tortue-luth', variant: 'base', animal: 'Tortue luth', tag: 'la plus grande tortue du monde', bg: '#19b8e8', ink: '#05465c' },
  { pokemon: 'Miaouss', type: 'normal', id: 'chat', variant: 'base', animal: 'Chat', tag: 'dort 15 heures par jour', bg: '#ff7eb6', ink: '#6b1240' },
  { pokemon: 'Ronflex', type: 'normal', id: 'panda', variant: 'base', animal: 'Panda géant', tag: 'mange jusqu’à 14 heures par jour', bg: '#33c3a1', ink: '#04493a' },
  { pokemon: 'Magicarpe', type: 'eau', id: 'carpe-koi', variant: 'base', animal: 'Carpe koï', tag: 'peut vivre plus de 50 ans', bg: '#ff4d5e', ink: '#6b0713' },
  { pokemon: 'Évoli', type: 'normal', id: 'fennec', variant: 'base', animal: 'Fennec', tag: 'des oreilles de 15 cm', bg: '#a479ff', ink: '#35127a' },
];
const FINAL_AT = PAIRS_AT + PAIRS.length * BAR; // 18
const FINAL: Pair = { pokemon: 'Dracaufeu', type: 'feu', id: 'dragon-de-komodo', variant: 'reverse', animal: 'Dragon de Komodo', tag: 'le plus grand lézard du monde : 3 m', bg: '#2a0d06', ink: '#ff8a2b' };
const END_AT = FINAL_AT + 2 * BAR; // 22
export const DURATION = END_AT + 2 * BAR; // 26

const POV = new URLSearchParams(location.search).get('pov') ?? 'POV : [ton texte ici]';

const photoSrc = (id: string) => {
  const credit = photoCredit(id);
  return credit ? `${import.meta.env.BASE_URL}photos/${credit.file}${credit.v ? `?v=${credit.v}` : ''}` : '';
};
const INTRO_CARDS = ['manchot-empereur', 'panda', 'fennec', 'chat', 'dragon-de-komodo'];
const IMAGES = [...new Set([...PAIRS.map((p) => p.id), FINAL.id, ...INTRO_CARDS])].map(photoSrc).filter(Boolean);

const TYPE_LABEL: Record<Pair['type'], string> = { eau: 'Eau', electrik: 'Électrik', feu: 'Feu', normal: 'Normal', plante: 'Plante' };
const TYPE_ICON: Record<Pair['type'], ReactNode> = {
  eau: <path d="M12 3c3 4.5 6 8 6 11a6 6 0 0 1-12 0c0-3 3-6.5 6-11Z" />,
  electrik: <path d="M13 2 5 13h6l-1 9 8-11h-6l1-9Z" />,
  feu: <path d="M12 2c1 4 5 5.5 5 11a5 5 0 0 1-10 0c0-2.5 1.2-4 2.5-5 0 2 1 3 2 3-.5-3 .5-6 .5-9Z" />,
  normal: <circle cx="12" cy="12" r="7" />,
  plante: <path d="M5 19C5 10 11 5 20 4c0 9-5 15-14 15Zm0 0 8-8" />,
};

function Face({ id, variant, w }: { id: string; variant: Variant; w: number }) {
  return <Card card={{ uid: `${id}-${variant}`, athleteId: id, variant }} size="lg" style={{ ['--card-w' as string]: `${w}px` } as CSSProperties} />;
}

/** Fond façon Canva : couleur vive, pois en demi-teinte et formes qui flottent */
function Backdrop({ t, bg, dark = false }: { t: number; bg: string; dark?: boolean }) {
  return (
    <div className="pk__bg" style={{ background: bg }}>
      <div className="pk__dots" style={{ transform: `translate(${(t * 18) % 28}px, ${(t * 12) % 28}px)`, opacity: dark ? 0.12 : 0.22 }} />
      <div className="pk__blob pk__blob--a" style={{ transform: `translate(${Math.sin(t * 0.9) * 20}px, ${Math.cos(t * 0.7) * 16}px) rotate(${t * 20}deg)` }} />
      <div className="pk__blob pk__blob--b" style={{ transform: `translate(${Math.cos(t * 0.8) * 18}px, ${Math.sin(t * 1.1) * 20}px) rotate(${-t * 26}deg)` }} />
      <svg className="pk__star" viewBox="0 0 24 24" style={{ left: 60, top: 300, transform: `rotate(${t * 60}deg) scale(${1 + Math.sin(t * 3) * 0.12})` }}>
        <path d="M12 1l2.6 8.4H23l-6.8 5 2.6 8.6L12 17.8 5.2 23l2.6-8.6L1 9.4h8.4Z" />
      </svg>
      <svg className="pk__star" viewBox="0 0 24 24" style={{ left: 440, top: 700, width: 30, transform: `rotate(${-t * 80}deg) scale(${1 + Math.cos(t * 3.4) * 0.15})` }}>
        <path d="M12 1l2.6 8.4H23l-6.8 5 2.6 8.6L12 17.8 5.2 23l2.6-8.6L1 9.4h8.4Z" />
      </svg>
    </div>
  );
}

/** Une mesure : le nom du Pokémon, puis la carte de l'animal */
function PairScene({ t, pair, a, big = false }: { t: number; pair: Pair; a: number; big?: boolean }) {
  const lt = t - a;
  // 1er temps : le nom claque au centre ; 2e temps : il monte en haut et la carte arrive
  const slamAt = big ? 1.05 : 0;
  const slam = backOut(span(lt, slamAt, slamAt + 0.22));
  const move = easeInOut(span(lt, big ? 1.35 : 0.42, big ? 1.65 : 0.62));
  const nameY = 400 - move * 235;
  const nameScale = (0.4 + 0.6 * slam) * (1 - move * 0.42) * (big ? 0.9 : 1);
  const cardAt = big ? 1.55 : 0.5;
  const cardK = span(lt, cardAt, cardAt + 0.28);
  const cardScale = cardK <= 0 ? 0 : 2.3 - 1.3 * backOut(cardK);
  const wobble = Math.sin(lt * 3.2) * 3 * cardK;
  const label = backOut(span(lt, cardAt + 0.22, cardAt + 0.45));
  const tag = easeOut(span(lt, cardAt + 0.4, cardAt + 0.65));
  const flash = lt >= cardAt ? Math.exp(-(lt - cardAt) * 9) * 0.75 : 0;
  const shake = big && lt >= cardAt && lt < cardAt + 0.4 ? (1 - (lt - cardAt) / 0.4) * 9 : 0;
  // en haut : « le Pokémon » ; le mot « en vrai » pendant que la carte arrive
  const cap = clamp(span(lt, slamAt + 0.02, slamAt + 0.15));
  return (
    <div className={`pk__scene ${big ? 'pk__scene--big' : ''}`} style={{ transform: `translate(${Math.sin(lt * 71) * shake}px, ${Math.cos(lt * 57) * shake}px)` }}>
      <Backdrop t={t} bg={pair.bg} dark={big} />
      {big && <div className="pk__rays" style={{ opacity: easeOut(span(lt, cardAt - 0.1, cardAt + 0.4)), transform: `translate(-50%, -50%) rotate(${lt * 24}deg)` }} />}
      <div className="pk__poke" style={{ top: nameY, transform: `translate(-50%, -50%) rotate(${-4 + move * 2}deg) scale(${nameScale})`, opacity: clamp(slam * 4) }}>
        <div className="pk__poke-cap" style={{ opacity: cap, color: pair.ink, background: '#fff' }}>
          <svg viewBox="0 0 24 24">{TYPE_ICON[pair.type]}</svg>
          {TYPE_LABEL[pair.type]}
        </div>
        <div className="pk__poke-name" style={{ ['--ink' as string]: big ? '#000' : pair.ink } as CSSProperties}>
          {pair.pokemon}
        </div>
      </div>
      {cardK > 0 && (
        <div className="pk__card" style={{ transform: `translate(-50%, -50%) rotate(${wobble + (1 - cardK) * 14}deg) scale(${cardScale * (big ? 1.08 : 1)})`, opacity: clamp(cardK * 5) }}>
          <Face id={pair.id} variant={pair.variant} w={300} />
          <div className="pk__shine-clip">
            <div className="pk__shine" style={{ transform: `translateX(${-140 + span(lt, cardAt + 0.3, cardAt + 0.9) * 400}%) skewX(-18deg)` }} />
          </div>
        </div>
      )}
      {cardK > 0 && (
        <div className="pk__equal" style={{ opacity: clamp(cardK * 4), transform: `translate(-50%, -50%) scale(${0.5 + 0.5 * backOut(cardK)}) rotate(${-8 + Math.sin(lt * 4) * 4}deg)` }}>
          en vrai
        </div>
      )}
      <div className="pk__animal" style={{ opacity: clamp(label * 3), transform: `translate(-50%, 0) rotate(2deg) scale(${0.5 + 0.5 * label})`, ['--ink' as string]: pair.ink } as CSSProperties}>
        {pair.animal}
      </div>
      <div className="pk__tag" style={{ opacity: tag, transform: `translate(-50%, ${(1 - tag) * 18}px)` }}>
        {pair.tag}
      </div>
      <div className="pk__flash" style={{ opacity: flash }} />
    </div>
  );
}

/** Une scène entre par un volet en biais depuis la droite (transition « glisser » de Canva) */
function Wipe({ t, at, children, last }: { t: number; at: number; children: ReactNode; last?: boolean }) {
  const from = at - 0.18;
  if (t < from) return null;
  const k = easeOut(span(t, from, at + 0.02));
  const x = (1 - k) * 130;
  return (
    <div className="pk__wipe" style={{ clipPath: k >= 1 ? 'none' : `polygon(${x}% 0, 130% 0, 130% 100%, ${x - 30}% 100%)`, zIndex: last ? 5 : 1 }}>
      {children}
    </div>
  );
}

function Intro({ t }: { t: number }) {
  const l = (i: number) => backOut(span(t, 0.05 + i * 0.28, 0.3 + i * 0.28));
  return (
    <div className="pk__scene">
      <Backdrop t={t} bg="linear-gradient(160deg, #6a3dff, #ff4fa3)" />
      {INTRO_CARDS.map((id, i) => {
        const slot = i - 2;
        const k = backOut(span(t, 0.5 + i * 0.07, 1.0 + i * 0.07));
        return (
          <div
            key={id}
            className="pk__fan"
            style={{
              opacity: clamp(k * 4),
              transform: `translate(-50%, -50%) translate(${slot * 92 * k}px, ${Math.abs(slot) * 26 * k + Math.sin(t * 2 + i) * 4}px) rotate(${slot * 11 * k}deg) scale(${(0.3 + 0.5 * k) * (slot === 0 ? 1.1 : 1)})`,
              zIndex: 10 - Math.abs(slot),
            }}
          >
            <Face id={id} variant={id === 'dragon-de-komodo' ? 'reverse' : 'base'} w={230} />
          </div>
        );
      })}
      <div className="pk__intro" style={{ top: 225 }}>
        <div style={{ opacity: clamp(l(0) * 3), transform: `scale(${0.5 + 0.5 * l(0)}) rotate(-3deg)` }}>Et si les</div>
        <div className="pk__intro-hot" style={{ opacity: clamp(l(1) * 3), transform: `scale(${0.5 + 0.5 * l(1)}) rotate(2deg)` }}>
          Pokémon
        </div>
        <div style={{ opacity: clamp(l(2) * 3), transform: `scale(${0.5 + 0.5 * l(2)}) rotate(-2deg)` }}>étaient des</div>
        <div className="pk__intro-logo" style={{ opacity: clamp(l(3) * 3), transform: `scale(${0.5 + 0.5 * l(3)}) rotate(3deg)` }}>
          <Logo /> ?
        </div>
      </div>
    </div>
  );
}

function Teaser({ t }: { t: number }) {
  // avant le dernier : « et le boss final… » sur fond noir, pendant la première moitié de la mesure 18-20
  const k = backOut(span(t, FINAL_AT, FINAL_AT + 0.25));
  return (
    <div className="pk__teaser" style={{ opacity: clamp(k * 3) * (1 - easeInOut(span(t, FINAL_AT + 0.8, FINAL_AT + 1.02))), transform: `translate(-50%, -50%) scale(${0.5 + 0.5 * k}) rotate(-4deg)` }}>
      et le boss final…
    </div>
  );
}

function End({ t }: { t: number }) {
  const e = (a: number) => backOut(span(t, END_AT + a, END_AT + a + 0.3));
  return (
    <div className="pk__scene">
      <Backdrop t={t} bg="linear-gradient(160deg, #0f7a4a, #1fc281)" />
      <div className="pk__rays" style={{ opacity: 0.5, top: 560, transform: `translate(-50%, -50%) rotate(${t * 14}deg)` }} />
      <div className="pk__end-q" style={{ opacity: clamp(e(0) * 3), transform: `translate(-50%, 0) scale(${0.5 + 0.5 * e(0)}) rotate(-2deg)` }}>
        Et toi, ton Pokémon préféré, ce serait quel animal&nbsp;?
      </div>
      <div className="pk__end-duo" style={{ opacity: clamp(e(0.35) * 3), transform: `translate(-50%, -50%) scale(${0.5 + 0.5 * e(0.35)})` }}>
        {['manchot-empereur', 'dragon-de-komodo', 'pika'].map((id, i) => (
          <div key={id} style={{ transform: `rotate(${(i - 1) * 12 + Math.sin(t * 1.4 + i) * 2}deg) translateY(${Math.abs(i - 1) * 24}px)`, zIndex: i === 1 ? 2 : 1 }}>
            <Face id={id} variant={id === 'dragon-de-komodo' ? 'reverse' : 'base'} w={190} />
          </div>
        ))}
      </div>
      <div className="pk__end-logo" style={{ opacity: clamp(e(0.8) * 3), transform: `translate(-50%, 0) scale(${0.5 + 0.5 * e(0.8)})` }}>
        <Logo />
      </div>
      <div className="pk__end-url" style={{ opacity: clamp(e(1.15) * 3), transform: `translate(-50%, 0) scale(${0.5 + 0.5 * e(1.15)}) rotate(-2deg)` }}>
        animalcards.fr
      </div>
      <div className="pk__end-free" style={{ opacity: easeOut(span(t, END_AT + 1.5, END_AT + 1.9)) }}>
        Gratuit · sans téléchargement
      </div>
    </div>
  );
}

function PubPokemon({ t }: { t: number }) {
  const scenes: [number, (t: number) => ReactNode][] = [
    [INTRO, (tt) => <Intro t={tt} />],
    ...PAIRS.map((p, i) => [PAIRS_AT + i * BAR, (tt: number) => <PairScene t={tt} pair={p} a={PAIRS_AT + i * BAR} />] as [number, (t: number) => ReactNode]),
    [FINAL_AT, (tt) => <PairScene t={tt} pair={FINAL} a={FINAL_AT} big />],
    [END_AT, (tt) => <End t={tt} />],
  ];
  // on ne garde que la scène en cours et celle qui entre
  const current = scenes.reduce((k, [at], i) => (t >= at - 0.18 ? i : k), 0);
  return (
    <div className="promo ad pk" style={{ '--ad-t': `${-t}s` } as CSSProperties}>
      {scenes.map(([at, render], i) =>
        i === current || i === current - 1 ? (
          <Wipe key={i} t={t} at={i === 0 ? -1 : at} last={i === current}>
            {render(t)}
          </Wipe>
        ) : null,
      )}
      {t >= FINAL_AT && t < FINAL_AT + 1.5 && <Teaser t={t} />}
      <div className="pk__pov">{POV}</div>
    </div>
  );
}

// ───────────── la musique : un petit beat pop à 120 temps par minute ─────────────

const BEAT = BAR / 4;
// grille d'accords (une mesure chacun) : do, la m, fa, sol
const CHORDS = [
  [48, 52, 55],
  [45, 48, 52],
  [41, 45, 48],
  [43, 47, 50],
];
const HOOK = [72, 76, 79, 76, 74, 76, 72, 0];

function music(ac: AudioContext, bus: Bus, t0: number) {
  const bars = Math.ceil(DURATION / BAR);
  for (let b = 0; b < bars; b++) {
    const s = t0 + b * BAR;
    const chord = CHORDS[b % 4];
    const finale = b * BAR >= FINAL_AT && b * BAR < END_AT;
    const quiet = b * BAR === FINAL_AT; // le « boss final » : on coupe le beat une demi-mesure
    for (let q = 0; q < 4; q++) {
      const at = s + q * BEAT;
      if (!(quiet && q < 3)) boom(ac, bus, at, q % 2 ? 0.22 : 0.34, 55);
      if (q % 2 && !(quiet && q < 3)) air(ac, bus, at, 0.16, { gain: 0.13, from: 1800, q: 0.6, attack: 0.002, send: 0.25 });
      for (let h = 0; h < 2; h++) if (!(quiet && q < 3)) tick(ac, bus, at + h * (BEAT / 2), h ? 0.035 : 0.05, 5200);
      bass(ac, bus, midi(chord[0] - 12 + (q === 3 ? 7 : 0)), at, BEAT * 0.9, quiet ? 0.06 : 0.15);
    }
    if (!quiet) {
      HOOK.forEach((n, i) => {
        if (n) marimba(ac, bus, midi(n - (finale ? 12 : 0) + (chord[0] - 48 > 0 ? 0 : 0)), s + i * (BEAT / 2), 0.11, i % 2 ? 0.25 : -0.25);
      });
    }
    // à chaque nouvelle scène, un « whoosh » de transition
    if (b > 0) air(ac, bus, s - 0.22, 0.3, { gain: 0.16, from: 500, to: 6000, q: 0.8, attack: 0.2, send: 0.2 });
    // la carte arrive sur le 2e temps : un coup plus gros
    const pairBar = b * BAR >= PAIRS_AT && b * BAR < FINAL_AT;
    if (pairBar) boom(ac, bus, s + BEAT, 0.4, 42);
  }
  // le boss final : une montée, puis un gros impact quand la carte tombe
  air(ac, bus, t0 + FINAL_AT + 0.3, 1.25, { gain: 0.2, from: 300, to: 8000, q: 1.2, attack: 1.1, send: 0.4 });
  boom(ac, bus, t0 + FINAL_AT + 1.55, 0.6, 38);
  air(ac, bus, t0 + FINAL_AT + 1.55, 0.9, { gain: 0.2, from: 900, q: 0.5, attack: 0.003, send: 0.6 });
}

mountPromo({ duration: DURATION, render: (t) => <PubPokemon t={t} />, images: IMAGES, music });
