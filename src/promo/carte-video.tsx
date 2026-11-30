import { createRoot } from 'react-dom/client';
import '../styles/fonts.css';
import '../styles/base.css';
import '../styles/card.css';
import '../styles/app.css';
import { Card } from '../components/Card';

// Maquette d'une carte animée : une vraie vidéo en boucle à la place de la photo de la carte. ?animal=renard pour le
// renard polaire, sinon l'ours brun.
// Ours brun : vidéo Pexels n° 17368212 (licence Pexels, libre) ; 2,7 s montées en aller-retour.
// Renard polaire : « Arctic fox (Vulpes lagopus) », Emma (Flickr), CC BY-SA 2.0, via Wikimedia Commons ; 1,8 s en
// aller-retour.

const ANIMALS = {
  ours: { id: 'ours-brun', video: { mp4: '/videos/ours-brun.mp4', webm: '/videos/ours-brun.webm' } },
  renard: { id: 'hv-renard-polaire', video: { mp4: '/videos/hv-renard-polaire.mp4', webm: '/videos/hv-renard-polaire.webm' } },
};
const choice = new URLSearchParams(location.search).get('animal') === 'renard' ? ANIMALS.renard : ANIMALS.ours;

function Page() {
  return (
    <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 40, background: 'radial-gradient(ellipse at 50% 40%, #1d3561, #0a1322 70%)' }}>
      <div style={{ display: 'flex', gap: 48, alignItems: 'center' }}>
        <figure style={{ margin: 0, display: 'grid', gap: 14, justifyItems: 'center' }}>
          <Card card={{ athleteId: choice.id, variant: 'base' }} size="xl" tilt />
          <figcaption style={{ color: '#cfe2f4', font: '600 15px var(--font-body)' }}>Carte normale (photo)</figcaption>
        </figure>
        <figure style={{ margin: 0, display: 'grid', gap: 14, justifyItems: 'center' }}>
          <Card card={{ athleteId: choice.id, variant: 'base' }} size="xl" tilt video={choice.video} />
          <figcaption style={{ color: '#ffe2a8', font: '600 15px var(--font-body)' }}>Carte animée (vraie vidéo)</figcaption>
        </figure>
      </div>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(<Page />);
