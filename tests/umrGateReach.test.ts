import { describe, expect, it } from 'vitest';
import { distXZ, yawOf } from '../src/core/geom';
import { GATE_REACH } from '../src/data/finale';
import { reachableGate } from '../src/systems/guide';
import { resolveCapsule, type Collider } from '../src/world/colliders';
import { bossGame } from './bossHelpers';
import { place } from './helpers';

describe("the Guide's gate", () => {
  function openGate(guideX: number, playerX: number, colliders: Collider[] = []) {
    const b = bossGame('umr_at_tawil');
    const { g, boss, fight } = b;
    fight.phase = fight.script.phases.length - 1;
    fight.arena = { x: 0, z: 0, radius: 20 };
    g.world.colliders = colliders;
    place(g, boss, guideX, 0, 0);
    place(g, g.player.id, playerX, 0, 0);
    const [him, me] = [boss, g.player.id].map((e) => g.ecs.c.transform.get(e)!.pos);
    return { ...b, gate: reachableGate(g, fight, him!, yawOf(him!.x - me!.x, him!.z - me!.z)) }; // (2026-12-29: it opens in answer to the turnings; the talk is tests/guide.test.ts's)
  }

  it('keeps the gate inside the fog when the Guide yields at the rim', () => {
    const { g, fight, gate } = openGate(17, 12);
    expect(distXZ(gate, fight.arena)).toBeLessThanOrEqual(fight.arena.radius - g.ecs.c.body.get(g.player.id)!.radius);
  });

  it('chooses a clear route when a wall blocks the original direction', () => {
    const wall: Collider = { kind: 'box', min: { x: 2, y: -1, z: -2 }, max: { x: 4, y: 4, z: 2 } };
    const { g, gate } = openGate(0, -4, [wall]);
    expect(gate).not.toEqual({ x: 9, z: 0 });
    const body = g.ecs.c.body.get(g.player.id)!;
    for (let i = 1; i <= 100; i++) {
      const x = -4 + (gate.x + 4) * i / 100;
      const z = gate.z * i / 100;
      const pos = { x, y: g.world.ground(x, z), z };
      resolveCapsule(g.world, pos, body.radius, body.height);
      expect(Math.hypot(pos.x - x, pos.z - z)).toBeLessThan(0.01);
    }
  });

  it('leaves passage available even when no candidate has a clear route', () => {
    const walls: Collider[] = [
      { kind: 'box', min: { x: -3, y: -1, z: -1.5 }, max: { x: -2.5, y: 4, z: 1.5 } },
      { kind: 'box', min: { x: -5.5, y: -1, z: -1.5 }, max: { x: -5, y: 4, z: 1.5 } },
      { kind: 'box', min: { x: -5.5, y: -1, z: -1.5 }, max: { x: -2.5, y: 4, z: -1 } },
      { kind: 'box', min: { x: -5.5, y: -1, z: 1 }, max: { x: -2.5, y: 4, z: 1.5 } },
    ];
    const { g, gate } = openGate(0, -4, walls);
    const me = g.ecs.c.transform.get(g.player.id)!.pos;
    expect(distXZ(me, gate)).toBeLessThanOrEqual(GATE_REACH);
  });
});
