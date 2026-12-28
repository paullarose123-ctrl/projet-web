import type { CSSProperties, ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import '../styles/fonts.css';
import '../styles/base.css';
import '../styles/card.css';
import '../styles/app.css';
import '../styles/motion.css';
import './pub-modele.css';
import { Card } from '../components/Card';
import { CardStats } from '../components/CardStats';
import { CardBack } from '../components/CardBack';
import { Logo, PawShape } from '../components/Logo';
import { PackArt } from '../components/PackArt';
import { mulberry32 } from '../art/kit';
import { SCENE_H, SCENE_W, drawScene, type SceneModel } from '../art/reserve-scene';
import { spriteForAthlete } from '../art/reserve-sprites';
import type { EnclosId } from '../engine/reserve';
import { useLayoutEffect, useRef } from 'react';
import actuImg from './pub-modele/actu.webp';
import quizImg from './pub-modele/quiz.webp';
import quizDoneImg from './pub-modele/quiz-done.webp';
import { ATHLETES, ATHLETES_BY_ID } from '../data/athletes';
import { SPORTS } from '../data/sports';
import { FREE_PACK, FREE_PACK_HIVER, FREE_PACK_MEXIQUE, FREE_PACK_PHOTOGRAPHES, SHOP_PACKS, sportPack, type PackDef } from '../engine/packs';
import { photoCredit } from '../photos';
import type { CardFace } from '../engine/types';
import type { SportId } from '../engine/types';

// Pub TikTok « Et si ton animal préféré devenait une carte ? » (1080 × 1920, 30 images/s).
// Même construction qu'une pub de jeu de cartes vue sur TikTok : une question d'accroche, puis une promesse par plan
// (les boosters, l'ouverture, la réserve, l'actu et la question du jour, la collection, les échanges), le logo et « Et toi, tu veux quel
// animal ? ». Chaque image est une fonction du temps t : window.__seekAsync(t) l’affiche une fois peinte.

/** la réserve, l'actu et le quiz prennent 4 temps de plus que le plan qu'ils remplacent (129 BPM) */
const BEAT = 0.465;
const SHIFT = 4 * BEAT;
/** le plan des séries dure 4 temps de plus qu'à l'origine */
const SERIES_EXTRA = 4 * BEAT;
/** le plan « plein d'infos sur chaque carte », après la Légendaire */
const INFO_LEN = 8 * BEAT;
export const DURATION = 23 + SHIFT + SERIES_EXTRA + INFO_LEN;
const W = 1080;
const H = 1920;
const LIME = '#b9e57f';

const clamp = (x: number) => Math.max(0, Math.min(1, x));
const span = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const easeOut = (x: number) => 1 - (1 - x) ** 3;
const easeIn = (x: number) => x ** 3;
const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
const backOut = (x: number) => 1 + 2.6 * (x - 1) ** 3 + 1.6 * (x - 1) ** 2;
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const face = (athleteId: string, variant: CardFace['variant'] = 'base'): CardFace => ({ athleteId, variant });

// ───────────── les plans ─────────────

const S = {
  hook: [0, 3.3],
  styles: [3.3, 6.3 + 4 * 0.465],
  open: [6.3, 10.0],
  reserve: [10.0, 11.75],
  actu: [11.75, 13.5],
  quiz: [13.5, 13.4 + SHIFT],
  album: [13.4, 16.0],
  trade: [16.0, 18.6],
  logo: [18.6, 20.0],
  end: [20.0, 23],
} as const;
const inScene = (t: number, [a, b]: readonly [number, number]) => t >= a && t < b;

// ───────────── pièces communes ─────────────

/** Titre en deux lignes (blanc puis vert), chaque ligne arrive en rebond. */
function Title({ t, at, l1, l2, top = 120, out }: { t: number; at: number; l1: string; l2: string; top?: number; out?: number }) {
  const k1 = span(t, at, at + 0.28);
  const k2 = span(t, at + 0.32, at + 0.6);
  const o = out === undefined ? 1 : 1 - span(t, out, out + 0.2);
  const line = (k: number, color: string): CSSProperties => ({
    color,
    opacity: clamp(k * 4) * o,
    transform: `scale(${lerp(1.5, 1, backOut(k))})`,
    filter: k < 1 ? `blur(${(1 - k) * 6}px)` : undefined,
  });
  return (
    <div className="pm-title" style={{ top }}>
      <div style={line(k1, '#fffdf4')}>{l1}</div>
      <div style={line(k2, LIME)}>{l2}</div>
    </div>
  );
}

/** Une carte du jeu, centrée sur (x, y), de largeur w, avec une transformation 3D. */
function C({ card, x, y, w, tf = '', style, back = false }: { card?: CardFace; x: number; y: number; w: number; tf?: string; style?: CSSProperties; back?: boolean }) {
  return (
    <div className="pm-card" style={{ left: x, top: y, width: w, transform: `translate(-50%, -50%) ${tf}`, ...style }}>
      {back || !card ? (
        <div className="pm-back" style={{ ['--card-w' as string]: `${w}px` }}>
          <CardBack />
        </div>
      ) : (
        <Card card={card} size="lg" style={{ ['--card-w' as string]: `${w}px` }} />
      )}
    </div>
  );
}

function Pack({ pack, x, y, w, tf = '', style, clip }: { pack: PackDef; x: number; y: number; w: number; tf?: string; style?: CSSProperties; clip?: string }) {
  return (
    <div className="pm-pack" style={{ left: x, top: y, width: w, transform: `translate(-50%, -50%) ${tf}`, clipPath: clip, ...style }}>
      <PackArt tone={pack.tone} name={pack.name} size={pack.size} sport={pack.sport} />
    </div>
  );
}

/** Fond sombre, lueur colorée au centre, et rayons qui tournent lentement. */
function Backdrop({ t, color, rays = 0, y = 50 }: { t: number; color: string; rays?: number; y?: number }) {
  return (
    <>
      <div className="pm-bg" style={{ background: `radial-gradient(circle at 50% ${y}%, ${color} 0%, rgba(0,0,0,0) 55%), #050806` }} />
      {rays > 0 && <div className="pm-rays" style={{ opacity: rays, top: `${y}%`, transform: `translate(-50%, -50%) rotate(${t * 9}deg)`, ['--ray' as string]: color }} />}
    </>
  );
}

/** Éclats qui partent d'un point à `at` (confettis en losanges). */
function Shards({ t, at, x, y, n = 60, color = '#fff', seed = 1, spread = 900, life = 2.2 }: { t: number; at: number; x: number; y: number; n?: number; color?: string | string[]; seed?: number; spread?: number; life?: number }) {
  const dt = t - at;
  if (dt < 0 || dt > life) return null;
  const r = mulberry32(seed);
  const colors = Array.isArray(color) ? color : [color];
  return (
    <svg className="pm-fx" viewBox={`0 0 ${W} ${H}`}>
      {Array.from({ length: n }, (_, i) => {
        const a = r() * Math.PI * 2;
        const v = (0.35 + r() * 0.65) * spread;
        const d = v * (1 - Math.exp(-dt * 2.6)) / 2.6 * 2.2;
        const px = x + Math.cos(a) * d;
        const py = y + Math.sin(a) * d + dt * dt * 90;
        const s = 6 + r() * 12;
        const spin = (r() - 0.5) * 900 * dt + r() * 360;
        const fade = 1 - span(dt, life * 0.55, life);
        return <rect key={i} x={-s / 2} y={-s * 0.3} width={s} height={s * 0.6} fill={colors[i % colors.length]} opacity={fade * (0.6 + r() * 0.4)} transform={`translate(${px} ${py}) rotate(${spin})`} />;
      })}
    </svg>
  );
}

/** Paillettes qui flottent doucement dans le plan. */
function Dust({ t, n = 40, seed = 3, color = '#fff', opacity = 0.7 }: { t: number; n?: number; seed?: number; color?: string; opacity?: number }) {
  const r = mulberry32(seed);
  return (
    <svg className="pm-fx" viewBox={`0 0 ${W} ${H}`} style={{ opacity }}>
      {Array.from({ length: n }, (_, i) => {
        const x = (r() * W + t * (r() - 0.5) * 60) % W;
        const y = (((r() * H - t * (30 + r() * 60)) % H) + H) % H;
        const s = 2 + r() * 5;
        const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * (1 + r() * 2) + i));
        return <rect key={i} x={x} y={y} width={s} height={s} fill={color} opacity={tw} transform={`rotate(45 ${x} ${y})`} />;
      })}
    </svg>
  );
}

const Flash = ({ k, color = '#fff' }: { k: number; color?: string }) => (k > 0 ? <div className="pm-flash" style={{ opacity: k, background: color }} /> : null);
/** flash bref : monte vite à `at`, retombe en `d` secondes */
const flashAt = (t: number, at: number, d = 0.35) => (t < at - 0.05 ? 0 : t < at ? (t - at + 0.05) / 0.05 : 1 - span(t, at, at + d));

function Scene({ on, children, style }: { on: boolean; children: ReactNode; style?: CSSProperties }) {
  if (!on) return null;
  return (
    <section className="pm-scene" style={style}>
      {children}
    </section>
  );
}

// ───────────── les cartes et les boosters ─────────────

const HERO = 'ours-a-lunettes';
const REVEAL = 'panthere-des-neiges';
const FAMILIES = Object.keys(SPORTS) as SportId[];
const RING: PackDef[] = [
  ...SHOP_PACKS,
  FREE_PACK_MEXIQUE,
  FREE_PACK_HIVER,
  FREE_PACK_PHOTOGRAPHES,
  ...FAMILIES.slice(0, 6).map(sportPack),
];
const OPEN_PACK = SHOP_PACKS.find((p) => p.id === 'pro')!;
/** toutes les familles de packs : 6 du magasin, les séries et une par famille d'animaux */
export const PACK_COUNT = SHOP_PACKS.length + [FREE_PACK, FREE_PACK_MEXIQUE, FREE_PACK_HIVER, FREE_PACK_PHOTOGRAPHES].length + FAMILIES.length;

const withPhoto = ATHLETES.filter((a) => photoCredit(a.id));
const pick = (ids: string[]) => ids.filter((id) => withPhoto.some((a) => a.id === id));
const WALL = pick([
  'panda', 'tigre', 'flamant-rose', 'orque', 'girafe', 'gorille',
  'ours-polaire', 'renard-roux', 'requin-marteau', 'zebre', 'hippopotame', 'lion',
  'loup', 'elephant', 'guepard', 'manchot-empereur', 'cerf', 'axolotl',
  'aigle-royal', 'panthere-des-neiges', 'ara', 'koala', 'lynx-pardelle', 'chouette-lapone',
  'ocelot', 'pieuvre', 'cheval', 'loutre', 'lemurien', 'jaguar',
  'ours-brun', 'dauphin', 'hibou', 'renne', 'kangourou', 'crocodile',
]);
while (WALL.length < 36) WALL.push(withPhoto[WALL.length * 7].id);
const VARIANTS: CardFace['variant'][] = ['base', 'base', 'reverse', 'base', 'prime', 'base', 'base', 'reverse', 'base'];
/** petite mosaïque de photos pour le grand dézoom (trop de cartes pour en dessiner autant) */
const TILES = withPhoto.filter((_, i) => i % 2 === 0).slice(0, 260);
const TILE_SRC = (id: string) => `${import.meta.env.BASE_URL}photos/${photoCredit(id)!.file}`;
const RARITY_RING = ['#ffcf7a', '#7ff5c4', '#c86bff', '#ffb157', '#9fd3ff', '#f4f4f4'];

// ───────────── la pub ─────────────

function Ad({ t: now }: { t: number }) {
  // Chaque plan garde sa propre horloge : les plans ajoutés (séries plus longues, infos des cartes, réserve, actu,
  // quiz) décalent ceux qui suivent d'un nombre entier de temps, pour rester calés sur la musique.
  const seriesEnd = S.styles[1];
  const infoStart = S.open[1] + SERIES_EXTRA;
  const reserveStart = infoStart + INFO_LEN;
  const laterStart = reserveStart + (S.quiz[1] - S.reserve[0]);
  const later = now >= laterStart;
  const tOpen = now - SERIES_EXTRA;
  const tMid = now - SERIES_EXTRA - INFO_LEN;
  const t = now - SERIES_EXTRA - INFO_LEN - SHIFT;
  // secousse de caméra aux impacts
  const hits = [0.95, 8.35 + SERIES_EXTRA, laterStart + (19.55 - S.album[0])];
  let shake = 0;
  for (const h of hits) if (now >= h && now < h + 0.4) shake = Math.max(shake, (1 - (now - h) / 0.4) * 18);
  const sx = Math.sin(now * 97) * shake;
  const sy = Math.cos(now * 83) * shake;

  return (
    <div className="pm" style={{ transform: `translate(${sx}px, ${sy}px)` }}>
      {/* 1 · l'accroche */}
      <Scene on={now < S.hook[1]}>
        <Hook t={now} />
      </Scene>
      {/* 2 · une nouvelle série chaque mois */}
      <Scene on={now >= S.styles[0] && now < seriesEnd}>
        <Styles t={now} />
      </Scene>
      {/* 3 · ouvre des boosters */}
      <Scene on={now >= seriesEnd && now < infoStart}>
        <Open t={tOpen} />
      </Scene>
      {/* 3 bis · plein d'infos sur chaque carte */}
      <Scene on={now >= infoStart && now < reserveStart}>
        <Info t={now - infoStart} />
      </Scene>
      {/* 4 · la réserve, l'actu du jour et la question du jour */}
      <Scene on={!later && inScene(tMid, S.reserve)}>
        <Reserve t={tMid} />
      </Scene>
      <Scene on={!later && inScene(tMid, S.actu)}>
        <Actu t={tMid} />
      </Scene>
      <Scene on={!later && inScene(tMid, S.quiz)}>
        <Quiz t={tMid} />
      </Scene>
      {/* 5 · la collection */}
      <Scene on={later && (inScene(t, S.album) || inScene(t, S.trade))}>
        <Album t={t} />
      </Scene>
      {/* 7 · dézoom et logo */}
      <Scene on={later && inScene(t, S.logo)}>
        <LogoShot t={t} />
      </Scene>
      {/* 8 · la fin */}
      <Scene on={later && t >= S.end[0]}>
        <End t={t} />
      </Scene>
    </div>
  );
}

/** Particules attirées vers le centre avant l'apparition de la carte. */
function Converge({ t, a, b, x, y, n = 70, seed = 5 }: { t: number; a: number; b: number; x: number; y: number; n?: number; seed?: number }) {
  if (t < a || t > b) return null;
  const r = mulberry32(seed);
  return (
    <svg className="pm-fx" viewBox={`0 0 ${W} ${H}`}>
      {Array.from({ length: n }, (_, i) => {
        const ang = r() * Math.PI * 2;
        const d0 = 500 + r() * 700;
        const start = a + r() * (b - a) * 0.5;
        const k = easeIn(span(t, start, b));
        if (k <= 0) return null;
        const d = d0 * (1 - k);
        const tw = ang + k * 1.6;
        const px = x + Math.cos(tw) * d;
        const py = y + Math.sin(tw) * d;
        const len = 10 + 40 * k;
        return <line key={i} x1={px} y1={py} x2={px + Math.cos(tw) * len} y2={py + Math.sin(tw) * len} stroke={i % 3 ? '#ffe2a8' : '#ffffff'} strokeWidth={3} strokeLinecap="round" opacity={clamp(k * 3) * 0.9} />;
      })}
    </svg>
  );
}

function Hook({ t }: { t: number }) {
  // 0 → 0,95 : le dos de la carte arrive du fond en tournant, avec une traînée, et la lumière se concentre ;
  // 0,9 : elle se retourne d'un coup (flash, onde de choc, éclats) ; puis elle flotte, et repart de la tranche à 3,0 s.
  const REV = 0.95;
  const formed = t >= REV;
  const leave = easeIn(span(t, 3.0, 3.3));
  const fly = (tt: number) => {
    const k = easeOut(span(tt, 0, REV));
    return { z: lerp(-2600, 0, k), ry: lerp(-1080, -360, k), rz: lerp(-35, 0, k), y: lerp(1250, 1010, k) };
  };
  const glow = span(t, 0.2, REV);
  const wob = Math.sin((t - REV) * 2.2) * 12;
  const settle = backOut(span(t, REV, REV + 0.45));
  const ry = wob * (1 - leave) + leave * 90 + (1 - settle) * 25;
  const scale = lerp(1.18, 1, settle) + 0.03 * Math.sin(t * 1.3) + span(t, REV, 3.3) * 0.06;
  const ring = span(t, REV, REV + 0.6);
  return (
    <>
      <Backdrop t={t} color={`rgba(255, 170, 90, ${formed ? 0.45 : 0.12 + glow * 0.3})`} rays={formed ? 0.55 * (1 - leave) : 0} y={52} />
      <Dust t={t} n={36} color="#ffd9a0" />
      <Converge t={t} a={0.05} b={REV} x={540} y={1010} />
      {!formed && <div className="pm-glowspot" style={{ left: 540, top: 1010, opacity: glow, transform: `translate(-50%, -50%) scale(${0.5 + glow})` }} />}
      <div className="pm-stage" style={{ perspective: 1600 }}>
        {!formed &&
          [0.12, 0.08, 0.04, 0].map((lag, i) => {
            const f = fly(t - lag);
            return (
              <C
                key={i}
                back
                x={540}
                y={f.y}
                w={600}
                tf={`translateZ(${f.z}px) rotateY(${f.ry}deg) rotateZ(${f.rz}deg)`}
                style={{ opacity: i === 3 ? clamp(span(t, 0, 0.15)) : 0.18 * (i + 1) * clamp(span(t, lag, lag + 0.15)), filter: i === 3 ? `brightness(${1 + glow * 0.5})` : undefined }}
              />
            );
          })}
        {formed && <C card={face(HERO)} x={540} y={1010} w={600} tf={`rotateY(${ry}deg) rotateZ(${Math.sin(t * 1.6) * 2}deg) scale(${scale})`} style={{ filter: 'drop-shadow(0 0 70px rgba(255,177,87,.6))' }} />}
      </div>
      {formed && ring < 1 && <div className="pm-shock" style={{ left: 540, top: 1010, width: lerp(200, 1900, easeOut(ring)), height: lerp(200, 1900, easeOut(ring)), opacity: 1 - ring, borderWidth: lerp(60, 4, ring) }} />}
      <Shards t={t} at={REV} x={540} y={1010} n={110} color={['#fff', '#ffe08a', '#ffb157', '#ff7a8a']} seed={11} spread={1100} />
      <Flash k={flashAt(t, REV, 0.4) * 0.95} />
      <Title t={t} at={0.08} l1="Et si ton animal préféré" l2="devenait une carte ?" out={3.05} />
    </>
  );
}

/** Les séries déjà sorties, sous la Série 4 qui arrive. */
const SERIES: { pack: PackDef; n: number; when: string; name: string }[] = [
  { pack: FREE_PACK, n: 1, when: 'Le début', name: 'Animaux du monde' },
  { pack: FREE_PACK_MEXIQUE, n: 2, when: 'Novembre', name: 'Mexique' },
  { pack: FREE_PACK_HIVER, n: 3, when: 'Décembre', name: 'Hiver' },
];
/** quelques plus belles photos de la Série 4, deux de chaque côté de son booster */
const PHOTO_FAN: { id: string; x: number; y: number; r: number }[] = [
  { id: 'ph-leopard', x: 185, y: 600, r: -5 },
  { id: 'ph-renard-roux', x: 185, y: 935, r: 4 },
  { id: 'ph-bouquetin', x: 895, y: 600, r: 5 },
  { id: 'ph-flamant-des-caraibes', x: 895, y: 935, r: -4 },
];

function Styles({ t }: { t: number }) {
  const t0 = S.styles[0];
  const t1 = S.styles[1];
  // 3,3 → 4,1 : le booster de la Série 4 (Photographes) arrive de la tranche ; 4,2 : quatre de ses photos en sortent et se rangent de chaque côté ;
  // 5,1 : les trois séries déjà sorties apparaissent dessous, sur la musique ; 6,5 : tout recule dans la ronde des boosters.
  const kIn = easeOut(span(t, t0, t0 + 0.5));
  const ringAt = 6.53;
  const kRing = easeInOut(span(t, ringAt, ringAt + 0.7));
  const kOut = easeIn(span(t, t1 - 0.3, t1));
  const n = RING.length;
  const radius = 620;
  const spin = (t - ringAt) * 42;
  const kFan = (i: number) => backOut(span(t, 4.2 + i * 0.06, 4.6 + i * 0.06));
  const kCap = easeOut(span(t, 4.4, 4.75));
  const popAt = (i: number) => 5.135 + i * BEAT / 2;
  const away = easeIn(span(t, ringAt - 0.1, ringAt + 0.35));
  const packY = 768;
  const z = `translateZ(${-away * 600}px)`;
  return (
    <>
      <Backdrop t={t} color="rgba(255, 170, 80, 0.32)" rays={0.4 * (1 - kRing)} y={38} />
      <Dust t={t} n={30} seed={8} color="#ffe2b8" />
      <div className="pm-stage" style={{ perspective: 2000 }}>
        {away < 1 && (
          <>
            {PHOTO_FAN.map((c, i) => {
              const k = kFan(i);
              if (k <= 0) return null;
              return <C key={c.id} card={face(c.id)} x={lerp(540, c.x, k)} y={lerp(packY, c.y, k) + Math.sin(t * 2 + i) * 5} w={215} tf={`${z} rotate(${c.r * k}deg) scale(${lerp(0.5, 1, k)})`} style={{ opacity: clamp(k * 3) * (1 - away) }} />;
            })}
            <Pack pack={FREE_PACK_PHOTOGRAPHES} x={540} y={packY} w={330} tf={`${z} rotateY(${lerp(90, 0, kIn) + Math.sin((t - t0) * 2) * 6}deg) scale(${1 + 0.03 * Math.sin(t * 3)})`} style={{ opacity: 1 - away, filter: 'drop-shadow(0 0 60px rgba(255,180,90,.55))' }} />
            <div className="pm-s4" style={{ top: 1115, opacity: kCap * (1 - away), transform: `translateX(-50%) scale(${lerp(0.7, 1, kCap)})` }}>
              <b>1er janvier · Série 4 Photographes</b>
              <span>Des photos de la communauté</span>
            </div>
            {SERIES.map((sr, i) => {
              const k = backOut(span(t, popAt(i), popAt(i) + 0.35));
              if (k <= 0) return null;
              const x = 220 + i * 320;
              const y = 1480;
              const o = clamp(k * 3) * (1 - away);
              return (
                <div key={sr.n}>
                  <Pack pack={sr.pack} x={x} y={y} w={190} tf={`${z} scale(${lerp(0.3, 1, k)}) rotate(${(1 - k) * 20}deg)`} style={{ opacity: o }} />
                  <div className="pm-serie" style={{ left: x, top: y + 150, opacity: o, transform: `translateX(-50%) scale(${lerp(0.5, 1, k)})` }}>
                    <b>Série {sr.n}</b>
                    <i>{sr.when}</i>
                    <span>{sr.name}</span>
                  </div>
                </div>
              );
            })}
          </>
        )}
        {kRing > 0 && (
          <div className="pm-ring" style={{ transform: `translate(540px, 1030px) translateZ(${lerp(-1600, -radius - 80, easeOut(kRing)) + kOut * 900}px) rotateX(-10deg) rotateY(${spin}deg)`, opacity: clamp(kRing * 2) * (1 - kOut) }}>
            {RING.map((p, i) => (
              <Pack key={p.id + i} pack={p} x={0} y={0} w={340} tf={`rotateY(${(i / n) * 360}deg) translateZ(${radius}px)`} />
            ))}
          </div>
        )}
      </div>
      <Title t={t} at={t0 + 0.05} l1="Une nouvelle série" l2="chaque mois" out={t1 - 0.25} />
    </>
  );
}

function Open({ t }: { t: number }) {
  const t0 = S.open[0];
  const tear = 7.25;
  const pop = 8.35;
  const kIn = easeOut(span(t, t0, t0 + 0.4));
  const shakeP = t > 6.8 && t < tear ? Math.sin(t * 70) * 6 * span(t, 6.8, tear) : 0;
  const kTear = easeOut(span(t, tear, tear + 0.5));
  const kRise = easeOut(span(t, 7.45, 8.2));
  const kFall = easeIn(span(t, pop - 0.1, pop + 0.4));
  const kCard = backOut(span(t, pop, pop + 0.5));
  const packW = 600;
  const packY = 1080;
  const topCut = 15; // % du haut qui part avec la bande
  const fan = [
    { id: 'lynx-pardelle', dx: -150, r: -14 },
    { id: 'flamant-rose', dx: -50, r: -5 },
    { id: 'orque', dx: 50, r: 5 },
    { id: 'tigre', dx: 150, r: 14 },
  ];
  const revealed = t >= pop;
  return (
    <>
      <Backdrop t={t} color={revealed ? 'rgba(255, 140, 110, 0.5)' : 'rgba(255, 200, 90, 0.32)'} rays={revealed ? 0.85 : 0} y={53} />
      <Dust t={t} n={34} seed={5} color="#ffe4a8" />
      <div className="pm-stage" style={{ perspective: 1800 }}>
        {!revealed && (
          <div style={{ position: 'absolute', inset: 0, transform: `translateY(${kFall * 900}px)`, opacity: 1 - kFall }}>
            {/* les cartes sortent par le haut du booster ouvert */}
            <div className="pm-clip" style={{ top: 0, height: packY - (packW * 1.433) / 2 + (packW * 1.433 * topCut) / 100 + 40 }}>
              {fan.map((c) => (
                <C key={c.id} card={face(c.id)} x={540 + c.dx * kRise} y={lerp(packY + 120, packY - 420, kRise) + Math.abs(c.dx) * 0.25} w={330} tf={`rotate(${c.r * kRise}deg)`} />
              ))}
            </div>
            <Pack pack={OPEN_PACK} x={540 + shakeP} y={packY} w={packW} tf={`rotateY(${(1 - kIn) * -40}deg) scale(${lerp(0.8, 1, kIn)})`} clip={t >= tear ? `inset(${topCut}% 0 0 0)` : undefined} style={{ filter: 'drop-shadow(0 30px 60px rgba(0,0,0,.6))' }} />
            {t >= tear && (
              <Pack pack={OPEN_PACK} x={540 + kTear * 520} y={packY - kTear * 260} w={packW} tf={`rotate(${kTear * 38}deg)`} clip={`inset(0 0 ${100 - topCut}% 0)`} style={{ opacity: 1 - span(t, tear + 0.3, tear + 0.6) }} />
            )}
          </div>
        )}
        {revealed && <C card={face(REVEAL)} x={540} y={1010} w={lerp(380, 600, kCard)} tf={`rotateY(${(1 - span(t, pop, pop + 0.6)) * 180 + Math.sin((t - pop) * 2) * 8}deg)`} style={{ filter: 'drop-shadow(0 0 70px rgba(255,177,87,.6))', opacity: clamp(span(t, pop, pop + 0.05)) }} />}
      </div>
      <Shards t={t} at={tear} x={540} y={packY - 420} n={34} color={['#fff', '#ffe08a']} seed={21} spread={600} life={1.2} />
      <Shards t={t} at={pop} x={540} y={1000} n={110} color={['#fff', '#ffe08a', '#ffb157', '#ff7a8a', '#c86bff']} seed={23} />
      <Flash k={flashAt(t, pop, 0.45)} />
      {revealed && (
        <div className="pm-label" style={{ top: 1500, color: '#ffc861', opacity: clamp(span(t, pop + 0.25, pop + 0.35)), transform: `translateX(-50%) scale(${lerp(1.8, 1, backOut(span(t, pop + 0.25, pop + 0.55)))})` }}>
          LÉGENDAIRE
        </div>
      )}
      <Title t={t} at={t0 + 0.05} l1="Ouvre" l2="des boosters" out={9.85} />
    </>
  );
}

// ───────────── plein d'infos sur chaque carte ─────────────

/** Les infos de la carte de la Panthère des neiges, comme dans le jeu (mesures, habitat, encyclopédie). */
const INFOS: { text: string; x: number; y: number; r: number }[] = [
  { text: '⚖️ 45 kg', x: 215, y: 640, r: -6 },
  { text: '📏 2,1 m', x: 870, y: 720, r: 5 },
  { text: '⏳ Vit 15 ans', x: 230, y: 930, r: 4 },
  { text: '🏔️ Haute montagne', x: 785, y: 1030, r: -4 },
  { text: '🍖 Mange des bouquetins', x: 330, y: 1240, r: -3 },
  { text: '⚠️ Espèce vulnérable', x: 750, y: 1360, r: 4 },
];

function Info({ t }: { t: number }) {
  // t part de 0 au début du plan. 0 → 1,9 : les infos sortent autour de la carte ; 1,9 : la carte monte et sa fiche
  // (la même que dans le jeu) arrive dessous et défile.
  const FICHE = 1.95;
  const kFiche = easeInOut(span(t, FICHE, FICHE + 0.5));
  const scroll = easeInOut(span(t, FICHE + 0.6, INFO_LEN - 0.15));
  const kCard = easeInOut(span(t, 0, 0.45));
  const at = (i: number) => 0.3 + i * (BEAT / 2);
  const factAt = at(INFOS.length) + 0.1;
  const kFact = backOut(span(t, factAt, factAt + 0.4));
  const out = span(t, INFO_LEN - 0.2, INFO_LEN);
  return (
    <>
      <Backdrop t={t + 9} color="rgba(255, 140, 110, 0.4)" rays={0.6} y={53} />
      <Dust t={t} n={34} seed={5} color="#ffe4a8" />
      <div className="pm-stage" style={{ perspective: 1800 }}>
        <C card={face(REVEAL)} x={lerp(540, 210, kFiche)} y={lerp(lerp(1010, 1000, kCard), 560, kFiche)} w={lerp(lerp(600, 470, kCard), 300, kFiche)} tf={`rotateY(${Math.sin(t * 1.8) * 8}deg) rotateZ(${-6 * kFiche}deg)`} style={{ filter: 'drop-shadow(0 0 60px rgba(255,177,87,.5))', opacity: 1 - out }} />
      </div>
      {kFiche > 0 && (
        <div className="pm-fiche" style={{ top: lerp(1950, 780, kFiche), opacity: clamp(kFiche * 2) * (1 - out) }}>
          <div style={{ transform: `translateY(${-scroll * 60}px)` }}>
            <div>
              <CardStats card={face(REVEAL)} />
            </div>
          </div>
        </div>
      )}
      {INFOS.map((c, i) => {
        const k = backOut(span(t, at(i), at(i) + 0.3));
        if (k <= 0 || kFiche >= 1) return null;
        const fly = easeIn(span(t, FICHE - 0.1 + i * 0.03, FICHE + 0.25 + i * 0.03));
        return (
          <div key={c.text} className="pm-info" style={{ left: c.x + (c.x < 540 ? -1 : 1) * fly * 700, top: c.y + Math.sin(t * 2 + i) * 6, opacity: clamp(k * 3) * (1 - out), transform: `translate(-50%, -50%) rotate(${c.r}deg) scale(${lerp(0.2, 1, k)})` }}>
            {c.text}
          </div>
        );
      })}
      {kFact > 0 && kFiche < 1 && (
        <div className="pm-fact" style={{ opacity: clamp(kFact * 3) * (1 - kFiche * 2), transform: `translateX(-50%) scale(${lerp(0.4, 1, kFact)})` }}>
          💡 Elle ne sait pas rugir : elle miaule&nbsp;!
        </div>
      )}
      <Shards t={t} at={at(0)} x={540} y={1000} n={40} color={['#fff', '#ffe08a']} seed={51} spread={700} life={1.2} />
      <Title t={t} at={0.05} l1="Plein d'infos" l2="sur chaque carte" out={INFO_LEN - 0.2} />
    </>
  );
}

// ───────────── la réserve, l'actu, le quiz ─────────────

const PENS: Partial<Record<EnclosId, string[]>> = {
  foret: ['panda', 'cerf', 'ours-brun', 'renard-roux'],
  savane: ['lion', 'girafe', 'zebre', 'elephant', 'guepard'],
  ferme: ['vache', 'cochon', 'cheval'],
  marais: ['flamant-rose', 'hippopotame'],
  banquise: ['ours-polaire', 'manchot-empereur'],
  jungle: ['tigre', 'gorille'],
  aquarium: ['orque', 'poisson-clown'],
  montagne: ['panthere-des-neiges'],
};
const RESERVE: SceneModel = {
  open: new Set(Object.keys(PENS) as EnclosId[]),
  animals: Object.fromEntries(Object.entries(PENS).map(([k, ids]) => [k, ids!.filter((id) => ATHLETES_BY_ID[id]).map((id) => spriteForAthlete(ATHLETES_BY_ID[id]))])),
  gains: { foret: 74, savane: 135, ferme: 26, marais: 32, banquise: 54, jungle: 50, aquarium: 62, montagne: 30 },
  rate: 463,
};

function ReserveCanvas({ t, width }: { t: number; width: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    drawScene(ref.current!.getContext('2d')!, t, RESERVE);
  });
  return <canvas ref={ref} width={SCENE_W} height={SCENE_H} style={{ display: 'block', width, height: (width * SCENE_H) / SCENE_W, imageRendering: 'pixelated' }} />;
}

/** Un panneau du jeu (capture ou canvas) qui arrive en 3D et avance doucement vers nous. */
function panelTf(t: number, a: number, b: number, from: 1 | -1) {
  const k = easeOut(span(t, a, a + 0.45));
  const out = easeIn(span(t, b - 0.22, b));
  return `rotateY(${(1 - k) * from * 55 + Math.sin((t - a) * 1.8) * 4 - out * from * 50}deg) rotateX(${(1 - k) * 12}deg) scale(${lerp(0.6, 1, k) + span(t, a, b) * 0.06})`;
}

function Reserve({ t }: { t: number }) {
  const [a, b] = S.reserve;
  const w = 900;
  const pan = easeInOut(span(t, a + 0.3, b)) * ((w * SCENE_H) / SCENE_W - 1080);
  const coins = Math.round(lerp(1240, 2630, span(t, a + 0.4, b - 0.1)));
  return (
    <>
      <Backdrop t={t} color="rgba(185, 229, 127, 0.3)" rays={0.35} y={55} />
      <Dust t={t} n={30} seed={13} color={LIME} opacity={0.5} />
      <div className="pm-stage" style={{ perspective: 1800 }}>
        <div className="pm-panel" style={{ left: 540, top: 1070, width: w, height: 1080, transform: `translate(-50%, -50%) ${panelTf(t, a, b, -1)}` }}>
          <div style={{ transform: `translateY(${-pan}px)` }}>
            <ReserveCanvas t={t} width={w} />
          </div>
        </div>
      </div>
      <div className="pm-chip" style={{ top: 1660, opacity: clamp(span(t, a + 0.5, a + 0.7)) * (1 - span(t, b - 0.2, b)), transform: `translateX(-50%) scale(${lerp(0.5, 1, backOut(span(t, a + 0.5, a + 0.8)))})` }}>
        🪙 {coins.toLocaleString('fr-FR')} crédits gagnés
      </div>
      <Title t={t} at={a + 0.05} l1="Construis" l2="ta réserve" out={b - 0.2} />
    </>
  );
}

function Actu({ t }: { t: number }) {
  const [a, b] = S.actu;
  return (
    <>
      <Backdrop t={t} color="rgba(110, 170, 255, 0.32)" rays={0.35} y={55} />
      <Dust t={t} n={30} seed={19} color="#cfe4ff" opacity={0.5} />
      <div className="pm-stage" style={{ perspective: 1800 }}>
        <div className="pm-panel pm-panel--shot" style={{ left: 540, top: 1060, width: 960, transform: `translate(-50%, -50%) ${panelTf(t, a, b, 1)}` }}>
          <img src={actuImg} alt="" />
        </div>
      </div>
      <Title t={t} at={a + 0.05} l1="Lis l'actu" l2="des animaux" out={b - 0.2} />
    </>
  );
}

const QUIZ_HIT = 14.4;
function Quiz({ t }: { t: number }) {
  const [a, b] = S.quiz;
  const done = t >= QUIZ_HIT;
  // le doigt arrive sur « Il glapit » (en haut à gauche des réponses)
  const kFinger = easeOut(span(t, a + 0.35, QUIZ_HIT - 0.05));
  const press = t > QUIZ_HIT - 0.08 && t < QUIZ_HIT + 0.12 ? 0.85 : 1;
  const w = 960;
  return (
    <>
      <Backdrop t={t} color={done ? 'rgba(185, 229, 127, 0.4)' : 'rgba(110, 170, 255, 0.3)'} rays={done ? 0.7 : 0.3} y={55} />
      <Dust t={t} n={30} seed={29} color={LIME} opacity={0.5} />
      <div className="pm-stage" style={{ perspective: 1800 }}>
        <div className="pm-panel pm-panel--shot" style={{ left: 540, top: 1080, width: w, transform: `translate(-50%, -50%) ${panelTf(t, a, b, -1)}` }}>
          <img src={done ? quizDoneImg : quizImg} alt="" />
        </div>
        {!done && (
          <div className="pm-finger" style={{ left: lerp(860, 235, kFinger), top: lerp(1820, 1180, kFinger), opacity: clamp(kFinger * 3), transform: `translateZ(300px) scale(${press})` }}>
            👆
          </div>
        )}
      </div>
      <Shards t={t} at={QUIZ_HIT} x={300} y={1190} n={90} color={[LIME, '#fff', '#ffe08a']} seed={33} spread={800} life={1.4} />
      <Flash k={flashAt(t, QUIZ_HIT, 0.3) * 0.5} color={LIME} />
      <Title t={t} at={a + 0.05} l1="Réponds à la" l2="question du jour" out={b - 0.2} />
    </>
  );
}

const COLS = 6;
const CW = 210;
const CH = CW * 1.4;
function Album({ t }: { t: number }) {
  const t0 = S.album[0];
  // 13,4 → 14,3 : des cartes jaillissent vers nous ; 14,0 → 15 : elles se rangent dans le classeur
  const fly = span(t, t0 - 0.05, t0 + 0.9);
  const kWall = easeOut(span(t, t0 + 0.35, t0 + 1.2));
  const drift = (t - t0) * 30;
  const trade = t >= S.trade[0];
  const kDim = easeOut(span(t, S.trade[0], S.trade[0] + 0.4));
  const r = mulberry32(77);
  return (
    <>
      <Backdrop t={t} color="rgba(185, 229, 127, 0.22)" y={45} />
      <div className="pm-stage" style={{ perspective: 1500 }}>
        {/* le classeur : un mur de cartes, légèrement incliné */}
        <div className="pm-wall" style={{ transform: `translate(540px, 1000px) rotateX(${lerp(34, 14, kWall)}deg) rotateZ(${lerp(-6, -2, kWall)}deg) translateZ(${lerp(-900, -40, kWall) - kDim * 120}px) translateY(${-drift}px)`, opacity: clamp(kWall * 1.5), filter: kDim ? `brightness(${1 - kDim * 0.45}) blur(${kDim * 3}px)` : undefined }}>
          {WALL.map((id, i) => {
            const col = i % COLS;
            const row = Math.floor(i / COLS);
            const land = easeOut(span(t, t0 + 0.35 + ((i * 7) % 36) * 0.02, t0 + 0.75 + ((i * 7) % 36) * 0.02));
            return <C key={id} card={face(id, VARIANTS[i % VARIANTS.length])} x={(col - (COLS - 1) / 2) * (CW + 18)} y={(row - 2.5) * (CH + 22)} w={CW} tf={`translateZ(${(1 - land) * 700}px) rotate(${(1 - land) * ((i % 5) - 2) * 20}deg)`} style={{ opacity: clamp(land * 3) }} />;
          })}
        </div>
        {/* le tourbillon de cartes qui arrive */}
        {fly < 1 &&
          Array.from({ length: 22 }, (_, i) => {
            const a = r() * Math.PI * 2;
            const delay = r() * 0.3;
            const k = easeIn(span(fly, delay, delay + 0.6));
            if (k <= 0 || k >= 1) return null;
            const d = 40 + k * 1100;
            const back = i % 3 !== 0;
            return <C key={i} card={face(WALL[(i * 5) % WALL.length])} back={back} x={540 + Math.cos(a) * d} y={1000 + Math.sin(a) * d * 1.2} w={lerp(220, 700, k)} tf={`rotate(${(r() - 0.5) * 140 + k * 200}deg) rotateY(${k * 260}deg)`} style={{ opacity: clamp((1 - k) * 4) }} />;
          })}
      </div>
      <div className="pm-topshade" />
      {trade && <Trade t={t} />}
      {!trade && <Title t={t} at={t0 + 0.05} l1="Remplis" l2="ta collection" />}
      {trade && <Title t={t} at={S.trade[0] + 0.05} l1="Échange" l2="avec tes potes" out={18.45} />}
    </>
  );
}

function Trade({ t }: { t: number }) {
  const t0 = S.trade[0];
  const kIn = easeOut(span(t, t0, t0 + 0.4));
  // deux échanges : les cartes tournent l'une autour de l'autre
  const s1 = easeInOut(span(t, t0 + 0.75, t0 + 1.3));
  const s2 = easeInOut(span(t, t0 + 1.7, t0 + 2.25));
  const phase = (s1 + s2) * Math.PI;
  const kOut = easeIn(span(t, 18.35, 18.6));
  const pos = (side: 1 | -1) => {
    const x = 540 + side * Math.cos(phase) * 245 * kIn;
    const z = side * Math.sin(phase) * 160;
    return { x, z };
  };
  const a = pos(-1);
  const b = pos(1);
  const card = (id: string, variant: CardFace['variant'], p: { x: number; z: number }, r: number) => (
    <C key={id} card={face(id, variant)} x={p.x} y={1060} w={430} tf={`translateZ(${p.z + kOut * 600}px) rotate(${r * Math.cos(phase)}deg)`} style={{ zIndex: p.z > 0 ? 2 : 1, opacity: kIn * (1 - kOut), filter: 'drop-shadow(0 20px 40px rgba(0,0,0,.7))' }} />
  );
  return (
    <div className="pm-stage" style={{ perspective: 1600 }}>
      {card('tigre', 'prime', a, -6)}
      {card('panda', 'reverse', b, 6)}
      <div className="pm-swap" style={{ opacity: kIn * (1 - kOut) * (1 - Math.sin(phase) ** 2 * 0.7), transform: `translate(-50%, -50%) rotate(${phase * 57}deg)` }}>
        ⇄
      </div>
    </div>
  );
}

function LogoShot({ t }: { t: number }) {
  const t0 = S.logo[0];
  // 18,6 → 19,5 : on recule devant une immense collection ; 19,55 : le logo claque sur le noir
  const kBack = easeInOut(span(t, t0, 19.45));
  const kBlack = span(t, 19.3, 19.5);
  const slam = 19.55;
  const kLogo = span(t, slam, slam + 0.3);
  const cols = 20;
  const tile = 96;
  return (
    <>
      <div className="pm-bg" style={{ background: '#050806' }} />
      {t < 19.5 && (
        <div className="pm-mosaic" style={{ transform: `translate(540px, 960px) scale(${lerp(1.9, 0.42, kBack)}) rotate(${lerp(-2, 4, kBack)}deg)`, opacity: 1 - kBlack }}>
          {TILES.map((a, i) => (
            <div key={a.id} className="pm-tile" style={{ left: ((i % cols) - cols / 2) * (tile + 8), top: (Math.floor(i / cols) - 6.5) * (tile * 1.4 + 8), width: tile, height: tile * 1.4, borderColor: RARITY_RING[i % RARITY_RING.length] }}>
              <img src={TILE_SRC(a.id)} alt="" />
            </div>
          ))}
        </div>
      )}
      {t >= slam && (
        <div className="pm-biglogo" style={{ top: 900, opacity: clamp(kLogo * 4), transform: `translate(-50%, -50%) scale(${lerp(2.6, 1, backOut(kLogo))})` }}>
          <LogoBlock />
        </div>
      )}
      <Shards t={t} at={slam} x={540} y={900} n={70} color={[LIME, '#fff']} seed={41} />
      <Flash k={flashAt(t, slam, 0.3) * 0.7} color={LIME} />
    </>
  );
}

function LogoBlock() {
  return (
    <div className="pm-logoblock">
      <svg viewBox="0 0 100 100" className="pm-logoblock__paw">
        <g transform="translate(3 4)">
          <PawShape fill="#1f6b43" />
        </g>
        <PawShape fill={LIME} />
      </svg>
      <Logo className="pm-logoblock__name" />
    </div>
  );
}

const FAN: { id: string; v: CardFace['variant']; dx: number; r: number; w: number; dy: number }[] = [
  { id: 'loup', v: 'base', dx: -380, r: -16, w: 380, dy: 90 },
  { id: 'orque', v: 'reverse', dx: -215, r: -8, w: 420, dy: 35 },
  { id: 'tigre', v: 'base', dx: 215, r: 8, w: 420, dy: 35 },
  { id: 'flamant-rose', v: 'base', dx: 380, r: 16, w: 380, dy: 90 },
];

function End({ t }: { t: number }) {
  const t0 = S.end[0];
  const kLogo = easeInOut(span(t, t0, t0 + 0.45));
  const kFan = (i: number) => backOut(span(t, t0 + 0.35 + i * 0.06, t0 + 0.85 + i * 0.06));
  const kBtn = backOut(span(t, t0 + 1.0, t0 + 1.4));
  const fl = Math.sin((t - t0) * 2.4) * 10;
  return (
    <>
      <Backdrop t={t} color={`rgba(185, 229, 127, ${0.35 * span(t, t0, t0 + 0.4)})`} rays={0.7 * span(t, t0, t0 + 0.4)} y={56} />
      <Dust t={t} n={40} seed={17} color={LIME} opacity={0.6} />
      <div className="pm-biglogo" style={{ top: lerp(900, 200, kLogo), transform: `translate(-50%, -50%) scale(${lerp(1, 0.48, kLogo)})` }}>
        <LogoBlock />
      </div>
      <div className="pm-stage" style={{ perspective: 1600 }}>
        {FAN.map((c, i) => {
          const k = kFan(i);
          return <C key={c.id} card={face(c.id, c.v)} x={540 + c.dx * k} y={1080 + c.dy + (1 - k) * 700 + fl * (i % 2 ? 1 : -1) * 0.5} w={c.w} tf={`rotate(${c.r * k}deg)`} style={{ opacity: clamp(k * 3) }} />;
        })}
        <C card={face('pieuvre', 'prime')} x={540} y={1040 + (1 - kFan(4)) * 800 + fl} w={500} tf={`translateZ(120px) rotateY(${Math.sin((t - t0) * 1.7) * 9}deg)`} style={{ opacity: clamp(kFan(4) * 3), filter: 'drop-shadow(0 0 50px rgba(185,229,127,.5))' }} />
      </div>
      <div className="pm-cta" style={{ opacity: clamp(kBtn * 3), transform: `translateX(-50%) scale(${lerp(0.4, 1, kBtn) * (1 + Math.max(0, Math.sin((t - t0) * 6)) * 0.03)})` }}>
        Joue sur animalcards.fr
      </div>
      <Title t={t} at={t0 + 0.4} l1="Et toi, tu veux" l2="quel animal ?" top={360} />
    </>
  );
}

// ───────────── lecteur image par image ─────────────

const root = createRoot(document.getElementById('root')!);
const show = (t: number) => flushSync(() => root.render(<Ad t={t} />));

async function seek(t: number) {
  show(t);
  // les reflets des cartes (Prime, Reverse…) sont des animations CSS : on les cale sur l'horloge de la pub, sinon
  // elles avancent au rythme de la capture et clignotent d'une image à l'autre
  for (const a of document.getAnimations()) {
    a.pause();
    a.currentTime = t * 1000;
  }
  for (const img of document.images) if (img.decoding !== 'sync') img.decoding = 'sync';
  await document.fonts.ready;
  await new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));
}

declare global {
  interface Window {
    __seekAsync: (t: number) => Promise<void>;
    __packCount: number;
  }
}
window.__seekAsync = seek;
window.__seek = (t) => void seek(t);
window.__duration = DURATION;
window.__packCount = PACK_COUNT;
show(0);

// aperçu en temps réel (sans son) quand on ouvre la page à la main
if (!new URLSearchParams(location.search).has('capture')) {
  const start = performance.now();
  const loop = () => {
    const t = ((performance.now() - start) / 1000) % DURATION;
    show(t);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
