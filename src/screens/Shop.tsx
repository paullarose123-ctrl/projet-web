import { useState } from 'react';
import { useGame } from '../store/game';
import { SPORTS, SPORT_ORDER } from '../data/sports';
import { RARITIES, RARITY_ORDER, habitatWeight, rarityOf } from '../engine/cards';
import { ICON_PACK_FIRST, ICON_PACK_PRIME_CHANCE, SHOP_PACKS, animeOdds, iconOdds, iconPool, habitatOdds, habitatPool, isHabitatPack, isIconPack, primeOdds, primePool, reverseOdds, serieOdds, sportPack, type PackDef } from '../engine/packs';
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
import { num, tr } from '../i18n';

function percent(value: number): string {
  if (value > 0 && value < 0.0001) return tr('< 0,01 %', '< 0.01%');
  return tr(`${num(value * 100, { maximumFractionDigits: value < 0.01 ? 2 : 1 })} %`, `${num(value * 100, { maximumFractionDigits: value < 0.01 ? 2 : 1 })}%`);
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
              {tr(`Carte ${def.number === 2 ? 'du Mexique' : 'de l’Hiver'} (Série ${def.number})`, `${def.number === 2 ? 'Mexico' : 'Winter'} card (Series ${def.number})`)}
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
      <span>{tr('Version Animée (vidéo)', 'Animated version (video)')}</span>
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
      <summary>{tr('Chances par carte', 'Odds per card')}</summary>
      <p className="small muted">{tr('1re carte : une Rare ou mieux', '1st card: a Rare or better')}</p>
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
      <p className="small muted">{tr('2e carte : une Légendaire, ou une version Prime', '2nd card: a Legendary, or a Prime version')}</p>
      <ul>
        <li className="rarity-row rarity-row--prime">
          <span className="rarity-dot" />
          <span>{tr('Version Prime', 'Prime version')}</span>
          <b>{percent(ICON_PACK_PRIME_CHANCE)}</b>
        </li>
        <li className="rarity-row rarity-row--legendaire">
          <span className="rarity-dot" />
          <span>{RARITIES.legendaire.name}</span>
          <b>{percent(1 - ICON_PACK_PRIME_CHANCE)}</b>
        </li>
      </ul>
      <p className="small muted">
        {tr(`3e carte : une Icône, parmi les ${iconPool(pack).length} espèces disparues de toutes les séries`, `3rd card: an Icon, among the ${iconPool(pack).length} extinct species of every series`)}
      </p>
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
  if (isHabitatPack(pack)) return <HabitatPackOdds pack={pack} />;
  const total = RARITY_ORDER.reduce((sum, id) => sum + pack.odds[id], 0);
  const prime = primeOdds(pack);
  return (
    <details className="odds">
      <summary>{tr('Chances par carte', 'Odds per card')}</summary>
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
            <span>{tr('Version Prime', 'Prime version')}</span>
            <b>{percent(prime)}</b>
          </li>
        )}
        <AnimeeRow pack={pack} />
        {iconOdds(pack) > 0 && (
          <li className="rarity-row rarity-row--icone">
            <span className="rarity-dot" />
            <span>{tr('Icône (espèce disparue)', 'Icon (extinct species)')}</span>
            <b>{percent(iconOdds(pack))}</b>
          </li>
        )}
        {reverseOdds(pack) > 0 && (
          <li className="rarity-row rarity-row--reverse">
            <span className="rarity-dot" />
            <span>{tr('Version Reverse', 'Reverse version')}</span>
            <b>{percent(reverseOdds(pack))}</b>
          </li>
        )}
        {/* la part de chaque série sortie après la première */}
        {mixed && <SerieShares pack={pack} />}
        {habitatOdds(pack) > 0 && !isIconPack(pack) && (
          <li className="rarity-row rarity-row--habitat">
            <span className="rarity-dot" />
            <span>{tr('Carte Habitat', 'Habitat card')}</span>
            <b>{percent(habitatOdds(pack))}</b>
          </li>
        )}
      </ul>
      {pack.guaranteed && (
        <p className="small muted">
          {pack.guaranteed.prime
            ? tr(`Dernière carte : une version Prime garantie, parmi les ${primePool(pack).length} individus célèbres.`, `Last card: a guaranteed Prime version, among the ${primePool(pack).length} famous individuals.`)
            : tr(`Dernière carte : ${RARITIES[pack.guaranteed.min].name} ou mieux garantie.`, `Last card: ${RARITIES[pack.guaranteed.min].name} or better guaranteed.`)}
        </p>
      )}
      {!isIconPack(pack) && (
        <p className="small muted">
          {tr('Seules les espèces vedettes existent en version Prime : un individu célèbre (Laïka, Keiko, Knut…).', 'Only star species exist in a Prime version: a famous individual (Laika, Keiko, Knut…).')}
        </p>
      )}
    </details>
  );
}

/** Pack Habitat : sa seule carte est un Habitat, de la rareté tirée selon le poids des Habitats (habitatWeight). */
function HabitatPackOdds({ pack }: { pack: PackDef }) {
  const habitats = habitatPool(pack);
  const total = habitats.reduce((sum, habitat) => sum + habitatWeight(habitat), 0);
  return (
    <details className="odds">
      <summary>{tr('Chances', 'Odds')}</summary>
      <ul>
        {RARITY_ORDER.slice()
          .reverse()
          .map((id) => ({ id, weight: habitats.filter((h) => rarityOf(h).id === id).reduce((sum, h) => sum + habitatWeight(h), 0) }))
          .filter(({ weight }) => weight > 0)
          .map(({ id, weight }) => (
            <li key={id} className={`rarity-row rarity-row--${id}`}>
              <span className="rarity-dot" />
              <span>{tr(`Habitat ${RARITIES[id].name}`, `${RARITIES[id].name} Habitat`)}</span>
              <b>{percent(weight / total)}</b>
            </li>
          ))}
      </ul>
      <p className="small muted">{tr(`Un Habitat garanti, parmi les ${habitats.length} grands lieux de la planète.`, `A guaranteed Habitat, among the planet’s ${habitats.length} great places.`)}</p>
    </details>
  );
}

function PackTile({ pack }: { pack: PackDef }) {
  const balles = useGame((s) => s.balles);
  // dès leur sortie, les cartes des séries suivantes se mêlent à celles de la Série 1 dans tous les packs
  const now = useNow(60_000);
  const mixed = isReleased(2, now) && serieOdds(pack, 2) > 0;
  const buy = useGame((s) => s.buyPack);
  const affordable = balles >= pack.price;
  return (
    <article className={`pack-tile pack-tile--${pack.tone}`}>
      <PackArt
        tone={pack.tone}
        name={pack.name}
        sport={pack.sport}
        size={pack.size}
        guarantee={
          pack.guaranteed &&
          (isIconPack(pack)
            ? tr('1 Icône garantie', '1 Icon guaranteed')
            : pack.guaranteed.habitat
              ? tr('1 Habitat garanti', '1 Habitat guaranteed')
              : pack.guaranteed.prime
              ? tr('1 Prime garantie', '1 Prime guaranteed')
              : tr(`1 ${RARITIES[pack.guaranteed.min].name} garantie`, `1 ${RARITIES[pack.guaranteed.min].name} guaranteed`))
        }
      />
      <div className="pack-tile__body">
        <h3>{pack.name}</h3>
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
          {tr('Acheter', 'Buy')} <Balles value={pack.price} />
        </button>
        {!affordable && <p className="small muted">{tr(`Il te manque ${num(pack.price - balles)} crédits.`, `You are ${num(pack.price - balles)} credits short.`)}</p>}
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
          <p className="eyebrow">{tr('Boutique', 'Shop')}</p>
          <h1>Packs</h1>
          <p className="muted">
            {tr('Tu as', 'You have')} <Balles value={balles} />.{' '}
            {tr(
              'Gagne des crédits en vendant sur le marché, en jouant des duels de records et en remplissant les objectifs.',
              'Earn credits by selling on the market, playing records duels and completing goals.',
            )}
            {hiver
              ? tr(' Les packs mêlent les cartes des trois séries : Animaux du monde, Mexique et Hiver.', ' Packs mix cards from all three series: Animals of the World, Mexico and Winter.')
              : mexique && tr(' Les packs mêlent les cartes de la Série 1 et de la Série 2 · Mexique.', ' Packs mix cards from Series 1 and Series 2 · Mexico.')}
          </p>
        </div>
      </header>
      <div className="pack-grid">
        {SHOP_PACKS.map((pack) => (
          <PackTile key={pack.id} pack={pack} />
        ))}
      </div>
      <section className="panel">
        <h2>{tr('Packs par famille', 'Packs by family')}</h2>
        <p className="muted small">
          {tr(
            '3 cartes d’une seule famille, jamais deux fois la même espèce, pour compléter ton album plus vite. Les espèces disparues de chaque famille (ses Icônes) y sortent très rarement : le Pack Icônes en garantit une.',
            '3 cards from a single family, never the same species twice, to complete your album faster. Each family’s extinct species (its Icons) come out very rarely: the Icons Pack guarantees one.',
          )}
        </p>
        <div className="sport-tabs" role="tablist" aria-label={tr('Choisir une famille', 'Choose a family')}>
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
          <PackTile pack={sportPack(sport)} />
        </div>
      </section>
    </div>
  );
}
