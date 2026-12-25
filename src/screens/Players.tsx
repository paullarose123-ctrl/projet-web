import { useEffect, useMemo, useState } from 'react';
import { useGame } from '../store/game';
import { useAccount } from '../store/account';
import { useUi } from '../store/ui';
import { useNow } from '../hooks/useNow';
import { accountsEnabled, listPlayers, profilesByIds, type PlayerEntry, type PublicProfile } from '../account/supabase';
import { bestVariant, copiesOf, type CollectionSnapshot } from '../engine/collectionShare';
import { cardsOfSerie, currentSerie, releasedSeries } from '../engine/series';
import { collectionNumber, rarityOf } from '../engine/cards';
import { SPORTS, SPORT_ORDER } from '../data/sports';
import type { SportId } from '../engine/types';
import { Card } from '../components/Card';
import { Avatar } from '../components/Avatar';
import { SportIcon } from '../components/SportIcon';
import { TradeModal } from './Trades';
import { num, tr } from '../i18n';

// Collections des joueurs : la liste des joueurs qui partagent leurs cartes (les amis d'abord, puis les plus
// récemment actifs, ou une recherche par pseudo), et l'album de n'importe lequel d'entre eux, avec ses doublons et
// les cartes qu'il a et qui nous manquent encore.

const PAGE = 120;

function summaryLine(entry: Pick<PlayerEntry, 'summary'>): string {
  const s = entry.summary;
  if (!s) return tr('Collection partagée', 'Shared collection');
  return tr(
    `${num(s.species)} espèce${s.species > 1 ? 's' : ''} · ${num(s.cards)} carte${s.cards > 1 ? 's' : ''} · ${num(s.packs)} booster${s.packs > 1 ? 's' : ''} ouvert${s.packs > 1 ? 's' : ''}`,
    `${num(s.species)} species · ${num(s.cards)} card${s.cards === 1 ? '' : 's'} · ${num(s.packs)} booster${s.packs === 1 ? '' : 's'} opened`,
  );
}

function PlayerList() {
  const session = useAccount((s) => s.session);
  const friendships = useAccount((s) => s.friendships);
  const refreshFriends = useAccount((s) => s.refreshFriends);
  const viewPlayer = useUi((s) => s.viewPlayer);
  const [query, setQuery] = useState('');
  const [players, setPlayers] = useState<PlayerEntry[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (session) void refreshFriends();
  }, [session, refreshFriends]);

  useEffect(() => {
    let live = true;
    // on attend que le joueur ait fini de taper avant de chercher
    const id = window.setTimeout(
      () => {
        listPlayers(query)
          .then((rows) => live && (setPlayers(rows), setError(null)))
          .catch((e) => live && setError(e instanceof Error ? e.message : tr('La liste des joueurs n’a pas pu être chargée.', 'The player list could not be loaded.')));
      },
      query ? 300 : 0,
    );
    return () => {
      live = false;
      window.clearTimeout(id);
    };
  }, [query]);

  const me = session?.userId;
  const friendIds = new Set(friendships.filter((f) => f.status === 'accepted').map((f) => (f.fromId === me ? f.toId : f.fromId)));
  const shown = (players ?? []).filter((p) => p.id !== me).sort((a, b) => Number(friendIds.has(b.id)) - Number(friendIds.has(a.id)));

  return (
    <>
      <div className="players-intro">
        <h2>{tr('Les collections des joueurs', 'Players’ collections')}</h2>
        <p className="muted small">
          {tr(
            'Parcours l’album de n’importe quel joueur : ses cartes, ses doublons, et celles qu’il a et qui te manquent. Seuls son pseudo et ses cartes sont visibles.',
            'Browse any player’s album: their cards, their duplicates, and the ones they have that you are missing. Only their username and cards are visible.',
          )}
          {!session && tr(' Connecte-toi depuis ton profil pour que ta collection apparaisse aussi ici.', ' Log in from your profile so that your collection shows up here too.')}
        </p>
      </div>
      <label className="field players-search">
        <span className="visually-hidden">{tr('Chercher un joueur', 'Search for a player')}</span>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={tr('Chercher un pseudo…', 'Search a username…')}
          autoCapitalize="none"
          spellCheck={false}
          maxLength={20}
        />
      </label>
      {error && <p className="account__error">{error}</p>}
      {players === null && !error && <p className="muted">{tr('Chargement des joueurs…', 'Loading players…')}</p>}
      {players !== null && shown.length === 0 && (
        <p className="muted">{query ? tr('Aucun joueur ne correspond à ce pseudo.', 'No player matches this username.') : tr('Aucun joueur n’a encore partagé sa collection.', 'No player has shared their collection yet.')}</p>
      )}
      <ul className="friends players">
        {shown.map((player) => (
          <li key={player.id} className="friend">
            <button type="button" className="friend__head players__row" onClick={() => viewPlayer(player.id)}>
              <Avatar athleteId={player.avatar} pseudo={player.pseudo} className="avatar--player" />
              <span className="friend__who">
                <b>
                  {player.pseudo}
                  {friendIds.has(player.id) && <span className="players__tag">{tr('Ami', 'Friend')}</span>}
                </b>
                <span className="muted small">{summaryLine(player)}</span>
              </span>
              <span className="btn btn--ghost btn--sm">{tr('Voir sa collection', 'See their collection')}</span>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

type Own = 'all' | 'owned' | 'double' | 'forme';

function PlayerAlbum({ profile, collection }: { profile: PublicProfile; collection: CollectionSnapshot }) {
  const discovered = useGame((s) => s.discovered);
  const openDetail = useUi((s) => s.openDetail);
  const now = useNow(60_000);
  const released = releasedSeries(now);
  const [serie, setSerie] = useState(() => currentSerie().number);
  const cards = useMemo(() => cardsOfSerie(serie), [serie]);
  const families = useMemo(() => SPORT_ORDER.filter((id) => cards.some((a) => a.sport === id && !a.habitat)), [cards]);
  const [sport, setSport] = useState<SportId | 'habitats' | 'tout'>('tout');
  const [own, setOwn] = useState<Own>('all');
  const [limit, setLimit] = useState(PAGE);
  useEffect(() => setLimit(PAGE), [sport, serie, own]);
  useEffect(() => setSport((s) => (s === 'tout' || s === 'habitats' || families.includes(s) ? s : 'tout')), [families]);

  const has = (id: string) => copiesOf(collection, id) > 0;
  const athletes = useMemo(
    () =>
      cards
        .filter((a) => (sport === 'tout' ? true : sport === 'habitats' ? !!a.habitat : a.sport === sport && !a.habitat))
        .sort((a, b) => rarityOf(b).order - rarityOf(a).order || collectionNumber(a).localeCompare(collectionNumber(b), 'fr', { numeric: true })),
    [sport, cards],
  );
  const owned = athletes.filter((a) => has(a.id));
  const doubles = owned.filter((a) => copiesOf(collection, a.id) > 1);
  const forMe = owned.filter((a) => !discovered[a.id]);
  const shown = own === 'owned' ? owned : own === 'double' ? doubles : own === 'forme' ? forMe : athletes;

  return (
    <>
      {released.length > 1 && (
        <div className="serie-switch" role="tablist" aria-label={tr('Séries de l’album', 'Album series')}>
          {released.map((def) => {
            const all = cardsOfSerie(def.number);
            const done = all.filter((a) => has(a.id)).length;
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
                  {done}/{all.length} {tr('espèces', 'species')}
                </small>
              </button>
            );
          })}
        </div>
      )}
      <div className="sport-tabs" role="tablist" aria-label={tr('Familles de l’album', 'Album families')}>
        <button type="button" role="tab" aria-selected={sport === 'tout'} className={`sport-tab${sport === 'tout' ? ' is-active' : ''}`} onClick={() => setSport('tout')}>
          <span>{tr('Toutes', 'All')}</span>
          <small>
            {cards.filter((a) => has(a.id)).length}/{cards.length}
          </small>
        </button>
        {families.map((id) => {
          const all = cards.filter((a) => a.sport === id && !a.habitat);
          const done = all.filter((a) => has(a.id)).length;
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
        {cards.some((a) => a.habitat) && (
          <button type="button" role="tab" aria-selected={sport === 'habitats'} className={`sport-tab${sport === 'habitats' ? ' is-active' : ''}`} onClick={() => setSport('habitats')}>
            <span>Habitats</span>
            <small>
              {cards.filter((a) => a.habitat && has(a.id)).length}/{cards.filter((a) => a.habitat).length}
            </small>
          </button>
        )}
      </div>
      <div className="segmented segmented--sm album-own" role="tablist" aria-label={tr('Cartes à afficher', 'Cards to show')}>
        {(
          [
            ['all', tr('Toutes', 'All')],
            ['owned', tr(`Ses cartes · ${owned.length}`, `Their cards · ${owned.length}`)],
            ['double', tr(`En double · ${doubles.length}`, `Duplicates · ${doubles.length}`)],
            ['forme', tr(`Qui te manquent · ${forMe.length}`, `You’re missing · ${forMe.length}`)],
          ] as const
        ).map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={own === id} className={own === id ? 'is-active' : ''} onClick={() => setOwn(id)}>
            {label}
          </button>
        ))}
      </div>
      {shown.length === 0 && (
        <p className="muted">
          {own === 'forme'
            ? tr(`${profile.pseudo} n’a ici aucune carte qui te manque.`, `${profile.pseudo} has no card here that you are missing.`)
            : tr('Aucune carte ici.', 'No cards here.')}
        </p>
      )}
      <div className="card-grid card-grid--album">
        {shown.slice(0, limit).map((athlete) => {
          const copies = copiesOf(collection, athlete.id);
          const card = { athleteId: athlete.id, variant: copies ? bestVariant(collection, athlete.id) : ('base' as const) };
          return (
            <div key={athlete.id} className={`card-cell${copies ? '' : ' card-cell--missing'}`}>
              <Card card={card} size="xs" locked={!copies} onClick={copies ? () => openDetail({ card }) : undefined} />
              {copies > 1 && <span className="count-badge">×{copies}</span>}
              {copies > 0 && !discovered[athlete.id] && <span className="players__new">{tr('Te manque', 'Missing')}</span>}
              {!copies && <span className="album-name">{athlete.last}</span>}
            </div>
          );
        })}
      </div>
      {limit < shown.length && (
        <div className="more">
          <button type="button" className="btn btn--ghost" onClick={() => setLimit((l) => l + PAGE)}>
            {tr(`Afficher plus (${num(shown.length - limit)} restantes)`, `Show more (${num(shown.length - limit)} left)`)}
          </button>
        </div>
      )}
    </>
  );
}

function PlayerCollection({ id }: { id: string }) {
  const session = useAccount((s) => s.session);
  const friendships = useAccount((s) => s.friendships);
  const requestFriend = useAccount((s) => s.requestFriend);
  const viewPlayer = useUi((s) => s.viewPlayer);
  const [profile, setProfile] = useState<PublicProfile | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [trading, setTrading] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let live = true;
    setProfile(undefined);
    profilesByIds([id])
      .then((rows) => live && setProfile(rows[0] ?? null))
      .catch((e) => live && setError(e instanceof Error ? e.message : tr('Cette collection n’a pas pu être chargée.', 'This collection could not be loaded.')));
    return () => {
      live = false;
    };
  }, [id]);

  const me = session?.userId;
  const link = friendships.find((f) => (f.fromId === me && f.toId === id) || (f.fromId === id && f.toId === me));
  const isFriend = link?.status === 'accepted';

  const addFriend = async () => {
    if (!profile) return;
    setBusy(true);
    setMessage(await requestFriend(profile.pseudo));
    setBusy(false);
  };

  return (
    <>
      <button type="button" className="btn btn--ghost btn--sm players__back" onClick={() => viewPlayer(null)}>
        ← {tr('Tous les joueurs', 'All players')}
      </button>
      {error && <p className="account__error">{error}</p>}
      {profile === undefined && !error && <p className="muted">{tr('Chargement de la collection…', 'Loading the collection…')}</p>}
      {profile === null && <p className="muted">{tr('Ce joueur n’existe plus.', 'This player no longer exists.')}</p>}
      {profile && (
        <>
          <div className="friend__head players__who">
            <Avatar athleteId={profile.avatar} pseudo={profile.pseudo} className="avatar--player" />
            <div className="friend__who">
              <b>{tr(`Collection de ${profile.pseudo}`, `${profile.pseudo}'s collection`)}</b>
              <span className="muted small">{profile.collection ? summaryLine(profile.collection) : tr('Pas encore partagée', 'Not shared yet')}</span>
            </div>
            {session && id !== me && (
              <div className="friend__actions">
                {isFriend ? (
                  <button type="button" className="btn btn--gold btn--sm" onClick={() => setTrading(true)} title={tr('Lui proposer une de tes cartes contre une des siennes, de même rareté', 'Offer one of your cards for one of theirs, of the same rarity')}>
                    {tr('Échanger', 'Trade')}
                  </button>
                ) : (
                  !link && (
                    <button type="button" className="btn btn--primary btn--sm" disabled={busy} onClick={() => void addFriend()}>
                      {tr('Ajouter en ami', 'Add as friend')}
                    </button>
                  )
                )}
                {link?.status === 'pending' && <span className="muted small">{tr('Demande d’ami en attente', 'Friend request pending')}</span>}
              </div>
            )}
          </div>
          {message && <p className={message.ok ? 'muted' : 'account__error'}>{message.text}</p>}
          {!isFriend && session && id !== me && (
            <p className="muted small">{tr('Devenez amis pour vous échanger des cartes.', 'Become friends to trade cards with each other.')}</p>
          )}
          {profile.collection ? (
            <PlayerAlbum profile={profile} collection={profile.collection} />
          ) : (
            <p className="muted">{tr(`${profile.pseudo} n’a pas encore partagé sa collection : elle apparaîtra à sa prochaine connexion.`, `${profile.pseudo} has not shared their collection yet: it will show up the next time they log in.`)}</p>
          )}
          {trading && <TradeModal friend={profile} onClose={() => setTrading(false)} />}
        </>
      )}
    </>
  );
}

/** Onglet Joueurs de la collection. */
export function PlayersView() {
  const viewed = useUi((s) => s.viewedPlayer);
  if (!accountsEnabled()) {
    return <p className="muted">{tr('Les collections des joueurs arrivent avec les comptes.', 'Players’ collections come with accounts.')}</p>;
  }
  return viewed ? <PlayerCollection key={viewed} id={viewed} /> : <PlayerList />;
}
