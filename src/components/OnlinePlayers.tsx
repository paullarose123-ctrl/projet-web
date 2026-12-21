import { usePresence } from '../store/presence';
import { num, plural, tr } from '../i18n';

// Les joueurs du moment : combien ont le jeu ouvert en ce moment, combien sont passés depuis minuit
// (avec ou sans compte), les comptes créés, et les pseudos des joueurs du jour. Visible des seuls administrateurs ;
// caché tant que le serveur n'a pas répondu.

export function OnlinePlayers({ compact = false, className = '' }: { compact?: boolean; className?: string }) {
  const online = usePresence((s) => s.online);
  const today = usePresence((s) => s.today);
  const accounts = usePresence((s) => s.accounts);
  const accountsToday = usePresence((s) => s.accountsToday);
  const accountsWeek = usePresence((s) => s.accountsWeek);
  const players = usePresence((s) => s.players);
  const guests = usePresence((s) => s.guests);
  const playersToday = usePresence((s) => s.playersToday);
  const guestsToday = usePresence((s) => s.guestsToday);
  if (online === null || today === null) return null;
  // on compte au moins le joueur lui-même
  const now = Math.max(1, online);
  const day = Math.max(now, today);
  const label = tr(
    `${now} ${plural(now, 'joueur', 'joueurs')} en ligne, ${day} ${plural(day, 'joueur', 'joueurs')} aujourd’hui`,
    `${now} ${plural(now, 'player', 'players')} online, ${day} ${plural(day, 'player', 'players')} today`,
  );

  // les pseudos des joueurs du jour, ceux en ligne d'abord, et combien sont venus sans compte ; tant que la base n'est
  // pas à jour, seulement ceux en ligne
  const isDay = playersToday !== null;
  const list = playersToday ?? players?.map((pseudo) => ({ pseudo, online: true })) ?? null;
  const others = (isDay ? guestsToday : guests) ?? 0;
  const onlineNames = (list ?? []).filter((p) => p.online).map((p) => p.pseudo);
  const names = [onlineNames.join(', '), (guests ?? 0) > 0 ? tr(`${guests} sans compte`, `${guests} without an account`) : ''].filter(Boolean).join(' · ');
  const dayNames = (list ?? []).map((p) => p.pseudo).join(', ');

  if (compact) {
    return (
      <span className={`players-online players-online--compact ${className}`} role="status" aria-label={label} title={names ? `${label}\n${names}` : label}>
        <span className="live-dot" aria-hidden="true" />
        <b key={now} className="players-online__count">
          {num(now)}
        </b>
        <span className="players-online__unit">{tr('en ligne', 'online')}</span>
      </span>
    );
  }

  return (
    <>
      <section className={`players-online ${className}`} role="status" aria-label={label}>
        <span className="players-online__stat players-online__stat--live">
          <span className="live-dot" aria-hidden="true" />
          <b key={now} className="players-online__count">
            {num(now)}
          </b>
          <span className="players-online__unit">{tr(`${plural(now, 'joueur', 'joueurs')} en ligne`, `${plural(now, 'player', 'players')} online`)}</span>
        </span>
        <span className="players-online__sep" aria-hidden="true" />
        <span className="players-online__stat" title={tr('Joueurs venus au moins une fois depuis minuit', 'Players who came at least once since midnight')}>
          <b key={day} className="players-online__count">
            {num(day)}
          </b>
          <span className="players-online__unit">{tr('aujourd’hui', 'today')}</span>
        </span>
        {accounts !== null && (
          <>
            <span className="players-online__sep" aria-hidden="true" />
            <span
              className="players-online__stat"
              title={tr(
                `Comptes créés : ${accountsToday ?? 0} depuis minuit, ${accountsWeek ?? 0} sur 7 jours`,
                `Accounts created: ${accountsToday ?? 0} since midnight, ${accountsWeek ?? 0} over 7 days`,
              )}
            >
              <b key={accounts} className="players-online__count">
                {num(accounts)}
              </b>
              <span className="players-online__unit">
                {tr(
                  `${plural(accounts, 'compte', 'comptes')} · +${accountsToday ?? 0} aujourd’hui · +${accountsWeek ?? 0} en 7 j`,
                  `${plural(accounts, 'account', 'accounts')} · +${accountsToday ?? 0} today · +${accountsWeek ?? 0} in 7 days`,
                )}
              </span>
            </span>
          </>
        )}
      </section>
      {list !== null && (list.length > 0 || others > 0) && (
        <p
          className="players-online__names"
          aria-label={
            isDay ? tr(`Aujourd’hui : ${dayNames}. En ligne : ${names}`, `Today: ${dayNames}. Online: ${names}`) : tr(`En ligne : ${names}`, `Online: ${names}`)
          }
        >
          <span className="players-online__names-title">{isDay ? tr('Aujourd’hui', 'Today') : tr('En ligne', 'Online')}</span>
          {list.map(({ pseudo, online: on }) => (
            <span key={pseudo} className={`players-online__name${on ? ' is-online' : ''}`} title={on ? tr('En ligne', 'Online') : undefined}>
              {on && <span className="live-dot" aria-hidden="true" />}
              {pseudo}
            </span>
          ))}
          {others > 0 && <span className="players-online__guests">{tr(`+ ${others} sans compte`, `+ ${others} without an account`)}</span>}
        </p>
      )}
    </>
  );
}
