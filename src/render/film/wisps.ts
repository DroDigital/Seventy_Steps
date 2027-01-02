/**
 * Where hair begins (2026-12-27): no head of hair has an edge. Along the hairline single strands stand out before the rest, thin where they leave the skin, and go back over it the way it is combed, so that
 * hair and brow run into each other; and behind the ears and at the nape single ends hang out from under it. `hair.ts` makes what is behind them. Render only.
 */

import * as THREE from 'three';
import type { Rgb } from '../palette';

/** A place on a head: by the azimuth (0 the front), how far up it, and metres off its skin. */
export type Head = (round: number, up: number, out: number, to: THREE.Vector3) => THREE.Vector3;

interface Kind {
  many: number;
  from: readonly [number, number]; // radians to either side of the front between which they are
  at(chance: number): number; // how far up from where the hair begins one has its root, radians: those at the brow before it, and fewer the farther; those at the nape in it
  long: readonly [number, number]; // metres
  hangs: boolean; // it is their ends that lie on the skin
  seed: number;
}
const KINDS: Readonly<Record<'brow' | 'nape', Kind>> = {
  brow: { many: 1300, from: [0, 1.5], at: (c) => 0.012 - 0.085 * c ** 2.2, long: [0.016, 0.034], hangs: false, seed: 1928 },
  nape: { many: 1700, from: [1.3, Math.PI], at: (c) => 0.03 + 0.2 * c, long: [0.011, 0.025], hangs: true, seed: 1890 },
};
const WIDE = [0.0005, 0.0013] as const;
const STEPS = 6;
const LIFT = 0.0007; // metres they lie over the hair they go back on
const EARS = [1.25, 1.95] as const; // radians from the front between which an ear stands: a strand that would hang over the hair's edge there lay in it, and is left out

const smooth = (x: number): number => {
  const k = Math.min(1, Math.max(0, x));
  return k * k * (3 - 2 * k);
};

/** Numbers that look like chance and are the same each time. */
export function chances(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * The strands about where hair begins. `line`: how far up that is, by the azimuth; `over`: how far off the skin the hair behind it lies, by azimuth and height; `lie`: the place on the hair's picture of a point.
 */
export function wisps(kind: keyof typeof KINDS, head: Head, line: (round: number) => number, over: (round: number, up: number) => number, lie: (p: THREE.Vector3) => readonly [number, number], hair: Rgb): THREE.BufferGeometry {
  const { many, from, at, long: LONG, hangs, seed } = KINDS[kind];
  const chance = chances(seed);
  const [pos, nor, uv, tone, index] = [[] as number[], [] as number[], [] as number[], [] as number[], [] as number[]];
  const [p, q, a, b, c, d, out, faces, side, back] = Array.from({ length: 10 }, () => new THREE.Vector3());
  const STEP = 1e-3;
  const thick = (round: number, up: number): number => Math.max(0, over(round, up));
  for (let n = 0; n < many; n++) {
    const where = chance() * 2 - 1;
    let round = Math.sign(where) * (from[0] + (from[1] - from[0]) * Math.abs(where));
    const falls = hangs ? smooth((Math.abs(round) - 1.5) / 0.8) : 0; // over an ear they go back still, and behind it down
    let up = line(round) + at(chance());
    const [long, wide] = [LONG[0] + (LONG[1] - LONG[0]) * chance(), WIDE[0] + (WIDE[1] - WIDE[0]) * chance()];
    const [light, astray, curl] = [0.72 + 0.4 * chance(), 0.35 * (chance() - 0.5), 0.5 * (chance() - 0.5)];
    const first = pos.length / 3;
    let onEar = false;
    for (let s = 0; s <= STEPS; s++) {
      const k = s / STEPS;
      const lies = thick(round, up);
      onEar ||= Math.abs(round) > EARS[0] && Math.abs(round) < EARS[1] && up < line(round);
      const skin = hangs ? 1 - k : k; // how far it has come from where it lies on the skin
      const high = skin === 1 ? lies - 0.0012 : lies + LIFT * Math.min(1, skin * 3) - 0.0004 * (1 - skin) * (hangs ? 0 : 1) + (hangs ? 0.0003 : 0);
      head(round, up, high, p);
      head(round, up, high + 0.01, out).sub(p).normalize();
      head(round + STEP, up, high, a).sub(p).divideScalar(STEP); // where it comes to by going round the head, and up it
      head(round, up + STEP, high, b).sub(p).divideScalar(STEP);
      // Which way what it lies on faces: where hair begins it rises from the skin to its full thickness within a finger's breadth, and looks forward there. (Taken to face as the skull does, a strand was dark on hair a lamp lit from below.)
      head(round + STEP, up, high + thick(round + STEP, up) - lies, c).sub(p);
      head(round, up + STEP, high + thick(round, up + STEP) - lies, d).sub(p);
      faces.crossVectors(c, d).normalize();
      if (faces.dot(out) < 0) faces.negate();
      back.set(astray + curl * k, hangs ? -0.55 - 0.45 * falls : 0.25, hangs ? 0.12 * falls - (1 - falls) : -1);
      back.addScaledVector(out, -back.dot(out)).normalize();
      side.crossVectors(out, back).normalize();
      const its = wide * Math.min(1, 0.12 + skin * 2.4) * 0.5;
      for (const way of [-1, 1]) {
        q.copy(p).addScaledVector(side, way * its);
        pos.push(q.x, q.y, q.z);
        uv.push(...lie(q)); // (each of its sides where it lies: with one place for both, a strand had no breadth on the picture, and came out as dark or as bright as the one point it met, its slope of no number)
        const lean = q.copy(faces).addScaledVector(side, way * 0.45).normalize(); // (round, as a strand is)
        nor.push(lean.x, lean.y, lean.z);
        const root = light * (0.72 + 0.28 * Math.min(1, skin * 2));
        tone.push(hair[0] * root, hair[1] * root * (0.95 + 0.05 * skin), hair[2] * root * (0.88 + 0.12 * skin)); // (the skin shows through where it begins)
      }
      if (s < STEPS) {
        const o = first + s * 2;
        index.push(o, o + 3, o + 1, o, o + 2, o + 3);
      }
      // so far on, the way it is combed: what of the two ways over the head makes that
      const [aa, bb, ab, ad, bd] = [a.dot(a), b.dot(b), a.dot(b), a.dot(back), b.dot(back)];
      const whole = Math.max(1e-9, aa * bb - ab * ab);
      round += (((ad * bb - bd * ab) / whole) * long) / STEPS;
      up += (((bd * aa - ad * ab) / whole) * long) / STEPS;
    }
    if (!onEar) continue;
    for (const its of [pos, nor, tone]) its.length = first * 3;
    uv.length = first * 2;
    index.length -= STEPS * 6;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(tone, 3));
  g.setIndex(index);
  return g;
}
