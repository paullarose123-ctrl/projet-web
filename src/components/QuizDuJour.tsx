import { useState } from 'react';
import { Card } from './Card';
import { tr } from '../i18n';

// MAQUETTE : la question et l'actu biodiversité du jour, à la place de la pioche miracle (données d'exemple).

interface Choice {
  id: string;
  label: string;
  statut: string;
}

const QUESTION = {
  theme: tr('Espèces menacées', 'Threatened species'),
  text: tr('Lequel de ces animaux est en danger critique d’extinction ?', 'Which of these animals is critically endangered?'),
  choices: [
    { id: 'renard-roux', label: 'Renard roux', statut: 'Préoccupation mineure' },
    { id: 'herisson', label: 'Hérisson', statut: 'Quasi menacé' },
    { id: 'gorille', label: 'Gorille', statut: 'En danger critique' },
    { id: 'ecureuil-roux', label: 'Écureuil roux', statut: 'Préoccupation mineure' },
  ] as Choice[],
  answer: 'gorille',
  explication:
    'Les deux espèces de gorille sont classées « en danger critique » sur la Liste rouge de l’UICN : braconnage, déforestation et épidémies comme Ebola. Surprise : le hérisson d’Europe est passé « quasi menacé » en 2024.',
};

export function QuizDuJour() {
  const [picked, setPicked] = useState<string | null>(null);
  const done = picked !== null;
  const right = picked === QUESTION.answer;
  return (
    <section className="panel quiz cv" aria-labelledby="quiz-title">
      <div className="quiz__head">
        <h2 id="quiz-title">{tr('Question du jour', 'Question of the day')}</h2>
        <span className="quiz__streak" title={tr('Jours de suite', 'Days in a row')}>
          <i className="pm-spark" /> <b>4</b> / 7 {tr('jours', 'days')}
        </span>
      </div>
      <p className="quiz__theme">{QUESTION.theme}</p>
      <p className="quiz__q">{QUESTION.text}</p>
      <div className="quiz__choices">
        {QUESTION.choices.map((c) => {
          const state = !done ? '' : c.id === QUESTION.answer ? ' is-right' : c.id === picked ? ' is-wrong' : ' is-dim';
          return (
            <button key={c.id} type="button" className={`quiz__choice${state}`} disabled={done} onClick={() => setPicked(c.id)}>
              <span className="quiz__name">{c.label}</span>
              {done && <span className="quiz__statut">{c.statut}</span>}
            </button>
          );
        })}
      </div>
      {!done && <p className="quiz__hint">{tr('Une seule chance. Bonne réponse : un booster gratuit.', 'One try. Right answer: a free booster.')}</p>}
      {done && (
        <div className="quiz__result">
          <div className="quiz__card">
            <Card card={{ athleteId: QUESTION.answer, variant: 'base' } as never} size="xs" />
          </div>
          <div className="quiz__expl">
            <p className={`quiz__verdict${right ? ' is-right' : ''}`}>{right ? 'Bonne réponse !' : 'Raté, c’était le gorille.'}</p>
            <p>{QUESTION.explication}</p>
            {right ? (
              <button type="button" className="btn btn--primary">Ouvrir mon booster gratuit</button>
            ) : (
              <p className="quiz__consol">+50 crédits pour avoir essayé. Nouvelle question demain.</p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

export function ActuDuJour() {
  return (
    <section className="panel actu cv" aria-labelledby="actu-title">
      <div className="quiz__head">
        <h2 id="actu-title">{tr('Actu biodiversité', 'Biodiversity news')}</h2>
        <span className="quiz__date">26 déc.</span>
      </div>
      <article className="actu__item">
        <p className="quiz__theme">Oiseaux · Océan Pacifique</p>
        <h3 className="actu__title">À au moins 75 ans, l’albatros Wisdom prépare encore un nid</h3>
        <p className="actu__text">
          Baguée en 1956, cette femelle albatros de Laysan est le plus vieil oiseau sauvage connu. Elle vient d’être revue sur l’atoll de Midway avec un nouveau partenaire, en train de préparer un nid. Elle a déjà élevé une trentaine de poussins.
        </p>
        <a className="actu__source" href="https://www.futura-sciences.com/planete/actualites/oiseaux-1956-ornithologue-bague-wisdom-imaginer-cet-albatros-lui-survivrait-70-ans-plus-tard-elle-prepare-encore-nid-140161/" target="_blank" rel="noreferrer">
          Source : Futura Sciences, 14 décembre 2026 ↗
        </a>
      </article>
    </section>
  );
}
