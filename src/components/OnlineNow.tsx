import { useEffect, useState } from 'react';
import { onlinePlayers, type OnlinePlayer } from '../account/presence';
import { PRESENCE_EVERY } from '../store/presence';
import { useAccount } from '../store/account';
import { useUi } from '../store/ui';
import { Avatar } from './Avatar';
import { Card } from './Card';
import { num, tr } from '../i18n';

// Accueil : les joueurs connectés à leur compte qui ont le jeu ouvert en ce moment, avec trois cartes de leur vitrine.
// Toucher un joueur ouvre sa collection (onglet Joueurs de la collection). Caché tant qu'aucun autre joueur n'est en ligne.

export function OnlineNow() {
  const me = useAccount((s) => s.session?.userId);
  const viewPlayer = useUi((s) => s.viewPlayer);
  const [players, setPlayers] = useState<OnlinePlayer[] | null>(null);

  useEffect(() => {
    let live = true;
    const load = () => void onlinePlayers().then((rows) => live && rows && setPlayers(rows));
    load();
    const id = window.setInterval(() => document.visibilityState === 'visible' && load(), PRESENCE_EVERY);
    return () => {
      live = false;
      window.clearInterval(id);
    };
  }, []);

  const others = (players ?? []).filter((p) => p.id !== me);
  if (!others.length) return null;

  return (
    <section className="panel online-now">
      <h2>
        <span className="live-dot" aria-hidden="true" /> {tr('En ligne maintenant', 'Online now')}{' '}
        <small>· {tr(`${others.length} joueur${others.length > 1 ? 's' : ''}`, `${others.length} player${others.length > 1 ? 's' : ''}`)}</small>
      </h2>
      <div className="online-now__row">
        {others.map((p) => (
          <button key={p.id} type="button" className="online-now__player" onClick={() => viewPlayer(p.id)} aria-label={tr(`Voir la collection de ${p.pseudo}`, `See ${p.pseudo}'s collection`)}>
            <Avatar athleteId={p.avatar} pseudo={p.pseudo} className="avatar--player" />
            <b>{p.pseudo}</b>
            {p.favorites.length > 0 && (
              <span className="online-now__cards">
                {p.favorites.slice(0, 3).map((face, i) => (
                  <Card key={i} card={face} size="xs" />
                ))}
              </span>
            )}
            <span className="muted small">
              {p.summary
                ? tr(`${num(p.summary.species)} espèces · ${num(p.summary.cards)} cartes`, `${num(p.summary.species)} species · ${num(p.summary.cards)} cards`)
                : tr('Voir sa collection', 'See their collection')}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
