import type { CSSProperties } from 'react';
import { Card } from '../components/Card';
import { Logo } from '../components/Logo';
import { photoCredit } from '../photos';
import { air, bell, boom, tick, type Bus } from '../audio/engine';
import { mountPromo } from './mount';
import { backOut, clamp, easeInOut, easeOut, span } from './anim';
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
}

const DUOS: Duo[] = [
  { pokemon: 'tiplouf', id: 'manchot-empereur', animal: 'Manchot empereur', bg: '#2f7bff', ink: '#0b2a6b' },
  { pokemon: 'salameche', id: 'salamandre', animal: 'Salamandre', bg: '#ff6a2b', ink: '#6e1d00' },
  { pokemon: 'hypocean', id: 'hippocampe', animal: 'Hippocampe', bg: '#0fa3d6', ink: '#05465c' },
  { pokemon: 'axoloto', id: 'axolotl', animal: 'Axolotl', bg: '#ff7eb6', ink: '#6b1240' },
  { pokemon: 'pikachu', id: 'pika', animal: 'Pika', bg: '#ffc928', ink: '#6b4a00' },
];

const START = 0.15;
const STEP = 2.5;
const END_AT = START + DUOS.length * STEP;
export const DURATION = END_AT + 2.4;

// temps d'une paire, depuis son début
const POKE_IN = 0;
const ARROW_IN = 0.55;
const CARD_IN = 0.85;
const OUT = STEP - 0.22;

const pokeSrc = (name: string) => `${import.meta.env.BASE_URL}promo-pokemon/${name}.png`;
const photoSrc = (id: string) => {
  const credit = photoCredit(id);
  return credit ? `${import.meta.env.BASE_URL}photos/${credit.file}${credit.v ? `?v=${credit.v}` : ''}` : '';
};
const IMAGES = [...DUOS.map((d) => pokeSrc(d.pokemon)), ...DUOS.map((d) => photoSrc(d.id))].filter(Boolean);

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

function Arrow({ k, ink }: { k: number; ink: string }) {
  // la flèche se dessine de haut en bas, puis rebondit
  return (
    <svg className="pk2__arrow" viewBox="0 0 100 120" style={{ opacity: clamp(k * 4), transform: `translate(-50%, -50%) scale(${0.4 + 0.6 * backOut(k)})` }}>
      <path d="M50 6 V78 M18 58 L50 100 L82 58" fill="none" stroke={ink} strokeWidth={30} strokeLinecap="round" strokeLinejoin="round" transform="translate(0 6)" />
      <path d="M50 6 V78 M18 58 L50 100 L82 58" fill="none" stroke="#fff" strokeWidth={18} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function DuoScene({ t, duo, i }: { t: number; duo: Duo; i: number }) {
  const a = START + i * STEP;
  const lt = t - a;
  const out = easeInOut(span(lt, OUT, STEP + 0.02));
  const pk = span(lt, POKE_IN, POKE_IN + 0.24);
  const ar = span(lt, ARROW_IN, ARROW_IN + 0.22);
  const cd = span(lt, CARD_IN, CARD_IN + 0.26);
  const label = backOut(span(lt, CARD_IN + 0.2, CARD_IN + 0.42));
  const shakeK = lt >= CARD_IN && lt < CARD_IN + 0.3 ? 1 - (lt - CARD_IN) / 0.3 : 0;
  const shake = shakeK * 7;
  const flash = lt >= CARD_IN ? Math.exp(-(lt - CARD_IN) * 10) * 0.7 : 0;
  const float = (ph: number) => Math.sin(lt * 2.4 + ph) * 4;
  return (
    <div className="pk__scene" style={{ transform: `translate(${-out * 560 + Math.sin(lt * 71) * shake}px, ${Math.cos(lt * 57) * shake}px) rotate(${-out * 6}deg)` }}>
      <Backdrop t={t} bg={duo.bg} />
      {pk > 0 && (
        <img
          className="pk2__poke"
          src={pokeSrc(duo.pokemon)}
          alt=""
          style={{ transform: `translate(-50%, -50%) translateY(${(1 - easeOut(pk)) * -520 + float(0)}px) rotate(${-5 + (1 - pk) * -18}deg) scale(${lt < CARD_IN ? 1 : 1 - 0.04 * easeOut(span(lt, CARD_IN, CARD_IN + 0.2))})` }}
        />
      )}
      {ar > 0 && <Arrow k={ar} ink={duo.ink} />}
      {cd > 0 && (
        <div className="pk2__card" style={{ opacity: clamp(cd * 5), transform: `translate(-50%, -50%) translateY(${float(1.5)}px) rotate(${4 + (1 - cd) * 16}deg) scale(${2.2 - 1.2 * backOut(cd)})` }}>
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
      <div className="pk2__count" style={{ color: duo.ink }}>
        {i + 1}/{DUOS.length}
      </div>
      <div className="pk__flash" style={{ opacity: flash }} />
    </div>
  );
}

function End({ t }: { t: number }) {
  const e = (d: number) => backOut(span(t, END_AT + d, END_AT + d + 0.28));
  return (
    <div className="pk__scene">
      <Backdrop t={t} bg="linear-gradient(160deg, #6a3dff, #ff4fa3)" />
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
  const heroK = backOut(span(t, 0, 0.3));
  return (
    <div className="promo ad pk" style={{ '--ad-t': `${-t}s` } as CSSProperties}>
      {/* la paire suivante est déjà en place sous celle qui sort */}
      {DUOS.map((duo, i) => {
        const a = START + i * STEP;
        return t >= a - 0.25 && t < a + STEP + 0.05 ? <DuoScene key={duo.id} t={t} duo={duo} i={i} /> : null;
      }).reverse()}
      {t >= END_AT - 0.25 && <End t={t} />}
      {t < END_AT && (
        <div className="pk2__head" style={{ opacity: clamp(heroK * 3), transform: `translate(-50%, 0) scale(${0.5 + 0.5 * heroK}) rotate(-2deg)` }}>
          Les Pokémon <span>en vrai</span>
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
    impact(ac, bus, a + POKE_IN + 0.2);
    pop(ac, bus, a + ARROW_IN);
    whoosh(ac, bus, a + CARD_IN - 0.2, true, 0.2);
    impact(ac, bus, a + CARD_IN + 0.08, true);
    bell(ac, bus, 1760, a + CARD_IN + 0.32, 0.08, 0.3, 1.2);
    bell(ac, bus, 2637, a + CARD_IN + 0.4, 0.05, -0.3, 1.0);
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
