import { ALERT } from '../src/data/alertTuning';
import { describe, expect, it } from 'vitest';
import { distXZ } from '../src/core/geom';
import { CTHULHU, HASTUR, REALITY } from '../src/data/tuning';
import { strike } from '../src/systems/combat';
import { fightAction } from '../src/systems/fightActions';
import { createWorldGame } from '../src/systems/game';
import { applySave, parseSave, snapshot } from '../src/systems/save';
import { setSanity } from '../src/systems/sanity';
import { hasLineOfSight } from '../src/world/colliders';
import { worldLayout } from '../src/world/placements';
import { bossGame, calm, engage } from './bossHelpers';
import { place, press, steps } from './helpers';
import { deathblow, goTo, record, run, slay } from './worldHelpers';

const hasturSpawn = () => worldLayout().spawns.find((s) => s.id === 'boss:hastur')!;

describe('the great old ones (spec §3E)', () => {
  it("Ghatanothoa's monoliths stand in the way of feet and of its petrifying gaze, until the fight is over", () => {
    const b = bossGame('ghatanothoa', undefined, 16);
    const { g, boss, fight } = b;
    const walls = g.world.colliders.length;
    engage(b);
    calm(b);
    const stones = fight.props.filter((p) => g.ecs.c.prop.get(p)!.kind === 'monolith');
    expect(stones).toHaveLength(5);
    expect(g.world.colliders.length).toBe(walls + 5);
    const bp = g.ecs.c.transform.get(boss)!.pos;
    const sp = g.ecs.c.transform.get(stones[0])!.pos;
    const [dx, dz] = [sp.x - bp.x, sp.z - bp.z];
    const d = Math.hypot(dx, dz);
    place(g, g.player.id, sp.x + (dx / d) * 1.6, sp.z + (dz / d) * 1.6, 0); // tucked in behind it
    steps(g, 60);
    expect(g.reality.petrify).toBe(0);
    const eye = { x: bp.x, y: bp.y + g.ecs.c.body.get(boss)!.aimHeight, z: bp.z };
    const open = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => ({ x: bp.x + Math.sin(k * 0.785) * 12, z: bp.z + Math.cos(k * 0.785) * 12 }))
      .find((p) => hasLineOfSight(g.world, eye, { x: p.x, y: 1.6, z: p.z }) && Math.hypot(p.x, p.z) < 20)!;
    place(g, g.player.id, open.x, open.z, 0);
    steps(g, 60);
    expect(g.reality.petrify).toBeGreaterThan(30 * REALITY.petrifyRate); // out of cover, it builds (a second of it, at least half)
    const risen = record(g, 'Respawned');
    slay(g, boss);
    for (let i = 0; i < 300 && !risen.length; i++) run(g, 1);
    expect(g.world.colliders.length).toBe(walls); // down with the fight's reset (it raises them again when it re-engages)
  });

  it('a lethal blow kills Cthulhu normally', () => {
    const b = bossGame('cthulhu', undefined, 20);
    engage(b);
    expect(strike(b.g, b.g.player.id, b.boss, deathblow)).toBe('kill');
    expect(b.g.ecs.c.health.get(b.boss)!.hp).toBe(0);
    expect(b.fight.engaged).toBe(false);
  });

  it('a lethal blow while sailing releases the helm and removes the ship', () => {
    const b = bossGame('cthulhu', undefined, 20);
    const { g, boss, fight } = b;
    engage(b);
    calm(b);
    g.ecs.c.health.get(boss)!.hp = g.ecs.c.health.get(boss)!.max * 0.3; // (his last third)
    steps(g, 1 + ALERT.arrive + 1); // (she steams in out of the fog)
    const ship = fight.props.find((p) => g.ecs.c.prop.get(p)!.kind === 'ship')!;
    const at = g.ecs.c.transform.get(ship)!.pos;
    place(g, g.player.id, at.x + 2, at.z, 0);
    steps(g, 1, press('interact'));
    expect(g.ecs.c.actor.get(g.player.id)!.move).toBe('helm');
    const deaths = record(g, 'Died');
    expect(strike(g, g.player.id, boss, deathblow)).toBe('kill');
    expect(g.ecs.c.actor.get(g.player.id)!.move).toBeNull();
    expect(g.ecs.c.transform.has(ship)).toBe(false);
    steps(g, CTHULHU.burst + 10);
    expect(deaths).toEqual([expect.objectContaining({ entity: boss })]);
  });

  it('the Alert comes; at her helm the investigator rams Cthulhu, which bursts, reforms, and sinks with R’lyeh', () => {
    const b = bossGame('cthulhu', undefined, 20);
    const { g, boss, fight } = b;
    engage(b);
    calm(b);
    g.ecs.c.health.get(boss)!.hp = g.ecs.c.health.get(boss)!.max * 0.3; // (his last third)
    steps(g, 1);
    expect(fight.phase).toBe(2);
    const ship = fight.props.find((p) => g.ecs.c.prop.get(p)!.kind === 'ship')!;
    expect(ship).toBeDefined();
    steps(g, ALERT.arrive + 1); // (she steams in out of the fog)
    const at = g.ecs.c.transform.get(ship)!.pos;
    place(g, g.player.id, at.x + 2, at.z, 0);
    expect(fightAction(g)?.label).toBe("take the Alert's helm");
    const titles = record(g, 'Title');
    const rams = record(g, 'Rammed');
    const deaths = record(g, 'Died');
    const hp = g.ecs.c.health.get(g.player.id)!.hp;
    steps(g, 1, press('interact'));
    for (let i = 0; i < 600 && !rams.length; i++) steps(g, 1);
    expect(rams).toEqual([{ entity: boss }]);
    expect(g.ecs.c.health.get(g.player.id)!.hp).toBe(hp); // untouchable at the helm
    expect(distXZ(g.ecs.c.transform.get(g.player.id)!.pos, g.ecs.c.transform.get(boss)!.pos)).toBeLessThan(g.ecs.c.body.get(boss)!.radius + ALERT.stem - ALERT.wheel[1] + 3); // at the wheel, her stem in it
    steps(g, CTHULHU.burst);
    expect(deaths).toEqual([expect.objectContaining({ entity: boss, killer: g.player.id })]);
    expect(titles.map((t) => t.text)).toEqual(['IT BURSTS', "IT REFORMS · R'LYEH SINKS"]);
    expect(g.ecs.c.actor.get(boss)!.move).toBe('death'); // it sinks
  });

  it("Hastur's name flickers each time sanity falls in Yuggoth, and the third time calls it", () => {
    const g = createWorldGame();
    const named = record(g, 'Named');
    setSanity(g, 60); // outside Yuggoth: nothing
    expect(named).toEqual([]);
    setSanity(g, 100);
    const s = hasturSpawn();
    goTo(g, s.at.x - 30, s.at.z);
    run(g, 2);
    expect(g.overworld!.region).toBe(HASTUR.region);
    for (const [i, sanity] of [60, 30, 10].entries()) {
      setSanity(g, sanity);
      expect(named.map((n) => n.count)).toEqual(Array.from({ length: i + 1 }, (_, k) => k + 1));
    }
    expect(g.overworld!.called.has('hastur')).toBe(true);
    const e = g.overworld!.alive.get('boss:hastur')!;
    expect(g.ecs.c.model.get(e)).toBe('creature:hastur');
    const pp = g.ecs.c.transform.get(g.player.id)!.pos;
    expect(distXZ(g.ecs.c.transform.get(e)!.pos, pp)).toBeCloseTo(HASTUR.rise, 0);
  });

  it('Hastur, called to the ruins, is back in his arena when the investigator falls to him (round 68)', () => {
    const g = createWorldGame();
    const s = hasturSpawn();
    setSanity(g, 100);
    goTo(g, s.at.x - 30, s.at.z);
    run(g, 2);
    for (const sanity of [60, 30, 10]) setSanity(g, sanity);
    const e = g.overworld!.alive.get('boss:hastur')!;
    const f = g.ecs.c.fight.get(e)!;
    expect(distXZ(g.ecs.c.transform.get(e)!.pos, s.at)).toBeGreaterThan(5); // it rose where it was called
    f.engaged = true;
    g.events.emit('Respawned', { entity: g.player.id });
    expect(f.engaged).toBe(false);
    expect(distXZ(g.ecs.c.transform.get(e)!.pos, s.at)).toBeLessThan(1);
    expect(g.ecs.c.home.get(e)).toMatchObject({ x: s.at.x, z: s.at.z });
    expect(f.arena).toMatchObject({ x: s.arena!.x, z: s.arena!.z });
    expect(g.overworld!.alive.get('boss:hastur')).toBe(e); // the same horror, healed as every horror is by a death
  });

  it("Hastur's arena stays empty until it has been called; the calling survives a save", () => {
    const g = createWorldGame();
    const s = hasturSpawn();
    goTo(g, s.at.x, s.at.z + 10);
    run(g, 40);
    expect(g.overworld!.alive.has('boss:hastur')).toBe(false);
    g.overworld!.named = 3;
    g.overworld!.called.add('hastur');
    g.overworld!.dirty = true;
    run(g, 2);
    expect(g.overworld!.alive.has('boss:hastur')).toBe(true);
    const loaded = createWorldGame();
    applySave(loaded, parseSave(JSON.stringify(snapshot(g)))!);
    expect(loaded.overworld!.named).toBe(3);
    expect([...loaded.overworld!.called]).toEqual(['hastur']);
  });
});
