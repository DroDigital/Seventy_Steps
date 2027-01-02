/**
 * What stands in company on a planted land (2027-01-02; data/works.ts, world/groves.ts): each work is laid whole enough to be seen for what it is, clear of every road and of every foe's post, an arch has both its
 * piers, and whoever goes along a road there has always something that stands high near him: "why do all the regions look so empty ?".
 */
import { describe, expect, it } from 'vitest';
import { segmentDistance } from '../src/world/roads';
import { PLANTINGS } from '../src/data/plantings';
import { REGIONS } from '../src/data/regions';
import { ARCH_HALF, isWorkForm } from '../src/data/works';
import { inDungeon } from '../src/world/terrain';
import { regionPlan } from '../src/world/regionPlan';

for (const [id, planting] of Object.entries(PLANTINGS)) {
  if (!planting?.works?.length) continue;
  describe(`what stands in company in ${id}`, () => {
    const plan = regionPlan(REGIONS.find((r) => r.id === id)!);
    const props = [...plan.props.values()].flat();
    const pieces = props.filter((p) => isWorkForm(p.form));

    it('is there, clear of the roads and of the posts', () => {
      expect(pieces.length).toBeGreaterThan(planting.works!.length * 8);
      const posts = [...plan.spawns.values()].flat().map((s) => s.at);
      for (const p of pieces) {
        for (const r of plan.roads) for (let i = 1; i < r.pts.length; i++) expect(segmentDistance(p.x, p.z, r.pts[i - 1]!, r.pts[i]!) - r.width / 2 - Math.max(p.w, p.d), `${p.form} at ${p.x}, ${p.z}`).toBeGreaterThan(2);
        if (posts.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 4 + p.w)) expect.fail(`${p.form} on the post at ${p.x}, ${p.z}`);
      }
    }, 120_000);

    it('has both the piers of every arch', () => {
      const feet = pieces.filter((p) => p.form === 'archfoot');
      const arches = pieces.filter((p) => p.form === 'arch');
      expect(feet.length).toBe(arches.length);
      for (const a of arches) {
        const [x, z] = [a.x + Math.cos(a.yaw) * ARCH_HALF * 2 * a.h, a.z - Math.sin(a.yaw) * ARCH_HALF * 2 * a.h];
        expect(Math.min(...feet.map((f) => Math.hypot(f.x - x, f.z - z))), `the arch at ${a.x}, ${a.z}`).toBeLessThan(0.05);
      }
    });

    it('leaves no stretch of a road with nothing high by it', () => {
      const high = props.filter((p) => p.h > 4);
      const within = (x: number, z: number): boolean => [0, 1, 2, 3, 4, 5, 6, 7].some((k) => inDungeon(x + 30 * Math.cos((k * Math.PI) / 4), z + 30 * Math.sin((k * Math.PI) / 4))); // (a way through what was built under it has its walls by it)
      for (const r of plan.roads) for (const at of r.pts) if (!within(at.x, at.z)) expect(high.filter((p) => Math.hypot(p.x - at.x, p.z - at.z) < 40).length, `${at.x}, ${at.z}`).toBeGreaterThanOrEqual(2);
    });
  });
}
