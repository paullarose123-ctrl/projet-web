import { useMemo, useState } from 'react';
import { useGame } from '../store/game';
import { useUi, DEFAULT_FILTERS } from '../store/ui';
import { useNow, formatDuration, timeAgo } from '../hooks/useNow';
import { ATHLETES_BY_ID } from '../data/athletes';
import { SPORTS, SPORT_ORDER } from '../data/sports';
import { RARITY_TIERS, collectionNumber, displayName, isPhotoCard, rarityOf, tierName, tierOf, type Tier } from '../engine/cards';
import { MARKET_TAX, MAX_MY_LISTINGS, marketPrice, netAfterTax, nextMinBid, type Listing, type MyListing } from '../engine/market';
import type { SportId } from '../engine/types';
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
import { PiocheMiracle } from '../components/PiocheMiracle';
import { releasedSeries, serieOf } from '../engine/series';
import { tr } from '../i18n';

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
  if (filters.rarity && tierOf(athlete) !== filters.rarity) return false;
  if (filters.prime && card.variant !== 'prime') return false;
  if (filters.icons && !athlete.retired) return false;
  if (filters.maxPrice && price > filters.maxPrice) return false;
  if (q && !normalize(`${displayName(athlete)} ${athlete.nick ?? ''} ${athlete.latin ?? ''}`).includes(q)) return false;
  return true;
}

/** Le prix demandé comparé à la cote : « −14 % sous la cote », « +5 % au-dessus » ou « Prix du marché ». */
function PriceTag({ price, cote }: { price: number; cote: number }) {
  const diff = Math.round(((price - cote) / Math.max(1, cote)) * 100);
  if (diff <= -3) return <span className="price-tag price-tag--good">{tr(`−${Math.abs(diff)} % sous la cote`, `−${Math.abs(diff)}% below value`)}</span>;
  if (diff >= 3) return <span className="price-tag price-tag--bad">{tr(`+${diff} % au-dessus`, `+${diff}% above`)}</span>;
  return <span className="price-tag">{tr('Prix du marché', 'Market price')}</span>;
}

/** Possédée ou nouvelle pour le joueur. */
function OwnTag({ discovered }: { discovered: boolean }) {
  return discovered ? <span className="own-tag">{tr('Possédée', 'Owned')}</span> : <span className="new-tag">{tr('Nouvelle !', 'New!')}</span>;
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
          {listing.card.variant === 'anime' && <span className="chip-rarity chip-rarity--anime">{tr('Animée', 'Animated')}</span>}
          {listing.card.variant === 'reverse' && <span className="chip-rarity chip-rarity--reverse">Reverse</span>}
        </p>
        <p className="listing__meta">
          {isPhotoCard(athlete) ? <span className="chip-rarity chip-rarity--photo">{tierName('photo')}</span> : <span className={`chip-rarity chip-rarity--${rarity.id}`}>{rarity.name}</span>} {tr('N°', 'No.')} {collectionNumber(athlete)} · {tr('Série', 'Series')} {serieOf(athlete)}
        </p>
        <p className="listing__tags">
          <OwnTag discovered={discovered} />
          {!mine && <PriceTag price={listing.price} cote={price} />}
        </p>
        <p className="listing__seller">
          <span className="player-tag">{mine ? tr('Toi', 'You') : listing.seller}</span>
          <span className={`listing__time${left < 10 * 60_000 ? ' is-urgent' : ''}`}>{left > 0 ? formatDuration(left) : tr('Terminée', 'Ended')}</span>
        </p>
      </div>
      <div className="listing__foot">
        <div className="listing__price">
          <Balles value={listing.price} />
          <small>
            {tr('Cote :', 'Value:')} <Balles value={price} />
          </small>
        </div>
        <div className="listing__actions">
          {mine ? (
            <button type="button" className="btn btn--ghost btn--sm" disabled={busy} onClick={() => cancel(listing)}>
              {busy ? tr('Retrait…', 'Withdrawing…') : tr('Retirer', 'Withdraw')}
            </button>
          ) : (
            <button
              type="button"
              className="btn btn--primary btn--sm"
              disabled={busy || !connected || balles < listing.price}
              title={connected ? undefined : tr('Connecte-toi pour acheter aux autres joueurs', 'Log in to buy from other players')}
              onClick={() => buy(listing)}
            >
              {busy ? tr('Achat…', 'Buying…') : !connected ? tr('Connecte-toi', 'Log in') : balles < listing.price ? tr('Crédits insuffisants', 'Not enough credits') : tr('Acheter', 'Buy')}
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
        <span className="live-dot" aria-hidden="true" /> {tr('Annonces des joueurs', 'Player listings')}
        <small>{active.length ? tr(`${active.length} en ligne`, `${active.length} online`) : ''}</small>
      </h2>
      {!me && (
        <p className="info-bar">
          <span>{tr('Connecte-toi pour acheter et vendre aux autres joueurs.', 'Log in to buy and sell with other players.')}</span>
          <button type="button" className="btn btn--primary btn--sm" onClick={() => setTab('profil')}>
            {tr('Se connecter', 'Log in')}
          </button>
        </p>
      )}
      {error && <p className="error-text">{error}</p>}
      {!loaded ? (
        <p className="muted">{tr('Chargement des annonces…', 'Loading listings…')}</p>
      ) : results.length === 0 ? (
        <p className="muted">
          {active.length
            ? tr('Aucune annonce de joueur ne correspond à ta recherche.', 'No player listing matches your search.')
            : tr('Aucun joueur ne vend de carte pour l’instant. Sois le premier : ouvre une de tes cartes et choisis « Mettre en vente ».', 'No player is selling a card right now. Be the first: open one of your cards and choose “List for sale”.')}
        </p>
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
          {listing.card.variant === 'anime' && <span className="chip-rarity chip-rarity--anime">{tr('Animée', 'Animated')}</span>}
          {listing.card.variant === 'reverse' && <span className="chip-rarity chip-rarity--reverse">Reverse</span>}
        </p>
        <p className="listing__meta">
          {isPhotoCard(athlete) ? <span className="chip-rarity chip-rarity--photo">{tierName('photo')}</span> : <span className={`chip-rarity chip-rarity--${rarity.id}`}>{rarity.name}</span>} {tr('N°', 'No.')} {collectionNumber(athlete)} · {tr('Série', 'Series')} {serieOf(athlete)} ·{' '}
          {SPORTS[athlete.sport].name}
        </p>
        <p className="listing__tags">
          <OwnTag discovered={discovered} />
          <PriceTag price={listing.buyNow} cote={price} />
        </p>
        <p className="listing__seller">
          <span>{listing.seller}</span>
          <span className={`listing__time${left < 60_000 ? ' is-urgent' : ''}`}>{formatDuration(left)}</span>
          <span className="listing__bid">
            {listing.currentBid === null ? tr('Départ', 'Start') : listing.bidder === 'me' ? tr('Ton enchère', 'Your bid') : tr('Enchère', 'Bid')} <Balles value={listing.currentBid ?? listing.startPrice} />
          </span>
        </p>
      </div>
      <div className="listing__foot">
        <div className="listing__price">
          <Balles value={listing.buyNow} />
          <small>
            {tr('Cote :', 'Value:')} <Balles value={price} />
          </small>
        </div>
        <div className="listing__actions">
          {!bidding ? (
            <>
              <button type="button" className="btn btn--primary btn--sm" disabled={balles < listing.buyNow} onClick={() => buy(listing.id)}>
                {balles < listing.buyNow ? tr('Crédits insuffisants', 'Not enough credits') : tr('Acheter', 'Buy')}
              </button>
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={() => {
                  setAmount(minBid);
                  setBidding(true);
                }}
              >
                {tr('Enchérir', 'Bid')}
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
                {tr('Montant de l’enchère', 'Bid amount')}
              </label>
              <input id={`bid-${listing.id}`} type="number" inputMode="numeric" min={minBid} step={50} value={amount} onChange={(e) => setAmount(Number(e.target.value))} autoFocus />
              <button type="submit" className="btn btn--gold btn--sm">
                OK
              </button>
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => setBidding(false)} aria-label={tr('Annuler l’enchère', 'Cancel the bid')}>
                ×
              </button>
            </form>
          )}
          <button type="button" className={`icon-btn icon-btn--sm${watched ? ' is-on' : ''}`} onClick={() => watch(listing.id)} aria-pressed={watched} aria-label={watched ? tr('Ne plus suivre', 'Stop watching') : tr('Suivre cette annonce', 'Watch this listing')}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12,20 L4.5,12.5 A4.5,4.5 0 0 1 12,6.5 A4.5,4.5 0 0 1 19.5,12.5 Z" />
            </svg>
          </button>
        </div>
      </div>
    </li>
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
      <div className="filters filters--market" role="search">
        <div className="filters__row">
          <label className="field field--grow">
            <span className="visually-hidden">{tr('Rechercher un animal', 'Search for an animal')}</span>
            <input id="market-search" type="search" placeholder={tr('Rechercher une espèce (ex. Guépard)', 'Search for a species (e.g. Cheetah)')} value={filters.query} onChange={(e) => setFilters({ query: e.target.value })} />
          </label>
          <button type="button" className={`chip-filter${filters.missing ? ' is-active' : ''}`} aria-pressed={filters.missing} onClick={() => setFilters({ missing: !filters.missing })}>
            Manquantes uniquement
          </button>
          <label className="field">
            <span className="visually-hidden">{tr('Trier', 'Sort')}</span>
            <select id="market-sort" value={filters.sort} onChange={(e) => setFilters({ sort: e.target.value as typeof filters.sort })}>
              <option value="ending">{tr('Tri : fin la plus proche', 'Sort: ending soonest')}</option>
              <option value="deal">{tr('Tri : meilleure affaire', 'Sort: best deal')}</option>
              <option value="price-asc">{tr('Tri : prix croissant', 'Sort: price low to high')}</option>
              <option value="price-desc">{tr('Tri : prix décroissant', 'Sort: price high to low')}</option>
              <option value="number">{tr('Tri : n° de collection', 'Sort: collection number')}</option>
            </select>
          </label>
        </div>
        <div className="filters__row">
          <div className="chips chips--inline" role="group" aria-label={tr('Série', 'Series')}>
            <button type="button" className={`chip-filter${filters.serie === 0 ? ' is-active' : ''}`} aria-pressed={filters.serie === 0} onClick={() => setFilters({ serie: 0 })}>
              {tr('Toutes', 'All')}
            </button>
            {released.map((def) => (
              <button
                key={def.number}
                type="button"
                className={`chip-filter${filters.serie === def.number ? ' is-active' : ''}`}
                aria-pressed={filters.serie === def.number}
                onClick={() => setFilters({ serie: def.number })}
              >
                {tr('Série', 'Series')} {def.number} · {def.name}
              </button>
            ))}
          </div>
          <div className="filters__more">
            <label className="field">
              <span className="visually-hidden">{tr('Rareté', 'Rarity')}</span>
              <select id="market-rarity" value={filters.rarity} onChange={(e) => setFilters({ rarity: e.target.value as Tier | '' })}>
                <option value="">{tr('Toutes raretés', 'All rarities')}</option>
                {([...RARITY_TIERS, 'photo'] as Tier[]).map((id) => (
                  <option key={id} value={id}>
                    {tierName(id)}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span className="visually-hidden">{tr('Famille', 'Family')}</span>
              <select id="market-sport" value={filters.sport} onChange={(e) => setFilters({ sport: e.target.value as SportId | '' })}>
                <option value="">{tr('Toutes familles', 'All families')}</option>
                {SPORT_ORDER.map((id) => (
                  <option key={id} value={id}>
                    {SPORTS[id].name}
                  </option>
                ))}
              </select>
            </label>
            <label className="field field--price">
              <span className="visually-hidden">{tr('Prix maximum', 'Maximum price')}</span>
              <input
                id="market-max"
                type="number"
                inputMode="numeric"
                placeholder={tr('Prix max', 'Max price')}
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
              <span>{tr('Icônes', 'Icons')}</span>
            </label>
          </div>
        </div>
      </div>
      {accountsEnabled() && <OnlineSection filters={filters} now={now} />}
      <h2 className="market-section__title">
        {tr('Collectionneurs du jeu', 'Game collectors')} <small>{tr('enchères et achat immédiat', 'auctions and buy now')}</small>
      </h2>
      {results.length === 0 ? (
        <div className="empty">
          <p>{tr('Aucune carte ne correspond à ta recherche en ce moment.', 'No card matches your search right now.')}</p>
          <p className="muted">{tr('De nouvelles annonces arrivent chaque minute. Élargis les filtres ou reviens plus tard.', 'New listings arrive every minute. Widen the filters or come back later.')}</p>
          <button type="button" className="btn btn--ghost" onClick={() => setFilters(DEFAULT_FILTERS)}>
            {tr('Effacer les filtres', 'Clear the filters')}
          </button>
        </div>
      ) : (
        <ul className="listings listings--tiles">
          {results.map((listing) => (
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
          {tr('Départ', 'Start')} <Balles value={listing.startPrice} /> · {tr('Immédiat', 'Buy now')} <Balles value={listing.buyNow} />
        </p>
      </div>
      <div className="listing__prices">
        {listing.status === 'active' && (
          <>
            <span className="listing__time">{formatDuration(listing.expiresAt - now)}</span>
            <span className="listing__bid">
              {listing.currentBid === null ? (
                tr('Aucune enchère', 'No bids')
              ) : (
                <>
                  {tr('Enchère', 'Bid')} <Balles value={listing.currentBid} />
                </>
              )}
            </span>
          </>
        )}
        {listing.status === 'sold' && (
          <span className="status status--good">
            {tr(`Vendue à ${listing.buyer}`, `Sold to ${listing.buyer}`)} · +<Balles value={netAfterTax(listing.soldPrice ?? 0)} />
          </span>
        )}
        {listing.status === 'expired' && <span className="status">{tr('Invendue, revenue dans tes cartes', 'Unsold, back in your cards')}</span>}
      </div>
      <div className="listing__actions">
        {listing.status === 'active' && listing.currentBid === null && (
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => cancel(listing.id)}>
            {tr('Retirer', 'Withdraw')}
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
        <span className="live-dot" aria-hidden="true" /> {tr('En vente aux joueurs', 'For sale to players')} <small>{active.length}/15</small>
      </h2>
      {active.length === 0 ? (
        <p className="muted">{tr('Aucune carte en vente en ligne. Ouvre une de tes cartes et choisis « Aux joueurs ».', 'No card for sale online. Open one of your cards and choose “To players”.')}</p>
      ) : (
        <ul className="listings">
          {active.map((listing) => (
            <OnlineRow key={listing.id} listing={listing} now={now} mine />
          ))}
        </ul>
      )}
      {recent.length > 0 && (
        <ul className="trade-log" aria-label={tr('Dernières transactions', 'Latest transactions')}>
          {recent.map((l) => {
            const sold = l.sellerId === me;
            const athlete = ATHLETES_BY_ID[l.card.athleteId];
            return (
              <li key={l.id} className={sold ? 'is-sold' : 'is-bought'}>
                {sold ? (
                  <>
                    <b>{l.buyer}</b> {tr(`a acheté ton ${athlete?.last}`, `bought your ${athlete?.last}`)} · +<Balles value={netAfterTax(l.price)} />
                  </>
                ) : (
                  <>
                    {tr(`Tu as acheté ${athlete?.last} à`, `You bought ${athlete?.last} from`)} <b>{l.seller}</b> · −<Balles value={l.price} />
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
        {tr('Ventes aux collectionneurs du jeu', 'Sales to the game’s collectors')}
      </h2>
      <div className="info-bar">
        <span>
          {tr(
            `${active.length}/${MAX_MY_LISTINGS} cartes en vente. Taxe du marché : ${Math.round(MARKET_TAX * 100)} % sur chaque vente.`,
            `${active.length}/${MAX_MY_LISTINGS} cards for sale. Market fee: ${Math.round(MARKET_TAX * 100)}% on each sale.`,
          )}
        </span>
        {finished.length > 0 && (
          <button type="button" className="btn btn--ghost btn--sm" onClick={clear}>
            {tr('Effacer les ventes terminées', 'Clear finished sales')}
          </button>
        )}
      </div>
      {myListings.length === 0 ? (
        <div className="empty">
          <p>{tr('Tu n’as aucune carte en vente.', 'You have no card for sale.')}</p>
          <p className="muted">
            {tr(
              'Ouvre une de tes cartes et choisis « Mettre en vente ». Les collectionneurs IA achètent en quelques minutes si le prix est juste.',
              'Open one of your cards and choose “List for sale”. The AI collectors buy within minutes if the price is right.',
            )}
          </p>
          <button type="button" className="btn btn--primary" onClick={() => setTab('collection')}>
            {tr('Aller à ma réserve', 'Go to my cards')}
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
        <p>{tr('Aucune annonce suivie.', 'No watched listings.')}</p>
        <p className="muted">{tr('Touche le cœur d’une annonce pour la suivre. Les annonces sur lesquelles tu enchéris sont suivies automatiquement.', 'Tap the heart on a listing to watch it. Listings you bid on are watched automatically.')}</p>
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
          <p className="eyebrow">{tr('Échanges entre joueurs', 'Trading between players')}</p>
          <h1>{tr('Le Marché', 'The Market')}</h1>
          <p className="muted">
            <b>{listingCount + onlineCount}</b>{' '}
            {tr(`annonces actives · Taxe de vente ${Math.round(MARKET_TAX * 100)} %`, `active listings · Sales fee ${Math.round(MARKET_TAX * 100)}%`)}
          </p>
        </div>
        <div className="segmented" role="tablist" aria-label={tr('Sections du marché', 'Market sections')}>
          <button type="button" role="tab" aria-selected={tab === 'buy'} className={tab === 'buy' ? 'is-active' : ''} onClick={() => setTab('buy')}>
            {tr('Acheter', 'Buy')}
          </button>
          <button type="button" role="tab" aria-selected={tab === 'mine'} className={tab === 'mine' ? 'is-active' : ''} onClick={() => setTab('mine')}>
            {tr('Mes ventes', 'My sales')}
            {myCount > 0 && <span className="tab-count">{myCount}</span>}
          </button>
          <button type="button" role="tab" aria-selected={tab === 'watch'} className={tab === 'watch' ? 'is-active' : ''} onClick={() => setTab('watch')}>
            {tr('Suivies', 'Watched')}
            {watchCount > 0 && <span className="tab-count">{watchCount}</span>}
          </button>
        </div>
      </header>
      {tab === 'buy' && <BuyTab />}
      {tab === 'mine' && <MineTab />}
      {tab === 'watch' && <WatchTab />}
      {/* la pioche miracle, déplacée de l'accueil à la fin du marché */}
      <PiocheMiracle />
    </div>
  );
}
