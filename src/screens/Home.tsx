import { AnimeesAnnonce } from '../components/AnimeesAnnonce';
import { useMemo, useState, type CSSProperties } from 'react';
import type { CardFace } from '../engine/types';
import { useGame, OBJECTIVES, MAX_FREE_PACKS, FREE_PACK_INTERVAL } from '../store/game';
import { useUi } from '../store/ui';
import { useNow, formatDuration, timeAgo } from '../hooks/useNow';
import { RARITIES, RARITY_TIERS, rarityOf } from '../engine/cards';
import { freePackChoices } from '../engine/packs';
import { PackArt, boosterButton } from '../components/PackArt';
import { Landscape } from '../components/PackScene';
import { HERO_SCENE_HALLOWEEN } from '../art/scenes';
import { AdventCalendar } from '../components/Avent';
import { Card } from '../components/Card';
import { CardBackMexique } from '../components/CardBackMexique';
import { PackArtMexique } from '../components/PackArtMexique';
import { PackArtHiver } from '../components/PackArtHiver';
import { CardBackHiver } from '../components/CardBackHiver';
import { cardsOfSerie, currentSerie, isReleased, nextSerie, releasedAthletes, releasedSeries, serieDef, type SerieDef } from '../engine/series';
import { Balles } from '../components/Balles';
import { PiocheMiracle } from '../components/PiocheMiracle';
import { sfx } from '../audio/sfx';
import { useAccount } from '../store/account';
import { accountsEnabled } from '../account/supabase';
import { OnlinePlayers } from '../components/OnlinePlayers';
import { SaisonBanner, SaisonHead, useSeason } from '../components/Saison';
import { DAILY_BONUS, dailyFor, dailyObjectives, dailyProgress, nextMidnight } from '../engine/daily';

// Les cartes à décrocher, en petit éventail en haut à droite du cadre des boosters : avec l'Hiver, l'ours polaire
// Prime au centre, entouré du lion, du jaguar Prime, du guépard Prime et de l'orang-outan.
const SHOWCASE: CardFace[] = [
  { athleteId: 'guepard', variant: 'prime' },
  { athleteId: 'lion', variant: 'base' },
  { athleteId: 'orang-outan', variant: 'base' },
];

const SHOWCASE_MEXIQUE: CardFace[] = [
  { athleteId: 'guepard', variant: 'prime' },
  { athleteId: 'condor-de-californie', variant: 'base' },
  { athleteId: 'lion', variant: 'base' },
  { athleteId: 'mx-jaguar', variant: 'prime' },
  { athleteId: 'orang-outan', variant: 'base' },
];

const SHOWCASE_HIVER: CardFace[] = [
  { athleteId: 'lion', variant: 'base' },
  { athleteId: 'mx-jaguar', variant: 'prime' },
  { athleteId: 'hv-ours-polaire', variant: 'prime' },
  { athleteId: 'guepard', variant: 'prime' },
  { athleteId: 'orang-outan', variant: 'base' },
];

function MiniShowcase() {
  const openDetail = useUi((s) => s.openDetail);
  const cards = isReleased(3) ? SHOWCASE_HIVER : isReleased(2) ? SHOWCASE_MEXIQUE : SHOWCASE;
  return (
    <figure className="mini-showcase">
      <div className="mini-showcase__fan" style={{ ['--n' as string]: cards.length } as CSSProperties}>
        {cards.map((card, i) => (
          <div key={card.athleteId} className="mini-showcase__slot" style={{ ['--i' as string]: i - (cards.length - 1) / 2 } as CSSProperties}>
            <Card card={card} size="xs" style={{ ['--card-w' as string]: 'var(--mini-w)' }} onClick={() => openDetail({ card })} />
          </div>
        ))}
      </div>
      <figcaption>À décrocher</figcaption>
    </figure>
  );
}

/** Combien de temps l'invitation à créer un compte reste masquée après un clic sur sa croix : un jour. */
const INVITE_HIDE_MS = 24 * 3_600_000;
const INVITE_KEY = 'animalcards-invite-masquee';

function inviteHidden(): boolean {
  try {
    const at = Number(window.localStorage.getItem(INVITE_KEY) ?? 0);
    return Date.now() - at < INVITE_HIDE_MS;
  } catch {
    return false;
  }
}

/**
 * Invitation à créer un compte, tant que le joueur joue en invité : juste sous les boosters, en rouge mais sur une seule
 * bande. La croix la masque pour la journée ; elle revient le lendemain tant que le compte n'est pas créé.
 */
function AccountInvite() {
  const guest = useAccount((s) => !s.session);
  const packsOpened = useGame((s) => s.stats.packsOpened);
  const setTab = useUi((s) => s.setTab);
  const [hidden, setHidden] = useState(inviteHidden);
  if (!guest || !accountsEnabled() || hidden) return null;
  const hide = () => {
    try {
      window.localStorage.setItem(INVITE_KEY, String(Date.now()));
    } catch {
      /* rien */
    }
    setHidden(true);
  };
  return (
    <section className="panel invite invite--alert invite--compact" aria-labelledby="invite-title">
      <div>
        <h2 id="invite-title">{packsOpened > 0 ? 'Tes cartes ne sont pas encore sauvegardées' : 'Garde ta collection pour toujours'}</h2>
        <p className="muted">Un pseudo et un mot de passe suffisent pour sauvegarder tes cartes sur tous tes appareils.</p>
      </div>
      <div className="invite__actions">
        <button type="button" className="btn btn--danger" onClick={() => setTab('profil')}>
          Créer mon compte
        </button>
        <button type="button" className="invite__close" onClick={hide} aria-label="Masquer jusqu’à demain">
          ×
        </button>
      </div>
    </section>
  );
}

const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

/** Ce que contient une série : « 425 espèces, 30 Habitats et 20 Icônes ». */
function serieContents(serie: SerieDef): string {
  const cards = cardsOfSerie(serie.number);
  const species = cards.filter((a) => !a.habitat).length;
  const habitats = cards.filter((a) => a.habitat).length;
  const icons = cards.filter((a) => a.retired && !a.habitat).length;
  // une série sans Icône (l'Hiver) : « 95 espèces et 6 Habitats »
  if (!icons) return `${species} espèces et ${habitats} Habitats`;
  return `${species} espèces, ${habitats} Habitats et ${icons} Icônes`;
}

/** La même chose en court, pour les tuiles des séries : « 424 espèces · 26 Habitats · 25 Icônes ». */
function serieContentsShort(serie: SerieDef): string {
  const cards = cardsOfSerie(serie.number);
  const species = cards.filter((a) => !a.habitat).length;
  const habitats = cards.filter((a) => a.habitat).length;
  const icons = cards.filter((a) => a.retired && !a.habitat).length;
  return [`${species} espèces`, `${habitats} Habitats`, ...(icons ? [`${icons} Icônes`] : [])].join(' · ');
}

/** Une série est « Nouveau » pendant les 45 jours qui suivent sa sortie. */
const NEW_FOR_MS = 45 * 86_400_000;

/**
 * Extensions : avant la sortie d'une série, son compte à rebours ; une fois sortie, son annonce (ses boosters et une
 * de ses cartes). Puis la frise des séries : celles qui sont sorties, la prochaine, la suivante.
 */
function ExpansionBanner() {
  const now = useNow(1000);
  const setTab = useUi((s) => s.setTab);
  const freePacks = useGame((s) => s.freePacks);
  const openFreePack = useGame((s) => s.openFreePack);
  const current = currentSerie(now);
  const next = nextSerie(now);
  const released = releasedSeries(now);
  const timeline = [
    ...released.map((serie) => ({ serie: serie.number, label: 'disponible', state: 'live' })),
    ...(next ? [{ serie: next.number, label: MONTHS[next.release.getMonth()], state: 'next' }] : []),
    { serie: (next ?? current).number + 1, label: 'bientôt', state: 'later' },
  ];
  // la série mise en avant : la prochaine (son compte à rebours), sinon la dernière sortie
  const hiver = (next ?? current).number === 3;
  return (
    <section className={`expansion cv${hiver ? ' expansion--hiver' : ''}`} aria-labelledby="expansion-title">
      <div className="expansion__text">
        <p className="eyebrow">Extensions</p>
        {next ? <Countdown current={current} next={next} now={now} /> : (
          <>
            <h2 id="expansion-title">
              La Série {current.number} · {current.name} est arrivée
            </h2>
            <p className="expansion__sub">
              {serieContents(current)} à collectionner : leur booster gratuit attend sur l’accueil avec ceux des autres séries, et
              leurs cartes sortent aussi de tous les packs de la boutique. Chaque série a son album.
            </p>
            <div className="expansion__cta">
              <button
                type="button"
                className={`btn btn--primary ${boosterButton(current.number)}`}
                disabled={freePacks <= 0}
                onClick={() => {
                  sfx.whoosh();
                  openFreePack(current.number);
                }}
              >
                Ouvrir un booster {current.name}
              </button>
              <button type="button" className="btn btn--ghost" onClick={() => setTab('collection')}>
                Album de la Série {current.number}
              </button>
            </div>
          </>
        )}
        <ol className="expansion__timeline">
          {timeline.map((step) => (
            <li key={step.serie} className={`is-${step.state}`}>
              <i aria-hidden="true" />
              <b>Série {step.serie}</b>
              <span>{step.label}</span>
            </li>
          ))}
        </ol>
      </div>
      {/* la série mise en avant : deux de ses boosters, et devant eux un dos de carte qui garde son mystère (avant sa
          sortie) ou une de ses cartes (après) : l'aigle royal, emblème du drapeau mexicain, ou le harfang des neiges */}
      <div className="expansion__teaser" aria-hidden="true">
        <div className="expansion__pack expansion__pack--left">{hiver ? <PackArtHiver /> : <PackArtMexique />}</div>
        <div className="expansion__pack expansion__pack--right">{hiver ? <PackArtHiver /> : <PackArtMexique />}</div>
        <div className="expansion__card">
          {next ? (
            <>
              {hiver ? <CardBackHiver /> : <CardBackMexique />}
              <span className="expansion__mystery">?</span>
            </>
          ) : (
            // la carte à la largeur de son cadre (112 px), sinon elle en déborde et se retrouve coupée
            <Card card={{ athleteId: hiver ? 'hv-harfang' : 'mx-aigle-royal', variant: 'base' }} size="sm" style={{ ['--card-w' as string]: '112px' }} />
          )}
        </div>
      </div>
    </section>
  );
}

/** Compte à rebours de la prochaine série. */
function Countdown({ current, next, now }: { current: SerieDef; next: SerieDef; now: number }) {
  const release = next.release;
  const left = Math.max(0, release.getTime() - now);
  const days = Math.floor(left / 86_400_000);
  const hours = Math.floor((left % 86_400_000) / 3_600_000);
  const minutes = Math.floor((left % 3_600_000) / 60_000);
  const seconds = Math.floor((left % 60_000) / 1000);
  return (
    <>
      <h2 id="expansion-title">
        La Série {next.number} · {next.name} arrive en {MONTHS[release.getMonth()]}
      </h2>
      <p className="expansion__sub">
        {next.teaser ? `${next.teaser} ` : ''}
        La <b>Série {current.number} · {current.name}</b> est disponible : {serieContents(current)}.
        {!next.teaser && ' Les prochaines séries partiront chacune à la découverte d’un pays : ses espèces, ses habitats et son booster.'}
      </p>
      <div className="expansion__countdown" aria-label={`Série ${next.number} dans ${days} jours et ${hours} heures`}>
        <span className="expansion__next">Série {next.number} · le 1er {MONTHS[release.getMonth()]}</span>
        <div className="countdown">
          {[
            [days, 'jours'],
            [hours, 'h'],
            [minutes, 'min'],
            [seconds, 's'],
          ].map(([value, unit]) => (
            <span key={unit} className="countdown__cell">
              <b>{String(value).padStart(2, '0')}</b>
              <small>{unit}</small>
            </span>
          ))}
        </div>
      </div>
    </>
  );
}

/**
 * Les boosters gratuits : le compteur en haut, puis une tuile par série sortie, chacune avec son sachet, ce qu'elle
 * contient et son propre bouton « Ouvrir ». La réserve de boosters est commune à toutes les séries.
 */
function FreePackHero() {
  const season = useSeason();
  const freePacks = useGame((s) => s.freePacks);
  const nextFreePackAt = useGame((s) => s.nextFreePackAt);
  const openFreePack = useGame((s) => s.openFreePack);
  const now = useNow(1000);
  const full = freePacks >= MAX_FREE_PACKS;
  const progress = full ? 1 : 1 - Math.max(0, nextFreePackAt - now) / FREE_PACK_INTERVAL;
  const choices = freePackChoices(now);
  const open = (serie: number) => {
    sfx.whoosh();
    openFreePack(serie);
  };
  const status = full
    ? 'Stock plein : ouvre un booster pour relancer le compteur'
    : freePacks > 0
      ? `Prochain booster dans ${formatDuration(nextFreePackAt - now)}`
      : 'Stock vide : un booster revient toutes les heures';

  return (
    <section className={`hero hero--series${season === 'halloween' ? '' : ' hero--bleu'}`} aria-labelledby="hero-title">
      {/* le paysage peint ne reste qu'à Halloween ; le reste de l'année, le fond bleu des autres annonces de l'accueil */}
      {season === 'halloween' && <Landscape className="hero__art" scene={HERO_SCENE_HALLOWEEN} seed="accueil" />}
      <SaisonHead seed="accueil" pendants={false} />
      <div className="series-hero__head">
        <div className="series-hero__title">
          <p className="eyebrow">Boosters gratuits</p>
          <h1 id="hero-title">
            {freePacks > 0 ? (
              <>
                {freePacks} booster{freePacks > 1 ? 's' : ''} t’attend{freePacks > 1 ? 'ent' : ''}
              </>
            ) : (
              <>Prochain booster dans {formatDuration(nextFreePackAt - now)}</>
            )}
          </h1>
          <p className="hero__sub">
            Un nouveau booster toutes les heures, jusqu’à {MAX_FREE_PACKS} d’avance. Plus une espèce est célèbre, plus sa carte est rare.
          </p>
        </div>
        <MiniShowcase />
        <div className={`series-hero__status${full ? ' is-full' : freePacks > 0 ? '' : ' is-empty'}`} role="status">
          <span className="series-hero__dot" aria-hidden="true" />
          <span>{status}</span>
          <span className="hero__pips" role="img" aria-label={`${freePacks} booster${freePacks > 1 ? 's' : ''} sur ${MAX_FREE_PACKS}`}>
            {Array.from({ length: MAX_FREE_PACKS }, (_, i) => (
              <i
                key={i}
                className={i < freePacks ? 'is-full' : i === freePacks ? 'is-next' : ''}
                style={i === freePacks ? ({ ['--fill' as string]: `${Math.round(progress * 100)}%` } as CSSProperties) : undefined}
              />
            ))}
          </span>
        </div>
      </div>
      <div className={`series-grid series-grid--${choices.length}`}>
        {choices.map((pack) => {
          const serie = serieDef(pack.serie ?? 1);
          // « Nouveau » : la dernière série sortie, pendant ses premières semaines
          const fresh = choices.length > 1 && serie.number === currentSerie(now).number && now - serie.release.getTime() < NEW_FOR_MS;
          return (
            <article key={pack.id} className={`serie-tile serie-tile--s${serie.number}`}>
              <button
                type="button"
                className="serie-tile__pack"
                disabled={freePacks <= 0}
                aria-label={`Ouvrir un booster Série ${serie.number} · ${serie.name}`}
                onClick={() => open(serie.number)}
              >
                <PackArt tone={pack.tone} name={pack.name} title={serie.name} size={pack.size} className={freePacks > 0 ? 'is-ready' : ''} />
              </button>
              {fresh && <b className="serie-tile__new">Nouveau</b>}
              <div className="serie-tile__text">
                <span className="serie-tile__kicker">Série {serie.number}</span>
                <h2>{serie.name}</h2>
                <p>{serieContentsShort(serie)}</p>
              </div>
              <button
                type="button"
                className={`btn btn--primary serie-tile__open ${boosterButton(serie.number)}`}
                disabled={freePacks <= 0}
                onClick={() => open(serie.number)}
              >
                Ouvrir · Série {serie.number}
              </button>
            </article>
          );
        })}
      </div>
    </section>
  );
}

/** Ta collection, en un coup d'œil : cartes découvertes, espèces et Habitats, puis une pastille par rareté. */
function CollectionSummary() {
  const discovered = useGame((s) => s.discovered);
  const setTab = useUi((s) => s.setTab);

  const stats = useMemo(() => {
    const totals = Object.fromEntries(RARITY_TIERS.map((id) => [id, { owned: 0, total: 0 }])) as Record<string, { owned: number; total: number }>;
    let species = 0;
    let speciesOwned = 0;
    let habitats = 0;
    let habitatsOwned = 0;
    for (const athlete of releasedAthletes()) {
      const entry = totals[rarityOf(athlete).id];
      const have = !!discovered[athlete.id];
      entry.total += 1;
      if (have) entry.owned += 1;
      if (athlete.habitat) {
        habitats += 1;
        if (have) habitatsOwned += 1;
      } else {
        species += 1;
        if (have) speciesOwned += 1;
      }
    }
    return { totals, species, speciesOwned, habitats, habitatsOwned };
  }, [discovered]);

  const owned = stats.speciesOwned + stats.habitatsOwned;
  const total = stats.species + stats.habitats;
  return (
    <section className="panel summary cv" aria-labelledby="summary-title">
      <div className="summary__head">
        <h2 id="summary-title">Ta collection</h2>
        <button type="button" className="btn btn--ghost btn--sm" onClick={() => setTab('collection')}>
          Voir l’album
        </button>
      </div>
      <div className="summary__box">
        <p className="summary__big">
          <b>{owned}</b> / {total} cartes découvertes
        </p>
        <p className="summary__detail">
          <b>{stats.speciesOwned}</b> / {stats.species} espèces · <b>{stats.habitatsOwned}</b> / {stats.habitats} habitats
        </p>
        <span className="meter meter--thin">
          <span className="meter__fill" style={{ width: `${(owned / Math.max(1, total)) * 100}%` }} />
        </span>
      </div>
      <ul className="summary__rarities">
        {RARITY_TIERS.slice()
          .reverse()
          .map((id) => (
            <li key={id} className={`rarity-row--${id}`}>
              <span className="rarity-dot" />
              <span className="summary__rarity-name">{RARITIES[id].name}</span>
              <span className="summary__rarity-count">
                {stats.totals[id].owned}/{stats.totals[id].total}
              </span>
            </li>
          ))}
      </ul>
    </section>
  );
}

/** Une ligne d'objectif : son titre, sa barre, sa progression et sa récompense (ou le bouton pour la récupérer). */
function ObjectiveRow({ title, done, total, reward, claimed, onClaim }: { title: string; done: number; total: number; reward: number; claimed?: boolean; onClaim: () => void }) {
  const complete = done >= total;
  return (
    <li className={`objective${complete ? ' is-complete' : ''}${claimed ? ' is-claimed' : ''}`}>
      <div className="objective__text">
        <span>{title}</span>
        <span className="meter meter--thin">
          <span className="meter__fill" style={{ width: `${Math.min(1, done / total) * 100}%` }} />
        </span>
      </div>
      <span className="objective__progress">
        {Math.min(done, total)}/{total}
      </span>
      {claimed ? (
        <span className="objective__reward objective__reward--done">Récupéré</span>
      ) : complete ? (
        <button type="button" className="btn btn--gold btn--sm" onClick={onClaim}>
          Récupérer <Balles value={reward} />
        </button>
      ) : (
        <Balles value={reward} className="objective__reward" />
      )}
    </li>
  );
}

/**
 * Objectifs du jour : trois défis qui changent à minuit (un booster, un de collection, un de duel). Chacun rempli se
 * récupère ici ; les trois récupérés débloquent un bonus.
 */
function DailyObjectives() {
  const stored = useGame((s) => s.daily);
  const claim = useGame((s) => s.claimDaily);
  const claimBonus = useGame((s) => s.claimDailyBonus);
  const now = useNow(1000);
  const daily = dailyFor(stored, now);
  const list = dailyObjectives(daily.day, isReleased(2, now), isReleased(3, now));
  const allClaimed = list.every((o) => daily.claimed.includes(o.id));
  const claimedCount = list.filter((o) => daily.claimed.includes(o.id)).length;
  return (
    <>
      <div className={`daily__bonus${daily.bonus ? ' is-claimed' : ''}`}>
        <span>{daily.bonus ? 'Bonus du jour récupéré, à demain !' : `Les ${list.length} objectifs réussis : bonus du jour`}</span>
        {!daily.bonus &&
          (allClaimed ? (
            <button type="button" className="btn btn--gold btn--sm" onClick={claimBonus}>
              Bonus <Balles value={DAILY_BONUS} />
            </button>
          ) : (
            <span className="daily__bonus-side">
              <Balles value={DAILY_BONUS} className="objective__reward" />
              <small>
                {claimedCount}/{list.length}
              </small>
            </span>
          ))}
      </div>
      <ul className="objectives">
        {list.map((objective) => {
          const [done, total] = dailyProgress(objective, daily);
          return (
            <ObjectiveRow
              key={objective.id}
              title={objective.title}
              done={done}
              total={total}
              reward={objective.reward}
              claimed={daily.claimed.includes(objective.id)}
              onClaim={() => claim(objective.id)}
            />
          );
        })}
      </ul>
    </>
  );
}

function GeneralObjectives() {
  const state = useGame();
  const claim = useGame((s) => s.claimObjective);
  const list = OBJECTIVES.filter((o) => !state.claimed.includes(o.id)).slice(0, 5);
  if (list.length === 0) return <p className="muted">Tous les objectifs sont remplis. Chapeau.</p>;
  return (
    <ul className="objectives">
      {list.map((objective) => {
        const [done, total] = objective.progress(state);
        return <ObjectiveRow key={objective.id} title={objective.title} done={done} total={total} reward={objective.reward} onClaim={() => claim(objective.id)} />;
      })}
    </ul>
  );
}

/** Les objectifs du jour et les objectifs généraux, dans un seul cadre à deux onglets. */
function Objectives() {
  const [view, setView] = useState<'jour' | 'general'>('jour');
  const now = useNow(1000);
  const generalReady = useGame((s) => OBJECTIVES.some((o) => !s.claimed.includes(o.id) && o.progress(s)[0] >= o.progress(s)[1]));
  return (
    <section className="panel objectives-panel cv" aria-labelledby="obj-title">
      <div className="objectives-panel__head">
        <h2 id="obj-title">Objectifs</h2>
        <div className="segmented segmented--sm" role="tablist" aria-label="Objectifs">
          <button type="button" role="tab" aria-selected={view === 'jour'} className={view === 'jour' ? 'is-active' : ''} onClick={() => setView('jour')}>
            Du jour · {formatDuration(nextMidnight(now) - now)}
          </button>
          <button type="button" role="tab" aria-selected={view === 'general'} className={view === 'general' ? 'is-active' : ''} onClick={() => setView('general')}>
            Généraux{generalReady && <i className="tab-dot" aria-label="(une récompense à récupérer)" />}
          </button>
        </div>
      </div>
      {view === 'jour' ? <DailyObjectives /> : <GeneralObjectives />}
    </section>
  );
}

function MarketNewsPanel() {
  const news = useGame((s) => s.market.news);
  const setTab = useUi((s) => s.setTab);
  const now = useNow(15_000);
  return (
    <section className="panel cv" aria-labelledby="news-title">
      <div className="summary__head">
        <h2 id="news-title">Actu du marché</h2>
        <button type="button" className="btn btn--ghost btn--sm" onClick={() => setTab('mercato')}>
          Ouvrir le marché
        </button>
      </div>
      {news.length === 0 ? (
        <p className="muted">Le marché s’éveille. Les premières tendances arrivent dans quelques minutes.</p>
      ) : (
        <ul className="news">
          {news.slice(0, 5).map((item) => (
            <li key={item.id} className={item.factor >= 1 ? 'is-up' : 'is-down'}>
              <span className="news__arrow" aria-hidden="true">
                {item.factor >= 1 ? '▲' : '▼'}
              </span>
              <span className="news__text">{item.text}</span>
              <time className="news__time">{timeAgo(item.at, now)}</time>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function RecentPulls() {
  const collection = useGame((s) => s.collection);
  const openDetail = useUi((s) => s.openDetail);
  const recent = collection.slice(-8).reverse();
  if (!recent.length) return null;
  return (
    <section className="panel cv" aria-labelledby="recent-title">
      <h2 id="recent-title">Dernières cartes</h2>
      <div className="card-row">
        {recent.map((card) => (
          <Card key={card.uid} card={card} size="xs" onClick={() => openDetail({ card })} />
        ))}
      </div>
    </section>
  );
}

export function HomeScreen() {
  return (
    <div className="screen screen--home">
      <FreePackHero />
      {/* juste après les boosters : les objectifs et le résumé de la collection */}
      <div className="grid-2 grid-2--even">
        <Objectives />
        <CollectionSummary />
      </div>
      {/* sans compte : l'invitation à créer un compte (masquable pour la journée) */}
      <AccountInvite />
      {/* jusqu'à fin janvier : les cinq cartes Animées de la Série 1 */}
      <AnimeesAnnonce look="eventail" />
      {/* du 1er au 24 décembre, le calendrier de l'Avent */}
      <AdventCalendar />
      <PiocheMiracle />
      <SaisonBanner />
      <ExpansionBanner />
      <OnlinePlayers />
      <RecentPulls />
      <MarketNewsPanel />
      <p className="footnote">
        Mesures, populations et anecdotes réelles (estimations arrondies). {releasedAthletes().filter((a) => !a.habitat).length} espèces, dont{' '}
        {releasedAthletes().filter((a) => a.retired).length} Icônes (espèces disparues), et {releasedAthletes().filter((a) => a.habitat).length} cartes Habitat. Photos libres de Wikimedia Commons, iNaturalist, Unsplash et Pixabay, auteurs crédités dans la fiche de chaque carte ; pour une Icône sans photo d’elle-même, un animal vivant de la même espèce.
      </p>
      <p className="footnote">© 2026 AnimalCards · le jeu, ses dessins et ses textes : tous droits réservés. Mesure d’audience anonyme, sans cookie (GoatCounter).</p>
    </div>
  );
}
