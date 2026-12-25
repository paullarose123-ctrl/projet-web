import { useEffect, useMemo, useState } from 'react';
import { useGame } from '../store/game';
import { freshSession, useAccount } from '../store/account';
import { useUi } from '../store/ui';
import { collectorsLeaderboard, profilesByIds, type LeaderboardBy, type LeaderboardEntry } from '../account/supabase';
import { collectionSnapshot, type CollectionSummary } from '../engine/collectionShare';
import { ICON_POINTS, SPECIES_POINTS, VARIANT_BONUS } from '../engine/collectorScore';
import { releasedAthletes } from '../engine/series';
import { Avatar } from '../components/Avatar';
import { num, tr } from '../i18n';

// Classement des collectionneurs : les joueurs qui partagent leur collection, classés par score de collectionneur
// (espèces possédées pondérées par leur rareté, plus les finitions rares), par espèces ou par valeur. Tous les joueurs,
// ou seulement ses amis. Toucher un joueur ouvre sa collection (onglet Joueurs).

type Scope = 'tous' | 'amis';

/** joueurs affichés dans le classement de tout le monde */
const LIMIT = 50;

const metricOf = (s: CollectionSummary | null, by: LeaderboardBy): number => (s ? (by === 'species' ? s.species : by === 'value' ? s.value : s.score) : 0);

function metricLabel(s: CollectionSummary | null, by: LeaderboardBy, total: number): { value: string; unit: string } {
  const n = metricOf(s, by);
  if (by === 'species') return { value: num(n), unit: tr(`/ ${num(total)} espèces`, `/ ${num(total)} species`) };
  if (by === 'value') return { value: compact(n), unit: tr('graines', 'seeds') };
  return { value: num(n), unit: 'pts' };
}

/** 12 400 000 → « 12,4 M » */
function compact(n: number): string {
  if (n >= 1_000_000) return tr(`${(n / 1_000_000).toFixed(1).replace('.', ',')} M`, `${(n / 1_000_000).toFixed(1)}M`);
  if (n >= 10_000) return tr(`${Math.round(n / 1_000)} k`, `${Math.round(n / 1_000)}k`);
  return num(n);
}

/** Les rangs d'une liste triée (ex æquo : même rang). */
function ranked(rows: Omit<LeaderboardEntry, 'rank'>[], by: LeaderboardBy): LeaderboardEntry[] {
  const sorted = [...rows].sort((a, b) => metricOf(b.summary, by) - metricOf(a.summary, by) || a.pseudo.localeCompare(b.pseudo));
  let rank = 0;
  return sorted.map((row, i) => {
    if (i === 0 || metricOf(row.summary, by) !== metricOf(sorted[i - 1].summary, by)) rank = i + 1;
    return { ...row, rank };
  });
}

function HowItWorks() {
  const names = [tr('Commune', 'Common'), tr('Peu commune', 'Uncommon'), 'Rare', tr('Épique', 'Epic'), tr('Légendaire', 'Legendary')];
  return (
    <details className="lb-rules">
      <summary>{tr('Comment est calculé le score ?', 'How is the score calculated?')}</summary>
      <p className="muted small">
        {tr(
          'Chaque espèce de ta collection rapporte des points une seule fois, selon sa rareté. Les doublons ne comptent pas : on grimpe en découvrant de nouvelles espèces.',
          'Each species in your collection scores once, by rarity. Duplicates do not count: you climb by discovering new species.',
        )}
      </p>
      <ul className="lb-rules__grid">
        {names.map((name, i) => (
          <li key={name} className={`lb-rules__r lb-rules__r--${i}`}>
            <span>{name}</span>
            <b>{SPECIES_POINTS[i]}</b>
          </li>
        ))}
        <li className="lb-rules__r lb-rules__r--icone">
          <span>{tr('Icône', 'Icon')}</span>
          <b>{ICON_POINTS}</b>
        </li>
        <li className="lb-rules__r lb-rules__r--bonus">
          <span>{tr('+ sa Reverse', '+ its Reverse')}</span>
          <b>+{VARIANT_BONUS.reverse}</b>
        </li>
        <li className="lb-rules__r lb-rules__r--bonus">
          <span>{tr('+ sa Prime', '+ its Prime')}</span>
          <b>+{VARIANT_BONUS.prime}</b>
        </li>
        <li className="lb-rules__r lb-rules__r--bonus">
          <span>{tr('+ son Animée', '+ its Animated')}</span>
          <b>+{VARIANT_BONUS.anime}</b>
        </li>
      </ul>
    </details>
  );
}

function Podium({ rows, by, total, me }: { rows: LeaderboardEntry[]; by: LeaderboardBy; total: number; me?: string }) {
  const viewPlayer = useUi((s) => s.viewPlayer);
  // 2e à gauche, 1er au milieu, 3e à droite
  const order = [rows[1], rows[0], rows[2]];
  return (
    <ol className="lb-podium">
      {order.map((row, i) =>
        row ? (
          <li key={row.id} className={`lb-podium__step lb-podium__step--${row.rank <= 3 ? row.rank : 3}${row.id === me ? ' is-me' : ''}`} style={{ order: i }}>
            <button type="button" onClick={() => row.id !== me && viewPlayer(row.id)} disabled={row.id === me}>
              <span className="lb-podium__medal">{row.rank}</span>
              <Avatar athleteId={row.avatar} pseudo={row.pseudo} className="avatar--player lb-podium__avatar" />
              <b className="lb-podium__name">{row.id === me ? tr('Toi', 'You') : row.pseudo}</b>
              <span className="lb-podium__score">
                {metricLabel(row.summary, by, total).value} <small>{metricLabel(row.summary, by, total).unit}</small>
              </span>
              <span className="lb-podium__base" />
            </button>
          </li>
        ) : (
          <li key={`vide-${i}`} className="lb-podium__step lb-podium__step--vide" style={{ order: i }} />
        ),
      )}
    </ol>
  );
}

function Row({ row, by, total, me, friend }: { row: LeaderboardEntry; by: LeaderboardBy; total: number; me?: string; friend: boolean }) {
  const viewPlayer = useUi((s) => s.viewPlayer);
  const s = row.summary;
  const label = metricLabel(s, by, total);
  const isMe = row.id === me;
  return (
    <li className={`lb-row${isMe ? ' is-me' : ''}`}>
      <button type="button" onClick={() => !isMe && viewPlayer(row.id)} disabled={isMe}>
        <span className="lb-row__rank">{row.rank}</span>
        <Avatar athleteId={row.avatar} pseudo={row.pseudo} className="avatar--player" />
        <span className="lb-row__who">
          <b>
            {isMe ? tr(`Toi · ${row.pseudo}`, `You · ${row.pseudo}`) : row.pseudo}
            {friend && <span className="players__tag">{tr('Ami', 'Friend')}</span>}
          </b>
          {s && (
            <span className="muted small">
              {by === 'species'
                ? tr(`${num(s.score)} pts · ${num(s.cards)} cartes`, `${num(s.score)} pts · ${num(s.cards)} cards`)
                : tr(`${num(s.species)} espèces · ${num(s.packs)} boosters ouverts`, `${num(s.species)} species · ${num(s.packs)} boosters opened`)}
            </span>
          )}
        </span>
        <span className="lb-row__score">
          <b>{label.value}</b>
          <small>{label.unit}</small>
        </span>
      </button>
    </li>
  );
}

export function LeaderboardView() {
  const session = useAccount((s) => s.session);
  const friendships = useAccount((s) => s.friendships);
  const refreshFriends = useAccount((s) => s.refreshFriends);
  const collection = useGame((s) => s.collection);
  const discoveredCount = useGame((s) => Object.keys(s.discovered).length);
  const packs = useGame((s) => s.stats.packsOpened);
  const [by, setBy] = useState<LeaderboardBy>('score');
  const [scope, setScope] = useState<Scope>('tous');
  const [rows, setRows] = useState<LeaderboardEntry[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const total = releasedAthletes().length;
  const me = session?.userId;
  const friendIds = useMemo(
    () => new Set(friendships.filter((f) => f.status === 'accepted').map((f) => (f.fromId === me ? f.toId : f.fromId))),
    [friendships, me],
  );
  // ma propre ligne, calculée sur place : à jour même si le serveur n'a pas encore reçu le dernier booster
  const mySummary = useMemo(() => collectionSnapshot(collection, discoveredCount, packs).summary, [collection, discoveredCount, packs]);

  useEffect(() => {
    if (session) void refreshFriends();
  }, [session, refreshFriends]);

  useEffect(() => {
    let live = true;
    setRows(null);
    setError(null);
    const load = async () => {
      const fresh = session ? await freshSession() : null;
      if (scope === 'amis') {
        const profiles = await profilesByIds([...friendIds]);
        return ranked(
          [
            ...profiles.filter((p) => p.collection).map((p) => ({ id: p.id, pseudo: p.pseudo, avatar: p.avatar, banner: p.banner, summary: p.collection!.summary, updatedAt: p.updatedAt })),
            ...(fresh ? [{ id: fresh.userId, pseudo: fresh.pseudo, avatar: useGame.getState().avatar, banner: useGame.getState().banner, summary: mySummary, updatedAt: '' }] : []),
          ],
          by,
        );
      }
      return collectorsLeaderboard(by, fresh?.accessToken, LIMIT);
    };
    load()
      .then((r) => live && setRows(r))
      .catch((e) => live && setError(e instanceof Error ? e.message : tr('Le classement n’a pas pu être chargé.', 'The leaderboard could not be loaded.')));
    return () => {
      live = false;
    };
    // mySummary : seulement au changement d'onglet, pas à chaque carte
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [by, scope, session?.userId, friendIds]);

  const top = (rows ?? []).filter((r) => r.rank <= 3).slice(0, 3);
  const mine = (rows ?? []).find((r) => r.id === me);
  // au-delà des premiers, le serveur ajoute ma ligne à la fin : elle reste épinglée en bas plutôt que dans la liste
  const far = !!mine && scope === 'tous' && mine.rank > LIMIT;
  const rest = (rows ?? []).filter((r) => !top.includes(r) && !(far && r === mine));

  return (
    <>
      <div className="players-intro">
        <h2>{tr('Classement des collectionneurs', 'Collectors leaderboard')}</h2>
        <p className="muted small">
          {tr(
            'Qui a la plus belle collection ? Découvre des espèces, trouve des Prime et des Animées, et grimpe au classement.',
            'Who has the finest collection? Discover species, find Primes and Animated cards, and climb the leaderboard.',
          )}
          {!session && tr(' Connecte-toi depuis ton profil pour y apparaître.', ' Log in from your profile to appear in it.')}
        </p>
      </div>
      <div className="lb-filters">
        <div className="segmented segmented--sm" role="tablist" aria-label={tr('Classer par', 'Rank by')}>
          {(
            [
              ['score', tr('Score', 'Score')],
              ['species', tr('Espèces', 'Species')],
              ['value', tr('Valeur', 'Value')],
            ] as const
          ).map(([id, label]) => (
            <button key={id} type="button" role="tab" aria-selected={by === id} className={by === id ? 'is-active' : ''} onClick={() => setBy(id)}>
              {label}
            </button>
          ))}
        </div>
        <div className="segmented segmented--sm" role="tablist" aria-label={tr('Joueurs', 'Players')}>
          <button type="button" role="tab" aria-selected={scope === 'tous'} className={scope === 'tous' ? 'is-active' : ''} onClick={() => setScope('tous')}>
            {tr('Tout le monde', 'Everyone')}
          </button>
          <button type="button" role="tab" aria-selected={scope === 'amis'} className={scope === 'amis' ? 'is-active' : ''} onClick={() => setScope('amis')} disabled={!session}>
            {tr('Mes amis', 'My friends')}
          </button>
        </div>
      </div>
      {by === 'score' && <HowItWorks />}
      {error && <p className="account__error">{error}</p>}
      {rows === null && !error && <p className="muted">{tr('Chargement du classement…', 'Loading the leaderboard…')}</p>}
      {rows !== null && rows.length === 0 && (
        <p className="muted">{scope === 'amis' ? tr('Aucun de tes amis n’a encore partagé sa collection.', 'None of your friends has shared their collection yet.') : tr('Personne n’est encore classé.', 'Nobody is ranked yet.')}</p>
      )}
      {top.length > 0 && <Podium rows={top} by={by} total={total} me={me} />}
      <ol className="lb-list">
        {rest.map((row) => (
          <Row key={row.id} row={row} by={by} total={total} me={me} friend={friendIds.has(row.id)} />
        ))}
      </ol>
      {far && mine && (
        <div className="lb-mine">
          <ol className="lb-list">
            <Row row={{ ...mine, summary: mine.summary ?? mySummary }} by={by} total={total} me={me} friend={false} />
          </ol>
        </div>
      )}
    </>
  );
}
