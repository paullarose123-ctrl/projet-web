import { useMemo, useState } from 'react';
import { ATHLETES_BY_ID } from '../data/athletes';
import { t } from '../data/quiz';
import { photoCredit, usePhoto } from '../photos';
import { useGame, formatBalles } from '../store/game';
import { useNow } from '../hooks/useNow';
import { dayKey } from '../engine/daily';
import { EMPTY_QUIZ, QUIZ_CONSOLATION, QUIZ_STREAK, actuOf, currentStreak, questionOf } from '../engine/quiz';
import { sfx } from '../audio/sfx';
import { MiniPack } from './MiniPack';
import { tr } from '../i18n';

// Accueil, entre les objectifs et la collection : l'actu biodiversité du jour (une vraie information, avec sa photo
// et sa source) puis la question du jour (une question précise sur un animal, illustrée par la photo de sa carte,
// avec 4 réponses ; la bonne rapporte un booster gratuit). Voir engine/quiz.ts, data/quiz.ts et data/actus.ts.

/** Le jour du joueur (change à minuit). */
function useToday(): string {
  const now = useNow(30_000);
  return dayKey(now);
}

function shortDate(day: string): string {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(tr('fr-FR', 'en-GB'), { day: 'numeric', month: 'short' });
}

export function QuizDuJour() {
  const today = useToday();
  const quiz = useGame((s) => s.quiz ?? EMPTY_QUIZ);
  const answer = useGame((s) => s.answerQuiz);
  const { question, order } = useMemo(() => questionOf(today), [today]);
  const [won, setWon] = useState<{ boosters: number; credits: number } | null>(null);
  const athlete = ATHLETES_BY_ID[question.animal];
  const photo = usePhoto(athlete);
  const picked = quiz.day === today ? quiz.picked : null;
  const done = picked !== null;
  const right = picked === 0;
  const streak = currentStreak(quiz, today);
  // la série affichée : complète le jour où elle vient de se finir, sinon ce qu'il en reste
  const pips = streak >= QUIZ_STREAK && quiz.lastRight !== today ? 0 : streak;

  const pick = (choice: number) => {
    const result = answer(choice);
    if (!result) return;
    if (result.right) {
      sfx.coin();
      setWon(result);
    } else sfx.click();
  };

  return (
    <section className="panel qz cv" aria-labelledby="quiz-title">
      <div className="qz__head">
        <h2 id="quiz-title">{tr('Question du jour', 'Question of the day')}</h2>
        <div className="qz__streak" title={tr(`${QUIZ_STREAK} bonnes réponses d’affilée : un booster de plus`, `${QUIZ_STREAK} right answers in a row: one more booster`)} aria-label={tr(`Série : ${pips} sur ${QUIZ_STREAK}`, `Streak: ${pips} of ${QUIZ_STREAK}`)}>
          {Array.from({ length: QUIZ_STREAK }, (_, i) => (
            <i key={i} className={i < pips ? 'is-on' : i === pips && !done ? 'is-today' : ''} />
          ))}
        </div>
      </div>
      {athlete && (
        <div className="qz__hero">
          {photo.src && <img src={photo.src} alt={athlete.last} />}
          <span className="qz__animal">{athlete.last}</span>
        </div>
      )}
      <p className="qz__q">{t(question.q)}</p>
      <div className="qz__grid">
        {order.map((i) => {
          const state = !done ? '' : i === 0 ? ' is-right' : i === picked ? ' is-wrong' : ' is-dim';
          return (
            <button key={i} type="button" className={`qz-tile${state}`} disabled={done} onClick={() => pick(i)}>
              <span className="qz-tile__name">{t(question.choices[i])}</span>
              {state === ' is-right' && <span className="qz-tile__mark" aria-label={tr('bonne réponse', 'right answer')}>✓</span>}
              {state === ' is-wrong' && <span className="qz-tile__mark" aria-label={tr('ta réponse', 'your answer')}>✕</span>}
            </button>
          );
        })}
      </div>
      {!done && (
        <p className="qz__prize">
          <span className="chip__pack is-ready">
            <MiniPack />
          </span>
          {tr('Bonne réponse :', 'Right answer:')} <b>{tr('+1 booster gratuit', '+1 free booster')}</b>
        </p>
      )}
      {done && (
        <div className={`qz__result${right ? ' is-right' : ''}`}>
          <p className="qz__verdict">
            {right ? tr('Bravo !', 'Well done!') : tr(`Raté : ${t(question.choices[0]).toLowerCase()} !`, `Not quite: ${t(question.choices[0]).toLowerCase()}!`)} <span>{t(question.why)}</span>
          </p>
          {right ? (
            <div className="qz__won">
              <span className="chip__pack is-ready qz__won-pack">
                <MiniPack />
              </span>
              <span className="qz__won-text">
                {(won?.boosters ?? (streak === QUIZ_STREAK ? 2 : 1)) > 1
                  ? tr(`Série de ${QUIZ_STREAK} jours : +2 boosters gratuits`, `${QUIZ_STREAK}-day streak: +2 free boosters`)
                  : tr('+1 booster gratuit gagné', '+1 free booster won')}
                {!!won?.credits && <small>{tr(`Réserve pleine : changé en ${formatBalles(won.credits)}`, `Stock full: turned into ${formatBalles(won.credits)}`)}</small>}
              </span>
              {!won?.credits && (
                <button type="button" className="btn btn--primary btn--sm" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
                  {tr('Ouvrir', 'Open')}
                </button>
              )}
            </div>
          ) : (
            <p className="qz__consol">{tr(`+${formatBalles(QUIZ_CONSOLATION)} · nouvelle question demain`, `+${formatBalles(QUIZ_CONSOLATION)} · new question tomorrow`)}</p>
          )}
        </div>
      )}
    </section>
  );
}

function ActuPhoto({ animal }: { animal: string }) {
  const athlete = ATHLETES_BY_ID[animal];
  const photo = usePhoto(athlete);
  return photo.src ? <img src={photo.src} alt={athlete.last} /> : null;
}

export function ActuDuJour() {
  const today = useToday();
  const actu = useMemo(() => actuOf(today), [today]);
  const [open, setOpen] = useState(false);
  if (!actu) return null;
  const credit = actu.image ? actu.image.credit : actu.animal ? photoCredit(actu.animal)?.author : undefined;
  return (
    <section className="panel ac cv" aria-labelledby="actu-title">
      <div className="ac__img">
        {actu.image ? <img src={`${import.meta.env.BASE_URL}actus/${actu.image.file}`} alt={t(actu.image.alt)} /> : actu.animal ? <ActuPhoto animal={actu.animal} /> : null}
        <span className="ac__tag">📰 {tr('Actu du jour', 'Today’s news')}</span>
        {credit && <span className="ac__credit">{tr('Photo', 'Photo')} {credit}</span>}
      </div>
      <div className="ac__body">
        <h3 id="actu-title" className="ac__title">{t(actu.titre)}</h3>
        <p className="ac__lead">{t(actu.chapo)}</p>
        {open && <p className="ac__more">{t(actu.suite)}</p>}
        <div className="ac__foot">
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => setOpen((o) => !o)}>
            {open ? tr('Moins', 'Less') : tr('Lire la suite', 'Read more')}
          </button>
          <a className="ac__source" href={actu.source.url} target="_blank" rel="noreferrer">
            {actu.source.nom} · {shortDate(actu.source.date)} ↗
          </a>
        </div>
      </div>
    </section>
  );
}
