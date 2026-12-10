import { ATHLETES } from '../data/athletes';
import { SPORTS, SPORT_ORDER } from '../data/sports';
import { Card } from '../components/Card';
import { Flag, FLAG_CODES } from '../components/Flag';
import { SportIcon } from '../components/SportIcon';
import { RARITIES, collectionNumber, isIcon, rarityOf, rarityScore } from '../engine/cards';
import { FREE_PACK, SHOP_PACKS, sportPack } from '../engine/packs';
import { PackArt } from '../components/PackArt';
import { CardBack } from '../components/CardBack';
import { CardBackHiver } from '../components/CardBackHiver';
import { CardBackPhotographes } from '../components/CardBackPhotographes';
import { MEXICO_SCENES, MexicoBackdrop, type MexicoScene } from '../components/MexicoBackdrop';
import { DivisionBadge } from '../components/DivisionBadge';
import { DIVISION_NUMBERS } from '../engine/divisions';

// Page de contrôle visuel (#galerie) : un échantillon de cartes, les emblèmes des familles et tous les drapeaux.
const SAMPLE = ['lion', 'tigre', 'elephant', 'loup', 'orque', 'requin-blanc', 'panda', 'gorille', 'aigle-royal', 'crocodile-du-nil', 'berger-allemand', 'chat', 'axolotl', 'pieuvre', 'kangourou', 'fourmi'];
// une espèce par famille, pour vérifier les emblèmes et les noms longs
const FAMILIES = ['manul', 'fennec', 'ours-lippu', 'aye-aye', 'okapi', 'saiga', 'rat-taupe-nu', 'ornithorynque', 'narval', 'raie-manta', 'coelacanthe', 'harfang', 'macareux', 'cameleon', 'phyllobate', 'mante-religieuse', 'crevette-mante', 'alpaga', 'rhinoceros-noir-de-l-ouest'];

/**
 * Ordre de revue des cartes : famille par famille (ordre du jeu), de la plus rare à la plus commune comme dans l'album,
 * puis les Habitats. Sert à la planche de revue (#toutes-les-cartes).
 */
export function reviewOrder() {
  const byAlbum = (a: (typeof ATHLETES)[number], b: (typeof ATHLETES)[number]) =>
    rarityOf(b).order - rarityOf(a).order || rarityScore(b) - rarityScore(a) || a.last.localeCompare(b.last, 'fr');
  return [
    ...SPORT_ORDER.flatMap((sport) => ATHLETES.filter((a) => a.sport === sport && !a.habitat).sort(byAlbum)),
    ...ATHLETES.filter((a) => a.habitat).sort(byAlbum),
  ];
}

/**
 * Toutes les cartes du jeu, dans l'ordre de revue (#toutes-les-cartes), pour les captures de la planche ;
 * #serie-2 : seulement celles de la Série 2 (Mexique), dans l'ordre de leur numéro.
 */
export function AllCards({ serie }: { serie?: number }) {
  const cards = serie
    ? ATHLETES.filter((a) => (a.serie ?? 1) === serie).sort((a, b) => collectionNumber(a).localeCompare(collectionNumber(b), 'fr', { numeric: true }))
    : reviewOrder();
  // après les cartes d'une série : ses versions Prime, puis la Reverse de chaque carte qui en a une (Rares, Épiques,
  // Légendaires)
  const variants = serie
    ? [
        ...cards.filter((a) => a.prime).map((a) => ({ athleteId: a.id, variant: 'prime' as const })),
        ...cards
          .filter((c) => !c.habitat && !isIcon(c) && ['rare', 'epique', 'legendaire'].includes(rarityOf(c).id))
          .map((a) => ({ athleteId: a.id, variant: 'reverse' as const })),
      ]
    : [];
  return (
    <div id="toutes" style={{ padding: 16, display: 'flex', flexWrap: 'wrap', gap: 14 }}>
      {cards.map((a) => (
        <Card key={a.id} card={{ athleteId: a.id, variant: 'base' }} size="md" />
      ))}
      {variants.map((card) => (
        <Card key={`${card.athleteId}-${card.variant}`} card={card} size="md" className="is-variant" />
      ))}
    </div>
  );
}

export function Gallery() {
  const sample = SAMPLE.map((id) => ATHLETES.find((a) => a.id === id)!).filter(Boolean);
  // une espèce actuelle par rareté (bronze → légende), pour comparer les matières
  const tiers = (['commune', 'peu-commune', 'rare', 'epique', 'legendaire'] as const)
    .map((id) => ATHLETES.find((a) => !isIcon(a) && !a.habitat && rarityOf(a).id === id))
    .filter((a) => a !== undefined);
  return (
    <div style={{ padding: 24, display: 'grid', gap: 32 }}>
      <style>{'.gallery-icons svg { width: 40px; height: 40px; }'}</style>
      <section className="gallery-icons" style={{ display: 'flex', flexWrap: 'wrap', gap: 14 }}>
        {SPORT_ORDER.map((id) => (
          <figure key={id} style={{ margin: 0, width: 64, textAlign: 'center', fontSize: 10, color: SPORTS[id].color }}>
            <SportIcon sport={id} />
            <div>{SPORTS[id].short}</div>
          </figure>
        ))}
      </section>
      <section id="familles" style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
        {FAMILIES.map((id) => (
          <Card key={id} card={{ athleteId: id, variant: 'base' }} size="md" />
        ))}
      </section>
      <div style={{ width: 210, aspectRatio: '100 / 140' }}>
        <CardBack />
      </div>
      <section id="habitats" style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
        {ATHLETES.filter((a) => a.habitat).map((a) => (
          <Card key={a.id} card={{ athleteId: a.id, variant: 'base' }} size="md" />
        ))}
      </section>
      <section id="apercu" style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
        {['crocodile-du-nil', 'alligator', 'husky', 'requin-baleine', 'lion-de-l-atlas', 'loup-du-japon', 'conure-de-caroline', 'bison-du-caucase', 'habitat-amazonie', 'habitat-grande-barriere', 'habitat-banquise', 'habitat-camargue'].map((id) => (
          <Card key={id} card={{ athleteId: id, variant: 'base' }} size="md" />
        ))}
      </section>
      {/* une Reverse par rareté (Rare, Épique, Légendaire), chacune à côté de sa version classique */}
      <section id="reverse" style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
        {['flamant-rose', 'zebre', 'tigre'].flatMap((id) => [
          <Card key={`${id}-base`} card={{ athleteId: id, variant: 'base' }} size="lg" />,
          <Card key={`${id}-reverse`} card={{ athleteId: id, variant: 'reverse' }} size="lg" />,
        ])}
      </section>
      <section id="icones" style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
        {ATHLETES.filter((a) => a.retired && !a.habitat).map((a) => (
          <Card key={a.id} card={{ athleteId: a.id, variant: 'base' }} size="md" />
        ))}
      </section>
      <section id="boosters" style={{ display: 'flex', flexWrap: 'wrap', gap: 20 }}>
        {[FREE_PACK, ...SHOP_PACKS, ...SPORT_ORDER.map((id) => sportPack(id, SPORTS[id].name))].map((pack) => (
          <div key={pack.id} style={{ width: 190 }}>
            <PackArt
              tone={pack.tone}
              name={pack.name}
              sport={pack.sport}
              size={pack.size}
              guarantee={pack.guaranteed && (pack.guaranteed.prime ? '1 Prime garantie' : `1 ${RARITIES[pack.guaranteed.min].name} garantie`)}
            />
          </div>
        ))}
      </section>
      <section style={{ display: 'flex', flexWrap: 'wrap', gap: 20 }}>
        {tiers.map((a) => (
          <Card key={a.id} card={{ athleteId: a.id, variant: 'base' }} size="lg" />
        ))}
      </section>
      <section style={{ display: 'flex', flexWrap: 'wrap', gap: 20 }}>
        <Card card={{ athleteId: 'lion', variant: 'base' }} size="lg" />
        <Card card={{ athleteId: 'tigre', variant: 'base' }} size="lg" />
        <Card card={{ athleteId: 'lion-de-l-atlas', variant: 'base' }} size="lg" />
        <Card card={{ athleteId: 'akita', variant: 'prime' }} size="lg" />
        <Card card={{ athleteId: 'guepard', variant: 'base' }} size="lg" />
      </section>
      <section style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
        {sample.map((a) => (
          <Card key={a.id} card={{ athleteId: a.id, variant: 'base' }} size="md" />
        ))}
      </section>
      <section style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
        {sample.map((a) => (
          <Card key={a.id} card={{ athleteId: a.id, variant: 'base' }} size="sm" />
        ))}
      </section>
      <section style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
        {[...FLAG_CODES, 'GB-XYZ'].map((code) => (
          <figure key={code} style={{ margin: 0, width: 64, textAlign: 'center', fontSize: 10, color: '#9ba5bb' }}>
            <Flag code={code} className="gallery-flag" />
            {code}
          </figure>
        ))}
      </section>
    </div>
  );
}

/** Aperçu plein écran d'un décor d'ouverture du Mexique (#fonds-mexique=panteon, selva…). */
export function MexicoBackdropPreview({ scene }: { scene: string }) {
  const name = (MEXICO_SCENES as string[]).includes(scene) ? (scene as MexicoScene) : MEXICO_SCENES[0];
  return (
    <div className="opening__backdrop">
      <MexicoBackdrop className="opening__scene" scene={name} seed="aperçu" />
    </div>
  );
}

/** Les blasons des divisions (#divisions), de la plus basse au sommet, puis les états de l'échelle. */
export function DivisionBadges() {
  const numbers = DIVISION_NUMBERS;
  return (
    <div style={{ padding: 24, background: '#0e1712', minHeight: '100vh', display: 'grid', gap: 24 }}>
      <div id="blasons" style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 200px)', gap: 24 }}>
        {numbers.map((n) => (
          <DivisionBadge key={n} number={n} state={n === 5 ? 'current' : 'won'} />
        ))}
      </div>
      <div id="petits" style={{ display: 'flex', gap: 10 }}>
        {numbers.map((n) => (
          <div key={n} style={{ width: 64 }}>
            <DivisionBadge number={n} state={n > 6 ? 'won' : n === 6 ? 'current' : 'locked'} />
          </div>
        ))}
      </div>
    </div>
  );
}

/** Aperçu des cartes de la Série 4 · Photographes (#serie-4) : des cartes existantes, une par rareté, habillées en Série 4. */
export function Serie4Preview() {
  const order = ['commune', 'peu-commune', 'rare', 'epique', 'legendaire'];
  const picks = order
    .map((r) => ATHLETES.find((a) => !a.habitat && !isIcon(a) && (a.serie ?? 1) === 1 && rarityOf(a).id === r && ['renard-roux', 'loup', 'lynx', 'harfang', 'cerf', 'ecureuil-roux', 'martin-pecheur', 'tigre', 'lion', 'ours-brun', 'panda', 'orque'].includes(a.id)) ?? ATHLETES.find((a) => !a.habitat && !isIcon(a) && rarityOf(a).id === r))
    .filter((a): a is NonNullable<typeof a> => !!a);
  return (
    <div id="serie4" style={{ padding: 24, display: 'flex', flexWrap: 'wrap', gap: 18, background: '#0e1510' }}>
      {/* les dos, de la Série 1 à la Série 4, puis le dos de la Série 4 à côté d'une carte */}
      <div id="dos4" style={{ display: 'flex', gap: 18, padding: 8 }}>
        {[<CardBack key="1" />, <CardBackHiver key="3" />, <CardBackPhotographes key="4" />].map((back, i) => (
          <div key={i} style={{ width: 250, height: 350 }}>
            {back}
          </div>
        ))}
      </div>
      {/* une carte en grand, pour essayer la photo d'un membre */}
      <div id="grande4" style={{ display: 'flex', gap: 18 }}>
        {['h-flash', 'h-cartouche', 'h-molette', 'h-photographe', 'h-boitier'].map((v) => (
          <Card key={v} card={{ athleteId: 'aigle-royal', variant: 'base' }} size="xl" serie={4} className={v} />
        ))}
      </div>
      {picks.map((a) => (
        <Card key={a.id} card={{ athleteId: a.id, variant: 'base' }} size="lg" serie={4} />
      ))}
    </div>
  );
}
