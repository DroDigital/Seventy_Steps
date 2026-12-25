import { describe, expect, it } from 'vitest';
import { REGIONS, type RegionDef } from '../src/data/regions';
import { ART_PX, createGround, sheetOf, type Ground } from '../src/ui/mapGround';
import { regionAt, regionRect } from '../src/world/worldMap';

const picture = (width: number, height: number): ImageData => ({ width, height, colorSpace: 'srgb', data: new Uint8ClampedArray(width * height * 4) }) as unknown as ImageData;
const whole = (r: RegionDef): Ground => {
  const g = createGround(r, picture);
  while (g.step());
  return g;
};
const region = (id: string): RegionDef => REGIONS.find((r) => r.id === id)!;
/** The colour drawn for a place of the world on a region's sheet, and how much of it there is. */
const at = (r: RegionDef, g: Ground, x: number, z: number): number[] => {
  const rc = sheetOf(r);
  const p = (Math.floor((rc.z1 - z) / ART_PX) * g.width + Math.floor((rc.x1 - x) / ART_PX)) * 4;
  return [...g.image.data.slice(p, p + 4)];
};

describe('the ground of a map sheet (2026-12-25)', () => {
  const [a, b] = [region('arkham'), region('hub')];
  const [ga, gb] = [whole(a), whole(b)];

  it('is drawn to its last row', () => {
    expect(ga.drawn).toBe(ga.height);
    expect(ga.image.data).toHaveLength(ga.width * ga.height * 4);
  });

  it('is the same on two sheets in the strip that both draw, along their border', () => {
    const border = regionRect(a).x1; // (a sheet leaves the next realm's ground to that realm's own, but for a few metres)
    expect(regionRect(b).x0).toBe(border);
    const { z0, z1 } = regionRect(a);
    let [read, most] = [0, 0];
    for (let x = border - 1.75; x < border + 2; x += 0.5) {
      for (let z = z0 + 8.25; z < z1 - 8; z += 1.5) {
        const [p, q] = [at(a, ga, x, z), at(b, gb, x, z)];
        if (p[3] < 250 || q[3] < 250) continue;
        read++;
        most = Math.max(most, ...p.map((v, i) => Math.abs(v - q[i])));
      }
    }
    expect(read).toBeGreaterThan(200);
    expect(most).toBeLessThanOrEqual(3);
  });

  it('leaves no gap between two sheets', () => {
    const border = regionRect(a).x1;
    const { z0, z1 } = regionRect(a);
    for (let x = border - 5.75; x < border + 6; x += 0.5) {
      for (let z = z0 + 8.25; z < z1 - 8; z += 9) expect(Math.max(at(a, ga, x, z)[3], at(b, gb, x, z)[3])).toBeGreaterThan(250);
    }
  });

  it('covers all the land, and lets the open sea go', () => {
    const rc = sheetOf(a);
    for (let x = rc.x0 + 2; x < rc.x1; x += 16) {
      for (let z = rc.z0 + 2; z < rc.z1; z += 16) if (regionAt(x, z)?.id === a.id) expect(at(a, ga, x, z)[3]).toBeGreaterThan(200);
    }
  });
});
