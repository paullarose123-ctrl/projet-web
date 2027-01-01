// Planche des boosters et des dos de cartes, photographiée par scripts/boosters/textures.mjs pour l'ouverture en 3D.
import { createRoot } from 'react-dom/client';
import '../styles/fonts.css';
import '../styles/base.css';
import '../styles/card.css';
import '../styles/app.css';
import { PackArt } from '../components/PackArt';
import { CardBack } from '../components/CardBack';
import { CardBackMexique } from '../components/CardBackMexique';
import { CardBackHiver } from '../components/CardBackHiver';
import { CardBackPhotographes } from '../components/CardBackPhotographes';
import { FREE_PACK, FREE_PACK_HIVER, FREE_PACK_MEXIQUE, FREE_PACK_PHOTOGRAPHES, SHOP_PACKS, sportPack } from '../engine/packs';
import { SPORT_ORDER } from '../data/sports';
import { serieDef } from '../engine/series';
import { backKey, boosterKey } from '../components/boosterTextures';

const packs = [FREE_PACK, FREE_PACK_MEXIQUE, FREE_PACK_HIVER, FREE_PACK_PHOTOGRAPHES, ...SHOP_PACKS, ...SPORT_ORDER.map(sportPack)];
const backs = [
  { key: backKey(1), node: <CardBack /> },
  { key: backKey(1, true), node: <CardBack label={null} /> },
  { key: backKey(2), node: <CardBackMexique /> },
  { key: backKey(3), node: <CardBackHiver /> },
  { key: backKey(4), node: <CardBackPhotographes /> },
];

createRoot(document.getElementById('root')!).render(
  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 24, padding: 24 }}>
    {packs.map((pack) => {
      // même titre que dans l'ouverture : le booster gratuit de la Série 1 porte le nom de sa série
      const free = pack.name === 'Booster gratuit' || pack.name === 'Free booster';
      return (
        <div key={pack.id} data-shot={boosterKey(pack.tone, pack.sport, pack.name)} style={{ width: 384 }}>
          <PackArt tone={pack.tone} name={pack.name} title={free ? serieDef(pack.serie ?? 1).name : undefined} sport={pack.sport} size={pack.size} />
        </div>
      );
    })}
    {backs.map((b) => (
      <div key={b.key} data-shot={b.key} style={{ width: 256, height: 358, position: 'relative', borderRadius: 16, overflow: 'hidden' }}>
        {b.node}
      </div>
    ))}
  </div>,
);
