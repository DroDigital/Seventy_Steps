import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { describe, expect, it } from 'vitest';
import { mergeFlat } from '../src/render/mergeFlat';
import { box, tint } from '../src/render/meshKit';

describe('geometries merged with no index (2026-12-23)', () => {
  const list = (): THREE.BufferGeometry[] => [
    box(1, 2, 3, 0, 1, 0, [0.5, 0.4, 0.3], 1), // with an index
    tint(new THREE.CylinderGeometry(0.2, 0.3, 1, 7).toNonIndexed(), [0.1, 0.2, 0.3]), // and without
    box(0.1, 0.1, 0.1, 4, 5, 6, [1, 1, 1], 1),
  ];

  it('are, number for number, what unrolling each and merging them gave', () => {
    const [mine, theirs] = [mergeFlat(list()), mergeGeometries(list().map((g) => (g.index ? g.toNonIndexed() : g)))!];
    expect(mine.index).toBeNull();
    expect(Object.keys(mine.attributes).sort()).toEqual(Object.keys(theirs.attributes).sort());
    for (const name of Object.keys(theirs.attributes)) expect([...mine.getAttribute(name).array], name).toEqual([...theirs.getAttribute(name).array]);
  });

  it('leaves what it is given as it was', () => {
    const given = list();
    mergeFlat(given);
    expect(given.map((g) => !!g.index)).toEqual([true, false, true]);
  });

  it('will not make one of geometries that carry different things', () => {
    const bare = new THREE.BoxGeometry(1, 1, 1); // no colour
    expect(() => mergeFlat([...list(), bare])).toThrow(/mergeFlat/);
  });
});
