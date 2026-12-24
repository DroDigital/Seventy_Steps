/**
 * 2026-12-23, snow that gives way: what presses it (render/snowPrints.ts), each thing in its own shape, only where snow lies, and none of it writing to the game; and the wind's
 * drifts over what no one has trodden (render/snowDrifts.ts), which must meet themselves at every edge and lean no way as a whole.
 */
import * as THREE from 'three';
import { beforeEach, describe, expect, it } from 'vitest';
import { REGIONS } from '../src/data/regions';
import { SNOW } from '../src/data/snowTuning';
import { drain } from '../src/core/slicer';
import { createActorViews } from '../src/render/actorViews';
import { snowClear, snowTick } from '../src/render/snow';
import { driftSteps } from '../src/render/snowDrifts';
import { snowField } from '../src/render/snowField';
import { createSnowPrints, pressBlast, pressBody, pressBoot, pressHoof, pressLane, pressMelt, sinkOf, snowAt, snowyAt } from '../src/render/snowPrints';
import { snowUniforms } from '../src/render/snowUniforms';
import { spawnCreature } from '../src/systems/creatures';
import { createWorldGame } from '../src/systems/game';
import type { Game } from '../src/systems/components';
import { findGround } from './footHelpers';

beforeEach(() => snowClear());

const nobody = { spawn: () => undefined, update: () => undefined } as never;
/** A game with the investigator on open snow, and a run of it before them. */
function onSnow(run = 20): { g: Game; x: number; z: number } {
  const g = createWorldGame();
  const at = findGround(g, 'mountains', 'snow', run)!;
  const tr = g.ecs.c.transform.get(g.player.id)!;
  tr.pos = { x: at.x, y: g.world.ground(at.x, at.z), z: at.z };
  tr.prev = { ...tr.pos };
  g.overworld!.region = 'mountains';
  return { g, ...at };
}

describe('what presses the snow', () => {
  it('the open snow is whole, a road through it is trodden, and other ground has none', () => {
    const { g, x, z } = onSnow();
    expect(snowAt(g, x, z)).toBe(1);
    expect(snowyAt(x, z)).toBe(true);
    const mud = findGround(g, 'innsmouth', 'mud')!;
    expect(snowAt(g, mud.x, mud.z)).toBe(0);
    expect(sinkOf(g, mud.x, mud.z, 3)).toBe(0);
    expect(sinkOf(g, x, z, 6), 'deeper at a run').toBeGreaterThan(sinkOf(g, x, z, 0));
    expect(sinkOf(g, x, z, 0)).toBeGreaterThan(0.04);
    for (const r of REGIONS) if (r.biome.texture === 'snow') expect((r.biome as { patch?: string }).patch, `${r.id}: snow and nothing between`).toBeUndefined();
  });

  it('lets down whoever stands on it, and lifts none but the one who rides out of it', () => {
    const { g, x, z } = onSnow();
    const other = [...g.ecs.c.npc.keys()][0]!;
    for (const id of [...g.ecs.c.model.keys()]) if (id !== other && id !== g.player.id) g.ecs.c.model.delete(id);
    const tr = g.ecs.c.transform.get(other)!;
    tr.pos = { x: x + 3, y: g.world.ground(x + 3, z), z };
    tr.prev = { ...tr.pos };
    const views = createActorViews(new THREE.Scene(), g);
    let time = 0;
    const sunk = (id: number): number => {
      for (let k = 0; k < 90; k++) views.update(1, (time += 1 / 60), false);
      return g.ecs.c.transform.get(id)!.pos.y - new Map(views.figures()).get(id)!.root.position.y;
    };
    const depth = sinkOf(g, x + 3, z, 0);
    expect(depth).toBeGreaterThan(0.04);
    expect(sunk(other)).toBeCloseTo(depth, 3);
    g.player.mount.active = 'grey';
    expect(sunk(other), 'one on foot, while the investigator rides').toBeCloseTo(depth, 3);
  });

  it('a boot: as long and as broad as one, along the way it points, the toe as deep as it went', () => {
    pressBoot(0, 0, Math.PI / 2, 0.04, 0.1); // pointing along x
    const B = SNOW.boots;
    expect(snowField.at(0.09, 0)).toBeGreaterThan(0.08);
    expect(snowField.at(-0.09, 0)).toBeGreaterThan(0.03);
    expect(snowField.at(-0.09, 0)).toBeLessThan(0.06);
    expect(snowField.at(B.length / 2 + 0.03, 0), 'no longer than a boot').toBeLessThanOrEqual(0);
    expect(snowField.at(0.05, B.width / 2 + 0.03), 'no broader').toBeLessThanOrEqual(0);
  });

  it('a lane drawn on step by step is one lane: flat along its floor, with nothing fallen back into it', () => {
    for (let k = 0; k < 40; k++) pressLane({ x: 0, z: k * 0.12 }, { x: 0, z: (k + 1) * 0.12 }, 0.4, 0.12, { wall: 0.1, lip: 0.04, spill: 0.15, firm: 0.7 });
    const floor = Array.from({ length: 150 }, (_, i) => snowField.at(0.01, 0.3 + i * 0.027));
    expect(Math.min(...floor)).toBeGreaterThan(0.115);
    expect(snowField.at(0.47, 2), 'and a lip beside it').toBeLessThan(-0.003);
  });

  it('a blast: a hole deepest in the middle, ragged about its rim, its snow thrown out beyond', () => {
    pressBlast(5, 5, 1.2, 0.15);
    expect(snowField.at(5, 5)).toBeGreaterThan(0.12);
    const reach = Array.from({ length: 40 }, (_, i) => {
      const a = (i / 40) * Math.PI * 2;
      let r = 0;
      while (r < 2.5 && snowField.at(5 + Math.cos(a) * r, 5 + Math.sin(a) * r) > 0.02) r += 0.03;
      return r;
    });
    expect(Math.max(...reach) - Math.min(...reach), 'no ring drawn with a compass').toBeGreaterThan(0.15);
    expect(Math.min(...reach)).toBeGreaterThan(0.4);
    let out = 0;
    for (let i = 0; i < 400; i++) if (snowField.at(5 + Math.cos(i) * (1.1 + (i % 9) * 0.1), 5 + Math.sin(i) * (1.1 + (i % 9) * 0.1)) < -0.005) out++;
    expect(out).toBeGreaterThan(60);
  });

  it('what falls dead leaves a body\'s shape, and fire a hollow with an edge eaten in and out: neither an oval drawn with a compass', () => {
    pressBody(0, 0, 0, 0.5, 0.12, 7);
    expect(snowField.at(0, 0), 'the trunk').toBeGreaterThan(0.1);
    let [deep, wide] = [0, 0];
    for (let x = -1.2; x <= 1.2; x += 0.04) for (let z = -1.2; z <= 1.2; z += 0.04) if (snowField.at(x, z) > 0.03) (deep++, (wide = Math.max(wide, Math.hypot(x, z))));
    expect(wide, 'limbs flung out').toBeGreaterThan(0.7);
    expect((deep * 0.04 * 0.04) / (Math.PI * wide * wide), 'and snow between them').toBeLessThan(0.55);
    pressMelt(6, 0, 1.2, 0.12);
    const reach = Array.from({ length: 48 }, (_, i) => {
      const a = (i / 48) * Math.PI * 2;
      let r = 0;
      while (r < 2 && snowField.at(6 + Math.cos(a) * r, Math.sin(a) * r) > 0.015) r += 0.02;
      return r;
    });
    expect(Math.max(...reach) - Math.min(...reach)).toBeGreaterThan(0.12);
    expect(snowField.at(7.5, 0), 'nothing thrown up beside it').toBeGreaterThanOrEqual(0);
  });

  it('a hoof only where there is snow', () => {
    const { g, x, z } = onSnow();
    pressHoof(g, x, z, 0);
    expect(snowField.at(x, z)).toBeGreaterThan(0.03);
    const mud = findGround(g, 'innsmouth', 'mud')!;
    pressHoof(g, mud.x, mud.z, 0);
    expect(snowField.at(mud.x, mud.z)).toBe(0);
  });

  it('a creature leaves its prints as it walks there, one that crawls a trough, one that stands none; and the game is not written to', () => {
    const { g, x, z } = onSnow();
    const prints = createSnowPrints(g, () => [], nobody);
    const [ghoul, still, blob] = [spawnCreature(g, 'ghoul', { x: x + 3, z, yaw: 0 })!, spawnCreature(g, 'ghoul', { x: x - 3, z, yaw: 0 })!, spawnCreature(g, 'shoggoth', { x: x + 9, z, yaw: 0 })!];
    const hp = JSON.stringify([...g.ecs.c.health]);
    for (let i = 0; i <= 60; i++) {
      for (const id of [ghoul, blob]) {
        const tr = g.ecs.c.transform.get(id)!;
        tr.prev = { ...tr.pos };
        tr.pos = { x: tr.pos.x, z: z + i * 0.1, y: g.world.ground(tr.pos.x, z + i * 0.1) };
        if (!i) tr.prev = { ...tr.pos };
      }
      const s = g.ecs.c.transform.get(still)!;
      s.prev = { ...s.pos };
      prints.update(i / 30, 1);
    }
    const pressed = (cx: number, half: number): number => {
      let n = 0;
      for (let dz = 0.5; dz < 5.5; dz += 0.05) for (let dx = -half; dx <= half; dx += 0.05) if (snowField.at(cx + dx, z + dz) > 0.02) n++;
      return n / (5 / 0.05) / ((2 * half) / 0.05);
    };
    expect(pressed(x + 3, 0.6)).toBeGreaterThan(0.02);
    expect(pressed(x + 3, 0.6), 'prints, with snow between them').toBeLessThan(0.6);
    expect(pressed(x + 9, 0.3), 'a trough').toBeGreaterThan(0.95);
    expect(pressed(x - 3, 0.6)).toBe(0);
    expect(JSON.stringify([...g.ecs.c.health])).toBe(hp);
    expect(snowUniforms.uSnowBox.value.z, 'and the shaders are told where').toBeGreaterThan(5);
  });

  it('off the snow nothing is kept, sent or read', () => {
    const g = createWorldGame();
    const mud = findGround(g, 'innsmouth', 'mud', 10)!;
    const tr = g.ecs.c.transform.get(g.player.id)!;
    tr.pos = { x: mud.x, y: g.world.ground(mud.x, mud.z), z: mud.z };
    g.overworld!.region = 'innsmouth';
    const prints = createSnowPrints(g, () => [], nobody);
    for (let i = 0; i < 5; i++) prints.update(i / 60, 1);
    expect(snowField.count).toBe(0);
    expect(snowUniforms.uSnowBox.value.z).toBe(0);
    snowTick(1);
  });
});

describe('the drifts', () => {
  const n = 256;
  const tile = drain(driftSteps(n));
  const at = (i: number, j: number, c: number): number => tile[(((j % n) + n) % n) * n * 4 + (((i % n) + n) % n) * 4 + c]!;

  it('meet themselves at every edge: no step there is greater than those within', () => {
    for (const c of [0, 1, 2, 3]) {
      let [within, across] = [0, 0];
      for (let k = 0; k < n; k++) {
        for (let i = 1; i < n; i += 5) within = Math.max(within, Math.abs(at(i, k, c) - at(i - 1, k, c)), Math.abs(at(k, i, c) - at(k, i - 1, c)));
        across = Math.max(across, Math.abs(at(0, k, c) - at(n - 1, k, c)), Math.abs(at(k, 0, c) - at(k, n - 1, c)));
      }
      expect(across, `channel ${c}`).toBeLessThanOrEqual(within * 1.1);
    }
  });

  it('lean no way as a whole, and are neither flat nor cut off', () => {
    for (const c of [0, 1]) {
      let [sum, spread, full] = [0, 0, 0];
      for (let o = c; o < tile.length; o += 4) {
        sum += tile[o]! - 128;
        spread += (tile[o]! - 128) ** 2;
        if (tile[o]! <= 1 || tile[o]! === 255) full++;
      }
      expect(Math.abs(sum / (n * n)), `slope ${c}`).toBeLessThan(2.5);
      expect(Math.sqrt(spread / (n * n))).toBeGreaterThan(8);
      expect(full / (n * n)).toBeLessThan(0.01);
    }
  });
});
