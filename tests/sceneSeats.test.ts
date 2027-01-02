/**
 * 2026-12-31: what a scene stands on something stands on it as it is drawn (src/world/seats.ts). Each piece is drawn a share of its own height under its plan, so a
 * height written by hand left books over tables and bowls in the air. Every piece put with `standOn` is measured here, triangle against triangle, in the world, as
 * the regions have it: no more than a finger of air under it, and it is not sunk in its support.
 */

import * as THREE from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import { REGIONS } from '../src/data/regions';
import { loadFlora } from '../src/render/floraData';
import { loadModels } from '../src/render/modelKit';
import { propPieces } from '../src/render/propShapes';
import { propDrop } from '../src/world/propDrop';
import type { Prop } from '../src/world/props';
import { regionPlan } from '../src/world/regionPlan';
import { scenesOf } from '../src/world/scenePlan';
import { heldBy } from '../src/world/seats';

const N = 48; // the foot of a piece is looked at in so many squares either way
const FOOT = 0.04; // metres over its lowest that are still its foot
const AIR = 0.03; // metres of air that nobody sees
const SUNK = 0.1; // ...and how deep what lies uneven may be bedded
const SPITTED = new Set(['idol on px_obelisk_s']); // the point of the obelisk is within the idol's base

interface Drawn {
  at: Float32Array; // corners of its triangles, three by three
  box: THREE.Box3;
}

/** A piece's triangles in the world, as they are drawn. */
function drawn(p: Prop, region: string): Drawn {
  const at: number[] = [];
  const box = new THREE.Box3();
  for (const q of propPieces(p, [0.5, 0.5, 0.5], region)) {
    if (!q.geo || q.mat === 'glow' || q.mat === 'rune') continue;
    const g = (q.geo.getIndex() ? q.geo.toNonIndexed() : q.geo.clone()).rotateY(p.yaw).translate(p.x, p.y - propDrop(p), p.z);
    g.computeBoundingBox();
    box.union(g.boundingBox!);
    const a = g.getAttribute('position');
    for (let i = 0; i < a.count; i++) at.push(a.getX(i), a.getY(i), a.getZ(i));
  }
  return { at: new Float32Array(at), box };
}

/** Gives every square of `box` that a triangle of `t` lies over or under to `hit`, with its height there. */
function over(t: Float32Array, box: THREE.Box3, hit: (square: number, y: number) => void): void {
  const [sx, sz] = [(box.max.x - box.min.x) / N || 1e-6, (box.max.z - box.min.z) / N || 1e-6];
  for (let o = 0; o < t.length; o += 9) {
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = t.subarray(o, o + 9);
    const det = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
    if (Math.abs(det) < 1e-12) continue;
    const i0 = Math.max(0, Math.ceil((Math.min(ax, bx, cx) - box.min.x) / sx - 0.5));
    const i1 = Math.min(N - 1, Math.floor((Math.max(ax, bx, cx) - box.min.x) / sx - 0.5));
    const j0 = Math.max(0, Math.ceil((Math.min(az, bz, cz) - box.min.z) / sz - 0.5));
    const j1 = Math.min(N - 1, Math.floor((Math.max(az, bz, cz) - box.min.z) / sz - 0.5));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const [x, z] = [box.min.x + (i + 0.5) * sx, box.min.z + (j + 0.5) * sz];
      const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / det;
      const v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / det;
      if (u >= 0 && v >= 0 && u + v <= 1) hit(j * N + i, u * ay + v * by + (1 - u - v) * cy);
    }
  }
}

/** Metres `p` would come down before it met `on` (under nought: how deep it is in it); none if `on` is not under it at all. */
function airUnder(p: Drawn, on: Drawn): number | null {
  const under = new Float64Array(N * N).fill(Infinity);
  over(p.at, p.box, (i, y) => {
    under[i] = Math.min(under[i], y);
  });
  const low = Math.min(...under);
  const top = new Float64Array(N * N).fill(-Infinity);
  over(on.at, p.box, (i, y) => {
    if (under[i] <= low + FOOT && y < low + 0.5) top[i] = Math.max(top[i], y);
  });
  let air = Infinity;
  for (let i = 0; i < N * N; i++) if (top[i] > -Infinity) air = Math.min(air, under[i] - top[i]);
  return Number.isFinite(air) ? air : null;
}

beforeAll(async () => {
  await Promise.all([loadModels(), loadFlora()]);
});

describe('what scenes stand on one another', () => {
  for (const region of REGIONS) {
    it(`${region.id}: each lies on what it was put on`, () => {
      regionPlan(region);
      for (const scene of scenesOf(region.id)) for (const p of scene.props) {
        const on = heldBy(p);
        if (!on || p.set?.id === 'sc_cat' || p.set?.id === 'sc_birds') continue; // (these are alive: tests/smallLives.test.ts)
        const what = `${scene.def.id}: ${p.set?.id} on ${on.set?.id}`;
        const air = airUnder(drawn(p, region.id), drawn(on, region.id));
        expect(air, `${what}: nothing under it`).not.toBeNull();
        expect(air!, `${what}: in the air`).toBeLessThan(AIR);
        if (!SPITTED.has(`${p.set?.id} on ${on.set?.id}`)) expect(air!, `${what}: sunk in it`).toBeGreaterThan(-SUNK);
      }
    });
  }
});
