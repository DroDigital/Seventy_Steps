import * as THREE from 'three';
import { expect, it } from 'vitest';
import { MIST_SIZE, mistNoise } from '../src/render/mistNoise';

it('builds a reproducible fog volume with continuous filtering across all three seams', () => {
  const field = mistNoise();
  expect(field.format).toBe(THREE.RedFormat);
  expect(field.image.data).toHaveLength(MIST_SIZE ** 3);
  expect(field.image.data).toEqual(mistNoise().image.data);
  expect(new Set(field.image.data).size).toBe(256);
  for (const wrap of [field.wrapS, field.wrapT, field.wrapR]) expect(wrap).toBe(THREE.RepeatWrapping);
  expect(field.minFilter).toBe(THREE.LinearFilter);
  expect(field.magFilter).toBe(THREE.LinearFilter);
});
