import { describe, expect, it } from 'vitest';
import { CARRY_KEY, loadRecords, noteEnding, RECORDS_KEY, takeCarry } from '../src/systems/records';
import type { SaveStore } from '../src/systems/save';

const memory = (): SaveStore & { data: Map<string, string> } => {
  const data = new Map<string, string>();
  return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v), removeItem: (k) => void data.delete(k) };
};

describe('records that outlive a save (round 12)', () => {
  it('remember each ending reached once, and every dream finished', () => {
    const store = memory();
    expect(loadRecords(store)).toEqual({ endings: [], finished: 0, achievements: [] });
    noteEnding(store, 'seal');
    noteEnding(store, 'herald');
    expect(noteEnding(store, 'seal')).toEqual({ endings: ['seal', 'herald'], finished: 3, achievements: [] });
    store.removeItem('lovecraft-souls-like/save'); // beginning anew forgets the save, not the records
    expect(loadRecords(store).endings).toEqual(['seal', 'herald']);
  });

  it('drops inherited names from achievements and the next journey', () => {
    const store = memory();
    store.setItem(RECORDS_KEY, JSON.stringify({ achievements: ['witch', 'constructor'] }));
    store.setItem(CARRY_KEY, JSON.stringify({ cycle: 1, hints: ['fight', 'constructor'], found: ['toString'] }));
    expect(loadRecords(store).achievements).toEqual(['witch']);
    expect(takeCarry(store)).toMatchObject({ hints: ['fight'], found: [] });
  });

  it('does not start a new journey from a damaged carry', () => {
    const store = memory();
    for (const raw of ['[]', '{}', '{"cycle":"unknown"}']) {
      store.setItem(CARRY_KEY, raw);
      expect(takeCarry(store)).toBeNull();
    }
  });

  it('shrug off a damaged record', () => {
    const store = memory();
    store.setItem(RECORDS_KEY, '{"endings":["seal","nonsense",3],"finished":-4}');
    expect(loadRecords(store)).toEqual({ endings: ['seal'], finished: 1, achievements: [] });
    store.setItem(RECORDS_KEY, 'not json');
    expect(loadRecords(store)).toEqual({ endings: [], finished: 0, achievements: [] });
    expect(loadRecords(null)).toEqual({ endings: [], finished: 0, achievements: [] });
  });
});
