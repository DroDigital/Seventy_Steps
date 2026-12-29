// The night before the Court (2026-12-29; docs/OUTSIDENESS.md 9.5): kept beside the slot's save, overwritten only by another such night, and put
// back whole or not at all.
import { describe, expect, it } from 'vitest';
import { t } from '../src/core/i18n';
import { NIGHT_KEPT } from '../src/data/outsideKeys';
import { ROAD_QUEST } from '../src/data/roads';
import { endGame } from '../src/systems/endings';
import { createWorldGame } from '../src/systems/game';
import { backToNight, backupKey, clearSave, keepNight, nightKey, parseSave, peekNight, peekSave, saveGame, slotKey, type SaveStore } from '../src/systems/save';
import { stageOf, UNSTARTED } from '../src/systems/quests';
import { makeReady } from '../src/systems/roadLever';
import { nightNote, nightOffered } from '../src/ui/nightOffer';

function shelf(refuse: (key: string) => boolean = () => false): SaveStore & { held: Map<string, string> } {
  const held = new Map<string, string>();
  return {
    held,
    getItem: (k) => held.get(k) ?? null,
    setItem: (k, v) => {
      if (refuse(k)) throw new Error('full');
      held.set(k, v);
    },
    removeItem: (k) => void held.delete(k),
  };
}
const withEchoes = (n: number) => {
  const g = createWorldGame();
  g.player.echoes = n;
  return g;
};

describe('the night before the Court', () => {
  it('is kept beside the slot, and a later night takes its place', () => {
    const store = shelf();
    const g = withEchoes(11);
    expect(peekNight(store, 1)).toBeNull();
    expect(keepNight(g, store, 1)).toBe(true);
    expect(peekNight(store, 1)!.echoes).toBe(11);
    expect(peekNight(store, 1)!.told).toContain(NIGHT_KEPT);
    g.player.echoes = 12;
    keepNight(g, store, 1);
    expect(peekNight(store, 1)!.echoes).toBe(12);
    expect([...store.held.keys()], 'and nothing else is written').toEqual([nightKey(1)]);
    expect(peekNight(store, 2)).toBeNull();
  });

  it('an ended dream writes none, and leaves the one that stands', () => {
    const store = shelf();
    const g = withEchoes(11);
    keepNight(g, store, 1);
    endGame(g, 'seal');
    g.player.echoes = 99;
    expect(keepNight(g, store, 1)).toBe(false);
    expect(peekNight(store, 1)!.echoes).toBe(11);
  });

  it('stands through a new journey in its slot, and other slots know nothing of it', () => {
    const store = shelf();
    keepNight(withEchoes(11), store, 2);
    clearSave(store, 2);
    expect(peekNight(store, 2)!.echoes).toBe(11);
    expect(nightOffered(store, 2), 'offered for the empty slot').toBe(true);
    expect(nightOffered(store, 1)).toBe(false);
    saveGame(withEchoes(3), store, 2);
    expect(nightOffered(store, 2), 'and past a journey that has none of its own').toBe(true);
  });

  it('is put back in the place of the save and of its backup, and is still there after', () => {
    const store = shelf();
    const g = withEchoes(11);
    keepNight(g, store, 1);
    saveGame(g, store, 1);
    expect(nightOffered(store, 1), 'in the middle of that night there is nothing to go back to').toBe(false);
    endGame(g, 'herald');
    g.player.echoes = 5;
    saveGame(g, store, 1);
    expect(nightOffered(store, 1)).toBe(true);
    expect(backToNight(store, 1)).toBe(true);
    const back = peekSave(store, 1)!;
    expect([back.echoes, back.ending ?? null]).toEqual([11, null]);
    const spare = store.getItem(backupKey(slotKey(1)));
    if (spare) expect(parseSave(spare)!.ending ?? null).toBeNull();
    expect(peekNight(store, 1)!.echoes).toBe(11);
  });

  it('a store that refuses leaves everything as it was', () => {
    let full = false;
    const store = shelf(() => full);
    const g = withEchoes(11);
    keepNight(g, store, 1);
    endGame(g, 'seal');
    saveGame(g, store, 1);
    const before = store.getItem(slotKey(1));
    full = true;
    expect(backToNight(store, 1)).toBe(false);
    expect(store.getItem(slotKey(1))).toBe(before);
    const other = withEchoes(1);
    expect(keepNight(other, store, 1)).toBe(false);
    expect(other.overworld!.told.has(NIGHT_KEPT), 'and it is not said to be kept').toBe(false);
  });

  it('the line under it says how near the next road was, of those he had heard of and never went', () => {
    const g = createWorldGame();
    makeReady(g, 'seal');
    makeReady(g, 'silver_key');
    expect(nightNote(g, 'seal', ['seal']), 'nothing is told of a road he never heard of').toBe(t('end.nightNote'));
    for (const id of ['seal', 'silver_key'] as const) if (stageOf(g, ROAD_QUEST[id]!) === UNSTARTED) g.overworld!.quests.set(ROAD_QUEST[id]!, 0);
    expect(nightNote(g, 'seal', ['seal'])).toMatch(/nine/i);
    expect(nightNote(g, 'silver_key', ['silver_key'])).toMatch(/seven|eight|nine|1\d/i);
    expect(nightNote(g, 'seal', ['seal', 'silver_key', 'herald'])).toBe(t('end.nightNote'));
  });
});
