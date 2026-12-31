/**
 * The investigator's sleeves on his body (2026-12-30): where the cloth of sleeveCloth.ts is cut from the sleeves of his model, how his arms carry it, and the bones by which it carries the model's
 * points: one at each node, turned as the cloth there lies, a point of the sleeve on the four about it. All of it is found from the model as it is read, so a body built anew needs nothing done.
 * The Studio cut the sleeves for a bent arm: down a straight one their cuffs stood 4.5 cm before the wrist, which came out through the back of them. They are hung about the wrist here, taken in
 * a little at the cuff, and the wrists made a little stouter to fill them.
 */

import * as THREE from 'three';
import type { CoatTopRig } from './coatTopRig';
import type { CreatureModel, ModelBone, ModelLod } from './models/modelFormat';
import { ARM_LENGTHS, createSleeve, LENGTH, placeSleeve, RINGS, SECTORS, settleSleeve, SLEEVE_POINTS, stepSleeve, type SleeveCloth, type SleeveFrame } from './sleeveCloth';

const { clamp, lerp, smoothstep } = THREE.MathUtils;
type Side = 'R' | 'L';
const SIDES = ['R', 'L'] as const;
/** The file's parts (tools/player/body/build.py `PIECES`): the coat above the belt, with its sleeves, and his gloves. */
const COAT = 1;
const GLOVE = { R: 5, L: 6 } as const;

/** Metres down the arm from the shoulder's joint (the elbow is at 0.30, the wrist at 0.58). */
const CUT = {
  seam: 0.11, // the cloth is sewn here to what goes with the shoulder
  lip: 0.574,
  rolls: [0.09, 0.235], // the sleeve takes up the roll of the upper arm between these...
  turns: [0.35, 0.54], // ...and half the turn of the wrist between these
  bend: 0.055, // the elbow is rounded over so much of the arm to either side of it
  taken: [0.34, 0.56, 0.84], // from here to here its girth goes down to this share of what the Studio gave it
};
/** How thick the arm in it is: at the shoulder, the elbow and the wrist... */
const ARM = { shoulder: 0.054, elbow: 0.047, wrist: 0.039 };
/** ...and the heel of the hand, half as thick as it is broad: where its two sides come to in the hand's own frame (inward to the palm, down it, toward the thumb), and how thick each is there. */
const HEEL = [{ at: [0.01, -0.06, -0.002], r: 0.041 }, { at: [0.009, -0.06, 0.03], r: 0.043 }] as const;
/** ...and the root of the thumb, which goes where the thumb does: at its own joint, and at the next. */
const THUMB = [0.032, 0.025] as const;
/** His wrists made stouter: so many times as thick, all of it up to the first of these places down the arm and none of it from the second. */
const WRIST = { by: 1.2, all: 0.585, none: 0.655 };

interface Cut {
  /** Each ring's middle and half breadth in the bind, its nodes, and the bind's axes: ahead, aside, down the arm. */
  along: number[];
  girth: number[];
  radius: Float32Array;
  nodes: Float32Array;
  inverseRest: THREE.Matrix4[];
  turned: THREE.Quaternion[]; // each node's own turn there, from its ring's
  axes: THREE.Matrix4;
  shoulder: THREE.Vector3;
  down: THREE.Vector3;
}
interface Weighed { bones: Uint16Array; weights: Uint8Array; places: Float32Array }
interface Sleeves { cuts: Record<Side, Cut>; lods: Weighed[] }

const [a, b, c, d, e] = Array.from({ length: 5 }, () => new THREE.Vector3());
const [x, y, z] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
const m = new THREE.Matrix4();

/** The turn and place of a node's bone, from the nodes about it: down the cloth, and round it. */
function nodeFrame(at: Float32Array, j: number, s: number, to: THREE.Matrix4): THREE.Matrix4 {
  const node = (ring: number, sector: number): number => 3 * (ring * SECTORS + ((sector + SECTORS) % SECTORS));
  y.fromArray(at, node(Math.max(0, j - 1), s)).sub(b.fromArray(at, node(Math.min(RINGS - 1, j + 1), s))).normalize();
  x.fromArray(at, node(j, s + 1)).sub(b.fromArray(at, node(j, s - 1)));
  x.addScaledVector(y, -x.dot(y)).normalize();
  z.crossVectors(x, y);
  return to.makeBasis(x, y, z).setPosition(b.fromArray(at, node(j, s)));
}

/** How far a node's bone may turn from the arm's own turn there after the lie of the cloth, radians: in a tight fold the cloth about it lies every way. */
const LEANS = 0.75;

/** A point of the bind as the sleeve has it: how far down the arm, and across it by its two axes, from the arm's own line. */
function across(k: Cut, at: ArrayLike<number>, i: number): [number, number, number] {
  a.fromArray(at as number[], 3 * i).sub(k.shoulder);
  const el = k.axes.elements;
  return [a.dot(k.down), a.x * el[0] + a.y * el[1] + a.z * el[2], a.x * el[4] + a.y * el[5] + a.z * el[6]];
}

/** Where a list of ring values is read at a fraction of a ring. */
const read = (of: ArrayLike<number>, ring: number): number => lerp(of[Math.floor(ring)], of[Math.min(RINGS - 1, Math.floor(ring) + 1)], ring % 1);
const ringAt = (t: number): number => clamp((t - CUT.seam) / (CUT.lip - CUT.seam), 0, 1) * (RINGS - 1);

function cutOf(level: ModelLod, bones: readonly ModelBone[], side: Side, sleeve: (v: number) => boolean): Cut & { middle: number[][] } {
  const at = (name: string): THREE.Vector3 => new THREE.Vector3(...bones.find((q) => q.name === name)!.at);
  const shoulder = at('arm' + side), down = at('hand' + side).sub(shoulder).normalize();
  x.set(0, 0, 1).addScaledVector(down, -down.z).normalize();
  const axes = new THREE.Matrix4().makeBasis(x, y.crossVectors(down, x), down);
  const k = { shoulder, down, axes, along: [], girth: [], radius: new Float32Array(RINGS), nodes: new Float32Array(3 * SLEEVE_POINTS), inverseRest: [], turned: [], middle: [] } as Cut & { middle: number[][] };
  const points: [number, number, number][] = [];
  for (let v = 0; v < level.verts; v++) if (level.part[v] === COAT && sleeve(v)) points.push(across(k, level.pos, v));
  for (let j = 0; j < RINGS; j++) {
    const t = lerp(CUT.seam, CUT.lip, j / (RINGS - 1));
    const near = points.filter((q) => Math.abs(q[0] - t) < 0.03);
    const mid = [1, 2].map((n) => (Math.max(...near.map((q) => q[n])) + Math.min(...near.map((q) => q[n]))) / 2);
    // its girth: the furthest point each way round, taken together
    const far = new Float32Array(SECTORS);
    for (const q of near) {
      const way = Math.floor(((Math.atan2(q[2] - mid[1], q[1] - mid[0]) / (2 * Math.PI) + 1) % 1) * SECTORS);
      far[way] = Math.max(far[way], Math.hypot(q[1] - mid[0], q[2] - mid[1]));
    }
    const known = far.filter((r) => r > 0);
    k.along.push(t);
    k.middle.push(mid);
    k.girth.push(known.reduce((s, r) => s + r, 0) / known.length);
  }
  for (let j = 0; j < RINGS; j++) {
    for (let s = 0; s < SECTORS; s++) {
      const turn = (s / SECTORS) * 2 * Math.PI;
      a.set(k.middle[j][0] + k.girth[j] * Math.cos(turn), k.middle[j][1] + k.girth[j] * Math.sin(turn), k.along[j]).applyMatrix4(axes).add(shoulder).toArray(k.nodes, 3 * (j * SECTORS + s));
    }
    k.radius[j] = k.girth[j] * lerp(1, CUT.taken[2], smoothstep(k.along[j], CUT.taken[0], CUT.taken[1]));
  }
  const home = new THREE.Quaternion().setFromRotationMatrix(axes).invert();
  for (let j = 0; j < RINGS; j++) {
    for (let s = 0; s < SECTORS; s++) {
      const frame = nodeFrame(k.nodes, j, s, new THREE.Matrix4());
      k.turned.push(new THREE.Quaternion().setFromRotationMatrix(frame).premultiply(home));
      k.inverseRest.push(frame.invert());
    }
  }
  return k;
}

const kept = new WeakMap<CreatureModel, Sleeves>();
/** The sleeves of a body's model, found once: how each is cut, and what each of its points at each level goes with. */
export function sleevesOf(model: CreatureModel): Sleeves {
  const old = kept.get(model);
  if (old) return old;
  const bones = model.bones;
  const arm = Object.fromEntries(SIDES.map((s) => [s, new Set(['arm', 'elbow', 'shoulder', 'upper', 'forearm'].map((n) => bones.findIndex((q) => q.name === n + s)))])) as Record<Side, Set<number>>;
  /** Whether a point goes with that arm alone. */
  const sleeve = (level: ModelLod, s: Side) => (v: number): boolean => {
    for (let n = 4 * v; n < 4 * v + 4; n++) if (level.weights[n] && !arm[s].has(level.bones[n])) return false;
    return true;
  };
  const cuts = Object.fromEntries(SIDES.map((s) => [s, cutOf(model.lods[0], bones, s, sleeve(model.lods[0], s))])) as Record<Side, Cut & { middle: number[][] }>;
  const lods = model.lods.map((level): Weighed => {
    const w: Weighed = { bones: Uint16Array.from(level.bones), weights: level.weights.slice(), places: level.pos.slice() };
    SIDES.forEach((side, n) => {
      const k = cuts[side], own = sleeve(level, side);
      for (let v = 0; v < level.verts; v++) {
        if (level.part[v] === GLOVE[side]) {
          const [t, ahead, aside] = across(k, level.pos, v);
          const stouter = lerp(WRIST.by, 1, smoothstep(t, WRIST.all, WRIST.none)) - 1;
          if (stouter <= 0) continue;
          const el = k.axes.elements;
          for (let q = 0; q < 3; q++) w.places[3 * v + q] += stouter * (ahead * el[q] + aside * el[4 + q]);
          continue;
        }
        if (level.part[v] !== COAT || !own(v)) continue;
        const [t, ahead, aside] = across(k, level.pos, v);
        if (t <= CUT.seam) continue;
        const ring = ringAt(t), j = Math.min(RINGS - 2, Math.floor(ring));
        const way = ((Math.atan2(aside - read(k.middle.map((q) => q[1]), ring), ahead - read(k.middle.map((q) => q[0]), ring)) / (2 * Math.PI) + 1) % 1) * SECTORS;
        const s = Math.floor(way) % SECTORS, next = (s + 1) % SECTORS;
        const [downward, round] = [smoothstep(ring - j, 0, 1), smoothstep(way - Math.floor(way), 0, 1)]; // (each point lies as the cloth at the nearest node does: so the tube is round between them)
        const first = bones.length + n * SLEEVE_POINTS;
        const shares = [(1 - downward) * (1 - round), (1 - downward) * round, downward * (1 - round), downward * round];
        const at = [j * SECTORS + s, j * SECTORS + next, (j + 1) * SECTORS + s, (j + 1) * SECTORS + next];
        const order = [0, 1, 2, 3].sort((p, q) => shares[q] - shares[p]);
        let left = 255;
        order.forEach((o, q) => {
          w.bones[4 * v + q] = first + at[o];
          left -= w.weights[4 * v + q] = q === 3 ? left : Math.min(left, Math.round(shares[o] * 255));
        });
      }
    });
    return w;
  });
  const made: Sleeves = { cuts, lods };
  kept.set(model, made);
  return made;
}

/** The bones his sleeves add to the file's, by name: `sleeveR0_0` and on, ring by ring. */
export const sleeveNames = (): string[] => SIDES.flatMap((s) => Array.from({ length: SLEEVE_POINTS }, (_, i) => `sleeve${s}${Math.floor(i / SECTORS)}_${i % SECTORS}`));

interface OneSleeve {
  cut: Cut;
  cloth: SleeveCloth;
  frame: SleeveFrame;
  bones: THREE.Bone[];
  joints: { of: THREE.Object3D; inverse: THREE.Quaternion }[]; // the upper sleeve's (without the arm's roll), the arm's, the elbow's, the lower sleeve's (with half the wrist's turn)
  hand: THREE.Object3D;
  thumb: THREE.Object3D[];
  inward: number; // the side of the hand its palm is on, by its own x
}

/** His two sleeves: `step` a frame of their own time, `wait` while he is held in a blow, `drop` them to hang afresh, and `lay` their bones as he is drawn. */
export interface SleeveRig {
  bones: THREE.Bone[];
  inverseBind: THREE.Matrix4[];
  live: boolean;
  step(dt: number): void;
  wait(): void;
  drop(): void;
  /** A frame of their own at this moment, for one whose coat is not stirred (the tall man; who rides on a page): hung afresh after a leap in time or place. */
  follow(time: number, root: THREE.Object3D): void;
  lay(): void;
  /** Where the cloth of each is now, for the tests. */
  cloths: Record<Side, SleeveCloth>;
}

const turns = Array.from({ length: 4 }, () => new THREE.Quaternion());
const [turn, spare] = [new THREE.Quaternion(), new THREE.Quaternion()];
const [upper, fore] = [new THREE.Vector3(), new THREE.Vector3()];

/** `rest`: the rest of his coat above the belt, which goes with its sleeves. */
export function sleeveRig(model: CreatureModel, bone: (name: string) => THREE.Object3D, bind: (name: string) => THREE.Matrix4, gloves: () => void, rest: Pick<CoatTopRig, 'step' | 'wait' | 'drop'>): SleeveRig {
  const { cuts } = sleevesOf(model);
  const names = sleeveNames();
  const made = Object.fromEntries(SIDES.map((side, n): [Side, OneSleeve] => {
    const cut = cuts[side];
    const joint = (name: string): OneSleeve['joints'][number] => ({ of: bone(name + side), inverse: new THREE.Quaternion().setFromRotationMatrix(bind(name + side)).invert() });
    const bones = Array.from({ length: SLEEVE_POINTS }, (_, i) => {
      const made = new THREE.Bone();
      made.name = names[n * SLEEVE_POINTS + i];
      made.matrixAutoUpdate = made.matrixWorldAutoUpdate = false; // laid in the world
      return made;
    });
    return [side, {
      cut, bones, cloth: createSleeve(cut.along, cut.radius), hand: bone('hand' + side), thumb: [bone(`thumbBase${side}`), bone(`thumb${side}0`)], inward: side === 'R' ? 1 : -1,
      joints: [joint('upper'), joint('arm'), joint('elbow'), joint('forearm')],
      frame: { middle: new Float32Array(3 * RINGS), axes: new Float32Array(9 * RINGS), radius: cut.radius.slice(), size: 1, arm: new Float32Array(ARM_LENGTHS * LENGTH), crease: new Float32Array(6), below: cut.along.findIndex((t) => t > 0.3) },
    }];
  })) as Record<Side, OneSleeve>;

  /** Where an arm has its sleeve now: a ring's middle on the arm's line, rounded at the elbow, and turned as the arm there is. */
  function measure(o: OneSleeve): void {
    const { cut, frame, joints, hand } = o;
    joints.forEach((q, i) => q.of.getWorldQuaternion(turns[i]).multiply(q.inverse));
    const [shoulder, elbow, wrist] = [a.setFromMatrixPosition(joints[1].of.matrixWorld), c.setFromMatrixPosition(joints[2].of.matrixWorld), d.setFromMatrixPosition(hand.matrixWorld)];
    const size = (frame.size = shoulder.distanceTo(elbow) / 0.3);
    upper.subVectors(elbow, shoulder).normalize();
    fore.subVectors(wrist, elbow).normalize();
    for (let j = 0; j < RINGS; j++) {
      const t = cut.along[j], past = t - 0.3;
      const k = clamp(0.5 + past / (2 * CUT.bend), 0, 1);
      if (k <= 0) e.copy(elbow).addScaledVector(upper, past * size);
      else if (k >= 1) e.copy(elbow).addScaledVector(fore, past * size);
      else e.copy(elbow).addScaledVector(upper, -CUT.bend * size * (1 - k) ** 2).addScaledVector(fore, CUT.bend * size * k ** 2);
      e.toArray(frame.middle, 3 * j);
      frame.radius[j] = cut.radius[j] * size;
      turn.copy(turns[0]).slerp(turns[1], smoothstep(t, ...(CUT.rolls as [number, number])));
      if (k > 0) turn.slerp(spare.copy(turns[2]).slerp(turns[3], smoothstep(t, ...(CUT.turns as [number, number]))), k);
      m.makeRotationFromQuaternion(turn).multiply(cut.axes);
      for (let n = 0; n < 3; n++) for (let q = 0; q < 3; q++) frame.axes[9 * j + 3 * n + q] = m.elements[4 * n + q];
    }
    const { arm, crease } = frame;
    const length = (l: number, from: THREE.Vector3, r0: number, to: THREE.Vector3, r1: number): void => {
      from.toArray(arm, l * LENGTH);
      to.toArray(arm, l * LENGTH + 4);
      arm[l * LENGTH + 3] = r0 * size;
      arm[l * LENGTH + 7] = r1 * size;
    };
    length(0, shoulder, ARM.shoulder, elbow, ARM.elbow);
    length(1, elbow, ARM.elbow, wrist, ARM.wrist);
    HEEL.forEach((h, i) => length(2 + i, wrist, ARM.wrist, e.set(o.inward * h.at[0], h.at[1], h.at[2]).applyMatrix4(hand.matrixWorld), h.r));
    length(4, o.thumb[0].getWorldPosition(b), THUMB[0], o.thumb[1].getWorldPosition(e), THUMB[1]);
    elbow.toArray(crease);
    e.addVectors(upper, fore).normalize().toArray(crease, 3);
  }

  let followed = -Infinity;
  const stood = new THREE.Vector3(Infinity, 0, 0);

  const rig: SleeveRig = {
    bones: SIDES.flatMap((s) => made[s].bones),
    inverseBind: SIDES.flatMap((s) => made[s].cut.inverseRest),
    live: false,
    cloths: { R: made.R.cloth, L: made.L.cloth },
    step(dt) {
      gloves();
      for (const s of SIDES) {
        measure(made[s]);
        stepSleeve(made[s].cloth, made[s].frame, dt);
      }
      rest.step(dt);
      rig.live = true;
    },
    wait() {
      for (const s of SIDES) made[s].cloth.known = 0; // (how far he went meanwhile is not a jerk they feel)
      rest.wait();
    },
    drop() {
      gloves();
      for (const s of SIDES) {
        measure(made[s]);
        settleSleeve(made[s].cloth, made[s].frame);
      }
      rest.drop();
      rig.live = true;
    },
    follow(time, root) {
      const dt = time - followed;
      if (dt === 0) return;
      root.updateWorldMatrix(true, true);
      const leapt = stood.distanceToSquared(e.setFromMatrixPosition(root.matrixWorld)) > 2.25;
      stood.copy(e);
      followed = time;
      if (dt > 0 && dt <= 0.125 && !leapt) rig.step(dt);
      else rig.drop();
    },
    lay() {
      for (const s of SIDES) {
        const o = made[s];
        measure(o);
        if (rig.live) placeSleeve(o.cloth, o.frame);
        else settleSleeve(o.cloth, o.frame);
        const { axes, size } = o.frame;
        for (let j = 0; j < RINGS; j++) {
          m.makeBasis(x.fromArray(axes, 9 * j), y.fromArray(axes, 9 * j + 3), z.fromArray(axes, 9 * j + 6));
          turn.setFromRotationMatrix(m);
          for (let n = 0; n < SECTORS; n++) {
            const i = j * SECTORS + n, to = o.bones[i].matrixWorld;
            turns[0].setFromRotationMatrix(nodeFrame(o.cloth.now, j, n, to));
            spare.copy(turn).multiply(o.cut.turned[i]).rotateTowards(turns[0], j ? LEANS : 0); // (the seam lies as the shoulder it is sewn to does)
            to.compose(b.fromArray(o.cloth.now, 3 * i), spare, c.setScalar(size));
          }
        }
      }
    },
  };
  return rig;
}
