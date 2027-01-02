/**
 * Floors over floors, through the real systems (2026-12-31): in a made-up place of two storeys and a buried crypt (tests/storeyWorld.ts) nothing passes a
 * floor: no step, no blow, no shot, no push, no sight, no hand that takes a thing up, and a save comes back to the floor it was made on.
 */

import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { Entity } from '../src/core/ecs';
import { emptyInput } from '../src/core/input';
import type { V3 } from '../src/core/geom';
import { LOOT_IDS } from '../src/data/foeLoot';
import { STOREY } from '../src/data/storeyTuning';
import { startMove } from '../src/systems/actions';
import { clearBoom, lensPosition } from '../src/systems/camera';
import { teleport } from '../src/systems/checkpoints';
import { strike } from '../src/systems/combat';
import type { Game } from '../src/systems/components';
import { spawnCreature } from '../src/systems/creatures';
import { createWorldGame, stepGame } from '../src/systems/game';
import { blast } from '../src/systems/blasts';
import { leaveLoot } from '../src/systems/foeLoot';
import { spawnPool } from '../src/systems/hazards';
import { layMark } from '../src/systems/strikes';
import { hears, perceive } from '../src/systems/perception';
import { loose } from '../src/systems/projectiles';
import { parseSave, snapshot } from '../src/systems/save';
import { spawnDrop } from '../src/systems/spawn';
import { hasLineOfSight, raycast, resolveCapsule, type CollisionWorld, type OrientedBoxCollider } from '../src/world/colliders';
import { floorBetween, planGap, soundGap } from '../src/world/storeys';
import { dungeonRoomAt, ground, inDungeon, landCut, roofedAt } from '../src/world/terrain';
import { DEEP, storeyWorld, type StoreyWorld } from './storeyWorld';
import { record, run, sendAway } from './worldHelpers';

let w: StoreyWorld;
let g: Game;
beforeAll(() => {
  w = storeyWorld();
  g = w.g;
});
afterAll(() => w.clear());
beforeEach(() => {
  sendAway(g);
  for (const e of [...g.ecs.c.brain.keys(), ...g.ecs.c.drop.keys(), ...g.ecs.c.loot.keys(), ...g.ecs.c.bolt.keys()]) g.ecs.despawn(e);
  g.player.echoes = 0;
  g.ecs.c.health.get(g.player.id)!.hp = g.ecs.c.health.get(g.player.id)!.max;
  put(w.at(-6, 0, w.top));
});

const HIGH = (): number => w.top;
const me = (): V3 => g.ecs.c.transform.get(g.player.id)!.pos;
const put = (p: V3, yaw = 0): void => teleport(g, { ...p, yaw });
const foeAt = (p: V3, yaw = 0, id = 'deep_one'): Entity => {
  const e = spawnCreature(g, id, { ...p, yaw })!;
  g.ecs.c.home.set(e, { ...p, yaw });
  return e;
};
/** The same, a body that only stands. */
const stander = (p: V3, yaw = 0): Entity => {
  const e = foeAt(p, yaw);
  g.ecs.c.brain.delete(e);
  return e;
};
/** Walks straight on along `yaw` (the camera behind) for `n` steps. */
const walk = (yaw: number, n: number): void => {
  g.camera.yaw = yaw;
  for (let i = 0; i < n; i++) stepGame(g, { ...emptyInput(), moveY: 1 });
};
const EAST = Math.PI / 2;

describe('the ground is asked from a height', () => {
  it('gives the highest floor not above the feet and a step, and the lowest under all of them', () => {
    const p = w.at(0, 0, w.top);
    expect(ground(p.x, p.z, w.top)).toBe(w.top);
    expect(ground(p.x, p.z, w.top - STOREY.step + 0.01)).toBe(w.top);
    expect(ground(p.x, p.z, w.top - 1)).toBe(w.low);
    expect(ground(p.x, p.z, w.low - 3)).toBe(w.low);
    expect(ground(p.x, p.z)).toBe(w.top); // (no height: the floor nearest the land's)
  });

  it('knows the room at a height, and leaves the land whole over a crypt', () => {
    const [up, down, crypt] = [w.at(0, 0, w.top), w.at(0, 0, w.low), w.at(28, 0, w.low)];
    expect(dungeonRoomAt(up.x, up.z, up.y)?.room.def.id).toBe('upper');
    expect(dungeonRoomAt(down.x, down.z, down.y)?.room.def.id).toBe('lower');
    expect(crypt.y).toBe(w.low);
    expect(dungeonRoomAt(crypt.x, crypt.z, crypt.y)?.room.def.id).toBe('crypt');
    const land = ground(crypt.x, crypt.z);
    expect(land).toBeGreaterThan(w.low + 3);
    expect(ground(crypt.x, crypt.z, land)).toBe(land);
    expect(inDungeon(crypt.x, crypt.z, land)).toBe(false);
    expect(inDungeon(crypt.x, crypt.z)).toBe(false);
    expect(roofedAt(crypt.x, crypt.z, crypt.y)).toBe(true);
    expect(landCut(crypt.x, crypt.z)).toBe(false);
    expect(landCut(up.x, up.z)).toBe(true);
  });
});

describe('a body keeps to its own floor', () => {
  it('walks over the lower hall and under the upper', () => {
    put(w.at(-9, 0, w.top));
    walk(EAST, 90);
    expect(me().y).toBeCloseTo(w.top, 3);
    put(w.at(-9, 0, w.low));
    const from = me().x;
    walk(EAST, 90);
    expect(me().y).toBeCloseTo(w.low, 3);
    expect(me().x - from).toBeGreaterThan(3); // (it was not stopped by the slab overhead)
  });

  it('goes over an open edge and lands on the floor beneath', () => {
    put(w.at(2, 0, w.top));
    walk(EAST, 40);
    expect(me().y).toBeLessThan(w.top);
    walk(EAST, 0);
    run(g, 90);
    expect(me().y).toBeCloseTo(w.low, 2);
  });

  it('is held at an open edge if it is a foe, and not by the edge of a floor over its head', () => {
    const far = w.at(3, 0, w.top);
    for (const [from, past] of [[w.at(2, 0, w.top), false], [w.at(2, 0, w.low), true]] as const) {
      const e = stander(from);
      const m = g.ecs.c.mover.get(e)!;
      for (let i = 0; i < 120; i++) {
        m.vx = 3;
        m.vz = 0;
        stepGame(g, emptyInput());
      }
      const { pos } = g.ecs.c.transform.get(e)!;
      expect(pos.y).toBeCloseTo(from.y, 3);
      expect(pos.x > far.x + 1.5).toBe(past);
      g.ecs.despawn(e);
    }
  });

  it('comes up the ramp from the lower floor to the upper', () => {
    put(w.at(10.8, -10.5, w.low + 1));
    walk(-EAST, 200);
    expect(me().y).toBeCloseTo(w.top, 2);
  });

  it('is not pushed by one who stands on another floor', () => {
    const e = stander(w.at(-6.1, 0.1, w.low));
    const [a, b] = [{ ...me() }, { ...g.ecs.c.transform.get(e)!.pos }];
    run(g, 30);
    expect(Math.hypot(me().x - a.x, me().z - a.z)).toBeLessThan(1e-6);
    expect(g.ecs.c.transform.get(e)!.pos).toEqual(b);
  });

  it('walks in the crypt under the land, and over it', () => {
    put(w.at(28, 0, w.low));
    walk(0, 40);
    expect(me().y).toBeCloseTo(w.low, 3);
    const over = w.at(28, 0, w.top + 3);
    put(over);
    walk(0, 40);
    expect(me().y).toBeGreaterThan(w.low + 3);
  });
});

describe('nothing passes a floor', () => {
  it('no blow: the blade of one who stands over a foe, or under it', () => {
    for (const [mine, theirs] of [[w.top, w.low], [w.low, w.top]]) {
      put(w.at(-6, 0, mine), 0);
      const e = stander(w.at(-6, 1.2, theirs), Math.PI);
      const hits = record(g, 'Hit');
      startMove(g.ecs.c.actor.get(g.player.id)!, 'light1');
      run(g, 60);
      expect(hits.filter((h) => h.target === e)).toHaveLength(0);
      const hp = g.ecs.c.health.get(e)!.hp;
      strike(g, g.player.id, e, { damage: 50, poise: 0, guard: 0, hitstop: 2, parryable: false, interrupts: false });
      expect(g.ecs.c.health.get(e)!.hp).toBe(hp);
      g.ecs.despawn(e);
    }
    put(w.at(-6, 0, w.low), 0); // and on one floor it meets, as ever
    const e = stander(w.at(-6, 1.2, w.low), Math.PI);
    const hits = record(g, 'Hit');
    startMove(g.ecs.c.actor.get(g.player.id)!, 'light1');
    run(g, 60);
    expect(hits.some((h) => h.target === e)).toBe(true);
  });

  it('no shot: a bolt let go straight down stops at the slab, and one along a floor flies on', () => {
    const bolt = { speed: 20, radius: 0.2, range: 30, damage: 10, poise: 0, lob: false };
    const mover = stander(w.at(-6, 6, w.low));
    put(w.at(-6, 0, w.low));
    const hp = g.ecs.c.health.get(g.player.id)!.hp;
    loose(g, mover, { ...me(), y: w.top + 2 }, { x: 0, y: -20, z: 0 }, bolt);
    run(g, 60);
    expect(g.ecs.c.health.get(g.player.id)!.hp).toBe(hp);
    expect([...g.ecs.c.bolt.keys()]).toHaveLength(0);
    loose(g, mover, { x: me().x, y: w.low + 1, z: me().z + 5 }, { x: 0, y: 0, z: -20 }, bolt);
    run(g, 60);
    expect(g.ecs.c.health.get(g.player.id)!.hp).toBeLessThan(hp);
  });

  it('no burst, wave, pool or blast of a horror on another floor', () => {
    const owner = stander(w.at(-6, 5, w.low));
    const hp = (): number => g.ecs.c.health.get(g.player.id)!.hp;
    const pool = { radius: 3, life: 60, tick: 10, damage: 5 };
    const harm = (y: number): number => {
      g.ecs.c.health.get(g.player.id)!.hp = g.ecs.c.health.get(g.player.id)!.max;
      const was = hp();
      const at = { x: me().x, y, z: me().z };
      layMark(g, owner, at, { radius: 3, delay: 10, damage: 10, poise: 0 });
      spawnPool(g, owner, 'enemy', at, pool);
      blast(g, at, 3, { player: 10, foe: [1, 0, 1], poise: 0 });
      run(g, 90);
      return was - hp();
    };
    put(w.at(-6, 0, w.low));
    expect(harm(w.top)).toBe(0);
    expect(harm(w.low)).toBeGreaterThan(0);
    put(w.at(-6, 0, w.top));
    expect(harm(w.low)).toBe(0);
  });

  it('no foe that wakes for one it cannot reach: for ten seconds over its head it keeps to its post', () => {
    const e = foeAt(w.at(-4, 2, w.low), Math.PI);
    put(w.at(-4, 0, w.top));
    run(g, 600);
    expect(g.ecs.c.brain.get(e)!.state).not.toBe('engage');
    put(w.at(-4, -2, w.low));
    run(g, 120);
    expect(g.ecs.c.brain.get(e)!.state).toBe('engage');
  });

  it('nothing that is left behind: a thing dropped on one floor lies there, and is taken up from there alone', () => {
    const at = w.at(-6, 1, w.top);
    const e = leaveLoot(g, { id: LOOT_IDS[0]!, n: 1 } as Parameters<typeof leaveLoot>[1], { ...at }, { rng: () => 0.5 });
    expect(g.ecs.c.transform.get(e)!.pos.y).toBeCloseTo(w.top, 1);
    put(w.at(-6, 1, w.low));
    run(g, 120);
    expect(g.ecs.c.loot.has(e)).toBe(true);
  });

  it('no look: a floor stands between two who are over one another, an open edge does not', () => {
    const [up, down] = [{ ...w.at(0, 0, w.top), y: w.top + 1.5 }, { ...w.at(0, 0, w.low), y: w.low + 1.5 }];
    expect(hasLineOfSight(g.world, up, down)).toBe(false);
    expect(raycast(g.world, up, down)).toBeLessThan(1);
    const across = { ...w.at(8, 0, w.low), y: w.low + 1.5 };
    expect(hasLineOfSight(g.world, { ...w.at(3.5, 0, w.top), y: w.top + 1.5 }, across)).toBe(true);
    expect(floorBetween(g.world, w.at(0, 0, w.top), w.at(0, 0, w.low))).toBe(true);
    expect(hasLineOfSight(g.world, { ...w.at(0, 0, w.low), y: w.low + 1.5 }, { ...w.at(0, 4, w.low), y: w.low + 1.5 })).toBe(true);
  });

  it('little sound: a third as far through one floor, and a foe beneath does not notice who creeps over it', () => {
    const [up, down] = [w.at(0, 0, w.top), w.at(0, 3, w.low)];
    expect(soundGap(g.world, up, down)).toBeCloseTo(3 / STOREY.heard, 5);
    expect(planGap(g.world, up, down)).toBe(Infinity);
    const e = foeAt(down, Math.PI);
    put(up);
    expect(hears(g, e, me(), 6)).toBe(false);
    expect(hears(g, e, me(), 12)).toBe(true);
    expect(perceive(g, e, null, g.ecs.c.brain.get(e)!.def.params)).toBeNull();
    put(w.at(0, 0, w.low));
    expect(hears(g, e, me(), 6)).toBe(true);
    expect(perceive(g, e, null, g.ecs.c.brain.get(e)!.def.params)).toBe(g.player.id);
  });

  it('no hand: Lost Echoes on one floor are not taken up from another', () => {
    const e = spawnDrop(g, 100, w.at(-6, 0, w.top));
    put(w.at(-6, 0, w.low));
    run(g, 5);
    expect(g.ecs.c.drop.has(e)).toBe(true);
    put(w.at(-6, 0, w.top));
    run(g, 5);
    expect(g.ecs.c.drop.has(e)).toBe(false);
    expect(g.player.echoes).toBeGreaterThanOrEqual(100);
  });

  it('no lens: the camera stays between the floor and the ceiling of its own storey', () => {
    const lensAt = (pivot: V3, pitch: number): V3 => lensPosition(g.world, pivot, 0.4, pitch, clearBoom(g.world, pivot, 0.4, pitch, 6));
    for (const u of [-8, 0]) {
      const pivot = { ...w.at(u, 0, w.low), y: w.low + 1.5 };
      for (const pitch of [-0.6, 0, 0.6, 1.2]) {
        const lens = lensAt(pivot, pitch);
        expect(lens.y).toBeGreaterThan(w.low);
        expect(lens.y).toBeLessThan(w.top - 0.4);
      }
      const up = lensAt({ ...pivot, y: w.top + 1.5 }, -0.6);
      expect(up.y).toBeGreaterThan(w.top);
    }
  });
});

describe('the solids of a place with storeys', () => {
  const only = (c: Partial<OrientedBoxCollider>): CollisionWorld =>
    ({ colliders: [{ kind: 'obox', x: 0, z: 0, hx: 2, hz: 0.2, yaw: 0, y0: 0, y1: 1, ...c }], off: new Set(), ground: () => -10, contain: () => undefined });
  const pushed = (c: Partial<OrientedBoxCollider>, y: number, z = 0.3, openEdge = false): boolean => {
    const p = { x: 0, y, z };
    resolveCapsule(only(c), p, 0.4, 1.8, openEdge);
    return p.z !== z;
  };
  const seen = (c: Partial<OrientedBoxCollider>): boolean => hasLineOfSight(only(c), { x: 0, y: 0.5, z: 3 }, { x: 0, y: 0.5, z: -3 });

  it('a wall stops all, a rail stops bodies and not looks, an open edge the feet of a foe alone', () => {
    expect([pushed({}, 0), seen({})]).toEqual([true, false]);
    expect([pushed({ sheer: true }, 0), seen({ sheer: true })]).toEqual([true, true]);
    expect([pushed({ edge: true }, 0), pushed({ edge: true }, 0, 0.3, true), pushed({ edge: true }, -1), seen({ edge: true })]).toEqual([true, false, false, true]);
  });

  it('a deck is stepped onto, its thickness holds a head and not climbing feet, a stair\'s side only who comes at it', () => {
    expect([pushed({ deck: true }, 0), pushed({ deck: true }, 0.6)]).toEqual([true, false]);
    expect([pushed({ under: true }, -1.5), pushed({ under: true }, -0.5)]).toEqual([true, false]);
    expect([pushed({ side: true }, 0), pushed({ side: true }, 0, -0.3)]).toEqual([true, false]);
  });

  it('stops a look that goes up into what hangs over it', () => {
    const at = w.at(-6, 0, w.low);
    const hung: CollisionWorld = { ...only({}), tiers: g.world.tiers, colliders: [{ kind: 'cylinder', x: at.x, z: at.z, radius: 1, y0: w.low + 3, y1: w.low + 3.3 }] };
    expect(hasLineOfSight(hung, { ...at, y: w.low + 1 }, { x: at.x + 0.5, y: w.low + 3.2, z: at.z })).toBe(false);
  });
});

describe('a save comes back to its floor', () => {
  it('keeps the height, and without one sets down on the floor nearest the land', () => {
    put(w.at(-6, 0, w.low));
    const save = parseSave(JSON.stringify(snapshot(g)))!;
    expect(save.at.y).toBeCloseTo(w.low, 3);
    const y = (s: typeof save): number => {
      const h = createWorldGame({ save: s });
      return h.ecs.c.transform.get(h.player.id)!.pos.y;
    };
    expect(y(save)).toBeCloseTo(w.low, 3);
    const { x, z, yaw } = save.at;
    expect(y(parseSave(JSON.stringify({ ...save, at: { x, z, yaw } }))!)).toBeCloseTo(w.top, 3); // one from before 2026-12-31
    expect(y(parseSave(JSON.stringify({ ...save, at: { x, y: 'deep', z, yaw } }))!)).toBeCloseTo(w.top, 3); // and a torn one
  });

  it('sets Lost Echoes down on a floor again where the place was built anew', () => {
    const p = w.at(-6, 0, w.low);
    const save = { ...snapshot(g), drop: { x: p.x, y: w.low - 4, z: p.z, amount: 40 } };
    const h = createWorldGame({ save });
    const [e] = h.ecs.query('drop');
    expect(h.ecs.c.transform.get(e)!.pos.y).toBeCloseTo(w.low, 3);
  });
});

it('the made-up place is as deep as it says', () => {
  expect(HIGH() - w.low).toBe(DEEP);
});
