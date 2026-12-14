import { describe, expect, it } from 'vitest';
import { START_SIGN } from '../src/data/sites';
import { LEVELS, PLAYER } from '../src/data/tuning';
import { signPlace, travel } from '../src/systems/checkpoints';
import { createWorldGame } from '../src/systems/game';
import { buyUpgrade, changeInsight } from '../src/systems/insight';
import { buyLevel, levelCost } from '../src/systems/levels';
import { setSanity } from '../src/systems/sanity';
import { backupKey, clearSave, loadSave, parseSave, peekSave, SAVE_KEY, saveGame, slotKey, snapshot, takeRecovery, type SaveData } from '../src/systems/save';
import { spawnDrop } from '../src/systems/spawn';
import { worldLayout } from '../src/world/placements';
import { run } from './worldHelpers';

/** A game with progress in every saved field. */
function played() {
  const g = createWorldGame();
  for (const id of ['arkham_streets', 'rlyeh_door', 'dream_wood']) g.overworld!.discovered.add(id);
  travel(g, 'rlyeh_door');
  run(g, 5);
  g.overworld!.slain.add('boss:cthulhu');
  g.overworld!.read.add('Necronomicon');
  g.player.echoes = 1234;
  const at = g.ecs.c.transform.get(g.player.id)!.pos;
  spawnDrop(g, 55, { x: at.x + 3, y: at.y, z: at.z });
  changeInsight(g, 5, 'debug', 'test');
  g.player.echoes += levelCost(0) + levelCost(1); // spent at once
  buyLevel(g, 'vigour');
  buyLevel(g, 'vigour');
  buyUpgrade(g, 'resolve');
  g.ecs.c.health.get(g.player.id)!.hp = 77;
  setSanity(g, 35);
  g.mind.seen.add('deep_one');
  g.player.laudanum = 1;
  g.player.stones = 3;
  g.player.reinforced.cane = 2;
  return g;
}

describe('save and load', () => {
  it('a save restores everything it holds', () => {
    const g = played();
    const saved = snapshot(g);
    const loaded = createWorldGame({ save: parseSave(JSON.stringify(saved))! });
    const again = snapshot(loaded);
    expect(again).toEqual({ ...saved, at: again.at });
    expect(again.at.x).toBeCloseTo(saved.at.x);
    expect(again.at.z).toBeCloseTo(saved.at.z);
    expect(loaded.mind.band).toBe('fractured');
    expect(loaded.ecs.c.health.get(loaded.player.id)!.max).toBe(PLAYER.hp + 2 * LEVELS.vigour.hp!);
    expect(loaded.player.checkpoint).toEqual(signPlace('rlyeh_door')!.rest);
    expect(loaded.overworld!.region).toBe('rlyeh');
  });

  it('read tomes stay read, and what insight shows is shown again', () => {
    const loaded = createWorldGame({ save: snapshot(played()) });
    expect([...loaded.ecs.c.tome.values()].map((t) => t.name)).not.toContain('Necronomicon');
    const door = [...loaded.ecs.c.piece].find(([, p]) => p.def.name === 'University Library: restricted')![0];
    expect(loaded.ecs.c.layer.get(door)!.shown).toBe(true); // insight 3 ≥ 1
  });

  it('rejects what a body cannot be rebuilt from, and mends a torn field without losing the run (2026-12-08)', () => {
    const good = JSON.stringify(snapshot(createWorldGame()));
    expect(parseSave(good)).not.toBeNull();
    expect(parseSave(null)).toBeNull();
    expect(parseSave('{not json')).toBeNull();
    const broken = (patch: Record<string, unknown>): string => JSON.stringify({ ...JSON.parse(good), ...patch });
    // the format, where it stands and the numbers it lives by: without these there is no run to mend
    expect(parseSave(broken({ version: 99 }))).toBeNull();
    expect(parseSave(broken({ echoes: 'lots' }))).toBeNull();
    expect(parseSave(broken({ at: { x: 1 } }))).toBeNull();
    // anything else: the field costs what it held, and the rest of the run stands
    expect(parseSave(broken({ discovered: [1, 2] }))!.discovered).toEqual([]);
    expect(parseSave(broken({ upgrades: { resolve: 'high' } }))!.upgrades).toEqual({});
    expect(parseSave(broken({ levels: { vigour: 'x' } }))!.levels).toEqual({}); // a torn map keeps its numbered entries, and there are none here
    expect(parseSave(broken({ drop: { x: 1, y: 2, z: 3 } }))!.drop).toBeNull();
    expect(parseSave(broken({ quests: { sleepers: 1, torn: 'x' } }))!.quests).toEqual({ sleepers: 1 }); // the good entries stay
    expect(parseSave(broken({ markers: [{ x: 1, z: 2 }, { x: 'a' }] }))!.markers).toEqual([{ x: 1, z: 2 }]);
    expect(parseSave(broken({ explored: { hub: 'AAAA', torn: 7 } }))!.explored).toEqual({ hub: 'AAAA' }); // a torn region costs that region alone
    expect(parseSave(broken({ explored: ['AAAA'] }))!.explored).toBeUndefined();
    const dropped = parseSave(broken({ ending: 'nonsense', mount: 'horse', sign: 7, named: 'many' }))!;
    expect([dropped.ending, dropped.mount, dropped.sign, dropped.named]).toEqual([undefined, undefined, undefined, undefined]);
    const mended = parseSave(broken({ discovered: [1, 2], quests: { torn: 'x' }, marker: { x: 'a' } }))!;
    expect(mended.echoes).toBe(JSON.parse(good).echoes);
    expect(createWorldGame({ save: mended }).player.echoes).toBe(JSON.parse(good).echoes); // and the run loads
  });

  it('only follows side quests that have started', () => {
    const save = { ...snapshot(createWorldGame()), quests: { zadok: -1 }, tracked: 'zadok' };
    expect(createWorldGame({ save }).overworld!.tracked).toBeNull();
  });

  it('ignores inherited names when restoring content IDs', () => {
    const save = { ...snapshot(createWorldGame()), quests: { constructor: 1 }, sold: { constructor: 2 }, arms: ['constructor'] };
    const g = createWorldGame({ save });
    expect(g.overworld!.quests.has('constructor')).toBe(false);
    expect(g.overworld!.sold.has('constructor')).toBe(false);
    expect(g.player.arms).toEqual(['cane']);
  });

  it("an older save's insight upgrades become the nearest levels", () => {
    const old: SaveData = { ...snapshot(createWorldGame()), upgrades: { vigour: 3, endurance: 2, resolve: 1 } };
    delete old.levels;
    const loaded = createWorldGame({ save: parseSave(JSON.stringify(old))! });
    expect(loaded.player.levels).toEqual({ vigour: 4, endurance: 4, might: 0 }); // nearest to the old 60 health and 30 stamina
    expect(loaded.mind.upgrades).toEqual({ resolve: 1, draught: 0 });
    expect(loaded.ecs.c.health.get(loaded.player.id)!.max).toBe(PLAYER.hp + 4 * LEVELS.vigour.hp!);
    expect(Math.abs(loaded.ecs.c.health.get(loaded.player.id)!.max - (PLAYER.hp + 60))).toBeLessThanOrEqual(LEVELS.vigour.hp! / 2);
  });

  it('wounded foes stay wounded through a reload', () => {
    const g = createWorldGame();
    run(g, 1);
    const [id, foe] = [...g.overworld!.alive][0];
    const h = g.ecs.c.health.get(foe)!;
    h.hp = h.max * 0.3;
    const saved = parseSave(JSON.stringify(snapshot(g)))!;
    expect(saved.wounds?.[id]).toBeCloseTo(0.3);
    const loaded = createWorldGame({ save: saved });
    run(loaded, 1);
    const back = loaded.ecs.c.health.get(loaded.overworld!.alive.get(id)!)!;
    expect(back.hp / back.max).toBeCloseTo(0.3);
    expect(parseSave(JSON.stringify({ ...saved, wounds: { [id]: 'half' } }))!.wounds).toEqual({}); // a torn wound is dropped, and the save still reads (2026-12-08)
  });

  it('an Elder Sign the game no longer has falls back to the nearest one known, not to the start (2026-12-08)', () => {
    const s: SaveData = { ...snapshot(createWorldGame()), sign: 'nowhere', discovered: ['nowhere', 'arkham_heath'], at: { x: 9999, z: 9999, yaw: 0 } };
    const g = createWorldGame({ save: s });
    expect(g.overworld!.sign).toBe('arkham_heath');
    expect([...g.overworld!.discovered].sort()).toEqual(['arkham_heath']);
    expect(g.ecs.c.transform.get(g.player.id)!.pos).toMatchObject({ x: signPlace('arkham_heath')!.rest.x, z: signPlace('arkham_heath')!.rest.z });
  });

  it('a place off the land falls back to the sign the save was resting at', () => {
    const s: SaveData = { ...snapshot(createWorldGame()), at: { x: 9999, z: 9999, yaw: 0 } };
    const g = createWorldGame({ save: s });
    expect(g.overworld!.sign).toBe(START_SIGN);
    expect(g.ecs.c.transform.get(g.player.id)!.pos).toMatchObject({ x: signPlace(START_SIGN)!.rest.x, z: signPlace(START_SIGN)!.rest.z });
  });

  it('clearing a slot never throws, and says when the store would not', () => {
    const data = new Map<string, string>([[SAVE_KEY, '{}']]);
    const refusing = { getItem: (k: string) => data.get(k) ?? null, setItem: () => undefined, removeItem: () => { throw new Error('denied'); } };
    expect(clearSave(refusing, 1)).toBe(false);
    expect(data.has(SAVE_KEY)).toBe(true); // still there, and nothing was thrown
    const silent = { getItem: (k: string) => data.get(k) ?? null, setItem: () => undefined, removeItem: () => false };
    expect(clearSave(silent, 1)).toBe(false); // the shell says the file is still there (a locked one)
    const store = { getItem: (k: string) => data.get(k) ?? null, setItem: () => undefined, removeItem: (k: string) => void data.delete(k) };
    expect(clearSave(store, 1)).toBe(true);
    expect(data.has(SAVE_KEY)).toBe(false);
  });

  it('keeps the save in a store as JSON', () => {
    const data = new Map<string, string>();
    const store = { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v), removeItem: (k: string) => void data.delete(k) };
    expect(loadSave(store)).toBeNull();
    const g = played();
    saveGame(g, store);
    expect(JSON.parse(data.get(SAVE_KEY)!).echoes).toBe(1234);
    expect(loadSave(store)?.slain).toEqual(['boss:cthulhu']);
    clearSave(store);
    expect(loadSave(store)).toBeNull();
    expect(worldLayout().tomes.some((t) => t.name === 'Necronomicon')).toBe(true);
  });

  describe('the backup', () => {
    const memory = () => {
      const data = new Map<string, string>();
      return { data, store: { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v), removeItem: (k: string) => void data.delete(k) } };
    };

    it('keeps the save before this one, no oftener than every five minutes, and never a damaged one', () => {
      const { data, store } = memory();
      const g = played();
      const t = 1e12 + 7e8; // (a session's first save takes the one before it, if there is one)
      saveGame(g, store, 1, t);
      expect(data.has(backupKey(SAVE_KEY))).toBe(false); // nothing before it
      g.player.echoes = 1;
      saveGame(g, store, 1, t + 20_000);
      expect(data.has(backupKey(SAVE_KEY))).toBe(true);
      expect(JSON.parse(data.get(backupKey(SAVE_KEY))!).echoes).toBe(1234);
      g.player.echoes = 2;
      saveGame(g, store, 1, t + 40_000); // too soon: the backup stands
      expect(JSON.parse(data.get(backupKey(SAVE_KEY))!).echoes).toBe(1234);
      data.set(SAVE_KEY, '{"torn');
      saveGame(g, store, 1, t + 10 * 60_000); // the damaged one is not kept
      expect(JSON.parse(data.get(backupKey(SAVE_KEY))!).echoes).toBe(1234);
    });

    it('retries a refused backup on the next save without blocking the primary write', () => {
      const { data, store } = memory();
      const g = played();
      const key = backupKey(SAVE_KEY);
      let refuse = true;
      const files = { ...store, setItem(k: string, value: string) {
        if (k === key && refuse) return false;
        return store.setItem(k, value);
      } };
      saveGame(g, files, 1, 0);
      g.player.echoes = 42;
      expect(saveGame(g, files, 1, 1000)).toBe(true);
      expect(data.has(key)).toBe(false);
      refuse = false;
      saveGame(g, files, 1, 2000);
      expect(parseSave(data.get(key)!)?.echoes).toBe(42);
    });

    it('makes a damaged save good from its backup, and says so once', () => {
      const { data, store } = memory();
      const g = played();
      saveGame(g, store, 1, 2e12);
      g.player.echoes = 5;
      saveGame(g, store, 1, 2e12 + 1000);
      data.set(SAVE_KEY, '{"version":'); // torn mid-write
      takeRecovery();
      const got = loadSave(store, 1);
      expect(got?.echoes).toBe(1234);
      expect(takeRecovery()).toBe(true);
      expect(takeRecovery()).toBe(false);
      expect(parseSave(data.get(SAVE_KEY)!)?.echoes).toBe(1234); // the save itself is whole again
      clearSave(store, 1);
      expect(data.has(backupKey(SAVE_KEY))).toBe(false);
    });

    it("keeps each slot's backup on its own clock: a slot first saved late still takes its own (2026-12-08)", () => {
      const { data, store } = memory();
      const g = played();
      const t = 4e12;
      saveGame(g, store, 1, t);
      saveGame(g, store, 1, t + 20_000); // slot 1 takes its backup
      expect(data.has(backupKey(SAVE_KEY))).toBe(true);
      saveGame(g, store, 2, t + 30_000); // slot 2's first save: nothing before it
      expect(data.has(backupKey(slotKey(2)))).toBe(false);
      g.player.echoes = 77;
      saveGame(g, store, 2, t + 40_000); // a moment later, though slot 1's clock is warm: slot 2 takes its own
      expect(JSON.parse(data.get(backupKey(slotKey(2)))!).echoes).toBe(1234);
    });

    it('says which slot was mended: another slot does not spend the notice (2026-12-08)', () => {
      const { data, store } = memory();
      const g = played();
      saveGame(g, store, 1, 5e12);
      saveGame(g, store, 2, 5e12);
      g.player.echoes = 9;
      saveGame(g, store, 2, 5e12 + 1000);
      data.set(slotKey(2), '{"version":'); // slot 2 torn mid-write
      takeRecovery();
      expect(loadSave(store, 2)?.echoes).toBe(1234);
      expect(takeRecovery(2)).toBe(true);
      expect(takeRecovery(2)).toBe(false);
      expect(takeRecovery(1)).toBe(false); // slot 1 was never mended
    });

    it('is only read when the title lists it: a damaged save is left as it is until it is loaded (2026-12-08)', () => {
      const { data, store } = memory();
      const g = played();
      saveGame(g, store, 1, 6e12);
      g.player.echoes = 9;
      saveGame(g, store, 1, 6e12 + 1000);
      data.set(SAVE_KEY, '{"version":');
      expect(peekSave(store, 1)?.echoes).toBe(1234); // what the backup holds, for the title's line
      expect(data.get(SAVE_KEY)).toBe('{"version":'); // and nothing written
      expect(takeRecovery(1)).toBe(false); // nor the notice spent
      expect(loadSave(store, 1)?.echoes).toBe(1234);
      expect(takeRecovery(1)).toBe(true); // mended when it is loaded
    });

    it('reads a slot whose save is gone as empty, though a backup lies beside it (2026-12-08)', () => {
      const { data, store } = memory();
      const g = played();
      saveGame(g, store, 1, 7e12);
      g.player.echoes = 9;
      saveGame(g, store, 1, 7e12 + 1000); // the backup is taken
      expect(peekSave(store, 1)?.echoes).toBe(9);
      data.delete(SAVE_KEY);
      expect(peekSave(store, 1)).toBeNull();
    });
  });
});
