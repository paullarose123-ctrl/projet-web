import { createRoot } from 'react-dom/client';
import '../styles/fonts.css';
import '../styles/base.css';
import '../styles/card.css';
import '../styles/app.css';
import { SITE_SCENE } from '../art/scenes';
import { Card } from '../components/Card';
import { Logo } from '../components/Logo';
import { Landscape } from '../components/PackScene';

// Photo TikTok (1080 × 1920, capturée en 540 × 960 à ×2) : le jeu passe les 50 comptes créés.
// Dans la direction artistique du flyer : le sous-bois de nuit du jeu, le logo crème, une phrase en italique.
// Au centre, la capture de l'accueil fournie (public/aq/capture.jpg), et une flèche dessinée vers le compteur.

// des cartes des trois séries : Hiver, Mexique, Animaux du monde (dont la Panthère des neiges en Reverse), Hiver
const FAN: [string, 'base' | 'reverse'][] = [
  ['hv-renard-polaire', 'base'],
  ['mx-jaguar', 'base'],
  ['lion', 'base'],
  ['panthere-des-neiges', 'reverse'],
  ['hv-ours-polaire', 'base'],
];

const css = `
  html, body { margin: 0; background: #0e1712; }
  .c50 { position: relative; width: 540px; height: 960px; overflow: hidden; color: #fff8ec; text-align: center;
    background: radial-gradient(ellipse at 50% 30%, #1b2a20, #0e1712 70%); font-family: var(--font-body); }
  .c50 .card::before, .c50 .card::after, .c50 .card__glint { display: none !important; }
  .c50__sky { position: absolute; inset: 0 0 auto; height: 560px;
    -webkit-mask-image: linear-gradient(#000 55%, transparent); mask-image: linear-gradient(#000 55%, transparent); }
  .c50__scene { display: block; width: 100%; height: 100%; opacity: .85; }
  .c50__logo { position: absolute; top: 30px; width: 100%; font-size: 58px; text-shadow: 0 6px 26px rgba(0,0,0,.55); }
  .c50__kicker { position: absolute; top: 98px; width: 100%; margin: 0; font-family: var(--font-card); font-style: italic;
    font-size: 21px; text-shadow: 0 2px 14px rgba(0,0,0,.7); }
  .c50__big { position: absolute; top: 128px; width: 100%; font-family: var(--font-display); font-size: 176px; line-height: 1;
    background: linear-gradient(180deg, #fffbe9 0%, #ffe39a 50%, #f0b24a 100%); -webkit-background-clip: text; background-clip: text; color: transparent;
    filter: drop-shadow(0 5px 0 #6b4a17) drop-shadow(0 16px 28px rgba(0,0,0,.6)); }
  .c50__title { position: absolute; top: 296px; width: 100%; margin: 0; font-family: var(--font-display); font-weight: 400;
    font-size: 42px; line-height: 1.02; text-shadow: 0 3px 14px rgba(0,0,0,.6); }
  .c50__title em { font-style: normal; color: #a9cf7e; }
  .c50__fan { position: absolute; top: 392px; left: 0; width: 100%; height: 190px; transform: scale(.76); transform-origin: 50% 0; }
  .c50__fan > div { position: absolute; top: 0; left: 50%; transform-origin: 50% 120%; filter: drop-shadow(0 12px 16px rgba(0,0,0,.6)); }
  .c50__shot { position: absolute; top: 560px; left: 62px; width: 444px; border-radius: 18px; overflow: hidden; transform: rotate(-2deg);
    box-shadow: 0 0 0 2px rgba(169,207,126,.45), 0 24px 50px rgba(0,0,0,.65); }
  .c50__shot img { display: block; width: 100%; }
  .c50__arrow { position: absolute; inset: 0; width: 540px; height: 960px; overflow: visible; filter: drop-shadow(2px 3px 3px rgba(0,0,0,.55)); }
  .c50__note { position: absolute; left: 18px; top: 802px; font-family: var(--font-card); font-style: italic; font-weight: 600;
    font-size: 23px; color: #ffe39a; transform: rotate(-4deg); text-shadow: 0 2px 10px rgba(0,0,0,.7); }
  .c50__cta { position: absolute; left: 40px; right: 40px; bottom: 26px; padding: 12px 18px; border-radius: 22px;
    background: rgba(239,232,214,.08); box-shadow: inset 0 0 0 2px rgba(169,207,126,.35); }
  .c50__cta b { display: block; font-family: var(--font-display); font-weight: 400; font-size: 24px; }
  .c50__cta span { display: block; font-family: var(--font-display); font-size: 27px; color: #a9cf7e; }
`;

createRoot(document.getElementById('root')!).render(
  <>
    <style>{css}</style>
    <div className="c50" id="c50">
      <div className="c50__sky">
        <Landscape className="c50__scene" scene={SITE_SCENE} seed="sous-bois" maxWidth={540} />
      </div>
      <div className="c50__logo"><Logo withPaw /></div>
      <p className="c50__kicker">Le jeu de cartes des animaux</p>
      <div className="c50__big">50</div>
      <h1 className="c50__title">comptes créés<br /><em>sur le jeu&nbsp;!</em></h1>
      <div className="c50__fan">
        {FAN.map(([id, variant], i) => {
          const k = i - 2;
          return (
            <div key={id} style={{ transform: `translateX(-50%) translateX(${k * 112}px) translateY(${k * k * 12}px) rotate(${k * 10}deg)`, zIndex: 10 - Math.abs(k) }}>
              <Card card={{ athleteId: id, variant }} size="sm" />
            </div>
          );
        })}
      </div>
      <div className="c50__shot"><img src="/aq/capture.jpg" alt="" /></div>
      <svg className="c50__arrow" viewBox="0 0 540 960" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M 40 812 C 24 786, 28 758, 62 746 C 92 736, 122 734, 156 733" />
        <path d="M 136 717 L 158 733 L 137 751" />
      </svg>
      <div className="c50__note">et ça grimpe !</div>
      <div className="c50__cta">
        <b>Merci ! Rejoins-nous gratuitement</b>
        <span>www.animalcards.fr</span>
      </div>
    </div>
  </>,
);
