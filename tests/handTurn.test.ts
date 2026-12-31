import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { loadFigureModels } from '../src/render/figureModels';
import { investigator } from '../src/render/investigator';
import { createPlayerCloth } from '../src/render/playerCloth';
import { playerStride } from '../src/render/playerPose';
import { hung } from '../src/render/showpieces';
import { RINGS, SECTORS } from '../src/render/sleeveCloth';
import { handTurn } from '../src/ui/handTurn';

describe('a thing turned by hand', () => {
  it('comes after the hand without swinging past it, and is there within a third of a second', () => {
    const follow = handTurn();
    follow(0, 0);
    let was = 0;
    for (let t = 1 / 60; t < 0.34; t += 1 / 60) {
      const at = follow(1, t);
      expect(at).toBeGreaterThan(was);
      expect(at).toBeLessThanOrEqual(1);
      was = at;
    }
    expect(was).toBeGreaterThan(0.95);
  });

  it('turns the same at any rate of pictures, and is there at once where no time goes by', () => {
    const at = [30, 60, 120].map((hz) => {
      const follow = handTurn();
      follow(0, 0);
      let to = 0;
      for (let i = 1; i <= hz / 5; i++) to = follow(2, i / hz);
      return to;
    });
    for (const to of at) expect(to).toBeCloseTo(at[1], 2);
    const still = handTurn();
    still(0, 3);
    expect(still(1.2, 3)).toBe(1.2);
    expect(still(0.4, 3)).toBe(0.4);
    expect(still(2, 30), 'seen again after a while').toBe(2);
  });
});

// the author, 2026-12-31: "The sleeves exhibit excessive movement when rotating the character in the pause menu, creating an unnatural effect that suggests the entire arm is shaking."
describe('the investigator, turned on a page', () => {
  beforeAll(async () => {
    vi.stubGlobal('fetch', async () => new Response(Uint8Array.from(readFileSync('public/people/investigator.s7m')).buffer));
    try {
      await loadFigureModels(['investigator']);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  const UP = new THREE.Vector3(0, 1, 0);
  function page() {
    const f = investigator(true), holder = new THREE.Group().add(f.root), step = hung(createPlayerCloth(f), f, holder), follow = handTurn();
    const draw = (turned: number, time: number) => {
      playerStride(f, { move: null, def: undefined, frame: 0, speed: 0, stride: 0, guard: false, time, weapon: 'cane' });
      holder.quaternion.setFromAxisAngle(UP, follow(turned, time));
      holder.updateMatrixWorld(true);
      step(time);
    };
    return { f, holder, draw };
  }

  it('keeps his arms still in their sleeves, however unevenly the mouse is dragged to and fro', () => {
    const { f, draw } = page();
    /** Where the wool about each elbow is off the arm, along the arm's own axes. */
    const elbow = (side: 'R' | 'L'): THREE.Vector3 => {
      const { off } = f.skin!.sleeves!.cloths[side], to = new THREE.Vector3();
      for (let s = 0; s < SECTORS; s++) to.add(new THREE.Vector3().fromArray(off, 3 * (Math.floor(RINGS * 0.6) * SECTORS + s)));
      return to.divideScalar(SECTORS);
    };
    let [time, turned, seed] = [5, 0, 7];
    const chance = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 30; i++) draw(0, (time += 1 / 30));
    const seen = { R: new THREE.Box3(), L: new THREE.Box3() }, was = { R: elbow('R'), L: elbow('L') };
    for (let i = 0; i < 72; i++) {
      const long = chance() < 0.2 ? 3 / 60 : 2 / 60;
      turned += 0.013 * Math.round(600 * Math.sign(Math.sin((i / 12) * Math.PI)) * long * (0.4 + 1.2 * chance())); // (the mouse tells of its going in lumps)
      draw(turned, (time += long));
      for (const side of ['R', 'L'] as const) {
        const at = elbow(side);
        expect(at.distanceTo(was[side]), `${side}, picture ${i}: from one picture to the next`).toBeLessThan(0.01); // (19 to 26 mm before)
        seen[side].expandByPoint(at);
        was[side] = at;
      }
    }
    for (const side of ['R', 'L'] as const) expect(seen[side].getSize(new THREE.Vector3()).length(), side).toBeLessThan(0.03); // (43 and 55 mm before)
  });

  it('has his skirts go round with him, also where nothing on the page moves of itself', () => {
    const { f, holder, draw } = page();
    draw(0, 3);
    const hem = (): THREE.Vector3 => holder.worldToLocal(new THREE.Vector3().fromArray(f.skin!.coat!.now, f.skin!.coat!.now.length - 3)), hung = hem();
    for (const turned of [0.5, 2, -1]) {
      draw(turned, 3); // (reduced motion: no time goes by)
      expect(hem().distanceTo(hung)).toBeLessThan(0.002);
    }
  });
});
