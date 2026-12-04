import { describe, expect, it } from 'vitest';
import { progressOf } from '../account';

const save = (state: object) => JSON.stringify({ state, version: 1 });

describe('progression d’une sauvegarde', () => {
  it('ne recule pas quand on vend ses doublons', () => {
    const discovered = { lion: 1, tigre: 1 };
    const before = save({ actions: 10, discovered, collection: Array.from({ length: 500 }, (_, i) => ({ uid: String(i) })) });
    const after = save({ actions: 11, discovered, collection: [{ uid: '0' }, { uid: '1' }] });
    expect(progressOf(after)).toBeGreaterThan(progressOf(before));
  });
});
