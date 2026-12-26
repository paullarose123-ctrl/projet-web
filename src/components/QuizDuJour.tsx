import { useState } from 'react';
import { ATHLETES_BY_ID } from '../data/athletes';
import { usePhoto } from '../photos';
import { tr } from '../i18n';
import { MiniPack } from './MiniPack';

// MAQUETTE v3 : la question et l'actu biodiversité du jour, à la place de la pioche miracle (données d'exemple).
// Moins de texte : une image de l'animal, une question précise sur lui, 4 réponses en texte, le statut s'affiche en pastille, une phrase d'explication.

const QUESTION = {
  animal: 'renard-roux',
  text: 'Quel est le cri du renard ?',
  choices: [
    { id: 'glapit', label: 'Il glapit' },
    { id: 'brame', label: 'Il brame' },
    { id: 'hulule', label: 'Il hulule' },
    { id: 'barrit', label: 'Il barrit' },
  ],
  answer: 'glapit',
  pourquoi: 'Un cri aigu qu’on entend surtout l’hiver, à la saison des amours.',
};

const STREAK = 4;

export function QuizDuJour() {
  const [picked, setPicked] = useState<string | null>(null);
  const done = picked !== null;
  const right = picked === QUESTION.answer;
  const athlete = ATHLETES_BY_ID[QUESTION.animal];
  const photo = usePhoto(athlete);
  const good = QUESTION.choices.find((c) => c.id === QUESTION.answer)!;
  return (
    <section className="panel qz cv" aria-labelledby="quiz-title">
      <div className="qz__head">
        <h2 id="quiz-title">{tr('Question du jour', 'Question of the day')}</h2>
        <div className="qz__streak" aria-label={`${STREAK} jours de suite sur 7`}>
          {Array.from({ length: 7 }, (_, i) => (
            <i key={i} className={i < STREAK ? 'is-on' : i === STREAK ? 'is-today' : ''} />
          ))}
        </div>
      </div>
      <div className="qz__hero">
        {photo.src && <img src={photo.src} alt={athlete.last} />}
        <span className="qz__animal">{athlete.last}</span>
      </div>
      <p className="qz__q">{QUESTION.text}</p>
      <div className="qz__grid">
        {QUESTION.choices.map((c) => {
          const state = !done ? '' : c.id === QUESTION.answer ? ' is-right' : c.id === picked ? ' is-wrong' : ' is-dim';
          return (
            <button key={c.id} type="button" className={`qz-tile${state}`} disabled={done} onClick={() => setPicked(c.id)}>
              <span className="qz-tile__name">{c.label}</span>
              {state === ' is-right' && <span className="qz-tile__mark">✓</span>}
              {state === ' is-wrong' && <span className="qz-tile__mark">✕</span>}
            </button>
          );
        })}
      </div>
      {!done && (
        <p className="qz__prize">
          <span className="chip__pack is-ready"><MiniPack /></span>
          Bonne réponse : <b>+1 booster gratuit</b>
        </p>
      )}
      {done && (
        <div className={`qz__result${right ? ' is-right' : ''}`}>
          <p className="qz__verdict">{right ? 'Bravo !' : `Raté : ${good.label.toLowerCase()} !`} <span>{QUESTION.pourquoi}</span></p>
          {right ? (
            <div className="qz__won">
              <span className="chip__pack is-ready qz__won-pack"><MiniPack /></span>
              <span className="qz__won-text"><b>+1 booster</b> gratuit gagné</span>
              <button type="button" className="btn btn--primary btn--sm">Ouvrir</button>
            </div>
          ) : (
            <p className="qz__consol">+50 crédits · à demain</p>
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
