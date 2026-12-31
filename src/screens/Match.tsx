import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { duelReward, useGame } from '../store/game';
import { useUi } from '../store/ui';
import { ATHLETES_BY_ID } from '../data/athletes';
import { displayName } from '../engine/cards';
import {
  MAX_QUESTIONS,
  MAX_TIEBREAKS,
  RECORDS,
  RECORDS_BY_THEME,
  RECORD_ORDER,
  ROUNDS,
  TEAM_SIZE,
  THEMES,
  canDuel,
  duelResult,
  formatRecordValue,
  rewardFor,
  type DuelRound,
  type DuelState,
  type Theme,
} from '../engine/duel';
import type { OwnedCard } from '../engine/types';
import { Card } from '../components/Card';
import { Balles } from '../components/Balles';
import { Landscape } from '../components/PackScene';
import { SCREEN_SCENES } from '../art/scenes';
import { sfx } from '../audio/sfx';
import { DivisionBadge } from '../components/DivisionBadge';
import { DuelBoard } from '../components/DuelBoard';
import { DIVISION_COUNT, DIVISION_NUMBERS, TIER_NAMES, TOP_DIVISION, divisionInfo, divisionName } from '../engine/divisions';
import {
  HARD_DIVISION,
  STREAK_FROM,
  applyLeaguePoints,
  canBeRelegated,
  leaguePoints,
  pointsToPromote,
  seasonDaysLeft,
  seasonKey,
  seasonLabel,
  seasonReward,
  seasonStartDivision,
} from '../engine/league';
import { SaisonHead } from '../components/Saison';
import { isEn, tr } from '../i18n';
import { Lumiere } from '../components/Lumiere';

// Duel de records : 5 animaux, 5 records tirés au sort. Ce sont les vraies mesures des espèces
// (poids, taille, longévité, population restante) qui décident de chaque manche.

/**
 * Choix de l'équipe : on touche jusqu'à 5 animaux d'affilée (chacun reçoit son numéro de passage), puis on valide.
 * Une seule carte par espèce dans la liste ; toucher une carte déjà choisie la retire.
 */
function Picker({ initial, onConfirm, onClose }: { initial: string[]; onConfirm: (uids: string[]) => void; onClose: () => void }) {
  const collection = useGame((s) => s.collection);
  const toast = useGame((s) => s.toast);
  const [query, setQuery] = useState('');
  const [chosen, setChosen] = useState<string[]>(() => initial.filter(Boolean).slice(0, TEAM_SIZE));
  const cards = useMemo(() => {
    const q = query.trim().toLowerCase();
    const seen = new Set<string>();
    return collection
      .filter((c) => canDuel(ATHLETES_BY_ID[c.athleteId]))
      .filter((c) => !q || displayName(ATHLETES_BY_ID[c.athleteId]).toLowerCase().includes(q))
      .filter((c) => {
        // une seule carte par espèce dans la liste (celle de l'équipe si elle y est déjà)
        if (seen.has(c.athleteId)) return false;
        const twin = chosen.find((uid) => uid !== c.uid && collection.find((o) => o.uid === uid)?.athleteId === c.athleteId);
        if (twin) return false;
        seen.add(c.athleteId);
        return true;
      })
      .sort((a, b) => ATHLETES_BY_ID[a.athleteId].last.localeCompare(ATHLETES_BY_ID[b.athleteId].last, 'fr'))
      .slice(0, 160);
  }, [collection, query, chosen]);
  const toggle = (uid: string) => {
    if (chosen.includes(uid)) setChosen(chosen.filter((x) => x !== uid));
    else if (chosen.length < TEAM_SIZE) setChosen([...chosen, uid]);
    else toast('info', `Ton équipe a déjà ${TEAM_SIZE} animaux : retires-en un pour en choisir un autre`);
  };
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  // au premier plan de la page : l'écran du duel est animé en 3D, ce qui placerait sinon la fenêtre sous la navigation
  return createPortal(
    <div className="modal" role="dialog" aria-modal="true" aria-labelledby="picker-title" onClick={onClose}>
      <div className="modal__panel picker" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="modal__close" onClick={onClose} aria-label={tr('Fermer', 'Close')}>
          ×
        </button>
        <h2 id="picker-title">{tr('Choisir mon équipe', 'Choose my team')}</h2>
        <p className="muted small">
          {tr(
            `Touche jusqu’à ${TEAM_SIZE} animaux : leur numéro donne l’ordre de l’équipe. Touche-les de nouveau pour les retirer.`,
            `Tap up to ${TEAM_SIZE} animals: their number sets the team order. Tap them again to remove them.`,
          )}
        </p>
        <label className="field">
          <span className="visually-hidden">{tr('Rechercher', 'Search')}</span>
          <input type="search" placeholder={tr('Rechercher dans tes cartes', 'Search your cards')} value={query} onChange={(e) => setQuery(e.target.value)} autoFocus />
        </label>
        {cards.length === 0 ? (
          <p className="muted">{tr('Aucune carte disponible. Ouvre des boosters pour agrandir ta collection.', 'No card available. Open boosters to grow your collection.')}</p>
        ) : (
          <div className="card-grid">
            {cards.map((card) => {
              const rank = chosen.indexOf(card.uid);
              return (
                <div key={card.uid} className={`picker__pick${rank >= 0 ? ' is-chosen' : ''}`}>
                  <Card card={card} size="sm" hideFacts tilt onClick={() => toggle(card.uid)} />
                  {rank >= 0 && (
                    <span className="picker__rank" aria-label={tr(`Animal n° ${rank + 1} de l’équipe`, `Team animal no. ${rank + 1}`)}>
                      {rank + 1}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}
        <div className="picker__bar">
          <span className="picker__count">
            <b>{chosen.length}</b>/{TEAM_SIZE} animaux choisis
          </span>
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => setChosen([])} disabled={!chosen.length}>
            Tout retirer
          </button>
          <button type="button" className="btn btn--primary" onClick={() => onConfirm(chosen)}>
            Valider l’équipe
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

/** « Hérisson de bronze » → « Hérisson », « Lion légendaire » → « Lion », « Baleine bleue mythique » → « Baleine bleue ». */
function shortDivisionName(number: number): string {
  return divisionName(number)
    .replace(/ (de |d’).*$| légendaire$| mythique$/, '')
    .replace(/^(Bronze|Silver|Gold|Platinum|Diamond|Ruby|Legendary|Mythic) /, '');
}

/** La saison de ligue en cours : sa fin, la récompense de la division actuelle et la division de départ de la suivante. */
function SeasonInfo({ division }: { division: number }) {
  const played = useGame((s) => s.seasonPlayed);
  const days = seasonDaysLeft();
  const reward = seasonReward(division);
  const next = seasonStartDivision(division);
  return (
    <p className="division__season small">
      <b>{tr(`Saison ${seasonLabel(seasonKey())}`, `${seasonLabel(seasonKey())} season`)}</b>{' '}
      {tr(`· fin dans ${days} jour${days > 1 ? 's' : ''}. Récompense actuelle :`, `· ends in ${days} day${days > 1 ? 's' : ''}. Current reward:`)} <Balles value={reward.balles} />
      {reward.boosters ? ` + ${reward.boosters} booster${reward.boosters > 1 ? 's' : ''}` : ''}
      {played ? '' : tr(' (joue au moins un duel de ligue ce mois-ci pour la recevoir)', ' (play at least one league duel this month to get it)')}.{' '}
      {tr(`La saison suivante repart en division ${divisionName(next)}.`, `The next season starts again in the ${divisionName(next)} division.`)}
    </p>
  );
}

function TeamBuilder({ view }: { view: 'arene' | 'ligue' | 'regles' }) {
  const collection = useGame((s) => s.collection);
  const team = useGame((s) => s.team);
  const setTeamSlot = useGame((s) => s.setTeamSlot);
  const setTeam = useGame((s) => s.setTeam);
  const autoTeam = useGame((s) => s.autoTeam);
  const clearTeam = useGame((s) => s.clearTeam);
  const startMatch = useGame((s) => s.startMatch);
  const division = useGame((s) => s.division);
  const points = useGame((s) => s.divisionPoints);
  const winStreak = useGame((s) => s.winStreak);
  const openDetail = useUi((s) => s.openDetail);
  const [picking, setPicking] = useState(false);
  const ladder = useRef<HTMLOListElement>(null);
  const launch = () => {
    sfx.whoosh();
    startMatch();
  };

  // sur un petit écran, l'échelle défile : on la centre sur le blason de la division actuelle
  useEffect(() => {
    const list = ladder.current;
    const current = list?.querySelector<HTMLElement>('.is-current');
    if (list && current) list.scrollLeft = current.offsetLeft - list.offsetLeft - (list.clientWidth - current.offsetWidth) / 2;
  }, [division, view]);

  const slots: Array<OwnedCard | null> = Array.from({ length: TEAM_SIZE }, (_, i) => {
    const card = collection.find((c) => c.uid === team[i]);
    return card && canDuel(ATHLETES_BY_ID[card.athleteId]) ? card : null;
  });
  const filled = slots.filter((s): s is OwnedCard => !!s);

  const missingCount = TEAM_SIZE - filled.length;
  return (
    <>
      {view === 'ligue' && (
      <section className={`panel division division--${divisionInfo(division).tier}`}>
        <div className="division__emblem" aria-hidden="true">
          <DivisionBadge number={division} state="current" className="division__badge" />
          <span className="division__metal">{TIER_NAMES[divisionInfo(division).tier]}</span>
        </div>
        <div>
          <p className="eyebrow">
            {tr('Ligue des naturalistes · rang', 'Naturalists’ League · rank')} {DIVISION_COUNT + 1 - division}/{DIVISION_COUNT}
          </p>
          <h2>{tr(`Division ${divisionName(division)}`, `${divisionName(division)} division`)}</h2>
          <p className="muted">
            {tr('Plus la division est haute, mieux tes adversaires connaissent leurs animaux', 'The higher the division, the better your opponents know their animals')}
            {division <= HARD_DIVISION
              ? tr(' : à partir du rubis, ils composent même leur équipe pour les questions du duel', ': from Ruby up, they even build their team for the duel’s questions')
              : ''}
            . {tr('Victoire :', 'Win:')} <Balles value={rewardFor('win', division)} /> · {tr('Nul :', 'Draw:')} <Balles value={rewardFor('draw', division)} />
          </p>
          {winStreak > 0 && (
            <p className="small">
              <b>{tr(`Série de ${winStreak} victoire${winStreak > 1 ? 's' : ''}`, `${winStreak}-win streak`)}</b>
              {winStreak >= STREAK_FROM
                ? tr(' : +25 % de graines à chaque victoire', ': +25% credits on every win')
                : tr(` : +25 % de graines à partir de ${STREAK_FROM} victoires d’affilée`, `: +25% credits from ${STREAK_FROM} wins in a row`)}
            </p>
          )}
        </div>
        <div className="division__progress">
          {division > TOP_DIVISION ? (
            <>
              {/* le prochain blason, encore dans l'ombre */}
              <div className="division__next">
                <DivisionBadge number={division - 1} state="locked" />
                <span>
                  {tr('Prochain blason', 'Next crest')}
                  <b>{divisionName(division - 1)}</b>
                </span>
              </div>
              <span>
                {points}/{pointsToPromote(division)} {tr('points pour monter', 'points to move up')}
              </span>
              <span className="meter">
                <span className="meter__fill" style={{ width: `${(points / pointsToPromote(division)) * 100}%` }} />
              </span>
              <span className="muted small">
                {tr('Victoire +3, nul +1, défaite −2', 'Win +3, draw +1, loss −2')}
                {canBeRelegated(division) ? tr(' · sous zéro, tu redescends d’une division', ' · below zero, you drop a division') : ''}
              </span>
            </>
          ) : (
            <>
              <span>
                {tr('Tu es au sommet de la ligue :', 'You are at the top of the league:')} <b>{tr(`${points} étoile${points > 1 ? 's' : ''}`, `${points} star${points === 1 ? '' : 's'}`)}</b>
              </span>
              <span className="muted small">
                {tr('Chaque victoire rapporte 3 étoiles, une défaite en retire 2 ; sous zéro, tu redescends d’une division.', 'Each win earns 3 stars, a loss takes 2 away; below zero, you drop a division.')}
              </span>
            </>
          )}
        </div>
        <SeasonInfo division={division} />
        {/* l'échelle des blasons : gagnés, actuel, à conquérir */}
        <ol ref={ladder} className="division__ladder" aria-label={tr(`Les ${DIVISION_COUNT} divisions de la ligue`, `The ${DIVISION_COUNT} league divisions`)}>
          {DIVISION_NUMBERS.map((n) => (
            <li key={n} className={n === division ? 'is-current' : n > division ? 'is-won' : 'is-locked'}>
              <DivisionBadge number={n} state={n === division ? 'current' : n > division ? 'won' : 'locked'} />
              <span>{shortDivisionName(n)}</span>
            </li>
          ))}
        </ol>
      </section>
      )}

      {view === 'arene' && (
      <div className="arena">
      <div className="arena__main">
      <section className="panel arena__launch">
        <div>
          <h2>{tr('Prêt pour l’arène ?', 'Ready for the arena?')}</h2>
          <p className="muted small">
            {tr(`Division ${divisionName(division)} · victoire`, `${divisionName(division)} division · win`)} <Balles value={rewardFor('win', division)} />, {tr('nul', 'draw')}{' '}
            <Balles value={rewardFor('draw', division)} />
          </p>
        </div>
        <button type="button" className="btn btn--primary btn--lg" disabled={missingCount > 0} onClick={launch}>
          {missingCount > 0
            ? tr(`Choisis ${missingCount} anima${missingCount > 1 ? 'ux' : 'l'} de plus`, `Choose ${missingCount} more animal${missingCount > 1 ? 's' : ''}`)
            : tr('Lancer le duel', 'Start the duel')}
        </button>
      </section>
      <section className="panel">
        <div className="summary__head">
          <h2>
            {tr('Mon équipe', 'My team')} <small className="muted">
              {filled.length}/{TEAM_SIZE}
            </small>
          </h2>
          <div className="btn-row">
            <button type="button" className="btn btn--ghost btn--sm" onClick={clearTeam} disabled={!filled.length}>
              {tr('Vider l’équipe', 'Clear the team')}
            </button>
            <button type="button" className="btn btn--ghost btn--sm" onClick={autoTeam} disabled={!collection.length} title={tr('Cinq animaux de ta collection, tirés au hasard', 'Five random animals from your collection')}>
              {tr('Équipe au hasard', 'Random team')}
            </button>
            <button type="button" className="btn btn--primary btn--sm" onClick={() => setPicking(true)} disabled={!collection.length}>
              {tr(`Choisir mes ${TEAM_SIZE} animaux`, `Choose my ${TEAM_SIZE} animals`)}
            </button>
          </div>
        </div>
        <p className="muted small">
          {tr(
            'Varie les profils : un géant, un poids plume, un animal qui vit très vieux, une espèce très rare, des animaux de plusieurs continents… Pendant le duel, les mesures sont cachées : à toi de savoir.',
            'Mix up the profiles: a giant, a featherweight, a very long-lived animal, a very rare species, animals from several continents… During the duel, the measurements are hidden: it is up to you to know.',
          )}
        </p>
        <div className="team-slots">
          {slots.map((card, i) => (
            <div key={i} className="team-slot">
              {card ? (
                <>
                  <Card card={card} size="sm" hideFacts tilt onClick={() => openDetail({ card })} />
                  <div className="team-slot__actions">
                    <button type="button" className="btn btn--ghost btn--xs" onClick={() => setPicking(true)}>
                      {tr('Changer', 'Change')}
                    </button>
                    <button type="button" className="btn btn--ghost btn--xs" onClick={() => setTeamSlot(i, null)} aria-label={tr(`Retirer ${ATHLETES_BY_ID[card.athleteId].last}`, `Remove ${ATHLETES_BY_ID[card.athleteId].last}`)}>
                      ×
                    </button>
                  </div>
                </>
              ) : (
                <button type="button" className="team-slot__empty" onClick={() => setPicking(true)}>
                  <span>+</span>
                  {tr('Choisir', 'Choose')}
                </button>
              )}
            </div>
          ))}
        </div>
      </section>
      </div>
      <aside className="arena__side">
        <section className="panel arena__league">
          <p className="eyebrow">{tr('Ta ligue', 'Your league')}</p>
          <div className="arena__league-head">
            <DivisionBadge number={division} state="current" className="arena__badge" />
            <div>
              <b>{tr(`Division ${divisionName(division)}`, `${divisionName(division)} division`)}</b>
              <span className="muted small">
                {tr('Rang', 'Rank')} {DIVISION_COUNT + 1 - division}/{DIVISION_COUNT}
              </span>
            </div>
          </div>
          {division > TOP_DIVISION ? (
            <>
              <span className="small">
                {points}/{pointsToPromote(division)} {tr('points pour monter', 'points to move up')}
              </span>
              <span className="meter meter--thin">
                <span className="meter__fill" style={{ width: `${(points / pointsToPromote(division)) * 100}%` }} />
              </span>
            </>
          ) : (
            <span className="small">
              {tr('Au sommet :', 'At the top:')} <b>{tr(`${points} étoile${points > 1 ? 's' : ''}`, `${points} star${points === 1 ? '' : 's'}`)}</b>
            </span>
          )}
          {winStreak > 0 && (
            <span className="small arena__streak">
              {tr(`Série de ${winStreak} victoire${winStreak > 1 ? 's' : ''}`, `${winStreak}-win streak`)}
              {winStreak >= STREAK_FROM ? tr(' : +25 % de graines', ': +25% credits') : ''}
            </span>
          )}
        </section>
        <section className="panel arena__memo">
          <h2>{tr('Rappel', 'Reminder')}</h2>
          <ul>
            {tr(
              <>
                <li>
                  <b>{ROUNDS} manches</b>, une question tirée au sort à chaque fois : un record ou une question oui/non.
                </li>
                <li>
                  <b>Mesures cachées</b> : tu choisis l’animal à envoyer avec ta culture générale.
                </li>
                <li>
                  <b>Chaque animal joue une fois</b>. Pour une question oui/non, oui bat non.
                </li>
              </>,
              <>
                <li>
                  <b>{ROUNDS} rounds</b>, a random question each time: a record or a yes/no question.
                </li>
                <li>
                  <b>Hidden measurements</b>: you choose which animal to send using your general knowledge.
                </li>
                <li>
                  <b>Each animal plays once</b>. For a yes/no question, yes beats no.
                </li>
              </>,
            )}
          </ul>
        </section>
      </aside>
      </div>
      )}

      {view === 'regles' && (
      <section className="panel rules">
        <h2>{tr('Règles du duel de records', 'Records duel rules')}</h2>
        {isEn() ? (
          <p>
            A duel is played over {ROUNDS} rounds. Each round is a random question, revealed when you play it: a record (the heaviest, the most
            threatened…) or a yes/no question (“Lays eggs?”, “Can fly?”, “Heavier than a human?”). The {RECORD_ORDER.length} questions are sorted into{' '}
            {Object.keys(THEMES).length} themes; a duel draws five different ones, with at most {MAX_QUESTIONS} yes/no questions. You choose which animal
            to send, without seeing its measurements: it is a general knowledge game. Each animal plays only once. The species’ real data are what count
            (those on its “Learn more” card); an animal whose measurement is unknown loses the round, and for a question, yes beats no. If it is a tie
            after {ROUNDS} rounds, a deciding round settles it: every animal can play again (up to {MAX_TIEBREAKS} deciding rounds, then it is a draw).
          </p>
        ) : (
        <p>
          Un duel se joue en {ROUNDS} manches. Chaque manche est une question tirée au sort, découverte au moment de la jouer : un record (le plus lourd, le
          plus menacé…) ou une question oui/non (« Pond des œufs ? », « Sait voler ? », « Plus lourd qu’un humain ? »). Les {RECORD_ORDER.length} questions sont rangées en{' '}
          {Object.keys(THEMES).length} thèmes ; un duel en pioche cinq différents, avec au plus {MAX_QUESTIONS} questions oui/non. Tu choisis quel animal
          envoyer, sans voir ses mesures : c’est un jeu de culture générale. Chaque animal ne joue qu’une fois. Ce sont les vraies données de l’espèce qui
          comptent (celles de sa fiche « En savoir plus ») ; un animal dont la mesure n’est pas connue perd la manche, et pour une question, oui bat non.
          En cas d’égalité après {ROUNDS} manches, une manche décisive départage les deux équipes : tous les animaux peuvent rejouer (jusqu’à{' '}
          {MAX_TIEBREAKS} manches décisives, puis c’est un match nul).
        </p>
        )}
        <ul className="rules__events">
          {(Object.keys(THEMES) as Theme[]).map((theme) => (
            <li key={theme}>
              <b>{THEMES[theme]}</b> : {RECORDS_BY_THEME[theme].map((id) => RECORDS[id].name).join(' · ')}
            </li>
          ))}
        </ul>
      </section>
      )}

      {picking && (
        <Picker
          initial={slots.map((card) => card?.uid ?? '')}
          onClose={() => setPicking(false)}
          onConfirm={(uids) => {
            setTeam(uids);
            setPicking(false);
          }}
        />
      )}
    </>
  );
}

export function RoundResolution({ match, log, onNext }: { match: DuelState; log: DuelRound; onNext: () => void }) {
  const me = match.me.cards[log.me];
  const opp = match.opp.cards[log.opp];
  useEffect(() => {
    const id = window.setTimeout(() => {
      sfx.hit();
      if (log.winner === 'me') sfx.reveal(2);
      if (log.winner === 'opp') sfx.error();
    }, 700);
    return () => window.clearTimeout(id);
  }, [log]);
  const record = RECORDS[log.record];

  const side = (who: 'me' | 'opp') => {
    const card = who === 'me' ? me : opp;
    const value = who === 'me' ? log.myValue : log.oppValue;
    // « Oui · 220 kg » : la réponse en grand, la vraie mesure dessous
    const [answer, detail] = formatRecordValue(card, log.record, value).split(' · ');
    return (
      <div className={`clash__side clash__side--${who}${log.winner === who ? ' is-winner' : ''}`}>
        <p className="clash__team">{who === 'me' ? match.me.name : match.opp.name}</p>
        <Card card={card} size="md" hideFacts />
        <p className="clash__power clash__power--record">
          {answer}
          {detail && <small className="clash__detail">{detail}</small>}
        </p>
      </div>
    );
  };

  return (
    <div className={`clash clash--${log.winner}`}>
      <p className="clash__event">
        {log.round >= ROUNDS ? tr('Manche décisive', 'Deciding round') : tr(`Manche ${log.round + 1}`, `Round ${log.round + 1}`)} · {record.name}
      </p>
      <div className="clash__arena">
        {side('me')}
        <span className="clash__vs" aria-hidden="true">
          VS
        </span>
        {side('opp')}
      </div>
      <p className="clash__verdict" role="status">
        {log.winner === 'me' ? tr('Manche gagnée !', 'Round won!') : log.winner === 'opp' ? tr('Manche perdue', 'Round lost') : tr('Égalité parfaite', 'Perfect tie')}
      </p>
      <button type="button" className="btn btn--primary btn--lg" onClick={onNext}>
        {match.finished ? tr('Voir le résultat', 'See the result') : tr('Manche suivante', 'Next round')}
      </button>
    </div>
  );
}

function DuelView({ match }: { match: DuelState }) {
  const play = useGame((s) => s.playMatchRound);
  const finish = useGame((s) => s.finishMatch);
  const division = useGame((s) => s.division);
  const divisionPoints = useGame((s) => s.divisionPoints);
  const bestDivision = useGame((s) => s.bestDivision);
  const winStreak = useGame((s) => s.winStreak);
  const abandon = useGame((s) => s.abandonMatch);
  const [revealing, setRevealing] = useState(false);

  if (match.finished && !revealing) {
    const result = duelResult(match);
    // les points que ce duel rapporte (ou fait perdre) à la ligue, et la promotion qu'ils déclenchent peut-être
    const league = !match.friend;
    const step = applyLeaguePoints(division, divisionPoints, leaguePoints(result, match.friend));
    const after = step.points;
    const delta = league && !step.promoted && !step.relegated ? after - divisionPoints : 0;
    const promotion = league && step.promoted;
    const relegation = league && step.relegated;
    const firstTime = promotion && step.division < bestDivision;
    const streak = league && result === 'win' ? winStreak + 1 : 0;
    const reward = duelReward(result, match.division, streak);
    return (
      <section className={`panel final final--${result}`}>
        <p className="eyebrow">
          {tr('Fin du duel', 'End of the duel')} ·{' '}
          {match.friend
            ? tr(`contre ton ami ${match.friend}`, `against your friend ${match.friend}`)
            : tr(`Division ${divisionName(match.division)}`, `${divisionName(match.division)} division`)}
        </p>
        <h1>{result === 'win' ? tr('Victoire !', 'Victory!') : result === 'draw' ? tr('Match nul', 'Draw') : tr('Défaite', 'Defeat')}</h1>
        {promotion ? (
          <div className="final__promotion">
            <DivisionBadge number={step.division} state="current" className="final__badge" />
            <div>
              <p className="eyebrow">{tr('Promotion !', 'Promotion!')}</p>
              <h2>{tr(`Division ${divisionName(step.division)}`, `${divisionName(step.division)} division`)}</h2>
              <p className="muted">
                {tr('Ce nouveau blason est à toi : encaisse pour monter dans la ligue.', 'This new crest is yours: collect to move up the league.')}
                {firstTime && tr(' Première fois ici : un booster gratuit en cadeau', ' First time here: a free booster as a gift')}
                {firstTime && step.division <= 2 && tr(', et une carte Prime pour ton arrivée en Légende', ', and a Prime card for reaching Legend')}
                {firstTime && '.'}
              </p>
            </div>
          </div>
        ) : relegation ? (
          <div className="final__promotion">
            <DivisionBadge number={step.division} state="current" className="final__badge" />
            <div>
              <p className="eyebrow">{tr('Relégation', 'Relegation')}</p>
              <h2>{tr(`Retour en division ${divisionName(step.division)}`, `Back to the ${divisionName(step.division)} division`)}</h2>
              <p className="muted">
                {tr(
                  `Tu repars avec ${step.points}/${pointsToPromote(step.division)} points : quelques victoires et tu remontes.`,
                  `You start again with ${step.points}/${pointsToPromote(step.division)} points: a few wins and you move back up.`,
                )}
              </p>
            </div>
          </div>
        ) : (
          !match.friend && (
            <div className="final__league">
              <DivisionBadge number={division} state="current" className="final__badge final__badge--small" />
              {division > TOP_DIVISION ? (
                <span>
                  {delta !== 0 && (
                    <b className={delta > 0 ? 'final__delta is-up' : 'final__delta is-down'}>
                      {delta > 0 ? '+' : '−'}
                      {Math.abs(delta)} point{Math.abs(delta) > 1 ? 's' : ''}
                    </b>
                  )}
                  {delta !== 0 && ' · '}
                  {tr(`${after}/${pointsToPromote(division)} pour le blason ${divisionName(division - 1)}`, `${after}/${pointsToPromote(division)} for the ${divisionName(division - 1)} crest`)}
                </span>
              ) : (
                <span>
                  {delta !== 0 && (
                    <b className={delta > 0 ? 'final__delta is-up' : 'final__delta is-down'}>
                      {delta > 0 ? '+' : '−'}
                      {tr(`${Math.abs(delta)} étoile${Math.abs(delta) > 1 ? 's' : ''}`, `${Math.abs(delta)} star${Math.abs(delta) > 1 ? 's' : ''}`)}
                    </b>
                  )}
                  {delta !== 0 && ' · '}
                  {tr(`${after} étoile${after > 1 ? 's' : ''} au sommet de la ligue`, `${after} star${after === 1 ? '' : 's'} at the top of the league`)}
                </span>
              )}
            </div>
          )
        )}
        <p className="final__score">
          {match.me.name} {match.me.score} – {match.opp.score} {match.opp.name}
        </p>
        <ol className="final__rounds">
          {match.log.map((log) => (
            <li key={log.round} className={`is-${log.winner}`}>
              <span>{RECORDS[log.record].name}</span>
              <span>
                {ATHLETES_BY_ID[match.me.cards[log.me].athleteId].last} ({formatRecordValue(match.me.cards[log.me], log.record, log.myValue)}) –{' '}
                {ATHLETES_BY_ID[match.opp.cards[log.opp].athleteId].last} ({formatRecordValue(match.opp.cards[log.opp], log.record, log.oppValue)})
              </span>
            </li>
          ))}
        </ol>
        <p>
          {tr('Récompense :', 'Reward:')} <Balles value={reward} />
          {reward > rewardFor(result, match.division) && tr(` (série de ${streak} victoires : +25 %)`, ` (${streak}-win streak: +25%)`)}
        </p>
        <button type="button" className="btn btn--primary btn--xl" onClick={finish}>
          {tr('Encaisser et continuer', 'Collect and continue')}
        </button>
      </section>
    );
  }

  const lastLog = match.log[match.log.length - 1];
  return (
    <DuelBoard
      match={match}
      reveal={revealing && lastLog ? lastLog : null}
      onPlay={(index) => {
        play(index);
        setRevealing(true);
      }}
      onNext={() => setRevealing(false)}
      onAbandon={abandon}
    />
  );
}

export function MatchScreen() {
  const match = useGame((s) => s.match);
  const division = useGame((s) => s.division);
  const points = useGame((s) => s.divisionPoints);
  const winStreak = useGame((s) => s.winStreak);
  const [view, setView] = useState<'arene' | 'ligue' | 'regles'>('arene');
  return (
    <div className="screen">
      {/* pendant un duel, le terrain prend toute la place */}
      {!match && (
      <header className="screen__head screen__head--art">
        <Landscape className="screen__art" scene={SCREEN_SCENES.matchs} seed="arène" />
        <Lumiere className="lumiere--banniere" />
        <SaisonHead seed="arène" />
        <div>
          <p className="eyebrow">{tr(`Arène · ${ROUNDS} manches`, `Arena · ${ROUNDS} rounds`)}</p>
          <h1>{tr('Duel de records', 'Records duel')}</h1>
          <p className="muted">
            {tr(
              `Affronte un joueur en ${ROUNDS} manches : à chaque question, envoie le bon animal. Les mesures sont cachées.`,
              `Face a player over ${ROUNDS} rounds: for each question, send the right animal. The measurements are hidden.`,
            )}
          </p>
          {/* la ligue du joueur, en grand : c'est la première chose qu'on veut voir en arrivant sur le duel */}
          <button
            type="button"
            className={`duel-league division--${divisionInfo(division).tier}`}
            onClick={() => setView('ligue')}
            aria-label={tr(`Ta ligue : division ${divisionName(division)}. Voir la ligue et la saison`, `Your league: ${divisionName(division)} division. See league and season`)}
          >
            <DivisionBadge number={division} state="current" className="duel-league__badge" />
            <span className="duel-league__text">
              <span className="duel-league__eyebrow">
                {tr('Ta ligue', 'Your league')}
              </span>
              <strong className="duel-league__name">{divisionName(division)}</strong>
              {division > TOP_DIVISION ? (
                <span className="duel-league__progress">
                  <span className="meter">
                    <span className="meter__fill" style={{ width: `${Math.min(100, (points / pointsToPromote(division)) * 100)}%` }} />
                  </span>
                  <span className="duel-league__points">
                    {points}/{pointsToPromote(division)} pts
                  </span>
                </span>
              ) : (
                <span className="duel-league__points">{tr(`${points} étoile${points > 1 ? 's' : ''}`, `${points} star${points === 1 ? '' : 's'}`)}</span>
              )}
            </span>
          </button>
          {winStreak > 0 && (
            <p className="duel-pills">
              <span className="is-hot">
                {tr(`${winStreak} victoire${winStreak > 1 ? 's' : ''} d’affilée`, `${winStreak} win${winStreak > 1 ? 's' : ''} in a row`)}
              </span>
            </p>
          )}
        </div>
        <div className="segmented" role="tablist" aria-label={tr('Sections du duel', 'Duel sections')}>
          {(
            [
              ['arene', tr('Arène', 'Arena')],
              ['ligue', tr('Ligue & saison', 'League & season')],
              ['regles', tr('Règles', 'Rules')],
            ] as const
          ).map(([id, label]) => (
            <button key={id} type="button" role="tab" aria-selected={view === id} className={view === id ? 'is-active' : ''} onClick={() => setView(id)}>
              {label}
            </button>
          ))}
        </div>
      </header>
      )}
      {match ? <DuelView key={match.id} match={match} /> : <TeamBuilder view={view} />}
    </div>
  );
}
