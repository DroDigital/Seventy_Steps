/**
 * The six oils that lie in the world for certain (2026-12-28, docs/LANTERN.md): each at the one place whose tale has it, set down as loot that belongs to
 * the place, taken for good by walking to it, refused when three are carried, and neither cleared by a rest nor laid twice.
 */
import { describe, expect, it } from 'vitest';
import { distXZ } from '../src/core/geom';
import { LANTERN_OIL_CARRY, LANTERN_OIL_IDS } from '../src/data/lanternOils';
import { POIS, vesselName } from '../src/data/pois';
import type { Game } from '../src/systems/components';
import { createWorldGame } from '../src/systems/game';
import { poiSite } from '../src/systems/pois';
import { parseSave, snapshot } from '../src/systems/save';
import { goTo, record, run } from './worldHelpers';

const PLACES = POIS.filter((p) => p.vessel);
const finds = (g: Game) => [...g.ecs.c.loot].filter(([, l]) => l.place !== undefined);

describe('where the oils lie', () => {
  it('each at one place, the one its tale names or fits', () => {
    expect(Object.fromEntries(PLACES.map((p) => [p.vessel, p.id]))).toEqual({
      olibanum: 'hub_laboratory', // a doctor's rooms, and what he kept against the smell (Cool Air)
      petrol: 'mountains_wrecked_camp', // "common petrol—every-day gasoline" (At the Mountains of Madness)
      sanctuary: 'providence_chapel', // the candles and lamps the people of Federal Hill held against the thing in the steeple (The Haunter of the Dark)
      river: 'providence_festival', // the "wide oily river" under Kingsport (The Festival)
      ghazi: 'dunwich_old_plot', // where the wizard Whateley, who had the powder of Ibn Ghazi, lies (The Dunwich Horror)
      dothur: 'dream_ib_shore', // over against Sarnath, whose torches were dipped in it (The Doom That Came to Sarnath)
    });
    expect(PLACES).toHaveLength(LANTERN_OIL_IDS.length);
  });

  it('on the land of the place, off its chest, its flasks and its keepsake', () => {
    for (const p of PLACES) {
      const s = poiSite(p.id)!;
      expect(s.vessel, p.id).not.toBeNull();
      expect(distXZ(s.vessel!, s), p.id).toBeLessThan(s.r + 12);
      for (const other of [s.chest, s.flask, s.keep]) if (other) expect(distXZ(s.vessel!, other), p.id).toBeGreaterThan(1.5);
    }
  });
});

describe('finding one', () => {
  const site = poiSite('providence_chapel')!;
  /** A game whose investigator stands `off` metres from the chapel's cruet. */
  const near = (off: number, g = createWorldGame()): Game => {
    goTo(g, site.vessel!.x + off, site.vessel!.z);
    run(g, 40);
    return g;
  };

  it('it is set down as they come near, and taken for good by walking to it', () => {
    const g = near(6);
    expect(finds(g).map(([, l]) => [l.id, l.n, l.place])).toEqual([['sanctuary', 1, vesselName(site.def.id)]]);
    const took = record(g, 'Looted');
    goTo(g, site.vessel!.x, site.vessel!.z);
    run(g, 30);
    expect(took).toMatchObject([{ item: 'sanctuary', n: 1, found: true }]);
    expect(g.player.lantern.flasks.sanctuary).toBe(1);
    expect(g.player.lantern.next).toBe('sanctuary');
    expect(finds(g)).toEqual([]);
    goTo(g, site.x + 400, site.z);
    run(g, 40);
    near(6, g);
    expect(finds(g), 'it does not come again').toEqual([]);
    const back = createWorldGame({ save: parseSave(JSON.stringify(snapshot(g)))! });
    near(6, back);
    expect(finds(back), 'nor after a load').toEqual([]);
    expect(back.player.lantern.flasks.sanctuary).toBe(1);
  });

  it('three carried, it stays where it is, and is there when there is room', () => {
    const g = createWorldGame();
    g.player.lantern.flasks.sanctuary = LANTERN_OIL_CARRY;
    near(0, g);
    expect(finds(g)).toHaveLength(1);
    g.player.lantern.flasks.sanctuary--;
    run(g, 30);
    expect(finds(g)).toEqual([]);
    expect(g.player.lantern.flasks.sanctuary).toBe(LANTERN_OIL_CARRY);
  });

  it('a rest does not clear it, and there is never a second', () => {
    const g = near(6);
    g.events.emit('Rested', { sign: 'x' } as never);
    run(g, 5);
    near(6, g);
    expect(finds(g)).toHaveLength(1);
  });
});
