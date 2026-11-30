import { useEffect, useMemo, useState } from 'react';
import { busyUids, reservedUids } from '../engine/reserve';
import { useGame, formatBalles } from '../store/game';
import { useUi } from '../store/ui';
import { ATHLETES_BY_ID } from '../data/athletes';
import { cardsOfSerie, currentSerie, releasedAthletes, releasedSeries, serieDef, serieOf } from '../engine/series';
import { serieProgress } from '../engine/badges';
import { useNow } from '../hooks/useNow';
import { SPORTS, SPORT_ORDER } from '../data/sports';
import { RARITIES, RARITY_TIERS, canBeAnimated, collectionNumber, displayName, quickSellValue, rarityOf, rarityScore } from '../engine/cards';
import type { OwnedCard, RarityId, SportId } from '../engine/types';
import { Card } from '../components/Card';
import { SportIcon } from '../components/SportIcon';
import { Landscape } from '../components/PackScene';
import { WorldMap } from '../components/WorldMap';
import { SCREEN_SCENES } from '../art/scenes';
import { SaisonHead } from '../components/Saison';

type Sort = 'number' | 'rarity' | 'recent' | 'name';

// On n'affiche qu'une page de cartes à la fois : la base peut contenir des milliers d'espèces.
const PAGE = 120;

function MoreButton({ shown, total, onMore }: { shown: number; total: number; onMore: () => void }) {
  if (shown >= total) return null;
  return (
    <div className="more">
      <button type="button" className="btn btn--ghost" onClick={onMore}>
        Afficher plus ({(total - shown).toLocaleString('fr-FR')} restantes)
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
  // 0 : toutes les séries
  const [serie, setSerie] = useState(0);
  const [sort, setSort] = useState<Sort>('number');
  const [dupesOnly, setDupesOnly] = useState(false);
  const [confirmDupes, setConfirmDupes] = useState(false);
  const [limit, setLimit] = useState(PAGE);
  const released = releasedSeries();

  useEffect(() => setLimit(PAGE), [query, sport, rarity, serie, sort, dupesOnly]);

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
      if (dupesOnly && group.cards.length < 2) return false;
      if (q && !normalize(`${displayName(athlete)} ${athlete.nick ?? ''} ${athlete.latin ?? ''}`).includes(q)) return false;
      return true;
    });
    const finish = { anime: 800, prime: 500, reverse: 200, base: 0 };
    const rank = (g: Group) => rarityOf(ATHLETES_BY_ID[g.cards[0].athleteId]).order * 1000 + finish[g.cards[0].variant] + rarityScore(ATHLETES_BY_ID[g.cards[0].athleteId]);
    list = list.sort((a, b) => {
      if (sort === 'number') return collectionNumber(ATHLETES_BY_ID[a.cards[0].athleteId]).localeCompare(collectionNumber(ATHLETES_BY_ID[b.cards[0].athleteId]), 'fr', { numeric: true });
      if (sort === 'rarity') return rank(b) - rank(a);
      if (sort === 'recent') return Math.max(...b.cards.map((c) => c.obtainedAt)) - Math.max(...a.cards.map((c) => c.obtainedAt));
      return ATHLETES_BY_ID[a.cards[0].athleteId].last.localeCompare(ATHLETES_BY_ID[b.cards[0].athleteId].last, 'fr');
    });
    return list;
  }, [collection, query, sport, rarity, serie, sort, dupesOnly]);

  // doublons vendables : on garde toujours un exemplaire (celui de la réserve, sinon le plus ancien), les cartes
  // verrouillées, celles de l'équipe et celles installées dans la réserve
  const extraCopies = useMemo(() => {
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
  }, [collection, team, reserved]);
  const extrasValue = extraCopies.reduce((sum, c) => sum + quickSellValue(ATHLETES_BY_ID[c.athleteId], c.variant), 0);

  if (!collection.length) {
    return (
      <div className="empty">
        <p>Tu n’as encore aucune carte.</p>
        <p className="muted">Ouvre un booster gratuit pour accueillir tes premiers animaux.</p>
      </div>
    );
  }

  return (
    <>
      <div className="filters" role="search">
        <label className="field field--grow">
          <span className="visually-hidden">Rechercher un animal</span>
          <input id="club-search" type="search" placeholder="Rechercher un animal" value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
        <label className="field">
          <span className="visually-hidden">Famille</span>
          <select id="club-sport" value={sport} onChange={(e) => setSport(e.target.value as SportId | '')}>
            <option value="">Toutes les familles</option>
            {SPORT_ORDER.map((id) => (
              <option key={id} value={id}>
                {SPORTS[id].name}
              </option>
            ))}
          </select>
        </label>
        {released.length > 1 && (
          <label className="field">
            <span className="visually-hidden">Série</span>
            <select id="club-serie" value={serie} onChange={(e) => setSerie(Number(e.target.value))}>
              <option value={0}>Toutes les séries</option>
              {released.map((def) => (
                <option key={def.number} value={def.number}>
                  Série {def.number} · {def.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <label className="field">
          <span className="visually-hidden">Rareté</span>
          <select id="club-rarity" value={rarity} onChange={(e) => setRarity(e.target.value as RarityId | '')}>
            <option value="">Toutes les raretés</option>
            {RARITY_TIERS.map((id) => (
              <option key={id} value={id}>
                {RARITIES[id].name}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span className="visually-hidden">Trier</span>
          <select id="club-sort" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
            <option value="number">N° de collection</option>
            <option value="rarity">Plus rares</option>
            <option value="recent">Plus récentes</option>
            <option value="name">Nom</option>
          </select>
        </label>
        <label className="toggle">
          <input id="club-dupes" type="checkbox" checked={dupesOnly} onChange={(e) => setDupesOnly(e.target.checked)} />
          <span>Doublons</span>
        </label>
      </div>

      {extraCopies.length > 0 && (
        <div className="dupes-bar">
          <span>
            {extraCopies.length} doublon{extraCopies.length > 1 ? 's' : ''} vendable{extraCopies.length > 1 ? 's' : ''} au comptoir (un exemplaire de chaque carte est conservé).
          </span>
          {!confirmDupes ? (
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => setConfirmDupes(true)}>
              Vendre les doublons
            </button>
          ) : (
            <span className="btn-row">
              <button
                type="button"
                className="btn btn--gold btn--sm"
                onClick={() => {
                  quickSell(extraCopies.map((c) => c.uid));
                  setConfirmDupes(false);
                }}
              >
                Confirmer : +{formatBalles(extrasValue)}
              </button>
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => setConfirmDupes(false)}>
                Annuler
              </button>
            </span>
          )}
        </div>
      )}

      <p className="muted small">
        {groups.length} carte{groups.length > 1 ? 's' : ''} affichée{groups.length > 1 ? 's' : ''}
      </p>
      <div className="card-grid">
        {groups.slice(0, limit).map((group) => {
          const card = group.cards[0];
          return (
            <div key={group.key} className="card-cell">
              <Card card={card} size="sm" tilt onClick={() => openDetail({ card })} />
              {group.cards.length > 1 && <span className="count-badge">×{group.cards.length}</span>}
              {group.cards.some((c) => team.includes(c.uid)) && <span className="team-badge">Équipe</span>}
              {group.cards.some((c) => reserved.has(c.uid)) && <span className="team-badge team-badge--reserve">{group.cards.some((c) => inPens.has(c.uid)) ? 'Réserve' : 'Expédition'}</span>}
              {group.cards.some((c) => c.locked) && (
                <span className="lock-badge" aria-label="Verrouillée">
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
      <span>Animées</span>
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

  useEffect(() => setLimit(PAGE), [sport, serie]);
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
  const owned = athletes.filter((a) => (sport === 'animees' ? animeesOwned.has(a.id) : discovered[a.id])).length;
  const habitats = cards.filter((a) => a.habitat);
  const [serieOwned, serieTotal] = serieProgress(discovered, serie);

  return (
    <>
      {released.length > 1 && (
        <div className="serie-switch" role="tablist" aria-label="Séries de l’album">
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
                <b>Série {def.number}</b>
                <span>{def.name}</span>
                <small>
                  {done}/{total} espèces
                </small>
              </button>
            );
          })}
        </div>
      )}
      {serie > 1 && (
        <p className="serie-goal muted small">
          Toutes les espèces de la Série {serie} ({serieOwned}/{serieTotal}, sans ses{' '}
          {cardsOfSerie(serie).some((a) => a.retired && !a.habitat) ? 'Icônes ni ses ' : ''}Habitats) donnent le badge {serieDef(serie).name}.
        </p>
      )}
      <div className="sport-tabs" role="tablist" aria-label="Familles de l’album">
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
          {sport === 'habitats' ? 'Habitats' : sport === 'animees' ? 'Animées' : SPORTS[sport].name} <small>{owned}/{athletes.length}</small>
        </h2>
        <span className="meter">
          <span className="meter__fill" style={{ width: `${(owned / Math.max(1, athletes.length)) * 100}%` }} />
        </span>
      </div>
      <div className="card-grid card-grid--album">
        {athletes.slice(0, limit).map((athlete) => {
          // onglet des Animées : la version Animée de l'espèce, à obtenir en plus de sa carte classique
          const anime = sport === 'animees';
          const have = anime ? animeesOwned.has(athlete.id) : !!discovered[athlete.id];
          const mine = collection.find((c) => c.athleteId === athlete.id && (!anime || c.variant === 'anime'));
          const card = mine ?? { athleteId: athlete.id, variant: anime ? ('anime' as const) : ('base' as const) };
          return (
            <div key={athlete.id} className="card-cell">
              {/* une carte pas encore découverte reste grisée, et sa fiche ne s'ouvre qu'une fois la carte obtenue */}
              <Card card={card} size="xs" locked={!have} onClick={have ? () => openDetail({ card }) : undefined} />
              {!have && <span className="album-name">{athlete.last}</span>}
            </div>
          );
        })}
      </div>
      <MoreButton shown={limit} total={athletes.length} onMore={() => setLimit((l) => l + PAGE)} />
    </>
  );
}

export function CollectionScreen() {
  const [view, setView] = useState<'club' | 'album' | 'carte'>('album');
  const collection = useGame((s) => s.collection);
  const discovered = useGame((s) => s.discovered);
  return (
    <div className="screen">
      <header className="screen__head screen__head--art">
        <Landscape className="screen__art" scene={SCREEN_SCENES.collection} seed="collection" />
        <SaisonHead seed="collection" />
        <div>
          <p className="eyebrow">Collection</p>
          <h1>{view === 'club' ? 'Mes cartes' : view === 'album' ? 'Album' : 'Carte du monde'}</h1>
          <p className="muted">
            {collection.length} carte{collection.length > 1 ? 's' : ''} · {Object.keys(discovered).length} découvertes sur {releasedAthletes().length}
          </p>
        </div>
        <div className="segmented" role="tablist" aria-label="Vue de la collection">
          <button type="button" role="tab" aria-selected={view === 'album'} className={view === 'album' ? 'is-active' : ''} onClick={() => setView('album')}>
            Album
          </button>
          <button type="button" role="tab" aria-selected={view === 'club'} className={view === 'club' ? 'is-active' : ''} onClick={() => setView('club')}>
            Mes cartes
          </button>
          <button type="button" role="tab" aria-selected={view === 'carte'} className={view === 'carte' ? 'is-active' : ''} onClick={() => setView('carte')}>
            Carte du monde
          </button>
        </div>
      </header>
      {view === 'club' ? <Club /> : view === 'album' ? <Album /> : <WorldMap />}
    </div>
  );
}
