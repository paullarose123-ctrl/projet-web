import { AnimeesAnnonce } from '../components/AnimeesAnnonce';
import { useMemo, useState, type CSSProperties } from 'react';
import { useGame, OBJECTIVES, MAX_FREE_PACKS, FREE_PACK_INTERVAL } from '../store/game';
import { useUi } from '../store/ui';
import { useNow, formatDuration } from '../hooks/useNow';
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
import { locale, tr } from '../i18n';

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
        <h2 id="invite-title">{packsOpened > 0 ? tr('Tes cartes ne sont pas encore sauvegardées', 'Your cards are not saved yet') : tr('Garde ta collection pour toujours', 'Keep your collection forever')}</h2>
        <p className="muted">{tr('Un pseudo et un mot de passe suffisent pour sauvegarder tes cartes sur tous tes appareils.', 'A username and a password are all it takes to save your cards on all your devices.')}</p>
      </div>
      <div className="invite__actions">
        <button type="button" className="btn btn--danger" onClick={() => setTab('profil')}>
          {tr('Créer mon compte', 'Create my account')}
        </button>
        <button type="button" className="invite__close" onClick={hide} aria-label={tr('Masquer jusqu’à demain', 'Hide until tomorrow')}>
          ×
        </button>
      </div>
    </section>
  );
}

/** Le mois d'une date, dans la langue du joueur (« décembre », « December »). */
function monthOf(date: Date): string {
  return date.toLocaleDateString(locale(), { month: 'long' });
}

/** Ce que contient une série : « 425 espèces, 30 Habitats et 20 Icônes ». */
function serieContents(serie: SerieDef): string {
  const cards = cardsOfSerie(serie.number);
  const species = cards.filter((a) => !a.habitat).length;
  const habitats = cards.filter((a) => a.habitat).length;
  const icons = cards.filter((a) => a.retired && !a.habitat).length;
  // une série sans Icône (l'Hiver) : « 95 espèces et 6 Habitats »
  if (!icons) return tr(`${species} espèces et ${habitats} Habitats`, `${species} species and ${habitats} Habitats`);
  return tr(`${species} espèces, ${habitats} Habitats et ${icons} Icônes`, `${species} species, ${habitats} Habitats and ${icons} Icons`);
}

/** La même chose en court, pour les tuiles des séries : « 424 espèces · 26 Habitats · 25 Icônes ». */
function serieContentsShort(serie: SerieDef): string {
  const cards = cardsOfSerie(serie.number);
  const species = cards.filter((a) => !a.habitat).length;
  const habitats = cards.filter((a) => a.habitat).length;
  const icons = cards.filter((a) => a.retired && !a.habitat).length;
  return [tr(`${species} espèces`, `${species} species`), `${habitats} Habitats`, ...(icons ? [tr(`${icons} Icônes`, `${icons} Icons`)] : [])].join(' · ');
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
    ...released.map((serie) => ({ serie: serie.number, label: tr('disponible', 'available'), state: 'live' })),
    ...(next ? [{ serie: next.number, label: monthOf(next.release), state: 'next' }] : []),
    { serie: (next ?? current).number + 1, label: tr('bientôt', 'soon'), state: 'later' },
  ];
  // la série mise en avant : la prochaine (son compte à rebours), sinon la dernière sortie
  const hiver = (next ?? current).number === 3;
  return (
    <section className={`expansion cv${hiver ? ' expansion--hiver' : ''}`} aria-labelledby="expansion-title">
      <div className="expansion__text">
        <p className="eyebrow">{tr('Extensions', 'Expansions')}</p>
        {next ? <Countdown current={current} next={next} now={now} /> : (
          <>
            <h2 id="expansion-title">
              {tr(`La Série ${current.number} · ${current.name} est arrivée`, `Series ${current.number} · ${current.name} is here`)}
            </h2>
            <p className="expansion__sub">
              {tr(
                `${serieContents(current)} à collectionner : leur booster gratuit attend sur l’accueil avec ceux des autres séries, et leurs cartes sortent aussi de tous les packs de la boutique. Chaque série a son album.`,
                `${serieContents(current)} to collect: their free booster waits on the home screen next to the other series, and their cards also come out of every pack in the shop. Each series has its own album.`,
              )}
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
                {tr(`Ouvrir un booster ${current.name}`, `Open a ${current.name} booster`)}
              </button>
              <button type="button" className="btn btn--ghost" onClick={() => setTab('collection')}>
                {tr(`Album de la Série ${current.number}`, `Series ${current.number} album`)}
              </button>
            </div>
          </>
        )}
        <ol className="expansion__timeline">
          {timeline.map((step) => (
            <li key={step.serie} className={`is-${step.state}`}>
              <i aria-hidden="true" />
              <b>{tr('Série', 'Series')} {step.serie}</b>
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
        {tr(`La Série ${next.number} · ${next.name} arrive en ${monthOf(release)}`, `Series ${next.number} · ${next.name} arrives in ${monthOf(release)}`)}
      </h2>
      <p className="expansion__sub">
        {next.teaser ? `${next.teaser} ` : ''}
        {tr(
          <>
            La <b>Série {current.number} · {current.name}</b> est disponible : {serieContents(current)}.
          </>,
          <>
            <b>Series {current.number} · {current.name}</b> is available: {serieContents(current)}.
          </>,
        )}
        {!next.teaser &&
          tr(
            ' Les prochaines séries partiront chacune à la découverte d’un pays : ses espèces, ses habitats et son booster.',
            ' Each upcoming series will explore a country: its species, its habitats and its booster.',
          )}
      </p>
      <div className="expansion__countdown" aria-label={tr(`Série ${next.number} dans ${days} jours et ${hours} heures`, `Series ${next.number} in ${days} days and ${hours} hours`)}>
        <span className="expansion__next">{tr(`Série ${next.number} · le 1er ${monthOf(release)}`, `Series ${next.number} · ${monthOf(release)} 1st`)}</span>
        <div className="countdown">
          {[
            [days, tr('jours', 'days')],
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
    ? tr('Stock plein : ouvre un booster pour relancer le compteur', 'Stock full: open a booster to restart the timer')
    : freePacks > 0
      ? tr(`Prochain booster dans ${formatDuration(nextFreePackAt - now)}`, `Next booster in ${formatDuration(nextFreePackAt - now)}`)
      : tr('Stock vide : un booster revient toutes les heures', 'Stock empty: a booster comes back every hour');

  return (
    <section className={`hero hero--series${season === 'halloween' ? '' : ' hero--bleu'}`} aria-labelledby="hero-title">
      {/* le paysage peint ne reste qu'à Halloween ; le reste de l'année, le fond bleu des autres annonces de l'accueil */}
      {season === 'halloween' && <Landscape className="hero__art" scene={HERO_SCENE_HALLOWEEN} seed="accueil" />}
      <SaisonHead seed="accueil" pendants={false} />
      <div className="series-hero__head">
        <div className="series-hero__title">
          <p className="eyebrow">{tr('Boosters gratuits', 'Free boosters')}</p>
          <h1 id="hero-title">
            {freePacks > 0 ? (
              tr(
                `${freePacks} booster${freePacks > 1 ? 's' : ''} t’attend${freePacks > 1 ? 'ent' : ''}`,
                `${freePacks} booster${freePacks > 1 ? 's' : ''} waiting for you`,
              )
            ) : (
              tr(`Prochain booster dans ${formatDuration(nextFreePackAt - now)}`, `Next booster in ${formatDuration(nextFreePackAt - now)}`)
            )}
          </h1>
          <p className="hero__sub">
            {tr(
              `Un nouveau booster toutes les heures, jusqu’à ${MAX_FREE_PACKS} d’avance. Plus une espèce est célèbre, plus sa carte est rare.`,
              `A new booster every hour, up to ${MAX_FREE_PACKS} in stock. The more famous a species, the rarer its card.`,
            )}
          </p>
        </div>
        <div className={`series-hero__status${full ? ' is-full' : freePacks > 0 ? '' : ' is-empty'}`} role="status">
          <span className="series-hero__dot" aria-hidden="true" />
          <span>{status}</span>
          <span className="hero__pips" role="img" aria-label={tr(`${freePacks} booster${freePacks > 1 ? 's' : ''} sur ${MAX_FREE_PACKS}`, `${freePacks} booster${freePacks === 1 ? '' : 's'} out of ${MAX_FREE_PACKS}`)}>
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
                aria-label={tr(`Ouvrir un booster Série ${serie.number} · ${serie.name}`, `Open a Series ${serie.number} · ${serie.name} booster`)}
                onClick={() => open(serie.number)}
              >
                <PackArt tone={pack.tone} name={pack.name} title={serie.name} size={pack.size} className={freePacks > 0 ? 'is-ready' : ''} />
              </button>
              {fresh && <b className="serie-tile__new">{tr('Nouveau', 'New')}</b>}
              <div className="serie-tile__text">
                <span className="serie-tile__kicker">{tr('Série', 'Series')} {serie.number}</span>
                <h2>{serie.name}</h2>
                <p>{serieContentsShort(serie)}</p>
              </div>
              <button
                type="button"
                className={`btn btn--primary serie-tile__open ${boosterButton(serie.number)}`}
                disabled={freePacks <= 0}
                onClick={() => open(serie.number)}
              >
                {tr(`Ouvrir · Série ${serie.number}`, `Open · Series ${serie.number}`)}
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
        <h2 id="summary-title">{tr('Ta collection', 'Your collection')}</h2>
        <div className="summary__actions">
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={() => {
              // les badges sont dans le Profil : on y va, puis on descend jusqu'à eux
              setTab('profil');
              window.setTimeout(() => document.getElementById('mes-badges')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120);
            }}
          >
            {tr('Voir mes badges', 'See my badges')}
          </button>
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => setTab('collection')}>
            {tr('Voir l’album', 'See the album')}
          </button>
        </div>
      </div>
      <div className="summary__box">
        <p className="summary__big">
          <b>{owned}</b> / {total} {tr('cartes découvertes', 'cards discovered')}
        </p>
        <p className="summary__detail">
          <b>{stats.speciesOwned}</b> / {stats.species} {tr('espèces', 'species')} · <b>{stats.habitatsOwned}</b> / {stats.habitats} {tr('habitats', 'habitats')}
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
        <span className="objective__reward objective__reward--done">{tr('Récupéré', 'Claimed')}</span>
      ) : complete ? (
        <button type="button" className="btn btn--gold btn--sm" onClick={onClaim}>
          {tr('Récupérer', 'Claim')} <Balles value={reward} />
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
        <span>{daily.bonus ? tr('Bonus du jour récupéré, à demain !', 'Daily bonus claimed, see you tomorrow!') : tr(`Les ${list.length} objectifs réussis : bonus du jour`, `All ${list.length} goals done: daily bonus`)}</span>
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
  if (list.length === 0) return <p className="muted">{tr('Tous les objectifs sont remplis. Chapeau.', 'All goals completed. Well done.')}</p>;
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
        <h2 id="obj-title">{tr('Objectifs', 'Goals')}</h2>
        <div className="segmented segmented--sm" role="tablist" aria-label={tr('Objectifs', 'Goals')}>
          <button type="button" role="tab" aria-selected={view === 'jour'} className={view === 'jour' ? 'is-active' : ''} onClick={() => setView('jour')}>
            {tr('Du jour', 'Daily')} · {formatDuration(nextMidnight(now) - now)}
          </button>
          <button type="button" role="tab" aria-selected={view === 'general'} className={view === 'general' ? 'is-active' : ''} onClick={() => setView('general')}>
            {tr('Généraux', 'General')}
            {generalReady && <i className="tab-dot" aria-label={tr('(une récompense à récupérer)', '(a reward to claim)')} />}
          </button>
        </div>
      </div>
      {view === 'jour' ? <DailyObjectives /> : <GeneralObjectives />}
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
      <h2 id="recent-title">{tr('Dernières cartes', 'Latest cards')}</h2>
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
      {/* sans compte : l'invitation à créer un compte (masquable pour la journée), juste sous les boosters */}
      <AccountInvite />
      {/* puis les objectifs et le résumé de la collection */}
      <div className="grid-2 grid-2--even">
        <Objectives />
        <CollectionSummary />
      </div>
      {/* jusqu'à fin janvier : les cinq cartes Animées de la Série 1 */}
      <AnimeesAnnonce look="eventail" />
      {/* du 1er au 24 décembre, le calendrier de l'Avent */}
      <AdventCalendar />
      <PiocheMiracle />
      <SaisonBanner />
      <ExpansionBanner />
      <OnlinePlayers />
      <RecentPulls />
      {/* les sources et les droits : du texte important, en noir pour bien se lire */}
      <footer className="home-notes">
        <p className="footnote">
          {tr(
            `Mesures, populations et anecdotes réelles (estimations arrondies). ${releasedAthletes().filter((a) => !a.habitat).length} espèces, dont ${releasedAthletes().filter((a) => a.retired).length} Icônes (espèces disparues), et ${releasedAthletes().filter((a) => a.habitat).length} cartes Habitat. Photos libres de Wikimedia Commons, iNaturalist, Unsplash et Pixabay, auteurs crédités dans la fiche de chaque carte ; pour une Icône sans photo d’elle-même, un animal vivant de la même espèce.`,
            `Real measurements, populations and facts (rounded estimates). ${releasedAthletes().filter((a) => !a.habitat).length} species, including ${releasedAthletes().filter((a) => a.retired).length} Icons (extinct species), and ${releasedAthletes().filter((a) => a.habitat).length} Habitat cards. Free photos from Wikimedia Commons, iNaturalist, Unsplash and Pixabay, with their authors credited on each card; for an Icon with no photo of its own, a living animal of the same species.`,
          )}
        </p>
        <p className="footnote">
          {tr(
            '© 2026 AnimalCards · le jeu, ses dessins et ses textes : tous droits réservés. Mesure d’audience anonyme, sans cookie (GoatCounter).',
            '© 2026 AnimalCards · the game, its artwork and its texts: all rights reserved. Anonymous audience measurement, no cookies (GoatCounter).',
          )}
        </p>
      </footer>
    </div>
  );
}
