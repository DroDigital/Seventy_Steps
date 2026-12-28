import { beforeAll, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { createRng } from '../src/core/rng';
import { footMesh, footOf, thinned } from '../src/render/glassGround';
import { loadModels } from '../src/render/modelKit';
import { setPieces } from '../src/render/setShapes';
import { makeProp } from '../src/world/props';

/** A round flask, its foot at height `y`, sunk or not. */
const flask = (y: number): THREE.BufferGeometry => new THREE.SphereGeometry(0.2, 24, 16).translate(3, 0.2 + y, 5);
const faces = (g: THREE.BufferGeometry): number => (g.index?.count ?? g.getAttribute('position').count) / 3;
const heights = (g: THREE.BufferGeometry): number[] => [...Array(g.getAttribute('position').count).keys()].map((i) => g.getAttribute('position').getY(i));

describe('what is clear stands on its ground too (render/glassGround.ts)', () => {
  beforeAll(async () => void (await loadModels()));

  it('stops a part of the light: one in three of its faces casts, and none of a case of panes', () => {
    const whole = flask(0);
    const part = thinned(whole)!;
    expect(faces(part)).toBe(Math.ceil(faces(whole) / 3));
    expect(part.getAttribute('position')).toBe(whole.getAttribute('position')); // (the same points: nothing is copied)
    expect(faces(thinned(whole.toNonIndexed())!)).toBe(Math.ceil(faces(whole) / 3));
    expect(thinned(new THREE.BoxGeometry(1, 2, 1))).toBeNull();
  });

  it('has a dark about its foot, just over the floor, that goes out from its rim the farther the taller it is', () => {
    const wide = (tall: number): { out: number; rim: number; mid: number[] } => {
      const foot = footOf(new THREE.CylinderGeometry(0.2, 0.2, tall, 24, 8).translate(3, 2 + tall / 2, 5), 2, null)!;
      foot.computeBoundingBox();
      const { min, max } = foot.boundingBox!;
      for (const y of heights(foot)) expect(y - 2).toBeCloseTo(0.014, 5);
      return { out: (max.x - min.x) / 2, rim: foot.getAttribute('aRim').getX(0), mid: [(min.x + max.x) / 2, (min.z + max.z) / 2] };
    };
    const [low, tall, tower] = [wide(0.3), wide(1), wide(9)];
    expect(low.mid[0]).toBeCloseTo(3, 5);
    expect(low.mid[1]).toBeCloseTo(5, 5);
    for (const w of [low, tall, tower]) expect(w.out * w.rim).toBeCloseTo(0.2, 2); // (dark in full up to its rim)
    expect(tall.out).toBeGreaterThan(low.out + 0.2);
    expect(tower.out).toBeLessThan(0.9);
  });

  it('on the land the dark lies on top and slopes with it, though the glass is set a little way in', () => {
    const land = (x: number, z: number): number => 10 + 0.3 * (x - 3) - 0.1 * (z - 5);
    const foot = footOf(flask(9.93), 9.93, land)!;
    const at = foot.getAttribute('position');
    for (let i = 0; i < at.count; i++) expect(at.getY(i) - land(at.getX(i), at.getZ(i))).toBeCloseTo(0.014, 5);
    expect(new Set(heights(foot).map((y) => y.toFixed(3))).size).toBeGreaterThan(1);
  });

  it('where it lies half buried the dark is about where it comes out of the ground, as wide as it is there', () => {
    const foot = footOf(flask(9.8), 9.8, () => 10)!; // (a ball of 0.2 m, half of it in the soil)
    foot.computeBoundingBox();
    const { min, max } = foot.boundingBox!;
    for (const y of heights(foot)) expect(y).toBeCloseTo(10.014, 5);
    expect(((max.x - min.x) / 2) * foot.getAttribute('aRim').getX(0)).toBeCloseTo(0.2, 2);
    const deep = footOf(flask(9.65), 9.65, () => 10)!; // (only its crown is out)
    expect(deep.getAttribute('aRim').getX(0) * (deep.getAttribute('position').getX(2) - 3)).toBeLessThan(0.16);
    expect(footOf(flask(9.5), 9.5, () => 10)).toBeNull(); // (and all of it in)
  });

  it('has none where it is clear only higher up, and one on the table, not the land under it, where it stands there', () => {
    expect(footOf(flask(1), 0, null)).toBeNull(); // the bell of a still over its furnace
    for (const y of heights(footOf(flask(0.8), 0.8, () => 0)!)) expect(y).toBeCloseTo(0.814, 5);
  });

  it('its feet are drawn as one, before the glass, and never write what a pixel is', () => {
    expect(footMesh([])).toBeNull();
    const mesh = footMesh([footOf(flask(0), 0, null)!, footOf(flask(1), 1, null)!])!;
    const m = mesh.material as THREE.ShaderMaterial;
    expect(faces(mesh.geometry)).toBe(4);
    expect(mesh.renderOrder).toBeLessThan(1);
    expect([m.depthWrite, m.blendSrcAlpha, m.blendDstAlpha]).toEqual([false, THREE.ZeroFactor, THREE.OneFactor]);
  });

  it.each(['lb_round', 'lb_florence', 'lb_retort', 'lb_reagent', 'ph_bottle'])('%s, of the laboratories, casts and has its foot', (id) => {
    const p = { ...makeProp('set', 0, 0, createRng(3)), set: { id, scale: 2 } };
    const glass = setPieces(p as Parameters<typeof setPieces>[0], [0.8, 0.8, 0.8]).filter((piece) => piece.mat === 'glassware' && piece.geo);
    expect(glass.length).toBeGreaterThan(0);
    expect(glass.some((piece) => thinned(piece.geo!))).toBe(true);
    const base = Math.min(...glass.map((piece) => (piece.geo!.computeBoundingBox(), piece.geo!.boundingBox!.min.y)));
    expect(glass.some((piece) => footOf(piece.geo!, base, null))).toBe(true);
  });
});
