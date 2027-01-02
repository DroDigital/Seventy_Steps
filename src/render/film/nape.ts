/**
 * A neck in its collar (2026-12-27, asked for: "strands painted onto the collar"). The world's people are one closed skin: the rim of a collar runs straight over into the neck, or into the hair on it. They look a
 * little aside, and nobody sees it; in a film somebody sleeps with their head turned right round, and what lay between the two was drawn out into strands. So it is cut there. The neck goes on down into the
 * collar, round and of its own skin, less and less with the head the deeper it is; the collar is turned in at its rim, and has an inner side. Render only.
 */

import * as THREE from 'three';
import type { FigureSkin } from '../figureSkin';
import { withPoints } from './finer';
import { placesOf } from './places';
import { BARE, flesh, lightOf, repaint } from './redress';
import { hold } from './yoke';

const BEHIND = 0.035; // metres before the spine: a chin, a beard and what is worn at the throat stay as they were
const NECK = { z: -0.025, low: 1.42, wide: 0.17 }; // the middle of a neck, from back to front; and where one is looked for: so high up, and so far to each side
const COLLARED = { light: 0.14, near: 6 }; // what is darker than that on a face at the cut, with skin so many texels off, was painted as a collar
const CUT = 0.009; // metres: no edge that is let down is longer
const FRONT = { from: 0.018, inward: 0.012 }; // metres from its front end over which what is let down of a neck goes in the more, behind the shirt's collar that stands before it there, and how far
const INSIDE = 0.0035; // metres it is narrower down there than the neck is: it goes into the collar, and does not come through it
const ROUND = 0.3; // radians over which the ragged end of a neck is evened to what goes on down
/** What is let down, row by row: how far down, metres; how round it is by then; how much of its light is left; and how much it still goes with the head. */
const NECKS = [[-0.003, 0, 1, 1], [0.004, 0.25, 0.94, 0.97], [0.011, 0.6, 0.84, 0.86], [0.02, 0.85, 0.7, 0.68], [0.031, 1, 0.55, 0.44], [0.045, 1, 0.4, 0.18], [0.062, 1, 0.28, 0]] as const;
/** Within all of that goes the column of the neck itself, for whoever looks in past a collar's edge: how many corners round, metres it is narrower than the neck's skin; and, row by row, how far over the neck's end, how light, and how much it goes with the head. */
const COLUMN = { round: 28, inside: 0.007, rows: [[0.04, 0.5, 1], [0.012, 0.5, 0.95], [-0.014, 0.44, 0.6], [-0.04, 0.34, 0.2], [-0.07, 0.24, 0]] } as const;
/** ...and of a collar: how far down, how far in toward the neck, and how much of its light is left. */
const COLLARS = [[0.001, 0.0035, 0.85], [0.006, 0.006, 0.6], [0.02, 0.0065, 0.42], [0.045, 0.006, 0.3]] as const;

/** A texel of somebody's page that is nothing but the skin of their neck, and what colour it is. */
export function skinSpot(skin: FigureSkin, g: THREE.BufferGeometry, corners: readonly number[]): { uv: [number, number]; tone: number } | null {
  const { width, height, data } = (skin.mesh.material as THREE.ShaderMaterial).uniforms.uMap.value.image as { width: number; height: number; data: Uint8Array };
  const uv = g.getAttribute('uv');
  const seen: [light: number, texel: number][] = [];
  const at = (texel: number): readonly [number, number, number] => [data[texel * 4] / 255, data[texel * 4 + 1] / 255, data[texel * 4 + 2] / 255];
  for (const v of corners) {
    const [x, y] = [Math.floor(uv.getX(v) * width), Math.floor(uv.getY(v) * height)];
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {
      const [tx, ty] = [x + i, y + j];
      if (tx < 1 || ty < 1 || tx > width - 2 || ty > height - 2) continue;
      const texel = ty * width + tx;
      if ([0, -1, 1, -width, width].every((o) => flesh(at(texel + o)))) seen.push([lightOf(at(texel)), texel]);
    }
  }
  if (!seen.length) return null;
  const [tone, texel] = seen.sort((a, b) => a[0] - b[0])[Math.floor(seen.length * 0.6)];
  return { uv: [((texel % width) + 0.5) / width, (Math.floor(texel / width) + 0.5) / height], tone };
}

/** Paints skin over what was a collar on the faces of a neck that are left at the cut (`at` it: one of their corners is). */
function bared(skin: FigureSkin, at: (v: number) => boolean): void {
  const { width, height, data } = (skin.mesh.material as THREE.ShaderMaterial).uniforms.uMap.value.image as { width: number; height: number; data: Uint8Array };
  repaint(skin, (bare, face) => face.some(at) && bare.some((b) => b > 0.05), BARE, (was, _x, _y, _z, _way, gloss, { texel }) => {
    if (lightOf(was) > COLLARED.light) return null;
    const [x0, y0] = [texel % width, Math.floor(texel / width)];
    const sum = [0, 0, 0, 0];
    for (let y = -COLLARED.near; y <= COLLARED.near; y++) for (let x = -COLLARED.near; x <= COLLARED.near; x++) {
      if (x0 + x < 0 || y0 + y < 0 || x0 + x >= width || y0 + y >= height) continue;
      const i = ((y0 + y) * width + x0 + x) * 4;
      const its = [data[i] / 255, data[i + 1] / 255, data[i + 2] / 255] as const;
      if (!flesh(its)) continue;
      const w = 1 / (1 + x * x + y * y);
      its.forEach((c, k) => (sum[k] += c * w));
      sum[3] += w;
    }
    return sum[3] ? [sum[0] / sum[3], sum[1] / sum[3], sum[2] / sum[3], gloss] : null;
  });
}

/** `g`, somebody's skin that knows what of it is a coat's (`aWorn`, wornCoat.ts), with neck and collar cut apart. `within`: whether the column of the neck goes down in there (who is given a throat, throat.ts, has one). */
export function necked(skin: FigureSkin, g: THREE.BufferGeometry, within = true): THREE.BufferGeometry {
  const { names } = skin;
  const [pos, worn, ids, weights] = ['position', 'aWorn', 'aSkinIndex', 'aSkinWeight'].map((n) => g.getAttribute(n) as THREE.BufferAttribute);
  if (!worn) return g;
  const heads = names.map((n) => /^(head|hat|jaw)/.test(n));
  const torso = names.indexOf('torso');
  const cloth = (v: number): boolean => worn.getY(v) > 0.5;
  const ofHead = (v: number): number => [0, 1, 2, 3].reduce((sum, k) => sum + (heads[ids.getComponent(v, k)] ? weights.getComponent(v, k) : 0), 0);
  const neck = (v: number): boolean => !cloth(v) && ofHead(v) > 0.05;
  const { of: places } = placesOf(pos);
  const placeOf = (v: number): number => places[v];

  // what lies between a collar and a neck goes
  const index = g.index!.array;
  const [kept, sides] = [[] as number[], new Set<string>()];
  for (let i = 0; i < index.length; i += 3) {
    if (pos.getY(index[i]) <= NECK.low) {
      kept.push(index[i], index[i + 1], index[i + 2]);
      continue;
    }
    const face = [index[i], index[i + 1], index[i + 2]];
    const here = face.every((v) => pos.getY(v) > NECK.low && Math.abs(pos.getX(v)) < NECK.wide) && face.reduce((sum, v) => sum + pos.getZ(v) / 3, 0) < BEHIND;
    if (!here || !face.some(cloth) || !face.some(neck)) kept.push(...face);
    else face.forEach((v, k) => sides.add(`${placeOf(v)}>${placeOf(face[(k + 1) % 3])}`));
  }
  if (!sides.size) return g;
  const cut = new Set([...sides].flatMap((side) => side.split('>').map(Number)));

  // from every edge that is left open there a strip is let down, its corners a finger's breadth apart
  type Of = 'neck' | 'collar';
  const [ends, tops] = [new Map<string, number>(), [] as [a: number, b: number, share: number][]]; // the corners along those edges: between which two of the skin's, and how far from the one to the other
  const top = (a: number, b: number, k: number, n: number): number => {
    const [low, high, share] = k === 0 ? [a, a, 0] : k === n ? [b, b, 0] : a < b ? [a, b, k / n] : [b, a, 1 - k / n];
    const key = `${low} ${high} ${share.toFixed(4)}`;
    let at = ends.get(key);
    if (at === undefined) {
      ends.set(key, (at = tops.length));
      tops.push([low, high, share]);
    }
    return at;
  };
  const runs: [from: number, to: number, of: Of][] = [];
  const rim: number[] = [];
  for (let i = 0; i < kept.length; i += 3) for (let k = 0; k < 3; k++) {
    const [a, b] = [kept[i + k], kept[i + ((k + 1) % 3)]];
    if (!cut.has(placeOf(a)) || !sides.has(`${placeOf(b)}>${placeOf(a)}`)) continue;
    const of = neck(a) || neck(b) ? 'neck' : 'collar';
    if (of === 'neck') rim.push(a, b, kept[i + ((k + 2) % 3)]);
    const n = Math.max(1, Math.ceil(Math.hypot(...[0, 1, 2].map((e) => pos.getComponent(a, e) - pos.getComponent(b, e))) / CUT));
    for (let j = 0; j < n; j++) runs.push([top(a, b, j, n), top(a, b, j + 1, n), of]);
  }
  const first = pos.count;
  const corners: [top: number, of: Of, row: number][] = [];
  const known = new Map<string, number>();
  const corner = (t: number, of: Of, row: number): number => {
    const key = `${t} ${of} ${row}`;
    let n = known.get(key);
    if (n === undefined) {
      known.set(key, (n = first + corners.length));
      corners.push([t, of, row]);
    }
    return n;
  };
  for (const [a, b, of] of runs) for (let row = 0; row < (of === 'neck' ? NECKS.length : COLLARS.length + 1) - 1; row++) {
    const [a0, b0, a1, b1] = [corner(a, of, row), corner(b, of, row), corner(a, of, row + 1), corner(b, of, row + 1)];
    kept.push(b0, a0, a1, b0, a1, b1);
  }
  // the column within, each corner of it begun as the nearest of those by the way round
  const ways = tops.map(([a, b, k]) => Math.atan2(pos.getX(a) * (1 - k) + pos.getX(b) * k, pos.getZ(a) * (1 - k) + pos.getZ(b) * k - NECK.z));
  const column = COLUMN.rows.flatMap((_, row) => Array.from({ length: COLUMN.round }, (_c, i) => {
    const way = (i / COLUMN.round) * Math.PI * 2;
    const off = (w: number): number => Math.abs(Math.atan2(Math.sin(w - way), Math.cos(w - way)));
    return { way, row, top: ways.reduce((best, w, t) => (off(w) < off(ways[best]) ? t : best), 0) };
  }));
  const inner = first + corners.length;
  if (within) for (let row = 0; row < COLUMN.rows.length - 1; row++) for (let i = 0; i < COLUMN.round; i++) {
    const next = (i + 1) % COLUMN.round;
    const [a, b, c, d] = [[i, row], [next, row], [next, row + 1], [i, row + 1]].map(([k, r]) => inner + r * COLUMN.round + k);
    kept.push(a, d, c, a, c, b);
  }
  const out = withPoints(g, [...corners.map(([t]) => tops[t]), ...column.map(({ top: t }) => tops[t])]);
  out.setIndex(kept);

  const [p, n, uv, colour, hung, wears, far] = ['position', 'normal', 'uv', 'color', 'aHung', 'aWorn', 'aFar'].map((name) => out.getAttribute(name) as THREE.BufferAttribute);
  const [held, shares] = [out.getAttribute('aSkinIndex') as THREE.BufferAttribute, out.getAttribute('aSkinWeight') as THREE.BufferAttribute];
  const spot = skinSpot(skin, g, rim);
  const image = (skin.mesh.material as THREE.ShaderMaterial).uniforms.uMap.value.image as { width: number; height: number; data: Uint8Array };
  const painted = (u: number, v: number): number => {
    const texel = (Math.min(image.height - 1, Math.floor(v * image.height)) * image.width + Math.min(image.width - 1, Math.floor(u * image.width))) * 4;
    return lightOf([image.data[texel] / 255, image.data[texel + 1] / 255, image.data[texel + 2] / 255]);
  };
  // the neck's end by the way round it: how far out it is, how high, and how light it was painted, evened
  const ring = corners.flatMap(([, of, row], i) => {
    if (of !== 'neck' || row) return [];
    const [x, y, z] = [p.getX(first + i), p.getY(first + i), p.getZ(first + i) - NECK.z];
    return [{ way: Math.atan2(x, z), far: Math.hypot(x, z), y, light: spot ? Math.min(1.1, Math.max(0.55, painted(uv.getX(first + i), uv.getY(first + i)) / spot.tone)) : 1 }];
  });
  const about = (way: number): [far: number, y: number, light: number] => {
    const sum = [0, 0, 0, 1e-9];
    for (const r of ring) {
      const off = Math.abs(Math.atan2(Math.sin(r.way - way), Math.cos(r.way - way)));
      const w = Math.exp(-0.5 * (off / ROUND) ** 2);
      [r.far, r.y, r.light].forEach((q, k) => (sum[k] += q * w));
      sum[3] += w;
    }
    return [sum[0] / sum[3], sum[1] / sum[3], sum[2] / sum[3]];
  };
  const lit = (c: number, by: number): void => {
    for (let k = 0; k < colour.itemSize; k++) colour.setComponent(c, k, colour.getComponent(c, k) * by);
  };
  corners.forEach(([, of, row], i) => {
    const c = first + i;
    const [x, y, z] = [p.getX(c), p.getY(c), p.getZ(c) - NECK.z];
    const round = Math.hypot(x, z) || 1;
    const put = (far_: number, high: number): void => {
      const [nx, nz] = [(x / round) * far_, (z / round) * far_ + NECK.z];
      hung?.setXYZ(c, hung.getX(c) + nx - x, hung.getY(c) + high - y, hung.getZ(c) + nz - z - NECK.z);
      p.setXYZ(c, nx, high, nz);
    };
    if (of === 'collar' && !row) return; // (its rim, once more)
    wears.setXY(c, 0, of === 'neck' ? 0 : 1);
    far?.setX(c, 0);
    if (of === 'collar') {
      const [down, inward, light] = COLLARS[row - 1];
      put(round - inward, y - down);
      n.setXYZ(c, (-x / round) * (row === 1 ? 0.7 : 1), row === 1 ? 0.7 : 0, (-z / round) * (row === 1 ? 0.7 : 1));
      lit(c, light);
      return;
    }
    const [down, even, light, goes] = NECKS[row];
    const [mean, high, tone] = about(Math.atan2(x, z));
    const inward = FRONT.inward * (1 - THREE.MathUtils.smoothstep(BEHIND - z - NECK.z, 0, FRONT.from)) * Math.min(1, even * 1.7);
    put(round + (mean - 0.002 - INSIDE * even - round) * even - inward - (row ? 0 : 0.001), y + (high - y) * even - down);
    const own = 1 - Math.min(1, even * 1.6);
    n.setXYZ(c, n.getX(c) * own + (x / round) * (1 - own), n.getY(c) * own, n.getZ(c) * own + (z / round) * (1 - own));
    const long = Math.hypot(n.getX(c), n.getY(c), n.getZ(c)) || 1;
    n.setXYZ(c, n.getX(c) / long, n.getY(c) / long, n.getZ(c) / long);
    if (spot) uv.setXY(c, ...spot.uv);
    lit(c, light * (tone + (1 - tone) * even));
    const its = new Map<number, number>([[torso, 0]]);
    for (let k = 0; k < 4; k++) {
      const [j, w] = [held.getComponent(c, k), shares.getComponent(c, k)];
      const left = heads[j] ? w * goes : w;
      its.set(j, (its.get(j) ?? 0) + left);
      its.set(torso, its.get(torso)! + w - left);
    }
    hold(shares, held, c, [...its].filter(([, w]) => w > 0));
  });
  const middling = (of: (r: (typeof ring)[number]) => number): number => ring.map(of).sort((a, b) => a - b)[ring.length >> 1] ?? 0;
  const [wide, end] = [middling((r) => r.far) - COLUMN.inside, middling((r) => r.y)];
  column.forEach(({ way, row }, i) => {
    const c = inner + i;
    const [over, light, goes] = COLUMN.rows[row];
    const [x, y, z] = [Math.sin(way) * wide, end + over, Math.cos(way) * wide + NECK.z];
    hung?.setXYZ(c, hung.getX(c) + x - p.getX(c), hung.getY(c) + y - p.getY(c), hung.getZ(c) + z - p.getZ(c));
    p.setXYZ(c, x, y, z);
    n.setXYZ(c, Math.sin(way), 0, Math.cos(way));
    wears.setXY(c, 0, 0);
    far?.setX(c, 0);
    if (spot) uv.setXY(c, ...spot.uv);
    for (let k = 0; k < colour.itemSize; k++) colour.setComponent(c, k, light);
    hold(shares, held, c, ([[names.indexOf('head'), goes], [torso, 1 - goes]] as [number, number][]).filter(([, w]) => w > 0));
  });
  [out.boundingSphere, out.boundingBox] = [g.boundingSphere, g.boundingBox];
  skin.mesh.geometry = out;
  bared(skin, (v) => v < first && neck(v) && cut.has(placeOf(v)));
  return out;
}
