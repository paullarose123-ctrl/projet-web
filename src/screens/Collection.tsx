import { useEffect, useMemo, useState } from 'react';
import { busyUids, reservedUids } from '../engine/reserve';
import { useGame, formatBalles } from '../store/game';
import { useUi } from '../store/ui';
import { ATHLETES_BY_ID } from '../data/athletes';
import { cardsOfSerie, currentSerie, releasedAthletes, releasedSeries, serieDef, serieOf } from '../engine/series';
import { serieProgress } from '../engine/badges';
import { useNow } from '../hooks/useNow';
import { SPORTS, SPORT_ORDER } from '../data/sports';
import { RARITIES, RARITY_TIERS, canBeAnimated, canBePrime, canBeReverse, collectionNumber, displayName, quickSellValue, rarityOf, rarityScore } from '../engine/cards';
import type { OwnedCard, RarityId, SportId } from '../engine/types';
import { Card } from '../components/Card';
import { SportIcon } from '../components/SportIcon';
import { Landscape } from '../components/PackScene';
import { WorldMap } from '../components/WorldMap';
import { SCREEN_SCENES } from '../art/scenes';
import { SaisonHead } from '../components/Saison';
import { num, tr } from '../i18n';
import { PlayersView } from './Players';
import { LeaderboardView } from './Leaderboard';

type Sort = 'number' | 'rarity' | 'recent' | 'name';

// On n'affiche qu'une page de cartes à la fois : la base peut contenir des milliers d'espèces.
const PAGE = 120;

function MoreButton({ shown, total, onMore }: { shown: number; total: number; onMore: () => void }) {
  if (shown >= total) return null;
  return (
    <div className="more">
      <button type="button" className="btn btn--ghost" onClick={onMore}>
        {tr(`Afficher plus (${num(total - shown)} restantes)`, `Show more (${num(total - shown)} left)`)}
      </button>
    </div>
  );
}

interface Group {
  key: string;
  cards: OwnedCard[];
}

function normalize(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

/**
 * Doublons vendables : on garde toujours un exemplaire (celui de la réserve, sinon le plus ancien), les cartes
 * verrouillées, celles de l'équipe et celles installées dans la réserve.
 */
function useExtraCopies(): OwnedCard[] {
  const collection = useGame((s) => s.collection);
  const team = useGame((s) => s.team);
  const reserve = useGame((s) => s.reserve);
  return useMemo(() => {
    const reserved = busyUids(reserve);
    const byKey = new Map<string, OwnedCard[]>();
    for (const card of collection) {
      const key = `${card.athleteId}:${card.variant}`;
      byKey.set(key, [...(byKey.get(key) ?? []), card]);
    }
    const extras: OwnedCard[] = [];
    for (const cards of byKey.values()) {
      const sorted = cards.slice().sort((a, b) => a.obtainedAt - b.obtainedAt);
      const keep = sorted.find((c) => reserved.has(c.uid)) ?? sorted[0];
      for (const card of sorted) if (card !== keep && !card.locked && !team.includes(card.uid) && !reserved.has(card.uid)) extras.push(card);
    }
    return extras;
  }, [collection, team, reserve]);
}

function Club() {
  const collection = useGame((s) => s.collection);
  const team = useGame((s) => s.team);
  const reserve = useGame((s) => s.reserve);
  const reserved = useMemo(() => busyUids(reserve), [reserve]);
  const inPens = useMemo(() => reservedUids(reserve), [reserve]);
  const quickSell = useGame((s) => s.quickSell);
  const openDetail = useUi((s) => s.openDetail);
  const [query, setQuery] = useState('');
  const [sport, setSport] = useState<SportId | ''>('');
  const [rarity, setRarity] = useState<RarityId | ''>('');
  // finition : se combine avec la rareté (ex. Légendaire + Reverse)
  const [finish, setFinish] = useState<'' | 'reverse' | 'prime'>('');
  // 0 : toutes les séries
  const [serie, setSerie] = useState(0);
  const [sort, setSort] = useState<Sort>('number');
  const [dupesOnly, setDupesOnly] = useState(false);
  const [confirmDupes, setConfirmDupes] = useState(false);
  const [limit, setLimit] = useState(PAGE);
  const released = releasedSeries();

  useEffect(() => setLimit(PAGE), [query, sport, rarity, finish, serie, sort, dupesOnly]);

  const groups = useMemo(() => {
    const map = new Map<string, Group>();
    for (const card of collection) {
      const key = `${card.athleteId}:${card.variant}`;
      const group = map.get(key) ?? { key, cards: [] };
      group.cards.push(card);
      map.set(key, group);
    }
    const q = normalize(query.trim());
    let list = [...map.values()].filter((group) => {
      const athlete = ATHLETES_BY_ID[group.cards[0].athleteId];
      if (sport && athlete.sport !== sport) return false;
      if (serie && serieOf(athlete) !== serie) return false;
      if (rarity && rarityOf(athlete).id !== rarity) return false;
      if (finish && group.cards[0].variant !== finish) return false;
      if (dupesOnly && group.cards.length < 2) return false;
      if (q && !normalize(`${displayName(athlete)} ${athlete.nick ?? ''} ${athlete.latin ?? ''}`).includes(q)) return false;
      return true;
    });
    const finishRank = { anime: 800, prime: 500, reverse: 200, base: 0 };
    const rank = (g: Group) => rarityOf(ATHLETES_BY_ID[g.cards[0].athleteId]).order * 1000 + finishRank[g.cards[0].variant] + rarityScore(ATHLETES_BY_ID[g.cards[0].athleteId]);
    list = list.sort((a, b) => {
      if (sort === 'number') return collectionNumber(ATHLETES_BY_ID[a.cards[0].athleteId]).localeCompare(collectionNumber(ATHLETES_BY_ID[b.cards[0].athleteId]), 'fr', { numeric: true });
      if (sort === 'rarity') return rank(b) - rank(a);
      if (sort === 'recent') return Math.max(...b.cards.map((c) => c.obtainedAt)) - Math.max(...a.cards.map((c) => c.obtainedAt));
      return ATHLETES_BY_ID[a.cards[0].athleteId].last.localeCompare(ATHLETES_BY_ID[b.cards[0].athleteId].last, 'fr');
    });
    return list;
  }, [collection, query, sport, rarity, finish, serie, sort, dupesOnly]);

  const extraCopies = useExtraCopies();
  const extrasValue = extraCopies.reduce((sum, c) => sum + quickSellValue(ATHLETES_BY_ID[c.athleteId], c.variant), 0);

  // pastilles de filtres : pour chaque série et chaque rareté, les espèces découvertes sur le total
  const discovered = useGame((s) => s.discovered);
  const rarityCounts = useMemo(() => {
    const counts = Object.fromEntries(RARITY_TIERS.map((id) => [id, [0, 0]])) as Record<RarityId, [number, number]>;
    for (const athlete of releasedAthletes()) {
      if (serie && serieOf(athlete) !== serie) continue;
      const entry = counts[rarityOf(athlete).id];
      entry[1] += 1;
      if (discovered[athlete.id]) entry[0] += 1;
    }
    return counts;
  }, [discovered, serie]);

  // Reverse et Prime : les espèces qui existent dans cette finition, et combien tu en as eues
  const primesFound = useGame((s) => s.primesFound);
  const finishCounts = useMemo(() => {
    const reverseOwned = new Set(collection.filter((c) => c.variant === 'reverse').map((c) => c.athleteId));
    const primeOwned = new Set([...Object.keys(primesFound), ...collection.filter((c) => c.variant === 'prime').map((c) => c.athleteId)]);
    const counts = { reverse: [0, 0], prime: [0, 0] } as Record<'reverse' | 'prime', [number, number]>;
    for (const athlete of releasedAthletes()) {
      if (serie && serieOf(athlete) !== serie) continue;
      if (canBeReverse(athlete)) {
        counts.reverse[1] += 1;
        if (reverseOwned.has(athlete.id)) counts.reverse[0] += 1;
      }
      if (canBePrime(athlete)) {
        counts.prime[1] += 1;
        if (primeOwned.has(athlete.id)) counts.prime[0] += 1;
      }
    }
    return counts;
  }, [collection, primesFound, serie]);

  if (!collection.length) {
    return (
      <div className="empty">
        <p>{tr('Tu n’as encore aucune carte.', 'You have no cards yet.')}</p>
        <p className="muted">{tr('Ouvre un booster gratuit pour accueillir tes premiers animaux.', 'Open a free booster to welcome your first animals.')}</p>
      </div>
    );
  }

  return (
    <>
      {extraCopies.length > 0 && (
        <section className="panel dupes-panel" aria-labelledby="dupes-title">
          <div>
            <h2 id="dupes-title">
              {tr(
                `${extraCopies.length} doublon${extraCopies.length > 1 ? 's' : ''} vendable${extraCopies.length > 1 ? 's' : ''}`,
                `${extraCopies.length} duplicate${extraCopies.length > 1 ? 's' : ''} to sell`,
              )}
            </h2>
            <p className="muted">
              {tr('Un exemplaire de chaque carte est toujours conservé dans ton album. Valeur au comptoir :', 'One copy of each card always stays in your album. Counter value:')}{' '}
              <span className="dupes-panel__value">+{formatBalles(extrasValue)}</span>
            </p>
          </div>
          {!confirmDupes ? (
            <button type="button" className="btn btn--gold" onClick={() => setConfirmDupes(true)}>
              {tr('Tout vendre', 'Sell all')} (+{formatBalles(extrasValue)})
            </button>
          ) : (
            <span className="btn-row">
              <button
                type="button"
                className="btn btn--gold"
                onClick={() => {
                  quickSell(extraCopies.map((c) => c.uid));
                  setConfirmDupes(false);
                }}
              >
                {tr('Confirmer la vente', 'Confirm the sale')}
              </button>
              <button type="button" className="btn btn--ghost" onClick={() => setConfirmDupes(false)}>
                {tr('Annuler', 'Cancel')}
              </button>
            </span>
          )}
        </section>
      )}

      {released.length > 1 && (
        <div className="chips" role="group" aria-label={tr('Série', 'Series')}>
          <button type="button" className={`chip-filter${serie === 0 ? ' is-active' : ''}`} aria-pressed={serie === 0} onClick={() => setSerie(0)}>
            {tr('Toutes les séries', 'All series')}
          </button>
          {released.map((def) => {
            const [done, total] = serieProgress(discovered, def.number);
            return (
              <button
                key={def.number}
                type="button"
                className={`chip-filter${serie === def.number ? ' is-active' : ''}`}
                aria-pressed={serie === def.number}
                onClick={() => setSerie(def.number)}
              >
                {tr('Série', 'Series')} {def.number} · {def.name}{' '}
                <small>
                  {done}/{total}
                </small>
              </button>
            );
          })}
        </div>
      )}
      <div className="chips chips--compact" role="group" aria-label={tr('Rareté', 'Rarity')}>
        <button
          type="button"
          className={`chip-filter${rarity === '' && finish === '' ? ' is-active' : ''}`}
          aria-pressed={rarity === '' && finish === ''}
          onClick={() => {
            setRarity('');
            setFinish('');
          }}
        >
          {tr('Toutes', 'All')}
        </button>
        {RARITY_TIERS.slice()
          .reverse()
          .map((id) => (
            <button
              key={id}
              type="button"
              className={`chip-filter rarity-row--${id}${rarity === id ? ' is-active' : ''}`}
              aria-pressed={rarity === id}
              onClick={() => setRarity(rarity === id ? '' : id)}
            >
              <span className="rarity-dot" />
              {RARITIES[id].name}{' '}
              <small>
                {rarityCounts[id][0]}/{rarityCounts[id][1]}
              </small>
            </button>
          ))}
        {(['reverse', 'prime'] as const).map((id) => (
          <button
            key={id}
            type="button"
            className={`chip-filter rarity-row--${id}${finish === id ? ' is-active' : ''}`}
            aria-pressed={finish === id}
            onClick={() => setFinish(finish === id ? '' : id)}
          >
            <span className="rarity-dot" />
            {id === 'reverse' ? 'Reverse' : 'Prime'}{' '}
            <small>
              {finishCounts[id][0]}/{finishCounts[id][1]}
            </small>
          </button>
        ))}
      </div>

      <div className="filters filters--sticky" role="search">
        <label className="field field--grow">
          <span className="visually-hidden">{tr('Rechercher un animal', 'Search for an animal')}</span>
          <input id="club-search" type="search" placeholder={tr('Rechercher une espèce', 'Search for a species')} value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
        <label className="field">
          <span className="visually-hidden">{tr('Famille', 'Family')}</span>
          <select id="club-sport" value={sport} onChange={(e) => setSport(e.target.value as SportId | '')}>
            <option value="">{tr('Toutes les familles', 'All families')}</option>
            {SPORT_ORDER.map((id) => (
              <option key={id} value={id}>
                {SPORTS[id].name}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span className="visually-hidden">{tr('Trier', 'Sort')}</span>
          <select id="club-sort" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
            <option value="number">{tr('Tri : numéro', 'Sort: number')}</option>
            <option value="rarity">{tr('Tri : plus rares', 'Sort: rarest')}</option>
            <option value="recent">{tr('Tri : plus récentes', 'Sort: newest')}</option>
            <option value="name">{tr('Tri : nom', 'Sort: name')}</option>
          </select>
        </label>
        <label className="toggle">
          <input id="club-dupes" type="checkbox" checked={dupesOnly} onChange={(e) => setDupesOnly(e.target.checked)} />
          <span>{tr('Doublons seulement', 'Duplicates only')}</span>
        </label>
      </div>

      <p className="muted small">
        {tr(`${groups.length} carte${groups.length > 1 ? 's' : ''} affichée${groups.length > 1 ? 's' : ''}`, `${groups.length} card${groups.length === 1 ? '' : 's'} shown`)}
      </p>
      <div className="card-grid">
        {groups.slice(0, limit).map((group) => {
          const card = group.cards[0];
          return (
            <div key={group.key} className="card-cell">
              <Card card={card} size="sm" tilt onClick={() => openDetail({ card })} />
              {group.cards.length > 1 && <span className="count-badge">×{group.cards.length}</span>}
              {group.cards.some((c) => team.includes(c.uid)) && <span className="team-badge">{tr('Équipe', 'Team')}</span>}
              {group.cards.some((c) => reserved.has(c.uid)) && <span className="team-badge team-badge--reserve">{group.cards.some((c) => inPens.has(c.uid)) ? tr('Réserve', 'Reserve') : tr('Expédition', 'Expedition')}</span>}
              {group.cards.some((c) => c.locked) && (
                <span className="lock-badge" aria-label={tr('Verrouillée', 'Locked')}>
                  <svg viewBox="0 0 16 16" aria-hidden="true">
                    <path d="M4,7 V5 A4,4 0 0 1 12,5 V7 M3,7 H13 V14 H3 Z" />
                  </svg>
                </span>
              )}
            </div>
          );
        })}
      </div>
      <MoreButton shown={limit} total={groups.length} onMore={() => setLimit((l) => l + PAGE)} />
    </>
  );
}

/** Onglet des cartes Habitat dans l'album, après les familles. */
function HabitatTab({ active, done, total, onClick }: { active: boolean; done: number; total: number; onClick: () => void }) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      className={`sport-tab${active ? ' is-active' : ''}${done === total ? ' is-complete' : ''}`}
      onClick={onClick}
      style={{ ['--sport' as string]: '#e9c77b' }}
    >
      <svg className="sport-icon" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M3 19 L9 9 L13 15 L16 11 L21 19 Z M15.5 6.5 A2 2 0 1 1 15.49 6.5" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinejoin="round" />
      </svg>
      <span>Habitats</span>
      <small>
        {done}/{total}
      </small>
    </button>
  );
}

/** Onglet des cartes Animées (une vraie vidéo) dans l'album de la Série 1, après les Habitats. */
function AnimeeTab({ active, done, total, onClick }: { active: boolean; done: number; total: number; onClick: () => void }) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      className={`sport-tab sport-tab--anime${active ? ' is-active' : ''}${done === total ? ' is-complete' : ''}`}
      onClick={onClick}
      style={{ ['--sport' as string]: '#e0314a' }}
    >
      <svg className="sport-icon" viewBox="0 0 24 24" aria-hidden="true">
        <rect x="3" y="5" width="18" height="14" rx="2.5" fill="none" stroke="currentColor" strokeWidth={1.8} />
        <path d="M10 9 L15.5 12 L10 15 Z" fill="currentColor" />
      </svg>
      <span>{tr('Animées', 'Animated')}</span>
      <small>
        {done}/{total}
      </small>
    </button>
  );
}

/**
 * L'album : un par série (Série 1 · Animaux du monde, Série 2 · Mexique…), chacun rangé par famille, puis ses
 * Habitats. Le choix de la série n'apparaît qu'une fois la deuxième sortie.
 */
function Album() {
  const discovered = useGame((s) => s.discovered);
  const collection = useGame((s) => s.collection);
  const openDetail = useUi((s) => s.openDetail);
  const now = useNow(60_000);
  const released = releasedSeries(now);
  // par défaut, l'album de la série la plus récente
  const [serie, setSerie] = useState(() => currentSerie().number);
  const cards = useMemo(() => cardsOfSerie(serie), [serie]);
  // les familles présentes dans la série (toutes pour la Série 1)
  const families = useMemo(() => SPORT_ORDER.filter((id) => cards.some((a) => a.sport === id && !a.habitat)), [cards]);
  // une famille de la série, ses cartes Habitat, ou (Série 1) ses cartes Animées
  const [sport, setSport] = useState<SportId | 'habitats' | 'animees'>(() => families[0] ?? 'felins');
  const animees = useMemo(() => (serie === 1 ? cards.filter((a) => canBeAnimated(a)) : []), [serie, cards]);
  const animeesOwned = new Set(collection.filter((c) => c.variant === 'anime').map((c) => c.athleteId));
  const [limit, setLimit] = useState(PAGE);
  // Toutes, Possédées ou Manquantes
  const [own, setOwn] = useState<'all' | 'owned' | 'missing'>('all');

  useEffect(() => setLimit(PAGE), [sport, serie, own]);
  // en changeant de série, on revient à sa première famille
  useEffect(
    () => setSport((s) => (s === 'habitats' || (s === 'animees' && animees.length) || families.includes(s as SportId) ? s : (families[0] ?? 'felins'))),
    [families, animees.length],
  );

  const athletes = useMemo(
    () =>
      // de la plus rare (Icônes, Légendaires) à la plus commune, puis dans l'ordre des numéros de collection
      (sport === 'animees' ? animees : cards.filter((a) => (sport === 'habitats' ? !!a.habitat : a.sport === sport && !a.habitat))).sort(
        (a, b) => rarityOf(b).order - rarityOf(a).order || collectionNumber(a).localeCompare(collectionNumber(b), 'fr', { numeric: true }),
      ),
    [sport, cards, animees],
  );
  const has = (id: string) => (sport === 'animees' ? animeesOwned.has(id) : !!discovered[id]);
  const owned = athletes.filter((a) => has(a.id)).length;
  const shown = own === 'all' ? athletes : athletes.filter((a) => has(a.id) === (own === 'owned'));
  const habitats = cards.filter((a) => a.habitat);
  const [serieOwned, serieTotal] = serieProgress(discovered, serie);

  return (
    <>
      {released.length > 1 && (
        <div className="serie-switch" role="tablist" aria-label={tr('Séries de l’album', 'Album series')}>
          {released.map((def) => {
            const [done, total] = serieProgress(discovered, def.number);
            return (
              <button
                key={def.number}
                type="button"
                role="tab"
                aria-selected={serie === def.number}
                className={`serie-switch__tab serie-switch__tab--${def.number}${serie === def.number ? ' is-active' : ''}`}
                onClick={() => setSerie(def.number)}
              >
                <b>
                  {tr('Série', 'Series')} {def.number}
                </b>
                <span>{def.name}</span>
                <small>
                  {done}/{total} {tr('espèces', 'species')}
                </small>
              </button>
            );
          })}
        </div>
      )}
      {serie > 1 && (
        <p className="serie-goal muted small">
          {tr(
            `Toutes les espèces de la Série ${serie} (${serieOwned}/${serieTotal}, sans ses ${cardsOfSerie(serie).some((a) => a.retired && !a.habitat) ? 'Icônes ni ses ' : ''}Habitats) donnent le badge ${serieDef(serie).name}.`,
            `All the species of Series ${serie} (${serieOwned}/${serieTotal}, without its ${cardsOfSerie(serie).some((a) => a.retired && !a.habitat) ? 'Icons or ' : ''}Habitats) earn the ${serieDef(serie).name} badge.`,
          )}
        </p>
      )}
      <div className="sport-tabs" role="tablist" aria-label={tr('Familles de l’album', 'Album families')}>
        {families.map((id) => {
          const all = cards.filter((a) => a.sport === id && !a.habitat);
          const done = all.filter((a) => discovered[a.id]).length;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={sport === id}
              className={`sport-tab${sport === id ? ' is-active' : ''}${done === all.length ? ' is-complete' : ''}`}
              onClick={() => setSport(id)}
              style={{ ['--sport' as string]: SPORTS[id].color }}
            >
              <SportIcon sport={id} />
              <span>{SPORTS[id].name}</span>
              <small>
                {done}/{all.length}
              </small>
            </button>
          );
        })}
        <HabitatTab
          active={sport === 'habitats'}
          done={habitats.filter((a) => discovered[a.id]).length}
          total={habitats.length}
          onClick={() => setSport('habitats')}
        />
        {animees.length > 0 && (
          <AnimeeTab active={sport === 'animees'} done={animees.filter((a) => animeesOwned.has(a.id)).length} total={animees.length} onClick={() => setSport('animees')} />
        )}
      </div>
      <div className="album-head">
        <h2>
          {sport === 'habitats' ? 'Habitats' : sport === 'animees' ? tr('Animées', 'Animated') : SPORTS[sport].name} <small>{owned}/{athletes.length}</small>
        </h2>
        <span className="meter">
          <span className="meter__fill" style={{ width: `${(owned / Math.max(1, athletes.length)) * 100}%` }} />
        </span>
      </div>
      <div className="segmented segmented--sm album-own" role="tablist" aria-label={tr('Cartes à afficher', 'Cards to show')}>
        {(
          [
            ['all', tr('Toutes', 'All')],
            ['owned', tr(`Possédées · ${owned}`, `Owned · ${owned}`)],
            ['missing', tr(`Manquantes · ${athletes.length - owned}`, `Missing · ${athletes.length - owned}`)],
          ] as const
        ).map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={own === id} className={own === id ? 'is-active' : ''} onClick={() => setOwn(id)}>
            {label}
          </button>
        ))}
      </div>
      <div className="card-grid card-grid--album">
        {shown.slice(0, limit).map((athlete) => {
          // onglet des Animées : la version Animée de l'espèce, à obtenir en plus de sa carte classique
          const anime = sport === 'animees';
          const have = anime ? animeesOwned.has(athlete.id) : !!discovered[athlete.id];
          const mine = collection.find((c) => c.athleteId === athlete.id && (!anime || c.variant === 'anime'));
          const card = mine ?? { athleteId: athlete.id, variant: anime ? ('anime' as const) : ('base' as const) };
          return (
            <div key={athlete.id} className={`card-cell${have ? '' : ' card-cell--missing'}`}>
              {/* une carte pas encore découverte reste grisée, et ne s'ouvre pas : rien à lire dessus avant de l'avoir */}
              <Card card={card} size="xs" locked={!have} onClick={have ? () => openDetail({ card }) : undefined} />
              {!have && <span className="album-name">{athlete.last}</span>}
            </div>
          );
        })}
      </div>
      <MoreButton shown={limit} total={shown.length} onMore={() => setLimit((l) => l + PAGE)} />
    </>
  );
}

export function CollectionScreen() {
  const viewedPlayer = useUi((s) => s.viewedPlayer);
  const [view, setView] = useState<'club' | 'album' | 'carte' | 'joueurs' | 'classement'>(() => (viewedPlayer ? 'joueurs' : 'album'));
  // « Sa collection » depuis la liste des amis : on arrive directement sur la collection de ce joueur
  useEffect(() => {
    if (viewedPlayer) setView('joueurs');
  }, [viewedPlayer]);
  // en quittant l'onglet Joueurs ou la collection, on revient la fois suivante à la liste des joueurs
  useEffect(() => {
    if (view !== 'joueurs' && useUi.getState().viewedPlayer) useUi.getState().viewPlayer(null);
  }, [view]);
  useEffect(() => () => useUi.getState().viewPlayer(null), []);
  const discovered = useGame((s) => s.discovered);
  const extras = useExtraCopies().length;
  const total = releasedAthletes().length;
  const found = releasedAthletes().filter((a) => discovered[a.id]).length;
  const pct = Math.round((found / Math.max(1, total)) * 100);
  return (
    <div className="screen">
      <header className="screen__head screen__head--art">
        <Landscape className="screen__art" scene={SCREEN_SCENES.collection} seed="collection" />
        <SaisonHead seed="collection" />
        <div>
          <p className="eyebrow">Collection</p>
          <h1>{tr('Ma collection', 'My collection')}</h1>
          <div className="coll-progress">
            <p className="coll-progress__line">
              <span>
                <b>{found}</b>/ {total} {tr('cartes découvertes', 'cards discovered')}
              </span>
              <span className="coll-progress__pct">{tr(`${pct} %`, `${pct}%`)}</span>
            </p>
            <span className="meter">
              <span className="meter__fill" style={{ width: `${pct}%` }} />
            </span>
          </div>
        </div>
        <div className="segmented" role="tablist" aria-label={tr('Vue de la collection', 'Collection view')}>
          <button type="button" role="tab" aria-selected={view === 'album'} className={view === 'album' ? 'is-active' : ''} onClick={() => setView('album')}>
            Album
          </button>
          <button type="button" role="tab" aria-selected={view === 'club'} className={view === 'club' ? 'is-active' : ''} onClick={() => setView('club')}>
            {tr('Mes cartes', 'My cards')}
            <span className="hide-phone">{tr(' · Doublons', ' · Duplicates')}</span>
            {extras > 0 && <span className="tab-count">{extras}</span>}
          </button>
          <button type="button" role="tab" aria-selected={view === 'carte'} className={view === 'carte' ? 'is-active' : ''} onClick={() => setView('carte')}>
            {tr('Carte du monde', 'World map')}
          </button>
          <button type="button" role="tab" aria-selected={view === 'joueurs'} className={view === 'joueurs' ? 'is-active' : ''} onClick={() => setView('joueurs')}>
            {tr('Joueurs', 'Players')}
          </button>
          <button type="button" role="tab" aria-selected={view === 'classement'} className={view === 'classement' ? 'is-active' : ''} onClick={() => setView('classement')}>
            {tr('Classement', 'Leaderboard')}
          </button>
        </div>
      </header>
      {view === 'carte' ? (
        <WorldMap />
      ) : (
        // un seul grand bloc pour tout l'Album ou Mes cartes : séries, familles, filtres et cartes
        <section className="panel coll-panel">{view === 'club' ? <Club /> : view === 'joueurs' ? <PlayersView /> : view === 'classement' ? <LeaderboardView /> : <Album />}</section>
      )}
    </div>
  );
}
