/** The blood of what he strikes on him and his weapon (render/stains.ts): it gathers, mixes, and is washed off. */

import * as THREE from 'three';
import { expect, it } from 'vitest';
import { STAINS } from '../src/data/stains';
import { newStain, stain, takesStains, wash } from '../src/render/stains';

it('gathers with each blow and never past the whole of it', () => {
  const s = newStain();
  stain(s, [0.4, 0, 0], STAINS.weapon.light, 1);
  expect(s.amount).toBeCloseTo(STAINS.weapon.light);
  expect(s.color).toEqual([0.4, 0, 0]);
  for (let i = 0; i < 20; i++) stain(s, [0.4, 0, 0], STAINS.weapon.heavy, 2 + i);
  expect(s.amount).toBe(1);
  expect(s.at).toBe(21);
});

it('takes the colour of what was struck last by how much of it there is', () => {
  const s = newStain();
  stain(s, [0.4, 0, 0], 0.3, 1);
  stain(s, [0, 0.4, 0], 0.1, 2);
  expect(s.color[0]).toBeGreaterThan(s.color[1]);
  for (let i = 0; i < 12; i++) stain(s, [0, 0.4, 0], 0.4, 3);
  expect(s.color[1]).toBeGreaterThan(0.38);
});

it('is off in the time the water takes, sooner than in rain, and his clothes keep it when dry', () => {
  const after = (seconds: number, wet: number, rain: number, weapon: boolean): number => {
    const s = newStain();
    stain(s, [0.4, 0, 0], 1, 0);
    for (let t = 0; t < seconds; t += 0.1) wash(s, 0.1, wet, rain, weapon);
    return s.amount;
  };
  expect(after(STAINS.wade + 1, 1, 0, false)).toBe(0);
  expect(after(STAINS.wade + 1, 0, 1, false)).toBeGreaterThan(0.8);
  expect(after(60, 0, 0, false)).toBe(1);
  expect(after(60, 0, 0, true)).toBeLessThan(1);
});

it('is on nobody whom nothing has stained: the tall man wears the investigator’s body and strikes no one', () => {
  const m = new THREE.ShaderMaterial();
  takesStains(m);
  expect((m.uniforms.uStain.value as THREE.Vector4).toArray()).toEqual([0, 0, 0, 0]);
});
