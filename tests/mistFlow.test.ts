import { describe, expect, it } from 'vitest';
import { FLOW_CELL, FLOW_DT, FLOW_SIZE, MistFlow } from '../src/render/mistFlow';
import type { Collider, CollisionWorld } from '../src/world/colliders';
import { createMistCurrent } from '../src/render/mistCurrent';
import { createPostPass } from '../src/render/postPass';
import { Texture } from 'three';

const world = (...colliders: Collider[]): CollisionWorld => ({
  colliders: [], near: () => colliders, off: new Set(), ground: () => 0, contain() {},
});
const centre = FLOW_SIZE / 2 * (FLOW_SIZE + 1);
const field = () => {
  const flow = new MistFlow();
  flow.centre(0, 0, true);
  return flow;
};

describe('local ground mist', () => {
  it('leaves a persistent channel and raised edges, then relaxes after a stop', () => {
    const flow = field();
    for (let i = 0; i < 6; i++) {
      flow.stir(0, 0, 1, 0, 1, 0.7);
      flow.step(i * FLOW_DT, 0, 0);
    }
    expect(flow.density[centre]).toBeLessThan(0.65);
    expect(Math.max(...flow.density)).toBeGreaterThan(1.15);
    flow.step(6 * FLOW_DT, 0, 0);
    const gap = flow.density[centre];
    expect(gap).toBeLessThan(0.85);
    for (let i = 7; i < 120; i++) flow.step(i * FLOW_DT, 0, 0);
    expect(flow.density[centre]).toBeGreaterThan(gap);
    expect(flow.density.every(v => Number.isFinite(v) && v >= 0 && v <= 2.4)).toBe(true);
  });

  it('steers wind around a pillar and keeps hidden and overhead props out of the fluid', () => {
    const flow = field();
    const pillar: Collider = { kind: 'cylinder', x: 0, z: 0, y0: 0, y1: 2, radius: 0.8 };
    const scene = world(pillar, { ...pillar, x: 3, y0: 1.9 });
    flow.obstacles(scene, 0);
    expect(flow.solid[centre]).toBe(1);
    expect(flow.solid[centre + 10]).toBe(0);
    for (let i = 0; i < 12; i++) flow.step(i * FLOW_DT, 2, 0);
    expect(flow.x[centre]).toBe(0);
    expect(flow.density[centre]).toBe(0);
    expect(flow.z[centre - 4 + 2 * FLOW_SIZE]).toBeGreaterThan(0);
    expect(flow.z[centre - 4 - 3 * FLOW_SIZE]).toBeLessThan(0);
    scene.off.add(pillar);
    flow.obstacles(scene, 0);
    expect(flow.solid[centre]).toBe(0);
  });

  it('keeps dye in world space across a cell shift and clears it on a long jump', () => {
    const flow = field();
    flow.density[centre] = 2;
    flow.centre(FLOW_CELL, -FLOW_CELL);
    expect(flow.density[centre - 1 + FLOW_SIZE]).toBe(2);
    flow.centre(180, 400);
    expect(flow.density.every(v => v === 1)).toBe(true);
  });

  it('does not pull dye through thin walls or around their corners', () => {
    const flow = field();
    flow.obstacles(world({ kind: 'obox', x: 0, z: 0, hx: 0.03, hz: 4, yaw: 0, y0: 0, y1: 2 }), 0);
    flow.density[centre - 2] = 2;
    flow.x.fill(4);
    flow.step(0, 4, 0);
    expect(flow.density[centre + 1]).toBeCloseTo(1, 2);
    expect(flow.x[centre + 1]).toBe(0);
  });

  it('freezes with the game clock and disables the field indoors and with fog off', () => {
    const post = createPostPass(new Texture());
    const update = createMistCurrent(post, world());
    const pos = { x: 3, y: 1, z: 4 };
    const u = post.uniforms;
    update(0, pos, true);
    expect(u.uFlow.value.w).toBe(0);
    u.uFog.value.x = 0.04;
    update(1, pos, true);
    expect(u.uFlow.value.w).toBe(1);
    const version = u.tFlow.value.version;
    update(1, pos, true);
    expect(u.tFlow.value.version).toBe(version);
    update(2, pos, false);
    expect(u.uFlow.value.w).toBe(0);
  });
});

it('uploads the moving body’s channel, raised edges and a blocked footprint to the fog shader', () => {
  const post = createPostPass(new Texture());
  const update = createMistCurrent(post, world({
    kind: 'box', min: { x: 2, z: -1, y: 0 }, max: { x: 3, z: 1, y: 1 },
  }));
  const u = post.uniforms;
  u.uFog.value.x = 0.05;
  u.uWakeCount.value = 1;
  u.uWakeSeg.value[0].set(0, 0, -2, 0);
  u.uWakeInfo.value[0].set(1, 0.7, 2, 0.9);
  const pos = { x: 0, y: 0, z: 0 };
  update(1, pos, true);
  update(1 + 3 * FLOW_DT, pos, true);
  const bytes = u.tFlow.value.image.data!;
  expect(bytes[centre * 4 + 2]).toBeLessThan(70);
  expect(bytes[(centre + 3 * FLOW_SIZE) * 4 + 2]).toBeGreaterThan(110);
  expect(bytes[(centre + 8) * 4 + 3]).toBe(0);
  expect(bytes[centre * 4]).toBeGreaterThan(128);
  u.uWakeCount.value = 0;
  update(1 + 4.1 * FLOW_DT, pos, true);
  expect(bytes[centre * 4 + 2]).toBeLessThan(90);
});
