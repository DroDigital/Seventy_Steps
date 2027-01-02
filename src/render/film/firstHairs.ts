/**
 * Where bare skin ends and hair begins (2027-01-02, the review of Dr. Armitage: his hair ended at brow and temple "in one hard line, like a wig"). No head has such a line. Before it the skin is as light as
 * hair already, here more and there less, and single hairs lie on it, a centimetre out and ever fewer; and behind it the skin still shows through the first of what is combed back. The strands that stand on
 * the line itself are wisps.ts's. Render only.
 */

import * as THREE from 'three';
import type { Rgb } from '../palette';
import { chances, type Head } from './wisps';

/** The hairline of a head: how far up it is, radians, by the azimuth (0 the front). */
type Line = (round: number) => number;

const { smoothstep } = THREE.MathUtils;
const SEED = 1897;
const FROM = 1.25; // radians to either side of the front as far as it is seen: behind that is an ear
const ROOTS = { many: 1500, before: -0.004, out: 0.13 } as const; // where a hair has its root: so many radians before the line, fewer and fewer the farther out
const LONG = [0.01, 0.024] as const; // metres
const WIDE = [0.00018, 0.0004] as const;
const STEPS = 5;
const LIES = 0.0003; // metres off the skin
const PALE = { over: 0.011, most: 0.42 } as const; // metres before the line over which the skin grows as light as hair, and how much of the way at the line
const THIN = { over: 0.11, most: 0.72 } as const; // ...and the share of the way up to the crown over which the skin shows through the hair, and how much at its edge

/** Something between 0 and 1 by the azimuth, a few millimetres from high to low: an edge that is as broad everywhere is a line again. */
const uneven = (round: number): number => 0.5 + 0.22 * Math.sin(round * 31 + 0.7) + 0.16 * Math.sin(round * 53 + 2.1) + 0.12 * Math.sin(round * 97 + 4);

/** The single hairs on the skin before the line. `lie`: the place on the hair's picture of a point. */
export function firstHairs(head: Head, line: Line, lie: (p: THREE.Vector3) => readonly [number, number], hair: Rgb, skin: Rgb): THREE.BufferGeometry {
  const chance = chances(SEED);
  const [pos, nor, uv, tone, index] = [[] as number[], [] as number[], [] as number[], [] as number[], [] as number[]];
  const [p, a, b, out, side, back] = Array.from({ length: 6 }, () => new THREE.Vector3());
  const STEP = 1e-3;
  for (let n = 0; n < ROOTS.many; n++) {
    let round = (chance() * 2 - 1) * FROM;
    let up = line(round) - ROOTS.before - ROOTS.out * chance() ** 1.7;
    const [long, wide] = [LONG[0] + (LONG[1] - LONG[0]) * chance(), WIDE[0] + (WIDE[1] - WIDE[0]) * chance()];
    const [light, astray, curl] = [0.84 + 0.24 * chance(), 0.4 * (chance() - 0.5), 0.5 * (chance() - 0.5)];
    const first = pos.length / 3;
    for (let s = 0; s <= STEPS; s++) {
      const k = s / STEPS;
      const lies = LIES * (1 + k);
      head(round, up, lies, p);
      head(round, up, lies + 0.01, out).sub(p).normalize();
      head(round + STEP, up, lies, a).sub(p).divideScalar(STEP); // where it comes to by going round the head, and up it
      head(round, up + STEP, lies, b).sub(p).divideScalar(STEP);
      back.set(astray + curl * k, 0.25, -1);
      back.addScaledVector(out, -back.dot(out)).normalize();
      side.crossVectors(out, back).normalize();
      const its = wide * (1 - 0.5 * k) * 0.5; // (thinner to its end)
      const thick = 0.45 + 0.4 * Math.min(1, k * 3); // (one hair covers little: it is as light as the skin and the hair together)
      for (const way of [-1, 1]) {
        pos.push(p.x + side.x * way * its, p.y + side.y * way * its, p.z + side.z * way * its);
        nor.push(out.x, out.y, out.z);
        uv.push(...lie(p));
        for (let c = 0; c < 3; c++) tone.push((skin[c] + (hair[c] - skin[c]) * thick) * light);
      }
      if (s < STEPS) {
        const o = first + s * 2;
        index.push(o, o + 3, o + 1, o, o + 2, o + 3);
      }
      const [aa, bb, ab, ad, bd] = [a.dot(a), b.dot(b), a.dot(b), a.dot(back), b.dot(back)]; // so far on, the way it is combed
      const whole = Math.max(1e-9, aa * bb - ab * ab);
      round += (((ad * bb - bd * ab) / whole) * long) / STEPS;
      up += (((bd * aa - ad * ab) / whole) * long) / STEPS;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(tone, 3));
  g.setIndex(index);
  return g;
}

/** Lets the skin show through the first of a sheet of hair: rows of `round` + 1 corners from its edge to the crown, `up` of them. */
export function sparse(sheet: THREE.BufferGeometry, round: number, up: number, skin: Rgb): void {
  const tone = sheet.getAttribute('color');
  for (let i = 0; i < tone.count; i++) {
    const [row, turn] = [Math.floor(i / (round + 1)) / up, ((i % (round + 1)) / round) * Math.PI * 2];
    const much = THIN.most * (1 - smoothstep(row, 0, THIN.over * (0.4 + 1.2 * uneven(turn))));
    if (much > 0) tone.setXYZ(i, ...([tone.getX(i), tone.getY(i), tone.getZ(i)].map((c, k) => c + (skin[k] - c) * much) as unknown as Rgb));
  }
}

/** ...and makes the skin of the bald head before the line as light as hair, nearer and nearer to it. `own`: whether a corner of the body is of that head; `seen`: what its page has there. */
export function paled(body: THREE.BufferGeometry, own: (v: number) => boolean, seen: (v: number) => Rgb, head: Head, line: Line, hair: Rgb): void {
  const [pos, tone] = [body.getAttribute('position'), body.getAttribute('color')];
  const edge = Array.from({ length: 161 }, (_, i) => {
    const round = (i / 80 - 1) * (FROM + 0.1);
    return { round, at: head(round, line(round), 0, new THREE.Vector3()) };
  });
  const p = new THREE.Vector3();
  for (let v = 0; v < pos.count; v++) {
    if (!own(v)) continue;
    p.fromBufferAttribute(pos, v);
    const near = edge.reduce((a, b) => (b.at.distanceToSquared(p) < a.at.distanceToSquared(p) ? b : a));
    const before = p.y < near.at.y || p.z > near.at.z ? near.at.distanceTo(p) : 0;
    const much = PALE.most * (1 - smoothstep(before, 0, PALE.over * (0.5 + uneven(near.round))));
    if (much <= 0) continue;
    const was = seen(v);
    const [r, g, b] = [tone.getX(v), tone.getY(v), tone.getZ(v)].map((c, k) => c + ((0.85 * hair[k]) / Math.max(0.08, was[k]) - c) * much);
    tone.setXYZ(v, r, g, b);
  }
}
