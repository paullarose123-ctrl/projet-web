import { useState } from 'react';
import { useGame } from '../store/game';
import { SPORTS, SPORT_ORDER } from '../data/sports';
import { RARITIES, RARITY_ORDER } from '../engine/cards';
import { ICON_PACK_FIRST, ICON_PACK_PRIME_CHANCE, SHOP_PACKS, animeOdds, iconOdds, iconPool, habitatOdds, isIconPack, primeOdds, primePool, reverseOdds, serieOdds, sportPack, type PackDef } from '../engine/packs';
import type { SportId } from '../engine/types';
import { PackArt } from '../components/PackArt';
import { Balles } from '../components/Balles';
import { SportIcon } from '../components/SportIcon';
import { Landscape } from '../components/PackScene';
import { SCREEN_SCENES } from '../art/scenes';
import { sfx } from '../audio/sfx';
import { isReleased, releasedSeries } from '../engine/series';
import { useNow } from '../hooks/useNow';
import { SaisonHead } from '../components/Saison';

function percent(value: number): string {
  if (value > 0 && value < 0.0001) return '< 0,01 %';
  return `${(value * 100).toLocaleString('fr-FR', { maximumFractionDigits: value < 0.01 ? 2 : 1 })} %`;
}

/** Part de chaque série sortie après la première dans un pack. */
function SerieShares({ pack }: { pack: PackDef }) {
  return (
    <>
      {releasedSeries()
        .filter((def) => def.number > 1 && serieOdds(pack, def.number) > 0)
        .map((def) => (
          <li key={def.number} className={`rarity-row rarity-row--serie-${def.number}`}>
            <span className="rarity-dot" />
            <span>
              Carte {def.number === 2 ? 'du Mexique' : 'de l’Hiver'} (Série {def.number})
            </span>
            <b>{percent(serieOdds(pack, def.number))}</b>
          </li>
        ))}
    </>
  );
}

function AnimeeRow({ pack }: { pack: PackDef }) {
  if (animeOdds(pack) <= 0) return null;
  return (
    <li className="rarity-row rarity-row--anime">
      <span className="rarity-dot" />
      <span>Version Animée (vidéo)</span>
      <b>{percent(animeOdds(pack))}</b>
    </li>
  );
}

/** Pack Icônes : ce que donne chacune de ses trois cartes. */
function IconPackOdds({ pack, mixed }: { pack: PackDef; mixed: boolean }) {
  const first = Object.entries(ICON_PACK_FIRST) as [keyof typeof RARITIES, number][];
  const total = first.reduce((sum, [, odds]) => sum + odds, 0);
  return (
    <details className="odds">
      <summary>Chances par carte</summary>
      <p className="small muted">1re carte : une Rare ou mieux</p>
      <ul>
        {first
          .slice()
          .reverse()
          .map(([id, odds]) => (
            <li key={id} className={`rarity-row rarity-row--${id}`}>
              <span className="rarity-dot" />
              <span>{RARITIES[id].name}</span>
              <b>{percent(odds / total)}</b>
            </li>
          ))}
        <AnimeeRow pack={pack} />
      </ul>
      <p className="small muted">2e carte : une Légendaire, ou une version Prime</p>
      <ul>
        <li className="rarity-row rarity-row--prime">
          <span className="rarity-dot" />
          <span>Version Prime</span>
          <b>{percent(ICON_PACK_PRIME_CHANCE)}</b>
        </li>
        <li className="rarity-row rarity-row--legendaire">
          <span className="rarity-dot" />
          <span>{RARITIES.legendaire.name}</span>
          <b>{percent(1 - ICON_PACK_PRIME_CHANCE)}</b>
        </li>
      </ul>
      <p className="small muted">3e carte : une Icône, parmi les {iconPool(pack).length} espèces disparues de toutes les séries</p>
      {mixed && (
        <ul>
          <SerieShares pack={pack} />
        </ul>
      )}
    </details>
  );
}

function Odds({ pack, mixed }: { pack: PackDef; mixed: boolean }) {
  if (isIconPack(pack)) return <IconPackOdds pack={pack} mixed={mixed} />;
  const total = RARITY_ORDER.reduce((sum, id) => sum + pack.odds[id], 0);
  const prime = primeOdds(pack);
  return (
    <details className="odds">
      <summary>Chances par carte</summary>
      <ul>
        {RARITY_ORDER.slice()
          .reverse()
          .filter((id) => pack.odds[id] > 0)
          .map((id) => (
            <li key={id} className={`rarity-row rarity-row--${id}`}>
              <span className="rarity-dot" />
              <span>{RARITIES[id].name}</span>
              <b>{percent(pack.odds[id] / total)}</b>
            </li>
          ))}
        {prime > 0 && (
          <li className="rarity-row rarity-row--prime">
            <span className="rarity-dot" />
            <span>Version Prime</span>
            <b>{percent(prime)}</b>
          </li>
        )}
        <AnimeeRow pack={pack} />
        {iconOdds(pack) > 0 && (
          <li className="rarity-row rarity-row--icone">
            <span className="rarity-dot" />
            <span>Icône (espèce disparue)</span>
            <b>{percent(iconOdds(pack))}</b>
          </li>
        )}
        {reverseOdds(pack) > 0 && (
          <li className="rarity-row rarity-row--reverse">
            <span className="rarity-dot" />
            <span>Version Reverse</span>
            <b>{percent(reverseOdds(pack))}</b>
          </li>
        )}
        {/* la part de chaque série sortie après la première */}
        {mixed && <SerieShares pack={pack} />}
        {habitatOdds(pack) > 0 && !isIconPack(pack) && (
          <li className="rarity-row rarity-row--habitat">
            <span className="rarity-dot" />
            <span>Carte Habitat</span>
            <b>{percent(habitatOdds(pack))}</b>
          </li>
        )}
      </ul>
      {pack.guaranteed && (
        <p className="small muted">
          {pack.guaranteed.prime
            ? `Dernière carte : une version Prime garantie, parmi les ${primePool(pack).length} individus célèbres.`
            : `Dernière carte : ${RARITIES[pack.guaranteed.min].name} ou mieux garantie.`}
        </p>
      )}
      {!isIconPack(pack) && <p className="small muted">Seules les espèces vedettes existent en version Prime : un individu célèbre (Laïka, Keiko, Knut…).</p>}
    </details>
  );
}

function PackTile({ pack }: { pack: PackDef }) {
  const balles = useGame((s) => s.balles);
  // dès leur sortie, les cartes des séries suivantes se mêlent à celles de la Série 1 dans tous les packs
  const now = useNow(60_000);
  const mixed = isReleased(2, now) && serieOdds(pack, 2) > 0;
  // séries dont le pack donne des cartes
  const series = releasedSeries(now).filter((def) => def.number === 1 || serieOdds(pack, def.number) > 0);
  const allSeries = series.length === releasedSeries(now).length;
  const buy = useGame((s) => s.buyPack);
  const affordable = balles >= pack.price;
  return (
    <article className={`pack-tile pack-tile--${pack.tone}`}>
      <PackArt
        tone={pack.tone}
        name={pack.name}
        sport={pack.sport}
        size={pack.size}
        guarantee={pack.guaranteed && (isIconPack(pack) ? '1 Icône garantie' : pack.guaranteed.prime ? '1 Prime garantie' : `1 ${RARITIES[pack.guaranteed.min].name} garantie`)}
      />
      <div className="pack-tile__body">
        <h3>{pack.name}</h3>
        {mixed && (
          <p className="series-mix">{allSeries ? 'Toutes les séries' : `Séries ${series.map((def) => def.number).join(' et ')}`}</p>
        )}
        <p className="muted small">{pack.tagline}</p>
        <Odds pack={pack} mixed={mixed} />
        <button
          type="button"
          className="btn btn--primary"
          disabled={!affordable}
          onClick={() => {
            if (buy(pack.id)) sfx.whoosh();
          }}
        >
          Acheter <Balles value={pack.price} />
        </button>
        {!affordable && <p className="small muted">Il te manque {(pack.price - balles).toLocaleString('fr-FR')} crédits.</p>}
      </div>
    </article>
  );
}

export function ShopScreen() {
  const [sport, setSport] = useState<SportId>('felins');
  const balles = useGame((s) => s.balles);
  // dès leur sortie, les cartes des séries suivantes se mêlent à celles de la Série 1 dans tous les packs
  const now = useNow(60_000);
  const mexique = isReleased(2, now);
  const hiver = isReleased(3, now);
  return (
    <div className="screen">
      <header className="screen__head screen__head--art">
        <Landscape className="screen__art" scene={SCREEN_SCENES.boutique} seed="boutique" />
        <SaisonHead seed="boutique" />
        <div>
          <p className="eyebrow">Boutique</p>
          <h1>Packs</h1>
          <p className="muted">
            Tu as <Balles value={balles} />. Gagne des crédits en vendant sur le marché, en jouant des duels de records et en remplissant les objectifs.
            {hiver
              ? ' Les packs mêlent les cartes des trois séries : Animaux du monde, Mexique et Hiver.'
              : mexique && ' Les packs mêlent les cartes de la Série 1 et de la Série 2 · Mexique.'}
          </p>
        </div>
      </header>
      <div className="pack-grid">
        {SHOP_PACKS.map((pack) => (
          <PackTile key={pack.id} pack={pack} />
        ))}
      </div>
      <section className="panel">
        <h2>Packs par famille</h2>
        <p className="muted small">3 cartes d’une seule famille, jamais deux fois la même espèce, pour compléter ton album plus vite. Les espèces disparues de chaque famille (ses Icônes) y sortent très rarement : le Pack Icônes en garantit une.</p>
        <div className="sport-tabs" role="tablist" aria-label="Choisir une famille">
          {SPORT_ORDER.map((id) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={sport === id}
              className={`sport-tab${sport === id ? ' is-active' : ''}`}
              style={{ ['--sport' as string]: SPORTS[id].color }}
              onClick={() => setSport(id)}
            >
              <SportIcon sport={id} />
              <span>{SPORTS[id].name}</span>
            </button>
          ))}
        </div>
        <div className="pack-grid pack-grid--single">
          <PackTile pack={sportPack(sport, SPORTS[sport].name)} />
        </div>
      </section>
    </div>
  );
}
