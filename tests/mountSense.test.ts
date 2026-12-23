import { describe, expect, it } from 'vitest';
import { wrapAngle } from '../src/core/geom';
import { emptyInput } from '../src/core/input';
import { MOUNT_QUEST, MOUNT_TRAVERSAL as T, noseOf } from '../src/data/mounts';
import { QUESTS } from '../src/data/quests';
import { SIM } from '../src/data/tuning';
import { teleport } from '../src/systems/checkpoints';
import type { Game } from '../src/systems/components';
import { createWorldGame } from '../src/systems/game';
import { footprintClear } from '../src/systems/mountGround';
import { controlMount, selectMount, setAutomobileEntitlement, toggleMount } from '../src/systems/mounts';
import { movementSystem } from '../src/systems/movement';
import type { Collider } from '../src/world/colliders';
import { makeProp, propCollider } from '../src/world/props';

const DT = 1 / SIM.hz;
function openGame(id: 'grey' | 'automobile', solids: Collider[], ground: (x: number, z: number) => number = () => 0): Game {
  const g = createWorldGame();
  g.world = { ground, colliders: [], off: new Set(), contain: () => {} };
  teleport(g, { x: 256, z: 240, yaw: 0 });
  g.overworld!.quests.set(MOUNT_QUEST, QUESTS[MOUNT_QUEST].stages.length);
  setAutomobileEntitlement(g, true);
  selectMount(g, id);
  expect(toggleMount(g)).toBe(true);
  g.world.colliders.push(...solids);
  return g;
}
const where = (g: Game) => g.ecs.c.transform.get(g.player.id)!;
/** Rides with the stick held toward `heading` for `seconds`; the slowest it went once it was up to its pace, and whether it was ever in anything. */
function ride(g: Game, seconds: number, heading = 0): { slowest: number; clear: boolean; swing: number } {
  let [slowest, clear, swing] = [Infinity, true, 0];
  for (let i = 0; i < seconds * SIM.hz; i++) {
    g.camera.yaw = 0;
    const input = emptyInput();
    input.moveY = Math.cos(heading);
    input.moveX = -Math.sin(heading);
    const was = where(g).yaw;
    controlMount(g, input);
    movementSystem(g, DT);
    swing = Math.max(swing, Math.abs(wrapAngle(where(g).yaw - was)));
    if (i > SIM.hz) slowest = Math.min(slowest, g.player.mount.speed);
    clear &&= footprintClear(g, where(g).pos, where(g).yaw, true);
  }
  return { slowest, clear, swing };
}
const tree = (x: number, z: number, radius = 0.4): Collider => ({ kind: 'cylinder', x, z, radius, y0: -1, y1: 8 });

describe.each(['grey', 'automobile'] as const)('%s is not held up by small things (2026-12-23)', (id) => {
  it('goes round a tree dead ahead of itself, at its pace, and back to the way asked', () => {
    for (const x of [255.6, 256, 256.5]) {
      const g = openGame(id, [tree(x, 253)]);
      const r = ride(g, 5.4);
      expect(r.slowest).toBeGreaterThan(T.cruise * 0.8);
      expect(r.clear).toBe(true);
      expect(where(g).pos.z).toBeGreaterThan(268);
      expect(Math.abs(where(g).yaw)).toBeLessThan(0.05);
    }
  });

  it('threads a wood without coming to a stand', () => {
    const wood = [...Array(17)].map((_, i) => tree(256 + ((i * 7.31) % 19) - 9.5, 251 + i * 1.7));
    const g = openGame(id, wood);
    const r = ride(g, 6.4);
    expect(r.clear).toBe(true);
    expect(where(g).pos.z).toBeGreaterThan(276);
    expect(r.swing).toBeLessThan(0.09); // no snap
  });

  it('comes off a wall it meets aslant and goes on along it, and stops at one it is ridden square at', () => {
    const wall = (yaw: number): Collider => ({ kind: 'obox', x: 256, z: 256, hx: 30, hz: 0.3, yaw, y0: -1, y1: 5 });
    const g = openGame(id, [wall(0.6)]);
    const r = ride(g, 6);
    expect(r.slowest).toBeGreaterThan(1.5);
    expect(r.clear).toBe(true);
    expect(Math.hypot(where(g).pos.x - 256, where(g).pos.z - 240)).toBeGreaterThan(20);
    const h = openGame(id, [wall(0)]);
    ride(h, 5);
    expect(h.player.mount.speed).toBe(0);
    expect(where(h).pos.z + noseOf(id)).toBeGreaterThan(255.4); // at the wall, by its own length
  });

  it('goes over a stump, a log and a small stone with a jolt; a boulder still stands', () => {
    const rng = () => 0.5;
    const small = [makeProp('stump', 256.9, 252, rng, 0, [0.4, 0, 0.6]), makeProp('log', 256, 257, rng, 0, [1.8, 0.25, 0.45]), makeProp('rock', 255.2, 262, rng, 0, [0.9, 0, 0.72])].map((p) => propCollider({ ...p, y: 0 })!);
    expect(small.every((c) => c.low)).toBe(true);
    expect(propCollider(makeProp('rock', 256, 262, rng, 0, [2, 0, 1.6]))!.low).toBeUndefined();
    const g = openGame(id, small);
    const jolts: number[] = [];
    g.events.on('MountJolt', (e) => jolts.push(e.force));
    const r = ride(g, 5);
    expect(jolts.length).toBeGreaterThanOrEqual(4); // both axles over the log, at the least
    expect(r.slowest).toBeGreaterThan(T.cruise * 0.7);
    expect(Math.abs(where(g).pos.x - 256)).toBeLessThan(0.01);
  });

  it('takes a steep bank slower rather than standing at its foot', () => {
    const g = openGame(id, [], (_x, z) => Math.max(0, Math.min(8, (z - 250) * 0.8)));
    const r = ride(g, 6);
    expect(where(g).pos.z).toBeGreaterThan(262);
    expect(r.slowest).toBeLessThan(T.cruise * 0.9);
    expect(r.slowest).toBeGreaterThan(1.5);
  });
});
