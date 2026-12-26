import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { packById, useGame } from '../store/game';
import { ATHLETES_BY_ID } from '../data/athletes';
import { milieuLabel } from '../data/milieux';
import {
  ENCLOS,
  ENCLOS_BY_ID,
  MAX_PLACES,
  BILLETTERIE_STEPS,
  EXPEDITIONS,
  GIFT_VISITORS,
  EXPEDITIONS_BY_ID,
  LEVEL_REWARDS,
  MAX_EXPEDITIONS,
  billetterie,
  billetterieFull,
  billetterieHours,
  busyUids,
  canExplore,
  canLiveIn,
  cardVisitors,
  enclosFor,
  enclosVisitors,
  expeditionCredits,
  expeditionEnd,
  levelOf,
  placePrice,
  requestProgress,
  requestText,
  reserveRate,
  reservedUids,
  type EnclosId,
  type ExpeditionDef,
  type ReserveSnapshot,
} from '../engine/reserve';
import { dayKey } from '../engine/daily';
import type { PackDef } from '../engine/packs';
import { PackArt } from '../components/PackArt';
import { accountsEnabled, type PublicProfile } from '../account/supabase';
import { Avatar } from '../components/Avatar';
import { useUi } from '../store/ui';
import { claimGifts, giftVisitors, giftedToday } from '../account/reserve';
import { freshSession, useAccount } from '../store/account';
import type { CardFace, OwnedCard } from '../engine/types';
import { currentFace } from '../engine/cards';
import { SCENE_H, SCENE_W, ZONE_BOX, drawScene, type SceneModel } from '../art/reserve-scene';
import { blit, spriteForAthlete, type Sprite } from '../art/reserve-sprites';
import { TRAIL_H, TRAIL_W, drawTrail } from '../art/expedition-scene';
import { BallIcon } from '../components/Balles';
import { Card } from '../components/Card';
import { useNow } from '../hooks/useNow';
import { sfx } from '../audio/sfx';
import '../styles/reserve.css';
import { locale, num, tr } from '../i18n';

// Ma Réserve : le plan du parc en pixel art, la billetterie à récolter et, en touchant un enclos, la fenêtre pour y
// installer ses animaux, les retirer ou agrandir l'enclos. Les règles sont dans engine/reserve.ts.

const pct = (v: number, of: number) => `${(v / of) * 100}%`;

/** Écran d'ordinateur (ou de tablette à l'horizontale) ? */
function useWide(): boolean {
  const query = '(min-width: 900px)';
  const [wide, setWide] = useState(() => window.matchMedia?.(query).matches ?? false);
  useEffect(() => {
    const list = window.matchMedia?.(query);
    if (!list) return;
    const on = () => setWide(list.matches);
    list.addEventListener('change', on);
    return () => list.removeEventListener('change', on);
  }, []);
  return wide;
}

/** Le plan de la réserve. Avec `visit` (réserve d'un ami), seuls les enclos ouverts se touchent, pour voir leurs cartes. */
function Scene({ model, onOpen, visit }: { model: SceneModel; onOpen?: (id: EnclosId) => void; visit?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const latest = useRef(model);
  latest.current = model;
  useEffect(() => {
    const c = ref.current!.getContext('2d')!;
    let frame = 0;
    const start = performance.now();
    const loop = (now: number) => {
      drawScene(c, (now - start) / 1000, latest.current);
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, []);
  return (
    <div className="rsv-scene" style={{ aspectRatio: `${SCENE_W} / ${SCENE_H}` }}>
      <canvas ref={ref} width={SCENE_W} height={SCENE_H} aria-hidden="true" />
      {ENCLOS.map((e) => {
        const [x0, y0, x1, y1] = ZONE_BOX[e.id];
        const open = model.open.has(e.id);
        const active = !!onOpen && (open || !visit);
        return (
          <button
            key={e.id}
            type="button"
            disabled={!active}
            className={`rsv-zone${open ? '' : ' is-locked'}${x0 > SCENE_W / 2 ? ' is-right' : ''}${active ? '' : ' is-view'}`}
            style={{ left: pct(x0, SCENE_W), top: pct(y0, SCENE_H), width: pct(x1 - x0 + 1, SCENE_W), height: pct(y1 - y0 + 1, SCENE_H) }}
            onClick={() => {
              if (!onOpen || !active) return;
              sfx.rustle();
              onOpen(e.id);
            }}
            aria-label={open ? tr(`Enclos ${e.name}`, `${e.name} enclosure`) : tr(`${e.name}, à débloquer`, `${e.name}, to unlock`)}
          >
            {open ? (
              <span className="rsv-zone__name">
                {e.name} <b>{(model.animals[e.id] ?? []).length}</b>
              </span>
            ) : onOpen && !visit ? (
              <span className="rsv-zone__lock">
                <b>{e.name}</b>
                <span>
                  <BallIcon /> {num(e.price)}
                </span>
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

/** Petit sprite d'un animal, pour les listes. */
function Mini({ sprite }: { sprite: Sprite }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const w = Math.max(...sprite.rows.map((r) => r.length)) + 2;
  const h = sprite.rows.length + 2;
  useEffect(() => {
    const c = ref.current!.getContext('2d')!;
    c.clearRect(0, 0, w, h);
    blit(c, sprite, 1, 1);
  }, [sprite, w, h]);
  return (
    <span className="rsv-mini">
      <canvas ref={ref} width={w} height={h} style={{ width: w * 2.5, height: h * 2.5 }} />
    </span>
  );
}

function name(card: OwnedCard): string {
  const a = ATHLETES_BY_ID[card.athleteId];
  return `${a.first} ${a.last}`.trim();
}

function EnclosSheet({ id, onClose }: { id: EnclosId; onClose: () => void }) {
  const def = ENCLOS_BY_ID[id];
  const reserve = useGame((s) => s.reserve);
  const collection = useGame((s) => s.collection);
  const balles = useGame((s) => s.balles);
  const install = useGame((s) => s.reserveInstall);
  const remove = useGame((s) => s.reserveRemove);
  const buyPlace = useGame((s) => s.reserveBuyPlace);
  const unlock = useGame((s) => s.reserveUnlock);
  const toast = useGame((s) => s.toast);
  const enclos = reserve.enclos[id];
  const byUid = useMemo(() => new Map(collection.map((c) => [c.uid, c])), [collection]);
  const installed = (enclos?.uids ?? []).map((uid) => byUid.get(uid)).filter((c): c is OwnedCard => !!c);
  const gains = enclosVisitors(installed);
  const total = gains.reduce((a, b) => a + b, 0);
  const full = !!enclos && installed.length >= enclos.places;
  const size = useWide() ? 'sm' : 'xs';

  // les espèces qui peuvent venir : la meilleure carte de chacune, celles déjà dans la réserve mises à part
  const candidates = useMemo(() => {
    const inReserve = new Set([...reservedUids(reserve)].map((uid) => byUid.get(uid)?.athleteId));
    const away = busyUids(reserve);
    const best = new Map<string, OwnedCard>();
    for (const card of collection) {
      const athlete = ATHLETES_BY_ID[card.athleteId];
      if (!athlete || inReserve.has(card.athleteId) || away.has(card.uid) || !canLiveIn(athlete, id)) continue;
      const current = best.get(card.athleteId);
      if (!current || cardVisitors(card) > cardVisitors(current)) best.set(card.athleteId, card);
    }
    return [...best.values()].sort((a, b) => cardVisitors(b) - cardVisitors(a) || name(a).localeCompare(name(b), 'fr'));
  }, [collection, reserve, byUid, id]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  // rendue au niveau de la page : l'écran pivote en 3D, ce qui piégerait une fenêtre fixe sous le menu
  return createPortal(
    <div className="rsv-sheet-backdrop" onClick={onClose}>
      <div className="rsv-sheet" role="dialog" aria-label={tr(`Enclos ${def.name}`, `${def.name} enclosure`)} onClick={(e) => e.stopPropagation()}>
        <header className="rsv-sheet__head">
          <div>
            <p className="eyebrow">{def.milieux.map(milieuLabel).join(' · ')}</p>
            <h2>{def.name}</h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={tr('Fermer', 'Close')}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6,6 L18,18 M18,6 L6,18" />
            </svg>
          </button>
        </header>

        {!enclos ? (
          <div className="rsv-sheet__locked">
            <p className="muted">
              {tr(
                `Ouvre cet enclos pour y accueillir les animaux de ces milieux. Tu as ${candidates.length} espèce${candidates.length > 1 ? 's' : ''} qui pourrai${candidates.length > 1 ? 'ent' : 't'} y vivre.`,
                `Open this enclosure to welcome the animals of these habitats. You have ${candidates.length} species that could live here.`,
              )}
            </p>
            <button
              type="button"
              className="btn btn--gold"
              disabled={balles < def.price}
              onClick={() => {
                if (unlock(id)) {
                  sfx.gate();
                  toast('success', tr(`${def.name} : l’enclos est ouvert !`, `${def.name}: the enclosure is open!`));
                }
              }}
            >
              {tr('Débloquer', 'Unlock')} · <BallIcon /> {num(def.price)}
            </button>
          </div>
        ) : (
          <>
            <p className="rsv-sheet__stats">
              <span>
                <b>
                  {installed.length}/{enclos.places}
                </b>{' '}
                {tr('places', 'spots')}
              </span>
              <span>
                <b>{total}</b>
                {tr(' visiteurs/h', ' visitors/h')}
              </span>
              {enclos.places < MAX_PLACES && (
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  disabled={balles < placePrice(enclos.places)}
                  onClick={() => {
                    if (buyPlace(id)) {
                      sfx.hammer();
                      toast('info', tr(`${def.name} : une place de plus.`, `${def.name}: one more spot.`));
                    }
                  }}
                >
                  {tr('Agrandir', 'Expand')} · <BallIcon /> {num(placePrice(enclos.places))}
                </button>
              )}
            </p>

            {installed.length > 0 && (
              <div className="rsv-cards">
                {installed.map((card, i) => (
                  <div key={card.uid} className="rsv-card">
                    <Card card={card} size={size} />
                    <span className="rsv-card__gain">
                      +{gains[i]}
                      {tr(' visiteurs/h', ' visitors/h')}
                    </span>
                    <button type="button" className="btn btn--ghost btn--sm" onClick={() => {
                        remove(card.uid);
                        sfx.goodbye();
                      }}
                    >
                      {tr('Retirer', 'Remove')}
                    </button>
                  </div>
                ))}
              </div>
            )}

            <h3 className="rsv-sheet__title">{full ? tr('Enclos complet : agrandis-le pour en accueillir d’autres', 'Enclosure full: expand it to welcome more') : tr('Choisis une carte à installer', 'Choose a card to place')}</h3>
            {candidates.length === 0 ? (
              <p className="muted small">{tr('Aucune autre carte de ta collection ne peut vivre ici. Ouvre des boosters pour en trouver !', 'No other card in your collection can live here. Open boosters to find some!')}</p>
            ) : (
              <div className="rsv-cards">
                {candidates.map((card) => {
                  const add = () => {
                    if (!full && install(id, card.uid)) sfx.welcome(ATHLETES_BY_ID[card.athleteId]?.sport);
                  };
                  return (
                    <div key={card.uid} className={`rsv-card${full ? ' is-full' : ''}`}>
                      <Card card={card} size={size} onClick={full ? undefined : add} />
                      <span className="rsv-card__gain">
                        +{cardVisitors(card)}
                        {tr(' visiteurs/h', ' visitors/h')}
                      </span>
                      <button type="button" className="btn btn--primary btn--sm" disabled={full} onClick={add}>
                        {tr('Installer', 'Place')}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
            <p className="muted small">
              {tr(
                'Une carte installée ne peut plus être vendue ni échangée tant qu’elle est dans la réserve. Trois animaux d’une même famille dans un enclos : +20 % de visiteurs.',
                'A placed card can no longer be sold or traded while it is in the reserve. Three animals of the same family in an enclosure: +20% visitors.',
              )}
            </p>
          </>
        )}
      </div>
    </div>,
    document.body,
  );
}

/** Temps restant, en heures et minutes. */
function remaining(ms: number): string {
  const min = Math.max(0, Math.ceil(ms / 60_000));
  const h = Math.floor(min / 60);
  return h ? `${h} h ${String(min % 60).padStart(2, '0')}` : `${min} min`;
}

/** Les trois demandes des visiteurs du jour. */
function RequestsPanel({ now }: { now: number }) {
  const reserve = useGame((s) => s.reserve);
  const collection = useGame((s) => s.collection);
  const refresh = useGame((s) => s.reserveRefreshRequests);
  const claim = useGame((s) => s.reserveClaimRequest);
  const day = dayKey(now);
  useEffect(() => refresh(), [day, refresh]);
  const byUid = useMemo(() => new Map(collection.map((c) => [c.uid, c])), [collection]);
  const requests = reserve.requests?.day === day ? reserve.requests : null;
  return (
    <section className="rsv-panel rsv-requests" aria-label={tr('Demandes des visiteurs', 'Visitor requests')}>
      <h2>{tr('Demandes du jour', 'Today’s requests')}</h2>
      {!requests || requests.list.length === 0 ? (
        <p className="muted small">{tr('Installe tes premiers animaux : les visiteurs auront bientôt des demandes.', 'Place your first animals: visitors will soon have requests.')}</p>
      ) : (
        <ul>
          {requests.list.map((r, i) => {
            const done = requests.done.includes(i);
            const { have, need } = requestProgress(r, reserve, (uid) => byUid.get(uid));
            const ok = have >= need;
            return (
              <li key={i} className={`rsv-request${done ? ' is-done' : ok ? ' is-ready' : ''}`}>
                <p>{requestText(r)}</p>
                <div className="rsv-request__foot">
                  <span className="rsv-request__bar" aria-label={tr(`${Math.min(have, need)} sur ${need}`, `${Math.min(have, need)} of ${need}`)}>
                    <i style={{ width: `${Math.min(1, have / need) * 100}%` }} />
                  </span>
                  <small>
                    {Math.min(have, need)}/{need}
                  </small>
                  {done ? (
                    <span className="rsv-request__done">{tr('✓ Fait', '✓ Done')}</span>
                  ) : (
                    <button
                      type="button"
                      className="btn btn--gold btn--sm"
                      disabled={!ok}
                      onClick={() => {
                        if (claim(i)) sfx.register();
                      }}
                    >
                      <BallIcon /> +{num(r.reward)}
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <p className="muted small">{tr('De nouvelles demandes arrivent chaque jour à minuit.', 'New requests arrive every day at midnight.')}</p>
    </section>
  );
}

/** Fenêtre pour envoyer un animal en expédition : la destination, puis l'animal. */
function ExpeditionSheet({ onClose }: { onClose: () => void }) {
  const reserve = useGame((s) => s.reserve);
  const collection = useGame((s) => s.collection);
  const send = useGame((s) => s.reserveSendExpedition);
  const toast = useGame((s) => s.toast);
  const [kind, setKind] = useState<ExpeditionDef['id']>('exploration');
  const size = useWide() ? 'sm' : 'xs';
  const candidates = useMemo(() => {
    const busy = busyUids(reserve);
    const best = new Map<string, OwnedCard>();
    for (const card of collection) {
      if (busy.has(card.uid) || !canExplore(ATHLETES_BY_ID[card.athleteId])) continue;
      const current = best.get(card.athleteId);
      if (!current || cardVisitors(card) > cardVisitors(current)) best.set(card.athleteId, card);
    }
    return [...best.values()].sort((a, b) => cardVisitors(b) - cardVisitors(a) || name(a).localeCompare(name(b), 'fr'));
  }, [collection, reserve]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  const def = EXPEDITIONS_BY_ID[kind];
  return createPortal(
    <div className="rsv-sheet-backdrop" onClick={onClose}>
      <div className="rsv-sheet" role="dialog" aria-label={tr('Partir en expédition', 'Go on an expedition')} onClick={(e) => e.stopPropagation()}>
        <header className="rsv-sheet__head">
          <div>
            <p className="eyebrow">{tr('Expédition', 'Expedition')}</p>
            <h2>{tr('Qui part explorer ?', 'Who is going exploring?')}</h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={tr('Fermer', 'Close')}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6,6 L18,18 M18,6 L6,18" />
            </svg>
          </button>
        </header>
        <div className="rsv-trips" role="radiogroup" aria-label={tr('Durée', 'Duration')}>
          {EXPEDITIONS.map((e) => (
            <button key={e.id} type="button" role="radio" aria-checked={kind === e.id} className={`rsv-trip${kind === e.id ? ' is-on' : ''}`} onClick={() => setKind(e.id)}>
              <b>{e.name}</b>
              <small>
                {e.hours} h · {tr('des crédits', 'credits')}
                {e.cardChance > 0 && tr(`, ${Math.round(e.cardChance * 100)} % de chances de trouver une carte`, `, ${Math.round(e.cardChance * 100)}% chance of finding a card`)}
                {tr(`, ${Math.round(e.packChance * 100)} % de rapporter un pack (`, `, ${Math.round(e.packChance * 100)}% chance of bringing back a pack (`)}
                {Object.keys(e.packs)
                  .map((id) => packById(id)?.name.replace(/^Pack | Pack$/, ''))
                  .join(', ')}
                )
              </small>
            </button>
          ))}
        </div>
        {candidates.length === 0 ? (
          <p className="muted small">{tr('Tous tes animaux sont déjà dans la réserve ou en expédition.', 'All your animals are already in the reserve or on an expedition.')}</p>
        ) : (
          <div className="rsv-cards">
            {candidates.map((card) => {
              const go = () => {
                if (send(card.uid, kind)) {
                  sfx.gate();
                  toast('info', tr(`${name(card)} part en ${def.name.toLowerCase()} : retour dans ${def.hours} h.`, `${name(card)} sets off on a ${def.name.toLowerCase()}: back in ${def.hours} h.`));
                  onClose();
                }
              };
              return (
                <div key={card.uid} className="rsv-card">
                  <Card card={card} size={size} onClick={go} />
                  <span className="rsv-card__gain">{tr(`+${num(expeditionCredits(card, kind))} crédits`, `+${num(expeditionCredits(card, kind))} credits`)}</span>
                  <button type="button" className="btn btn--primary btn--sm" onClick={go}>
                    {tr('Envoyer', 'Send')}
                  </button>
                </div>
              );
            })}
          </div>
        )}
        <p className="muted small">{tr('Un animal installé dans un enclos ne peut pas partir. Pendant l’expédition, il ne peut être ni vendu, ni échangé.', 'An animal placed in an enclosure cannot leave. During the expedition, it can be neither sold nor traded.')}</p>
      </div>
    </div>,
    document.body,
  );
}

/** Le milieu où part un animal en expédition : celui de son enclos (la forêt s'il n'en a pas). */
const envOf = (athleteId: string): EnclosId => {
  const athlete = ATHLETES_BY_ID[athleteId];
  return (athlete && enclosFor(athlete)) || 'foret';
};

/**
 * Le chemin d'une expédition, animé, dans le paysage du milieu de l'animal : il avance vers l'arrivée, ou attend à
 * côté de son coffre.
 */
function Trail({ sprite, env, start, end, back, loop = false, className = '' }: { sprite: Sprite; env: EnclosId; start: number; end: number; back: boolean; loop?: boolean; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const latest = useRef({ sprite, env, start, end, back, loop });
  latest.current = { sprite, env, start, end, back, loop };
  useEffect(() => {
    const c = ref.current!.getContext('2d')!;
    let frame = 0;
    const t0 = performance.now();
    const loop = (now: number) => {
      const v = latest.current;
      const span = v.end - v.start;
      const done = Date.now() - v.start;
      drawTrail(c, (now - t0) / 1000, v.sprite, v.env, v.loop ? (done % span) / span : done / span, v.back);
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, []);
  return <canvas ref={ref} className={`rsv-trail ${className}`} width={TRAIL_W} height={TRAIL_H} aria-hidden="true" />;
}

/** Retour d'expédition : l'animal saute de joie, les crédits défilent, et la carte trouvée se retourne. */
function ExpeditionReturn({ card, kind, credits, found, pack, onClose }: { card: OwnedCard; kind: ExpeditionDef['id']; credits: number; found: OwnedCard | null; pack: string | null; onClose: () => void }) {
  const openGift = useGame((s) => s.reserveOpenGiftPack);
  const packDef = pack ? packById(pack) : undefined;
  const [shown, setShown] = useState(0);
  const [reveal, setReveal] = useState(false);
  const size = useWide() ? 'sm' : 'xs';
  useEffect(() => {
    const t0 = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / 1100);
      setShown(Math.round(credits * (1 - (1 - p) ** 3)));
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    const flip = window.setTimeout(() => {
      if (!found) return;
      setReveal(true);
      sfx.welcome(ATHLETES_BY_ID[found.athleteId]?.sport);
    }, 1300);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(flip);
    };
  }, [credits, found]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  const now = Date.now();
  return createPortal(
    <div className="rsv-sheet-backdrop rsv-return-backdrop" onClick={onClose}>
      <div className="rsv-return" role="dialog" aria-label={tr('Retour d’expédition', 'Back from the expedition')} onClick={(e) => e.stopPropagation()}>
        <p className="eyebrow">{EXPEDITIONS_BY_ID[kind].name}</p>
        <h2>{tr(`${name(card)} est de retour !`, `${name(card)} is back!`)}</h2>
        <Trail sprite={spriteForAthlete(ATHLETES_BY_ID[card.athleteId])} env={envOf(card.athleteId)} start={now} end={now + 1} back className="rsv-trail--big" />
        <p className="rsv-return__credits">
          <BallIcon /> {tr(`+${num(shown)} crédits`, `+${num(shown)} credits`)}
        </p>
        {found && (
          <div className={`rsv-return__found${reveal ? ' is-revealed' : ''}`}>
            <p className="small">{tr('Et il a trouvé une carte en chemin :', 'And it found a card along the way:')}</p>
            <div className="rsv-return__card">
              <div className="rsv-return__back" aria-hidden="true" />
              <div className="rsv-return__front">
                <Card card={found} size={size} />
              </div>
            </div>
          </div>
        )}
        {packDef && (
          <div className="rsv-return__pack">
            <p className="small">{tr('Il rapporte aussi un pack de la boutique :', 'It also brings back a shop pack:')}</p>
            <div className="rsv-return__pack-art">
              <PackArt tone={packDef.tone} name={packDef.name} sport={packDef.sport} size={packDef.size} />
            </div>
          </div>
        )}
        {packDef ? (
          <div className="rsv-return__actions">
            <button
              type="button"
              className="btn btn--gold"
              onClick={() => {
                onClose();
                openGift(packDef.id);
              }}
            >
              {tr(`Ouvrir le ${packDef.name}`, `Open the ${packDef.name}`)}
            </button>
            <button type="button" className="btn btn--ghost btn--sm" onClick={onClose}>
              {tr('Plus tard', 'Later')}
            </button>
          </div>
        ) : (
          <button type="button" className="btn btn--gold" onClick={onClose}>
            {tr('Super !', 'Great!')}
          </button>
        )}
      </div>
    </div>,
    document.body,
  );
}

const LOOT_ICONS = {
  // une carte, en biais
  card: 'M7 4.5 L15.5 3 L18 17.5 L9.5 19 Z M9.2 7.4 L14.6 6.5 M10.4 14.6 L15.8 13.7',
  // un sachet de pack, aux bords dentelés
  pack: 'M5 4 L7 5 L9 4 L11 5 L13 4 L15 5 L17 4 L19 5 V19 L17 20 L15 19 L13 20 L11 19 L9 20 L7 19 L5 20 Z M8 9.5 H16',
};

/** Le grand bouton pour envoyer un animal en expédition : un aperçu animé du voyage et ce qu'on peut y gagner. */
function ExpeditionCta({ free, onGo }: { free: number; onGo: () => void }) {
  const reserve = useGame((s) => s.reserve);
  const collection = useGame((s) => s.collection);
  const [step, setStep] = useState(0);
  // les meilleurs animaux disponibles, et le paysage, changent toutes les quelques secondes
  const ready = useMemo(() => {
    const busy = busyUids(reserve);
    const best = new Map<string, OwnedCard>();
    for (const card of collection) {
      if (busy.has(card.uid) || !canExplore(ATHLETES_BY_ID[card.athleteId])) continue;
      const current = best.get(card.athleteId);
      if (!current || cardVisitors(card) > cardVisitors(current)) best.set(card.athleteId, card);
    }
    return [...best.values()].sort((a, b) => cardVisitors(b) - cardVisitors(a)).slice(0, 4);
  }, [collection, reserve]);
  useEffect(() => {
    const id = window.setInterval(() => setStep((n) => n + 1), 4500);
    return () => window.clearInterval(id);
  }, []);
  const [t0] = useState(() => Date.now());
  const pick = ready[step % Math.max(1, ready.length)];
  const sprite = useMemo(() => (pick ? spriteForAthlete(ATHLETES_BY_ID[pick.athleteId]) : null), [pick]);
  const disabled = !pick || free <= 0;
  return (
    <button type="button" className="rsv-go" disabled={disabled} onClick={onGo}>
      {sprite && (
        <span className="rsv-go__scene">
          <Trail sprite={sprite} env={envOf(pick.athleteId)} start={t0} end={t0 + 4500} back={false} loop />
        </span>
      )}
      <span className="rsv-go__body">
        <span className="rsv-go__text">
          <b>{tr('Partir en expédition', 'Go on an expedition')}</b>
          <small>
            {disabled
              ? tr('Tous tes animaux sont dans un enclos ou déjà en route.', 'All your animals are in an enclosure or already on their way.')
              : tr(
                  `${pick ? name(pick) : 'Un animal'} n’attend que toi · ${free} place${free > 1 ? 's' : ''} libre${free > 1 ? 's' : ''}`,
                  `${pick ? name(pick) : 'An animal'} is waiting for you · ${free} free spot${free > 1 ? 's' : ''}`,
                )}
          </small>
        </span>
        <span className="rsv-go__loot">
          <span className="rsv-go__chip">
            <BallIcon /> {tr('Crédits', 'Credits')}
          </span>
          <span className="rsv-go__chip">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d={LOOT_ICONS.card} />
            </svg>
            {tr('Cartes', 'Cards')}
          </span>
          <span className="rsv-go__chip is-gold">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d={LOOT_ICONS.pack} />
            </svg>
            Packs
          </span>
        </span>
      </span>
      {!disabled && <span className="rsv-go__cta">{tr('C’est parti !', 'Let’s go!')}</span>}
    </button>
  );
}

/** Les animaux partis en expédition, chacun sur son chemin animé, et les places libres. */
function ExpeditionsPanel({ now }: { now: number }) {
  const reserve = useGame((s) => s.reserve);
  const collection = useGame((s) => s.collection);
  const end = useGame((s) => s.reserveEndExpedition);
  const openGift = useGame((s) => s.reserveOpenGiftPack);
  const [picking, setPicking] = useState(false);
  const [result, setResult] = useState<{ card: OwnedCard; kind: ExpeditionDef['id']; credits: number; found: OwnedCard | null; pack: string | null } | null>(null);
  const gifts = (reserve.giftPacks ?? []).map(packById).filter((p): p is PackDef => !!p);
  const trips = reserve.expeditions ?? [];
  const byUid = useMemo(() => new Map(collection.map((c) => [c.uid, c])), [collection]);
  return (
    <section className="rsv-panel rsv-expeditions" aria-label={tr('Expéditions', 'Expeditions')}>
      <h2>{tr('Expéditions', 'Expeditions')}</h2>
      {gifts.length > 0 && (
        <ul className="rsv-gifts">
          {gifts.map((p, i) => (
            <li key={`${p.id}-${i}`} className="rsv-giftpack">
              <span className="rsv-giftpack__art">
                <PackArt tone={p.tone} name={p.name} sport={p.sport} size={p.size} />
              </span>
              <span className="rsv-panel__name">
                <b>{p.name}</b>
                <small>{tr('Rapporté d’expédition', 'Brought back from an expedition')}</small>
              </span>
              <button
                type="button"
                className="btn btn--gold btn--sm"
                onClick={() => {
                  if (openGift(p.id)) sfx.register();
                }}
              >
                {tr('Ouvrir', 'Open')}
              </button>
            </li>
          ))}
        </ul>
      )}
      <ul>
        {trips.map((trip) => {
          const card = byUid.get(trip.uid);
          const athlete = card && ATHLETES_BY_ID[card.athleteId];
          const finish = expeditionEnd(trip);
          const left = finish - now;
          const back = left <= 0;
          return (
            <li key={trip.uid} className={`rsv-expedition${back ? ' is-back' : ''}`}>
              {athlete && <Trail sprite={spriteForAthlete(athlete)} env={envOf(athlete.id)} start={trip.start} end={finish} back={back} />}
              <div className="rsv-expedition__info">
                <span className="rsv-panel__name">
                  <b>{card ? name(card) : tr('Animal', 'Animal')}</b>
                  <small>
                    {EXPEDITIONS_BY_ID[trip.kind].name} · {back ? tr('de retour !', 'back!') : tr(`retour dans ${remaining(left)}`, `back in ${remaining(left)}`)}
                  </small>
                </span>
                {back ? (
                  <button
                    type="button"
                    className="btn btn--gold btn--sm"
                    onClick={() => {
                      const got = end(trip.uid);
                      if (got && card) {
                        sfx.register();
                        setResult({ card, kind: trip.kind, credits: got.credits, found: got.card, pack: got.pack });
                      }
                    }}
                  >
                    {tr('Récupérer', 'Collect')}
                  </button>
                ) : (
                  <button type="button" className="btn btn--ghost btn--sm" onClick={() => end(trip.uid)} title={tr('Il revient tout de suite, sans rien rapporter', 'It comes back right away, bringing nothing')}>
                    {tr('Rappeler', 'Call back')}
                  </button>
                )}
              </div>
            </li>
          );
        })}
        {trips.length < MAX_EXPEDITIONS && (
          <li>
            <ExpeditionCta
              free={MAX_EXPEDITIONS - trips.length}
              onGo={() => {
                sfx.rustle();
                setPicking(true);
              }}
            />
          </li>
        )}
      </ul>
      <p className="muted small">
        {tr(
          'Un animal revient avec des crédits, selon sa rareté et la durée, et parfois avec une nouvelle carte ou un pack de la boutique.',
          'An animal comes back with credits, depending on its rarity and the duration, and sometimes with a new card or a shop pack.',
        )}
      </p>
      {picking && <ExpeditionSheet onClose={() => setPicking(false)} />}
      {result && <ExpeditionReturn {...result} onClose={() => setResult(null)} />}
    </section>
  );
}

/** Les réserves des amis : leur niveau, et un bouton pour aller les visiter (et leur envoyer des visiteurs). */
function FriendsPanel() {
  const session = useAccount((s) => s.session);
  const friendships = useAccount((s) => s.friendships);
  const profiles = useAccount((s) => s.friendProfiles);
  const refreshFriends = useAccount((s) => s.refreshFriends);
  const setTab = useUi((s) => s.setTab);
  const [visiting, setVisiting] = useState<PublicProfile | null>(null);
  useEffect(() => {
    if (session && accountsEnabled()) void refreshFriends();
  }, [session, refreshFriends]);
  if (!accountsEnabled()) return null;
  const me = session?.userId;
  const friends = friendships
    .filter((f) => f.status === 'accepted')
    .map((f) => profiles[f.fromId === me ? f.toId : f.fromId])
    .filter((p): p is PublicProfile => !!p)
    .sort((a, b) => (b.reserve?.level ?? 0) - (a.reserve?.level ?? 0) || a.pseudo.localeCompare(b.pseudo, locale()));
  return (
    <section className="rsv-panel rsv-friends" aria-label={tr('Réserves de mes amis', 'My friends’ reserves')}>
      <h2>{tr('Réserves de mes amis', 'My friends’ reserves')}</h2>
      {!session ? (
        <p className="muted small">{tr('Crée un compte pour visiter les réserves de tes amis et leur envoyer des visiteurs.', 'Create an account to visit your friends’ reserves and send them visitors.')}</p>
      ) : friends.length === 0 ? (
        <p className="muted small">
          {tr(`Ajoute des amis pour visiter leur réserve et leur envoyer ${GIFT_VISITORS} visiteurs par jour.`, `Add friends to visit their reserve and send them ${GIFT_VISITORS} visitors a day.`)}{' '}
          <button type="button" className="link-btn" onClick={() => setTab('profil')}>
            {tr('Ajouter des amis', 'Add friends')}
          </button>
        </p>
      ) : (
        <ul>
          {friends.map((p) => {
            const count = Object.values(p.reserve?.enclos ?? {}).reduce((n, ids) => n + (ids?.length ?? 0), 0);
            return (
              <li key={p.id} className="rsv-friend">
                <Avatar athleteId={p.avatar} pseudo={p.pseudo} className="avatar--player" />
                <span className="rsv-panel__name">
                  <b>{p.pseudo}</b>
                  <small>
                    {p.reserve
                      ? tr(`Niveau ${p.reserve.level} · ${count} animau${count > 1 ? 'x' : ''} · ${p.reserve.rate} visiteurs/h`, `Level ${p.reserve.level} · ${count} animal${count > 1 ? 's' : ''} · ${p.reserve.rate} visitors/h`)
                      : tr('Pas encore de réserve ouverte', 'No reserve open yet')}
                  </small>
                </span>
                <button
                  type="button"
                  className="btn btn--primary btn--sm"
                  disabled={!p.reserve}
                  onClick={() => {
                    sfx.rustle();
                    setVisiting(p);
                  }}
                >
                  Visiter
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {visiting && <FriendReserveSheet profile={visiting} onClose={() => setVisiting(null)} />}
    </section>
  );
}

/** La réserve d'un ami, en lecture seule, avec le bouton pour lui envoyer des visiteurs. */
export function FriendReserveSheet({ profile, onClose }: { profile: PublicProfile; onClose: () => void }) {
  const session = useAccount((s) => s.session);
  const toast = useGame((s) => s.toast);
  const [sent, setSent] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [looking, setLooking] = useState<EnclosId | null>(null);
  const lookingRef = useRef(looking);
  lookingRef.current = looking;
  const view = profile.reserve!;
  useEffect(() => {
    let live = true;
    void freshSession()
      .then((s) => (s ? giftedToday(s) : new Set<string>()))
      .then((ids) => live && setSent(ids.has(profile.id)))
      .catch(() => live && setSent(false));
    return () => {
      live = false;
    };
  }, [profile.id]);
  useEffect(() => {
    // Échap ferme d'abord l'enclos regardé, puis la réserve
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !lookingRef.current && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  const model = useMemo<SceneModel>(() => {
    const open = new Set(Object.keys(view.enclos).filter((id) => ENCLOS_BY_ID[id as EnclosId]) as EnclosId[]);
    const animals: SceneModel['animals'] = {};
    for (const id of open) animals[id] = (view.enclos[id] ?? []).filter((a) => ATHLETES_BY_ID[a]).map((a) => spriteForAthlete(ATHLETES_BY_ID[a]));
    return { open, animals, gains: {}, rate: view.rate };
  }, [view]);
  const count = Object.values(view.enclos).reduce((n, ids) => n + (ids?.length ?? 0), 0);
  const gift = async () => {
    setBusy(true);
    try {
      const s = await freshSession();
      if (!s) return;
      const n = await giftVisitors(s, profile.id);
      setSent(true);
      sfx.register();
      toast('success', tr(`Tu as envoyé ${n} visiteurs dans la réserve de ${profile.pseudo} !`, `You sent ${n} visitors to ${profile.pseudo}'s reserve!`));
    } catch (error) {
      toast('error', error instanceof Error ? error.message : tr('Le cadeau n’est pas parti. Réessaie dans un moment.', 'The gift did not go through. Try again in a moment.'));
      if (error instanceof Error && /déjà/.test(error.message)) setSent(true);
    } finally {
      setBusy(false);
    }
  };
  return createPortal(
    <div className="rsv-sheet-backdrop" onClick={onClose}>
      <div className="rsv-sheet rsv-sheet--friend" role="dialog" aria-label={tr(`Réserve de ${profile.pseudo}`, `${profile.pseudo}'s reserve`)} onClick={(e) => e.stopPropagation()}>
        <header className="rsv-sheet__head">
          <div>
            <p className="eyebrow">{tr(`Niveau ${view.level}`, `Level ${view.level}`)}</p>
            <h2>{tr(`Réserve de ${profile.pseudo}`, `${profile.pseudo}'s reserve`)}</h2>
            <p className="muted small">
              {tr(`${count} animau${count > 1 ? 'x' : ''} · ${view.rate} visiteurs par heure`, `${count} animal${count > 1 ? 's' : ''} · ${view.rate} visitors per hour`)}
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={tr('Fermer', 'Close')}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6,6 L18,18 M18,6 L6,18" />
            </svg>
          </button>
        </header>
        <Scene model={model} visit onOpen={setLooking} />
        {count > 0 && <p className="muted small rsv-visit-hint">{tr(`Touche un enclos pour voir les cartes que ${profile.pseudo} y a installées.`, `Tap an enclosure to see the cards ${profile.pseudo} placed there.`)}</p>}
        <div className="rsv-gift">
          <button type="button" className="btn btn--gold" disabled={!session || busy || sent !== false} onClick={() => void gift()}>
            {sent ? tr('✓ Visiteurs envoyés aujourd’hui', '✓ Visitors sent today') : tr(`Lui envoyer ${GIFT_VISITORS} visiteurs`, `Send them ${GIFT_VISITORS} visitors`)}
          </button>
          <p className="muted small">{tr('Une fois par jour et par ami : les visiteurs arrivent à sa billetterie.', 'Once a day per friend: the visitors arrive at their ticket office.')}</p>
        </div>
      </div>
      {looking && <FriendEnclosSheet id={looking} pseudo={profile.pseudo} view={view} onClose={() => setLooking(null)} />}
    </div>,
    document.body,
  );
}

/** Un enclos de la réserve d'un ami : les cartes qu'il y a installées, à regarder seulement. */
function FriendEnclosSheet({ id, pseudo, view, onClose }: { id: EnclosId; pseudo: string; view: ReserveSnapshot; onClose: () => void }) {
  const def = ENCLOS_BY_ID[id];
  const size = useWide() ? 'sm' : 'xs';
  // réserve partagée avant l'ajout des finitions : les espèces seules, en carte de base
  const cards = useMemo<CardFace[]>(
    () => (view.faces?.[id] ?? (view.enclos[id] ?? []).map((athleteId) => ({ athleteId, variant: 'base' as const }))).filter((c) => ATHLETES_BY_ID[c.athleteId]).map((c) => currentFace(c)),
    [view, id],
  );
  const gains = enclosVisitors(cards);
  const total = gains.reduce((a, b) => a + b, 0);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  // portail à part : les clics restent dans cet enclos sans refermer la réserve de l'ami dessous
  return createPortal(
    <div className="rsv-sheet-backdrop rsv-sheet-backdrop--over" onClick={(e) => {
        e.stopPropagation();
        onClose();
      }}
    >
      <div className="rsv-sheet" role="dialog" aria-label={tr(`Enclos ${def.name} de ${pseudo}`, `${pseudo}'s ${def.name} enclosure`)} onClick={(e) => e.stopPropagation()}>
        <header className="rsv-sheet__head">
          <div>
            <p className="eyebrow">{def.milieux.map(milieuLabel).join(' · ')}</p>
            <h2>{def.name}</h2>
            <p className="muted small">{tr(`Enclos de ${pseudo}`, `${pseudo}'s enclosure`)}</p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={tr('Fermer', 'Close')}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6,6 L18,18 M18,6 L6,18" />
            </svg>
          </button>
        </header>
        <p className="rsv-sheet__stats">
          <span>
            <b>{cards.length}</b> {tr(`animau${cards.length > 1 ? 'x' : ''}`, `animal${cards.length > 1 ? 's' : ''}`)}
          </span>
          <span>
            <b>{total}</b>
            {tr(' visiteurs/h', ' visitors/h')}
          </span>
        </p>
        {cards.length === 0 ? (
          <p className="muted small">{tr(`${pseudo} n’a encore installé aucun animal dans cet enclos.`, `${pseudo} has not placed any animal in this enclosure yet.`)}</p>
        ) : (
          <div className="rsv-cards">
            {cards.map((card, i) => (
              <div key={`${card.athleteId}-${i}`} className="rsv-card">
                <Card card={card} size={size} />
                <span className="rsv-card__gain">
                      +{gains[i]}
                      {tr(' visiteurs/h', ' visitors/h')}
                    </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}

export function ReserveScreen() {
  const reserve = useGame((s) => s.reserve);
  const collection = useGame((s) => s.collection);
  const collect = useGame((s) => s.reserveCollect);
  const upgradeCaisse = useGame((s) => s.reserveUpgradeCaisse);
  const balles = useGame((s) => s.balles);
  const toast = useGame((s) => s.toast);
  const now = useNow(1000);
  const [sheet, setSheet] = useState<EnclosId | null>(null);
  const receive = useGame((s) => s.reserveReceiveVisitors);
  const session = useAccount((s) => s.session);

  // les visiteurs envoyés par les amis arrivent à la billetterie
  useEffect(() => {
    if (!session) return;
    let live = true;
    void freshSession()
      .then((s) => (s ? claimGifts(s) : []))
      .then((gifts) => {
        if (!live) return;
        for (const g of gifts) {
          receive(g.amount);
          toast('gold', tr(`${g.giver} t’envoie ${g.amount} visiteurs : ils sont à ta billetterie !`, `${g.giver} sends you ${g.amount} visitors: they are at your ticket office!`));
        }
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [session, receive, toast]);

  const byUid = useMemo(() => new Map(collection.map((c) => [c.uid, c])), [collection]);
  const rate = reserveRate(reserve, (uid) => byUid.get(uid));
  const amount = billetterie(reserve, rate, now);
  const full = billetterieFull(reserve, rate, now);
  const level = levelOf(reserve.visitors);
  const animals = [...reservedUids(reserve)].filter((uid) => byUid.has(uid)).length;

  const model = useMemo<SceneModel>(() => {
    const open = new Set(Object.keys(reserve.enclos) as EnclosId[]);
    const sprites: SceneModel['animals'] = {};
    const gains: SceneModel['gains'] = {};
    for (const id of open) {
      const cards = (reserve.enclos[id]?.uids ?? []).map((uid) => byUid.get(uid)).filter((c): c is OwnedCard => !!c);
      sprites[id] = cards.map((c) => spriteForAthlete(ATHLETES_BY_ID[c.athleteId]));
      gains[id] = enclosVisitors(cards).reduce((a, b) => a + b, 0);
    }
    return { open, animals: sprites, gains, rate };
  }, [reserve, byUid, rate]);
  const hours = billetterieHours(reserve);
  const nextCaisse = BILLETTERIE_STEPS[(reserve.caisse ?? 0) + 1];
  const nextReward = level.to !== null ? LEVEL_REWARDS[level.level + 1] : undefined;

  return (
    <div className="screen rsv-screen">
      {/* des blocs bleu nuit séparés : l'en-tête et la billetterie, le plan, puis un bloc par panneau */}
      <div className="rsv-block rsv-top">
      <header className="rsv-head">
        <div>
          <p className="eyebrow">{tr(`Niveau ${level.level}`, `Level ${level.level}`)}</p>
          <h1>{tr('Ma Réserve', 'My Reserve')}</h1>
          <p className="muted small">
            {tr(`${animals} animau${animals > 1 ? 'x' : ''} · ${rate} visiteurs par heure`, `${animals} animal${animals > 1 ? 's' : ''} · ${rate} visitors per hour`)}
          </p>
          {level.to !== null && (
            <div className="rsv-level" title={tr(`${num(reserve.visitors)} / ${num(level.to)} visiteurs`, `${num(reserve.visitors)} / ${num(level.to)} visitors`)}>
              <i style={{ width: `${((reserve.visitors - level.from) / (level.to - level.from)) * 100}%` }} />
            </div>
          )}
          {nextReward && (
            <p className="rsv-next small">
              {tr(`Niveau ${level.level + 1} :`, `Level ${level.level + 1}:`)} <BallIcon /> +{num(nextReward.credits)}
              {nextReward.boosters > 0 && tr(` et ${nextReward.boosters} booster${nextReward.boosters > 1 ? 's' : ''}`, ` and ${nextReward.boosters} booster${nextReward.boosters > 1 ? 's' : ''}`)}
            </p>
          )}
        </div>
        <div className="rsv-billetterie">
          <span className="rsv-billetterie__label">
            {tr('Billetterie', 'Ticket office')} · {hours} h{full ? tr(' · pleine', ' · full') : ''}
          </span>
          <button
            type="button"
            className="btn btn--gold"
            disabled={amount <= 0}
            onClick={() => {
              const got = collect();
              if (got > 0) {
                sfx.register();
                toast('gold', tr(`Billetterie : +${num(got)} crédits`, `Ticket office: +${num(got)} credits`));
              }
            }}
          >
            {tr('Récolter', 'Collect')} <BallIcon /> +{num(amount)}
          </button>
          {nextCaisse && (
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              disabled={balles < nextCaisse.price}
              title={tr(`La billetterie compte jusqu’à ${nextCaisse.hours} h de visites pendant ton absence`, `The ticket office counts up to ${nextCaisse.hours} h of visits while you are away`)}
              onClick={() => {
                if (upgradeCaisse()) {
                  sfx.hammer();
                  toast('success', tr(`Billetterie agrandie : elle compte maintenant jusqu’à ${nextCaisse.hours} h de visites.`, `Ticket office expanded: it now counts up to ${nextCaisse.hours} h of visits.`));
                }
              }}
            >
              {tr(`Agrandir à ${nextCaisse.hours} h`, `Expand to ${nextCaisse.hours} h`)} · <BallIcon /> {num(nextCaisse.price)}
            </button>
          )}
        </div>
      </header>
      {rate === 0 && (
        <p className="rsv-hint">
          {tr(
            `Touche un enclos pour y installer tes animaux. Chaque visiteur paie son ticket : 1 crédit, à récolter à la billetterie (jusqu’à ${hours} h de visites).`,
            `Tap an enclosure to place your animals. Each visitor pays for a ticket: 1 credit, to collect at the ticket office (up to ${hours} h of visits).`,
          )}
        </p>
      )}
      </div>
      <div className="rsv-main">
      <div className="rsv-block rsv-map">
        <Scene model={model} onOpen={setSheet} />
      </div>
      <div className="rsv-side">
      <section className="rsv-panel rsv-panel--enclos" aria-label={tr('Mes enclos', 'My enclosures')}>
        <h2>{tr('Mes enclos', 'My enclosures')}</h2>
        <ul>
          {ENCLOS.map((e) => {
            const st = reserve.enclos[e.id];
            const sprites = model.animals[e.id] ?? [];
            return (
              <li key={e.id}>
                <button type="button" className={st ? '' : 'is-locked'} onClick={() => {
                    sfx.rustle();
                    setSheet(e.id);
                  }}
                >
                  <span className="rsv-panel__name">
                    <b>{e.name}</b>
                    <small>{e.milieux.map(milieuLabel).join(' · ')}</small>
                  </span>
                  <span className="rsv-panel__animals">
                    {sprites.slice(0, 4).map((sprite, i) => (
                      <Mini key={i} sprite={sprite} />
                    ))}
                  </span>
                  <span className="rsv-panel__meta">
                    {st ? (
                      <>
                        <b>
                          {sprites.length}/{st.places}
                        </b>
                        <small>+{model.gains[e.id] ?? 0}/h</small>
                      </>
                    ) : (
                      <small className="rsv-panel__price">
                        <BallIcon /> {num(e.price)}
                      </small>
                    )}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>
      <RequestsPanel now={now} />
      <ExpeditionsPanel now={now} />
      <FriendsPanel />
      </div>
      </div>
      {sheet && <EnclosSheet id={sheet} onClose={() => setSheet(null)} />}
    </div>
  );
}
