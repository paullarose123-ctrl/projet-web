import { useMemo, useState } from 'react';
import { ATHLETES_BY_ID } from '../data/athletes';
import { t } from '../data/quiz';
import { photoCredit, usePhoto } from '../photos';
import cadrageBandeau from '../data/cadrage-bandeau.json';
import { useGame, formatBalles, packById } from '../store/game';
import { useNow } from '../hooks/useNow';
import { dayKey } from '../engine/daily';
import { EMPTY_QUIZ, QUIZ_CONSOLATION, QUIZ_STREAK, actuOf, currentStreak, questionOf, quizPackOf } from '../engine/quiz';
import { sfx } from '../audio/sfx';
import { PackArt } from './PackArt';
import { tr } from '../i18n';

// Accueil, entre les objectifs et la collection : l'actu biodiversité du jour (une vraie information, avec sa photo
// et sa source) puis la question du jour (une question précise sur un animal, illustrée par la photo de sa carte,
// avec 4 réponses ; la bonne ouvre aussitôt le pack de la boutique du jour). Voir engine/quiz.ts, data/quiz.ts et data/actus.ts.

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
  const athlete = ATHLETES_BY_ID[question.animal];
  const photo = usePhoto(athlete);
  const picked = quiz.day === today ? quiz.picked : null;
  const done = picked !== null;
  const right = picked === 0;
  const streak = currentStreak(quiz, today);
  // la série affichée : complète le jour où elle vient de se finir, sinon ce qu'il en reste
  const pack = packById(quizPackOf(today));
  const packName = pack?.name ?? '';
  const packIcon = pack && <PackArt tone={pack.tone} name={pack.name} size={pack.size} />;
  const pips = streak >= QUIZ_STREAK && quiz.lastRight !== today ? 0 : streak;

  const pick = (choice: number) => {
    const result = answer(choice);
    if (!result) return;
    if (!result.right) sfx.click();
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
          {photo.src && <BandeauPhoto src={photo.src} alt={athlete.last} animal={question.animal} />}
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
          <span className="qz__pack"><span className="qz__pack-art">{packIcon}</span></span>
          <span>
            {tr('Bonne réponse :', 'Right answer:')} <b>{tr(`un ${packName} ouvert aussitôt`, `a ${packName} opened right away`)}</b>
          </span>
        </p>
      )}
      {done && (
        <div className={`qz__result${right ? ' is-right' : ''}`}>
          <p className="qz__verdict">
            {right ? tr('Bravo !', 'Well done!') : tr(`Raté : ${t(question.choices[0]).toLowerCase()} !`, `Not quite: ${t(question.choices[0]).toLowerCase()}!`)} <span>{t(question.why)}</span>
          </p>
          {right ? (
            <div className="qz__won">
              <span className="qz__pack qz__pack--won"><span className="qz__pack-art">{packIcon}</span></span>
              <span className="qz__won-text">
                {streak === QUIZ_STREAK && quiz.lastRight === today
                  ? tr(`Série de ${QUIZ_STREAK} jours : deux packs ouverts (${packName})`, `${QUIZ_STREAK}-day streak: two packs opened (${packName})`)
                  : tr(`${packName} gagné et ouvert`, `${packName} won and opened`)}
              </span>
            </div>
          ) : (
            <p className="qz__consol">{tr(`+${formatBalles(QUIZ_CONSOLATION)} · nouvelle question demain`, `+${formatBalles(QUIZ_CONSOLATION)} · new question tomorrow`)}</p>
          )}
        </div>
      )}
    </section>
  );
}

/**
 * Cadrage d'une photo de carte (portrait 600 × 800) montrée en bandeau large, dans data/cadrage-bandeau.json :
 * - un nombre : la hauteur gardée, 0 = le haut de la photo, 100 = le bas (30 par défaut) ;
 * - [haut, part] : pour un animal trop haut pour le bandeau (les bois du cerf), la photo est moins zoomée : on montre
 *   la part de sa hauteur indiquée (0,5 = la moitié) à partir de « haut » (en % de la hauteur), et les côtés laissés
 *   libres sont remplis par la même photo floutée.
 */
const CADRAGE_BANDEAU = cadrageBandeau as unknown as Record<string, number | [number, number]>;

function BandeauPhoto({ src, alt, animal }: { src: string; alt: string; animal: string }) {
  const cadrage = CADRAGE_BANDEAU[animal] ?? 30;
  if (typeof cadrage === 'number') return <img src={src} alt={alt} style={{ objectPosition: `center ${cadrage}%` }} />;
  const [top, part] = cadrage;
  return (
    <>
      <img src={src} alt="" aria-hidden className="bandeau__flou" />
      <img src={src} alt={alt} className="bandeau__zoom" style={{ height: `${100 / part}%`, top: `${-top / part}%` }} />
    </>
  );
}

function ActuPhoto({ animal }: { animal: string }) {
  const athlete = ATHLETES_BY_ID[animal];
  const photo = usePhoto(athlete);
  return photo.src ? <BandeauPhoto src={photo.src} alt={athlete.last} animal={animal} /> : null;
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
        {actu.image ? <img src={`${import.meta.env.BASE_URL}actus/${actu.image.file}`} alt={t(actu.image.alt)} style={{ objectPosition: `center ${actu.image.cadrage ?? 50}%` }} /> : actu.animal ? <ActuPhoto animal={actu.animal} /> : null}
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
