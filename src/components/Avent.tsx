import { useEffect, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { useGame } from '../store/game';
import { useNow } from '../hooks/useNow';
import { AVENT, AVENT_DAYS, aventDay, aventOpened, type AventDay } from '../engine/avent';
import { AVENT_BACK } from '../art/avent';
import { BallIcon } from './Balles';
import { MiniPack } from './MiniPack';
import { PackArt } from './PackArt';
import { SportIcon } from './SportIcon';
import { CardBackHiver } from './CardBackHiver';
import { sfx } from '../audio/sfx';
import { num, tr } from '../i18n';

// Calendrier de l'Avent, sur l'accueil du 1er au 24 décembre (voir engine/avent.ts). Version simple (décembre 2026) :
// un cadre comme les autres et 24 cases dans l'ordre ; la cérémonie du cadeau (Reveal) ne change pas.
// Ancienne version : dans le paysage de la Série 3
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
  if (reward.kind === 'credits') return tr(`${num(reward.amount)} crédits`, `${num(reward.amount)} credits`);
  if (reward.kind === 'boosters') return `${reward.count} boosters`;
  if (reward.kind === 'energie') return tr('Énergie miracle', 'Miracle energy');
  if (reward.pack.id.startsWith('avent-')) return entry.title.replace(/^(Une|A) /, '');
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
        <b>+{num(reward.amount)}</b>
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
  const action = reward.kind === 'pack' ? (reward.pack.size > 1 ? tr('Ouvrir le pack', 'Open the pack') : tr('Découvrir la carte', 'Reveal the card')) : tr('Récupérer', 'Claim');
  return createPortal(
    <div className="avent-reveal" role="dialog" aria-modal="true" aria-label={tr(`Calendrier de l’Avent, ${day} décembre`, `Advent calendar, December ${day}`)}>
      <p className="avent-reveal__date">
        {tr(`Calendrier de l’Avent · ${day === 1 ? '1er' : day} décembre`, `Advent calendar · December ${day}`)}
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

/**
 * Le calendrier, tout simple : un cadre comme les autres, une ligne de titre avec le bouton du jour, puis les 24 cases
 * dans l'ordre. Une case ouverte montre son cadeau, celle du jour s'allume, les autres attendent.
 */
export function AdventCalendar() {
  const now = useNow(60_000);
  const today = aventDay(now);
  const avent = useGame((s) => s.avent);
  const openAvent = useGame((s) => s.openAvent);
  const [reveal, setReveal] = useState<number | null>(null);
  if (!today) return null;

  const opened = aventOpened(avent, now);
  const doneToday = opened.includes(today);
  const entry = AVENT[today - 1];
  const stateOf = (day: number): BoxState => (opened.includes(day) ? 'open' : day === today ? 'today' : day < today ? 'missed' : 'later');
  const open = (day: number) => {
    if (reveal) return;
    sfx.flip();
    setReveal(day);
  };
  const claim = () => {
    if (!reveal) return;
    openAvent(reveal);
    setReveal(null);
  };
  const date = tr(`${today === 1 ? '1er' : today} décembre`, `December ${today}`);

  return (
    <section className="panel avent-simple" aria-labelledby="avent-title">
      <div className="avent-simple__head">
        <div>
          <h2 id="avent-title" className="avent-simple__title">
            <svg viewBox="-12 -12 24 24" aria-hidden="true">
              <path d="M0-11L3.2-3.6L11-3.4L4.8 1.6L7 9.4L0 4.8L-7 9.4L-4.8 1.6L-11-3.4L-3.2-3.6Z" />
            </svg>
            {tr('Calendrier de l’Avent', 'Advent calendar')}
          </h2>
          <p className="muted small">
            {doneToday
              ? tr(
                  `${date} : ${shortTitle(entry)}. ${today < AVENT_DAYS ? 'Une autre case demain.' : 'Joyeux Noël !'}`,
                  `${date}: ${shortTitle(entry)}. ${today < AVENT_DAYS ? 'Another box tomorrow.' : 'Merry Christmas!'}`,
                )
              : tr('Une case par jour jusqu’au 24 décembre, chacune avec son cadeau.', 'One box a day until December 24, each with its gift.')}{' '}
            {opened.length}/{AVENT_DAYS} {tr('ouvertes.', 'opened.')}
          </p>
        </div>
        {!doneToday && (
          <button type="button" className="btn btn--primary btn--sm" disabled={!!reveal} onClick={() => open(today)}>
            {tr(`Ouvrir la case du ${date}`, `Open the ${date} box`)}
          </button>
        )}
      </div>
      <ol className="avent-simple__grid">
        {AVENT.map((day) => {
          const state = stateOf(day.day);
          const label =
            state === 'open'
              ? tr(`${day.day} décembre : ${shortTitle(day)}`, `December ${day.day}: ${shortTitle(day)}`)
              : state === 'today'
                ? tr(`Ouvrir la case du ${day.day} décembre`, `Open the December ${day.day} box`)
                : state === 'missed'
                  ? tr(`${day.day} décembre, passé`, `December ${day.day}, missed`)
                  : tr(`${day.day} décembre, à ouvrir ce jour-là`, `December ${day.day}, to open on that day`);
          return (
            <li key={day.day}>
              <button
                type="button"
                className={`avent-case avent-case--${state}${day.day === AVENT_DAYS ? ' avent-case--eve' : ''}`}
                disabled={state !== 'today' || !!reveal}
                onClick={() => open(day.day)}
                aria-label={label}
                title={label}
              >
                {state === 'open' ? (
                  <>
                    <SmallGift entry={day} />
                    <small className="avent-case__day">{day.day}</small>
                  </>
                ) : (
                  <>
                    {day.day === AVENT_DAYS && (
                      <svg className="avent-case__star" viewBox="-12 -12 24 24" aria-hidden="true">
                        <path d="M0-11L3.2-3.6L11-3.4L4.8 1.6L7 9.4L0 4.8L-7 9.4L-4.8 1.6L-11-3.4L-3.2-3.6Z" />
                      </svg>
                    )}
                    <b>{day.day}</b>
                    {state === 'today' && <small className="avent-case__today">{tr('Aujourd’hui', 'Today')}</small>}
                  </>
                )}
              </button>
            </li>
          );
        })}
      </ol>
      {reveal && <Reveal day={reveal} onClaim={claim} />}
    </section>
  );
}
