/**
 * How a nightshirt is cut (2027-01-02, asked for: "everything should have cloth sim in the cinematics to further increase realism"): one net from a band round the neck to the middle of the shins, closed all
 * round, with a yoke over the shoulders, two sleeves let in under the arms and gathered into cuffs, and more linen below than whoever is in it needs, so that it falls in folds. It is drawn on a dummy with its
 * arms held out, as the coats' nets are (coatNets.ts), and so smoothed over it that its meshes are about as wide as each other everywhere. What lets it fall: tools/film/cloth/gown.js; who wears it:
 * shirtWorn.ts. Metres, in a figure's own frame. Render only.
 */

import * as THREE from 'three';
import type { CoatNet } from './coatNets';

/**
 * How fine it is told, for whom a lens comes near and for whoever is farther off. `round`: points round its yoke, before and behind, over each arm, and along the seam under each arm, which its body and the
 * sleeve there share. `rows`: of the band that stands about the neck, from there to under the arms, from there to the hem, and down a sleeve; and of those last, its cuff.
 */
const GRAINS = {
  near: { round: { front: 36, arm: 24, under: 8 }, rows: { band: 3, yoke: 20, body: 62, sleeve: 34, cuff: 3 }, held: [1, 0.5, 0.2, 0.06], smoothed: 44, by: 1 },
  far: { round: { front: 18, arm: 12, under: 4 }, rows: { band: 3, yoke: 10, body: 31, sleeve: 19, cuff: 3 }, held: [1, 0.25], smoothed: 16, by: 2 },
} as const; // (`held`: how hard the first rows under the band are; `smoothed`: how many times every point goes to the middle of those about it; `by`: how much wider its meshes are)
export type Grain = keyof typeof GRAINS;
const HEM = 0.4; // metres up (it comes a little lower as it hangs, and they go with bent knees)
const NECK = { wide: 0.067, deep: 0.069, z: -0.023, up: 1.522, falls: 0.016 } as const; // its ring; and how much lower that is before than behind
/** Nothing holds their shoulders up now: how far the arms' joints hang in and down from where the world's square coats have them, metres; and what there is from beside the neck out to that: half as thick there, and at its end. */
export const DROPS = { in: 0.045, down: 0.06 } as const;
const YOKE = { from: [0.068, 1.447, -0.026], thick: [0.046, 0.053], behind: 0.008 } as const;
const SLEEVE = [[0, 0.054], [0.1, 0.06], [0.3, 0.062], [0.44, 0.058], [0.53, 0.05], [0.6, 0.04]] as const; // metres down an arm from its joint, and how far the linen is from the middle of it there
const CUFF = { wide: 0.0345, deep: 0.039, over: 0.006, row: 0.0125 } as const; // half its breadths, how far its edge is over the wrist's joint, and how deep a row of it is
/** The body of it: metres up, half its breadths, and where its middle is. */
const BODY = [
  [0.26, 0.282, 0.24, -0.012], [0.6, 0.252, 0.206, -0.012], [0.8, 0.231, 0.183, -0.012], [1.0, 0.215, 0.164, -0.01], [1.15, 0.202, 0.15, -0.008], [1.28, 0.193, 0.14, -0.008],
  [1.36, 0.182, 0.129, -0.012], [1.42, 0.158, 0.113, -0.017], [1.46, 0.126, 0.097, -0.021], [1.495, 0.09, 0.082, -0.023], [1.52, 0.07, 0.072, -0.023], [1.6, 0.066, 0.068, -0.023],
] as const;
const BLENDS = 0.095; // metres over which a sleeve goes over into the body of it
/** How much wider it is cut than the dummy: by rows, from the band on. What is too much falls in folds: from the yoke down, and on the sleeves. */
const FULL = { from: 6, to: 10, body: 1.28, sleeve: 1.1 } as const; // (so many rows before it parts, and after)
const SEAM = 0.72;

/** A nightshirt's net: a coat's, and how much wider than drawn it is cut at each point. Its meshes are told from their lower corner on: the first two points of each lie across it, as the last two do. */
export interface ShirtNet extends CoatNet {
  /** As it was cut: its points with the shoulders hanging. (`rest` is where they are on whoever's joints are not.) */
  readonly cut: Float32Array;
  readonly full: Float32Array;
  /** Where each point is on the linen it was cut from, metres: across, and down; and how much of its light it keeps there: a seam is darker. */
  readonly on: Float32Array;
  readonly light: Float32Array;
  /** Its front, row by row from the band down: the points from their right to their left. */
  readonly front: readonly (readonly number[])[];
  readonly names: readonly string[];
  readonly grain: Grain;
}

const mix = (a: number, b: number, k: number): number => a + (b - a) * k;
const step = (x: number, a: number, b: number): number => THREE.MathUtils.smoothstep(x, a, b);
const table = (rows: readonly (readonly number[])[], x: number, k: number): number => {
  const i = rows.findIndex((r) => r[0] >= x);
  if (i <= 0) return i ? rows[rows.length - 1][k] : rows[0][k];
  return mix(rows[i - 1][k], rows[i][k], (x - rows[i - 1][0]) / (rows[i][0] - rows[i - 1][0]));
};

interface Arm {
  from: THREE.Vector3; // its joint
  way: THREE.Vector3; // down it
  long: number; // to the wrist
}

/** Column `k` of a table as a list of its own, a number each `STEP` metres of its first column: it is asked some millions of times. */
const STEP = 0.002;
function listed(rows: readonly (readonly number[])[], k: number): (x: number) => number {
  const from = rows[0][0];
  const its = Float64Array.from({ length: Math.ceil((rows[rows.length - 1][0] - from) / STEP) + 1 }, (_, i) => table(rows, from + i * STEP, k));
  return (x) => its[Math.min(its.length - 1, Math.max(0, Math.round((x - from) / STEP)))];
}
const [WIDE, DEEP, MIDDLE, ROUND_ARM] = [listed(BODY, 1), listed(BODY, 2), listed(BODY, 3), listed(SLEEVE, 1)];

/** How far a place is off the dummy's linen, metres: less than nothing within it. */
function offLinen(arms: readonly Arm[]): (x: number, y: number, z: number) => number {
  const yokes = arms.map(({ from }) => {
    const a = new THREE.Vector3(...YOKE.from);
    a.x *= Math.sign(from.x);
    const to = from.clone().setZ(from.z - YOKE.behind).sub(a);
    return { a, to, by: 1 / to.lengthSq() };
  });
  return (x, y, z) => {
    const [dz_, round] = [z - MIDDLE(y), Math.hypot(x / WIDE(y), (z - MIDDLE(y)) / DEEP(y))];
    let least = round > 1e-6 ? Math.hypot(x, dz_) * (1 - 1 / round) : -DEEP(y);
    const side = x > 0 ? 0 : 1; // (of the two arms the one on its side is the nearer)
    const { from, way, long } = arms[side];
    const [dx, dy, dz] = [x - from.x, y - from.y, z - from.z];
    const along = Math.min(long + 0.1, Math.max(0, dx * way.x + dy * way.y + dz * way.z));
    const arm = Math.hypot(dx - way.x * along, dy - way.y * along, dz - way.z * along) - ROUND_ARM(along);
    const { a, to, by } = yokes[side];
    const [ax, ay, az] = [x - a.x, y - a.y, z - a.z];
    const k = Math.min(1, Math.max(0, (ax * to.x + ay * to.y + az * to.z) * by));
    const over = Math.hypot(ax - to.x * k, ay - to.y * k, az - to.z * k) - mix(YOKE.thick[0], YOKE.thick[1], k);
    const limb = Math.min(arm, over);
    const into = Math.max(0, 1 - Math.abs(limb - least) / BLENDS);
    return Math.min(limb, least) - (into * into * BLENDS) / 4;
  };
}

/** Cuts one for whoever has these joints, by their places with the arms held out. */
export function shirtNet(names: readonly string[], jointAt: (name: string) => THREE.Vector3, grain: Grain): ShirtNet {
  const { round: ROUND, rows: ROWS, held: HELD, smoothed, by: wider } = GRAINS[grain];
  const AROUND = 2 * (ROUND.front + ROUND.arm);
  const SPLIT = ROWS.band + ROWS.yoke; // the row at which it parts into body and sleeves
  const arms = ['L', 'R'].map((side): Arm => {
    const [from, to] = [jointAt(`arm${side}`), jointAt(`hand${side}`)];
    const [way, long] = [to.clone().sub(from).normalize(), to.distanceTo(from)];
    return { from: from.add(new THREE.Vector3(-Math.sign(from.x) * DROPS.in, -DROPS.down, 0)), way, long };
  });
  const places: THREE.Vector3[] = [];
  const quads: number[] = [];
  const fast = new Set<number>(); // what stays where it is put
  const at = (p: THREE.Vector3, still?: Set<number>): number => {
    still?.add(places.length);
    return places.push(p) - 1;
  };
  const meshes = (above: readonly number[], below: readonly number[]): void => above.forEach((a, c) => {
    const next = (c + 1) % above.length;
    quads.push(below[c], below[next], above[next], a);
  });

  // the yoke, from the band to where it parts
  const turnOf = (c: number): number => ((c - (ROUND.front - 1) / 2) / AROUND) * 2 * Math.PI; // (0 before them, and on to their left)
  const ring = (c: number, up: number): THREE.Vector3 => {
    const a = turnOf(c);
    return new THREE.Vector3(Math.sin(a) * NECK.wide, NECK.up - NECK.falls * Math.cos(a) + up, NECK.z + Math.cos(a) * NECK.deep);
  };
  const onArm = ({ from, way }: Arm, along: number, turn: number, far: number): THREE.Vector3 => {
    const s = Math.sign(from.x);
    const up = new THREE.Vector3(-way.y * s, way.x * s, 0); // out of its upper side
    return from.clone().addScaledVector(way, along).addScaledVector(up, Math.sin(turn) * far).add(new THREE.Vector3(0, 0, Math.cos(turn) * far));
  };
  const armpit = (s: number, k: number): THREE.Vector3 => new THREE.Vector3(s * (0.19 + 0.02 * Math.sin(Math.PI * k)), 1.302 - 0.006 * Math.sin(Math.PI * k), mix(0.08, -0.098, k));
  const { front: before, arm: overArm } = ROUND;
  const sideOf = (c: number): number => (c < before ? 0 : c < before + overArm ? 1 : c < 2 * before + overArm ? 2 : 3);
  /** How far round an arm's joint a point over it is: 0 before it, and over it to behind. */
  const roundArm = (c: number): number => {
    const k = ((sideOf(c) === 1 ? c - before : c - 2 * before - overArm) + 1) / (overArm + 1);
    return mix(-0.5, Math.PI + 0.5, sideOf(c) === 1 ? k : 1 - k); // (on the right one they go the other way about)
  };
  const parting = (c: number): THREE.Vector3 => {
    const [front, arm] = [ROUND.front, ROUND.arm];
    const side = sideOf(c);
    if (side === 0) return c === 0 ? armpit(-1, 0) : c === front - 1 ? armpit(1, 0) : new THREE.Vector3(mix(-0.18, 0.18, c / (front - 1)), 1.287, 0.15);
    if (side === 2) {
      const k = (c - front - arm) / (front - 1);
      return k === 0 ? armpit(1, 1) : k === 1 ? armpit(-1, 1) : new THREE.Vector3(mix(0.18, -0.18, k), 1.287, -0.16);
    }
    const turn = roundArm(c);
    return onArm(arms[side === 1 ? 0 : 1], 0.07 + 0.07 * Math.max(0, Math.sin(turn)), turn, 0.062);
  };
  const rings: number[][] = [];
  for (let r = 0; r <= SPLIT; r++) {
    const k = Math.max(0, r - ROWS.band) / ROWS.yoke;
    rings.push(Array.from({ length: AROUND }, (_, c) => {
      if (r <= ROWS.band) return at(ring(c, (ROWS.band - r) * 0.0088), fast);
      const over = sideOf(c) % 2 ? 0.09 * Math.max(0, Math.sin(roundArm(c))) : 0; // (it comes to lie on a shoulder from above)
      return at(ring(c, 0).lerp(parting(c), k).add(new THREE.Vector3(0, over * 4 * k * (1 - k), 0)));
    }));
    if (r) meshes(rings[r - 1], rings[r]);
  }
  const last = rings[SPLIT];
  const seam = (s: number): number[] => Array.from({ length: ROUND.under }, (_, j) => at(armpit(s, (j + 1) / (ROUND.under + 1))));
  const [left, right] = [seam(1), seam(-1).reverse()]; // from before to behind under the left arm; from behind to before under the right

  // its body, from there to the hem
  const [front, behind] = [last.slice(0, ROUND.front), last.slice(ROUND.front + ROUND.arm, 2 * ROUND.front + ROUND.arm)];
  const loop = [...front, ...left, ...behind, ...right];
  const wide = loop.length;
  const onHem = (c: number, y: number): THREE.Vector3 => {
    const a = ((c - (ROUND.front - 1) / 2) / wide) * 2 * Math.PI;
    return new THREE.Vector3(Math.sin(a) * table(BODY, y, 1), y, table(BODY, y, 3) + Math.cos(a) * table(BODY, y, 2));
  };
  const skirt = [loop];
  for (let r = 1; r <= ROWS.body; r++) {
    skirt.push(loop.map((top, c) => {
      const k = r / ROWS.body;
      const y = mix(places[top].y, HEM, k);
      return at(places[top].clone().lerp(onHem(c, y), Math.min(1, k * 4)).setY(y));
    }));
    meshes(skirt[r - 1], skirt[r]);
  }

  // and its sleeves, to the cuffs
  const sleeves = ([[0, [front[ROUND.front - 1], ...last.slice(ROUND.front, ROUND.front + ROUND.arm), behind[0], ...[...left].reverse()]], [1, [behind[ROUND.front - 1], ...last.slice(2 * ROUND.front + ROUND.arm), front[0], ...[...right].reverse()]]] as const).map(([side, top]) => {
    const arm = arms[side];
    const edge = arm.long - CUFF.over;
    const rows: number[][] = [[...top]];
    const begins = top.map((i) => THREE.MathUtils.clamp(places[i].clone().sub(arm.from).dot(arm.way), 0, 0.2)); // (sooner under the arm than over it)
    const turn = (c: number): number => {
      const k = (c / top.length) * 2 * Math.PI - 0.72; // (its first point lies before the arm, a little under it)
      return side === 0 ? k : Math.PI - k;
    };
    for (let r = 1; r <= ROWS.sleeve; r++) {
      const left_ = ROWS.sleeve - r;
      const cuff = left_ < ROWS.cuff;
      const along = edge - left_ * CUFF.row;
      rows.push(top.map((_, c) => {
        if (!cuff) {
          const down = mix(begins[c], edge - ROWS.cuff * CUFF.row, r / (ROWS.sleeve - ROWS.cuff + 1));
          return at(onArm(arm, down, turn(c), ROUND_ARM(down)));
        }
        const s = Math.sign(arm.from.x);
        const up = new THREE.Vector3(-arm.way.y * s, arm.way.x * s, 0);
        return at(arm.from.clone().addScaledVector(arm.way, along).addScaledVector(up, Math.sin(turn(c)) * CUFF.wide).add(new THREE.Vector3(0, 0, Math.cos(turn(c)) * CUFF.deep)), fast);
      }));
      meshes(rows[r - 1], rows[r]);
    }
    return rows;
  });

  // smoothed over the dummy
  const count = places.length;
  const p = Float64Array.from({ length: count * 3 }, (_, i) => places[Math.floor(i / 3)].getComponent(i % 3));
  const by = Array.from({ length: count }, () => new Set<number>());
  for (let i = 0; i < quads.length; i += 4) for (let k = 0; k < 4; k++) {
    const [a, b] = [quads[i + k], quads[i + ((k + 1) % 4)]];
    by[a].add(b);
    by[b].add(a);
  }
  const about = by.map((s) => Uint32Array.from(s));
  const off = offLinen(arms);
  const hem = new Set(skirt[ROWS.body]);
  const H = 1e-3;
  const onto = (i: number): void => {
    for (let n = 0; n < 2; n++) {
      const [x, y, z] = [p[i], p[i + 1], p[i + 2]];
      const d = off(x, y, z);
      if (Math.abs(d) < 2e-4) return;
      const way = [off(x + H, y, z) - d, off(x, y + H, z) - d, off(x, y, z + H) - d];
      const l = Math.hypot(...way) || 1;
      for (let e = 0; e < 3; e++) p[i + e] -= (way[e] / l) * d;
    }
  };
  const was = new Float64Array(p.length);
  for (let n = 0; n <= smoothed; n++) {
    was.set(p);
    for (let i = 0; i < count; i++) {
      if (fast.has(i)) continue;
      const o = i * 3;
      if (n) for (let e = 0; e < 3; e++) {
        let sum = 0;
        for (const j of about[i]) sum += was[j * 3 + e];
        p[o + e] += (sum / about[i].length - was[o + e]) * 0.7;
      }
      if (hem.has(i)) p[o + 1] = HEM;
      onto(o);
      if (hem.has(i)) p[o + 1] = HEM;
    }
  }
  const cut = Float32Array.from(p);

  // who carries each point if it is not laid, and from whom it is told
  const J = (name: string): number => names.indexOf(name);
  const [ids, weights] = [new Uint16Array(count * 4), new Float32Array(count * 4)];
  const carried = (i: number, shares: readonly (readonly [joint: number, share: number])[]): void => {
    const its = [...shares].sort((a, b) => b[1] - a[1]).slice(0, 4);
    const all = its.reduce((sum, [, s]) => sum + s, 0);
    its.forEach(([joint, share], k) => {
      ids[i * 4 + k] = joint;
      weights[i * 4 + k] = share / all;
    });
  };
  const trunk = (y: number): [number, number][] => {
    const k = step(y, 0.9, 1.06);
    return [[J('torso'), k], [J('body'), 1 - k]];
  };
  const armed = (i: number, side: 0 | 1): { along: number; near: number } => {
    const { from, way } = arms[side];
    const d = new THREE.Vector3(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]).sub(from);
    const along = d.dot(way);
    return { along, near: d.addScaledVector(way, -along).length() };
  };
  rings.flat().forEach((i) => {
    const side = p[i * 3] > 0 ? 0 : 1;
    const { along, near } = armed(i, side);
    const k = step(along, -0.06, 0.1) * (1 - step(near, 0.07, 0.14));
    carried(i, [[J('torso'), 1 - k], [J(side ? 'armR' : 'armL'), k]]);
  });
  skirt.slice(1).flat().forEach((i) => carried(i, trunk(p[i * 3 + 1])));
  for (const i of [...left, ...right]) carried(i, [[J('torso'), 1]]);
  sleeves.forEach((rows, side) => rows.slice(1).flat().forEach((i) => {
    const s = side ? 'R' : 'L';
    const { along } = armed(i, side as 0 | 1);
    const bend = step(along, 0.24, 0.36);
    const trunkly = 1 - step(along, 0, 0.12);
    carried(i, [[J(`arm${s}`), (1 - bend) * (1 - trunkly)], [J(`elbow${s}`), bend], [J('torso'), trunkly * (1 - bend)]]);
  }));

  // on somebody whose arms are not let hang, what goes with an arm is where that is
  const rest = cut.slice();
  const armly = ['armL', 'armR', 'elbowL', 'elbowR'].map(J);
  for (let i = 0; i < count; i++) {
    let share = 0;
    for (let k = 0; k < 4; k++) if (armly.includes(ids[i * 4 + k])) share += weights[i * 4 + k];
    rest[i * 3] += Math.sign(p[i * 3]) * DROPS.in * share;
    rest[i * 3 + 1] += DROPS.down * share;
  }

  const [held, full, on, light] = [new Float32Array(count), new Float32Array(count).fill(1), new Float32Array(count * 2), new Float32Array(count).fill(1)];
  const widens = (r: number): number => step(r, SPLIT - FULL.from / wider, SPLIT + FULL.to / wider);
  rings.forEach((row, r) => row.forEach((i, c) => {
    held[i] = r <= ROWS.band ? 1 : (HELD[r - ROWS.band] ?? 0);
    full[i] = mix(1, FULL.body, widens(r));
    on.set([(c - (ROUND.front - 1) / 2) * mix(0.0055, 0.0153, r / SPLIT) * wider, r * 0.011 * wider], i * 2);
    if (r === ROWS.band) light[i] = SEAM;
  }));
  skirt.forEach((row, r) => row.forEach((i, c) => {
    if (r) full[i] = mix(1, FULL.body, widens(SPLIT + r));
    on.set([(c - (ROUND.front - 1) / 2) * 0.0153 * wider, (SPLIT * 0.011 + r * 0.0158) * wider], i * 2);
    if (r === ROWS.body - 2) light[i] = SEAM;
  }));
  sleeves.forEach((rows) => rows.forEach((row, r) => r && row.forEach((i, c) => {
    const to = ROWS.sleeve - ROWS.cuff - r;
    held[i] = to < 0 ? 1 : to === 0 ? 0.35 : 0;
    full[i] = mix(1, FULL.sleeve, step(r, 0, 8 / wider) * step(to, 0, 3));
    on.set([c * 0.0118 * wider, r * 0.0135 * wider], i * 2);
    if (!to) light[i] = SEAM;
  })));
  const rows = (its: number[][]): Uint16Array => Uint16Array.from(its.flat());
  return {
    names, grain, count, rest, cut, quads: Uint16Array.from(quads), ids, weights, held, full, on, light,
    joint: Uint16Array.from({ length: count }, (_, i) => ids[i * 4]),
    parts: [{ name: 'shirt', points: rows([...rings, left, right, ...skirt.slice(1)]) }, { name: 'armL', points: rows(sleeves[0].slice(1)) }, { name: 'armR', points: rows(sleeves[1].slice(1)) }],
    share: new Float32Array(0),
    collar: new Float32Array(0),
    front: [...rings, ...skirt.slice(1)].map((row) => row.slice(0, ROUND.front)),
  };
}
