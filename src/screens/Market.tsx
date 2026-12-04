import { useMemo, useState } from 'react';
import { useGame } from '../store/game';
import { useUi, DEFAULT_FILTERS } from '../store/ui';
import { useNow, formatDuration, timeAgo } from '../hooks/useNow';
import { ATHLETES_BY_ID } from '../data/athletes';
import { SPORTS, SPORT_ORDER } from '../data/sports';
import { RARITIES, RARITY_TIERS, collectionNumber, displayName, rarityOf } from '../engine/cards';
import { MARKET_TAX, MAX_MY_LISTINGS, marketPrice, netAfterTax, nextMinBid, type Listing, type MyListing } from '../engine/market';
import type { RarityId, SportId } from '../engine/types';
import { Card } from '../components/Card';
import { Balles } from '../components/Balles';
import { Landscape } from '../components/PackScene';
import { SCREEN_SCENES } from '../art/scenes';
import { useOnline } from '../store/online';
import { useAccount } from '../store/account';
import { accountsEnabled } from '../account/supabase';
import type { OnlineListing } from '../account/market';
import type { CardFace } from '../engine/types';
import type { MarketFilters } from '../store/ui';
import { SaisonHead } from '../components/Saison';
import { releasedSeries, serieOf } from '../engine/series';

function normalize(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

/** La carte correspond-elle aux filtres de recherche du marché ? */
function matchesFilters(card: CardFace, price: number, filters: MarketFilters, q: string, discovered: Record<string, unknown> = {}): boolean {
  const athlete = ATHLETES_BY_ID[card.athleteId];
  if (!athlete) return false;
  if (filters.missing && discovered[card.athleteId]) return false;
  if (filters.serie && serieOf(athlete) !== filters.serie) return false;
  if (filters.sport && athlete.sport !== filters.sport) return false;
  if (filters.rarity && rarityOf(athlete).id !== filters.rarity) return false;
  if (filters.prime && card.variant !== 'prime') return false;
  if (filters.icons && !athlete.retired) return false;
  if (filters.maxPrice && price > filters.maxPrice) return false;
  if (q && !normalize(`${displayName(athlete)} ${athlete.nick ?? ''} ${athlete.latin ?? ''}`).includes(q)) return false;
  return true;
}

/** Le prix demandé comparé à la cote : « −14 % sous la cote », « +5 % au-dessus » ou « Prix du marché ». */
function PriceTag({ price, cote }: { price: number; cote: number }) {
  const diff = Math.round(((price - cote) / Math.max(1, cote)) * 100);
  if (diff <= -3) return <span className="price-tag price-tag--good">−{Math.abs(diff)} % sous la cote</span>;
  if (diff >= 3) return <span className="price-tag price-tag--bad">+{diff} % au-dessus</span>;
  return <span className="price-tag">Prix du marché</span>;
}

/** Possédée ou nouvelle pour le joueur. */
function OwnTag({ discovered }: { discovered: boolean }) {
  return discovered ? <span className="own-tag">Possédée</span> : <span className="new-tag">Nouvelle !</span>;
}

/** Une annonce d'un vrai joueur : prix fixe, achat immédiat. */
function OnlineRow({ listing, now, mine = false }: { listing: OnlineListing; now: number; mine?: boolean }) {
  const athlete = ATHLETES_BY_ID[listing.card.athleteId];
  const news = useGame((s) => s.market.news);
  const balles = useGame((s) => s.balles);
  // espèce pas encore dans la collection du joueur
  const discovered = useGame((s) => !!s.discovered[listing.card.athleteId]);
  const openDetail = useUi((s) => s.openDetail);
  const buy = useOnline((s) => s.buy);
  const cancel = useOnline((s) => s.cancel);
  const busy = useOnline((s) => s.pending === listing.id);
  const connected = useAccount((s) => !!s.session);
  if (!athlete) return null;
  const price = marketPrice(listing.card, now, news);
  const left = listing.expiresAt - now;
  const rarity = rarityOf(athlete);
  return (
    <li className="listing listing--online listing--tile">
      <Card card={listing.card} size="xs" onClick={() => openDetail({ card: listing.card })} />
      <div className="listing__info">
        <p className="listing__name">
          <b>{displayName(athlete)}</b>
          {listing.card.variant === 'prime' && <span className="chip-rarity chip-rarity--prime">Prime</span>}
          {listing.card.variant === 'anime' && <span className="chip-rarity chip-rarity--anime">Animée</span>}
          {listing.card.variant === 'reverse' && <span className="chip-rarity chip-rarity--reverse">Reverse</span>}
        </p>
        <p className="listing__meta">
          <span className={`chip-rarity chip-rarity--${rarity.id}`}>{rarity.name}</span> N° {collectionNumber(athlete)} · Série {serieOf(athlete)}
        </p>
        <p className="listing__tags">
          <OwnTag discovered={discovered} />
          {!mine && <PriceTag price={listing.price} cote={price} />}
        </p>
        <p className="listing__seller">
          <span className="player-tag">{mine ? 'Toi' : listing.seller}</span>
          <span className={`listing__time${left < 10 * 60_000 ? ' is-urgent' : ''}`}>{left > 0 ? formatDuration(left) : 'Terminée'}</span>
        </p>
      </div>
      <div className="listing__foot">
        <div className="listing__price">
          <Balles value={listing.price} />
          <small>
            Cote : <Balles value={price} />
          </small>
        </div>
        <div className="listing__actions">
          {mine ? (
            <button type="button" className="btn btn--ghost btn--sm" disabled={busy} onClick={() => cancel(listing)}>
              {busy ? 'Retrait…' : 'Retirer'}
            </button>
          ) : (
            <button
              type="button"
              className="btn btn--primary btn--sm"
              disabled={busy || !connected || balles < listing.price}
              title={connected ? undefined : 'Connecte-toi pour acheter aux autres joueurs'}
              onClick={() => buy(listing)}
            >
              {busy ? 'Achat…' : !connected ? 'Connecte-toi' : balles < listing.price ? 'Crédits insuffisants' : 'Acheter'}
            </button>
          )}
        </div>
      </div>
    </li>
  );
}

/** Les annonces des joueurs, en tête de l'onglet Acheter. */
function OnlineSection({ filters, now }: { filters: MarketFilters; now: number }) {
  const active = useOnline((s) => s.active);
  const loaded = useOnline((s) => s.loaded);
  const error = useOnline((s) => s.error);
  const me = useAccount((s) => s.session?.userId);
  const setTab = useUi((s) => s.setTab);
  const discovered = useGame((s) => s.discovered);
  const q = normalize(filters.query.trim());
  const results = active
    // ses propres annonces sont dans « Mes ventes », sauf les ventes du jeu (vente flash AnimalCards, déjà réglées pour le
    // vendeur), visibles par tous, même par le compte qui les a déposées
    .filter((l) => (l.sellerId !== me || l.sellerDone) && l.expiresAt > now && matchesFilters(l.card, l.price, filters, q, discovered))
    .sort((a, b) => (filters.sort === 'price-asc' ? a.price - b.price : filters.sort === 'price-desc' ? b.price - a.price : b.createdAt - a.createdAt));
  return (
    <section className="market-section" aria-labelledby="online-title">
      <h2 id="online-title" className="market-section__title">
        <span className="live-dot" aria-hidden="true" /> Annonces des joueurs
        <small>{active.length ? `${active.length} en ligne` : ''}</small>
      </h2>
      {!me && (
        <p className="info-bar">
          <span>Connecte-toi pour acheter et vendre aux autres joueurs.</span>
          <button type="button" className="btn btn--primary btn--sm" onClick={() => setTab('profil')}>
            Se connecter
          </button>
        </p>
      )}
      {error && <p className="error-text">{error}</p>}
      {!loaded ? (
        <p className="muted">Chargement des annonces…</p>
      ) : results.length === 0 ? (
        <p className="muted">{active.length ? 'Aucune annonce de joueur ne correspond à ta recherche.' : 'Aucun joueur ne vend de carte pour l’instant. Sois le premier : ouvre une de tes cartes et choisis « Mettre en vente ».'}</p>
      ) : (
        <ul className="listings listings--tiles">
          {results.slice(0, 60).map((listing) => (
            <OnlineRow key={listing.id} listing={listing} now={now} mine={listing.sellerId === me} />
          ))}
        </ul>
      )}
    </section>
  );
}

function ListingRow({ listing, now }: { listing: Listing; now: number }) {
  const athlete = ATHLETES_BY_ID[listing.card.athleteId];
  const news = useGame((s) => s.market.news);
  const balles = useGame((s) => s.balles);
  // espèce pas encore dans la collection du joueur
  const discovered = useGame((s) => !!s.discovered[listing.card.athleteId]);
  const buy = useGame((s) => s.buyListing);
  const bid = useGame((s) => s.placeBid);
  const watch = useGame((s) => s.toggleWatch);
  const watched = useGame((s) => s.watchlist.includes(listing.id));
  const openDetail = useUi((s) => s.openDetail);
  const [bidding, setBidding] = useState(false);
  const minBid = nextMinBid(listing);
  const [amount, setAmount] = useState(minBid);
  const price = marketPrice(listing.card, now, news);
  const left = listing.expiresAt - now;
  const rarity = rarityOf(athlete);

  return (
    <li className={`listing listing--tile${listing.bidder === 'me' ? ' is-leading' : ''}`}>
      <Card card={listing.card} size="xs" onClick={() => openDetail({ card: listing.card, listingId: listing.id })} />
      <div className="listing__info">
        <p className="listing__name">
          <b>{displayName(athlete)}</b>
          {listing.card.variant === 'prime' && <span className="chip-rarity chip-rarity--prime">Prime</span>}
          {listing.card.variant === 'anime' && <span className="chip-rarity chip-rarity--anime">Animée</span>}
          {listing.card.variant === 'reverse' && <span className="chip-rarity chip-rarity--reverse">Reverse</span>}
        </p>
        <p className="listing__meta">
          <span className={`chip-rarity chip-rarity--${rarity.id}`}>{rarity.name}</span> N° {collectionNumber(athlete)} · Série {serieOf(athlete)} · {SPORTS[athlete.sport].name}
        </p>
        <p className="listing__tags">
          <OwnTag discovered={discovered} />
          <PriceTag price={listing.buyNow} cote={price} />
        </p>
        <p className="listing__seller">
          <span>{listing.seller}</span>
          <span className={`listing__time${left < 60_000 ? ' is-urgent' : ''}`}>{formatDuration(left)}</span>
          <span className="listing__bid">
            {listing.currentBid === null ? 'Départ' : listing.bidder === 'me' ? 'Ton enchère' : 'Enchère'} <Balles value={listing.currentBid ?? listing.startPrice} />
          </span>
        </p>
      </div>
      <div className="listing__foot">
        <div className="listing__price">
          <Balles value={listing.buyNow} />
          <small>
            Cote : <Balles value={price} />
          </small>
        </div>
        <div className="listing__actions">
          {!bidding ? (
            <>
              <button type="button" className="btn btn--primary btn--sm" disabled={balles < listing.buyNow} onClick={() => buy(listing.id)}>
                {balles < listing.buyNow ? 'Crédits insuffisants' : 'Acheter'}
              </button>
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={() => {
                  setAmount(minBid);
                  setBidding(true);
                }}
              >
                Enchérir
              </button>
            </>
          ) : (
            <form
              className="bid-form"
              onSubmit={(event) => {
                event.preventDefault();
                if (bid(listing.id, Math.max(amount, minBid))) setBidding(false);
              }}
            >
              <label className="visually-hidden" htmlFor={`bid-${listing.id}`}>
                Montant de l’enchère
              </label>
              <input id={`bid-${listing.id}`} type="number" inputMode="numeric" min={minBid} step={50} value={amount} onChange={(e) => setAmount(Number(e.target.value))} autoFocus />
              <button type="submit" className="btn btn--gold btn--sm">
                OK
              </button>
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => setBidding(false)} aria-label="Annuler l’enchère">
                ×
              </button>
            </form>
          )}
          <button type="button" className={`icon-btn icon-btn--sm${watched ? ' is-on' : ''}`} onClick={() => watch(listing.id)} aria-pressed={watched} aria-label={watched ? 'Ne plus suivre' : 'Suivre cette annonce'}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12,20 L4.5,12.5 A4.5,4.5 0 0 1 12,6.5 A4.5,4.5 0 0 1 19.5,12.5 Z" />
            </svg>
          </button>
        </div>
      </div>
    </li>
  );
}

/** L'actu du marché en petites pastilles : l'espèce ou la famille concernée et sa variation. */
function NewsChips({ now }: { now: number }) {
  const news = useGame((s) => s.market.news);
  const items = news.filter((item) => now - item.at < item.duration).slice(0, 5);
  if (!items.length) return null;
  const label = (item: (typeof news)[number]) =>
    item.athleteId ? (ATHLETES_BY_ID[item.athleteId] ? displayName(ATHLETES_BY_ID[item.athleteId]) : item.text) : item.sport ? SPORTS[item.sport].name : item.icons ? 'Icônes' : item.text;
  return (
    <div className="news-chips" aria-label="Actu du marché">
      <span className="news-chips__label">
        <span className="live-dot" aria-hidden="true" /> Actu
      </span>
      {items.map((item) => (
        <span key={item.id} className="news-chip" title={item.text}>
          {label(item)}{' '}
          <b className={item.factor >= 1 ? 'is-up' : 'is-down'}>
            {item.factor >= 1 ? '+' : '−'}
            {Math.round(Math.abs(item.factor - 1) * 100)} %
          </b>
        </span>
      ))}
    </div>
  );
}

function BuyTab() {
  const listings = useGame((s) => s.market.listings);
  const news = useGame((s) => s.market.news);
  const discovered = useGame((s) => s.discovered);
  const filters = useUi((s) => s.marketFilters);
  const setFilters = useUi((s) => s.setMarketFilters);
  const now = useNow(1000);
  const released = releasedSeries(now);

  const results = useMemo(() => {
    const q = normalize(filters.query.trim());
    const list = listings.filter((listing) => matchesFilters(listing.card, listing.buyNow, filters, q, discovered) && listing.expiresAt > now);
    // meilleure affaire : le prix le plus bas par rapport à la cote
    const ratio = (l: Listing) => l.buyNow / Math.max(1, marketPrice(l.card, now, news));
    return list.sort((a, b) => {
      switch (filters.sort) {
        case 'deal':
          return ratio(a) - ratio(b);
        case 'price-asc':
          return a.buyNow - b.buyNow;
        case 'price-desc':
          return b.buyNow - a.buyNow;
        case 'number':
          return collectionNumber(ATHLETES_BY_ID[a.card.athleteId]).localeCompare(collectionNumber(ATHLETES_BY_ID[b.card.athleteId]), 'fr', { numeric: true });
        default:
          return a.expiresAt - b.expiresAt;
      }
    });
  }, [listings, filters, now, news, discovered]);

  return (
    <>
      <NewsChips now={now} />
      <div className="filters filters--market" role="search">
        <div className="filters__row">
          <label className="field field--grow">
            <span className="visually-hidden">Rechercher un animal</span>
            <input id="market-search" type="search" placeholder="Rechercher une espèce (ex. Guépard)" value={filters.query} onChange={(e) => setFilters({ query: e.target.value })} />
          </label>
          <button type="button" className={`chip-filter${filters.missing ? ' is-active' : ''}`} aria-pressed={filters.missing} onClick={() => setFilters({ missing: !filters.missing })}>
            Manquantes uniquement
          </button>
          <label className="field">
            <span className="visually-hidden">Trier</span>
            <select id="market-sort" value={filters.sort} onChange={(e) => setFilters({ sort: e.target.value as typeof filters.sort })}>
              <option value="ending">Tri : fin la plus proche</option>
              <option value="deal">Tri : meilleure affaire</option>
              <option value="price-asc">Tri : prix croissant</option>
              <option value="price-desc">Tri : prix décroissant</option>
              <option value="number">Tri : n° de collection</option>
            </select>
          </label>
        </div>
        <div className="filters__row">
          <div className="chips chips--inline" role="group" aria-label="Série">
            <button type="button" className={`chip-filter${filters.serie === 0 ? ' is-active' : ''}`} aria-pressed={filters.serie === 0} onClick={() => setFilters({ serie: 0 })}>
              Toutes
            </button>
            {released.map((def) => (
              <button
                key={def.number}
                type="button"
                className={`chip-filter${filters.serie === def.number ? ' is-active' : ''}`}
                aria-pressed={filters.serie === def.number}
                onClick={() => setFilters({ serie: def.number })}
              >
                Série {def.number} · {def.name}
              </button>
            ))}
          </div>
          <div className="filters__more">
            <label className="field">
              <span className="visually-hidden">Rareté</span>
              <select id="market-rarity" value={filters.rarity} onChange={(e) => setFilters({ rarity: e.target.value as RarityId | '' })}>
                <option value="">Toutes raretés</option>
                {RARITY_TIERS.map((id) => (
                  <option key={id} value={id}>
                    {RARITIES[id].name}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span className="visually-hidden">Famille</span>
              <select id="market-sport" value={filters.sport} onChange={(e) => setFilters({ sport: e.target.value as SportId | '' })}>
                <option value="">Toutes familles</option>
                {SPORT_ORDER.map((id) => (
                  <option key={id} value={id}>
                    {SPORTS[id].name}
                  </option>
                ))}
              </select>
            </label>
            <label className="field field--price">
              <span className="visually-hidden">Prix maximum</span>
              <input
                id="market-max"
                type="number"
                inputMode="numeric"
                placeholder="Prix max"
                value={filters.maxPrice ?? ''}
                onChange={(e) => setFilters({ maxPrice: e.target.value ? Number(e.target.value) : null })}
              />
            </label>
            <label className="toggle">
              <input id="market-prime" type="checkbox" checked={filters.prime} onChange={(e) => setFilters({ prime: e.target.checked })} />
              <span>Prime</span>
            </label>
            <label className="toggle">
              <input id="market-icons" type="checkbox" checked={filters.icons} onChange={(e) => setFilters({ icons: e.target.checked })} />
              <span>Icônes</span>
            </label>
          </div>
        </div>
      </div>
      {accountsEnabled() && <OnlineSection filters={filters} now={now} />}
      <h2 className="market-section__title">
        Collectionneurs du jeu <small>enchères et achat immédiat</small>
      </h2>
      {results.length === 0 ? (
        <div className="empty">
          <p>Aucune carte ne correspond à ta recherche en ce moment.</p>
          <p className="muted">De nouvelles annonces arrivent chaque minute. Élargis les filtres ou reviens plus tard.</p>
          <button type="button" className="btn btn--ghost" onClick={() => setFilters(DEFAULT_FILTERS)}>
            Effacer les filtres
          </button>
        </div>
      ) : (
        <ul className="listings listings--tiles">
          {results.slice(0, 60).map((listing) => (
            <ListingRow key={listing.id} listing={listing} now={now} />
          ))}
        </ul>
      )}
    </>
  );
}

function MyListingRow({ listing, now }: { listing: MyListing; now: number }) {
  const athlete = ATHLETES_BY_ID[listing.card.athleteId];
  const cancel = useGame((s) => s.cancelListing);
  const openDetail = useUi((s) => s.openDetail);
  return (
    <li className={`listing listing--mine is-${listing.status}`}>
      <Card card={listing.card} size="xs" onClick={() => openDetail({ card: listing.card })} />
      <div className="listing__info">
        <p className="listing__name">
          <b>{displayName(athlete)}</b>
        </p>
        <p className="listing__meta">
          Départ <Balles value={listing.startPrice} /> · Immédiat <Balles value={listing.buyNow} />
        </p>
      </div>
      <div className="listing__prices">
        {listing.status === 'active' && (
          <>
            <span className="listing__time">{formatDuration(listing.expiresAt - now)}</span>
            <span className="listing__bid">
              {listing.currentBid === null ? 'Aucune enchère' : <>Enchère <Balles value={listing.currentBid} /></>}
            </span>
          </>
        )}
        {listing.status === 'sold' && (
          <span className="status status--good">
            Vendue à {listing.buyer} · +<Balles value={netAfterTax(listing.soldPrice ?? 0)} />
          </span>
        )}
        {listing.status === 'expired' && <span className="status">Invendue, revenue dans tes cartes</span>}
      </div>
      <div className="listing__actions">
        {listing.status === 'active' && listing.currentBid === null && (
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => cancel(listing.id)}>
            Retirer
          </button>
        )}
      </div>
    </li>
  );
}

/** Mes ventes en ligne : annonces en cours et dernières ventes conclues. */
function OnlineMine({ now }: { now: number }) {
  const me = useAccount((s) => s.session?.userId);
  const mine = useOnline((s) => s.mine);
  const history = useOnline((s) => s.history);
  if (!me) return null;
  const active = mine.filter((l) => l.sellerId === me && l.status === 'active');
  const recent = history.slice(0, 10);
  return (
    <section className="market-section" aria-labelledby="online-mine-title">
      <h2 id="online-mine-title" className="market-section__title">
        <span className="live-dot" aria-hidden="true" /> En vente aux joueurs <small>{active.length}/15</small>
      </h2>
      {active.length === 0 ? (
        <p className="muted">Aucune carte en vente en ligne. Ouvre une de tes cartes et choisis « Aux joueurs ».</p>
      ) : (
        <ul className="listings">
          {active.map((listing) => (
            <OnlineRow key={listing.id} listing={listing} now={now} mine />
          ))}
        </ul>
      )}
      {recent.length > 0 && (
        <ul className="trade-log" aria-label="Dernières transactions">
          {recent.map((l) => {
            const sold = l.sellerId === me;
            const athlete = ATHLETES_BY_ID[l.card.athleteId];
            return (
              <li key={l.id} className={sold ? 'is-sold' : 'is-bought'}>
                {sold ? (
                  <>
                    <b>{l.buyer}</b> a acheté ton {athlete?.last} · +<Balles value={netAfterTax(l.price)} />
                  </>
                ) : (
                  <>
                    Tu as acheté {athlete?.last} à <b>{l.seller}</b> · −<Balles value={l.price} />
                  </>
                )}
                <time>{timeAgo(l.soldAt ?? l.createdAt, now)}</time>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function MineTab() {
  const myListings = useGame((s) => s.market.myListings);
  const clear = useGame((s) => s.clearFinishedListings);
  const setTab = useUi((s) => s.setTab);
  const now = useNow(1000);
  const active = myListings.filter((l) => l.status === 'active');
  const finished = myListings.filter((l) => l.status !== 'active');
  return (
    <>
      {accountsEnabled() && <OnlineMine now={now} />}
      <h2 className="market-section__title">
        Ventes aux collectionneurs du jeu
      </h2>
      <div className="info-bar">
        <span>
          {active.length}/{MAX_MY_LISTINGS} cartes en vente. Taxe du marché : {Math.round(MARKET_TAX * 100)} % sur chaque vente.
        </span>
        {finished.length > 0 && (
          <button type="button" className="btn btn--ghost btn--sm" onClick={clear}>
            Effacer les ventes terminées
          </button>
        )}
      </div>
      {myListings.length === 0 ? (
        <div className="empty">
          <p>Tu n’as aucune carte en vente.</p>
          <p className="muted">Ouvre une de tes cartes et choisis « Mettre en vente ». Les collectionneurs IA achètent en quelques minutes si le prix est juste.</p>
          <button type="button" className="btn btn--primary" onClick={() => setTab('collection')}>
            Aller à ma réserve
          </button>
        </div>
      ) : (
        <ul className="listings">
          {[...active, ...finished].map((listing) => (
            <MyListingRow key={listing.id} listing={listing} now={now} />
          ))}
        </ul>
      )}
    </>
  );
}

function WatchTab() {
  const listings = useGame((s) => s.market.listings);
  const watchlist = useGame((s) => s.watchlist);
  const now = useNow(1000);
  const watched = listings.filter((l) => watchlist.includes(l.id));
  if (!watched.length) {
    return (
      <div className="empty">
        <p>Aucune annonce suivie.</p>
        <p className="muted">Touche le cœur d’une annonce pour la suivre. Les annonces sur lesquelles tu enchéris sont suivies automatiquement.</p>
      </div>
    );
  }
  return (
    <ul className="listings listings--tiles">
      {watched.map((listing) => (
        <ListingRow key={listing.id} listing={listing} now={now} />
      ))}
    </ul>
  );
}

export function MarketScreen() {
  const tab = useUi((s) => s.marketTab);
  const setTab = useUi((s) => s.setMarketTab);
  const myCount = useGame((s) => s.market.myListings.length);
  const watchCount = useGame((s) => s.watchlist.length);
  const listingCount = useGame((s) => s.market.listings.length);
  const onlineCount = useOnline((s) => s.active.length);
  return (
    <div className="screen">
      <header className="screen__head screen__head--art">
        <Landscape className="screen__art" scene={SCREEN_SCENES.mercato} seed="marché" />
        <SaisonHead seed="marché" />
        <div>
          <p className="eyebrow">Échanges entre joueurs</p>
          <h1>Le Marché</h1>
          <p className="muted">
            <b>{listingCount + onlineCount}</b> annonces actives · Taxe de vente {Math.round(MARKET_TAX * 100)} %
          </p>
        </div>
        <div className="segmented" role="tablist" aria-label="Sections du marché">
          <button type="button" role="tab" aria-selected={tab === 'buy'} className={tab === 'buy' ? 'is-active' : ''} onClick={() => setTab('buy')}>
            Acheter
          </button>
          <button type="button" role="tab" aria-selected={tab === 'mine'} className={tab === 'mine' ? 'is-active' : ''} onClick={() => setTab('mine')}>
            Mes ventes{myCount > 0 && <span className="tab-count">{myCount}</span>}
          </button>
          <button type="button" role="tab" aria-selected={tab === 'watch'} className={tab === 'watch' ? 'is-active' : ''} onClick={() => setTab('watch')}>
            Suivies{watchCount > 0 && <span className="tab-count">{watchCount}</span>}
          </button>
        </div>
      </header>
      {tab === 'buy' && <BuyTab />}
      {tab === 'mine' && <MineTab />}
      {tab === 'watch' && <WatchTab />}
    </div>
  );
}
