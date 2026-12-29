/**
 * What grows out of the investigator as he goes the Tall Man's way (docs/OUTSIDENESS.md 7.1): limbs that come out of his clothes where the
 * clothes are open, on his left, the side he does not see. They are Wilbur Whateley's own (render/growthLimbs.ts), drawn by the creatures'
 * batch, and nothing of his own body, his skin or his clips is touched by them: each frame, once he is posed and his coat hung, `follow`
 * reads where his joints and his cloth are, lays the first joints of each limb inside the sleeve, the collar or the skirt it leaves by, and
 * lets the rest of it live (render/growthMotion.ts).
 * That is what makes it come out of him. No root is ever laid on a flat of cloth: it lies behind the cloth, thinner there, on the very
 * nodes and joints that carry the cloth, and is first seen at an edge. So it can neither slide on him nor stand off him.
 * (2026-12-28: the trial of that, with three limbs; nothing in the game draws it yet.)
 */

import * as THREE from 'three';
import type { Figure } from './figures';
import type { FigureSkin } from './figureSkin';
import { cutLimbs, type CutLimb, type LimbCut } from './growthLimbs';
import { createLimb, stepLimb, type LimbFrame, type LimbNature, type LimbState } from './growthMotion';
import { createModelBatch, type ModelBatch } from './models/modelBatch';
import type { CreatureModel } from './models/modelFormat';
import { loadCreatureModels, loadedModel } from './models/modelLoad';
import { createScratch, skinTexels } from './models/modelPose';
import { turnFrame } from './models/modelRisen';
import { MODELS } from './models/modelSwitch';
import { SKIN_HEADER } from './shaders/skin';

/** Whose limbs they are. */
const DONOR = 'wilbur_whateley';

/** The openings of his clothes a limb may come out of. */
export type Opening = 'cuffL' | 'hemL' | 'collarL';

export interface GrownLimb {
  opening: Opening;
  cut: LimbCut;
  nature: LimbNature;
  /** Its thickness inside the cloth and in the opening, of its own, and how many joints past it have swelled out again. */
  neck: readonly [inside: number, opening: number, past: number];
  /** What of him it lies against: `BODIES` by name. */
  against: readonly BodyName[];
}

type BodyName = 'thighR' | 'thighL' | 'shinR' | 'shinL' | 'back' | 'shoulders' | 'armL' | 'foreL' | 'handL' | 'lantern';

/** The three of the trial, in the order they come. */
export const GROWN: readonly GrownLimb[] = [
  {
    opening: 'cuffL',
    cut: { chain: 2, from: 0.42, long: 0.76, girth: [1.9, 0.9] },
    nature: { hidden: 3, fall: 0.45, curl: 4.2, late: 2, sway: 0.4, wave: 0.4, pace: 0.23, wag: 0.36, firm: 125, phase: 0.13 },
    neck: [0.6, 0.66, 3],
    against: ['thighL', 'shinL', 'handL', 'lantern'],
  },
  {
    opening: 'hemL',
    cut: { chain: 5, from: 0.2, long: 1.2, girth: [1.6, 0.85] },
    nature: { hidden: 3, fall: 0.4, curl: 4, late: 1.5, sway: 0.35, wave: 0.36, pace: 0.15, wag: 0.42, firm: 84, phase: 0.57 },
    neck: [0.4, 0.8, 2],
    against: ['shinL', 'shinR'],
  },
  {
    opening: 'collarL',
    cut: { chain: 7, from: 0.25, long: 1.15, girth: [1.55, 0.75] },
    nature: { hidden: 2, fall: 0.5, curl: 4.2, late: 2.2, sway: 0.45, wave: 0.4, pace: 0.19, wag: 0.4, firm: 108, phase: 0.81 },
    neck: [0.4, 0.45, 4],
    against: ['back', 'shoulders', 'armL', 'foreL', 'lantern'],
  },
];

/** What is asked of them this frame, beyond where he is. */
export interface GrowthState {
  haste: number; // 0..1, how hard he is going: a run, a dodge
  tense: number; // 0..1, held still and close: before a blow, in the light
}

export interface Growth {
  /** How many of them have come. */
  many: number;
  visible: boolean;
  /** Lays them for `f` as he stands posed, his coat hung: after everything that moves him in the frame, before it is drawn. */
  follow(f: Figure, s: GrowthState, dt: number): void;
  /** Where the end of limb `n` is, in the world. */
  tip(n: number, out: THREE.Vector3): THREE.Vector3;
  /** For the measure of it (tests, tools): each limb's joints, in the world, and which of them stands in the opening. */
  lie(n: number): { joints: Float32Array; hidden: number; radius: readonly number[] };
  readonly triangles: number;
  dispose(): void;
}

const [a, b, c, d] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
const [m, twist] = [new THREE.Matrix4(), new THREE.Matrix4()];
const Y = new THREE.Vector3(0, 1, 0);

/** A leg's, an arm's or his back's place, as a body a limb lies against: two ends and a radius at each. */
const BODIES: Readonly<Record<BodyName, (f: Figure, out: Float32Array, o: number) => void>> = {
  thighR: (f, out, o) => bone(f.legR, f.kneeR, 0.09, 0.07, out, o),
  thighL: (f, out, o) => bone(f.legL, f.kneeL, 0.09, 0.07, out, o),
  shinR: (f, out, o) => bone(f.kneeR, f.footR, 0.07, 0.06, out, o),
  shinL: (f, out, o) => bone(f.kneeL, f.footL, 0.07, 0.06, out, o),
  back: (f, out, o) => span(f.torso, [0.02, 0.0, 0.0], f.chest ?? f.torso, [0.03, 0.12, 0.0], 0.125, 0.125, out, o),
  shoulders: (f, out, o) => span(f.chest ?? f.torso, [-0.12, 0.15, -0.02], f.chest ?? f.torso, [0.15, 0.17, -0.015], 0.1, 0.075, out, o),
  armL: (f, out, o) => bone(f.armL, f.elbowL, 0.075, 0.06, out, o),
  foreL: (f, out, o) => bone(f.elbowL, f.handL, 0.06, 0.055, out, o),
  handL: (f, out, o) => span(f.handL, [0, 0, 0], f.handL, [0, -0.13, 0.01], 0.035, 0.045, out, o),
  lantern: (f, out, o) => {
    const [top, flame] = [f.lantern ?? f.body, f.flame ?? f.lantern ?? f.body];
    a.setFromMatrixPosition(top.matrixWorld).toArray(out, o);
    out[o + 3] = 0.02;
    b.setFromMatrixPosition(flame.matrixWorld).toArray(out, o + 4);
    out[o + 7] = 0.12; // (its cage, and as near as anything of theirs cares to come to the light)
  },
};

function bone(from: THREE.Object3D, to: THREE.Object3D, r0: number, r1: number, out: Float32Array, o: number): void {
  a.setFromMatrixPosition(from.matrixWorld).toArray(out, o);
  b.setFromMatrixPosition(to.matrixWorld).toArray(out, o + 4);
  out[o + 3] = r0;
  out[o + 7] = r1;
}

function span(from: THREE.Object3D, p: readonly [number, number, number], to: THREE.Object3D, q: readonly [number, number, number], r0: number, r1: number, out: Float32Array, o: number): void {
  a.set(...p).applyMatrix4(from.matrixWorld).toArray(out, o);
  b.set(...q).applyMatrix4(to.matrixWorld).toArray(out, o + 4);
  out[o + 3] = r0;
  out[o + 7] = r1;
}

/** A limb as it is this frame, and what the opening it leaves by has to say of it. */
interface Living {
  of: GrownLimb;
  cut: CutLimb;
  state: LimbState;
  frame: LimbFrame;
  sewn?: Stitch[]; // for one that hangs in the coat: where its hidden joints are on the cloth
  back: Float32Array; // which side of it is its back, where it begins: carried down it without a twist
}

/** The forearm's own frame as his sleeve is carried by it: his elbow's, with half of what his wrist is turned (playerHands.ts `sleeve`). */
function sleeveOf(f: Figure, out: THREE.Matrix4): THREE.Matrix4 {
  const q = f.handL.quaternion;
  const w = Math.hypot(q.y, q.w) || 1;
  let turn = 2 * Math.atan2(q.y / w, q.w / w);
  if (turn > Math.PI) turn -= 2 * Math.PI;
  if (turn < -Math.PI) turn += 2 * Math.PI;
  return out.multiplyMatrices(f.elbowL.matrixWorld, twist.makeRotationAxis(Y, turn / 2));
}

/** Where the cuff stands open: before the wrist, where the sleeve is a hand's breadth wider than the arm in it. In the sleeve's frame, metres. */
const CUFF = { deep: [0, -0.13, 0.042], mouth: [0, -0.272, 0.06], out: [0.12, -0.93, 0.35] } as const;
/** Below his left ear, where the collar stands four centimetres off the neck, and over its edge. In the frame of his ribs. */
const COLLAR = { deep: [0.05, 0.33, 0], mouth: [0.077, 0.462, -0.002], out: [0.66, 0.72, -0.25] } as const;
/** Where round his left skirt it hangs (radians from behind him to his left), how far in from the cloth its side is, and how far above the edge its last hidden joint. Metres. */
export const HEM = { angle: 0.55, off: 0.012, short: 0.02 } as const;
/** The middle of his skirts, front to back, as he stands in the bind. */
const HIPS = 0.025;

/** A place behind a point of his coat, kept as that point is: by each bone that carries it, where it is in that bone's own frame. `on`: the point of the cloth itself. */
export interface Stitch { bones: { of: THREE.Object3D; share: number; at: THREE.Vector3; on: THREE.Vector3 }[] }

/**
 * Places down the inside of his left skirt, `up` metres above its edge and `deep` behind the cloth: each hangs on the bones of the point of the
 * coat it lies behind, in that point's own shares, so it goes wherever that point of the cloth goes. (The coat's nodes alone are not enough:
 * the cloth between them folds, and a limb laid by the nodes' own faces slid seven centimetres along it in a turn.)
 */
export function sewn(skin: FigureSkin, angle: number, up: readonly number[], deep: readonly number[]): Stitch[] {
  const g = skin.mesh.geometry;
  const [pos, index, weight] = ['position', 'aSkinIndex', 'aSkinWeight'].map((key) => g.attributes[key] as THREE.BufferAttribute);
  const cloth: number[] = [];
  let edge = Infinity;
  for (let v = 0; v < pos.count; v++) {
    if (!skin.names[index.getX(v)].startsWith('coatL')) continue;
    if (Math.abs(Math.atan2(pos.getX(v), HIPS - pos.getZ(v)) - angle) > 0.5) continue;
    cloth.push(v);
    edge = Math.min(edge, pos.getY(v));
  }
  const [x, z] = [Math.sin(angle), -Math.cos(angle)];
  return up.map((rise, i) => {
    let [best, least] = [cloth[0], Infinity];
    for (const v of cloth) {
      const [px, pz] = [pos.getX(v), pos.getZ(v) - HIPS];
      const far = Math.hypot(px * z - pz * x, pos.getY(v) - edge - rise) - 0.2 * (px * x + pz * z); // (of the coat's two faces, the outer)
      if (far < least) [best, least] = [v, far];
    }
    const out = Math.hypot(pos.getX(best), pos.getZ(best) - HIPS);
    const on = new THREE.Vector3(x * out, edge + rise, z * out + HIPS);
    const at = new THREE.Vector3(x * (out - deep[i]), edge + rise, z * (out - deep[i]) + HIPS);
    const bones: Stitch['bones'] = [];
    for (let k = 0; k < 4; k++) {
      const share = weight.getComponent(best, k);
      if (!share) continue;
      const bone = index.getComponent(best, k);
      bones.push({ of: skin.bones[bone], share, at: at.clone().applyMatrix4(skin.inverseBind[bone]), on: on.clone().applyMatrix4(skin.inverseBind[bone]) });
    }
    return { bones };
  });
}

/** Where a stitch is now, in the world; or the point of the cloth before it. */
export function carried(stitch: Stitch, into: THREE.Vector3, cloth = false): THREE.Vector3 {
  into.set(0, 0, 0);
  for (const { of, share, at, on } of stitch.bones) into.addScaledVector(d.copy(cloth ? on : at).applyMatrix4(of.matrixWorld), share);
  return into;
}

const OPENINGS: Readonly<Record<Opening, (f: Figure, l: Living) => boolean>> = {
  cuffL(f, l) {
    sleeveOf(f, m);
    straight(l, m, CUFF.deep, CUFF.mouth, CUFF.out);
    m.extractBasis(a, b, c);
    a.toArray(l.back);
    // it hangs from his hand and away from the lantern, and turns its end outward
    out(f, 0.35, -1, 0.05 - 0.6 * l.frame.haste, l.frame.hang);
    out(f, 0.9, 0.35, 0.25, l.frame.toward);
    return true;
  },
  collarL(f, l) {
    const ribs = (f.chest ?? f.torso).matrixWorld;
    straight(l, ribs, COLLAR.deep, COLLAR.mouth, COLLAR.out);
    c.setFromMatrixColumn(ribs, 0).toArray(l.back);
    out(f, 0.22, -1, -0.16 - 0.9 * l.frame.haste, l.frame.hang);
    out(f, 0.75, 0.3, -0.7, l.frame.toward);
    return true;
  },
  hemL(f, l) {
    const coat = f.skin?.coat;
    if (!coat?.live) return false;
    f.skin!.grip?.(); // (the coat's bones are laid from its nodes only as he is drawn, and that comes after this)
    const { path } = l.frame;
    const { hidden } = l.of.nature;
    l.sewn ??= sewn(f.skin!, HEM.angle, Array.from({ length: hidden + 1 }, (_, i) => HEM.short + (hidden - i) * l.cut.step), l.cut.radius.map((r, i) => HEM.off + r * neckAt(l.of, i)));
    l.sewn.forEach((stitch, i) => carried(stitch, a).toArray(path, i * 3));
    carried(l.sewn[hidden], a, true).sub(b.fromArray(path, hidden * 3)).toArray(l.back);
    out(f, 0.42, -0.8, -0.4 - 0.6 * l.frame.haste, l.frame.hang);
    // (as the skirt lies there, but not wholly: a skirt is thrown about by his knees, and what hangs in it is heavier than it is)
    a.fromArray(path, hidden * 3).sub(b.fromArray(path, hidden * 3 - 3)).normalize().add(b.fromArray(l.frame.hang)).normalize().toArray(l.frame.out);
    out(f, 0.8, 0.6, -0.35, l.frame.toward);
    return true;
  },
};

/** A path straight through an opening, in the frame `of`: from `deep` on, its last joint in the `mouth`. */
function straight(l: Living, of: THREE.Matrix4, deep: readonly [number, number, number], mouth: readonly [number, number, number], way: readonly [number, number, number]): void {
  const { hidden } = l.of.nature;
  a.set(...mouth).applyMatrix4(of);
  b.set(...deep).applyMatrix4(of).sub(a).normalize();
  for (let i = 0; i <= hidden; i++) c.copy(a).addScaledVector(b, (hidden - i) * l.cut.step).toArray(l.frame.path, i * 3);
  a.set(...way).transformDirection(of).toArray(l.frame.out);
}

/** A way given by his left, up, and his front, into the world. */
function out(f: Figure, left: number, up: number, front: number, into: Float32Array): void {
  const w = f.root.matrixWorld.elements;
  const flat = Math.hypot(w[8], w[10]) || 1;
  const [x, z] = [w[8] / flat, w[10] / flat]; // his front, level
  a.set(left * z + front * x, up, -left * x + front * z).normalize().toArray(into);
}

/** How thick a limb is about joint `i`, of its own thickness: drawn in where the cloth has it. */
function neckAt(of: GrownLimb, i: number): number {
  const [inside, opening, past] = of.neck;
  const { hidden } = of.nature;
  if (i < hidden) return inside;
  const k = Math.min(1, (i - hidden) / past);
  return opening + (1 - opening) * k * k * (3 - 2 * k);
}

/** How much of the page's own green they keep: the tale's are "greenish-grey". Its lights and darks are left as they are. */
const GREY = 0.5;
/** Its thickness runs down it in slow swellings, as his own did ("as if from some circulatory cause"). */
const PULSE = { deep: 0.05, hertz: 0.6, waves: 1.3 } as const;

/** How much of its length it draws in when he goes hard, and when it is held close; and how quickly (1/s). */
const DRAWN = { haste: 0.38, tense: 0.25, quick: 5 } as const;

type V3 = [number, number, number];
const REST_WAY: V3 = [0, -1, 0];
const REST_BACK: V3 = [0, 0, 1];

/** The limbs, in `scene`; null where the creatures' models are not drawn or his could not be read. */
export async function createGrowth(scene: THREE.Scene): Promise<Growth | null> {
  if (!MODELS.on) return null;
  if (!loadedModel(DONOR)) await loadCreatureModels([DONOR]);
  const donor = loadedModel(DONOR);
  return donor ? growthOf(scene, donor) : null;
}

/** ...of a donor that is at hand; `grown`: which limbs, and out of where. */
export function growthOf(scene: THREE.Scene, donor: CreatureModel, grown: readonly GrownLimb[] = GROWN): Growth {
  const { model, limbs } = cutLimbs(donor, grown.map((g) => g.cut));
  const batch: ModelBatch = createModelBatch(scene, model, 'base', 1, MODELS.filter);
  const scratch = createScratch(model.bones.length);
  for (let i = 3; i < scratch.wq.length; i += 4) scratch.wq[i] = 1;
  const living = grown.map((of, k): Living => ({
    of, cut: limbs[k], state: createLimb(limbs[k].joints, of.nature.hidden), back: new Float32Array(3),
    frame: { path: new Float32Array((of.nature.hidden + 1) * 3), out: new Float32Array(3), hang: new Float32Array(3), toward: new Float32Array(3), bodies: new Float32Array(of.against.length * 8), floor: 0, haste: 0, tense: 0, long: 1, quick: 1 },
  }));
  let clock = 0;
  const [way, back, at]: [V3, V3, V3] = [[0, -1, 0], [0, 0, 1], [0, 0, 0]];

  /** Its joints as they lie into the bones that carry its flesh: each turned to the next, its back carried down it with the least turn. */
  function lay(l: Living): void {
    const { p } = l.state;
    const { first, joints, step } = l.cut;
    back[0] = l.back[0]; back[1] = l.back[1]; back[2] = l.back[2];
    for (let i = 0; i < joints; i++) {
      const o = i * 3;
      const [x, y, z] = [p[o + 3] - p[o], p[o + 4] - p[o + 1], p[o + 5] - p[o + 2]];
      const long = Math.sqrt(x * x + y * y + z * z) || 1e-6;
      way[0] = x / long; way[1] = y / long; way[2] = z / long;
      const along = back[0] * way[0] + back[1] * way[1] + back[2] * way[2];
      back[0] -= way[0] * along; back[1] -= way[1] * along; back[2] -= way[2] * along;
      const n = Math.sqrt(back[0] * back[0] + back[1] * back[1] + back[2] * back[2]) || 1;
      back[0] /= n; back[1] /= n; back[2] /= n;
      const bone = first + i;
      turnFrame(REST_WAY, REST_BACK, way, back, scratch.wq, bone * 4);
      at[0] = p[o]; at[1] = p[o + 1]; at[2] = p[o + 2];
      scratch.wp.set(at, bone * 3);
      const thick = neckAt(l.of, i) * (1 + PULSE.deep * Math.sin(2 * Math.PI * (clock * PULSE.hertz - (PULSE.waves * i) / joints)));
      const drawn = long / step;
      scratch.ws[bone * 3] = scratch.ws[bone * 3 + 2] = thick * (i > l.of.nature.hidden ? Math.min(1.35, 1 / Math.sqrt(Math.max(0.1, drawn))) : 1); // (what it loses in length it has in girth)
      scratch.ws[bone * 3 + 1] = drawn;
    }
  }

  const growth: Growth = {
    many: grown.length,
    visible: true,
    follow(f, s, dt) {
      batch.begin();
      const many = growth.visible ? Math.min(growth.many, living.length) : 0;
      if (!many) return void batch.finish();
      clock += dt;
      const { x, y, z } = a.setFromMatrixPosition(f.root.matrixWorld);
      const place = { x, y, z, yaw: 0, scale: 1 };
      const row = batch.put(0);
      const o = row * batch.stride;
      batch.rows.fill(0, o, o + SKIN_HEADER * 4);
      batch.rows[o + 4] = 1; // (no realm's colour is laid over it, as none is over him...)
      batch.rows[o + 6] = GREY; // (...but "greenish-grey" beside his coat, where a body all of that green is a green one)
      batch.rows[o + 8] = 1.8;
      batch.rows[o + 9] = batch.rows[o + 13] = y;
      batch.rows[o + 12] = x;
      batch.rows[o + 14] = z;
      living.forEach((l, k) => {
        const shown = k < many && OPENINGS[l.of.opening](f, l);
        batch.rows[o + 16 + k] = shown ? 0 : k + 1; // (one that has not come is drawn to a point: shaders/skin.ts SKIN_PARTS)
        if (!shown) return void (l.state.live = false);
        l.of.against.forEach((name, i) => BODIES[name](f, l.frame.bodies, i * 8));
        l.frame.floor = y;
        l.frame.haste = s.haste;
        l.frame.tense = s.tense;
        l.frame.long += (1 - DRAWN.haste * s.haste - DRAWN.tense * s.tense - l.frame.long) * Math.min(1, DRAWN.quick * dt);
        stepLimb(l.state, l.of.nature, l.frame, l.cut.step, l.cut.radius, dt);
        lay(l);
      });
      skinTexels(model, scratch, place, batch.rows, o + SKIN_HEADER * 4);
      batch.finish();
    },
    tip: (n, into) => into.fromArray(living[n].state.p, living[n].cut.joints * 3),
    lie: (n) => ({ joints: living[n].state.p, hidden: living[n].of.nature.hidden, radius: living[n].cut.radius }),
    get triangles() { return batch.triangles; },
    dispose() {
      growth.visible = false;
      batch.begin();
      batch.finish();
    },
  };
  return growth;
}
