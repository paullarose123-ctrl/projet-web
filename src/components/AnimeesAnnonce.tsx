import { useEffect, useState } from 'react';
import { Card } from './Card';
import { ANIMEES } from '../data/animees';
import { ATHLETES_BY_ID } from '../data/athletes';
import { useUi } from '../store/ui';
import { sfx } from '../audio/sfx';
import { tr } from '../i18n';

// Annonce de l'accueil : les cinq cartes Animées arrivent dans la Série 1. Elle reste jusqu'à fin janvier, et le
// joueur peut la fermer (retenu sur son appareil).

const HIDE_KEY = 'animalcards:annonce-animees';
const END = new Date(2027, 1, 1).getTime();
const IDS = Object.keys(ANIMEES);
/** l'ours au centre de l'éventail, le lynx et le renard à ses côtés */
const FAN = ['cerf', 'lynx-pardelle', 'ours-brun', 'renard-roux', 'hyene'].filter((id) => IDS.includes(id));

/** la largeur des cartes suit la feuille de style (--annonce-w, selon l'écran) */
const W = { ['--card-w' as string]: 'var(--annonce-w)' };

export type AnnonceLook = 'eventail' | 'vitrine' | 'vedette';

function hidden(): boolean {
  try {
    return localStorage.getItem(HIDE_KEY) === '1';
  } catch {
    return false;
  }
}

function names(): string {
  const list = FAN.map((id) => ATHLETES_BY_ID[id]?.last.toLowerCase() ?? id);
  return `${list.slice(0, -1).join(', ')} ${tr('et', 'and')} ${list[list.length - 1]}`;
}

export function AnimeesAnnonce({ look = 'eventail' }: { look?: AnnonceLook }) {
  const setTab = useUi((s) => s.setTab);
  const [closed, setClosed] = useState(hidden);
  if (closed || Date.now() >= END) return null;

  const close = () => {
    try {
      localStorage.setItem(HIDE_KEY, '1');
    } catch {
      // stockage indisponible : fermée pour cette visite
    }
    setClosed(true);
  };

  const text = (
    <div className="annonce-anim__text">
      <p className="eyebrow">{tr('Nouveau · Série 1', 'New · Series 1')}</p>
      <h2 id={`annonce-anim-${look}`}>{tr('5 nouvelles cartes disponibles dans la Série 1', '5 new cards available in Series 1')}</h2>
      <p className="annonce-anim__sub">
        {tr(
          <>
            Les cartes <b>Animées</b> prennent vie en vidéo : {names()}. Elles sortent de <b>tous les packs payants</b> de la
            boutique, encore plus rares qu’une Prime.
          </>,
          <>
            <b>Animated</b> cards come to life on video: {names()}. They come out of <b>every paid pack</b> in the shop,
            even rarer than a Prime.
          </>,
        )}
      </p>
      <div className="annonce-anim__cta">
        <button
          type="button"
          className="btn btn--primary"
          onClick={() => {
            sfx.whoosh();
            setTab('boutique');
          }}
        >
          {tr('Voir la boutique', 'Go to the shop')}
        </button>
        <button type="button" className="btn btn--ghost" onClick={() => setTab('collection')}>
          {tr('Les voir dans l’album', 'See them in the album')}
        </button>
      </div>
    </div>
  );

  return (
    <section className={`annonce-anim annonce-anim--${look} cv`} aria-labelledby={`annonce-anim-${look}`}>
      <button type="button" className="annonce-anim__close" aria-label={tr('Fermer l’annonce', 'Close the announcement')} onClick={close}>
        ×
      </button>
      {look === 'vitrine' ? (
        <>
          {text}
          <div className="annonce-anim__row" aria-hidden="true">
            {FAN.map((id) => (
              <div key={id} className="annonce-anim__slot">
                <Card card={{ athleteId: id, variant: 'anime' }} size="sm" style={W} />
              </div>
            ))}
          </div>
        </>
      ) : look === 'vedette' ? (
        <>
          <Vedette />
          {text}
        </>
      ) : (
        <>
          {text}
          <div className="annonce-anim__fan" aria-hidden="true">
            {FAN.map((id, index) => (
              <div key={id} className="annonce-anim__slot" style={{ ['--i' as string]: index - (FAN.length - 1) / 2 }}>
                <Card card={{ athleteId: id, variant: 'anime' }} size="sm" style={W} />
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

/** Une seule grande carte, qui passe d'une Animée à l'autre (une seule vidéo à la fois). */
function Vedette() {
  const [index, setIndex] = useState(2);
  useEffect(() => {
    const timer = window.setInterval(() => setIndex((i) => (i + 1) % FAN.length), 5000);
    return () => window.clearInterval(timer);
  }, []);
  return (
    <div className="annonce-anim__vedette">
      <div className="annonce-anim__star" key={FAN[index]}>
        <Card card={{ athleteId: FAN[index], variant: 'anime' }} size="md" style={W} />
      </div>
      <div className="annonce-anim__dots" role="tablist" aria-label={tr('Cartes Animées', 'Animated cards')}>
        {FAN.map((id, i) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={i === index}
            aria-label={ATHLETES_BY_ID[id]?.last ?? id}
            className={i === index ? 'is-on' : ''}
            onClick={() => setIndex(i)}
          />
        ))}
      </div>
    </div>
  );
}
