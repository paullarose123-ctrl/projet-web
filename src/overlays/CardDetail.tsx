import { PhotographeLien } from '../components/PhotographeLien';
import { useEffect, useMemo, useRef, useState } from 'react';
import { busyUids, reservedUids } from '../engine/reserve';
import { useGame, formatBalles } from '../store/game';
import { useUi } from '../store/ui';
import { useNow, formatDuration } from '../hooks/useNow';
import { ATHLETES_BY_ID } from '../data/athletes';
import { SPORTS } from '../data/sports';
import { mesuresOf } from '../data/mesures';
import { populationOf } from '../data/populations';
import { collectionNumber, displayName, extinctionLabel, quickSellValue, rarityOf } from '../engine/cards';
import { canDuel } from '../engine/duel';
import { isReleased, serieOf } from '../engine/series';
import { MARKET_TAX, marketPrice, netAfterTax, nextMinBid, priceBounds, priceHistory, suggestedPrices } from '../engine/market';
import type { CardFace, OwnedCard } from '../engine/types';
import { Encyclopedie } from '../components/Encyclopedie';
import { encyclopedieOf } from '../data/encyclopedie';
import { Spin3D } from '../components/Spin3D';
import { packScene } from '../components/PackArt';
import { Landscape } from '../components/PackScene';
import { Flag, countryName } from '../components/Flag';
import { Balles } from '../components/Balles';
import { licenseName, photoCredit } from '../photos';
import { ANIMEES } from '../data/animees';
import { useOnline, ONLINE_HOURS } from '../store/online';
import { useAccount } from '../store/account';
import { accountsEnabled } from '../account/supabase';
import { num, tr } from '../i18n';

/** Site d'où vient la photo, d'après l'adresse de sa page. */
const PHOTO_SITES: Array<[string, string]> = [
  ['pixabay.com', 'Pixabay'],
  ['inaturalist.org', 'iNaturalist'],
  ['unsplash.com', 'Unsplash'],
  ['flickr.com', 'Flickr'],
  ['stockcake.com', 'StockCake'],
];
const photoSite = (page: string) => `, ${PHOTO_SITES.find(([host]) => page.includes(host))?.[1] ?? 'Wikimedia Commons'}`;

function Sparkline({ points }: { points: Array<{ t: number; price: number }> }) {
  const w = 280;
  const h = 64;
  const prices = points.map((p) => p.price);
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const span = Math.max(1, max - min);
  const coords = points.map((p, i) => [(i / (points.length - 1)) * w, h - 6 - ((p.price - min) / span) * (h - 14)] as const);
  const line = coords.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const area = `${line} L${w},${h} L0,${h} Z`;
  const [lx, ly] = coords[coords.length - 1];
  const up = prices[prices.length - 1] >= prices[0];
  return (
    <svg className={`sparkline ${up ? 'is-up' : 'is-down'}`} viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" role="img" aria-label={tr(`Cote sur 24 heures, de ${num(min)} à ${num(max)} crédits`, `Value over 24 hours, from ${num(min)} to ${num(max)} credits`)}>
      <line x1={0} y1={h - 6} x2={w} y2={h - 6} className="sparkline__base" />
      <path d={area} className="sparkline__area" />
      <path d={line} className="sparkline__line" />
      <circle cx={lx} cy={ly} r={3.5} className="sparkline__dot" />
    </svg>
  );
}

/** Vente en ligne aux autres joueurs : un prix fixe et une durée. */
function OnlineSellForm({ card, onDone }: { card: OwnedCard; onDone: () => void }) {
  const news = useGame((s) => s.market.news);
  const list = useOnline((s) => s.list);
  const suggestion = useMemo(() => suggestedPrices(card, Date.now(), news), [card, news]);
  const [price, setPrice] = useState(suggestion.buyNow);
  const [hours, setHours] = useState<number>(24);
  const [busy, setBusy] = useState(false);
  const invalid = !Number.isFinite(price) || price < 10 || price > 100_000_000;
  return (
    <form
      className="sell-form"
      noValidate
      onSubmit={async (event) => {
        event.preventDefault();
        if (invalid || busy) return;
        setBusy(true);
        const ok = await list(card.uid, Math.round(price), hours);
        setBusy(false);
        if (ok) onDone();
      }}
    >
      <p className="sell-form__hint">
        {tr('Cote actuelle :', 'Current value:')} <Balles value={suggestion.market} />.{' '}
        {tr('Ta carte est visible par tous les joueurs ; le premier qui l’achète l’emporte.', 'Every player can see your card; the first one to buy it gets it.')}
      </p>
      <label className="field">
        <span>{tr('Prix de vente', 'Sale price')}</span>
        <input id="sell-online-price" type="number" inputMode="numeric" min={10} max={100_000_000} step={1} value={price} onChange={(e) => setPrice(Number(e.target.value))} />
      </label>
      <div className="presets" role="group" aria-label={tr('Prix rapides', 'Quick prices')}>
        {[
          [tr('Vente express', 'Quick sale'), 0.85],
          [tr('Au prix du marché', 'Market price'), 1],
          [tr('Pour les collectionneurs', 'For collectors'), 1.25],
        ].map(([label, factor]) => (
          <button key={label} type="button" className="btn btn--ghost btn--sm" onClick={() => setPrice(Math.max(10, Math.round((suggestion.market * (factor as number)) / 50) * 50))}>
            {label}
          </button>
        ))}
      </div>
      <fieldset className="durations">
        <legend>{tr('Durée', 'Duration')}</legend>
        {ONLINE_HOURS.map((h) => (
          <label key={h} className={`pill${hours === h ? ' is-active' : ''}`}>
            <input type="radio" name="online-hours" value={h} checked={hours === h} onChange={() => setHours(h)} />
            {h < 24 ? `${h} h` : tr(`${h / 24} j`, `${h / 24} d`)}
          </label>
        ))}
      </fieldset>
      <p className="sell-form__net">
        {tr('À la vente, tu touches', 'When it sells, you get')} <Balles value={netAfterTax(price || 0)} />{' '}
        {tr(
          `(taxe du marché ${Math.round(MARKET_TAX * 100)} %). Si personne ne l’achète, elle revient dans tes cartes.`,
          `(market fee ${Math.round(MARKET_TAX * 100)}%). If nobody buys it, it comes back to your cards.`,
        )}
      </p>
      {invalid && (
        <p className="error-text" role="alert">
          {tr('Choisis un prix entre 10 et 100 000 000 crédits.', 'Choose a price between 10 and 100,000,000 credits.')}
        </p>
      )}
      <div className="sell-form__actions">
        <button type="submit" className="btn btn--primary" disabled={invalid || busy}>
          {busy ? tr('Mise en vente…', 'Listing…') : tr('Vendre aux joueurs', 'Sell to players')}
        </button>
        <button type="button" className="btn btn--ghost" onClick={onDone}>
          {tr('Annuler', 'Cancel')}
        </button>
      </div>
    </form>
  );
}

/** Choix de l'acheteur : les autres joueurs (en ligne, avec un compte) ou les collectionneurs du jeu. */
function SellPanel({ card, onDone }: { card: OwnedCard; onDone: () => void }) {
  const connected = useAccount((s) => !!s.session);
  // une carte Animée ne passe pas encore par le marché en ligne (le serveur ne connaît pas cette version)
  const anime = card.variant === 'anime';
  const online = accountsEnabled() && !anime;
  const [mode, setMode] = useState<'online' | 'ai'>(online && connected ? 'online' : 'ai');
  return (
    <div className="sell-panel">
      {anime && accountsEnabled() && (
        <p className="info-bar">
          <span>{tr('Les cartes Animées se vendent pour l’instant aux collectionneurs du jeu.', 'Animated cards can only be sold to the game’s collectors for now.')}</span>
        </p>
      )}
      {online && (
        <div className="segmented segmented--sm" role="tablist" aria-label={tr('À qui vendre', 'Who to sell to')}>
          <button type="button" role="tab" aria-selected={mode === 'online'} className={mode === 'online' ? 'is-active' : ''} onClick={() => setMode('online')}>
            {tr('Aux joueurs', 'To players')}
          </button>
          <button type="button" role="tab" aria-selected={mode === 'ai'} className={mode === 'ai' ? 'is-active' : ''} onClick={() => setMode('ai')}>
            {tr('Aux collectionneurs du jeu', 'To the game’s collectors')}
          </button>
        </div>
      )}
      {mode === 'online' ? (
        connected ? (
          <OnlineSellForm card={card} onDone={onDone} />
        ) : (
          <p className="info-bar">
            <span>{tr('Crée un compte ou connecte-toi pour vendre aux autres joueurs.', 'Create an account or log in to sell to other players.')}</span>
          </p>
        )
      ) : (
        <SellForm card={card} onDone={onDone} />
      )}
    </div>
  );
}

function SellForm({ card, onDone }: { card: OwnedCard; onDone: () => void }) {
  const news = useGame((s) => s.market.news);
  const listCard = useGame((s) => s.listCard);
  const suggestion = useMemo(() => suggestedPrices(card, Date.now(), news), [card, news]);
  const bounds = priceBounds(card);
  const [start, setStart] = useState(suggestion.start);
  const [buyNow, setBuyNow] = useState(suggestion.buyNow);
  const [duration, setDuration] = useState(15);
  const invalid = buyNow <= start || start < bounds.min || buyNow > bounds.max;

  return (
    <form
      className="sell-form"
      onSubmit={(event) => {
        event.preventDefault();
        if (invalid) return;
        if (listCard(card.uid, start, buyNow, duration)) onDone();
      }}
    >
      <p className="sell-form__hint">
        {tr('Cote actuelle :', 'Current value:')} <Balles value={suggestion.market} />.{' '}
        {tr('Les collectionneurs achètent vite en dessous de la cote, rarement au-dessus de +30 %.', 'Collectors buy quickly below the value, rarely above +30%.')}
      </p>
      <div className="field-row">
        <label className="field">
          <span>{tr('Enchère de départ', 'Starting bid')}</span>
          <input id="sell-start" type="number" inputMode="numeric" min={bounds.min} max={bounds.max} step={50} value={start} onChange={(e) => setStart(Number(e.target.value))} />
        </label>
        <label className="field">
          <span>{tr('Achat immédiat', 'Buy now')}</span>
          <input id="sell-buynow" type="number" inputMode="numeric" min={bounds.min} max={bounds.max} step={50} value={buyNow} onChange={(e) => setBuyNow(Number(e.target.value))} />
        </label>
      </div>
      <div className="presets" role="group" aria-label={tr('Prix rapides', 'Quick prices')}>
        {[
          [tr('Vente express', 'Quick sale'), 0.9],
          [tr('Au prix du marché', 'Market price'), 1.02],
          [tr('Pour les pressés', 'For those in a hurry'), 1.2],
        ].map(([label, factor]) => (
          <button
            key={label}
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={() => {
              const target = Math.round((suggestion.market * (factor as number)) / 50) * 50;
              setBuyNow(target);
              setStart(Math.round((target * 0.7) / 50) * 50);
            }}
          >
            {label}
          </button>
        ))}
      </div>
      <fieldset className="durations">
        <legend>{tr('Durée', 'Duration')}</legend>
        {[5, 15, 60, 180].map((d) => (
          <label key={d} className={`pill${duration === d ? ' is-active' : ''}`}>
            <input type="radio" name="duration" value={d} checked={duration === d} onChange={() => setDuration(d)} />
            {d < 60 ? `${d} min` : `${d / 60} h`}
          </label>
        ))}
      </fieldset>
      <p className="sell-form__net">
        {tr('Si elle part au prix immédiat, tu touches', 'If it sells at the buy-now price, you get')} <Balles value={netAfterTax(buyNow)} />{' '}
        {tr(`(taxe du marché ${Math.round(MARKET_TAX * 100)} %).`, `(market fee ${Math.round(MARKET_TAX * 100)}%).`)}
      </p>
      {invalid && (
        <p className="error-text" role="alert">
          {buyNow <= start
            ? tr('Le prix d’achat immédiat doit être supérieur à l’enchère de départ.', 'The buy-now price must be higher than the starting bid.')
            : tr(`Choisis un prix entre ${num(bounds.min)} et ${num(bounds.max)} crédits.`, `Choose a price between ${num(bounds.min)} and ${num(bounds.max)} credits.`)}
        </p>
      )}
      <div className="sell-form__actions">
        <button type="submit" className="btn btn--primary" disabled={invalid}>
          {tr('Mettre en vente', 'List for sale')}
        </button>
        <button type="button" className="btn btn--ghost" onClick={onDone}>
          {tr('Annuler', 'Cancel')}
        </button>
      </div>
    </form>
  );
}

function ListingActions({ listingId }: { listingId: string }) {
  const listing = useGame((s) => s.market.listings.find((l) => l.id === listingId));
  const balles = useGame((s) => s.balles);
  const buy = useGame((s) => s.buyListing);
  const bid = useGame((s) => s.placeBid);
  const watch = useGame((s) => s.toggleWatch);
  const watched = useGame((s) => s.watchlist.includes(listingId));
  const close = useUi((s) => s.closeDetail);
  const now = useNow(1000);
  const [amount, setAmount] = useState(() => (listing ? nextMinBid(listing) : 0));
  if (!listing) return <p className="muted">{tr('Cette annonce est terminée.', 'This listing is over.')}</p>;
  const minBid = nextMinBid(listing);
  return (
    <div className="listing-actions">
      <div className="listing-actions__meta">
        <span>{tr(`Vendu par ${listing.seller}`, `Sold by ${listing.seller}`)}</span>
        <span>{tr(`Fin dans ${formatDuration(listing.expiresAt - now)}`, `Ends in ${formatDuration(listing.expiresAt - now)}`)}</span>
        <span>
          {listing.currentBid === null
            ? tr('Aucune enchère', 'No bids')
            : tr(
                `${listing.bidCount} enchère${listing.bidCount > 1 ? 's' : ''}${listing.bidder === 'me' ? ' · tu mènes' : ''}`,
                `${listing.bidCount} bid${listing.bidCount > 1 ? 's' : ''}${listing.bidder === 'me' ? ' · you lead' : ''}`,
              )}
        </span>
      </div>
      <div className="listing-actions__row">
        <button
          type="button"
          className="btn btn--primary"
          disabled={balles < listing.buyNow}
          onClick={() => {
            if (buy(listing.id)) close();
          }}
        >
          {tr('Acheter', 'Buy')} <Balles value={listing.buyNow} />
        </button>
        <form
          className="bid-form"
          onSubmit={(event) => {
            event.preventDefault();
            bid(listing.id, amount);
          }}
        >
          <label className="visually-hidden" htmlFor="detail-bid">
            {tr('Montant de l’enchère', 'Bid amount')}
          </label>
          <input id="detail-bid" type="number" inputMode="numeric" min={minBid} step={50} value={Math.max(amount, minBid)} onChange={(e) => setAmount(Number(e.target.value))} />
          <button type="submit" className="btn btn--ghost">
            {tr('Enchérir', 'Bid')}
          </button>
        </form>
        <button type="button" className={`btn btn--ghost${watched ? ' is-on' : ''}`} onClick={() => watch(listing.id)} aria-pressed={watched}>
          {watched ? tr('Suivie', 'Watching') : tr('Suivre', 'Watch')}
        </button>
      </div>
    </div>
  );
}

export function CardDetail() {
  const detail = useUi((s) => s.detail);
  const close = useUi((s) => s.closeDetail);
  const searchMarketFor = useUi((s) => s.searchMarketFor);
  const collection = useGame((s) => s.collection);
  const freePacks = useGame((s) => s.freePacks);
  const openFreePack = useGame((s) => s.openFreePack);
  const reserve = useGame((s) => s.reserve);
  const discovered = useGame((s) => s.discovered);
  const news = useGame((s) => s.market.news);
  const toggleLock = useGame((s) => s.toggleLock);
  const quickSell = useGame((s) => s.quickSell);
  const setTeamSlot = useGame((s) => s.setTeamSlot);
  const team = useGame((s) => s.team);
  const [selling, setSelling] = useState(false);
  const [confirmQuick, setConfirmQuick] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const now = useNow(30_000);

  useEffect(() => {
    setSelling(false);
    setConfirmQuick(false);
    if (detail) window.setTimeout(() => closeRef.current?.focus(), 30);
  }, [detail]);

  useEffect(() => {
    if (!detail) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [detail, close]);

  if (!detail) return null;
  const face: CardFace = detail.card;
  const athlete = ATHLETES_BY_ID[face.athleteId];
  const rarity = rarityOf(athlete);
  const sport = SPORTS[athlete.sport];
  const habitat = athlete.habitat;
  const mesures = habitat ? null : mesuresOf(athlete.id);
  const population = populationOf(athlete);
  const vitesse = habitat ? undefined : encyclopedieOf(athlete.id)?.vitesse;
  const owned = 'uid' in detail.card && !detail.listingId ? collection.find((c) => c.uid === (detail.card as OwnedCard).uid) : undefined;
  const copies = collection.filter((c) => c.athleteId === face.athleteId && c.variant === face.variant);
  const inReserve = !!owned && busyUids(reserve).has(owned.uid);
  const onTrip = !!owned && inReserve && !reservedUids(reserve).has(owned.uid);
  const price = marketPrice(face, now, news);
  const history = priceHistory(face, now, news);
  const change = Math.round(((history[history.length - 1].price - history[0].price) / history[0].price) * 100);
  const inTeam = owned ? team.includes(owned.uid) : false;

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-labelledby="detail-title" onClick={close}>
      <div className="modal__panel detail" onClick={(event) => event.stopPropagation()}>
        <button ref={closeRef} type="button" className="modal__close" onClick={close} aria-label={tr('Fermer la fiche', 'Close the card')}>
          ×
        </button>
        <div className="detail__card">
          {/* la carte posée sur le paysage de sa famille */}
          <div className="detail__stage">
            <Landscape className="detail__scene" scene={habitat ? habitat.scene : packScene('sport', athlete.sport)} seed={habitat ? athlete.id : `Pack ${sport.name}`} />
            {/* carte jamais obtenue (album) : elle reste dans l'ombre */}
            <Spin3D card={detail.card} size="lg" locked={!!detail.unknown} />
          </div>
          <p className="detail__tip">{tr('Fais tourner la carte · double-clic pour la retourner', 'Spin the card · double-click to flip it')}</p>
          {photoCredit(face.athleteId)?.ia ? (
            <p className="detail__credit">{tr('Image générée par intelligence artificielle', 'AI-generated image')}</p>
          ) : photoCredit(face.athleteId) && (
            <p className="detail__credit">
              {tr('Photo :', 'Photo:')}{' '}
              {/* les photographes de la Série 4 n'ont pas de page : leur nom seul */}
              {photoCredit(face.athleteId)!.page ? (
                <a href={photoCredit(face.athleteId)!.page} target="_blank" rel="noreferrer">
                  {photoCredit(face.athleteId)!.author}
                </a>
              ) : (
                photoCredit(face.athleteId)!.author
              )}
              , {licenseName(photoCredit(face.athleteId)!.license)}
              {photoCredit(face.athleteId)!.page && photoSite(photoCredit(face.athleteId)!.page)}
              {photoCredit(face.athleteId)!.cutout ? tr(' (détourée)', ' (cut out)') : ''}
            </p>
          )}
          {face.variant === 'anime' && ANIMEES[face.athleteId] && (
            <p className="detail__credit">
              {tr('Vidéo :', 'Video:')}{' '}
              <a href={ANIMEES[face.athleteId].page} target="_blank" rel="noreferrer">
                {ANIMEES[face.athleteId].author}
              </a>
              , {licenseName(ANIMEES[face.athleteId].license)} (Pexels)
            </p>
          )}
        </div>
        <div className="detail__info">
          <div className="detail__chips">
            {/* la Série 4 n'a pas de raretés */}
            {serieOf(athlete) === 4 ? (
              <>
                <span className="chip-rarity chip-rarity--photo">{tr('Photo', 'Photo')} · {athlete.photographe}</span>
                <PhotographeLien name={athlete.photographe} />
              </>
            ) : (
              <span className={`chip-rarity chip-rarity--${rarity.id}`}>{rarity.name}</span>
            )}
            {face.variant === 'prime' && <span className="chip-rarity chip-rarity--prime">Prime{athlete.prime ? ` ${athlete.prime.year}` : ''}</span>}
            {face.variant === 'reverse' && <span className="chip-rarity chip-rarity--reverse">Reverse</span>}
            {face.variant === 'anime' && <span className="chip-rarity chip-rarity--anime">{tr('Animée', 'Animated')}</span>}
            {habitat && <span className="chip-rarity chip-rarity--habitat">Habitat</span>}
            <span className="chip-rarity">
              {tr('N°', 'No.')} {collectionNumber(athlete)}
            </span>
          </div>
          <h2 id="detail-title">
            {displayName(athlete)}
            {athlete.nick && <small>{tr(` « ${athlete.nick} »`, ` “${athlete.nick}”`)}</small>}
          </h2>
          {athlete.latin && <p className="detail__latin">{athlete.latin}</p>}
          <p className="detail__meta">
            <Flag code={athlete.country} className="detail__flag" /> {habitat ? athlete.role : `${countryName(athlete.country)} · ${sport.name} · ${athlete.role}`}
            {athlete.died ? ` · ${extinctionLabel(athlete)}` : ''}
          </p>
          {/* carte de l'album pas encore découverte : comment l'obtenir, tout de suite sous son nom */}
          {detail.unknown && !owned && !detail.listingId && (
            <>
              <p className="detail__missing">
                {tr(
                  `Carte pas encore découverte. Tu peux l’obtenir en ouvrant des boosters de la Série ${serieOf(athlete)}, ou l’acheter à un autre joueur sur le marché.`,
                  `Card not discovered yet. You can get it by opening Series ${serieOf(athlete)} boosters, or buy it from another player on the market.`,
                )}
              </p>
              <div className="btn-row detail__missing-actions">
                {isReleased(serieOf(athlete)) && (
                  <button
                    type="button"
                    className="btn btn--primary"
                    disabled={freePacks <= 0}
                    onClick={() => {
                      close();
                      openFreePack(serieOf(athlete));
                    }}
                  >
                    {freePacks > 0 ? tr(`Ouvrir un booster Série ${serieOf(athlete)}`, `Open a Series ${serieOf(athlete)} booster`) : tr('Plus de booster gratuit pour l’instant', 'No free booster left for now')}
                  </button>
                )}
                <button type="button" className="btn btn--ghost" onClick={() => searchMarketFor(athlete.last)}>
                  {tr('Chercher sur le marché', 'Search the market')}
                </button>
              </div>
            </>
          )}
          {mesures && (
            <dl className="detail__mesures">
              {mesures.poids && (
                <div>
                  <dt>{tr('Poids', 'Weight')}</dt>
                  <dd>{mesures.poids}</dd>
                </div>
              )}
              {mesures.taille && (
                <div>
                  <dt>{mesures.tailleLabel}</dt>
                  <dd>{mesures.taille}</dd>
                </div>
              )}
              {mesures.longevite && (
                <div>
                  <dt>{tr('Longévité', 'Lifespan')}</dt>
                  <dd>{mesures.longevite}</dd>
                </div>
              )}
              {population && (
                <div className={population.extinct ? 'is-extinct' : ''}>
                  <dt>{population.extinct ? tr('Statut', 'Status') : population.label}</dt>
                  <dd>{population.extinct ? tr('Éteint', 'Extinct') : `≈ ${population.value}`}</dd>
                </div>
              )}
              {vitesse && (
                <div>
                  <dt>{tr('Vitesse max', 'Top speed')}</dt>
                  <dd>
                    {num(vitesse.kmh)}
                    <small> km/h</small>
                  </dd>
                </div>
              )}
            </dl>
          )}
          <p className="detail__fact">{athlete.fact}</p>
          {!habitat && <Encyclopedie athleteId={athlete.id} name={displayName(athlete)} />}
          {face.variant === 'prime' && athlete.prime && (
            <p className="detail__prime">
              <b>{tr(`Version Prime ${athlete.prime.year}`, `Prime version ${athlete.prime.year}`)}</b>{tr(' : ', ': ')}
              {athlete.prime.note}
            </p>
          )}

          {face.variant === 'anime' && (
            <p className="detail__prime">
              {tr(
                <>
                  <b>Version Animée</b> : une vraie vidéo de l'animal à la place de sa photo, dans un contour rubis. Seules quelques espèces de la Série 1
                  existent en Animée, à peu près aussi rares qu'une Prime et moins qu'une Icône (environ 1 carte sur 625 dans les boosters).
                </>,
                <>
                  <b>Animated version</b>: a real video of the animal instead of its photo, in a ruby frame. Only a few Series 1 species exist as
                  Animated cards, about as rare as a Prime and less rare than an Icon (about 1 card in 625 in boosters).
                </>,
              )}
            </p>
          )}

          {face.variant === 'reverse' && (
            <p className="detail__prime">
              {tr(
                <>
                  <b>Version Reverse</b> : finition aquarelle aux couleurs de sa rareté, réservée aux cartes Rares, Épiques et Légendaires (environ 1 sur 20). La
                  même carte que la classique, mais une cote bien plus élevée au marché.
                </>,
                <>
                  <b>Reverse version</b>: a watercolor finish in the colors of its rarity, only for Rare, Epic and Legendary cards (about 1 in 20). The same
                  card as the classic one, but with a much higher market value.
                </>,
              )}
            </p>
          )}

          {habitat && (
            <div className="habitat-box">
              <dl className="detail__mesures">
                <div>
                  <dt>{tr('Superficie', 'Area')}</dt>
                  <dd>{habitat.superficie}</dd>
                </div>
                <div>
                  <dt>{tr('Espèces du jeu', 'Species in the game')}</dt>
                  <dd>{habitat.especes.length}</dd>
                </div>
              </dl>
              {habitat.protection && <p className="muted small">{habitat.protection}</p>}
              <p className="box-label">{tr('Ils y vivent', 'Who lives here')}</p>
              <ul className="habitat-box__list">
                {habitat.especes
                  .map((id) => ATHLETES_BY_ID[id])
                  .filter(Boolean)
                  .map((a) => (
                    <li key={a.id} className={discovered[a.id] ? 'is-found' : ''}>
                      {a.last}
                    </li>
                  ))}
              </ul>
              <p className="muted small">{tr('En vert, les espèces que tu as déjà trouvées.', 'In green, the species you have already found.')}</p>
            </div>
          )}

          <div className="market-box">
            <div className="market-box__head">
              <span>{tr('Cote du marché', 'Market value')}</span>
              <Balles value={price} />
              <span className={`trend ${change >= 0 ? 'is-up' : 'is-down'}`}>
                {change >= 0 ? '+' : ''}
                {tr(`${change} % sur 24 h`, `${change}% over 24 h`)}
              </span>
            </div>
            <Sparkline points={history} />
          </div>

          {detail.listingId && <ListingActions listingId={detail.listingId} />}

          {owned && !selling && (
            <div className="detail__actions">
              <p className="muted">
                {tr(`Tu possèdes ${copies.length} exemplaire${copies.length > 1 ? 's' : ''} de cette carte.`, `You own ${copies.length} cop${copies.length > 1 ? 'ies' : 'y'} of this card.`)}
              </p>
              <div className="btn-row">
                <button type="button" className="btn btn--primary" onClick={() => setSelling(true)} disabled={owned.locked || inReserve}>
                  {tr('Mettre en vente', 'List for sale')}
                </button>
                {!confirmQuick ? (
                  <button type="button" className="btn btn--ghost" onClick={() => setConfirmQuick(true)} disabled={owned.locked || inReserve}>
                    {tr('Vente rapide', 'Quick sale')}
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn btn--danger"
                    onClick={() => {
                      quickSell([owned.uid]);
                      close();
                    }}
                  >
                    {tr('Confirmer :', 'Confirm:')} +{formatBalles(quickSellValue(athlete, face.variant))}
                  </button>
                )}
                <button type="button" className="btn btn--ghost" onClick={() => toggleLock(owned.uid)} aria-pressed={!!owned.locked}>
                  {owned.locked ? tr('Déverrouiller', 'Unlock') : tr('Verrouiller', 'Lock')}
                </button>
                {!inTeam && canDuel(athlete) && (
                  <button
                    type="button"
                    className="btn btn--ghost"
                    onClick={() => {
                      const padded = [...team];
                      while (padded.length < 5) padded.push('');
                      const empty = padded.findIndex((uid) => !uid || !collection.some((c) => c.uid === uid));
                      setTeamSlot(empty === -1 ? 4 : empty, owned.uid);
                    }}
                  >
                    {tr('Ajouter à l’équipe de duel', 'Add to the duel team')}
                  </button>
                )}
              </div>
              {owned.locked && <p className="muted small">{tr('Carte verrouillée : elle ne peut pas être vendue par erreur.', 'Locked card: it cannot be sold by mistake.')}</p>}
              {inReserve && (
                <p className="muted small">
                  {onTrip
                    ? tr('Cet animal est parti en expédition : attends son retour pour le vendre ou l’échanger.', 'This animal is away on an expedition: wait for it to come back to sell or trade it.')
                    : tr('Cette carte vit dans ta réserve : retire-la de son enclos pour la vendre ou l’échanger.', 'This card lives in your reserve: take it out of its enclosure to sell or trade it.')}
                </p>
              )}
            </div>
          )}
          {owned && selling && <SellPanel card={owned} onDone={() => setSelling(false)} />}
          {!owned && !detail.listingId && !detail.unknown && (
            <div className="btn-row">
              <button type="button" className="btn btn--primary" onClick={() => searchMarketFor(athlete.last)}>
                {tr('Chercher sur le marché', 'Search the market')}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
