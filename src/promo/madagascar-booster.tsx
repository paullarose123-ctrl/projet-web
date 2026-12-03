import { createRoot } from 'react-dom/client';
import type { ReactNode } from 'react';
import '../styles/fonts.css';
import '../styles/base.css';
import '../styles/card.css';
import '../styles/app.css';
import { PackArt } from '../components/PackArt';
import { PackArtHiver } from '../components/PackArtHiver';
import { PackArtMexique } from '../components/PackArtMexique';
import { PackArtMadagascar, type MadagascarVariant } from '../components/PackArtMadagascar';

// Planche des maquettes du booster de la Série 4 · Madagascar, à côté des boosters actuels.
// ?v=baobabs|foret|tsingy : un seul booster, en grand ; ?vue=comparaison : la planche complète.

const params = new URLSearchParams(location.search);
const one = params.get('v') as MadagascarVariant | null;
const big = params.get('taille');

const LABELS: Record<MadagascarVariant, [string, string]> = {
  baobabs: ['A · L’allée des baobabs', 'Heure dorée, piste de latérite, deux makis catta'],
  foret: ['B · La forêt humide', 'Ravinala dans la brume, propithèque en bond, caméléon panthère'],
  tsingy: ['C · Les tsingy à l’aube', 'Aiguilles de calcaire, maki catta qui prend le soleil'],
};

const Item = ({ title, sub, children, w = 300 }: { title: string; sub?: string; children: ReactNode; w?: number }) => (
  <figure style={{ margin: 0, width: w, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
    <div style={{ width: w }}>{children}</div>
    <figcaption style={{ textAlign: 'center', color: '#f3ead8', fontFamily: 'var(--font-body)' }}>
      <div style={{ fontWeight: 700, fontSize: 17 }}>{title}</div>
      {sub && <div style={{ opacity: 0.7, fontSize: 13, marginTop: 4, maxWidth: w }}>{sub}</div>}
    </figcaption>
  </figure>
);

function Page() {
  const bg = { minHeight: '100vh', background: 'radial-gradient(circle at 50% 20%, #24352c, #0c1410 70%)', padding: '40px 44px', boxSizing: 'border-box' as const };
  if (one) {
    return (
      <div style={{ ...bg, display: 'grid', placeItems: 'center', padding: 50 }}>
        <div style={{ width: Number(big ?? 520) }}>
          <PackArtMadagascar variant={one} />
        </div>
      </div>
    );
  }
  const row = { display: 'flex', gap: 44, justifyContent: 'center', alignItems: 'flex-start' };
  const h = { color: '#ffd07a', fontFamily: 'var(--font-body)', fontWeight: 700, fontSize: 22, margin: '0 0 22px', letterSpacing: '0.02em' };
  return (
    <div style={bg}>
      <h2 style={h}>Boosters actuels</h2>
      <div style={{ ...row, marginBottom: 46 }}>
        <Item title="Série 1 · Animaux du monde" w={230}>
          <PackArt tone="bronze" name="Booster gratuit" title="Animaux du monde" />
        </Item>
        <Item title="Série 2 · Mexique" w={230}>
          <PackArtMexique kicker="Booster" />
        </Item>
        <Item title="Série 3 · Hiver" w={230}>
          <PackArtHiver kicker="Booster" />
        </Item>
      </div>
      <h2 style={h}>Propositions · Série 4 · Madagascar</h2>
      <div style={row}>
        {(Object.keys(LABELS) as MadagascarVariant[]).map((v) => (
          <Item key={v} title={LABELS[v][0]} sub={LABELS[v][1]}>
            <PackArtMadagascar variant={v} kicker="Booster" />
          </Item>
        ))}
      </div>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<Page />);
