import { createRoot } from 'react-dom/client';
import '../styles/fonts.css';
import '../styles/base.css';
import '../styles/card.css';
import '../styles/app.css';
import { Card } from '../components/Card';
import { Logo } from '../components/Logo';

// Photo TikTok (1080 × 1920, capturée en 540 × 960 à ×2) : le jeu passe les 50 comptes créés.
// Au centre, la capture de l'accueil fournie (public/aq/capture.jpg), sur un fond uni.
// des cartes des trois séries : Hiver, Mexique, Animaux du monde (dont la Panthère des neiges en Reverse), Hiver
const FAN: [string, 'base' | 'reverse'][] = [
  ['hv-renard-polaire', 'base'],
  ['mx-jaguar', 'base'],
  ['lion', 'base'],
  ['panthere-des-neiges', 'reverse'],
  ['hv-ours-polaire', 'base'],
];

const css = `
  html, body { margin: 0; background: #0b1420; }
  .c50 { position: relative; width: 540px; height: 960px; overflow: hidden; color: #f7f3e6; background: #11213a; }
  .c50 .card::before, .c50 .card::after, .c50 .card__glint { display: none !important; }
  .c50__glow { position: absolute; left: 50%; top: 190px; width: 520px; height: 300px; transform: translate(-50%, -50%);
    background: radial-gradient(closest-side, rgba(255, 196, 90, .16), transparent); }
  .c50__logo { position: absolute; top: 34px; width: 100%; text-align: center; font-size: 42px; }
  .c50__big { position: absolute; top: 76px; width: 100%; text-align: center; font-family: var(--font-display);
    font-size: 200px; line-height: 1; letter-spacing: -0.02em;
    background: linear-gradient(180deg, #fff3c4 0%, #ffd36b 45%, #e89a2c 100%); -webkit-background-clip: text; background-clip: text; color: transparent;
    filter: drop-shadow(0 6px 0 #7a4a12) drop-shadow(0 18px 30px rgba(0,0,0,.55)); }
  .c50__title { position: absolute; top: 272px; width: 100%; text-align: center; font-family: var(--font-display); line-height: .95; text-transform: uppercase; }
  .c50__title b { display: block; font-weight: 400; font-size: 48px; color: #fff; text-shadow: 0 4px 14px rgba(0,0,0,.5); }
  .c50__title span { display: block; font-size: 50px; color: #8fd0a4; text-shadow: 0 4px 14px rgba(0,0,0,.5); }
  .c50__fan { position: absolute; top: 392px; left: 0; width: 100%; height: 190px; transform: scale(.78); transform-origin: 50% 0; }
  .c50__fan > div { position: absolute; top: 0; left: 50%; transform-origin: 50% 120%; filter: drop-shadow(0 10px 18px rgba(0,0,0,.6)); }
  .c50__shot { position: absolute; top: 566px; left: 62px; width: 444px; border-radius: 18px; overflow: hidden; transform: rotate(-2deg);
    border: 2px solid rgba(232,222,196,.35); box-shadow: 0 24px 50px rgba(0,0,0,.65), 0 0 0 6px rgba(143,208,164,.12); }
  .c50__shot img { display: block; width: 100%; }
  .c50__arrow { position: absolute; inset: 0; width: 540px; height: 960px; overflow: visible; filter: drop-shadow(2px 3px 3px rgba(0,0,0,.55)); }
  .c50__note { position: absolute; left: 20px; top: 822px; font-family: var(--font-display); font-size: 24px; color: #ffd36b; transform: rotate(-4deg); }
  .c50__merci { position: absolute; top: 880px; width: 100%; text-align: center; }
  .c50__pill { display: inline-block; padding: 9px 22px; border-radius: 999px; background: #8fd0a4; color: #0c1f14;
    font-family: var(--font-display); font-size: 25px; box-shadow: 0 8px 20px rgba(0,0,0,.45); }
`;


createRoot(document.getElementById('root')!).render(
  <>
    <style>{css}</style>
    <div className="c50" id="c50">
      <div className="c50__glow" />
      <div className="c50__logo"><Logo withPaw /></div>
      <div className="c50__big">50</div>
      <div className="c50__title"><b>comptes créés</b><span>sur le jeu !</span></div>
      <div className="c50__fan">
        {FAN.map(([id, variant], i) => {
          const k = i - 2;
          return (
            <div key={id} style={{ transform: `translateX(-50%) translateX(${k * 112}px) translateY(${Math.abs(k) * k * 0 + k * k * 12}px) rotate(${k * 10}deg)`, zIndex: 10 - Math.abs(k) }}>
              <Card card={{ athleteId: id, variant }} size="sm" />
            </div>
          );
        })}
      </div>
      <div className="c50__shot"><img src="/aq/capture.jpg" alt="" /></div>
      <svg className="c50__arrow" viewBox="0 0 540 960" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M 40 818 C 24 792, 28 764, 62 752 C 92 742, 122 740, 156 739" />
        <path d="M 136 723 L 158 739 L 137 757" />
      </svg>
      <div className="c50__note">et ça grimpe !</div>
      <div className="c50__merci"><span className="c50__pill">Merci ! Rejoins-nous : animalcards.fr</span></div>
    </div>
  </>,
);
