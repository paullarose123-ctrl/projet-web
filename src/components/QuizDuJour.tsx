import { useState } from 'react';
import { ATHLETES_BY_ID } from '../data/athletes';
import { usePhoto } from '../photos';
import { tr } from '../i18n';

// MAQUETTE v2 : la question et l'actu biodiversité du jour, à la place de la pioche miracle (données d'exemple).
// Moins de texte : on répond en touchant une photo, le statut s'affiche en pastille, une phrase d'explication.

const QUESTION = {
  text: tr('Lequel est en danger critique ?', 'Which one is critically endangered?'),
  choices: [
    { id: 'renard-roux', uicn: 'LC' },
    { id: 'herisson', uicn: 'NT' },
    { id: 'gorille', uicn: 'CR' },
    { id: 'ecureuil-roux', uicn: 'LC' },
  ],
  answer: 'gorille',
  pourquoi: 'Braconnage et déforestation : il en reste très peu.',
};

const STREAK = 4;

function Tile({ id, uicn, state, onPick, disabled }: { id: string; uicn: string; state: string; onPick: () => void; disabled: boolean }) {
  const athlete = ATHLETES_BY_ID[id];
  const photo = usePhoto(athlete);
  return (
    <button type="button" className={`qz-tile${state}`} disabled={disabled} onClick={onPick}>
      {photo.src && <img src={photo.src} alt="" loading="lazy" />}
      <span className="qz-tile__name">{athlete.last}</span>
      {state && <span className={`qz-uicn qz-uicn--${uicn}`}>{uicn}</span>}
      {state === ' is-right' && <span className="qz-tile__mark">✓</span>}
      {state === ' is-wrong' && <span className="qz-tile__mark">✕</span>}
    </button>
  );
}

export function QuizDuJour() {
  const [picked, setPicked] = useState<string | null>(null);
  const done = picked !== null;
  const right = picked === QUESTION.answer;
  return (
    <section className="panel qz cv" aria-labelledby="quiz-title">
      <div className="qz__head">
        <h2 id="quiz-title">{tr('Question du jour', 'Question of the day')}</h2>
        <span className="qz__gift" title={tr('Bonne réponse : un booster gratuit', 'Right answer: a free booster')}>🎁 Booster</span>
      </div>
      <div className="qz__streak" aria-label={`${STREAK} jours de suite sur 7`}>
        {Array.from({ length: 7 }, (_, i) => (
          <i key={i} className={i < STREAK ? 'is-on' : i === STREAK ? 'is-today' : ''} />
        ))}
        <span>{STREAK}/7</span>
      </div>
      <p className="qz__q">{QUESTION.text}</p>
      <div className="qz__grid">
        {QUESTION.choices.map((c) => {
          const state = !done ? '' : c.id === QUESTION.answer ? ' is-right' : c.id === picked ? ' is-wrong' : ' is-dim';
          return <Tile key={c.id} id={c.id} uicn={c.uicn} state={state} disabled={done} onPick={() => setPicked(c.id)} />;
        })}
      </div>
      {done && (
        <div className={`qz__result${right ? ' is-right' : ''}`}>
          <p className="qz__verdict">{right ? 'Bravo !' : 'Raté !'} <span>{QUESTION.pourquoi}</span></p>
          {right ? (
            <button type="button" className="btn btn--primary qz__cta">🎁 Ouvrir mon booster</button>
          ) : (
            <p className="qz__consol">+50 🪙 · à demain</p>
          )}
        </div>
      )}
    </section>
  );
}

export function ActuDuJour() {
  const [open, setOpen] = useState(false);
  return (
    <section className="panel ac cv" aria-labelledby="actu-title">
      <div className="ac__img">
        <img src={`${import.meta.env.BASE_URL}actu-wisdom.webp`} alt="Wisdom et son partenaire sur l'atoll de Midway" />
        <span className="ac__tag">📰 Actu du jour</span>
        <span className="ac__credit">Photo Kiah Walker / USFWS</span>
      </div>
      <div className="ac__body">
        <h3 id="actu-title" className="ac__title">Wisdom, 75 ans, prépare encore un nid</h3>
        <p className="ac__lead">Le plus vieil oiseau sauvage connu est de retour à Midway.</p>
        {open && (
          <p className="ac__more">
            Baguée en 1956, cette femelle albatros de Laysan a déjà élevé une trentaine de poussins. Elle a été revue avec un nouveau partenaire.
          </p>
        )}
        <div className="ac__foot">
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => setOpen((o) => !o)}>
            {open ? 'Moins' : 'Lire la suite'}
          </button>
          <a className="ac__source" href="https://www.futura-sciences.com/planete/actualites/oiseaux-1956-ornithologue-bague-wisdom-imaginer-cet-albatros-lui-survivrait-70-ans-plus-tard-elle-prepare-encore-nid-140161/" target="_blank" rel="noreferrer">
            Futura · 14 déc. ↗
          </a>
        </div>
      </div>
    </section>
  );
}
