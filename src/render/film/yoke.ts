/**
 * What the shoulders and the collar of a coat go with (2026-12-27, asked for: "on his right arm there is a black stripe and also the texture is stretched/glitchy"). The world's people were bound for a world where
 * an arm hangs and a head looks a little aside: whatever lies a hand's breadth over the collar bones goes with the head, the coat's shoulders and all, and an arm's pull ends at one row of corners. Somebody asleep over
 * a table has their head turned right round and both arms out before them: the coat's back was turned inside out by the one, and drawn into spikes by the other. For a film the head keeps its neck
 * and its chin, the coat's cloth is given back to the back it lies on, and an arm's pull dies away over it as it does in cloth. A coat's side that lies against a sleeve had been bound to the arm in it,
 * because it is near: how near a corner is to an arm is told along the cloth instead, up from the wrist or up from the waist. And a hollow that was modelled into somebody's back, which nobody sees
 * while they stand, is bridged, as cloth lies over a hollow. Render only.
 */

import * as THREE from 'three';
import type { Figure } from '../figures';
import { divided } from './finer';
import { placesOf } from './places';

const FROM = 1.12; // metres over the floor, on somebody of a man's height who stands: under that nothing is changed
const JAW = [1.575, 1.615] as const; // from here up all that goes with the head is the head
const NECK = { x: 0.072, z: -0.068, gone: 0.045 }; // how far to its sides and behind it a neck goes, and over how much more of the cloth its pull ends
const FREE = [0.215, 0.26] as const; // metres over the elbow: a sleeve is held under that (clothCut.ts), and goes as it was
const SPREAD = 0.045; // metres an arm's pull is spread over
const ROUNDS = 40;
const LONG = 0.03; // metres: no edge there is longer

const SIDE = [1.42, 1.5] as const; // under this a coat's side is its own; over it an arm's pull goes over into it as it was bound
const BAND = 0.05; // metres of `FROM`: there a sleeve and a coat's side are told apart by what they go with
const PULLS = [0.1, 0.215] as const; // metres from the spine: nearer than that an arm has no pull on a coat's back or breast, and farther out as much as it was bound with
const BACK = { from: [1.26, 1.32], to: [1.53, 1.56], wide: [0.17, 0.215], rounds: 120 } as const; // where a hollow is bridged

const step = (x: number, a: number, b: number): number => THREE.MathUtils.smoothstep(x, a, b);

/** The places of a form, and the threads between them. */
export interface Web {
  /** All the corners that lie at each. */
  readonly corners: readonly number[][];
  /** What lies next to a place: from its number in `from` to the next one's, in `to`; and how far off, metres. */
  readonly from: Int32Array;
  readonly to: Int32Array;
  readonly long: Float64Array;
}

/** What of a form lies from one height to another. */
export function web(g: THREE.BufferGeometry, low = -Infinity, high = Infinity): Web {
  const pos = g.getAttribute('position') as THREE.BufferAttribute;
  const { of, first } = placesOf(pos, (v) => pos.getY(v) >= low && pos.getY(v) <= high);
  const corners: number[][] = first.map(() => []);
  for (let v = 0; v < of.length; v++) if (of[v] >= 0) corners[of[v]].push(v);
  const [heads, tails] = [new Int32Array(first.length).fill(-1), new Int32Array(first.length).fill(-1)];
  const [ends, next, far] = [[] as number[], [] as number[], [] as number[]];
  const meets = (a: number, b: number): void => {
    for (let e = heads[a]; e >= 0; e = next[e]) if (ends[e] === b) return;
    if (tails[a] < 0) heads[a] = ends.length;
    else next[tails[a]] = ends.length;
    tails[a] = ends.length;
    ends.push(b);
    next.push(-1);
    far.push(Math.hypot(pos.getX(first[a]) - pos.getX(first[b]), pos.getY(first[a]) - pos.getY(first[b]), pos.getZ(first[a]) - pos.getZ(first[b])));
  };
  const index = g.index!.array;
  for (let i = 0; i < index.length; i += 3) for (let k = 0; k < 3; k++) {
    const a = of[index[i + k]];
    const b = of[index[i + ((k + 1) % 3)]];
    if (a < 0 || b < 0 || a === b) continue;
    meets(a, b);
    meets(b, a);
  }
  const [from, to, long] = [new Int32Array(first.length + 1), new Int32Array(ends.length), new Float64Array(ends.length)];
  let at = 0;
  for (let i = 0; i < first.length; i++) {
    for (let e = heads[i]; e >= 0; e = next[e]) {
      to[at] = ends[e];
      long[at++] = far[e];
    }
    from[i + 1] = at;
  }
  return { corners, from, to, long };
}

/** Gives what each corner is held by, all its shares from 0 to 1, anew. */
export function hold(weights: THREE.BufferAttribute, ids: THREE.BufferAttribute, v: number, its: readonly (readonly [joint: number, share: number])[]): void {
  const whole = weights.array instanceof Float32Array ? 1 : weights.array instanceof Uint16Array ? 65535 : 255;
  const most = [...its].sort((a, b) => b[1] - a[1]).slice(0, 4);
  const sum = most.reduce((s, x) => s + x[1], 0) || 1;
  let left = whole;
  for (let k = 0; k < 4; k++) {
    const [joint, w] = most[k] ?? [most[0][0], 0];
    const share = whole === 1 ? w / sum : k === most.length - 1 ? left : Math.min(left, Math.round((w / sum) * whole)); // (no more than is left of it: under nought it would be all of it)
    left -= share;
    ids.array[v * 4 + k] = joint;
    weights.array[v * 4 + k] = share;
  }
}

/** Brings what of a coat's back lies farther in than all that is round it out to that. */
function bridged(g: THREE.BufferGeometry, { corners, from, to, long }: Web, coat: (i: number) => boolean): void {
  const [pos, nor] = [g.getAttribute('position') as THREE.BufferAttribute, g.getAttribute('normal') as THREE.BufferAttribute];
  const z = corners.map(([v]) => pos.getZ(v));
  const was = z.slice();
  const goes = corners.map(([v], i) => {
    const y = pos.getY(v);
    if (z[i] > -0.02 || !coat(i)) return 0;
    return step(y, ...BACK.from) * (1 - step(y, ...BACK.to)) * (1 - step(Math.abs(pos.getX(v)), ...BACK.wide));
  });
  const those = goes.flatMap((k, i) => (k > 0 ? [i] : []));
  for (let round = 0; round < BACK.rounds; round++) for (const i of those) {
    let sum = 0;
    let all = 0;
    for (let e = from[i]; e < from[i + 1]; e++) {
      sum += z[to[e]] / Math.max(0.004, long[e]);
      all += 1 / Math.max(0.004, long[e]);
    }
    const about = sum / all;
    if (about < z[i]) z[i] += (about - z[i]) * goes[i];
  }
  const moved = new Set<number>();
  corners.forEach((its, i) => {
    if (was[i] - z[i] < 2e-4) return;
    for (const v of its) pos.setZ(v, z[i]);
    moved.add(i);
    for (let e = from[i]; e < from[i + 1]; e++) moved.add(to[e]);
  });
  if (!moved.size) return;
  // and they look the way they lie now
  const placeOf = new Map<number, number>();
  corners.forEach((its, i) => its.forEach((v) => placeOf.set(v, i)));
  const ways = new Map<number, THREE.Vector3>([...moved].map((i) => [i, new THREE.Vector3()]));
  const [a, b, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const index = g.index!.array;
  for (let i = 0; i < index.length; i += 3) {
    const its = [index[i], index[i + 1], index[i + 2]].map((v) => placeOf.get(v) ?? -1);
    if (!its.some((p) => ways.has(p))) continue;
    a.fromBufferAttribute(pos, index[i]);
    b.fromBufferAttribute(pos, index[i + 1]).sub(a);
    c.fromBufferAttribute(pos, index[i + 2]).sub(a);
    b.cross(c);
    for (const p of its) ways.get(p)?.add(b);
  }
  for (const [i, way] of ways) {
    if (goes[i] <= 0) continue;
    way.normalize();
    for (const v of corners[i]) nor.setXYZ(v, way.x, way.y, way.z);
  }
}

/** Gives the coat's side back to the coat, and the sleeve's to the sleeve, in `out`, the form of one of the world's people as it is to rest; `hung`: the same corners as they came, with the arms down. */
export function parted(f: Figure, hung: THREE.BufferGeometry, out: THREE.BufferGeometry): void {
  const { names } = f.skin!;
  const [ids, weights] = ['aSkinIndex', 'aSkinWeight'].map((n) => out.getAttribute(n) as THREE.BufferAttribute);
  const pos = hung.getAttribute('position') as THREE.BufferAttribute;
  const limb = names.map((n) => /^(arm|elbow|fore|upper|palm|hand)/.test(n));
  const torso = names.indexOf('torso');
  const ofArm = (v: number): number => [0, 1, 2, 3].reduce((sum, k) => sum + (limb[ids.getComponent(v, k)] ? weights.getComponent(v, k) : 0), 0);
  const net = web(hung, FROM - BAND, JAW[1]);
  const { corners, from, to, long } = net;
  // how far each is, along the cloth, from the waist or from the elbow: whichever is nearer has it
  const far = corners.map(() => Infinity);
  const sleeve = corners.map(() => false);
  let open: number[] = [];
  corners.forEach((its, i) => {
    if (pos.getY(its[0]) > FROM + BAND) return;
    [far[i], sleeve[i]] = [0, ofArm(its[0]) > 0.5];
    open.push(i);
  });
  while (open.length) { // (a few rounds over a few hundred: no heap is worth it)
    const next = new Set<number>();
    for (const i of open) for (let e = from[i]; e < from[i + 1]; e++) {
      const o = to[e];
      if (far[i] + long[e] >= far[o] - 1e-6) continue;
      far[o] = far[i] + long[e];
      sleeve[o] = sleeve[i];
      next.add(o);
    }
    open = [...next];
  }
  corners.forEach((its, i) => {
    if (!Number.isFinite(far[i])) return;
    const pulls = step(Math.abs(pos.getX(its[0])), ...PULLS);
    const own = sleeve[i] ? 1 - step(pos.getY(its[0]), ...SIDE) : 1 - step(pos.getY(its[0]), ...SIDE) * pulls;
    if (own <= 0) return;
    for (const v of its) {
      const was = [0, 1, 2, 3].map((k) => [ids.getComponent(v, k), weights.getComponent(v, k)] as const).filter(([, w]) => w > 0);
      const wrong = was.filter(([j]) => limb[j] !== sleeve[i]).reduce((sum, [, w]) => sum + w, 0);
      if (!wrong || (sleeve[i] && wrong > 0.95)) continue;
      const now = new Map<number, number>(was.map(([j, w]) => [j, limb[j] === sleeve[i] ? w : w * (1 - own)]));
      const right = was.filter(([j]) => limb[j] === sleeve[i]).sort((a, b) => b[1] - a[1])[0]?.[0] ?? torso;
      now.set(right, (now.get(right) ?? 0) + wrong * own);
      hold(weights, ids, v, [...now].filter(([, w]) => w > 0));
    }
  });
  bridged(out, net, (i) => Number.isFinite(far[i]) && !sleeve[i]);
}

/** Whatever is of a coat and of the collar about the neck (wornCoat.ts `marked`) goes with the trunk, however high it stands: a head turns in it, and does not take it along. */
function collared(names: readonly string[], g: THREE.BufferGeometry): void {
  const worn = g.getAttribute('aWorn');
  if (!worn) return;
  const [ids, weights] = [g.getAttribute('aSkinIndex') as THREE.BufferAttribute, g.getAttribute('aSkinWeight') as THREE.BufferAttribute];
  const [head, torso] = [names.map((n) => /^(head|hat|jaw)/.test(n)), names.indexOf('torso')];
  for (let v = 0; v < worn.count; v++) {
    const its = worn.getY(v);
    if (!its || ![0, 1, 2, 3].some((k) => head[ids.getComponent(v, k)] && weights.getComponent(v, k) > 0)) continue;
    const now = new Map<number, number>([[torso, 0]]);
    for (let k = 0; k < 4; k++) {
      const [j, w] = [ids.getComponent(v, k), weights.getComponent(v, k)];
      const goes = head[j] ? w * its : 0;
      now.set(j, (now.get(j) ?? 0) + w - goes);
      now.set(torso, now.get(torso)! + goes);
    }
    hold(weights, ids, v, [...now].filter(([, w]) => w > 0));
  }
}

/** `g`, a form of one of the world's people, with its yoke cut finer and bound so. */
export function yoked(f: Figure, g: THREE.BufferGeometry): THREE.BufferGeometry {
  const skin = f.skin!;
  const { names } = skin;
  const moves = names.map((n) => /^(torso|head|arm[RL](~\d)?)$/.test(n)); // the joints a yoke lies between
  const elbows = (['R', 'L'] as const).map((side) => skin.inverseBind[names.indexOf('elbow' + side)]);
  const limb = names.map((n) => n.startsWith('arm'));
  const ofArm = (of: THREE.BufferGeometry, v: number): number => {
    const [ids, weights] = [of.getAttribute('aSkinIndex'), of.getAttribute('aSkinWeight')];
    return [0, 1, 2, 3].reduce((sum, k) => sum + (limb[ids.getComponent(v, k)] ? weights.getComponent(v, k) : 0), 0);
  };
  const p = new THREE.Vector3();
  /** How far a corner may be bound anew: not at all where anything else has hold of it, nor down a sleeve. */
  const freed = (of: THREE.BufferGeometry) => {
    const [pos, ids, weights] = [of.getAttribute('position'), of.getAttribute('aSkinIndex'), of.getAttribute('aSkinWeight')];
    return (v: number): number => {
      const y = pos.getY(v);
      if (y < FROM || y > JAW[1]) return 0;
      for (let k = 0; k < 4; k++) if (weights.getComponent(v, k) > 0.004 && !moves[ids.getComponent(v, k)]) return 0;
      if (ofArm(of, v) <= 0.5) return step(y, FROM, FROM + 0.05);
      const up = Math.min(...elbows.map((into) => {
        p.fromBufferAttribute(pos, v).applyMatrix4(into);
        return Math.abs(p.x) < 0.2 ? p.y : 9; // (the other arm's is no measure for it)
      }));
      return Math.min(step(y, FROM, FROM + 0.05), step(up, FREE[0], FREE[1]));
    };
  };
  const first = freed(g);
  const out = divided(g, (v) => first(v) > 0, LONG);
  const free = freed(out);
  const [pos, ids, weights] = [out.getAttribute('position') as THREE.BufferAttribute, out.getAttribute('aSkinIndex') as THREE.BufferAttribute, out.getAttribute('aSkinWeight') as THREE.BufferAttribute];
  const of = names.flatMap((_, j) => (moves[j] ? [j] : []));
  const [torso, head] = [of.indexOf(names.indexOf('torso')), of.indexOf(names.indexOf('head'))];
  const { corners, from, to, long } = web(out, FROM - LONG, JAW[1] + LONG);
  const n = corners.length;
  const pull = long.map((far) => 1 / Math.max(0.002, far) ** 2);
  const m = of.length;
  const held = new Float32Array(n * m);
  const loose = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const v = corners[i][0];
    loose[i] = free(v);
    for (let k = 0; k < 4; k++) {
      const j = of.indexOf(ids.getComponent(v, k));
      if (j >= 0) held[i * m + j] += weights.getComponent(v, k);
    }
    if (!loose[i]) continue;
    const [x, y, z] = [pos.getX(v), pos.getY(v), pos.getZ(v)];
    const off = Math.hypot(Math.max(0, Math.abs(x) - NECK.x), Math.max(0, NECK.z - z));
    const cloth = step(off, 0, NECK.gone) * (1 - step(y, ...JAW)) * loose[i];
    held[i * m + torso] += held[i * m + head] * cloth;
    held[i * m + head] *= 1 - cloth;
  }
  // as warmth goes through cloth, for as long as it takes to go that far (each round nearer to where it ends)
  const was = held.slice();
  const far = SPREAD ** 2 / 2;
  for (let round = 0; round < ROUNDS; round++) {
    for (let i = 0; i < n; i++) {
      if (!loose[i]) continue;
      const goes = (4 * far * loose[i]) / (from[i + 1] - from[i]);
      let all = 1;
      for (let e = from[i]; e < from[i + 1]; e++) all += goes * pull[e];
      for (let j = 0; j < m; j++) {
        let sum = was[i * m + j];
        for (let e = from[i]; e < from[i + 1]; e++) sum += goes * pull[e] * held[to[e] * m + j];
        held[i * m + j] = sum / all;
      }
    }
  }
  for (let i = 0; i < n; i++) if (loose[i]) for (const v of corners[i]) hold(weights, ids, v, of.map((joint, j) => [joint, held[i * m + j]] as const));
  collared(names, out);
  return out;
}
