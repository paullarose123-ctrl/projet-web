import { call, type Session } from './supabase';

// Cadeaux de l'administrateur (table admin_gifts et fonctions admin_gift* de supabase/schema.sql) : un pack de la
// boutique ou des crédits offerts à un joueur. Son jeu le reçoit, l'ouvre, puis le confirme (admin_gift_done) pour ne jamais le
// recevoir deux fois.

export interface AdminGift {
  id: string;
  /** identifiant du pack de la boutique (src/engine/packs.ts), ou null pour des crédits */
  pack: string | null;
  /** crédits offerts (quand pack est null) */
  credits: number | null;
}

/** Les cadeaux de l'administrateur pas encore reçus. */
export async function adminGiftsMine(session: Session): Promise<AdminGift[]> {
  return call<AdminGift[]>('/rest/v1/rpc/admin_gifts_mine', { method: 'POST', token: session.accessToken, body: {} });
}

/** Ce cadeau est reçu (et la partie qui le contient est sauvegardée) : il ne reviendra plus. */
export async function adminGiftDone(session: Session, id: string): Promise<void> {
  await call<null>('/rest/v1/rpc/admin_gift_done', { method: 'POST', token: session.accessToken, body: { p_id: id } });
}
