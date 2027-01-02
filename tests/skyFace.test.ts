/** The face in R'lyeh's stars (render/skyFace.ts; asked: "way more subtle ... in the distant stars as a faintly dithered face"): whose sky has it, and how little of it there is. */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { STAR_FACE, STAR_FACES } from '../src/data/skyAir';
import { SKYLINES } from '../src/data/skylines';
import { createStarFace, faceThere, faceUniforms } from '../src/render/skyFace';

const eye = (bearing: number, up: number): THREE.Camera => {
  const c = new THREE.PerspectiveCamera(58, 16 / 9);
  c.lookAt(Math.cos(up) * Math.sin(bearing), Math.sin(up), Math.cos(up) * Math.cos(bearing));
  c.updateMatrixWorld();
  return c;
};

describe('the face in the stars', () => {
  it('is over his house alone, and no body of his stands on any horizon', () => {
    expect(Object.keys(STAR_FACES)).toEqual(['rlyeh']);
    for (const { bodies } of Object.values(SKYLINES)) for (const b of bodies) expect(['drowned', 'cthulhu']).not.toContain(b.id);
    const { up, size } = STAR_FACES.rlyeh!;
    expect(up - size).toBeGreaterThan(0.05); // (the whole of it clear of the sea)
  });

  it('comes and goes as slowly as breath, is never wholly gone, and never steps', () => {
    let [least, most] = [9, 0];
    for (let t = 0; t < STAR_FACE.breath * 2; t += 0.25) {
      const [a, b] = [faceThere(t, 1, 0), faceThere(t + 1 / 60, 1, 0)];
      [least, most] = [Math.min(least, a), Math.max(most, a)];
      expect(Math.abs(a - b)).toBeLessThan(0.004);
    }
    expect(least).toBeGreaterThan(0);
    expect(most / least).toBeGreaterThan(2);
  });

  it('is less there when looked straight at, and surer to a mind that fails', () => {
    for (const t of [0, 11, 23]) {
      expect(faceThere(t, 0, 0)).toBeLessThan(faceThere(t, 0.5, 0));
      expect(faceThere(t, 0.5, 1)).toBeGreaterThan(faceThere(t, 0.5, 0) * 1.3);
    }
  });

  it('is put where its realm says, comes in with the realm, answers a turned head slowly, and is gone elsewhere', () => {
    const u = { ...faceUniforms(), uWrong: { value: 0 } } as Record<string, THREE.IUniform>;
    const face = createStarFace(u);
    u.uFace!.value = new THREE.Texture();
    face.update(eye(0.6, 0.3), 20, 'hub', 1);
    expect(u.uFaceIn!.value).toBe(0);
    face.update(eye(0.6, 0.3), 21, 'rlyeh', 1);
    const { bearing, up, size } = STAR_FACES.rlyeh!;
    expect((u.uFaceAt!.value as THREE.Vector3).angleTo(new THREE.Vector3(Math.cos(up) * Math.sin(bearing), Math.sin(up), Math.cos(up) * Math.cos(bearing)))).toBeLessThan(1e-6);
    expect(u.uFaceSize!.value).toBe(size);
    const aside = u.uFaceIn!.value as number;
    expect(aside).toBeGreaterThan(0.3);
    face.update(eye(bearing, up), 21 + 1 / 60, 'rlyeh', 0.01);
    expect(Math.abs((u.uFaceIn!.value as number) - aside)).toBeLessThan(0.02);
    for (let t = 21; t < 27; t += 1 / 60) face.update(eye(bearing, up), t, 'rlyeh', 0.01);
    expect(u.uFaceIn!.value as number).toBeLessThan(aside);
    for (let t = 27; t < 40; t += 1 / 60) face.update(eye(bearing, up), t, 'hub', 0.02);
    expect(u.uFaceIn!.value as number).toBeLessThan(0.01);
  });
});
