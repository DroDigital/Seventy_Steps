/**
 * What the hidden passages hold (2026-11-29, asked: "check if the insight system makes sense (some should only be accessible with high insight
 * count and hold more valuable loot)"): every way that waits on insight leads to a reliquary, worth more the more the way wants; the deepest
 * hold a shard of the Shining Trapezohedron; a reliquary lies in the world, is taken once, and one not yet seen is felt from close by.
 */
import { describe, expect, it } from 'vitest';
import { emptyInput } from '../src/core/input';
import { DUNGEONS, reliquaryName } from '../src/data/dungeons';
import { VEIL } from '../src/data/tuning';
import { createWorldGame, stepGame } from '../src/systems/game';
import { changeInsight } from '../src/systems/insight';
import { sealedHere } from '../src/systems/seals';
import { PASSAGES, worthOf } from '../src/systems/veil';
import { worldLayout } from '../src/world/placements';
import { goTo } from './worldHelpers';

describe('what the hidden passages hold (2026-11-29)', () => {
  it('every way that waits on insight leads to a reliquary, but the first two, whose tomes are the lesson', () => {
    for (const p of PASSAGES) {
      if (p.need <= 1) continue;
      expect(p.prizes.some((n) => n.startsWith('Reliquary: ')), p.id).toBe(true);
    }
  });

  it('is worth more the more it wants, and the deepest hold star-stones and a shard', () => {
    const byNeed = [...PASSAGES].filter((p) => p.need > 1).sort((a, b) => a.need - b.need);
    for (let i = 1; i < byNeed.length; i++) expect(byNeed[i].worth, `${byNeed[i].id} (${byNeed[i].need}) against ${byNeed[i - 1].id} (${byNeed[i - 1].need})`).toBeGreaterThan(byNeed[i - 1].worth);
    const hoards = DUNGEONS.flatMap((d) => d.rooms.filter((r) => r.hoard).map((r) => ({ id: `${d.id}/${r.id}`, hoard: r.hoard! })));
    const shards = hoards.filter((h) => h.hoard.shard);
    expect(shards.length).toBeGreaterThanOrEqual(3);
    for (const s of shards) expect(PASSAGES.find((p) => p.prizes.includes(reliquaryName(...(s.id.split('/') as [string, string]))))!.need, s.id).toBeGreaterThanOrEqual(30);
    for (const p of PASSAGES.filter((p) => p.need >= 20)) expect(p.worth, p.id).toBeGreaterThan(worthOf({ echoes: 6000 })); // more than the richest dead end's casket
    expect(Math.max(...PASSAGES.map((p) => p.worth)) / Math.min(...PASSAGES.filter((p) => p.need > 1).map((p) => p.worth))).toBeGreaterThan(10);
  });

  it('lies in the world beside the room\'s tome, and is taken once with its star-stones and shard', () => {
    const w = worldLayout();
    const names = w.tomes.map((t) => t.name);
    for (const d of DUNGEONS) for (const r of d.rooms) {
      if (!r.hoard) continue;
      const place = w.tomes.find((t) => t.name === reliquaryName(d.id, r.id))!;
      expect(place, `${d.id}/${r.id}`).toBeTruthy();
      expect([place.echoes, place.stones, place.shard]).toEqual([r.hoard.echoes, r.hoard.stones, r.hoard.shard]);
      if (r.tome) {
        const tome = w.tomes.find((t) => t.name === r.tome!.name)!;
        expect(Math.hypot(tome.at.x - place.at.x, tome.at.z - place.at.z), `${d.id}/${r.id}: apart from its tome`).toBeGreaterThan(1.5);
      }
      expect(names).not.toContain(`Echoes: ${d.id}/${r.id}`); // no casket besides
    }
    const g = createWorldGame();
    const nadir = w.tomes.find((t) => t.name === reliquaryName('ultimate_void', 'nadir'))!;
    const id = [...g.ecs.c.tome].find(([, t]) => t.name === nadir.name)![0];
    expect(g.ecs.c.model.get(id)).toBe('shardCache');
    for (const [e] of [...g.ecs.c.brain]) g.ecs.despawn(e); // (its guard is not what is asked here)
    const [echoes, stones, shards] = [g.player.echoes, g.player.stones, g.player.shards];
    goTo(g, nadir.at.x, nadir.at.z);
    stepGame(g, emptyInput());
    expect([g.player.echoes - echoes, g.player.stones - stones, g.player.shards - shards]).toEqual([10000, 3, 1]);
    expect(g.overworld!.read.has(nadir.name)).toBe(true);
    expect(g.ecs.c.tome.has(id)).toBe(false);
  });

  it('is felt from close by a mind that cannot see it yet, with what it wants; not from afar, and not once it shows', () => {
    const g = createWorldGame();
    const [, piece] = [...g.ecs.c.piece].find(([, p]) => p.def.name === 'The Witch House: burrow')!;
    goTo(g, piece.def.x + VEIL.sense - 1, piece.def.z);
    changeInsight(g, 1 - g.mind.insight, 'debug', 'test');
    expect(sealedHere(g)).toMatch(/3 INSIGHT/);
    expect(sealedHere(g)).toMatch(/HAVE 1/);
    goTo(g, piece.def.x + VEIL.sense + 4, piece.def.z);
    expect(sealedHere(g) ?? '').not.toMatch(/INSIGHT/);
    goTo(g, piece.def.x + VEIL.sense - 1, piece.def.z);
    changeInsight(g, 2, 'debug', 'test');
    expect(sealedHere(g) ?? '').not.toMatch(/INSIGHT/);
  });
});
