/**
 * Whoever is too far off to be seen gets a figure as the frames have time for it, and an arena's gate is hung once its court stands about it
 * (2026-12-28): a world begun built every figure and hung every gate there is in its first frame.
 */
import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createActorViews } from '../src/render/actorViews';
import { createWorldGame } from '../src/systems/game';
import { goTo } from './worldHelpers';

const hung = vi.hoisted(() => [] as string[]);
vi.mock('../src/render/gateRig', () => ({ gateRig: (def: { door: { style: string } }) => (hung.push(def.door.style), null) }));
vi.mock('../src/render/modelKit', async (real) => ({ ...(await real<object>()), modelsReady: () => true }));
afterEach(() => vi.restoreAllMocks());

describe('the figures of a world begun', () => {
  it('are there at once where they can be seen, and come one by one farther off, until there is one for everybody', () => {
    const g = createWorldGame();
    const views = createActorViews(new THREE.Scene(), g);
    const me = g.ecs.c.transform.get(g.player.id)!.pos;
    const far = (id: number): boolean => {
      const { x, z } = g.ecs.c.transform.get(id)!.pos;
      return Math.hypot(x - me.x, z - me.z) > 100;
    };
    const drawn = (): number[] => [...views.figures()].map(([id]) => id);
    let late = 0;
    vi.spyOn(performance, 'now').mockImplementation(() => (late += 1)); // (each look at the clock is a millisecond: the budget is spent at once)
    views.update(1, 0, false, 2);
    const first = drawn();
    expect(first).toContain(g.player.id);
    expect(first.filter(far).length).toBeLessThan(4);
    const near = first.filter((id) => !far(id));
    expect(near.length).toBeGreaterThan(1);
    let before = first.length;
    for (let i = 0; i < 400; i++) {
      views.update(1, i / 60, false, 2);
      const now = drawn().length;
      if (now === before) break;
      expect(now - before).toBeLessThan(4);
      before = now;
    }
    expect(drawn().filter((id) => !far(id))).toHaveLength(near.length); // (all who can be seen had theirs from the first)
    const all = createActorViews(new THREE.Scene(), g);
    all.update(1, 0); // (nothing said of a budget: everyone at once)
    expect(drawn().sort((a, b) => a - b)).toEqual([...all.figures()].map(([id]) => id).sort((a, b) => a - b));
    expect(before).toBeGreaterThan(first.length + 20);
  }, 60_000);

  it('and those one comes to are there as one comes', () => {
    const g = createWorldGame();
    const views = createActorViews(new THREE.Scene(), g);
    let late = 0;
    vi.spyOn(performance, 'now').mockImplementation(() => (late += 1));
    views.update(1, 0, false, 0);
    const drawn = new Set([...views.figures()].map(([id]) => id));
    const [id] = [...g.ecs.c.npc.keys()].filter((k) => g.ecs.c.model.has(k) && !drawn.has(k) && !g.ecs.c.dead.has(k)).slice(-1); // (those shut in behind their doors are heard and never seen: they have no model)
    const { x, z } = g.ecs.c.transform.get(id!)!.pos;
    goTo(g, x + 6, z);
    views.update(1, 0, false, 0);
    expect([...views.figures()].map(([k]) => k)).toContain(id);
  }, 60_000);
});

describe('the gate of an open arena', () => {
  it('is hung when its court has gone into the scene, not before, and once', async () => {
    const { createGateView } = await import('../src/render/gateViews');
    const { markCourt } = await import('../src/render/courtsBuilt');
    const { GATE_STYLES } = await import('../src/data/gateStyles');
    const [style] = Object.keys(GATE_STYLES);
    const def = { x: 10, z: 10, boxes: [], door: { style, y: 0, alongX: true, out: 1, height: 3, thick: 0.4 } };
    const g = { ecs: { c: { layer: new Map([[1, { shown: false, open: 0 }]]) } }, world: { ground: () => 0 } };
    const view = createGateView(new THREE.Scene(), g as never, 1, def as never, { audio: {}, particles: {} } as never);
    view.update(0, 0.016);
    expect(hung).toEqual([]);
    markCourt(style!, true);
    view.update(0, 0.016);
    view.update(0, 0.016);
    expect(hung).toEqual([style]);
    markCourt(style!, false);
  });
});
