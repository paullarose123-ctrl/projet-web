import { describe, expect, it } from 'vitest';
import { ENCYCLOPEDIE } from '../../data/encyclopedie';
import { ENCYCLO_EN } from '../../data/en/encyclo';

// Chaque fiche « En savoir plus » a son texte anglais (data/en/encyclo*.ts) : une nouvelle fiche doit y être ajoutée.
describe('fiches en anglais', () => {
  it('chaque fiche a son menu, sa vie de groupe, ses petits et son anecdote en anglais', () => {
    const missing = Object.keys(ENCYCLOPEDIE).filter((id) => {
      const en = ENCYCLO_EN[id];
      return !en?.m || !en.s || !en.p || !en.d;
    });
    expect(missing).toEqual([]);
  });

  it('les menaces, notes et précisions de vitesse sont traduites', () => {
    const missing = Object.entries(ENCYCLOPEDIE).flatMap(([id, e]) => {
      const en = ENCYCLO_EN[id];
      return [
        ...(e.menaces && !en?.t ? [`${id}:menaces`] : []),
        ...(e.note && !en?.n ? [`${id}:note`] : []),
        ...(e.vitesse?.note && !en?.v ? [`${id}:vitesse`] : []),
      ];
    });
    expect(missing).toEqual([]);
  });

  it('aucune fiche anglaise orpheline', () => {
    expect(Object.keys(ENCYCLO_EN).filter((id) => !ENCYCLOPEDIE[id])).toEqual([]);
  });
});
