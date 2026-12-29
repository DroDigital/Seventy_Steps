import { describe, expect, it } from 'vitest';
import type { Entity } from '../src/core/ecs';
import { KEPT_VIAL, VIAL_HANG, VIAL_RISE } from '../src/data/vialTuning';
import { hangAt } from '../src/render/lootPose';
import { bubbleAt, dripAt, riseAt, riseVial, VIAL, VIAL_BELOW, vialFigure } from '../src/render/lootVial';
import { poseGroundPickup } from '../src/render/groundPickups';
import type { Game, Tome } from '../src/systems/components';
import { footingSafe } from '../src/systems/falls';
import { createWorldGame } from '../src/systems/game';
import { insightSystem } from '../src/systems/insight';
import { keptPlaces, keptVialSystem } from '../src/systems/keptVials';
import { parseSave, snapshot } from '../src/systems/save';
import { worldLayout, type TomePlace } from '../src/world/placements';

const vials = (): readonly TomePlace[] => worldLayout().tomes.filter((t) => t.vial);
const find = (g: Game, name: string): [Entity, Tome] | undefined => [...g.ecs.c.tome].find(([, t]) => t.name === name);
/** The simulation's frames as far as the vials know them. */
const run = (g: Game, frames: number): void => {
  for (let i = 0; i < frames; i++) {
    g.frame++;
    keptVialSystem(g);
  }
};
/** A horror falls before the investigator: what overworld.ts says of it. */
function slay(g: Game, id: string, at: { x: number; y: number; z: number }): void {
  const e = g.ecs.spawn();
  g.ecs.c.origin.set(e, id);
  g.ecs.c.transform.set(e, { pos: { ...at }, prev: { ...at }, yaw: 0, prevYaw: 0 });
  g.overworld!.slain.add(id);
  g.events.emit('Vanquished', { entity: e, name: id });
}
const [first] = keptPlaces();

describe('the Silver Vials the horrors keep (2026-12-28: "should only spawn after a boss is killed")', () => {
  it('every one in a horror\'s hall waits for that horror, and the one no horror keeps is there from the start', () => {
    const spawns = new Set(worldLayout().spawns.map((s) => s.id));
    expect(keptPlaces()).toHaveLength(10);
    for (const t of keptPlaces()) for (const id of t.after!) expect(spawns.has(id), `${t.name}: ${id}`).toBe(true);
    expect(vials().filter((t) => !t.after).map((t) => t.name)).toEqual(['Silver Vial of the Essential Saltes']);
    const halls = worldLayout().dungeons.flatMap((d) => d.layout.rooms).filter((r) => r.def.boss);
    for (const t of vials()) if (!t.after) expect(halls.some((r) => Math.hypot(r.x - t.at.x, r.z - t.at.z) < r.half), t.name).toBe(false);
  });

  it('none is in the world while its horror lives, however long one looks', () => {
    const g = createWorldGame();
    run(g, 200);
    for (const t of vials()) expect(!!find(g, t.name), t.name).toBe(!t.after);
  });

  it('it stands where one can walk to it, on the ground the horror stood on', () => {
    const g = createWorldGame();
    for (const t of keptPlaces()) {
      const pos = { x: t.at.x, y: g.world.ground(t.at.x, t.at.z), z: t.at.z };
      expect(footingSafe(g, pos, 0.4, 1.8), t.name).toBe(true);
      const horror = worldLayout().spawns.find((s) => s.id === t.after![0])!;
      expect(Math.hypot(horror.at.x - t.at.x, horror.at.z - t.at.z), t.name).toBeLessThan(6);
    }
  });

  it('it rises a moment after the fall, once the scene of the fall is over, and only its own', () => {
    const g = createWorldGame();
    const at = { x: first.at.x + 5, y: 0, z: first.at.z };
    slay(g, first.after![0], at);
    g.cutscene = true;
    run(g, 300);
    expect(find(g, first.name)).toBeUndefined();
    g.cutscene = false;
    run(g, KEPT_VIAL.wait - KEPT_VIAL.every);
    expect(find(g, first.name)).toBeUndefined();
    run(g, KEPT_VIAL.every * 2);
    const [, t] = find(g, first.name)!;
    expect(t.from).toEqual(at);
    expect(g.frame - t.rose!).toBeLessThan(KEPT_VIAL.every * 2);
    for (const other of keptPlaces().slice(1)) expect(find(g, other.name), other.name).toBeUndefined();
  });

  it('it cannot be taken before it has risen, even by one who stands on the spot; then it is, once, for good', () => {
    const g = createWorldGame();
    slay(g, first.after![0], { x: first.at.x, y: 0, z: first.at.z });
    const me = g.ecs.c.transform.get(g.player.id)!;
    me.pos = { x: first.at.x, y: g.world.ground(first.at.x, first.at.z), z: first.at.z };
    run(g, KEPT_VIAL.wait + KEPT_VIAL.every);
    const { rose } = find(g, first.name)![1];
    const had = g.player.reagentMax;
    while (g.frame < rose! + KEPT_VIAL.ready - 1) run(g, 1);
    insightSystem(g);
    expect(find(g, first.name)).toBeDefined();
    run(g, 1);
    insightSystem(g);
    expect(find(g, first.name)).toBeUndefined();
    expect(g.player.reagentMax).toBe(had + 1);
    run(g, 200);
    expect(find(g, first.name)).toBeUndefined();
    expect(KEPT_VIAL.ready / 60).toBeGreaterThanOrEqual(VIAL_RISE.open[1]); // it is seen whole first
  });

  it('a game loaded with the horror slain finds it hanging there at rest; one that was taken stays taken', () => {
    const g = createWorldGame();
    for (const t of keptPlaces()) g.overworld!.slain.add(t.after![0]);
    g.overworld!.read.add(first.name); // (an older save's, taken in the midst of the fight or after it)
    const back = createWorldGame({ save: parseSave(JSON.stringify(snapshot(g)))! });
    run(back, KEPT_VIAL.every * 2);
    expect(find(back, first.name)).toBeUndefined();
    for (const t of keptPlaces().slice(1)) {
      const here = find(back, t.name);
      expect(here, t.name).toBeDefined();
      expect(here![1].rose, t.name).toBeUndefined();
    }
  });
});

describe('how it hangs and how it comes', () => {
  it('it floats: never still, never far from its height, clear of the floor', () => {
    const ys = Array.from({ length: 600 }, (_, i) => hangAt(i / 10).y);
    expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(0.06);
    for (const y of ys) expect(VIAL_HANG.height + y + VIAL.needle).toBeGreaterThan(0.3);
    const f = vialFigure();
    poseGroundPickup(f, 1);
    const before = f.root.getObjectByName('vial-float')!.rotation.y;
    poseGroundPickup(f, 2);
    expect(f.root.getObjectByName('vial-float')!.rotation.y - before).toBeGreaterThan(0.1);
  });

  it('it climbs out of the floor small, passes its height a little, and settles into the pose it keeps', () => {
    expect(riseAt(0)).toMatchObject({ mark: 0, up: 0, size: 0, open: 0 });
    const ups = Array.from({ length: 240 }, (_, i) => riseAt(i / 100).up);
    expect(Math.max(...ups)).toBeGreaterThan(1.02);
    expect(Math.max(...ups)).toBeLessThan(1.2);
    for (let i = 1; i < ups.length; i++) expect(Math.abs(ups[i] - ups[i - 1]), `${i / 100} s`).toBeLessThan(0.05); // no jump
    const end = riseAt(VIAL_RISE.done);
    for (const k of ['mark', 'up', 'size', 'open'] as const) expect(end[k], k).toBeCloseTo(1, 5);
    expect(end.turn).toBeCloseTo(0, 5);

    const [f, still] = [vialFigure(), vialFigure()];
    poseGroundPickup(f, 5);
    poseGroundPickup(still, 5);
    const float = f.root.getObjectByName('vial-float')!;
    riseVial(f, 0.7);
    expect(float.position.y).toBeLessThan(still.root.getObjectByName('vial-float')!.position.y - 0.3);
    poseGroundPickup(f, 5); // the next picture lays the whole pose anew: nothing of the coming is left in it
    riseVial(f, VIAL_RISE.done);
    for (const name of ['vial-float', 'vial-arms', 'vial-hoop-0', 'vial-hoop-1', 'vial-halo', 'vial-drip', 'vial-ripple']) {
      const [a, b] = [f.root.getObjectByName(name)!, still.root.getObjectByName(name)!];
      expect(a.position.distanceTo(b.position), name).toBeCloseTo(0, 6);
      expect(a.scale.distanceTo(b.scale), name).toBeCloseTo(0, 6);
      expect(a.quaternion.angleTo(b.quaternion), name).toBeCloseTo(0, 5);
    }
  });

  it('a drop gathers, falls and rings, once each time, and the bubbles keep under the level of the Reagent', () => {
    let last = dripAt(0);
    for (let s = 0; s < VIAL_HANG.drip * 3; s += 1 / 60) {
      const d = dripAt(s);
      expect(d.falls - last.falls === 0 || d.falls - last.falls === 1).toBe(true);
      if (d.falls > last.falls) expect(last.fall).toBeGreaterThan(0.8);
      last = d;
    }
    expect(last.falls).toBe(3);
    for (let i = 0; i < VIAL.bubbles; i++) for (let t = 0; t < 20; t += 0.1) expect(-0.15 + bubbleAt(i, t).y).toBeLessThan(VIAL.level);
    const f = vialFigure();
    for (const name of VIAL_BELOW) expect(f.root.getObjectByName(name), name).toBeDefined();
  });
});
