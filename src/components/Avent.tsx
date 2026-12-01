import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { useGame } from '../store/game';
import { useNow } from '../hooks/useNow';
import { AVENT, AVENT_DAYS, AVENT_LAYOUT, aventDay, aventOpened, type AventDay } from '../engine/avent';
import { AVENT_BACK } from '../art/avent';
import { WinterScene } from '../art/hiver';
import { ellipse, poly, type Pt } from '../art/kit';
import { BallIcon } from './Balles';
import { MiniPack } from './MiniPack';
import { PackArt } from './PackArt';
import { SportIcon } from './SportIcon';
import { CardBackHiver } from './CardBackHiver';
import { star } from './Noel';
import { sfx } from '../audio/sfx';

// Calendrier de l'Avent, sur l'accueil du 1er au 24 décembre (voir engine/avent.ts), dans le paysage de la Série 3
// (art/hiver.tsx) : la nuit polaire, l'aurore, les sommets et les sapins enneigés. Au premier plan, le grand sapin, en
// aplats bleu nuit et bonnets de neige comme les autres sapins de l'Hiver. Sur ses branches, 23 nichoirs sobres,
// porte ronde numérotée dans le désordre ; tout en haut, l'étoile garde la case du 24. Le nichoir du jour se balance
// doucement ; on le touche, sa porte se retourne sur le cadeau, puis une carte de l'Hiver arrive à l'écran et se
// retourne comme dans un booster. Rien ne clignote : seule la neige tombe.

type BoxState = 'open' | 'today' | 'missed' | 'later';

/** Le cadeau en quelques mots. */
function shortTitle(entry: AventDay): string {
  if (entry.short) return entry.short;
  const reward = entry.reward;
  if (reward.kind === 'credits') return `${reward.amount.toLocaleString('fr-FR')} crédits`;
  if (reward.kind === 'boosters') return `${reward.count} boosters`;
  if (reward.kind === 'energie') return 'Énergie miracle';
  if (reward.pack.id.startsWith('avent-')) return entry.title.replace(/^Une /, '');
  return reward.pack.name;
}

/** Le cadeau en petit, au creux d'un nichoir ouvert. */
function SmallGift({ entry }: { entry: AventDay }) {
  const reward = entry.reward;
  if (reward.kind === 'credits') return <BallIcon className="nichoir__gift" />;
  if (reward.kind === 'boosters') return <MiniPack className="nichoir__gift" />;
  if (reward.kind === 'energie') return <Bolt className="nichoir__gift" />;
  if (reward.pack.sport) return <SportIcon sport={reward.pack.sport} className="nichoir__gift nichoir__gift--sport" />;
  if (reward.pack.id.startsWith('avent-')) return <span className="nichoir__gift nichoir__gift--card" style={{ backgroundImage: AVENT_BACK }} />;
  return <MiniPack className="nichoir__gift" />;
}

function Bolt({ className = '' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M13.5 2L5 13.5H11L9.5 22L19 9.5H12.8Z" fill="#ffd166" stroke="#a8740f" strokeWidth={1} strokeLinejoin="round" />
    </svg>
  );
}

// ───────────── le grand sapin ─────────────

/** Le sapin dans un repère de 100 × 125 : pied, hauteur, demi-largeur du dernier étage. */
const TX = 50;
const TB = 112;
const TH = 106;
const TW = TH * 0.42;
/** Les cinq étages : [haut, bas, demi-largeur], en fractions de la hauteur (0 = pied, -1 = pointe). */
const TIERS: [number, number, number][] = [
  [-1, -0.8, 0.3],
  [-0.88, -0.62, 0.47],
  [-0.71, -0.43, 0.64],
  [-0.53, -0.22, 0.82],
  [-0.33, 0, 1],
];
const ty = (v: number) => TB + v * TH;
const tx = (v: number) => TX + v * TW;

/** Les nichoirs sur les branches : une rangée par étage (2, 3, 4, 5, 6), puis trois dans la neige au pied du sapin. */
const SPOTS: Pt[] = [
  ...TIERS.flatMap(([, bottom, hw], i): Pt[] => {
    const n = i + 2;
    return Array.from({ length: n }, (_, k): Pt => [tx((k - (n - 1) / 2) * ((hw * 1.55) / n)), ty(bottom - 0.085)]);
  }),
  [12, 115.5],
  [31, 118.5],
  [80, 117],
];
/** Les jours des nichoirs, mélangés (le 24 est l'étoile). */
const DAYS = AVENT_LAYOUT.filter((day) => day !== AVENT_DAYS);

/** Un étage : un triangle au bas en pointes, et son bonnet de neige. */
function tierArt([top, bottom, hw]: [number, number, number]): { body: string; snow: string } {
  const body = poly([
    [TX, ty(top)],
    [tx(hw), ty(bottom)],
    [tx(hw * 0.5), ty(bottom - 0.025)],
    [TX, ty(bottom - 0.01)],
    [tx(-hw * 0.5), ty(bottom - 0.025)],
    [tx(-hw), ty(bottom)],
  ]);
  const t = 0.34;
  const sy = top + (bottom - top) * t;
  const snow = poly([
    [TX, ty(top) - 0.4],
    [tx(hw * t), ty(sy)],
    [tx(hw * t * 0.45), ty(sy - 0.02)],
    [tx(hw * t * 0.1), ty(sy + 0.012)],
    [tx(-hw * t * 0.4), ty(sy - 0.018)],
    [tx(-hw * t), ty(sy)],
  ]);
  return { body, snow };
}

const TREE = TIERS.map(tierArt);

/** Le grand sapin, dans le langage des paysages de l'Hiver : des aplats bleu nuit et des bonnets de neige. */
function Tree() {
  return (
    <svg className="avent__tree-art" viewBox="0 0 100 125" aria-hidden="true">
      {/* la neige au pied du sapin, et son ombre bleutée */}
      <path d={ellipse(TX, TB + 3, 62, 9)} fill="#eef5fc" />
      <path d={ellipse(TX, TB + 1.6, TW * 1.1, 3.2)} fill="#9fbfdc" opacity={0.55} />
      <path d={poly([[TX - 3, TB - 6], [TX + 3, TB - 6], [TX + 3.6, TB + 1.6], [TX - 3.6, TB + 1.6]])} fill="#0b2236" />
      {TREE.slice()
        .reverse()
        .map((t, i) => (
          <path key={i} d={t.body} fill={i % 2 ? '#0e2a42' : '#0b2236'} />
        ))}
      {TREE.map((t, i) => (
        <path key={i} d={t.snow} fill="#f4f9ff" opacity={0.92} />
      ))}
    </svg>
  );
}

function Nichoir({ day, index, state, opening, at, onOpen }: { day: number; index: number; state: BoxState; opening: boolean; at: Pt; onOpen: () => void }) {
  const entry = AVENT[day - 1];
  const date = `${day === 1 ? '1er' : day} décembre`;
  const label =
    state === 'open'
      ? `${date} : ${shortTitle(entry)}`
      : state === 'today'
        ? `Ouvrir le nichoir du ${date}`
        : state === 'missed'
          ? `Nichoir du ${date}, passé`
          : `Nichoir du ${date}, à ouvrir ce jour-là`;
  return (
    <button
      type="button"
      className={`nichoir nichoir--${state}${opening ? ' is-opening' : ''}`}
      style={{ left: `${at[0]}%`, top: `${(at[1] / 125) * 100}%`, '--i': index } as CSSProperties}
      disabled={state !== 'today' || opening}
      onClick={onOpen}
      aria-label={label}
      title={label}
    >
      <svg className="nichoir__art" viewBox="-12 -14 24 26" aria-hidden="true">
        <path className="nichoir__body" d="M-9 -3L0 -11L9 -3V10H-9Z" />
        <path className="nichoir__roof" d="M-11 -2.4L0 -12L11 -2.4" />
      </svg>
      {/* la porte ronde : son numéro d'un côté, le cadeau de l'autre (elle se retourne à l'ouverture) */}
      <span className="nichoir__door">
        <b className="nichoir__num">{day}</b>
        <span className="nichoir__gift-side">
          <SmallGift entry={entry} />
        </span>
      </span>
    </button>
  );
}

/** L'étoile en haut du sapin : la case du 24. */
function Etoile({ state, opening, onOpen }: { state: BoxState; opening: boolean; onOpen: () => void }) {
  const entry = AVENT[AVENT_DAYS - 1];
  const label = state === 'open' ? `24 décembre : ${shortTitle(entry)}` : state === 'today' ? 'Ouvrir l’étoile du 24 décembre' : 'L’étoile du 24 décembre, le grand cadeau du réveillon';
  return (
    <button
      type="button"
      className={`etoile etoile--${state}${opening ? ' is-opening' : ''}`}
      style={{ top: `${((ty(-1) - 1.5) / 125) * 100}%` }}
      disabled={state !== 'today' || opening}
      onClick={onOpen}
      aria-label={label}
      title={label}
    >
      <svg viewBox="-12 -12 24 24" aria-hidden="true">
        <path d={star(0, 0.6, 11)} className="etoile__shape" />
      </svg>
      <b>24</b>
    </button>
  );
}

// ───────────── la cérémonie du cadeau ─────────────

/** Le cadeau en grand, au dos de la carte retournée. */
function BigGift({ entry }: { entry: AventDay }) {
  const reward = entry.reward;
  if (reward.kind === 'credits') {
    return (
      <span className="avent-reveal__coins">
        <BallIcon />
        <BallIcon />
        <BallIcon />
        <b>+{reward.amount.toLocaleString('fr-FR')}</b>
      </span>
    );
  }
  if (reward.kind === 'boosters') {
    return (
      <span className="avent-reveal__boosters" style={{ '--n': reward.count } as CSSProperties}>
        {Array.from({ length: reward.count }, (_, k) => (
          <span key={k} style={{ '--k': k - (reward.count - 1) / 2 } as CSSProperties}>
            <MiniPack />
          </span>
        ))}
      </span>
    );
  }
  if (reward.kind === 'energie') return <Bolt className="avent-reveal__bolt" />;
  const pack = reward.pack;
  if (pack.id.startsWith('avent-')) {
    return (
      <span className="avent-reveal__card">
        <CardBackHiver />
        <b>?</b>
      </span>
    );
  }
  return (
    <span className="avent-reveal__pack">
      <PackArt tone={pack.tone} name={pack.name} sport={pack.sport} size={pack.size} />
    </span>
  );
}

function Reveal({ day, onClaim }: { day: number; onClaim: () => void }) {
  const entry = AVENT[day - 1];
  const reward = entry.reward;
  const [ready, setReady] = useState(false);
  useEffect(() => {
    // une carte de l'Hiver arrive, se retourne comme dans un booster et montre le cadeau
    const timers = [
      window.setTimeout(() => sfx.flip(), 900),
      window.setTimeout(() => sfx.reveal(2), 1250),
      window.setTimeout(() => setReady(true), 1800),
    ];
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, []);
  const action = reward.kind === 'pack' ? (reward.pack.size > 1 ? 'Ouvrir le pack' : 'Découvrir la carte') : 'Récupérer';
  return createPortal(
    <div className="avent-reveal" role="dialog" aria-modal="true" aria-label={`Calendrier de l’Avent, ${day} décembre`}>
      <p className="avent-reveal__date">
        Calendrier de l’Avent · {day === 1 ? '1er' : day} décembre
      </p>
      <div className="avent-reveal__stage">
        <div className="avent-flip">
          <div className="avent-flip__inner">
            <div className="avent-flip__back">
              <CardBackHiver />
            </div>
            <div className="avent-flip__face">
              <span className="avent-reveal__gift">
                <BigGift entry={entry} />
              </span>
            </div>
          </div>
        </div>
      </div>
      <div className="avent-reveal__text">
        <h2>{entry.title} !</h2>
        {entry.note && <p>{entry.note}</p>}
      </div>
      <button type="button" className={`btn btn--primary btn--booster-hv btn--lg avent-reveal__claim${ready ? ' is-ready' : ''}`} disabled={!ready} onClick={onClaim}>
        {action}
      </button>
    </div>,
    document.body,
  );
}

// ───────────── le calendrier ─────────────

/** Neige qui tombe doucement sur la forêt : de petits points, comme sur le dos des cartes de l'Hiver. */
const FLAKES = Array.from({ length: 16 }, (_, k) => ({
  left: `${(k * 61.8) % 100}%`,
  '--s': `${2 + ((k * 7) % 3)}px`,
  '--d': `${16 + ((k * 5) % 9)}s`,
  '--delay': `${-((k * 3.7) % 20).toFixed(1)}s`,
  '--o': `${0.45 + ((k * 13) % 35) / 100}`,
})) as CSSProperties[];

/** Le paysage de l'Hiver derrière le calendrier : en largeur sur grand écran, en hauteur sur téléphone. */
function Backdrop() {
  const id = `avent${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <>
      <svg className="avent__scene avent__scene--wide" viewBox="0 0 320 160" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <WinterScene w={320} h={160} id={`${id}w`} seed="Calendrier de l'Avent" moon={[0.93, 0.2]} />
      </svg>
      <svg className="avent__scene avent__scene--tall" viewBox="0 0 120 220" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <WinterScene w={120} h={220} id={`${id}t`} seed="Calendrier de l'Avent · téléphone" moon={[0.86, 0.07]} moonSize={0.5} />
      </svg>
    </>
  );
}

export function AdventCalendar() {
  const now = useNow(60_000);
  const today = aventDay(now);
  const avent = useGame((s) => s.avent);
  const openAvent = useGame((s) => s.openAvent);
  // le nichoir qui s'ouvre, puis le cadeau à l'écran
  const [opening, setOpening] = useState<number | null>(null);
  const [reveal, setReveal] = useState<number | null>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const ref = useRef<HTMLElement>(null);
  const [height, setHeight] = useState(0);
  useLayoutEffect(() => {
    const section = ref.current;
    if (!section) return;
    const measure = () => setHeight(section.offsetHeight);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(section);
    return () => observer.disconnect();
  }, [today]);
  if (!today) return null;

  const opened = aventOpened(avent, now);
  const doneToday = opened.includes(today);
  const entry = AVENT[today - 1];
  const stateOf = (day: number): BoxState => (opened.includes(day) ? 'open' : day === today ? 'today' : day < today ? 'missed' : 'later');
  const open = (day: number) => {
    if (opening || reveal) return;
    sfx.flip();
    setOpening(day);
    timer.current = window.setTimeout(() => setReveal(day), 900);
  };
  const claim = () => {
    if (!reveal) return;
    openAvent(reveal);
    setReveal(null);
    setOpening(null);
  };
  const date = `${today === 1 ? '1er' : today} décembre`;
  const style = { '--fall': `${height || 800}px` } as CSSProperties;

  return (
    <section ref={ref} className="panel avent" aria-labelledby="avent-title" style={style}>
      <div className="avent__sky" aria-hidden="true">
        <Backdrop />
        <span className="avent__snow">
          {FLAKES.map((flake, k) => (
            <i key={k} style={flake} />
          ))}
        </span>
      </div>
      <header className="avent__head">
        <p className="eyebrow">Calendrier de l’Avent</p>
        <h2 id="avent-title">{doneToday ? `${date} : ${entry.title.charAt(0).toLowerCase()}${entry.title.slice(1)} !` : `Ouvre le nichoir du ${date}`}</h2>
        <p className="avent__sub">
          {doneToday
            ? `${entry.note ? `${entry.note}. ` : ''}${today < AVENT_DAYS ? 'Un autre nichoir s’ouvrira demain.' : 'Joyeux Noël !'}`
            : today === AVENT_DAYS
              ? 'Le grand cadeau du réveillon t’attend dans l’étoile du sapin : touche-la !'
              : `${entry.note ? `${entry.note} ! ` : ''}Un nichoir par jour jusqu’au 24 décembre, chacun avec son cadeau ; l’étoile garde celui du réveillon.`}
        </p>
        <p className="avent__progress">
          {opened.length} cadeau{opened.length > 1 ? 'x' : ''} ouvert{opened.length > 1 ? 's' : ''} sur {AVENT_DAYS}
          {today < AVENT_DAYS ? ` · encore ${AVENT_DAYS - today} jour${AVENT_DAYS - today > 1 ? 's' : ''} avant le réveillon` : ' · c’est le réveillon !'}
        </p>
        {!doneToday && (
          <button type="button" className="btn btn--primary btn--booster-hv avent__cta" disabled={!!opening || !!reveal} onClick={() => open(today)}>
            {today === AVENT_DAYS ? 'Ouvrir l’étoile' : 'Ouvrir le nichoir du jour'}
          </button>
        )}
      </header>
      <div className="avent__tree">
        <Tree />
        <Etoile state={stateOf(AVENT_DAYS)} opening={opening === AVENT_DAYS} onOpen={() => open(AVENT_DAYS)} />
        {SPOTS.map((at, k) => (
          <Nichoir key={DAYS[k]} day={DAYS[k]} index={k} state={stateOf(DAYS[k])} opening={opening === DAYS[k]} at={at} onOpen={() => open(DAYS[k])} />
        ))}
      </div>
      {reveal && <Reveal day={reveal} onClaim={claim} />}
    </section>
  );
}
