import type { CSSProperties } from 'react';
import { Card } from '../components/Card';
import { Logo } from '../components/Logo';
import { photoCredit } from '../photos';
import { air, bell, boom, tick, type Bus } from '../audio/engine';
import { mountPromo } from './mount';
import { clamp, easeInOut, easeOut, span } from './anim';

/** arrivée douce avec un très léger dépassement (plus souple que backOut) */
const softBack = (x: number) => 1 + 1.6 * (x - 1) ** 3 + 0.6 * (x - 1) ** 2;
const backOut = softBack;
import './pub-pokemon.css';

// Pub TikTok « Les Pokémon en vrai », épisode 1 (seulement en développement : promo/pub-pokemon.html).
// Montage simple et nerveux : la carte Pokémon tombe, une flèche, puis la vraie carte AnimalCards de l'animal.
// Seulement des bruitages, pas de musique. Les images des cartes Pokémon (fournies par Paul) vont dans
// public/promo-pokemon/ et ne sont pas versionnées.

interface Duo {
  pokemon: string;
  id: string;
  animal: string;
  bg: string;
  ink: string;
  fact: string;
}

const DUOS: Duo[] = [
  { pokemon: 'tiplouf', id: 'manchot-empereur', animal: 'Manchot empereur', bg: '#2f7bff', ink: '#0b2a6b', fact: 'Le papa couve l’œuf sur ses pattes pendant 2 mois… sans rien manger.' },
  { pokemon: 'salameche', id: 'salamandre', animal: 'Salamandre', bg: '#ff6a2b', ink: '#6e1d00', fact: 'Au Moyen Âge, on croyait qu’elle pouvait vivre dans le feu.' },
  { pokemon: 'hypocean', id: 'hippocampe', animal: 'Hippocampe', bg: '#0fa3d6', ink: '#05465c', fact: 'C’est le mâle qui porte les œufs et qui donne naissance aux petits.' },
  { pokemon: 'axoloto', id: 'axolotl', animal: 'Axolotl', bg: '#ff7eb6', ink: '#6b1240', fact: 'Il fait repousser ses pattes, son cœur et même un bout de son cerveau.' },
  { pokemon: 'pikachu', id: 'pika', animal: 'Pika', bg: '#ffc928', ink: '#6b4a00', fact: 'Tout l’été, il fait sécher de l’herbe au soleil pour ses réserves d’hiver.' },
];

const START = 0.15;
const STEP = 3.8;
const END_AT = START + DUOS.length * STEP;
export const DURATION = END_AT + 2.4;

// temps d'une paire, depuis son début
const POKE_IN = 0;
const ARROW_IN = 0.6;
const CARD_IN = 0.95;
const FACT_IN = 1.45;
const OUT = STEP - 0.5;

const pokeSrc = (name: string) => `${import.meta.env.BASE_URL}promo-pokemon/${name}.png`;
const photoSrc = (id: string) => {
  const credit = photoCredit(id);
  return credit ? `${import.meta.env.BASE_URL}photos/${credit.file}${credit.v ? `?v=${credit.v}` : ''}` : '';
};
const IMAGES = [...DUOS.map((d) => pokeSrc(d.pokemon)), ...DUOS.map((d) => photoSrc(d.id))].filter(Boolean);

/** Fond sobre : gris nuit, une lueur discrète de la couleur du Pokémon, des poussières qui flottent */
function Sober({ t, glow }: { t: number; glow: string }) {
  return (
    <div className="pk__bg pk2__bg">
      <div className="pk2__glow" style={{ background: `radial-gradient(circle at 50% 50%, ${glow}55, transparent 62%)`, transform: `translate(-50%, -50%) scale(${1 + Math.sin(t * 1.3) * 0.06})` }} />
      <svg className="pk2__dust" viewBox="0 0 540 960">
        {Array.from({ length: 34 }, (_, i) => {
          const x = (i * 157.3) % 540 + Math.sin(t * 0.6 + i) * 14;
          const y = (((i * 263.7) % 960) - t * (10 + (i % 5) * 5) + 960 * 4) % 960;
          const o = 0.15 + 0.35 * Math.max(0, Math.sin(t * 1.5 + i * 1.9));
          return <circle key={i} cx={x} cy={y} r={1.2 + (i % 3) * 0.8} fill="#fff" opacity={o} />;
        })}
      </svg>
      <div className="pk2__vignette" />
    </div>
  );
}

/** Étincelles qui jaillissent quand la carte tombe */
function Sparks({ lt, color }: { lt: number; color: string }) {
  if (lt < 0 || lt > 0.8) return null;
  const k = easeOut(lt / 0.8);
  return (
    <svg className="pk2__sparks" viewBox="-200 -200 400 400">
      {Array.from({ length: 18 }, (_, i) => {
        const ang = (i / 18) * Math.PI * 2 + (i % 2) * 0.17;
        const r0 = 60 + k * 40;
        const r1 = 90 + k * (120 + (i % 3) * 30);
        return (
          <line key={i} x1={Math.cos(ang) * r0} y1={Math.sin(ang) * r0} x2={Math.cos(ang) * r1} y2={Math.sin(ang) * r1} stroke={i % 3 ? '#fff' : color} strokeWidth={5 * (1 - k) + 1} strokeLinecap="round" opacity={1 - k} />
        );
      })}
    </svg>
  );
}

/** L'anecdote : les mots arrivent un par un */
function Fact({ lt, text }: { lt: number; text: string }) {
  const words = text.split(' ');
  const box = softBack(span(lt, FACT_IN - 0.1, FACT_IN + 0.3));
  return (
    <div className="pk2__fact" style={{ opacity: clamp(box * 3), transform: `translate(-50%, 0) scale(${0.85 + 0.15 * box})` }}>
      <div className="pk2__fact-tag">Le savais-tu ?</div>
      <div>
        {words.map((w, i) => {
          const k = backOut(span(lt, FACT_IN + 0.1 + i * 0.06, FACT_IN + 0.42 + i * 0.06));
          return (
            <span key={i} style={{ display: 'inline-block', opacity: clamp(k * 3), transform: `translateY(${(1 - k) * 12}px) scale(${0.6 + 0.4 * k})` }}>
              {w}&nbsp;
            </span>
          );
        })}
      </div>
    </div>
  );
}

function Arrow({ k, ink, bob }: { k: number; ink: string; bob: number }) {
  // la flèche se dessine de haut en bas, puis rebondit
  return (
    <svg className="pk2__arrow" viewBox="0 0 100 120" style={{ opacity: clamp(k * 2.5), transform: `translate(-50%, -50%) translateY(${bob}px) scale(${0.4 + 0.6 * backOut(k)})` }}>
      <path d="M50 6 V78 M18 58 L50 100 L82 58" fill="none" stroke={ink} strokeWidth={30} strokeLinecap="round" strokeLinejoin="round" transform="translate(0 6)" />
      <path d="M50 6 V78 M18 58 L50 100 L82 58" fill="none" stroke="#fff" strokeWidth={18} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function DuoScene({ t, duo, i }: { t: number; duo: Duo; i: number }) {
  const a = START + i * STEP;
  const lt = t - a;
  const out = easeInOut(span(lt, OUT, STEP + 0.05));
  const pkLin = span(lt, POKE_IN - 0.1, POKE_IN + 0.5);
  const pk = softBack(pkLin);
  const ar = span(lt, ARROW_IN, ARROW_IN + 0.35);
  const cdLin = span(lt, CARD_IN - 0.05, CARD_IN + 0.5);
  const cd = softBack(cdLin);
  const label = softBack(span(lt, CARD_IN + 0.3, CARD_IN + 0.65));
  const shakeK = lt >= CARD_IN && lt < CARD_IN + 0.3 ? 1 - (lt - CARD_IN) / 0.3 : 0;
  const shake = shakeK * 0;
  const flash = lt >= CARD_IN ? Math.exp(-(lt - CARD_IN) * 6) * 0.18 : 0;
  const float = (ph: number) => Math.sin(lt * 2.4 + ph) * 4;
  return (
    <div className="pk__scene" style={{ transform: `translate(${-out * 600 + Math.sin(lt * 71) * shake}px, ${Math.cos(lt * 57) * shake}px) rotate(${-out * 4}deg) scale(${1 - out * 0.08})` }}>
      <Sober t={t} glow={duo.bg} />
      {pk > 0 && (
        <img
          className="pk2__poke"
          src={pokeSrc(duo.pokemon)}
          alt=""
          style={{ transform: `translate(-50%, -50%) translateY(${(1 - pk) * -420 + float(0)}px) perspective(900px) rotateY(${Math.sin(lt * 1.7) * 12}deg) rotate(${-5 + (1 - pk) * -14 + Math.sin(lt * 1.3) * 2}deg) scale(${(0.85 + 0.15 * pk) * (1 - 0.04 * easeInOut(span(lt, CARD_IN, CARD_IN + 0.5)))})` }}
        />
      )}
      {ar > 0 && <Arrow k={ar} ink={duo.ink} bob={Math.sin(lt * 3.2) * 5} />}
      <Sparks lt={lt - CARD_IN} color={duo.bg} />
      {cd > 0 && (
        <div className="pk2__card" style={{ opacity: clamp(cdLin * 4), transform: `translate(-50%, -50%) translateY(${float(1.5)}px) perspective(900px) rotateY(${Math.sin(lt * 1.5 + 2) * 14 * cd}deg) rotate(${4 + (1 - cd) * 12 + Math.sin(lt * 1.2) * 2}deg) translateY(${(1 - cd) * 160}px) scale(${1.25 - 0.25 * cd})` }}>
          <Card card={{ uid: duo.id, athleteId: duo.id, variant: 'base' }} size="lg" style={{ ['--card-w' as string]: '262px' } as CSSProperties} />
          <div className="pk__shine-clip">
            <div className="pk__shine" style={{ transform: `translateX(${-140 + span(lt, CARD_IN + 0.3, CARD_IN + 0.9) * 400}%) skewX(-18deg)` }} />
          </div>
        </div>
      )}
      {label > 0 && (
        <div className="pk2__label" style={{ opacity: clamp(label * 3), transform: `translate(-50%, 0) rotate(-3deg) scale(${0.5 + 0.5 * label})`, ['--ink' as string]: duo.ink } as CSSProperties}>
          {duo.animal}
        </div>
      )}
      <Fact lt={lt} text={duo.fact} />
      <div className="pk2__count" style={{ color: '#111' }}>
        {i + 1}/{DUOS.length}
      </div>
      <div className="pk__flash" style={{ opacity: flash }} />
    </div>
  );
}

function End({ t }: { t: number }) {
  const e = (d: number) => softBack(span(t, END_AT + d, END_AT + d + 0.45));
  return (
    <div className="pk__scene">
      <Sober t={t} glow="#ffc928" />
      <div className="pk2__end-q" style={{ opacity: clamp(e(0.05) * 3), transform: `translate(-50%, 0) scale(${0.4 + 0.6 * e(0.05)}) rotate(-3deg)` }}>
        Lequel tu veux
        <br />
        dans la partie 2&nbsp;?
      </div>
      <div className="pk2__end-sub" style={{ opacity: clamp(e(0.4) * 3), transform: `translate(-50%, 0) scale(${0.5 + 0.5 * e(0.4)}) rotate(2deg)` }}>
        Dis-le en commentaire
      </div>
      <div className="pk2__end-logo" style={{ opacity: clamp(e(0.8) * 3), transform: `translate(-50%, 0) scale(${0.5 + 0.5 * e(0.8)})` }}>
        <Logo />
      </div>
      <div className="pk__end-url" style={{ top: 640, opacity: clamp(e(1.05) * 3), transform: `translate(-50%, 0) scale(${0.5 + 0.5 * e(1.05)}) rotate(-2deg)` }}>
        animalcards.fr
      </div>
    </div>
  );
}

function PubPokemon({ t }: { t: number }) {
  const heroK = softBack(span(t, 0, 0.4));
  return (
    <div className="promo ad pk" style={{ '--ad-t': `${-t}s` } as CSSProperties}>
      {/* la paire suivante est déjà en place sous celle qui sort */}
      {DUOS.map((duo, i) => {
        const a = START + i * STEP;
        return t >= a - 0.55 && t < a + STEP + 0.08 ? <DuoScene key={duo.id} t={t} duo={duo} i={i} /> : null;
      }).reverse()}
      {t >= END_AT - 0.55 && <End t={t} />}
      {t < END_AT + 0.3 && (
        <div className="pk2__head" style={{ opacity: clamp(heroK * 3) * (1 - easeInOut(span(t, END_AT - 0.4, END_AT + 0.2))), transform: `translate(-50%, 0) scale(${0.5 + 0.5 * heroK}) rotate(-2deg)` }}>
          Les Pokémon <span>en vrai</span> sur animalcards
        </div>
      )}
    </div>
  );
}

// ───────────── les bruitages (pas de musique) ─────────────

function whoosh(ac: AudioContext, bus: Bus, t: number, up = true, gain = 0.18) {
  air(ac, bus, t, 0.28, { gain, from: up ? 400 : 5000, to: up ? 5000 : 400, q: 0.8, attack: 0.18, send: 0.2 });
}
function impact(ac: AudioContext, bus: Bus, t: number, big = false) {
  boom(ac, bus, t, big ? 0.55 : 0.38, big ? 40 : 60);
  air(ac, bus, t, big ? 0.35 : 0.18, { gain: big ? 0.2 : 0.13, from: 1500, q: 0.5, attack: 0.002, send: 0.35 });
}
function pop(ac: AudioContext, bus: Bus, t: number) {
  tick(ac, bus, t, 0.14, 900);
  tick(ac, bus, t + 0.05, 0.09, 1600);
}

function sounds(ac: AudioContext, bus: Bus, t0: number) {
  // l'accroche
  impact(ac, bus, t0 + 0.02);
  DUOS.forEach((_, i) => {
    const a = t0 + START + i * STEP;
    whoosh(ac, bus, a - 0.15, false, 0.16);
    impact(ac, bus, a + POKE_IN + 0.3);
    pop(ac, bus, a + ARROW_IN);
    whoosh(ac, bus, a + CARD_IN - 0.2, true, 0.2);
    impact(ac, bus, a + CARD_IN + 0.28, true);
    bell(ac, bus, 1760, a + CARD_IN + 0.45, 0.08, 0.3, 1.2);
    bell(ac, bus, 2637, a + CARD_IN + 0.53, 0.05, -0.3, 1.0);
    pop(ac, bus, a + FACT_IN);
    whoosh(ac, bus, a + OUT - 0.06, true, 0.14);
  });
  // la fin
  const e = t0 + END_AT;
  impact(ac, bus, e + 0.12);
  pop(ac, bus, e + 0.45);
  impact(ac, bus, e + 0.9, true);
  bell(ac, bus, 1760, e + 1.15, 0.08, 0, 1.6);
}

mountPromo({ duration: DURATION, render: (t) => <PubPokemon t={t} />, images: IMAGES, music: sounds });
