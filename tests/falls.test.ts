import { describe, expect, it } from 'vitest';
import { MOUNT_QUEST } from '../src/data/mounts';
import { QUESTS } from '../src/data/quests';
import { FALL, PLAYER, SIM, WORLD } from '../src/data/tuning';
import { afflictionSystem, load } from '../src/systems/afflictions';
import { shove, strike } from '../src/systems/combat';
import { CLOSES, LAST_FLIGHT } from '../src/data/passage';
import { fallDark, fallLeaves, fallSystem } from '../src/systems/falls';
import { restore } from '../src/systems/death';
import { playerControl } from '../src/systems/playerControl';
import { emptyInput } from '../src/core/input';
import { applySave, snapshot } from '../src/systems/save';
import { createWorldGame } from '../src/systems/game';
import { spawnPiece } from '../src/systems/hiddenLayer';
import { movementSystem } from '../src/systems/movement';
import { teleport } from '../src/systems/checkpoints';
import { toggleMount } from '../src/systems/mounts';
import { resolveCapsule, type Collider } from '../src/world/colliders';
import { worldLayout } from '../src/world/placements';
import { standable, strandAt } from '../src/world/terrain';
import { createWorldCollision } from '../src/world/worldCollision';
import { regionAt } from '../src/world/worldMap';
import { findGround } from './footHelpers';
import { scriptedGame } from './helpers';

describe('fatal edges', () => {
  it('lets the investigator walk into a drop and off the land, and still stops everyone else', () => {
    const world = createWorldCollision();
    // West of Arkham: x < -512 is owned by no region. A closed capsule out over the water is pushed back onto the last of the ground (2026-12-22: the coast's, past the border).
    const open = { x: -565, y: 4, z: 220 };
    expect(regionAt(open.x, open.z)).toBeUndefined();
    expect(standable(open.x, open.z)).toBe(false);
    resolveCapsule(world, open, PLAYER.radius, PLAYER.height, true);
    expect(open.x).toBeCloseTo(-565);
    const shut = { x: -565, y: 4, z: 220 };
    resolveCapsule(world, shut, PLAYER.radius, PLAYER.height);
    expect(shut.x).toBeGreaterThan(-565);
    expect(standable(shut.x, shut.z)).toBe(true);

    const hole = {
      colliders: [{ kind: 'box' as const, fall: true, min: { x: -2, y: -4, z: -2 }, max: { x: 2, y: 3, z: 2 } }],
      off: new Set<Collider>(),
      ground: () => 0,
      contain: () => {},
    };
    const inIt = { x: 0, y: 0, z: 0 };
    resolveCapsule(hole, inIt, 0.4, 1.8, true);
    expect(inIt).toMatchObject({ x: 0, z: 0 });
    resolveCapsule(hole, inIt, 0.4, 1.8);
    expect(Math.hypot(inIt.x, inIt.z)).toBeGreaterThan(1);
  });

  it('drops the Lost Echoes on the last safe ground, not in the void', () => {
    const g = createWorldGame();
    const tr = g.ecs.c.transform.get(g.player.id)!;
    const land = g.world.ground;
    g.world = { ...g.world, ground: (x, z) => (x < 0 ? -6 : land(x, z)) }; // the sea lies west of the shore
    const y = g.world.ground(12, 220);
    tr.prev = { x: 12, y, z: 220 };
    tr.pos = { x: -40, y: -6, z: 220 };
    g.player.echoes = 40;
    fallSystem(g);
    expect(g.player.falling).not.toBeNull(); // the sea is a fall too (round 55), and the death comes at the end of it
    for (let i = 0; i < 400 && g.ecs.c.health.get(g.player.id)!.hp > 0; i++) { g.frame++; fallSystem(g); }
    const [drop] = g.ecs.query('drop');
    expect(g.ecs.c.drop.get(drop)!.amount).toBe(40);
    expect(g.ecs.c.transform.get(drop)!.pos.x).toBeCloseTo(12);
    expect(g.ecs.c.transform.get(drop)!.pos.z).toBeCloseTo(220);
    expect(g.ecs.c.transform.get(drop)!.pos.y).toBeCloseTo(g.world.ground(12, 220));
    expect(g.ecs.c.health.get(g.player.id)!.hp).toBe(0);
    expect(g.ecs.c.actor.get(g.player.id)!.move).toBe('death');
    fallSystem(g);
    expect(g.ecs.query('drop')).toHaveLength(1);
  });

  it('what ails him does not finish him in mid-air, where his Echoes would be out of reach', () => {
    const g = createWorldGame();
    const id = g.player.id;
    const lip = { ...g.ecs.c.transform.get(id)!.pos };
    g.player.echoes = 40;
    load(g, id, id, { kind: 'poison', load: 9999 });
    g.ecs.c.health.get(id)!.hp = 1;
    g.player.falling = { frame: 0, vy: 0, vx: 0, vz: 0, spin: 1, lip, water: null };
    for (let i = 0; i < 400 && g.ecs.c.health.get(id)!.hp > 0; i++) {
      g.frame++;
      afflictionSystem(g, 1 / SIM.hz);
      fallSystem(g);
    }
    const [drop] = g.ecs.query('drop');
    expect(g.ecs.c.transform.get(drop)!.pos.y).toBeCloseTo(g.world.ground(lip.x, lip.z));
    expect(g.player.falling!.frame).toBe(FALL.frames);
  });

  it('nor does the cold of a realm fill its gauge on the way down', () => {
    const g = createWorldGame();
    const id = g.player.id;
    const lip = findGround(g, 'mountains', 'snow', 6)!;
    const y = g.world.ground(lip.x, lip.z);
    Object.assign(g.ecs.c.transform.get(id)!, { pos: { ...lip, y }, prev: { ...lip, y } });
    const cold = (): number => g.ecs.c.ail.get(id)?.load.frost ?? 0;
    const pass = (steps: number): void => {
      for (let i = 0; i < steps; i++) {
        g.frame++;
        afflictionSystem(g, 1 / SIM.hz);
      }
    };
    pass(120);
    const had = cold();
    expect(had).toBeGreaterThan(0);
    g.player.falling = { frame: 0, vy: 0, vx: 0, vz: 0, spin: 1, lip: { ...lip, y }, water: null };
    pass(120);
    expect(cold()).toBe(had);
  });

  it('does not kill an arena fight for standing off the world map', () => {
    const { g, player } = scriptedGame();
    const tr = g.ecs.c.transform.get(player)!;
    tr.pos = { x: -80, y: -4, z: -80 };
    tr.prev = { ...tr.pos };
    fallSystem(g);
    expect(g.ecs.c.health.get(player)!.hp).toBe(PLAYER.hp);
    g.cutscene = true;
    g.overworld = createWorldGame().overworld;
    fallSystem(g);
    expect(g.ecs.c.health.get(player)!.hp).toBe(PLAYER.hp);
  });

  it('marks pits and bridge gaps as falls, and leaves mound banks and wells solid (a well has a wall, round 55)', () => {
    let holes = 0;
    let banks = 0;
    let wells = 0;
    for (const d of worldLayout().dungeons) {
      for (const p of d.parts) {
        if (p.look === 'none' && p.solid && p.fall) holes++;
        if (p.look === 'none' && p.solid && !p.fall) banks++;
        if (p.shape === 'cyl' && p.look === 'rim' && p.solid && !p.fall) wells++;
        expect(p.shape === 'cyl' && p.look === 'rim' && !!p.fall).toBe(false);
      }
    }
    expect(holes).toBeGreaterThan(0);
    expect(banks).toBeGreaterThan(0);
    expect(wells).toBeGreaterThan(0);
    const g = scriptedGame().g;
    const pieces = worldLayout().pieces;
    const bridge = spawnPiece(g, pieces.find((p) => p.seal?.look === 'none')!);
    const door = spawnPiece(g, pieces.find((p) => p.seal?.look === 'wall')!);
    expect(g.ecs.c.piece.get(bridge)!.seal.every((c) => c.fall)).toBe(true);
    expect(g.ecs.c.piece.get(door)!.seal.every((c) => !c.fall)).toBe(true);
  });

  it('lets a mount take one step off the last of the ground, then stops', () => {
    const g = createWorldGame();
    g.world = { ground: () => 0, colliders: [], off: new Set(), contain: () => {} };
    g.overworld!.quests.set(MOUNT_QUEST, QUESTS[MOUNT_QUEST].stages.length);
    // South of the university. z < 0 is owned by no region, and its coast goes on to a brink or a beach (2026-12-22); east of the hub is still Providence.
    let edge = 0;
    while (standable(256, edge - 0.5)) edge -= 0.5;
    expect(edge).toBeLessThan(-3);
    teleport(g, { x: 256, z: edge + 4, yaw: Math.PI });
    for (const [id, bodyTr] of g.ecs.c.transform) if (id !== g.player.id) bodyTr.pos.x += 20000;
    expect(toggleMount(g)).toBe(true);
    g.player.mount.speed = 20;
    const m = g.ecs.c.mover.get(g.player.id)!;
    m.vx = 0;
    m.vz = -20;
    m.face = Math.PI;
    movementSystem(g, 0.25);
    const at = g.ecs.c.transform.get(g.player.id)!.pos;
    expect(standable(at.x, at.z)).toBe(false);
    expect(at.z).toBeGreaterThan(edge - 6);
    expect(g.player.mount.speed).toBe(0);
  });
});

describe('a fall is not saved into (round 50)', () => {
  const pitAt = (x: number, z: number): Collider => ({ kind: 'box', fall: true, min: { x: x - 3, y: -9, z: z - 3 }, max: { x: x + 3, y: 9, z: z + 3 } });

  it('a save whose feet are in a pit wakes at the checkpoint, with the Echoes it carried', () => {
    const g = createWorldGame();
    const home = g.player.checkpoint;
    const spot = { x: home.x + 12, z: home.z + 9 };
    const save = { ...snapshot(g), at: { x: spot.x, z: spot.z, yaw: 0 }, echoes: 70 };
    const loaded = createWorldGame();
    loaded.world = { ...loaded.world, near: (x0, z0, x1, z1) => (x0 <= spot.x && x1 >= spot.x && z0 <= spot.z && z1 >= spot.z ? [pitAt(spot.x, spot.z)] : []) };
    applySave(loaded, save);
    const at = loaded.ecs.c.transform.get(loaded.player.id)!.pos;
    expect(Math.hypot(at.x - spot.x, at.z - spot.z)).toBeGreaterThan(5);
    expect(Math.hypot(at.x - home.x, at.z - home.z)).toBeLessThan(1);
    expect(loaded.player.echoes).toBe(70);
    fallSystem(loaded);
    expect(loaded.ecs.c.actor.get(loaded.player.id)!.move).not.toBe('death');
    expect(loaded.ecs.c.health.get(loaded.player.id)!.hp).toBeGreaterThan(0);
  });

  it('a save on ordinary ground loads where it was taken', () => {
    const g = createWorldGame();
    const home = g.player.checkpoint;
    const here = { x: home.x + 2, z: home.z + 2, yaw: 1 };
    const loaded = createWorldGame();
    applySave(loaded, { ...snapshot(g), at: here });
    const at = loaded.ecs.c.transform.get(loaded.player.id)!.pos;
    expect(at.x).toBeCloseTo(here.x);
    expect(at.z).toBeCloseTo(here.z);
  });
});


describe('a ledge is a fall, not a wall of death (round 54)', () => {
  /** A pit east of the hub's spawn, on flat ground, and the investigator on its western lip. */
  function atTheLip() {
    const g = createWorldGame();
    const home = g.player.checkpoint;
    const pit: Collider = { kind: 'box', fall: true, min: { x: home.x + 10, y: -9, z: home.z - 3 }, max: { x: home.x + 16, y: 9, z: home.z + 3 } };
    g.world = { ground: () => 0, colliders: [pit], off: new Set(), contain: () => {} };
    const tr = g.ecs.c.transform.get(g.player.id)!;
    const place = (x: number): void => {
      tr.prev = { x: tr.pos.x, y: 0, z: home.z };
      tr.pos = { x, y: 0, z: home.z };
    };
    return { g, tr, pit, place, home };
  }

  it('lets the body balance on the very edge and step back: nothing begins while any of the feet is on the floor', () => {
    const { g, tr, pit, place } = atTheLip();
    const fell: string[] = [];
    g.events.on('Fell', () => void fell.push('Fell'));
    place(pit.min.x - PLAYER.radius + 0.1); // the capsule hangs over the void by a hand's breadth: the centre is a stride short of it
    fallSystem(g);
    for (const over of [0.05, 0.12, FALL.foot - 0.01]) { // the centre over the void, a heel still on the stone
      place(pit.min.x + over);
      fallSystem(g);
      expect(g.player.falling).toBeNull();
      expect(g.ecs.c.actor.get(g.player.id)!.move).toBeNull(); // no animation is begun that would condemn a body that can still save itself
    }
    place(pit.min.x - 0.5); // stepping back
    fallSystem(g);
    expect(g.player.falling).toBeNull();
    expect(g.ecs.c.health.get(g.player.id)!.hp).toBe(PLAYER.hp);
    expect(fell).toEqual([]);
    expect(tr.pos.x).toBeCloseTo(pit.min.x - 0.5);
  });

  it('falls only when none of the feet has the floor, along any side of the drop', () => {
    const { g, pit, place, home } = atTheLip();
    place(pit.min.x + FALL.foot + 0.03);
    fallSystem(g);
    expect(g.player.falling).not.toBeNull();
    // The far side too, and the corner: a ring that still reaches the floor keeps the body up.
    const again = atTheLip();
    again.place(pit.max.x - FALL.foot + 0.03);
    fallSystem(again.g);
    expect(again.g.player.falling).toBeNull();
    again.place(pit.max.x - FALL.foot - 0.03);
    fallSystem(again.g);
    expect(again.g.player.falling).not.toBeNull();
    const corner = atTheLip();
    corner.tr.pos = { x: pit.min.x + FALL.foot * 0.8, y: 0, z: home.z - 3 + FALL.foot * 0.8 }; // over the corner by less than a foot each way
    fallSystem(corner.g);
    expect(corner.g.player.falling).toBeNull();
  });

  it('goes over, falls for a second and a bit with the run-up carried a little way, and dies at the foot of the drop', () => {
    const { g, tr, pit, place } = atTheLip();
    const events: string[] = [];
    let died: { x: number; y: number; z: number } | undefined;
    g.events.on('Fell', () => void events.push('Fell'));
    g.events.on('Died', ({ entity, at }) => {
      if (entity !== g.player.id) return;
      events.push('Died');
      died = at;
    });
    g.player.echoes = 55;
    place(pit.min.x - 0.2);
    fallSystem(g); // safe: the last feet are stored here
    const lip = { x: tr.pos.x, z: tr.pos.z };
    tr.prev = { ...tr.pos };
    tr.pos = { ...tr.pos, x: pit.min.x + 0.25 }; // a run of 6 m/s a frame over: no part of the feet is on the floor
    tr.prev.x = tr.pos.x - 6 / SIM.hz;
    fallSystem(g);
    expect(g.player.falling).not.toBeNull();
    expect(events).toEqual(['Fell']);
    expect(g.ecs.c.health.get(g.player.id)!.hp).toBe(PLAYER.hp); // alive: it is a fall, not a wall
    const x0 = tr.pos.x;
    let last = tr.pos.y;
    for (let i = 1; i < FALL.frames; i++) {
      movementSystem(g, 1 / SIM.hz); // the ground has no say over the falling body
      fallSystem(g);
      expect(tr.pos.y).toBeLessThan(last);
      last = tr.pos.y;
      expect(g.ecs.c.actor.get(g.player.id)!.move).not.toBe('death');
    }
    expect(tr.pos.x - x0).toBeGreaterThan(0.1); // the run-up carried it on...
    expect(tr.pos.x - x0).toBeLessThan(0.5); // ...but not across the pit
    expect(last).toBeLessThan(-8); // a deep drop
    expect(events).toEqual(['Fell']);
    movementSystem(g, 1 / SIM.hz);
    fallSystem(g); // the last frame of the drop
    expect(events).toEqual(['Fell', 'Died']);
    expect(g.ecs.c.health.get(g.player.id)!.hp).toBe(0);
    expect(g.ecs.c.actor.get(g.player.id)!.move).toBe('death');
    expect(died!.x).toBeCloseTo(lip.x);
    expect(died!.z).toBeCloseTo(lip.z);
    const [drop] = g.ecs.query('drop');
    expect(g.ecs.c.drop.get(drop)!.amount).toBe(55);
    expect(g.ecs.c.transform.get(drop)!.pos.x).toBeCloseTo(lip.x); // the Echoes wait on the ground at the lip, not in the pit
    for (let i = 0; i < 90; i++) movementSystem(g, 1 / SIM.hz);
    expect(tr.pos.y).toBeLessThan(-8); // and the body stays where it fell until the waking
    restore(g, g.player.id, g.player.checkpoint);
    expect(g.player.falling).toBeNull();
    expect(tr.pos.y).toBeGreaterThan(-1);
  });

  it('goes down the slope past the land\'s end into the sea, and falls only where the water is, not at the border (round 55)', () => {
    const g = createWorldGame();
    const tr = g.ecs.c.transform.get(g.player.id)!;
    // West of Arkham: x < -512 is owned by no region, and the ground goes on (2026-12-22: to a cliff's brink in one place, tests/coastWalk.test.ts, and in another down a beach).
    const beach = (z: number): boolean => {
      let x = -512;
      while (standable(x - 0.25, z)) x -= 0.25;
      return x < -520 && [0.25, 1, 2, 3].every((d) => !strandAt(x - d, z)?.face);
    };
    const walk = { x: -500, z: Array.from({ length: 400 }, (_, k) => 60 + k).find(beach)! };
    tr.pos = { x: walk.x, y: g.world.ground(walk.x, walk.z), z: walk.z };
    tr.prev = { ...tr.pos };
    let crossed = -1;
    let fellAt: { x: number; y: number; ground: number } | null = null;
    for (let f = 0; f < 600 && !fellAt; f++) {
      tr.prev = { ...tr.pos };
      tr.pos.x -= 0.07; // the ground has the body's feet (movement.ts): it goes where the surface goes
      tr.pos.y = g.world.ground(tr.pos.x, tr.pos.z);
      if (crossed < 0 && regionAt(tr.pos.x, tr.pos.z) === undefined) crossed = f;
      fallSystem(g);
      if (g.player.falling) fellAt = { x: tr.pos.x, y: tr.pos.y, ground: g.world.ground(tr.pos.x, tr.pos.z) };
    }
    expect(crossed).toBeGreaterThan(0);
    expect(fellAt).not.toBeNull();
    expect(fellAt!.x).toBeLessThan(-512 - 3); // well past the border, on the slope...
    expect(fellAt!.y).toBeLessThanOrEqual(WORLD.seaLevel + 0.4 + 0.05); // ...and only at the water
    expect(g.ecs.c.health.get(g.player.id)!.hp).toBe(PLAYER.hp); // a fall, not the quick end
    expect(g.ecs.c.actor.get(g.player.id)!.move).not.toBe('death');
    expect(g.player.falling!.water).not.toBeNull(); // it is the sea's fall (systems/waterFall.ts): the splash, the tentacle, the depth
    for (let i = 0; i < 400 && g.ecs.c.health.get(g.player.id)!.hp > 0; i++) { g.frame++; fallSystem(g); }
    expect(g.ecs.c.health.get(g.player.id)!.hp).toBe(0);
  });

  it('balances at the last of the ground by the shore, and falls where none is left (round 55)', () => {
    const rim = (x: number, ground: (x: number, z: number) => number, y: number) => {
      const g = createWorldGame();
      g.world = { ground, colliders: [], off: new Set(), contain: () => {} };
      const tr = g.ecs.c.transform.get(g.player.id)!;
      tr.prev = { x, y, z: 220 };
      tr.pos = { x, y, z: 220 };
      return { g, tr };
    };
    const shore = (x: number): number => (x > 100 ? -1.2 : -3);
    const wading = rim(100.05, shore, -3);
    fallSystem(wading.g);
    expect(wading.g.player.falling).toBeNull();
    const deep = rim(99, shore, -3);
    fallSystem(deep.g);
    expect(deep.g.player.falling).not.toBeNull();
    expect(deep.g.ecs.c.health.get(deep.g.player.id)!.hp).toBe(PLAYER.hp);
  });

  it('lets go of what the body was doing, and hears no input while it falls', () => {
    const { g, tr, pit, place } = atTheLip();
    place(pit.min.x - 0.2);
    fallSystem(g);
    Object.assign(g.player, { sprinting: true, dodgeHeld: 20, blockHeld: true });
    tr.prev = { ...tr.pos };
    tr.pos.x = pit.min.x + 0.25;
    fallSystem(g);
    expect(g.player.falling).not.toBeNull();
    expect(g.player.sprinting).toBe(false);
    expect(g.player.dodgeHeld).toBe(-1);
    expect(g.player.blockHeld).toBe(false);
    const input = emptyInput();
    input.moveY = 1;
    input.pressed.light = true;
    playerControl(g, input);
    const m = g.ecs.c.mover.get(g.player.id)!;
    expect([m.vx, m.vz]).toEqual([0, 0]);
    expect(g.player.buffer.action).toBeNull(); // a press while falling is not queued for the waking
  });

  it('cannot be struck or shoved by any source while it falls, a ground strike included (Codex, PR #132)', () => {
    const { g, tr, pit, place } = atTheLip();
    place(pit.min.x + 0.25);
    fallSystem(g);
    expect(g.player.falling).not.toBeNull();
    const sky = g.ecs.spawn(); // a body of no kind, as a bolt from the sky is dealt (skyStrikes.ts)
    g.ecs.c.transform.set(sky, { pos: { ...tr.pos }, prev: { ...tr.pos }, yaw: 0, prevYaw: 0 });
    const outcome = strike(g, sky, g.player.id, { damage: 500, poise: 99, guard: 0, hitstop: 6, parryable: false, interrupts: false, unblockable: true }, tr.pos);
    expect(outcome).toBe('dodged');
    expect(g.ecs.c.health.get(g.player.id)!.hp).toBe(PLAYER.hp);
    const at = { ...tr.pos };
    shove(g, g.player.id, { x: at.x - 2, y: at.y, z: at.z }, 3);
    expect(g.ecs.c.shove.has(g.player.id)).toBe(false);
    g.player.falling = null; // and once up again, the same bolt strikes
    expect(strike(g, sky, g.player.id, { damage: 5, poise: 0, guard: 0, hitstop: 0, parryable: false, interrupts: false, unblockable: true }, tr.pos)).not.toBe('dodged');
  });

  it('says how long is left of it once the world is to go, from the first of the drop to its foot (2026-12-30)', () => {
    const left = (frame: number) => fallLeaves({ frame, vy: 0, vx: 0, vz: 0, spin: 1, lip: { x: 0, y: 0, z: 0 }, water: null });
    expect(fallLeaves(null)).toBeNull();
    expect(left(FALL.goes - 1)).toBeNull(); // (it is seen that the edge was gone over, before anything else is)
    expect(left(FALL.goes)).toBeCloseTo((FALL.frames - FALL.goes) / SIM.hz);
    expect(left(FALL.frames)).toBe(0);
    expect(left(FALL.goes)! - LAST_FLIGHT * CLOSES.fall.life).toBeGreaterThan(0.4); // time enough for the world to come apart, and its last pixels to be gone
  });

  it('closes the picture in as the drop goes on, and holds it so until the waking', () => {
    const f = (frame: number) => fallDark({ frame, vy: 0, vx: 0, vz: 0, spin: 1, lip: { x: 0, y: 0, z: 0 }, water: null });
    expect(fallDark(null)).toBe(0);
    expect(f(0)).toBe(0);
    expect(f(Math.floor(FALL.frames * FALL.dark[0]))).toBe(0);
    let before = 0;
    for (let i = 0; i <= FALL.frames; i++) {
      expect(f(i)).toBeGreaterThanOrEqual(before);
      before = f(i);
    }
    expect(f(FALL.frames)).toBe(1);
    expect(f(FALL.frames + 150)).toBe(1);
  });
});
