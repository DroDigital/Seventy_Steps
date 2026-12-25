import { describe, expect, it } from 'vitest';
import { REGIONS } from '../src/data/regions';
import { regionPlan } from '../src/world/regionPlan';
import { scenesOf } from '../src/world/scenePlan';
import { propCollider, propColliders, worldColliders, type Prop } from '../src/world/props';

// A model with boxes about its opening: the planner reads its several boxes, the world its one box, as before round 110 (round 112).
const model: Prop = { kind: 'set', x: 10, y: 0, z: 10, w: 2, d: 0.4, h: 3.5, yaw: 0.3, seed: 7, set: { id: 'fh_wall_door' } };
const house: Prop = { kind: 'house', x: 0, y: 0, z: 0, w: 4, d: 3, h: 4, yaw: 0, seed: 12345, style: 'clapboard' };

describe("the world holds a prop's own collider (round 112)", () => {
  it("a model prop's world collider is its one box, not its model boxes", () => {
    expect(propColliders(model).length).toBeGreaterThan(1);
    expect(worldColliders(model)).toEqual([propCollider(model)]);
  });

  it("a secret's model is solid where it stands: an arch is walked through (2026-12-25)", () => {
    const own: Prop = { ...model, set: { id: 'fh_wall_door', boxed: true } };
    expect(worldColliders(own).length).toBe(propColliders(model).length);
  });

  it('a doorway a scene opens is open: a body stands in it, and not in the wall beside it (2026-12-25)', () => {
    for (const [id, x, z, beside] of [['wf_barn', -1.3, 3.7, 2.5], ['tr_arch', 0, 0, 1]] as const) {
      const p: Prop = { ...model, x: 0, y: 0, z: 0, yaw: 0, set: { id, boxed: true } };
      const stopped = (at: number): boolean => worldColliders(p).some((c) => c.kind === 'obox' && (c.y0 ?? -Infinity) < 1.7 && Math.abs(at - c.x) < c.hx + 0.45 && Math.abs(z - c.z) < c.hz + 0.45);
      expect([stopped(x), stopped(beside)], id).toEqual([false, true]);
    }
  });

  it("a scene's knee-high litter is gone over by a mount, and light falls through its lanterns, as anywhere else (2026-12-25)", () => {
    const bricks: Prop = { ...model, w: 0.6, d: 0.5, h: 0.3, set: { id: 'rn_bricks', boxed: true } };
    expect(worldColliders(bricks).length).toBeGreaterThan(0);
    for (const c of worldColliders(bricks)) expect(c.low).toBe(true);
    for (const c of worldColliders({ ...bricks, h: 1.4 })) expect(c.low).toBeUndefined();
    const props = REGIONS.flatMap((r) => (regionPlan(r), scenesOf(r.id))).flatMap((s) => s.props).filter((p) => p.set?.boxed);
    expect(props.length).toBeGreaterThan(500);
    for (const p of props) {
      const one = propCollider(p);
      for (const c of worldColliders(p)) expect([c.low, c.lightPass], p.set!.id).toEqual([one?.low, one?.lightPass]);
    }
  });

  it("a house's world colliders are its walls and its wing, bay and porch posts", () => {
    expect(worldColliders(house)).toEqual(propColliders(house));
  });
});
