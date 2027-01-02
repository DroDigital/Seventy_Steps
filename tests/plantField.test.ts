/** The growth as it is laid about the investigator (render/planting/field.ts): on a slower machine the drawings with the most points reach less far, and no ground is left bare for it. */
import * as THREE from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import { PLANTED } from '../src/data/plantings';
import { WORLD } from '../src/data/tuning';
import { PLANT_RUNGS } from '../src/render/autoQuality';
import { createPlantField } from '../src/render/planting/field';
import { BANDS, GROWTH } from '../src/render/planting/material';
import { chunkOf } from '../src/world/worldMap';

const at = { x: 300, z: 130 };

describe('the growth about the investigator', () => {
  const field = createPlantField(new THREE.Object3D(), { set: () => {} });
  beforeAll(() => {
    const r = Math.ceil((PLANTED.far + 8) / WORLD.chunk);
    for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) for (const _ of field.chunkJob(chunkOf(at.x) + i, chunkOf(at.z) + j));
  }, 60_000);

  it('is drawn in fewer points at each lower rung of the ladder, as densely as before, and each drawing begins where the one before it ends', () => {
    const points: number[] = [];
    try {
      for (const rung of PLANT_RUNGS) {
        Object.assign(GROWTH, rung);
        field.update(at.x, at.z, 0);
        field.finish(at.x, at.z, 400);
        field.update(at.x, at.z, 0);
        expect(field.pending).toBe(0);
        points.push(field.info().points);
        expect(BANDS[0]!.z).toBeCloseTo(PLANTED.near * rung.reach, 5);
        expect(BANDS[1]!.x).toBe(BANDS[0]!.z);
        expect(BANDS[2]!.x).toBe(BANDS[1]!.z);
        expect(BANDS[2]!.z).toBeGreaterThan(70); // (by then the mist has it)
        const shades = field.group.children.filter((m) => m.layers.mask !== 1);
        expect(shades.some((m) => m.visible)).toBe(rung.shadows);
      }
    } finally {
      Object.assign(GROWTH, PLANT_RUNGS[0]);
    }
    expect(points[1]!).toBeLessThan(points[0]! * 0.82);
    expect(points[2]!).toBeLessThan(points[0]! * 0.62);
    console.log(points.join(' '));
  }, 120_000);
});
