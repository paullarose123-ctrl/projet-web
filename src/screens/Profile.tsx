import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { FAVORITES_SIZE, useGame } from '../store/game';
import { useAccount } from '../store/account';
import { useUi } from '../store/ui';
import { useNow } from '../hooks/useNow';
import { ATHLETES_BY_ID } from '../data/athletes';
import { displayName, rarityOf } from '../engine/cards';
import type { CardFace, OwnedCard } from '../engine/types';
import { MIN_PASSWORD, accountsEnabled, pseudoProblem, type PublicProfile } from '../account/supabase';
import { Card } from '../components/Card';
import { Avatar } from '../components/Avatar';
import { photoCredit } from '../photos';
import { Landscape } from '../components/PackScene';
import { BANNIERE_DEFAUT, banniere, banniereLibre, bannieresProposees, type Banniere, type BanniereGroupe } from '../art/bannieres';
import { TradeModal, TradesPanel } from './Trades';
import { FriendReserveSheet } from './Reserve';
import { useLive } from '../store/live';
import { BoosterBadge, FamilyBadge, SerieBadge } from '../components/FamilyBadge';
import { BOOSTER_MILESTONES, familyProgress, serieBadge, serieProgress } from '../engine/badges';
import { releasedSeries } from '../engine/series';
import { SPORTS, SPORT_ORDER } from '../data/sports';
import { SaisonHead } from '../components/Saison';
import { setFluidite, useFluidite, type Fluidite } from '../fluidite';
import { locale, num, tr } from '../i18n';

// Écran Profil : le compte du joueur (création, connexion, sauvegarde), sa vitrine de cartes préférées,
// ses badges de collection, et ses amis (demandes d'ami à accepter) : leur photo, leur vitrine et un duel contre elle.

function normalize(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

/** « à l’instant », « il y a 3 min », « il y a 2 h »… */
function ago(time: number, now: number): string {
  const s = Math.max(0, Math.round((now - time) / 1000));
  if (s < 45) return tr('à l’instant', 'just now');
  const min = Math.round(s / 60);
  if (min < 60) return tr(`il y a ${min} min`, `${min} min ago`);
  const h = Math.round(min / 60);
  if (h < 48) return tr(`il y a ${h} h`, `${h} h ago`);
  return tr(`il y a ${Math.round(h / 24)} jours`, `${Math.round(h / 24)} days ago`);
}

/** Champ de mot de passe avec un bouton œil pour afficher ou cacher ce qu'on tape. */
function PasswordInput({
  value,
  onChange,
  autoComplete,
  placeholder,
}: {
  value: string;
  onChange: (value: string) => void;
  autoComplete: string;
  placeholder?: string;
}) {
  const [visible, setVisible] = useState(false);
  const label = visible ? tr('Cacher le mot de passe', 'Hide password') : tr('Afficher le mot de passe', 'Show password');
  return (
    <span className="password-input">
      <input
        type={visible ? 'text' : 'password'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete={autoComplete}
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        placeholder={placeholder}
      />
      <button
        type="button"
        className="password-input__toggle"
        onClick={(e) => {
          e.preventDefault();
          setVisible((v) => !v);
        }}
        aria-label={label}
        aria-pressed={visible}
        title={label}
      >
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
          <circle cx="12" cy="12" r="3" />
          {visible && <path d="M4 4l16 16" />}
        </svg>
      </button>
    </span>
  );
}

function AccountForm() {
  const register = useAccount((s) => s.register);
  const login = useAccount((s) => s.login);
  const busy = useAccount((s) => s.busy);
  const serverError = useAccount((s) => s.error);
  const packsOpened = useGame((s) => s.stats.packsOpened);
  const [mode, setMode] = useState<'register' | 'login'>('register');
  const [pseudo, setPseudo] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [problem, setProblem] = useState<string | null>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const name = pseudo.trim();
    const issue =
      pseudoProblem(name) ??
      (password.length < MIN_PASSWORD ? tr(`Ton mot de passe doit faire au moins ${MIN_PASSWORD} caractères.`, `Your password must be at least ${MIN_PASSWORD} characters long.`) : null) ??
      (mode === 'register' && password !== confirm ? tr('Les deux mots de passe ne sont pas pareils.', 'The two passwords do not match.') : null);
    setProblem(issue);
    if (issue) return;
    const ok = mode === 'register' ? await register(name, password) : await login(name, password);
    if (ok) {
      setPassword('');
      setConfirm('');
    }
  };

  const error = problem ?? serverError;
  return (
    <section className="panel account">
      <h2>{mode === 'register' ? tr('Crée ton compte', 'Create your account') : tr('Connecte-toi', 'Log in')}</h2>
      <p className="muted">
        {mode === 'register'
          ? packsOpened > 0
            ? tr(
                'Choisis un pseudo et un mot de passe : ta progression actuelle sera gardée dans ton compte, et tu la retrouveras sur n’importe quel appareil.',
                'Choose a username and a password: your current progress will be kept in your account, and you will find it on any device.',
              )
            : tr(
                'Choisis un pseudo et un mot de passe : ta progression sera sauvegardée, et tu la retrouveras sur n’importe quel appareil.',
                'Choose a username and a password: your progress will be saved, and you will find it on any device.',
              )
          : tr('La partie de ce navigateur sera remplacée par celle de ton compte.', 'The game in this browser will be replaced by the one in your account.')}
      </p>
      <div className="segmented account__modes" role="tablist" aria-label={tr('Compte', 'Account')}>
        <button type="button" role="tab" aria-selected={mode === 'register'} className={mode === 'register' ? 'is-active' : ''} onClick={() => setMode('register')}>
          {tr('Nouveau compte', 'New account')}
        </button>
        <button type="button" role="tab" aria-selected={mode === 'login'} className={mode === 'login' ? 'is-active' : ''} onClick={() => setMode('login')}>
          {tr('J’ai déjà un compte', 'I already have an account')}
        </button>
      </div>
      <form className="account__form" onSubmit={submit} noValidate>
        <label className="field">
          <span>{tr('Pseudo', 'Username')}</span>
          <input
            value={pseudo}
            onChange={(e) => setPseudo(e.target.value)}
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={20}
            placeholder={tr('ex. Explorateur_42', 'e.g. Explorer_42')}
          />
        </label>
        <label className="field">
          <span>{tr('Mot de passe', 'Password')}</span>
          <PasswordInput
            value={password}
            onChange={setPassword}
            autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
            placeholder={tr(`${MIN_PASSWORD} caractères minimum`, `${MIN_PASSWORD} characters minimum`)}
          />
        </label>
        {mode === 'register' && (
          <label className="field">
            <span>{tr('Encore le mot de passe', 'Password again')}</span>
            <PasswordInput value={confirm} onChange={setConfirm} autoComplete="new-password" />
          </label>
        )}
        {error && (
          <p className="account__error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="btn btn--primary btn--lg" disabled={busy}>
          {busy ? tr('Un instant…', 'One moment…') : mode === 'register' ? tr('Créer mon compte', 'Create my account') : tr('Me connecter', 'Log in')}
        </button>
        {mode === 'register' && (
          <p className="muted small">{tr('Retiens bien ton mot de passe : sans adresse e-mail, il ne peut pas être récupéré.', 'Remember your password: without an email address, it cannot be recovered.')}</p>
        )}
      </form>
    </section>
  );
}

function AccountStatus() {
  const session = useAccount((s) => s.session)!;
  const status = useAccount((s) => s.status);
  const lastSavedAt = useAccount((s) => s.lastSavedAt);
  const error = useAccount((s) => s.error);
  const busy = useAccount((s) => s.busy);
  const saveNow = useAccount((s) => s.saveNow);
  const logout = useAccount((s) => s.logout);
  const now = useNow(15_000);
  const [confirmLogout, setConfirmLogout] = useState(false);

  return (
    <section className="panel account">
      <h2>{tr('Mon compte', 'My account')}</h2>
      <p>
        {tr('Connecté en tant que', 'Logged in as')} <b>{session.pseudo}</b>.
      </p>
      <p className={`account__sync account__sync--${status}`} aria-live="polite">
        <i aria-hidden="true" />
        {status === 'saving'
          ? tr('Sauvegarde en cours…', 'Saving…')
          : status === 'error'
            ? tr(`Sauvegarde en attente : ${error ?? 'le serveur ne répond pas'}`, `Save pending: ${error ?? 'the server is not responding'}`)
            : lastSavedAt
              ? tr(`Progression sauvegardée ${ago(lastSavedAt, now)}`, `Progress saved ${ago(lastSavedAt, now)}`)
              : tr('Ta progression se sauvegarde toute seule.', 'Your progress saves itself.')}
      </p>
      <div className="btn-row">
        <button type="button" className="btn btn--ghost" onClick={() => void saveNow()} disabled={status === 'saving'}>
          {tr('Sauvegarder maintenant', 'Save now')}
        </button>
        {confirmLogout ? (
          <>
            <button type="button" className="btn btn--danger" onClick={() => void logout()} disabled={busy}>
              {tr('Oui, me déconnecter', 'Yes, log me out')}
            </button>
            <button type="button" className="btn btn--ghost" onClick={() => setConfirmLogout(false)}>
              Annuler
            </button>
          </>
        ) : (
          <button type="button" className="btn btn--ghost" onClick={() => setConfirmLogout(true)}>
            {tr('Se déconnecter', 'Log out')}
          </button>
        )}
      </div>
      {confirmLogout && (
        <p className="muted small">{tr('Ta progression part avec ton compte : ce navigateur repartira d’une partie neuve.', 'Your progress leaves with your account: this browser will start a new game.')}</p>
      )}
    </section>
  );
}

/** Choix d'une carte de la réserve pour un emplacement de la vitrine. */
function Picker({ slot, onClose }: { slot: number; onClose: () => void }) {
  const collection = useGame((s) => s.collection);
  const setFavorite = useGame((s) => s.setFavorite);
  const [query, setQuery] = useState('');
  const cards = useMemo(() => {
    // une carte par espèce et finition, la plus rare d'abord
    const seen = new Map<string, OwnedCard>();
    for (const card of collection) {
      const key = `${card.athleteId}:${card.variant}`;
      if (!seen.has(key)) seen.set(key, card);
    }
    const q = normalize(query.trim());
    const finish = (c: OwnedCard) => (c.variant === 'anime' ? 3 : c.variant === 'prime' ? 2 : c.variant === 'reverse' ? 1 : 0);
    return [...seen.values()]
      .filter((card) => !q || normalize(displayName(ATHLETES_BY_ID[card.athleteId])).includes(q))
      .sort((a, b) => {
        const ra = rarityOf(ATHLETES_BY_ID[a.athleteId]).order;
        const rb = rarityOf(ATHLETES_BY_ID[b.athleteId]).order;
        return rb - ra || finish(b) - finish(a) || ATHLETES_BY_ID[a.athleteId].last.localeCompare(ATHLETES_BY_ID[b.athleteId].last, 'fr');
      });
  }, [collection, query]);

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-labelledby="picker-title" onClick={onClose}>
      <div className="modal__panel picker" onClick={(event) => event.stopPropagation()}>
        <button type="button" className="modal__close" onClick={onClose} aria-label={tr('Fermer', 'Close')}>
          ×
        </button>
        <h2 id="picker-title">{tr('Choisis une carte pour ta vitrine', 'Choose a card for your showcase')}</h2>
        <label className="field">
          <span className="visually-hidden">{tr('Chercher', 'Search')}</span>
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={tr('Chercher une espèce…', 'Search for a species…')} autoFocus />
        </label>
        {cards.length ? (
          <div className="picker__grid">
            {cards.slice(0, 160).map((card) => (
              <Card
                key={card.uid}
                card={card}
                size="xs"
                onClick={() => {
                  setFavorite(slot, card.uid);
                  onClose();
                }}
              />
            ))}
          </div>
        ) : (
          <p className="muted">
            {collection.length ? tr('Aucune carte ne correspond.', 'No card matches.') : tr('Ta réserve est vide : ouvre un booster pour commencer ta collection.', 'You have no cards yet: open a booster to start your collection.')}
          </p>
        )}
      </div>
    </div>
  );
}

function Showcase() {
  const favorites = useGame((s) => s.favorites);
  const collection = useGame((s) => s.collection);
  const setFavorite = useGame((s) => s.setFavorite);
  const openDetail = useUi((s) => s.openDetail);
  const [picking, setPicking] = useState<number | null>(null);
  const byUid = useMemo(() => new Map(collection.map((card) => [card.uid, card])), [collection]);

  return (
    <section className="panel">
      <h2>
        {tr('Ma vitrine', 'My showcase')} <small>{tr(`· mes ${FAVORITES_SIZE} cartes préférées`, `· my ${FAVORITES_SIZE} favorite cards`)}</small>
      </h2>
      <p className="muted small">{tr('Elles s’affichent sur ton profil, que les autres joueurs peuvent voir avec ton pseudo.', 'They show on your profile, which other players can see with your username.')}</p>
      <div className="vitrine">
        {Array.from({ length: FAVORITES_SIZE }, (_, slot) => {
          const card = byUid.get(favorites[slot] ?? '');
          return card ? (
            <div key={slot} className="vitrine__slot">
              <Card card={card} size="sm" tilt onClick={() => openDetail({ card })} />
              <div className="vitrine__actions">
                <button type="button" className="btn btn--ghost btn--xs" onClick={() => setPicking(slot)}>
                  {tr('Changer', 'Change')}
                </button>
                <button type="button" className="btn btn--ghost btn--xs" onClick={() => setFavorite(slot, null)} aria-label={tr('Retirer de la vitrine', 'Remove from the showcase')}>
                  {tr('Retirer', 'Remove')}
                </button>
              </div>
            </div>
          ) : (
            <button key={slot} type="button" className="vitrine__empty" onClick={() => setPicking(slot)}>
              <span aria-hidden="true">+</span>
              {tr('Choisir une carte', 'Choose a card')}
            </button>
          );
        })}
      </div>
      {picking !== null && <Picker slot={picking} onClose={() => setPicking(null)} />}
    </section>
  );
}

/** Badges de collection : un par famille de l'album, gagné quand toutes ses espèces sont découvertes. */
function Badges() {
  const discovered = useGame((s) => s.discovered);
  const badges = useGame((s) => s.badges);
  // séries suivantes déjà sorties : un badge chacune
  const countries = releasedSeries().filter((def) => def.number > 1);
  const packsOpened = useGame((s) => s.stats.packsOpened);
  const earned = SPORT_ORDER.filter((sport) => badges[sport]).length + countries.filter((def) => badges[serieBadge(def.number)]).length + BOOSTER_MILESTONES.filter((m) => badges[m.badge]).length;
  return (
    <section className="panel" id="mes-badges">
      <h2>
        {tr('Mes badges', 'My badges')} <small>· {earned}/{SPORT_ORDER.length + countries.length + BOOSTER_MILESTONES.length}</small>
      </h2>
      <p className="muted small">
        {tr(
          'Découvre toutes les espèces d’une famille (les Icônes ne sont pas obligatoires) pour gagner son badge. Il est à toi pour toujours.',
          'Discover every species in a family (Icons are not required) to earn its badge. It is yours forever.',
        )}{' '}
        {tr('Ouvre 500, 1000 puis 2000 boosters pour leurs badges, avec un Pack Légende, un Pack Prime puis un Pack Icônes offerts.', 'Open 500, 1000 then 2000 boosters for their badges, with a free Legend Pack, Prime Pack and Icons Pack.')}
      </p>
      <div className="badges">
        {BOOSTER_MILESTONES.map((m) => {
          const earnedAt = badges[m.badge];
          return (
            <div key={m.badge} className={`badges__item${earnedAt ? ' is-earned' : ''}`}>
              <BoosterBadge count={m.count} tone={m.scene} earned={!!earnedAt} />
              <span className="badges__name">{tr(`${m.count} boosters`, `${m.count} boosters`)}</span>
              <span className="badges__state">
                {earnedAt
                  ? tr(`Obtenu le ${new Date(earnedAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}`, `Earned on ${new Date(earnedAt).toLocaleDateString('en-US', { day: 'numeric', month: 'long' })}`)
                  : tr(`${Math.min(packsOpened, m.count)}/${m.count} boosters`, `${Math.min(packsOpened, m.count)}/${m.count} boosters`)}
              </span>
            </div>
          );
        })}
        {countries.map((def) => {
          const earnedAt = badges[serieBadge(def.number)];
          const [owned, total] = serieProgress(discovered, def.number);
          return (
            <div key={def.number} className={`badges__item${earnedAt ? ' is-earned' : ''}`}>
              <SerieBadge number={def.number} name={def.local ?? def.name} earned={!!earnedAt} />
              <span className="badges__name">
                {tr('Série', 'Series')} {def.number}
              </span>
              <span className="badges__state">
                {earnedAt
                  ? tr(`Obtenu le ${new Date(earnedAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}`, `Earned on ${new Date(earnedAt).toLocaleDateString('en-US', { day: 'numeric', month: 'long' })}`)
                  : tr(`${owned}/${total} espèces`, `${owned}/${total} species`)}
              </span>
            </div>
          );
        })}
        {SPORT_ORDER.map((sport) => {
          const earnedAt = badges[sport];
          const [owned, total] = familyProgress(discovered, sport);
          return (
            <div key={sport} className={`badges__item${earnedAt ? ' is-earned' : ''}`}>
              <FamilyBadge sport={sport} earned={!!earnedAt} />
              <span className="badges__name">{SPORTS[sport].name}</span>
              <span className="badges__state">
                {earnedAt
                  ? tr(`Obtenu le ${new Date(earnedAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}`, `Earned on ${new Date(earnedAt).toLocaleDateString('en-US', { day: 'numeric', month: 'long' })}`)
                  : tr(`${owned}/${total} espèces`, `${owned}/${total} species`)}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}

/** Un ami : sa photo, son pseudo, sa vitrine (à déplier), et un défi en duel en direct. */
function FriendRow({ profile, onRemove }: { profile: PublicProfile; onRemove: () => void }) {
  const challengeLive = useLive((s) => s.challenge);
  const liveBusy = useLive((s) => s.busy);
  const [open, setOpen] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [trading, setTrading] = useState(false);
  const [visiting, setVisiting] = useState(false);
  const viewPlayer = useUi((s) => s.viewPlayer);
  const faces: CardFace[] = profile.favorites.filter((face) => ATHLETES_BY_ID[face?.athleteId]).slice(0, FAVORITES_SIZE);

  const look = profile.banner ? banniere(profile.banner) : null;

  return (
    <li className={`friend${look ? ' friend--banniere' : ''}`}>
      {look && <Landscape className="friend__banniere" scene={look.scene} seed={`profil ${look.id}`} maxWidth={2400} />}
      <div className="friend__head">
        <Avatar athleteId={profile.avatar} pseudo={profile.pseudo} className="avatar--player" />
        <div className="friend__who">
          <b>{profile.pseudo}</b>
          <span className="muted small">
            {tr(`${faces.length} carte${faces.length > 1 ? 's' : ''} dans sa vitrine`, `${faces.length} card${faces.length === 1 ? '' : 's'} in their showcase`)}
          </span>
        </div>
        <div className="friend__actions">
          {faces.length > 0 && (
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
              {open ? tr('Cacher', 'Hide') : tr('Sa vitrine', 'Showcase')}
            </button>
          )}
          {profile.reserve && (
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => setVisiting(true)} title={tr('Visiter sa réserve et lui envoyer des visiteurs', 'Visit their reserve and send them visitors')}>
              {tr('Sa réserve', 'Their reserve')}
            </button>
          )}
          {profile.collection && (
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => viewPlayer(profile.id)} title={tr('Parcourir toutes ses cartes', 'Browse all their cards')}>
              {tr('Sa collection', 'Their collection')}
            </button>
          )}
          <button type="button" className="btn btn--gold btn--sm" onClick={() => setTrading(true)} title={tr('Lui proposer une de tes cartes contre une des siennes, de même rareté', 'Offer one of your cards for one of theirs, of the same rarity')}>
            {tr('Échanger', 'Trade')}
          </button>
          <button
            type="button"
            className="btn btn--primary btn--sm"
            disabled={liveBusy}
            onClick={() => void challengeLive({ id: profile.id, pseudo: profile.pseudo })}
            title={tr('Il reçoit une notification ; s’il accepte, vous jouez le même duel en même temps, chacun avec son équipe', 'They get a notification; if they accept, you play the same duel at the same time, each with your own team')}
          >
            {tr('Duel en direct', 'Live duel')}
          </button>
          {confirmRemove ? (
            <button type="button" className="btn btn--danger btn--sm" onClick={onRemove}>
              {tr('Retirer ?', 'Remove?')}
            </button>
          ) : (
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => setConfirmRemove(true)} aria-label={tr(`Retirer ${profile.pseudo} de mes amis`, `Remove ${profile.pseudo} from my friends`)}>
              ×
            </button>
          )}
        </div>
      </div>
      {trading && <TradeModal friend={profile} onClose={() => setTrading(false)} />}
      {visiting && profile.reserve && <FriendReserveSheet profile={profile} onClose={() => setVisiting(false)} />}
      {open && faces.length > 0 && (
        <div className="vitrine vitrine--public">
          {faces.map((face, i) => (
            <Card key={i} card={face} size="sm" />
          ))}
        </div>
      )}
    </li>
  );
}

/** Demande d'ami reçue ou envoyée : le joueur et les boutons pour répondre ou annuler. */
function RequestRow({ profile, received, onAccept, onRemove }: { profile?: PublicProfile; received: boolean; onAccept: () => void; onRemove: () => void }) {
  const pseudo = profile?.pseudo ?? tr('Joueur', 'Player');
  return (
    <li className="friend">
      <div className="friend__head">
        <Avatar athleteId={profile?.avatar} pseudo={pseudo} className="avatar--player" />
        <div className="friend__who">
          <b>{pseudo}</b>
          <span className="muted small">{received ? tr('veut être ton ami', 'wants to be your friend') : tr('n’a pas encore répondu', 'has not answered yet')}</span>
        </div>
        <div className="friend__actions">
          {received ? (
            <>
              <button type="button" className="btn btn--primary btn--sm" onClick={onAccept}>
                {tr('Accepter', 'Accept')}
              </button>
              <button type="button" className="btn btn--ghost btn--sm" onClick={onRemove}>
                {tr('Refuser', 'Decline')}
              </button>
            </>
          ) : (
            <button type="button" className="btn btn--ghost btn--sm" onClick={onRemove}>
              {tr('Annuler', 'Cancel')}
            </button>
          )}
        </div>
      </div>
    </li>
  );
}

function Friends() {
  const session = useAccount((s) => s.session);
  const friendships = useAccount((s) => s.friendships);
  const profiles = useAccount((s) => s.friendProfiles);
  const error = useAccount((s) => s.friendsError);
  const refreshFriends = useAccount((s) => s.refreshFriends);
  const requestFriend = useAccount((s) => s.requestFriend);
  const acceptFriend = useAccount((s) => s.acceptFriend);
  const removeFriend = useAccount((s) => s.removeFriend);
  const [pseudo, setPseudo] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (session) void refreshFriends();
  }, [session, refreshFriends]);

  if (!session) {
    return (
      <section className="panel">
        <h2>{tr('Mes amis', 'My friends')}</h2>
        <p className="muted">{tr('Crée ton compte ou connecte-toi pour envoyer des demandes d’ami.', 'Create your account or log in to send friend requests.')}</p>
      </section>
    );
  }

  const me = session.userId;
  const other = (f: { fromId: string; toId: string }) => (f.fromId === me ? f.toId : f.fromId);
  const received = friendships.filter((f) => f.status === 'pending' && f.toId === me);
  const sent = friendships.filter((f) => f.status === 'pending' && f.fromId === me);
  const friends = friendships.filter((f) => f.status === 'accepted' && profiles[other(f)]);

  const add = async (event: FormEvent) => {
    event.preventDefault();
    const name = pseudo.trim();
    if (!name) return;
    setBusy(true);
    setMessage(null);
    const result = await requestFriend(name);
    setMessage(result);
    if (result.ok) setPseudo('');
    setBusy(false);
  };

  return (
    <section className="panel">
      <h2>
        {tr('Mes amis', 'My friends')} <small>· {friends.length}</small>
      </h2>
      <p className="muted small">
        {tr(
          'Envoie une demande d’ami avec un pseudo. Une fois acceptée, tu vois sa photo et sa vitrine, tu peux le défier en duel (en direct ou contre sa vitrine) et échanger des cartes avec lui.',
          'Send a friend request with a username. Once accepted, you see their photo and showcase, you can challenge them to a duel (live or against their showcase) and trade cards with them.',
        )}
      </p>
      <form className="search-player" onSubmit={add}>
        <label className="field field--grow">
          <span className="visually-hidden">{tr('Pseudo de l’ami', 'Friend’s username')}</span>
          <input value={pseudo} onChange={(e) => setPseudo(e.target.value)} placeholder={tr('Pseudo de ton ami', 'Your friend’s username')} autoCapitalize="none" spellCheck={false} maxLength={20} />
        </label>
        <button type="submit" className="btn btn--primary" disabled={busy}>
          {tr('Envoyer une demande', 'Send a request')}
        </button>
      </form>
      {message && <p className={message.ok ? 'muted' : 'account__error'}>{message.text}</p>}
      {error && <p className="account__error">{error}</p>}

      {received.length > 0 && (
        <>
          <h3 className="friends__title">{tr('Demandes reçues', 'Requests received')}</h3>
          <ul className="friends">
            {received.map((f) => (
              <RequestRow key={f.fromId} profile={profiles[f.fromId]} received onAccept={() => void acceptFriend(f.fromId)} onRemove={() => void removeFriend(f.fromId, f.toId)} />
            ))}
          </ul>
        </>
      )}

      {friends.length > 0 ? (
        <ul className="friends">
          {friends.map((f) => (
            <FriendRow key={other(f)} profile={profiles[other(f)]} onRemove={() => void removeFriend(f.fromId, f.toId)} />
          ))}
        </ul>
      ) : (
        <p className="muted">{tr('Pas encore d’amis : demande leur pseudo à tes copains !', 'No friends yet: ask your friends for their usernames!')}</p>
      )}

      {sent.length > 0 && (
        <>
          <h3 className="friends__title">{tr('Demandes envoyées', 'Requests sent')}</h3>
          <ul className="friends">
            {sent.map((f) => (
              <RequestRow key={f.toId} profile={profiles[f.toId]} received={false} onAccept={() => undefined} onRemove={() => void removeFriend(f.fromId, f.toId)} />
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

const GROUPES = (): Array<[BanniereGroupe, string, string]> => [
  ['jeu', tr('Les paysages du jeu', 'The game’s landscapes'), tr('Les affiches des écrans de l’accueil, de la collection, du marché…', 'The posters of the home, collection and market screens…')],
  ['duel', tr('Les décors de duel', 'The duel settings'), tr('Les terrains de la Ligue des naturalistes et des duels.', 'The grounds of the Naturalists’ League and the duels.')],
  ['habitat', tr('Les habitats', 'The habitats'), tr('Débloqués quand tu découvres la carte Habitat dans un booster.', 'Unlocked when you discover the Habitat card in a booster.')],
];

/** Choix de la bannière du profil : un des décors du jeu (les habitats, une fois leur carte découverte). */
function BannerPicker({ onClose }: { onClose: () => void }) {
  const discovered = useGame((s) => s.discovered);
  const current = banniere(useGame((s) => s.banner)).id;
  const setBanner = useGame((s) => s.setBanner);
  const session = useAccount((s) => s.session);
  const choices = useMemo(() => bannieresProposees(), []);
  const choose = (b: Banniere) => {
    setBanner(b.id === BANNIERE_DEFAUT ? '' : b.id);
    onClose();
  };

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-labelledby="banner-title" onClick={onClose}>
      <div className="modal__panel picker banner-picker" onClick={(event) => event.stopPropagation()}>
        <button type="button" className="modal__close" onClick={onClose} aria-label={tr('Fermer', 'Close')}>
          ×
        </button>
        <h2 id="banner-title">{tr('Choisis ta bannière', 'Choose your banner')}</h2>
        <p className="muted small">
          {tr('Le paysage derrière ta photo et ton pseudo.', 'The landscape behind your photo and username.')}
          {session ? tr(' Tes amis le voient aussi dans leur liste d’amis.', ' Your friends see it too in their friends list.') : ''}
        </p>
        {GROUPES().map(([groupe, title, hint]) => {
          const list = choices.filter((b) => b.groupe === groupe);
          const open = list.filter((b) => banniereLibre(b, discovered)).length;
          return (
            <section key={groupe} className="banner-picker__groupe">
              <h3>
                {title}
                {groupe === 'habitat' && (
                  <span className="muted small">
                    {' '}
                    · {open}/{list.length}
                  </span>
                )}
              </h3>
              <p className="muted small">{hint}</p>
              <div className="banner-grid">
                {list.map((b) => {
                  const free = banniereLibre(b, discovered);
                  return (
                    <button
                      key={b.id}
                      type="button"
                      className={`banner-choice${current === b.id ? ' is-active' : ''}${free ? '' : ' is-locked'}`}
                      disabled={!free}
                      onClick={() => choose(b)}
                      title={free ? b.name : tr(`${b.name} : découvre la carte Habitat pour la débloquer`, `${b.name}: discover the Habitat card to unlock it`)}
                    >
                      <Landscape className="banner-choice__art" scene={b.scene} seed={`profil ${b.id}`} maxWidth={420} />
                      <span className="banner-choice__name">
                        {free ? '' : '🔒 '}
                        {free ? b.name : '???'}
                      </span>
                      {current === b.id && <span className="banner-choice__check" aria-label={tr('Bannière actuelle', 'Current banner')}>✓</span>}
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}

/** Choix de la photo de profil : la photo d'un des animaux découverts. */
function AvatarPicker({ onClose }: { onClose: () => void }) {
  const discovered = useGame((s) => s.discovered);
  const avatar = useGame((s) => s.avatar);
  const pseudo = useAccount((s) => s.session?.pseudo);
  const setAvatar = useGame((s) => s.setAvatar);
  const [query, setQuery] = useState('');
  const choices = useMemo(() => {
    const q = normalize(query.trim());
    return Object.keys(discovered)
      .map((id) => ATHLETES_BY_ID[id])
      .filter((a) => a && photoCredit(a.id) && (!q || normalize(a.last).includes(q)))
      .sort((a, b) => a.last.localeCompare(b.last, locale()));
  }, [discovered, query]);
  const choose = (id: string) => {
    setAvatar(id);
    onClose();
  };

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-labelledby="avatar-title" onClick={onClose}>
      <div className="modal__panel picker" onClick={(event) => event.stopPropagation()}>
        <button type="button" className="modal__close" onClick={onClose} aria-label={tr('Fermer', 'Close')}>
          ×
        </button>
        <h2 id="avatar-title">{tr('Choisis ta photo de profil', 'Choose your profile photo')}</h2>
        <p className="muted small">{tr('Parmi les animaux que tu as découverts : plus ta collection grandit, plus tu as de choix.', 'From the animals you have discovered: the bigger your collection, the more choice you have.')}</p>
        <label className="field">
          <span className="visually-hidden">{tr('Chercher', 'Search')}</span>
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={tr('Chercher un animal…', 'Search for an animal…')} />
        </label>
        <div className="avatar-grid">
          <button type="button" className={avatar ? '' : 'is-active'} onClick={() => choose('')}>
            <Avatar pseudo={pseudo} />
            {tr('Mon initiale', 'My initial')}
          </button>
          {choices.map((a) => (
            <button key={a.id} type="button" className={avatar === a.id ? 'is-active' : ''} onClick={() => choose(a.id)}>
              <Avatar athleteId={a.id} pseudo={pseudo} />
              {a.last}
            </button>
          ))}
        </div>
        {!choices.length && <p className="muted">{tr('Ouvre des boosters pour découvrir des animaux : leurs photos apparaîtront ici.', 'Open boosters to discover animals: their photos will show up here.')}</p>}
      </div>
    </div>
  );
}

export function ProfileScreen() {
  const session = useAccount((s) => s.session);
  const discovered = useGame((s) => Object.keys(s.discovered).length);
  const cards = useGame((s) => s.collection.length);
  const packs = useGame((s) => s.stats.packsOpened);
  const enabled = accountsEnabled();
  const avatar = useGame((s) => s.avatar);
  const banner = banniere(useGame((s) => s.banner));
  const [picking, setPicking] = useState(false);
  const [pickingBanner, setPickingBanner] = useState(false);

  return (
    <div className="screen">
      <header className="screen__head screen__head--art profile-head">
        <Landscape className="screen__art" scene={banner.scene} seed={`profil ${banner.id}`} />
        <SaisonHead seed="profil" />
        <button type="button" className="profile-head__banner" onClick={() => setPickingBanner(true)} aria-label={tr('Changer ma bannière', 'Change my banner')}>
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinejoin="round" strokeLinecap="round">
            <rect x="3" y="5" width="18" height="14" rx="2.5" />
            <path d="M3 16l5-5 4 4 3-3 6 6" />
            <circle cx="16.5" cy="9" r="1.6" />
          </svg>
          <span className="profile-head__banner-label">{tr('Changer la bannière', 'Change the banner')}</span>
        </button>
        <div className="profile-id">
          <button type="button" className="profile-id__photo" onClick={() => setPicking(true)} aria-label={tr('Changer ma photo de profil', 'Change my profile photo')}>
            <Avatar athleteId={avatar} pseudo={session?.pseudo} className="avatar--big" />
            <span className="profile-id__edit" aria-hidden="true">
              ✎
            </span>
          </button>
          <div>
            <p className="eyebrow">{tr('Profil', 'Profile')}</p>
            <h1>{session ? session.pseudo : tr('Invité', 'Guest')}</h1>
            <p className="muted">
              {tr(
                `${num(discovered)} espèce${discovered > 1 ? 's' : ''} découverte${discovered > 1 ? 's' : ''} · ${num(cards)} carte${cards > 1 ? 's' : ''} · ${num(packs)} booster${packs > 1 ? 's' : ''} ouvert${packs > 1 ? 's' : ''}`,
                `${num(discovered)} species discovered · ${num(cards)} card${cards === 1 ? '' : 's'} · ${num(packs)} booster${packs === 1 ? '' : 's'} opened`,
              )}
            </p>
          </div>
        </div>
      </header>
      {picking && <AvatarPicker onClose={() => setPicking(false)} />}
      {pickingBanner && <BannerPicker onClose={() => setPickingBanner(false)} />}
      {enabled ? (
        session ? (
          <AccountStatus />
        ) : (
          <AccountForm />
        )
      ) : (
        <section className="panel">
          <h2>{tr('Comptes : bientôt', 'Accounts: coming soon')}</h2>
          <p className="muted">{tr('Les comptes arrivent très vite. En attendant, ta partie est gardée dans ce navigateur.', 'Accounts are coming very soon. In the meantime, your game is kept in this browser.')}</p>
        </section>
      )}
      <Showcase />
      <Badges />
      {enabled && <Friends />}
      {enabled && <TradesPanel />}
      <AnimationsPanel />
    </div>
  );
}

const FLUIDITE = (): Array<[Fluidite, string]> => [
  ['leger', tr('Légères', 'Light')],
  ['complet', tr('Complètes', 'Full')],
  ['auto', tr('Automatique', 'Automatic')],
];

/** Réglage des animations : allégées sur un téléphone lent (détecté tout seul en automatique). */
function AnimationsPanel() {
  const { lite, choice } = useFluidite();
  const state =
    choice === 'auto'
      ? lite
        ? tr('Allégées : ton appareil a l’air un peu lent, le jeu reste fluide.', 'Light: your device seems a little slow, the game stays smooth.')
        : tr('Complètes : ton appareil suit sans problème.', 'Full: your device keeps up with no problem.')
      : lite
        ? tr('Allégées : moins d’effets, un jeu plus fluide. Choisis « Complètes » pour tous les effets.', 'Light: fewer effects, a smoother game. Choose “Full” for every effect.')
        : tr('Complètes : tous les effets.', 'Full: every effect.');
  return (
    <section className="panel">
      <h2>Animations</h2>
      <p className="muted small">{state}</p>
      <div className="btn-row" role="radiogroup" aria-label={tr('Animations', 'Animations')}>
        {FLUIDITE().map(([id, label]) => (
          <button key={id} type="button" role="radio" aria-checked={choice === id} className={`btn btn--sm ${choice === id ? 'btn--primary' : 'btn--ghost'}`} onClick={() => setFluidite(id)}>
            {label}
          </button>
        ))}
      </div>
    </section>
  );
}
