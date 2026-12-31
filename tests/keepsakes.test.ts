/**
 * The keepsakes (2026-11-29, asked: finds that are not Echoes; data/keepsakes.ts, systems/keepsakes.ts): one of a kind, each lying at a
 * secret of the land, taken by walking to it, kept for good in the save, and working from then on: a third relic worn, more rounds and
 * flasks carried, a wider lantern, a map that marks secrets from further, a cheaper run, a quieter step, Echoes kept through a fall,
 * cheaper wares.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { setLocale, t } from '../src/core/i18n';
import { LANTERN_SHADOW } from '../src/data/fxTuning';
import { isKeepsake, keepKey, keepName, KEEPSAKE_IDS, KEEPSAKES, type KeepsakeId } from '../src/data/keepsakes';
import { LANGS } from '../src/data/lang';
import { LANTERN_POOL } from '../src/data/lanternLook';
import { LANTERN_OIL_IDS, LANTERN_OILS } from '../src/data/lanternOils';
import { POIS, poiKey } from '../src/data/pois';
import { RELIC_IDS, RELIC_SLOTS } from '../src/data/relics';
import { GUN, LANTERN, OIL, POI, STAMINA } from '../src/data/tuning';
import { WARES } from '../src/data/wares';
import { explore } from '../src/systems/exploration';
import { createWorldGame } from '../src/systems/game';
import { giveRounds } from '../src/systems/gun';
import { echoesKept, grantKeepsake, hasKeepsake, keepScale, keepsakes, oilCarry, placedKeepsakes, relicSlots, roundsCarry } from '../src/systems/keepsakes';
import { noiseOf } from '../src/systems/perception';
import { poiMark, poiSite } from '../src/systems/pois';
import { boon, grant, slotsOf, wear } from '../src/systems/relics';
import { parseSave, snapshot } from '../src/systems/save';
import { tickStamina } from '../src/systems/stamina';
import { buy, carried, priceOf } from '../src/systems/trade';
import type { Game } from '../src/systems/components';
import { goTo, record, run } from './worldHelpers';

const siteOf = (id: KeepsakeId) => poiSite(POIS.find((p) => p.keep === id)!.id)!;
const holding = (...ids: KeepsakeId[]): Game => {
  const g = createWorldGame();
  for (const id of ids) g.overworld!.told.add(keepKey(id));
  return g;
};
const lying = (g: Game): string[] => [...g.ecs.c.tome.values()].filter((x) => x.keep).map((x) => x.keep!);

describe('the keepsakes: what is written', () => {
  afterEach(() => setLocale(0));

  it('each lies at one secret of the land and no other, in a realm of its own, and does one thing', () => {
    for (const id of KEEPSAKE_IDS) {
      expect(POIS.filter((p) => p.keep === id).length, id).toBe(1);
      expect(Object.keys(KEEPSAKES[id]).length, id).toBe(1);
    }
    for (const p of POIS) if (p.keep) expect(isKeepsake(p.keep), p.id).toBe(true);
    const realms = placedKeepsakes().map((k) => k.region);
    expect(new Set(realms).size).toBe(KEEPSAKE_IDS.length);
    expect(placedKeepsakes().map((k) => k.id).sort()).toEqual([...KEEPSAKE_IDS].sort());
  });

  it('each has a name, a line and what it does, in every language', () => {
    for (let i = 0; i < LANGS.length; i++) {
      setLocale(i);
      const names = KEEPSAKE_IDS.map((id) => t(`keep.${id}`));
      expect(new Set(names).size, LANGS[i].id).toBe(names.length);
      for (const id of KEEPSAKE_IDS) for (const k of [`keep.${id}`, `keep.${id}.note`, `keep.${id}.gift`] as const) expect(t(k).length, `${LANGS[i].id} ${k}`).toBeGreaterThan(5);
    }
  });

  it('the widest lantern, whatever burns in it, is still within the reach its shadows are drawn to', () => {
    const most = KEEPSAKE_IDS.reduce((n, id) => n * ((KEEPSAKES[id] as { lantern?: number }).lantern ?? 1), 1);
    expect(most).toBeGreaterThan(1);
    const widest = Math.max(LANTERN.range, ...LANTERN_OIL_IDS.map((id) => LANTERN_OILS[id].reach * LANTERN_POOL.past));
    expect(widest * most).toBeLessThanOrEqual(LANTERN.range + LANTERN_SHADOW.reach);
  });
});

describe('the keepsakes: where they lie', () => {
  it('every one has a spot on open ground at the heart of its place, clear of the chest and the flasks', () => {
    for (const id of KEEPSAKE_IDS) {
      const s = siteOf(id);
      expect(s.keep, `${id}: a spot at ${s.def.id}`).not.toBeNull();
      const k = s.keep!;
      expect(Math.hypot(k.x - s.x, k.z - s.z), id).toBeLessThan(POI.range);
      for (const other of [s.chest, s.flask]) if (other) expect(Math.hypot(k.x - other.x, k.z - other.z), id).toBeGreaterThan(1.5);
    }
  });

  it('it is set down as the investigator nears, taken by walking to it, once, and kept through a save', () => {
    const id: KeepsakeId = 'sextonBelt';
    const s = siteOf(id);
    const g = createWorldGame();
    const found = record(g, 'Found');
    expect(lying(g)).toEqual([]);
    goTo(g, s.keep!.x + 30, s.keep!.z);
    run(g, 20);
    expect(lying(g)).toEqual([id]);
    expect(hasKeepsake(g, id)).toBe(false);
    goTo(g, s.keep!.x, s.keep!.z);
    run(g, 20);
    expect(hasKeepsake(g, id)).toBe(true);
    expect(found).toEqual([{ kind: 'keepsake', id, from: s.def.name }]);
    expect(g.overworld!.read.has(keepName(s.def.id))).toBe(true);
    expect(lying(g)).toEqual([]);
    expect(grantKeepsake(g, id), 'held already').toBe(false);
    expect(roundsCarry(g)).toBe(GUN.carry + 6);
    g.player.rounds = 0;
    expect(giveRounds(g, 9)).toBe(6);
    const loaded = createWorldGame({ save: parseSave(JSON.stringify(snapshot(g)))! });
    expect(keepsakes(loaded)).toEqual([id]);
    expect(loaded.player.rounds, 'the rounds a keepsake makes room for are not cut on a load').toBe(GUN.carry + 6);
    goTo(loaded, s.keep!.x + 10, s.keep!.z);
    run(loaded, 20);
    expect(lying(loaded), 'not set down again').toEqual([]);
  });

  it('a save that found the place before there were keepsakes still finds its keepsake there', () => {
    const s = siteOf('oldGold');
    const g = createWorldGame();
    g.overworld!.told.add(poiKey(s.def.id));
    goTo(g, s.keep!.x, s.keep!.z);
    run(g, 20);
    expect(hasKeepsake(g, 'oldGold')).toBe(true);
  });

  it('the demo keeps to its own realms: a keepsake beyond them is not set down', () => {
    const s = siteOf('oldGold');
    const g = createWorldGame({ demo: true });
    goTo(g, s.keep!.x, s.keep!.z);
    run(g, 20);
    expect(hasKeepsake(g, 'oldGold')).toBe(false);
  });
});

describe('the keepsakes: what they change', () => {
  it('none held changes nothing', () => {
    const g = createWorldGame();
    expect([relicSlots(g), roundsCarry(g), oilCarry(g), echoesKept(g)]).toEqual([RELIC_SLOTS, GUN.carry, OIL.carry, 0]);
    for (const k of ['lantern', 'survey', 'sprint', 'noise', 'prices'] as const) expect(keepScale(g, k)).toBe(1);
  });

  it('the chain: a third relic is worn, and counts', () => {
    const [bare, g] = [createWorldGame(), holding('silverChain')];
    const three = RELIC_IDS.slice(0, 3);
    for (const game of [bare, g]) for (const id of three) grant(game, id);
    expect(slotsOf(bare)).toEqual([three[0], three[1]]);
    expect(wear(bare, 2, three[2])).toBe(false);
    expect(slotsOf(g)).toEqual(three);
    expect(boon(g, 'dealt')).not.toBe(boon(bare, 'dealt')); // (the third of the table's first three touches the blows)
    expect(wear(g, 2, null)).toBe(true);
    expect(slotsOf(g)).toEqual([three[0], three[1], null]);
    const loaded = createWorldGame({ save: parseSave(JSON.stringify(snapshot(holdAll(g, three))))! });
    expect(slotsOf(loaded)).toEqual(three);
  });

  it('the belt and the pouch: twelve more spare rounds between them; the case and the sling: four more flasks', () => {
    const g = holding('sextonBelt', 'alertPouch', 'flaskCase', 'cylinderSling');
    expect(roundsCarry(g)).toBe(GUN.carry + 12);
    expect(oilCarry(g)).toBe(OIL.carry + 4);
    expect(carried(g, 'rounds')!.most).toBe(18); // (2026-12-31, asked: "up to 18 with the 2 keepsakes")
    expect(carried(g, 'oil')!.most).toBe(OIL.carry + 4);
    g.player.echoes = WARES.oil.price * 20;
    g.player.oil = OIL.carry;
    expect(buy(g, 'oil')).toBe(true);
    expect(g.player.oil).toBe(OIL.carry + 1);
  });

  it('the old gold: the merchants ask a fifth less', () => {
    const [bare, g] = [createWorldGame(), holding('oldGold')];
    expect(priceOf(bare, 'oil')).toBe(WARES.oil.price);
    expect(priceOf(g, 'oil')).toBe(Math.round(WARES.oil.price * 0.8));
    g.player.echoes = priceOf(g, 'oil');
    expect(buy(g, 'oil')).toBe(true);
    expect(g.player.echoes).toBe(0);
  });

  it('the tally: half the Echoes carried stay through a fall, and the other half lie where it was', () => {
    const fall = (g: Game): [kept: number, dropped: number] => {
      g.player.echoes = 301;
      g.events.emit('Died', { entity: g.player.id, killer: g.player.id, at: { x: 0, y: 0, z: 0 } });
      const [drop] = g.ecs.query('drop');
      return [g.player.echoes, g.ecs.c.drop.get(drop)!.amount];
    };
    expect(fall(createWorldGame())).toEqual([0, 301]);
    expect(fall(holding('tsathTally'))).toEqual([150, 151]);
  });

  it('the crawlWraps: a step carries a third less far, a shot as far as ever; the boots: a run costs a third less', () => {
    const walking = (g: Game): number => {
      g.ecs.c.mover.get(g.player.id)!.vx = 2;
      return noiseOf(g);
    };
    const [loud, quiet] = [walking(createWorldGame()), walking(holding('crawlWraps'))];
    expect(loud).toBeGreaterThan(0);
    expect(quiet).toBeCloseTo((loud * 2) / 3, 6);
    const spent = (run: number): number => {
      const s = { value: 100, max: 100, delay: 0 };
      tickStamina(s as never, 'sprint', 1, 1, run);
      return 100 - s.value;
    };
    expect(spent(1)).toBeCloseTo(STAMINA.sprintDrain, 6);
    expect(spent(keepScale(holding('campBoots'), 'sprint'))).toBeCloseTo((STAMINA.sprintDrain * 2) / 3, 6);
  });

  it('the field glass: the map marks a secret from twice as far; the lens: the lantern reaches a fifth farther', () => {
    const site = poiSite('dunwich_whippoorwills')!;
    const mark = (g: Game): string => {
      explore(g.overworld!.explored, { x: site.x + POI.hint * 1.5, z: site.z });
      return poiMark(g, site);
    };
    const [bare, g] = [createWorldGame(), holding('fieldGlass')];
    expect(mark(bare)).toBe('hidden');
    expect(mark(g)).toBe('rumour');
    expect(keepScale(holding('starryLens'), 'lantern')).toBeCloseTo(1.2, 6);
  });
});

/** Wears `ids` in the slots in order. */
function holdAll(g: Game, ids: readonly (typeof RELIC_IDS)[number][]): Game {
  ids.forEach((id, n) => wear(g, n, id));
  return g;
}
