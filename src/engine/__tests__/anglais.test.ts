import { describe, expect, it } from 'vitest';
import { ATHLETES } from '../../data/athletes';
import { CARDS_EN, ROLES_EN } from '../../data/en';

// Chaque carte a son texte anglais (data/en) : une nouvelle carte doit y être ajoutée, avec son milieu de vie.
describe('cartes en anglais', () => {
  it('chaque carte a son nom et son anecdote en anglais', () => {
    const missing = ATHLETES.filter((a) => !CARDS_EN[a.id]?.n || !CARDS_EN[a.id]?.f).map((a) => a.id);
    expect(missing).toEqual([]);
  });

  it('chaque milieu de vie a sa traduction', () => {
    const missing = [...new Set(ATHLETES.filter((a) => !CARDS_EN[a.id]?.r && !ROLES_EN[a.roleFr ?? a.role]).map((a) => a.roleFr ?? a.role))];
    expect(missing).toEqual([]);
  });

  it('aucune traduction ne vise une carte qui n’existe pas', () => {
    const ids = new Set(ATHLETES.map((a) => a.id));
    expect(Object.keys(CARDS_EN).filter((id) => !ids.has(id))).toEqual([]);
  });

  it('les cartes avec une histoire Prime, un surnom ou une protection ont leur anglais', () => {
    const missing = ATHLETES.filter((a) => {
      const en = CARDS_EN[a.id];
      return (a.prime && !en?.p) || (a.nick && !en?.k) || (a.habitat?.protection && !en?.o) || (a.habitat && !en?.s);
    }).map((a) => a.id);
    expect(missing).toEqual([]);
  });
});
