/**
 * The lantern's oils in the demo's own build of the sources (`vitest --mode demo`: __DEMO__ true, the rest of the game pruned out): the five to be had in
 * its realms, each with all that is told of it, and the lantern itself, poured, burnt and put out, without the one that was cut.
 */

import { describe, expect, it } from 'vitest';
import { t } from '../../src/core/i18n.ts';
import { KEEP } from '../../src/data/demoContent.ts';
import { LOOT_IDS } from '../../src/data/foeLoot.ts';
import { LOOT_HUES, MATTER_OF } from '../../src/data/foeLootTuning.ts';
import { EN } from '../../src/data/lang/en.ts';
import { OIL_FIRES } from '../../src/data/lanternFire.ts';
import { LANTERN_LIGHTS } from '../../src/data/lanternLook.ts';
import { OIL_MOTES } from '../../src/data/lanternMotes.ts';
import { LANTERN_OIL_IDS, LANTERN_OILS } from '../../src/data/lanternOils.ts';
import { OIL_SMOKES } from '../../src/data/lanternSmoke.ts';
import { OIL_SOUNDS } from '../../src/data/lanternSounds.ts';
import { WARES } from '../../src/data/wares.ts';
import { oilVessel } from '../../src/render/oilVessels.ts';
import { createWorldGame } from '../../src/systems/game.ts';
import { knowsLanternOil, lanternOilName } from '../../src/systems/lanternOil.ts';
import { press, steps } from '../helpers.ts';

describe("the demo's lantern", () => {
  it('has the five oils of its realms, and nothing in any table of another', () => {
    const five = [...KEEP.lanternOils].sort();
    expect([...LANTERN_OIL_IDS].sort()).toEqual(five);
    expect(Object.keys(LANTERN_OILS).sort()).toEqual(five);
    for (const table of [OIL_FIRES, LANTERN_LIGHTS, OIL_SMOKES]) expect(Object.keys(table).sort()).toEqual([...five, 'plain'].sort());
    for (const table of [OIL_MOTES, OIL_SOUNDS]) expect(Object.keys(table).sort()).toEqual(five);
    const told = Object.keys(EN).flatMap((key) => /^lantern\.([a-z]+)\.note$/.exec(key)?.[1] ?? []);
    expect(told.sort()).toEqual(five);
    for (const id of LOOT_IDS) expect([MATTER_OF[id], LOOT_HUES[id]], id).not.toContain(undefined);
    for (const id of LANTERN_OIL_IDS) {
      expect(WARES[id], id).toBeDefined();
      expect(Object.keys(oilVessel(id).parts).length, id).toBeGreaterThan(1);
    }
  });

  it('burns each of them, and is told what it was', () => {
    for (const id of LANTERN_OIL_IDS) {
      const g = createWorldGame({ demo: true });
      const lamp = g.player.lantern;
      expect(Object.keys(lamp.flasks).sort()).toEqual([...LANTERN_OIL_IDS].sort());
      lamp.flasks[id] = 1;
      lamp.next = id;
      steps(g, 5);
      steps(g, 1, press('pour'));
      steps(g, 110);
      expect(lamp.oil, id).toBe(id);
      expect(knowsLanternOil(g, id), id).toBe(true);
      expect(lanternOilName(g, id)).toBe(t(`lantern.${id}`));
    }
  });
});
