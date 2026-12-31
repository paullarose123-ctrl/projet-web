import { earlyAccess } from './engine/series';
import { useEffect, useRef, type ReactNode } from 'react';
import { useGame, MAX_FREE_PACKS, reserveRateOf } from './store/game';
import { useUi, type Tab } from './store/ui';
import { useNow, formatDuration } from './hooks/useNow';
import { Balles } from './components/Balles';
import { Logo, LogoMark } from './components/Logo';
import { setMuted, sfx } from './audio/sfx';
import { setMusicEnabled, startMusic } from './audio/music';
import { HomeScreen } from './screens/Home';
import { CollectionScreen } from './screens/Collection';
import { MarketScreen } from './screens/Market';
import { MatchScreen } from './screens/Match';
import { ShopScreen } from './screens/Shop';
import { ProfileScreen } from './screens/Profile';
import { ReserveScreen } from './screens/Reserve';
import { billetterieFull, reserveEnabled } from './engine/reserve';
import { useAccount } from './store/account';
import { Avatar } from './components/Avatar';
import { PackOpening } from './overlays/PackOpening';
import { CardDetail } from './overlays/CardDetail';
import { Toasts } from './components/Toasts';
import { Fireflies } from './components/Fireflies';
import { CalaveraMark, PumpkinMark, SaisonFlyover, SaisonGarland, SaisonNight, useFond, useSeason } from './components/Saison';
import { MiniPack } from './components/MiniPack';
import { Juice } from './components/Juice';
import { useOnline } from './store/online';
import { useTrades } from './store/trades';
import { startPresence } from './store/presence';
import { startLive } from './store/live';
import { LiveLayer } from './components/LiveDuel';
import { OnlinePlayers } from './components/OnlinePlayers';
import { NowPlaying } from './components/NowPlaying';
import { accountsEnabled } from './account/supabase';
import { Landscape } from './components/PackScene';
import { Lumiere } from './components/Lumiere';
import { fondScene, SITE_SCENE_HALLOWEEN, SITE_SCENE_MUERTOS, SITE_SCENE_NOEL } from './art/scenes';
import { Snowfall } from './components/Snowfall';
import { LangButton } from './components/LangButton';
import { tr, useLang } from './i18n';

// les libellés passent par des getters : ils se relisent dans la langue du joueur à chaque rendu
const NAV: Array<{ id: Tab; readonly label: string; icon: ReactNode }> = [
  {
    id: 'boosters',
    label: 'Boosters',
    icon: <path d="M7,3 H17 L18,5 V19 L17,21 H7 L6,19 V5 Z M9,9 H15 M9,13 H15" />,
  },
  {
    id: 'collection',
    label: 'Collection',
    icon: <path d="M8,4 H18 A1,1 0 0 1 19,5 V17 M5,7 H15 A1,1 0 0 1 16,8 V20 A1,1 0 0 1 15,21 H5 A1,1 0 0 1 4,20 V8 A1,1 0 0 1 5,7 Z" />,
  },
  {
    id: 'reserve',
    get label() {
      return tr('Réserve', 'Reserve');
    },
    // le panneau en bois à l'entrée d'une réserve
    icon: <path d="M12,21 V3.5 M5,6 H16.5 L19,8.5 L16.5,11 H5 Z M19,13.5 H8 L5.5,16 L8,18.5 H19 Z" />,
  },
  {
    id: 'mercato',
    get label() {
      return tr('Marché', 'Market');
    },
    icon: <path d="M4,8 H18 M14,4 L18,8 L14,12 M20,16 H6 M10,12 L6,16 L10,20" />,
  },
  {
    id: 'matchs',
    label: 'Duel',
    icon: <path d="M8,4 H16 V9 A4,4 0 0 1 8,9 Z M8,6 H5 A3,3 0 0 0 8,11 M16,6 H19 A3,3 0 0 1 16,11 M12,13 V17 M8,20 H16 M9,17 H15 V20 H9 Z" />,
  },
  {
    id: 'boutique',
    get label() {
      return tr('Boutique', 'Shop');
    },
    icon: <path d="M5,8 H19 L18,20 H6 Z M9,8 V6 A3,3 0 0 1 15,6 V8" />,
  },
];

function Topbar() {
  const balles = useGame((s) => s.balles);
  const freePacks = useGame((s) => s.freePacks);
  const nextFreePackAt = useGame((s) => s.nextFreePackAt);
  const muted = useGame((s) => s.muted);
  const toggleMute = useGame((s) => s.toggleMute);
  const musicOff = useGame((s) => s.musicOff);
  const toggleMusic = useGame((s) => s.toggleMusic);
  const setTab = useUi((s) => s.setTab);
  const tab = useUi((s) => s.tab);
  const pseudo = useAccount((s) => s.session?.pseudo);
  const pseudoId = useAccount((s) => s.session?.userId);
  const syncError = useAccount((s) => s.status === 'error');
  const avatar = useGame((s) => s.avatar);
  const season = useSeason();
  // demandes d'ami en attente de réponse
  const friendRequests = useAccount((s) => (s.session ? s.friendships.filter((f) => f.status === 'pending' && f.toId === s.session!.userId).length : 0));
  // et propositions d'échange reçues
  const tradeRequests = useTrades((s) => s.trades.filter((t) => t.status === 'pending' && t.toId === pseudoId).length);
  const requests = friendRequests + tradeRequests;
  const now = useNow(1000);
  const full = freePacks >= MAX_FREE_PACKS;

  return (
    <header className="topbar">
      <button type="button" className="brand" onClick={() => setTab('boosters')} aria-label={tr('AnimalCards, retour aux boosters', 'AnimalCards, back to boosters')}>
        <Logo className="brand__logo" withPaw />
        {/* sur téléphone, la feuille du logo devient une citrouille pendant Halloween, une calavera pendant le Jour des
            morts ; à Noël, le vrai logo reste */}
        {season === 'halloween' ? (
          <PumpkinMark className="brand__mark" />
        ) : season === 'muertos' ? (
          <CalaveraMark className="brand__mark" />
        ) : (
          <LogoMark className="brand__mark" />
        )}
      </button>
      <SaisonGarland />
      <div className="topbar__right">
        <OnlinePlayers compact className="chip" />
        <button type="button" className="chip chip--packs" onClick={() => setTab('boosters')} title={tr('Boosters gratuits disponibles', 'Free boosters available')}>
          <span className={`chip__pack${freePacks > 0 ? ' is-ready' : ''}`}>
            <MiniPack />
          </span>
          <b>{freePacks}</b>
          <span className="chip__timer">{full ? tr('plein', 'full') : formatDuration(nextFreePackAt - now)}</span>
        </button>
        <Balles value={balles} className="chip chip--balles" compact />
        <button
          type="button"
          className={`icon-btn${musicOff || muted ? ' is-off' : ''}`}
          onClick={toggleMusic}
          disabled={muted}
          aria-label={musicOff ? tr('Activer la musique', 'Turn music on') : tr('Couper la musique', 'Turn music off')}
          aria-pressed={!musicOff}
          title={muted ? tr('Le son est coupé', 'Sound is off') : musicOff ? tr('Activer la musique', 'Turn music on') : tr('Couper la musique', 'Turn music off')}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M9,18 V6 L19,4 V16" />
            <circle cx={6.5} cy={18} r={2.5} />
            <circle cx={16.5} cy={16} r={2.5} />
            {(musicOff || muted) && <path d="M3,3 L21,21" />}
          </svg>
        </button>
        <button
          type="button"
          className="icon-btn"
          onClick={() => {
            toggleMute();
            if (muted) {
              setMuted(false);
              sfx.click();
            }
          }}
          aria-label={muted ? tr('Activer le son', 'Turn sound on') : tr('Couper le son', 'Turn sound off')}
          aria-pressed={!muted}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4,9 H8 L13,5 V19 L8,15 H4 Z" />
            {muted ? <path d="M17,9 L22,14 M22,9 L17,14" /> : <path d="M16.5,8.5 A5,5 0 0 1 16.5,15.5 M19,6 A8.5,8.5 0 0 1 19,18" />}
          </svg>
        </button>
        <LangButton />
        {/* le compte, ce qu’il y a de plus important dans la barre : tout à droite */}
        <button
          type="button"
          className={`chip chip--profile${tab === 'profil' ? ' is-active' : ''}${pseudo ? '' : ' is-guest'}`}
          onClick={() => setTab('profil')}
          aria-label={
            pseudo
              ? tr(
                  `Profil de ${pseudo}${requests ? `, ${requests} demande${requests > 1 ? 's' : ''} en attente` : ''}`,
                  `${pseudo}'s profile${requests ? `, ${requests} pending request${requests > 1 ? 's' : ''}` : ''}`,
                )
              : tr('Profil : crée ton compte', 'Profile: create your account')
          }
          title={
            syncError
              ? tr('La dernière sauvegarde n’est pas partie', 'The last save did not go through')
              : pseudo
                ? tr(`Profil de ${pseudo}`, `${pseudo}'s profile`)
                : tr('Crée ton compte pour sauvegarder ta progression', 'Create your account to save your progress')
          }
        >
          <Avatar athleteId={avatar} pseudo={pseudo} />
          <span className="chip__pseudo">{pseudo ?? tr('Profil', 'Profile')}</span>
          {syncError && <i className="chip__alert" aria-hidden="true" />}
          {requests > 0 && (
            <i className="badge chip__badge" title={tr(`${requests} demande${requests > 1 ? 's' : ''} en attente`, `${requests} pending request${requests > 1 ? 's' : ''}`)}>
              {requests}
            </i>
          )}
        </button>
      </div>
    </header>
  );
}

function BottomNav() {
  const tab = useUi((s) => s.tab);
  const setTab = useUi((s) => s.setTab);
  const freePacks = useGame((s) => s.freePacks);
  const activeSales = useGame((s) => s.market.myListings.filter((l) => l.status !== 'active').length);
  const items = NAV.filter((item) => item.id !== 'reserve' || reserveEnabled());
  // la réserve appelle le joueur : rien d'installé alors qu'il a des cartes, ou billetterie pleine
  const reserveAlert = useGame((s) => {
    const rate = reserveRateOf(s);
    return rate === 0 ? s.collection.length > 0 : billetterieFull(s.reserve, rate, Date.now());
  });
  return (
    <nav className="bottomnav" aria-label={tr('Navigation principale', 'Main navigation')} style={{ gridTemplateColumns: `repeat(${items.length}, 1fr)` }}>
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          className={`bottomnav__item${tab === item.id ? ' is-active' : ''}`}
          onClick={() => {
            sfx.click();
            setTab(item.id);
          }}
          aria-current={tab === item.id ? 'page' : undefined}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            {item.icon}
          </svg>
          <span>{item.label}</span>
          {item.id === 'boosters' && freePacks > 0 && <i className="badge">{freePacks}</i>}
          {item.id === 'reserve' && reserveAlert && <i className="badge">!</i>}
          {item.id === 'mercato' && activeSales > 0 && <i className="badge badge--good">{activeSales}</i>}
        </button>
      ))}
    </nav>
  );
}

/** ordre des écrans de gauche à droite, pour faire pivoter la transition dans le bon sens */
const ORDER: Tab[] = ['boosters', 'collection', 'reserve', 'mercato', 'matchs', 'boutique', 'profil'];

export function App() {
  const tab = useUi((s) => s.tab);
  const previousTab = useRef(tab);
  const direction = ORDER.indexOf(tab) >= ORDER.indexOf(previousTab.current) ? 'next' : 'prev';
  useEffect(() => {
    previousTab.current = tab;
  }, [tab]);
  const tick = useGame((s) => s.tick);
  const muted = useGame((s) => s.muted);
  const musicOff = useGame((s) => s.musicOff);
  // couleurs du jeu : celles du Jour des morts (rose, turquoise, nuit indigo), sauf à Halloween (orange) et à Noël
  // (nuit bleue, rouge et or) qui ont les leurs, avec leurs décors de fête (voir components/Saison.tsx)
  const season = useSeason();
  // après l'hiver, hors des fêtes : le nouveau fond du jeu
  const fondValue = useFond();
  const fond = season ? null : fondValue;
  const lang = useLang((s) => s.lang);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  useEffect(() => {
    const root = document.documentElement.classList;
    root.toggle('saison-fete', true);
    root.toggle('saison-halloween', season === 'halloween');
    root.toggle('saison-noel', season === 'noel');
    // (l'ancien décor rose et turquoise reste jusqu'à la fin de l'hiver, puis le nouveau fond prend sa place)
    root.toggle('saison-muertos', !season && !fond);
    root.toggle('fond-nouveau', !!fond);
    root.toggle('fond-heure-doree', fond === 'heure-doree');
    root.toggle('fond-sous-bois', fond === 'sous-bois');
    root.toggle('fond-aube', fond === 'aube');
  }, [season, fond]);

  useEffect(() => {
    setMuted(muted);
  }, [muted]);

  // musique de fond : démarre au premier geste du joueur, se coupe avec le son, le bouton musique
  // ou quand l'onglet est caché
  useEffect(() => {
    const sync = () => setMusicEnabled(!muted && !musicOff && document.visibilityState === 'visible');
    sync();
    const onFirstGesture = () => {
      startMusic();
      sync();
      window.removeEventListener('pointerdown', onFirstGesture);
      window.removeEventListener('keydown', onFirstGesture);
    };
    window.addEventListener('pointerdown', onFirstGesture);
    window.addEventListener('keydown', onFirstGesture);
    document.addEventListener('visibilitychange', sync);
    return () => {
      window.removeEventListener('pointerdown', onFirstGesture);
      window.removeEventListener('keydown', onFirstGesture);
      document.removeEventListener('visibilitychange', sync);
    };
  }, [muted, musicOff]);

  // marché en ligne : annonces des joueurs et règlement des ventes (souvent sur l'écran du marché,
  // de temps en temps ailleurs pour prévenir le vendeur dès qu'une carte part)
  const userId = useAccount((s) => s.session?.userId);
  useEffect(() => {
    if (!accountsEnabled()) return;
    if (!userId) useOnline.setState({ mine: [], history: [] });
    const sync = () => {
      if (document.visibilityState !== 'visible') return;
      void useOnline.getState().sync();
      void useTrades.getState().sync();
    };
    sync();
    const id = window.setInterval(sync, tab === 'mercato' || tab === 'profil' ? 15_000 : 60_000);
    document.addEventListener('visibilitychange', sync);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', sync);
    };
  }, [userId, tab]);

  // joueurs en ligne : un signal anonyme par minute tant que le jeu est affiché (avec ou sans compte)
  useEffect(() => startPresence(), []);

  // duels en direct entre amis : invitations reçues et duel en cours (seulement avec un compte)
  useEffect(() => {
    if (!accountsEnabled() || !userId) return;
    return startLive();
  }, [userId]);

  // le marché et les boosters avancent en temps réel (et rattrapent le temps passé hors du jeu)
  useEffect(() => {
    tick();
    const id = window.setInterval(() => tick(), 4000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') tick();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [tick]);

  return (
    // la clé de langue redessine tout le jeu quand le joueur change de langue (voir i18n.ts)
    <div className="app" key={lang}>
      {/* fond de page : un sous-bois sous les étoiles (sous la lune de chaque fête en saison ; enneigé à Noël), fixe
          derrière le contenu */}
      <Landscape
        className="backdrop"
        scene={
          season === 'halloween' ? SITE_SCENE_HALLOWEEN : season === 'noel' ? SITE_SCENE_NOEL : fond ? fondScene(fond, earlyAccess()) : SITE_SCENE_MUERTOS
        }
        seed="sous-bois"
        maxWidth={600}
      />
      {/* la lumière du fond : halo du soleil, rayons, brume et étalonnage (voir components/Lumiere.tsx) */}
      <Lumiere className="lumiere--site" fixe />
      {/* à Noël, la neige tombe à la place des lucioles */}
      {season === 'noel' ? <Snowfall /> : <Fireflies />}
      <SaisonNight />
      <Topbar />
      <main className="content" id="contenu">
        {/* chaque écran arrive en pivotant en 3D, du côté de l'onglet choisi */}
        <div key={tab} className={`view view--${direction}`}>
          {tab === 'boosters' && <HomeScreen />}
          {tab === 'collection' && <CollectionScreen />}
          {tab === 'reserve' && reserveEnabled() && <ReserveScreen />}
          {tab === 'mercato' && <MarketScreen />}
          {tab === 'matchs' && <MatchScreen />}
          {tab === 'boutique' && <ShopScreen />}
          {tab === 'profil' && <ProfileScreen />}
        </div>
      </main>
      <SaisonFlyover />
      {season === 'noel' && <Snowfall front />}
      <BottomNav />
      <CardDetail />
      <PackOpening />
      <NowPlaying />
      <LiveLayer />
      <Toasts />
      <Juice />
    </div>
  );
}
