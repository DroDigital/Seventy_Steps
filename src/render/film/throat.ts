/**
 * What shows of a throat between a beard and a collar (2027-01-02, the review: "the collar is torn", "white flakes beside his neck"). On the world's people neck, shirt and coat are one skin, and a part of
 * it goes with the head: where a film bows that, scraps of shirt and of neck swing out of the collar and lie over it. For somebody whom a lens comes near to all of them go, and with them the column that
 * nape.ts has put within; the coat is cut back from about the collar, in one line from its lapels to the nape; and what stands there instead is a neck, round and of his own skin, which bends from the trunk
 * to the head, in a collar that was sewn (collar.ts). Render only.
 */

import * as THREE from 'three';
import type { Figure } from '../figures';
import type { FigureSkin } from '../figureSkin';
import { cutAway, withPoints } from './finer';
import { skinSpot } from './nape';
import { lightOf } from './redress';
import { hold } from './yoke';

/** All as it was measured on Dr. Armitage's body at rest, metres; the ways round it in degrees from the front, the same to both sides. */
const MIDDLE = { x: -0.0095, z: -0.018 };
const WAYS = [0, 60, 80, 100, 120, 140, 160, 180] as const;
/** The neck, row by row: how high, how far out it is at each of those ways, how much it goes with the head, and how much light comes to it there. */
const ROWS: readonly { y: number; far: readonly number[]; goes: number; light: number }[] = [
  { y: 1.668, far: [0.062, 0.064, 0.06, 0.055, 0.053, 0.05, 0.046, 0.045], goes: 1, light: 0.6 },
  { y: 1.645, far: [0.064, 0.066, 0.063, 0.0565, 0.0555, 0.0515, 0.0475, 0.0465], goes: 1, light: 0.85 },
  { y: 1.625, far: [0.067, 0.069, 0.065, 0.059, 0.0575, 0.0545, 0.051, 0.05], goes: 0.93, light: 0.9 },
  { y: 1.6, far: [0.068, 0.069, 0.0655, 0.061, 0.0585, 0.057, 0.0555, 0.055], goes: 0.72, light: 0.84 },
  { y: 1.572, far: [0.068, 0.069, 0.066, 0.0625, 0.06, 0.0595, 0.059, 0.059], goes: 0.42, light: 0.7 },
  { y: 1.545, far: [0.068, 0.069, 0.0665, 0.064, 0.0625, 0.062, 0.062, 0.062], goes: 0.2, light: 0.5 },
  { y: 1.515, far: [0.066, 0.068, 0.067, 0.066, 0.065, 0.065, 0.065, 0.065], goes: 0.04, light: 0.35 },
  { y: 1.48, far: [0.06, 0.064, 0.066, 0.066, 0.066, 0.066, 0.066, 0.066], goes: 0, light: 0.25 },
];
const ROUND = 72; // corners about it

const ownWay = (x: number, z: number): number => Math.abs((Math.atan2(x - MIDDLE.x, z - MIDDLE.z) * 180) / Math.PI);

/** Where the coat is cut back from the collar: nearer to the middle of the neck than this before, and than that by the nape, where nothing is as near; and not below the edge of the collar's leaf, by the way round. */
const COAT = { near: 0.0865, nape: 0.05, from: 72, to: 128, top: 1.665 } as const;
const LEAF: readonly (readonly [way: number, y: number])[] = [[0, 1.491], [42, 1.491], [50, 1.534], [65, 1.56], [85, 1.578], [110, 1.589], [140, 1.6], [180, 1.61]];

/** Cuts a coat back from about its wearer's collar. */
export function opened(f: Figure): void {
  cutAway(f, (g) => {
    const [pos, worn] = [g.getAttribute('position'), g.getAttribute('aWorn')];
    return (v) => {
      const [x, y, z] = [pos.getX(v), pos.getY(v), pos.getZ(v)];
      if (worn.getY(v) <= 0.5 || y < 1.45 || y > COAT.top || Math.abs(x) > 0.12) return 1;
      const way = ownWay(x, z);
      const i = Math.max(0, LEAF.findIndex(([to]) => way <= to) - 1);
      const low = LEAF[i][1] + ((LEAF[i + 1][1] - LEAF[i][1]) * (way - LEAF[i][0])) / (LEAF[i + 1][0] - LEAF[i][0]);
      const far = COAT.near + (COAT.nape - COAT.near) * THREE.MathUtils.smoothstep(way, COAT.from, COAT.to);
      return -Math.min(far - Math.hypot(x - MIDDLE.x, z - MIDDLE.z), y - low, COAT.top - y);
    };
  });
}

/** `g`, somebody's skin that knows what of it is a coat's (`aWorn`), with a neck of its own in the place of all that was painted there. */
export function throated(skin: FigureSkin, g: THREE.BufferGeometry): THREE.BufferGeometry {
  const { names } = skin;
  const [pos, uv, colour, worn, ids, weights] = ['position', 'uv', 'color', 'aWorn', 'aSkinIndex', 'aSkinWeight'].map((n) => g.getAttribute(n) as THREE.BufferAttribute);
  const heads = names.map((n) => /^(head|hat|jaw)/.test(n));
  const goes = (v: number): number => [0, 1, 2, 3].reduce((sum, k) => sum + (heads[ids.getComponent(v, k)] ? weights.getComponent(v, k) : 0), 0);
  const { width, height, data } = (skin.mesh.material as THREE.ShaderMaterial).uniforms.uMap.value.image as { width: number; height: number; data: Uint8Array };
  const light = (v: number): number => {
    const o = (Math.min(height - 1, Math.floor(uv.getY(v) * height)) * width + Math.min(width - 1, Math.floor(uv.getX(v) * width))) * 4;
    return lightOf([data[o] / 255, data[o + 1] / 255, data[o + 2] / 255]) * colour.getX(v);
  };
  const index = g.index!.array;
  const kept: number[] = [];
  const about: number[] = []; // corners of the nape that stay: what colour his neck is
  for (let i = 0; i < index.length; i += 3) {
    const face = [index[i], index[i + 1], index[i + 2]];
    const mean = (of: (v: number) => number): number => (of(face[0]) + of(face[1]) + of(face[2])) / 3;
    const y = mean((v) => pos.getY(v));
    if (y > 1.44 && y < 1.68) {
      const [x, z] = [mean((v) => pos.getX(v)), mean((v) => pos.getZ(v))];
      const far = Math.hypot(x - MIDDLE.x, z - MIDDLE.z);
      const way = ownWay(x, z);
      const cloth = face.filter((v) => worn.getY(v) > 0.5).length;
      if (cloth === 3 && y > 1.5 && y < 1.64 && way > 35 && way < 112 && far < 0.092 && mean(light) > 0.13) continue; // (shirt that is counted with the coat, along its edge: light scraps beside the collar)
      if (far < 0.0865) {
        const [tone, head] = [mean(light), mean(goes)];
        const neck = !cloth && y < 1.632 && far < 0.0835 && way > 42;
        const shirt = y > 1.491 && y < 1.64 && way < 112 && cloth < 3 && head < 0.95 && tone > 0.1;
        if (neck || shirt) continue;
      }
      if (!cloth && y > 1.632 && far < 0.075 && way > 95) about.push(...face);
    }
    kept.push(...face);
  }
  const spot = skinSpot(skin, g, about);
  const first = pos.count;
  const start = kept[0];
  const corners = ROWS.flatMap((row) => Array.from({ length: ROUND }, (_, i) => ({ row, turn: (i / ROUND) * Math.PI * 2 - Math.PI })));
  for (let r = 0; r < ROWS.length - 1; r++) for (let i = 0; i < ROUND; i++) {
    const next = (i + 1) % ROUND;
    const [a, b, c, d] = [[i, r], [next, r], [next, r + 1], [i, r + 1]].map(([k, j]) => first + j * ROUND + k);
    kept.push(a, d, c, a, c, b);
  }
  const out = withPoints(g, corners.map(() => [start, start, 0]));
  out.setIndex(kept);
  const [p, n, at, tone, hung, wears, apart, its, shares] = ['position', 'normal', 'uv', 'color', 'aHung', 'aWorn', 'aFar', 'aSkinIndex', 'aSkinWeight'].map((name) => out.getAttribute(name) as THREE.BufferAttribute);
  const [head, torso] = [names.indexOf('head'), names.indexOf('torso')];
  corners.forEach(({ row, turn }, i) => {
    const c = first + i;
    const way = (Math.abs(turn) * 180) / Math.PI;
    const k = Math.max(0, WAYS.findIndex((to) => way <= to) - 1);
    const s = THREE.MathUtils.smoothstep(way, WAYS[k], WAYS[k + 1]);
    const far = row.far[k] + (row.far[k + 1] - row.far[k]) * s;
    const [x, y, z] = [MIDDLE.x + Math.sin(turn) * far, row.y, MIDDLE.z + Math.cos(turn) * far];
    hung?.setXYZ(c, hung.getX(c) + x - p.getX(c), hung.getY(c) + y - p.getY(c), hung.getZ(c) + z - p.getZ(c));
    p.setXYZ(c, x, y, z);
    n.setXYZ(c, Math.sin(turn), 0, Math.cos(turn));
    wears.setXY(c, 0, 0);
    apart?.setX(c, 0);
    if (spot) at.setXY(c, ...spot.uv);
    for (let j = 0; j < tone.itemSize; j++) tone.setComponent(c, j, row.light);
    hold(shares, its, c, ([[head, row.goes], [torso, 1 - row.goes]] as [number, number][]).filter(([, w]) => w > 0));
  });
  [out.boundingSphere, out.boundingBox] = [g.boundingSphere, g.boundingBox];
  return out;
}
