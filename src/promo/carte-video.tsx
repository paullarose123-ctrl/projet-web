import { createRoot } from 'react-dom/client';
import '../styles/fonts.css';
import '../styles/base.css';
import '../styles/card.css';
import '../styles/app.css';
import { Card } from '../components/Card';

// Maquette d'une carte animée : la carte du renard polaire (Série 3 · Hiver) avec une vraie vidéo en boucle à la place
// de sa photo. Vidéo : « Arctic fox (Vulpes lagopus) », Emma (Flickr), CC BY-SA 2.0, via Wikimedia Commons ; extrait de
// 1,8 seconde monté en aller-retour.

const VIDEO = { mp4: '/videos/hv-renard-polaire.mp4', webm: '/videos/hv-renard-polaire.webm' };

function Page() {
  return (
    <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 40, background: 'radial-gradient(ellipse at 50% 40%, #1d3561, #0a1322 70%)' }}>
      <div style={{ display: 'flex', gap: 48, alignItems: 'center' }}>
        <figure style={{ margin: 0, display: 'grid', gap: 14, justifyItems: 'center' }}>
          <Card card={{ athleteId: 'hv-renard-polaire', variant: 'base' }} size="xl" tilt />
          <figcaption style={{ color: '#cfe2f4', font: '600 15px var(--font-body)' }}>Carte normale (photo)</figcaption>
        </figure>
        <figure style={{ margin: 0, display: 'grid', gap: 14, justifyItems: 'center' }}>
          <Card card={{ athleteId: 'hv-renard-polaire', variant: 'base' }} size="xl" tilt video={VIDEO} />
          <figcaption style={{ color: '#ffe2a8', font: '600 15px var(--font-body)' }}>Carte animée (vraie vidéo)</figcaption>
        </figure>
      </div>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(<Page />);
