import { AnimeesAnnonce } from '../components/AnimeesAnnonce';
import { useMemo, type CSSProperties, type PointerEvent } from 'react';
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

// Ce qu'on peut décrocher : un guépard en version Prime, le roi des animaux, un orang-outan Épique (éventail fixe) ;
// une fois la Série 2 sortie, deux de ses cartes phares encadrent le lion : le condor de Californie et le jaguar ;
// une fois la Série 3 sortie, l'ours polaire de l'hiver en Prime au centre, entouré des vedettes du froid et du jaguar.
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

/** Avec l'Hiver : les trois séries mêlées autour de l'ours polaire Prime, en vedette au centre. */
const SHOWCASE_HIVER: CardFace[] = [
  { athleteId: 'lion', variant: 'base' },
  { athleteId: 'mx-jaguar', variant: 'prime' },
  { athleteId: 'hv-ours-polaire', variant: 'prime' },
  { athleteId: 'guepard', variant: 'prime' },
  { athleteId: 'orang-outan', variant: 'base' },
];

function Showcase() {
  const openDetail = useUi((s) => s.openDetail);
  const cards = isReleased(3) ? SHOWCASE_HIVER : isReleased(2) ? SHOWCASE_MEXIQUE : SHOWCASE;
  return (
    <figure className="showcase">
      <div className={`showcase__fan${cards.length > 3 ? ' showcase__fan--five' : ''}`}>
        {cards.map((card) => (
          <div key={card.athleteId} className="showcase__slot">
            <Card card={card} size="sm" tilt onClick={() => openDetail({ card })} />
          </div>
        ))}
      </div>
      <figcaption>À décrocher : versions Prime, légendaires et épiques</figcaption>
    </figure>
  );
}

/** Invitation à créer un compte, tant que le joueur joue en invité : tout en haut de l'accueil, en rouge, pour tous. */
function AccountInvite() {
  const guest = useAccount((s) => !s.session);
  const packsOpened = useGame((s) => s.stats.packsOpened);
  const setTab = useUi((s) => s.setTab);
  if (!guest || !accountsEnabled()) return null;
  return (
    <section className="panel invite invite--alert" aria-labelledby="invite-title">
      <div>
        <h2 id="invite-title">{packsOpened > 0 ? 'Tes cartes ne sont pas encore sauvegardées !' : 'Crée ton compte pour garder tes cartes !'}</h2>
        <p className="muted">
          {packsOpened > 0
            ? 'Crée un compte avec un pseudo et un mot de passe : ta progression sera sauvegardée et tu la retrouveras partout.'
            : 'Sans compte, tes cartes peuvent disparaître. Un pseudo, un mot de passe, et ta progression est sauvegardée : tu la retrouves sur n’importe quel appareil.'}
        </p>
      </div>
      <button type="button" className="btn btn--danger" onClick={() => setTab('profil')}>
        Créer mon compte
      </button>
    </section>
  );
}

/** Le booster de l'accueil s'incline en 3D vers la souris. */
function tiltHero(event: PointerEvent<HTMLElement>) {
  if (event.pointerType !== 'mouse') return;
  const rect = event.currentTarget.getBoundingClientRect();
  const x = (event.clientX - rect.left) / rect.width - 0.5;
  const y = (event.clientY - rect.top) / rect.height - 0.5;
  event.currentTarget.style.setProperty('--hx', `${(-y * 18).toFixed(2)}deg`);
  event.currentTarget.style.setProperty('--hy', `${(x * 30).toFixed(2)}deg`);
}

function untiltHero(event: PointerEvent<HTMLElement>) {
  event.currentTarget.style.setProperty('--hx', '0deg');
  event.currentTarget.style.setProperty('--hy', '0deg');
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

function FreePackHero() {
  const season = useSeason();
  const freePacks = useGame((s) => s.freePacks);
  const nextFreePackAt = useGame((s) => s.nextFreePackAt);
  const openFreePack = useGame((s) => s.openFreePack);
  const now = useNow(1000);
  const full = freePacks >= MAX_FREE_PACKS;
  const progress = full ? 1 : 1 - Math.max(0, nextFreePackAt - now) / FREE_PACK_INTERVAL;
  // un booster par série sortie, côte à côte ; la réserve est la même pour les deux
  const choices = freePackChoices(now);
  const duo = choices.length > 1;
  const trio = choices.length > 2;
  const open = (serie: number) => {
    sfx.whoosh();
    openFreePack(serie);
  };

  return (
    <section
      className={`hero${season === 'halloween' ? '' : ' hero--bleu'}${duo ? ' hero--duo' : ''}${trio ? ' hero--trio' : ''}`}
      aria-labelledby="hero-title"
      onPointerMove={tiltHero}
      onPointerLeave={untiltHero}
    >
      {/* le paysage peint ne reste qu'à Halloween ; le reste de l'année, le fond bleu des autres annonces de l'accueil */}
      {season === 'halloween' && <Landscape className="hero__art" scene={HERO_SCENE_HALLOWEEN} seed="accueil" />}
      <SaisonHead seed="accueil" pendants={false} />
      <div className="hero__pack">
        <div className="hero__boosters">
          {choices.map((pack) => {
            const serie = serieDef(pack.serie ?? 1);
            return (
              <button
                key={pack.id}
                type="button"
                className={`hero__booster hero__booster--s${serie.number}`}
                disabled={freePacks <= 0}
                aria-label={`Ouvrir un booster Série ${serie.number} · ${serie.name}`}
                onClick={() => open(serie.number)}
              >
                <span className="hero__tilt">
                  <PackArt tone={pack.tone} name={pack.name} title={serie.name} size={pack.size} className={freePacks > 0 ? 'is-ready' : ''} />
                </span>
              </button>
            );
          })}
        </div>
        {/* les boosters en réserve : des sachets empilés derrière, et une pastille par booster dessous */}
        {!duo && freePacks > 1 && <span className="hero__ghost hero__ghost--1" aria-hidden="true" />}
        {!duo && freePacks > 2 && <span className="hero__ghost hero__ghost--2" aria-hidden="true" />}
        <div className="hero__pips" role="img" aria-label={`${freePacks} booster${freePacks > 1 ? 's' : ''} sur ${MAX_FREE_PACKS}`}>
          {Array.from({ length: MAX_FREE_PACKS }, (_, i) => (
            <i
              key={i}
              className={i < freePacks ? 'is-full' : i === freePacks ? 'is-next' : ''}
              style={i === freePacks ? ({ ['--fill' as string]: `${Math.round(progress * 100)}%` } as CSSProperties) : undefined}
            />
          ))}
        </div>
      </div>
      <div className="hero__text">
        <p className="eyebrow">{duo ? `Boosters gratuits · ${trio ? 'trois' : 'deux'} séries` : `Série 1 · ${serieDef(1).name} · booster gratuit`}</p>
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
          Un nouveau booster toutes les heures, jusqu’à {MAX_FREE_PACKS} d’avance
          {duo ? ', à ouvrir dans la série de ton choix' : ''}. Plus une espèce est célèbre, plus sa carte est rare.
        </p>
        <div className="hero__timer" aria-label={full ? 'Boosters au maximum' : `Prochain booster dans ${formatDuration(nextFreePackAt - now)}`}>
          <div className="meter">
            <div className="meter__fill" style={{ width: `${Math.round(progress * 100)}%` }} />
          </div>
          <span>{full ? `Tu as tes ${MAX_FREE_PACKS} boosters : ouvre-en un pour relancer le compteur` : `+1 dans ${formatDuration(nextFreePackAt - now)}`}</span>
        </div>
        <div className="hero__actions">
          {choices.map((pack) => {
            const serie = serieDef(pack.serie ?? 1);
            return (
              <button
                key={pack.id}
                type="button"
                className={`btn btn--primary hero__open--s${serie.number} ${trio ? '' : duo ? 'btn--lg' : 'btn--xl'} ${boosterButton(pack.serie)}`}
                disabled={freePacks <= 0}
                aria-label={`Ouvrir un booster Série ${serie.number} · ${serie.name}`}
                onClick={() => open(serie.number)}
              >
                {trio ? `Série ${serie.number}` : duo ? `Ouvrir · Série ${serie.number}` : 'Ouvrir un booster'}
              </button>
            );
          })}
        </div>
      </div>
      <Showcase />
    </section>
  );
}

function CollectionSummary() {
  const discovered = useGame((s) => s.discovered);
  const bestPull = useGame((s) => s.stats.bestPull);
  const collection = useGame((s) => s.collection);
  const openDetail = useUi((s) => s.openDetail);
  const setTab = useUi((s) => s.setTab);

  const perRarity = useMemo(() => {
    const totals = Object.fromEntries(RARITY_TIERS.map((id) => [id, { owned: 0, total: 0 }])) as Record<string, { owned: number; total: number }>;
    for (const athlete of releasedAthletes()) {
      const entry = totals[rarityOf(athlete).id];
      entry.total += 1;
      if (discovered[athlete.id]) entry.owned += 1;
    }
    return totals;
  }, [discovered]);

  const owned = Object.keys(discovered).length;
  return (
    <section className="panel summary cv" aria-labelledby="summary-title">
      <div className="summary__head">
        <h2 id="summary-title">Ta collection</h2>
        <button type="button" className="btn btn--ghost btn--sm" onClick={() => setTab('collection')}>
          Voir l’album
        </button>
      </div>
      <div className="summary__body">
        {bestPull ? (
          <div className="summary__best">
            <Card card={bestPull} size="sm" onClick={() => openDetail({ card: bestPull })} />
            <span className="summary__best-label">Meilleure trouvaille</span>
          </div>
        ) : (
          <p className="muted">Ouvre ton premier booster pour commencer ta collection.</p>
        )}
        <div className="summary__stats">
          <div className="bigstat">
            <b>
              {owned}
              <small> / {releasedAthletes().length}</small>
            </b>
            <span>espèces découvertes · {collection.length} cartes</span>
          </div>
          <ul className="rarity-list">
            {RARITY_TIERS.slice()
              .reverse()
              .map((id) => (
                <li key={id} className={`rarity-row rarity-row--${id}`}>
                  <span className="rarity-dot" />
                  <span className="rarity-row__name">{RARITIES[id].name}</span>
                  <span className="rarity-row__count">
                    {perRarity[id].owned}/{perRarity[id].total}
                  </span>
                  <span className="meter meter--thin">
                    <span className="meter__fill" style={{ width: `${(perRarity[id].owned / perRarity[id].total) * 100}%` }} />
                  </span>
                </li>
              ))}
          </ul>
        </div>
      </div>
    </section>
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
  return (
    <section className="panel daily cv" aria-labelledby="daily-title">
      <div className="daily__head">
        <h2 id="daily-title">Objectifs du jour</h2>
        <span className="daily__timer">Nouveaux défis dans {formatDuration(nextMidnight(now) - now)}</span>
      </div>
      <ul className="objectives">
        {list.map((objective) => {
          const [done, total] = dailyProgress(objective, daily);
          const complete = done >= total;
          const claimed = daily.claimed.includes(objective.id);
          return (
            <li key={objective.id} className={`objective${complete ? ' is-complete' : ''}${claimed ? ' is-claimed' : ''}`}>
              <div className="objective__text">
                <span>{objective.title}</span>
                <span className="meter meter--thin">
                  <span className="meter__fill" style={{ width: `${(done / total) * 100}%` }} />
                </span>
              </div>
              <span className="objective__progress">
                {done}/{total}
              </span>
              {claimed ? (
                <span className="objective__reward objective__reward--done">Récupéré</span>
              ) : complete ? (
                <button type="button" className="btn btn--gold btn--sm" onClick={() => claim(objective.id)}>
                  Récupérer <Balles value={objective.reward} />
                </button>
              ) : (
                <Balles value={objective.reward} className="objective__reward" />
              )}
            </li>
          );
        })}
      </ul>
      <div className={`daily__bonus${daily.bonus ? ' is-claimed' : ''}`}>
        <span>{daily.bonus ? 'Bonus du jour récupéré, à demain !' : 'Les trois objectifs réussis : bonus du jour'}</span>
        {!daily.bonus &&
          (allClaimed ? (
            <button type="button" className="btn btn--gold btn--sm" onClick={claimBonus}>
              Bonus <Balles value={DAILY_BONUS} />
            </button>
          ) : (
            <Balles value={DAILY_BONUS} className="objective__reward" />
          ))}
      </div>
    </section>
  );
}

function Objectives() {
  const state = useGame();
  const claim = useGame((s) => s.claimObjective);
  const list = OBJECTIVES.filter((o) => !state.claimed.includes(o.id)).slice(0, 5);
  return (
    <section className="panel cv" aria-labelledby="obj-title">
      <h2 id="obj-title">Objectifs</h2>
      {list.length === 0 && <p className="muted">Tous les objectifs sont remplis. Chapeau.</p>}
      <ul className="objectives">
        {list.map((objective) => {
          const [done, total] = objective.progress(state);
          const complete = done >= total;
          return (
            <li key={objective.id} className={`objective${complete ? ' is-complete' : ''}`}>
              <div className="objective__text">
                <span>{objective.title}</span>
                <span className="meter meter--thin">
                  <span className="meter__fill" style={{ width: `${(done / total) * 100}%` }} />
                </span>
              </div>
              <span className="objective__progress">
                {done}/{total}
              </span>
              {complete ? (
                <button type="button" className="btn btn--gold btn--sm" onClick={() => claim(objective.id)}>
                  Récupérer <Balles value={objective.reward} />
                </button>
              ) : (
                <Balles value={objective.reward} className="objective__reward" />
              )}
            </li>
          );
        })}
      </ul>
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
      {/* sans compte : l'invitation à créer un compte passe avant tout le reste, en rouge */}
      <AccountInvite />
      <FreePackHero />
      {/* jusqu'à fin janvier : les cinq cartes Animées de la Série 1 */}
      <AnimeesAnnonce look="eventail" />
      {/* du 1er au 24 décembre, le calendrier de l'Avent juste sous les boosters gratuits */}
      <AdventCalendar />
      <PiocheMiracle />
      <SaisonBanner />
      <OnlinePlayers />
      <ExpansionBanner />
      <DailyObjectives />
      <div className="grid-2">
        <CollectionSummary />
        <Objectives />
      </div>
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
