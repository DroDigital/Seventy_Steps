/** The investigator's eyes in the films (2027-01-02; src/render/film/eyeForm.ts, eyes.ts, glances.ts): a ball behind two lids, in every look they have, and one with his face. */

import * as THREE from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import { ballAt, column, EYE, EYES_AT, lidAt, lowerEdge, outside, upperEdge, type Looks } from '../src/render/film/eyeForm';
import type { Eyes } from '../src/render/film/eyes';
import type { Actor } from '../src/render/film/filmCast';
import type { Figure } from '../src/render/figures';
import { pageless } from './filmSets';

const LOOKS: readonly Looks[] = [-0.42, -0.2, 0, 0.2, 0.42].flatMap((aside) => [-0.29, -0.1, 0, 0.12, 0.25].flatMap((up) => [0, 0.5, 0.9].map((shut) => ({ aside, up, shut }))));
const ACROSS = Array.from({ length: 28 }, (_, n) => EYE.nose[0] + 0.6 + (n / 27) * (EYE.temple[0] - EYE.nose[0] - 1.2)); // millimetres, from corner to corner

describe('an eye of his', () => {
  it('has lids that lie on the ball, as thick as lids are, wherever it looks', () => {
    for (const its of LOOKS) for (const x of ACROSS) {
      const c = column(x);
      for (let up = 0.9; up < 7; up += 0.45) expect(lidAt(c, upperEdge(c, its) + up, its) - ballAt(c, upperEdge(c, its) + up, its), `${JSON.stringify(its)} ${x}`).toBeGreaterThan(0.3 * c.thick);
      for (let down = 0.9; down < 5; down += 0.45) expect(lidAt(c, lowerEdge(c, its) - down, its) - ballAt(c, lowerEdge(c, its) - down, its), `${JSON.stringify(its)} ${x}`).toBeGreaterThan(0.3 * c.thick);
    }
  });

  it('opens between two lids, and has nothing between them when it is shut', () => {
    for (const its of LOOKS) for (const x of ACROSS) expect(upperEdge(column(x), its)).toBeGreaterThan(lowerEdge(column(x), its));
    for (const x of ACROSS) {
      const shut = { aside: 0, up: 0, shut: 1 };
      expect(upperEdge(column(x), shut) - lowerEdge(column(x), shut)).toBeLessThan(0.06);
    }
  });

  it('has its lids go with it, the upper one most', () => {
    const [low, level, high] = [-0.25, 0, 0.25].map((up) => upperEdge(column(0), { aside: 0, up, shut: 0 }));
    expect(low).toBeLessThan(level - 1.5);
    expect(high).toBeGreaterThan(level + 1.5);
    expect(Math.abs(lowerEdge(column(0), { aside: 0, up: -0.25, shut: 0 }) - lowerEdge(column(0), { aside: 0, up: 0, shut: 0 }))).toBeLessThan(level - low);
  });
});

describe('his eyes in his face', () => {
  let f: Figure;
  let eyes: Eyes;
  let was: THREE.BufferGeometry;
  const key = (g: THREE.BufferGeometry, v: number): string => ['getX', 'getY', 'getZ'].map((of) => Math.round((g.getAttribute('position') as THREE.BufferAttribute)[of as 'getX'](v) * 1e5)).join(' ');
  /** Edges of his face about an eye that only one face has, each by the middle of it, millimetres from the middle of the eye. */
  const open = (g: THREE.BufferGeometry, i: number): [x: number, y: number][] => {
    const [pos, index, is, way] = [g.getAttribute('position'), g.index!.array, g.getAttribute('aEye'), i ? 1 : -1];
    const edges = new Map<string, [n: number, x: number, y: number]>();
    for (let t = 0; t < index.length; t += 3) for (let k = 0; k < 3; k++) {
      const [a, b] = [index[t + k], index[t + ((k + 1) % 3)]];
      if (is && is.getX(a) > 0) continue; // (the ball, the lashes, the edges of the lids)
      const [x, y] = [((pos.getX(a) + pos.getX(b)) * 500 - EYES_AT[i][0]) * way, (pos.getY(a) + pos.getY(b)) * 500 - EYES_AT[i][1]];
      const z = (pos.getZ(a) + pos.getZ(b)) * 500 - EYE.flat;
      if (Math.hypot(x, y) > 24 || z < -30 || z > 30) continue;
      const [p, q] = [key(g, a), key(g, b)];
      const name = p < q ? `${p}|${q}` : `${q}|${p}`;
      edges.set(name, [(edges.get(name)?.[0] ?? 0) + 1, x, y]);
    }
    return [...edges.values()].filter(([n]) => n === 1).map(([, x, y]) => [x, y]);
  };

  beforeAll(async () => {
    pageless();
    const [{ bringBodies, asFilmed }, { bodyModel }, { buildFigure }, { eyed }, { finer }] = await Promise.all([
      import('../src/render/film/ownBodies'), import('../src/render/figureModels'), import('../src/render/figures'), import('../src/render/film/eyes'), import('../src/render/film/finer'),
    ]);
    await bringBodies();
    asFilmed(() => {
      f = buildFigure('player');
      const g = f.skin!.mesh.geometry;
      const [level] = bodyModel('investigator')!.lods;
      g.setAttribute('position', new THREE.BufferAttribute(level.pos, 3));
      g.setAttribute('aSkinIndex', new THREE.BufferAttribute(level.bones, 4));
      g.setAttribute('aSkinWeight', new THREE.BufferAttribute(level.weights, 4, true));
      f.skin!.mesh.geometry = finer(g);
      was = f.skin!.mesh.geometry;
      eyes = eyed(f);
    });
  });

  it('leave no hole in it but the one he looks out of', () => {
    for (const i of [0, 1]) {
      const before = open(was, i);
      for (const [x, y] of open(f.skin!.mesh.geometry, i)) {
        const torn = before.some(([p, q]) => Math.hypot(p - x, q - y) < 3);
        if (!torn) expect(Math.abs(outside(column(x), y)), `${x.toFixed(1)} ${y.toFixed(1)}`).toBeLessThan(0.3);
      }
    }
  });

  it('come back to what they were, however much they have moved', () => {
    const pos = (): Float32Array => (f.skin!.mesh.geometry.getAttribute('position').array as Float32Array).slice();
    const rest: Looks = { aside: 0, up: 0, shut: 0 };
    eyes.stand(rest, rest);
    const first = pos();
    for (const its of LOOKS) eyes.stand(its, { ...its, aside: -its.aside });
    const moved = pos();
    expect(moved.every(Number.isFinite)).toBe(true);
    expect(moved.some((x, n) => Math.abs(x - first[n]) > 0.002)).toBe(true);
    eyes.stand(rest, rest);
    expect(pos().every((x, n) => Math.abs(x - first[n]) < 1e-6)).toBe(true);
  });

  it('both turn in to what is near, and look past each other at nothing', async () => {
    const { glances } = await import('../src/render/film/glances');
    const stood: Looks[][] = [];
    const a = { f, looks: undefined } as unknown as Actor;
    f.root.updateMatrixWorld(true);
    const see = glances(a, { parts: [], stand: (right, left) => void stood.push([right, left]) });
    const at = (x: number, far: number): readonly [right: number, left: number] => {
      const skin = f.skin!;
      const head = skin.names.indexOf('head');
      const from = new THREE.Vector3((EYES_AT[0][0] + EYES_AT[1][0]) / 2000, EYES_AT[0][1] / 1000, 0.156);
      const p = from.add(new THREE.Vector3(x, 0, far)).applyMatrix4(new THREE.Matrix4().multiplyMatrices(skin.bones[head].matrixWorld, skin.inverseBind[head]));
      (a as { looks?: unknown }).looks = [p.x, p.y, p.z];
      see(3.3);
      const [right, left] = stood.at(-1)!;
      return [Math.asin(right.aside), Math.asin(left.aside)];
    };
    const [near, distant] = [at(0, 0.4), at(0, 40)];
    expect(-(near[0] + near[1])).toBeCloseTo(2 * Math.atan2((EYES_AT[1][0] - EYES_AT[0][0]) / 2000, 0.4), 2); // (toward the nose, both)
    expect(Math.abs(distant[0] + distant[1])).toBeLessThan(0.004);
    const aside = at(0.15, 1); // (to his left: that eye toward its temple, and the other toward the nose)
    expect(aside[1]).toBeGreaterThan(0.05);
    expect(aside[0]).toBeLessThan(-0.05);
  });
});
