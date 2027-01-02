/**
 * What lay loose on the bare ground when the thing in the night sky was over (render/claimRing.ts): it has been swept from about the investigator's feet, and round the clean place lies all of
 * it in a wreath, every leaf, every stalk and every line of dust straight outward from where he stood, as filings lie about a magnet. Each has its own place and its own few degrees of error,
 * for nothing in nature is ruled; it is only when one sees all of it that one sees what it does. Leaves are bodies, lit by whatever lights the street; stalks and dust are marks that
 * take from the ground's own light or add to it. Made once for a place, from a seed. Render only.
 */

import * as THREE from 'three';
import { createRng, type Rng } from '../core/rng';
import type { GroundKind } from '../world/groundKind';

/** One thing that lies there. */
export interface Strewn {
  turn: number; // radians: on which side of him...
  far: number; // ...and how far off its middle lies (metres)
  long: number; // metres
  broad: number; // metres
  lean: number; // radians: by how much it misses the way out
  tone: number; // 0..1: which of its kind it is
}
export interface StrewnAll { dust: Strewn[]; stalks: Strewn[]; leaves: Strewn[] }

/** How much of each there is on a ground (1: as on a street), and how plainly the marks stand out of it. Where stems grow they say it themselves (shaders/world.ts, the SWAY block). */
export const LIES_ON: Partial<Record<GroundKind, { dust: number; stalks: number; leaves: number; plain: number }>> = {
  road: { dust: 1, stalks: 1, leaves: 1, plain: 1 }, cobble: { dust: 1, stalks: 1, leaves: 1, plain: 1 }, slab: { dust: 1, stalks: 1, leaves: 1, plain: 0.9 }, stone: { dust: 1, stalks: 1, leaves: 0.9, plain: 1 },
  boards: { dust: 0.8, stalks: 1, leaves: 0.8, plain: 0.8 }, dirt: { dust: 1, stalks: 1.1, leaves: 1.1, plain: 1 }, mud: { dust: 0.7, stalks: 0.9, leaves: 1.1, plain: 0.8 }, gravel: { dust: 0.7, stalks: 0.9, leaves: 0.9, plain: 1 },
  leaves: { dust: 0.4, stalks: 1.2, leaves: 1.8, plain: 0.9 }, grass: { dust: 0.5, stalks: 0, leaves: 0, plain: 0.6 }, sand: { dust: 1.5, stalks: 0.15, leaves: 0, plain: 0.8 }, snow: { dust: 1.3, stalks: 0, leaves: 0, plain: 0.7 },
};

const COUNT = { dust: 560, stalks: 230, leaves: 780 } as const; // on a street
const FEET = 0.3; // of the way out (1: the edge): nothing lies nearer to him than that
const TURN = 2.399963; // the golden angle: never two in a row on one side, and never in spokes

/** All that lies there, within `reach` metres; the same for the same `seed`. */
export function strewnFor(seed: number, ground: GroundKind, reach: number): StrewnAll {
  const on = LIES_ON[ground] ?? { dust: 0, stalks: 0, leaves: 0 };
  const rng = createRng(Math.floor(seed * 1e6) + 31);
  /** Where one lies: most (`heaped`) where what was driven came to rest, which has a clean edge toward him and runs out in strays on the other side, or it would be a wreath on a door; the
   * others on the swept ground, the farther out the more. */
  const far = (heaped: number): number => (rng() < heaped ? reach * (0.74 + 0.2 * rng() + 0.42 * rng() ** 5) : reach * (FEET + (0.82 - FEET) * rng() ** 0.55));
  const some = (n: number, heaped: number, make: (rng: Rng) => Omit<Strewn, 'turn' | 'far' | 'tone'>): Strewn[] =>
    Array.from({ length: Math.round(n) }, (_, i) => ({ turn: (i * TURN + (rng() - 0.5) * 0.9) % (Math.PI * 2), far: far(heaped), ...make(rng), tone: rng() })).sort((a, b) => a.far - b.far);
  const miss = (most: number): number => (rng() + rng() - 1) * most;
  return {
    dust: some(COUNT.dust * on.dust, 0.3, (r) => ({ long: 0.12 + 0.3 * r() ** 1.5, broad: 0.006 + 0.016 * r() ** 2, lean: miss(0.05) })),
    stalks: some(COUNT.stalks * on.stalks, 0.5, (r) => ({ long: 0.1 + 0.17 * r() ** 1.5, broad: 0.0045 + 0.0035 * r(), lean: miss(0.1) })),
    leaves: some(COUNT.leaves * on.leaves, 0.88, (r) => ({ long: 0.07 + 0.065 * r() ** 1.6, broad: 0.55 + 0.35 * r(), lean: miss(0.16) })),
  };
}

type Rgb = readonly [number, number, number];
type Edge = readonly (readonly [along: number, out: number])[]; // one side of a leaf from its stem to its tip: shares of its length, and of half its breadth
/** The year is late: they are brown and grey more than they are red. */
const KINDS: readonly { edge: Edge; broad: number; hues: readonly Rgb[] }[] = [
  { edge: [[0.16, 0.5], [0.4, 1], [0.68, 0.78], [0.86, 0.36]], broad: 0.56, hues: [[0.33, 0.26, 0.15], [0.25, 0.2, 0.13], [0.38, 0.31, 0.18]] }, // elm
  { edge: [[0.12, 0.24], [0.27, 0.66], [0.37, 0.4], [0.55, 1], [0.64, 0.52], [0.8, 0.66], [0.9, 0.3]], broad: 0.68, hues: [[0.27, 0.18, 0.11], [0.32, 0.22, 0.13], [0.2, 0.14, 0.1]] }, // oak
  { edge: [[0.06, 0.4], [0.14, 0.86], [0.3, 0.5], [0.5, 1], [0.58, 0.46], [0.74, 0.44]], broad: 1, hues: [[0.33, 0.17, 0.1], [0.34, 0.22, 0.12], [0.26, 0.12, 0.085]] }, // maple
];

const kindOf = (l: Strewn): (typeof KINDS)[number] => KINDS[Math.floor(l.tone * KINDS.length * 0.999)]!;
const halfOf = (l: Strewn): number => (l.long * kindOf(l).broad * l.broad) / 2; // metres: half its breadth

/** Where the ground is at a point. */
export type GroundAt = (x: number, z: number) => number;

/** The leaves as one body about (0, 0) at the height `ground` gives, each curled a little from its rib; and how many of its corners are laid once one has come `far` out (they stand in that order). */
export function leavesOf(leaves: readonly Strewn[], ground: GroundAt): { geo: THREE.BufferGeometry; upTo: (far: number) => number } {
  const [pos, nor, col, uv, index]: [number[], number[], number[], number[], number[]] = [[], [], [], [], []];
  const ends: number[] = [];
  for (const l of leaves) {
    const kind = kindOf(l);
    const own = (l.tone * 7919) % 1;
    const hue = kind.hues[Math.floor(own * kind.hues.length)]!;
    const light = 0.82 + 0.4 * ((own * 97) % 1);
    const [cx, cz] = [Math.sin(l.turn) * l.far, Math.cos(l.turn) * l.far];
    const way = l.turn + l.lean;
    const [ox, oz] = [Math.sin(way), Math.cos(way)]; // its way out, and the way across it
    const half = halfOf(l);
    const y = ground(cx, cz) + 0.005 + 0.014 * ((own * 71) % 1); // (they lie over one another where they are many)
    const curl = 0.18 + 0.5 * ((own * 31) % 1); // how far its edges have come up, as a share of its breadth there
    const tip = ((own * 53) % 1) * 0.22; // ...and its tip, as a share of its length
    for (const side of [-1, 1]) {
      const from = pos.length / 3;
      const put = (along: number, out: number, tone: number): void => {
        const [a, b] = [(along - 0.5) * l.long, out * half * side];
        const up = curl * out * out * half * (side > 0 ? 1 : 0.55) + tip * l.long * Math.max(0, along - 0.55) ** 1.5;
        pos.push(cx + ox * a + oz * b, y + up, cz + oz * a - ox * b);
        const steep = curl * out * 1.4; // (its face is turned to the rib by as much as it has come up)
        const n = Math.hypot(steep, 1);
        nor.push((-oz * side * steep) / n, 1 / n, (ox * side * steep) / n);
        col.push(hue[0] * light * tone, hue[1] * light * tone, hue[2] * light * tone);
        uv.push(along, out * side);
      };
      put(0.5, 0, 1.14); // its rib is paler than its rim
      put(0, 0, 0.9);
      for (const [along, out] of kind.edge) put(along, out, 0.9);
      put(1, 0, 0.86);
      const n = kind.edge.length + 2;
      for (let i = 1; i < n; i++) index.push(...(side > 0 ? [from, from + i, from + i + 1] : [from, from + i + 1, from + i]));
    }
    ends.push(index.length);
  }
  const geo = new THREE.BufferGeometry();
  for (const [name, list, size] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 3], ['uv', uv, 2]] as const) geo.setAttribute(name, new THREE.BufferAttribute(new Float32Array(list), size));
  geo.setIndex(index);
  const fars = leaves.map((l) => l.far);
  return { geo, upTo: (far) => { let n = fars.length; while (n > 0 && fars[n - 1]! > far) n--; return n === 0 ? 0 : ends[n - 1]!; } };
}

/** What a mark does to the light of the ground under it (1: nothing), and what a stalk's own shadow does beside it. */
const DUST = { dark: 0.5, light: 1.4, darks: 0.6 } as const; // `darks`: the share of them that are bare lines between the dust, and not the dust
const UNDER_LEAF = 0.55; // ...and the shadow a leaf lies on
const STALK: Rgb = [1.78, 1.56, 1.08];

/** The marks: a strip for each, whose shader (`MARKS_FRAG`) thins it toward both ends. */
export function marksOf(all: StrewnAll, ground: GroundAt, lift: number): THREE.BufferGeometry {
  const [pos, strip, side, hue, index]: [number[], number[], number[], number[], number[]] = [[], [], [], [], []];
  const put = (m: Strewn, c: Rgb, stalk: number): void => {
    const way = m.turn + m.lean;
    const [ox, oz] = [Math.sin(way), Math.cos(way)];
    const from = pos.length / 3;
    for (const along of [-1, 1]) {
      const [x, z] = [Math.sin(m.turn) * m.far + (ox * along * m.long) / 2, Math.cos(m.turn) * m.far + (oz * along * m.long) / 2];
      for (const across of [-1, 1]) {
        pos.push(x, ground(x, z) + lift, z);
        strip.push(along, across, m.broad / 2, m.far);
        side.push(oz, -ox);
        hue.push(...c, stalk ? (m.tone < 0.5 ? -1 : 1) : 0);
      }
    }
    index.push(from, from + 1, from + 2, from + 2, from + 1, from + 3);
  };
  for (const m of all.dust) {
    const k = m.tone < DUST.darks ? DUST.dark + (1 - DUST.dark) * 0.45 * (m.tone / DUST.darks) : DUST.light - (DUST.light - 1) * 0.5 * ((m.tone - DUST.darks) / (1 - DUST.darks));
    put(m, [k, k, k], 0);
  }
  for (const m of all.leaves) put({ ...m, long: m.long * 1.04, broad: halfOf(m) * 1.9 }, [UNDER_LEAF, UNDER_LEAF, UNDER_LEAF], 0);
  for (const m of all.stalks) put(m, STALK.map((v) => v * (0.8 + 0.25 * m.tone)) as unknown as Rgb, 1);
  const geo = new THREE.BufferGeometry();
  for (const [name, list, size] of [['position', pos, 3], ['aStrip', strip, 4], ['aSide', side, 2], ['aHue', hue, 4]] as const) geo.setAttribute(name, new THREE.BufferAttribute(new Float32Array(list), size));
  geo.setIndex(index);
  return geo;
}

export const MARKS_VERT = /* glsl */ `
attribute vec4 aStrip; // along it (-1 by him, 1 outward), across it (-1, 1), half its breadth in metres, how far out it lies
attribute vec2 aSide; // the way across it
attribute vec4 aHue; // what it does to the light of the ground, and for a stalk on which side its shadow lies (0: it is dust)
uniform float uFogNear;
uniform float uFogFar;
varying vec3 vAt; // along, across in metres, half its breadth
varying vec4 vHue;
varying vec2 vFar; // how far out it lies, and how much of it the mist has
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vec3 from = wp.xyz - cameraPosition;
  float away = length(from);
  // no strip is narrower than the points of the picture, or it would be there in one frame and gone in the next: one that lies across the line of sight is seen from the side and needs more
  float wide = aStrip.z * 3.0 + away * 0.0045 * (1.0 + 3.5 * abs(dot(aSide, from.xz)) / max(length(from.xz), 0.01));
  wp.xz += aSide * aStrip.y * wide;
  vec4 mv = viewMatrix * wp;
  gl_Position = projectionMatrix * mv;
  vAt = vec3(aStrip.x, aStrip.y * wide, aStrip.z);
  vHue = aHue;
  vFar = vec2(aStrip.w, clamp((length(mv.xyz) - uFogNear) / max(uFogFar - uFogNear, 0.001), 0.0, 1.0));
}
`;

export const MARKS_FRAG = /* glsl */ `
uniform vec2 uLies; // how far out it has come (metres), and how plain it is
varying vec3 vAt;
varying vec4 vHue;
varying vec2 vFar;
// how much of a point of the picture a line covers that is \`half_\` to either side of its middle
float covers(float across, float half_, float point) {
  return clamp((half_ - abs(across)) / point + 0.5, 0.0, 1.0) * min(1.0, 2.0 * half_ / point);
}
void main() {
  if (vFar.x > uLies.x) discard;
  float stalk = abs(vHue.w);
  float half_ = vAt.z * mix(sqrt(max(1.0 - vAt.x * vAt.x, 0.0)), 1.0 - 0.3 * max(vAt.x, 0.0), stalk);
  float point = max(fwidth(vAt.y), 1e-5);
  vec3 light = mix(vec3(1.0), vHue.rgb, covers(vAt.y, half_, point) * mix(1.0 - 0.35 * abs(vAt.x), 1.0, stalk));
  light *= 1.0 - 0.5 * stalk * covers(vAt.y - vHue.w * vAt.z * 1.9, vAt.z * 0.9, point); // (a stalk lies on the stones, and its shadow beside it)
  light = mix(vec3(1.0), light, uLies.y * (1.0 - vFar.y));
  gl_FragColor = vec4(light * 0.5, 1.0); // (twice this is what the ground's own light is multiplied by)
}
`;
