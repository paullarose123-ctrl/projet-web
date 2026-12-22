import { createRoot } from 'react-dom/client';
import '../styles/fonts.css';
import '../styles/base.css';
import '../styles/card.css';
import '../styles/app.css';
import '../styles/motion.css';
import { Card } from '../components/Card';
import { CardStats } from '../components/CardStats';

// Incrustation pour la vidéo à l'aquarium : la carte et sa fiche express côte à côte, sur fond transparent
// (promo/aquarium.html?id=poisson-clown), capturées puis posées sur la vidéo devant chaque espèce.
const id = new URLSearchParams(location.search).get('id') ?? 'poisson-clown';

const css = `
  html, body, #root { background: transparent !important; margin: 0; }
  body::before, body::after { display: none !important; }
  .aq { display: flex; align-items: flex-start; gap: 18px; padding: 20px; width: max-content; }
  .aq .card-stats { width: 400px; box-shadow: 0 18px 40px rgba(0,0,0,.55); }
  .aq .card-stats .encyclo, .aq .card-stats [class*="encyclo"] { display: none; }
  .aq .card { filter: drop-shadow(0 18px 30px rgba(0,0,0,.6)); }
`;

createRoot(document.getElementById('root')!).render(
  <>
    <style>{css}</style>
    <div className="aq" id="aq">
      <Card card={{ athleteId: id, variant: 'base' }} size="lg" />
      <CardStats card={{ athleteId: id, variant: 'base' }} />
    </div>
  </>,
);
