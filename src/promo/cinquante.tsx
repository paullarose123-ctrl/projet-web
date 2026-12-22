import { createRoot } from 'react-dom/client';
import '../styles/fonts.css';
import '../styles/base.css';
import '../styles/card.css';
import '../styles/app.css';
import { Card } from '../components/Card';
import { Logo } from '../components/Logo';

// Photo TikTok (1080 × 1920, capturée en 540 × 960 à ×2) : le jeu passe les 50 comptes créés.
// Au centre, la capture de l'accueil fournie (public/aq/capture.jpg), avec le compteur entouré à la main.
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
  .c50 { position: relative; width: 540px; height: 960px; overflow: hidden; color: #f7f3e6;
    background: radial-gradient(120% 60% at 50% 34%, #1f3b5c 0%, #142a44 38%, #0c1726 75%, #08101b 100%); }
  .c50__dots i { position: absolute; border-radius: 50%; background: #dfe9f5; }
  .c50__logo { position: absolute; top: 44px; width: 100%; text-align: center; font-size: 46px; }
  .c50__big { position: absolute; top: 92px; width: 100%; text-align: center; font-family: var(--font-display);
    font-size: 215px; line-height: 1; letter-spacing: -0.02em;
    background: linear-gradient(180deg, #fff3c4 0%, #ffd36b 45%, #e89a2c 100%); -webkit-background-clip: text; background-clip: text; color: transparent;
    filter: drop-shadow(0 6px 0 #7a4a12) drop-shadow(0 18px 30px rgba(0,0,0,.55)); }
  .c50__title { position: absolute; top: 300px; width: 100%; text-align: center; font-family: var(--font-display); line-height: .95; text-transform: uppercase; }
  .c50__title b { display: block; font-weight: 400; font-size: 50px; color: #fff; text-shadow: 0 4px 14px rgba(0,0,0,.5); }
  .c50__title span { display: block; font-size: 52px; color: #8fd0a4; text-shadow: 0 4px 14px rgba(0,0,0,.5); }
  .c50__fan { position: absolute; top: 418px; left: 0; width: 100%; height: 200px; transform: scale(.82); transform-origin: 50% 0; }
  .c50__fan > div { position: absolute; top: 0; left: 50%; transform-origin: 50% 120%; filter: drop-shadow(0 10px 18px rgba(0,0,0,.6)); }
  .c50__shot { position: absolute; top: 604px; left: 26px; width: 488px; border-radius: 20px; overflow: hidden; transform: rotate(-2deg);
    border: 2px solid rgba(232,222,196,.35); box-shadow: 0 24px 50px rgba(0,0,0,.65), 0 0 0 6px rgba(143,208,164,.12); }
  .c50__shot img { display: block; width: 100%; }
  .c50__ring { position: absolute; top: 604px; left: 26px; width: 488px; height: 258px; transform: rotate(-2deg); overflow: visible; }
  .c50__merci { position: absolute; top: 890px; width: 100%; text-align: center; }
  .c50__pill { display: inline-block; padding: 9px 22px; border-radius: 999px; background: #8fd0a4; color: #0c1f14;
    font-family: var(--font-display); font-size: 25px; box-shadow: 0 8px 20px rgba(0,0,0,.45); }
`;

const rand = (i: number, n: number) => Math.abs((Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1);
const dots = Array.from({ length: 34 }, (_, i) => {
  const s = 2 + rand(i, 3) * 6;
  return <i key={i} style={{ left: `${rand(i, 1) * 100}%`, top: `${rand(i, 2) * 100}%`, width: s, height: s, opacity: 0.25 + rand(i, 4) * 0.5 }} />;
});

createRoot(document.getElementById('root')!).render(
  <>
    <style>{css}</style>
    <div className="c50" id="c50">
      <div className="c50__dots">{dots}</div>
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
      <svg className="c50__ring" viewBox="0 0 488 258" fill="none" stroke="#fff" strokeWidth="4.5" strokeLinecap="round">
        <path d="M 84 187 C 80 168, 140 160, 252 160 C 368 161, 420 170, 416 189 C 412 207, 330 213, 240 212 C 146 211, 80 205, 84 187 C 88 175, 126 165, 168 163" />
      </svg>
      <div className="c50__merci"><span className="c50__pill">Merci ! Rejoins-nous : animalcards.fr</span></div>
    </div>
  </>,
);
