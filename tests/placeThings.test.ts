/**
 * What belongs to the errands of those who wait at the places (2026-12-28; data/placePeople/*.ts `things`): each of these things has a form of
 * its own (render/placeCurios.ts). One that lies somewhere to be fetched lies there from the first evening, whoever has asked for it or not, and
 * the world draws it as soon as anybody comes near: without a form the game stopped there.
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { PLACE_THINGS } from '../src/data/placePeople';
import { ERRANDS } from '../src/data/errands';
import { errandForm, isErrandForm } from '../src/render/errandCurios';
import { errandFigure } from '../src/render/errandFigures';
import { PLACE_FORMS } from '../src/render/placeCurios';

const extent = (geos: readonly THREE.BufferGeometry[]): THREE.Vector3 => {
  const all = new THREE.Box3();
  for (const g of geos) all.union(new THREE.Box3().setFromBufferAttribute(g.getAttribute('position') as THREE.BufferAttribute));
  return all.getSize(new THREE.Vector3());
};

/** What is carried on a shoulder and not in a hand: the last of the six from the camp, "corded in five places" and "longer than I am" (data/placePeople/old_one.ts). It never lies anywhere to be found. (Measured along its box, and it is held aslant.) */
const LONG: Readonly<Record<string, readonly [number, number]>> = { tent_cloth: [1.75, 2.1] };

describe('the things of those who wait at the places', () => {
  it('each have a form, and no form is of a thing nobody has', () => {
    expect(Object.keys(PLACE_FORMS).sort()).toEqual(Object.keys(PLACE_THINGS).sort());
    for (const id of Object.keys(ERRANDS)) expect(isErrandForm(id), id).toBe(true);
  });

  it('are whole, of a size to be carried in the hand (the one on a shoulder longer than a man), and coloured', () => {
    for (const id of Object.keys(PLACE_THINGS)) {
      const form = errandForm(id, false);
      const size = extent(form.parts.map((q) => q.geo));
      const most = Math.max(size.x, size.y, size.z);
      const [least, largest] = LONG[id] ?? [0.03, 0.4];
      expect(most, id).toBeGreaterThan(least);
      expect(most, id).toBeLessThan(largest);
      if (LONG[id]) expect(PLACE_THINGS[id]!.poi, id).toBe('');
      for (const { geo } of form.parts) {
        const at = geo.getAttribute('position').array;
        expect(at.length, id).toBeGreaterThan(0);
        expect(at.every((v) => Number.isFinite(v)), id).toBe(true);
        expect(geo.getAttribute('color'), id).toBeDefined();
      }
    }
  });

  it('can be laid on the ground where they are to be found', () => {
    for (const [id, thing] of Object.entries(PLACE_THINGS)) if (thing.poi) {
      const f = errandFigure(id);
      expect(f.root.getObjectByName('errand-thing')!.children.length, id).toBeGreaterThan(0);
    }
  });
});
