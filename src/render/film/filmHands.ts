/**
 * The hands of whoever is in a film (2026-12-25, asked for: "make sure everything is held correctly in their hands"). The investigator's hands have a joint for every
 * finger's bone but few faces; the world's people have fists, painted shut round what they carry in the world. No lens may come near either. Here all of them have the hand
 * that was made for the films (handModel.ts), worn on their wrists in their own skin's colour, and what they had there is not drawn. A hand's shape is given a finger at a time in degrees and is
 * eased into the next; what is held hangs from the point the shape holds it at. Render only.
 */

import * as THREE from 'three';
import { attachBones } from '../figureBones';
import { dropBound, dropPieces } from '../figureModels';
import type { FigureSkin } from '../figureSkin';
import { partMaterial, type Figure } from '../figures';
import type { Rgb } from '../palette';
import { finePicture } from './fine';
import { handBind, handGeometry, handModel } from './handModel';
import { paintedTone } from './redress';

export type Side = 'R' | 'L';
/** The knuckle, the middle joint and the last, degrees each is bent; and how far the finger leans toward the thumb. */
export type Finger = readonly [knuckle: number, middle: number, last: number, lean?: number];
export interface HandShape {
  fingers: readonly [index: Finger, middle: Finger, ring: Finger, little: Finger];
  /** Degrees from how it lies at rest: its root swung (behind the palm's face, or with a minus out before it), rolled about its own length and bent across the palm; and its own two joints. */
  thumb: readonly [swing: number, roll: number, bend: number, first: number, last: number];
}

export const SHAPES = {
  loose: { fingers: [[16, 26, 14], [22, 32, 18], [27, 36, 20], [31, 38, 22]], thumb: [8, 0, 14, 12, 16] }, // hanging, or in a lap
  open: { fingers: [[2, 6, 3, 4], [3, 7, 4], [5, 9, 5, -3], [8, 12, 6, -8]], thumb: [0, 0, -4, 2, 4] },
  flat: { fingers: [[-2, 9, 6, 5], [-1, 9, 6, 1], [1, 11, 7, -3], [4, 13, 8, -9]], thumb: [24, 0, 2, 4, 6] }, // laid on a table
  rests: { fingers: [[9, 20, 11, 3], [11, 23, 13], [13, 25, 14, -2], [15, 27, 15, -6]], thumb: [10, 0, 6, 8, 10] }, // lying on something, with nothing to do
  pen: { fingers: [[38.8, 60.9, -2.6, -5.3], [51.8, 40.1, 14.5, 9.6], [60.8, 66.1, 36.5], [64.8, 74.1, 42.5, -2]], thumb: [-15.2, 11.6, 21.1, 19.9, 11.4] }, // (found by search, 2026-12-26, as photographs of a hand that writes have it: `PEN` below)
  pinch: { fingers: [[69.8, 33.7, 3.9, -6], [66, 52, 26], [68, 60, 32], [70, 66, 36, -2]], thumb: [-34.3, 9.6, 31.7, 5.2, -15] }, // something small, between the same two
  paper: { fingers: [[69.8, 33.7, 3.9, -6], [35.4, 33.3, 16.6, -0.9], [31.4, 30.3, 16.6], [26.4, 27.3, 16.6, -2]], thumb: [-34.3, 9.6, 31.7, 5.2, -15] }, // a sheet by its edge: the thumb on its face, the first finger behind it, the others behind that (found the same way: `SHEET` below)
  cup: { fingers: [[14, 26, 16, 2], [16, 28, 18], [20, 30, 20, -2], [24, 32, 20, -6]], thumb: [-4, 0, 8, 10, 14] }, // something small lying in it
  bears: { fingers: [[43, 46.2, 28.2, 3.7], [43.8, 43.7, 26, 0.6], [41, 42.1, 26.7, -3.7], [35.7, 44.8, 27.8, -7.8]], thumb: [5, -36.9, -18, 33.4, 26] }, // the foot of a lantern standing in it: the fingers up behind, the thumb up its side (searched for, 2027-01-01, until the brass rested on it and it was through none of that)
  shut: { fingers: [[74, 82, 46], [76, 88, 50], [76, 90, 52], [74, 90, 52]], thumb: [-22, 0, 42, 38, 46] },
  ring: { fingers: [[58, 82, 44], [62, 84, 46], [64, 86, 48], [64, 86, 48]], thumb: [-26, 0, 26, 24, 26] }, // round a bail or a rail
  clasp: { fingers: [[30, 34, 20, 1], [32, 36, 22], [34, 38, 24, -1], [36, 40, 26, -3]], thumb: [-14, 0, 4, 10, 16] }, // another's hand
  point: { fingers: [[8, 10, 6], [62, 76, 40], [70, 84, 46], [72, 86, 46]], thumb: [-16, 0, 36, 34, 40] },
  grasp: { fingers: [[34, 44, 24, 3], [36, 46, 26], [38, 48, 28, -2], [42, 50, 28, -5]], thumb: [-18, 0, 8, 14, 20] }, // an arm of a chair, a blanket's edge
} as const satisfies Record<string, HandShape>;
export type ShapeName = keyof typeof SHAPES;

/**
 * Where a pen of 8 mm lies in a right hand shaped to hold one, in the wrist's frame: its nib, and the way from there up its shaft. Hand and pen
 * were searched for together until it lay between the balls of the thumb and the first finger, on the side of the middle one and over the web of
 * the thumb, and went through none of them.
 */
const PEN = { nib: new THREE.Vector3(0.1013, -0.12, 0.0098), up: new THREE.Vector3(-0.884, 0.3657, 0.2913).normalize() };
/** And how a sheet lies in one that holds it by an edge: the way out of its face, where the thumb is, and the way the thumb and the first finger point, into it. */
const SHEET = { face: new THREE.Vector3(-0.2254, 0.8936, 0.3883).normalize(), into: new THREE.Vector3(0.967, 0.1567, 0.2007).normalize() };

/** Which way a hand's palm looks and its fingers lie, to hold a sheet that looks along `face` with its thumb pointing along `into`: for `hold` (filmReach.ts). */
export function sheetHold(side: Side, face: THREE.Vector3, into: THREE.Vector3): { palm: THREE.Vector3; along: THREE.Vector3 } {
  const s = side === 'R' ? 1 : -1;
  const frame = (out: THREE.Vector3, way: THREE.Vector3): THREE.Matrix4 => {
    const z = out.clone().normalize();
    const x = way.clone().addScaledVector(z, -way.dot(z)).normalize();
    return new THREE.Matrix4().makeBasis(x, z.clone().cross(x), z);
  };
  const m = new THREE.Vector3(s, 1, 1);
  const turn = frame(face, into).multiply(frame(SHEET.face.clone().multiply(m), SHEET.into.clone().multiply(m)).invert());
  return { palm: new THREE.Vector3(s, 0, 0).transformDirection(turn), along: new THREE.Vector3(0, -1, 0).transformDirection(turn) };
}

const JOINTS = 16;
const FORE = 'fore';
const THUMB = 14; // the first of the thumb's own two joints, among the sixteen

const turnsOf = new Map<string, readonly THREE.Quaternion[]>();
/** A shape as the turns of a hand's sixteen joints. */
function turns(side: Side, name: ShapeName): readonly THREE.Quaternion[] {
  const key = side + name;
  let t = turnsOf.get(key);
  if (!t) {
    const { fingers, thumb } = SHAPES[name] as HandShape;
    const s = side === 'R' ? 1 : -1;
    const on = (x: number, y: number, z: number): THREE.Quaternion =>
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...([x, s * y, s * z].map(THREE.MathUtils.degToRad) as [number, number, number])));
    const { bones } = handModel('hand');
    /** How a joint of the thumb lies on the one before it at rest: a finger's lies straight on, and the thumb's do not. */
    const rest = (name: string): THREE.Quaternion => {
      const b = bones.find((x) => x.name === name)!;
      return new THREE.Quaternion().setFromRotationMatrix(handBind(bones[b.parent], side === 'L').invert().multiply(handBind(b, side === 'L')));
    };
    const [swing, roll, bend, first, last] = thumb;
    turnsOf.set(key, (t = [
      new THREE.Quaternion(),
      rest('thumbBase').multiply(on(swing, roll, bend)),
      ...fingers.flatMap(([a, b, c, lean = 0]) => [on(-lean, 0, a), on(0, 0, b), on(0, 0, c)]),
      rest('thumb0').multiply(on(0, 0, first)),
      rest('thumb1').multiply(on(0, 0, last)),
    ]));
  }
  return t;
}

export type Grip = 'pinch' | 'palm' | 'web' | 'nib' | 'hook';

export interface Hand {
  readonly side: Side;
  /** The wrist it is worn on. */
  readonly wrist: THREE.Object3D;
  /** The sixteen joints, from the palm. */
  readonly joints: readonly THREE.Object3D[];
  /** Its own skin. */
  readonly skin?: FigureSkin;
  /** The end of its forearm, which its wrist runs up into and a cuff is on. */
  readonly fore?: THREE.Object3D;
  /** From one shape toward another by `k`, each finger a little after the one before it. */
  shape(from: ShapeName, to?: ShapeName, k?: number): void;
  /** Bends the fingers a little more or less, degrees at the knuckle: a hand is never quite still. */
  stir(time: number, seed: number, much?: number): void;
  /** Bends one finger more (or, with a minus, lifts it), radians at the knuckle and half of that at the next joint: 0 the first, 3 the little one. */
  flex(finger: number, by: number): void;
  /** Where its shape holds things, in the wrist's own frame: between the thumb's tip and the first finger's, in the crook of the thumb, in the middle of the palm, in the crook of its fingers; `nib`: where a pen it holds writes. */
  at(where: Grip): THREE.Vector3;
  /** The way up the shaft of a pen it holds, in the same frame. */
  shaft(): THREE.Vector3;
  /** Places all over it as it is shaped, in the same frame, and half of what it is through at each, metres: what must not go into a thing it lies on. */
  places(): readonly (readonly [at: THREE.Vector3, thick: number])[];
}

type Tips = Record<'index' | 'middle' | 'thumb', THREE.Vector3>;
const tips = new Map<Side, Tips>();
/** The ball of a finger's end, in its last joint's own frame. */
function tipsOf(side: Side): Tips {
  let t = tips.get(side);
  if (!t) {
    const m = handModel('hand');
    const ball = (name: string): THREE.Vector3 => {
      const b = m.bones.findIndex((x) => x.name === name);
      const back = handBind(m.bones[b], false).invert();
      const [v, n, sum] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
      let [long, weight] = [0, 0];
      const mine: THREE.Vector3[] = [];
      for (let i = 0; i < m.pos.length / 3; i++) {
        let w = 0;
        for (let k = 0; k < 4; k++) if (m.joint[i * 4 + k] === b) w += m.weight[i * 4 + k];
        if (w < 160) continue;
        v.fromArray(m.pos, i * 3).applyMatrix4(back);
        long = Math.max(long, -v.y);
        if (n.fromArray(m.nrm, i * 3).transformDirection(back).x > 0.75) mine.push(v.clone());
      }
      for (const p of mine) {
        if (-p.y < 0.42 * long || -p.y > 0.86 * long) continue;
        sum.add(p);
        weight++;
      }
      sum.multiplyScalar(1 / Math.max(1, weight));
      return side === 'R' ? sum : sum.multiply(new THREE.Vector3(-1, 1, 1));
    };
    tips.set(side, (t = { index: ball('index2'), middle: ball('middle2'), thumb: ball('thumb1') }));
  }
  return t;
}

function handOf(side: Side, wrist: THREE.Object3D, joints: readonly THREE.Object3D[], shown: { now: THREE.Quaternion[] }, skin?: FigureSkin): Hand {
  const q = new THREE.Quaternion();
  const s = side === 'R' ? 1 : -1;
  const lay = (): void => joints.forEach((j, i) => j.quaternion.copy(shown.now[i]));
  const [a, b] = [new THREE.Matrix4(), new THREE.Matrix4()];
  /** A point of joint `i` in the wrist's frame, by the turns alone. */
  const from = (i: number, p: THREE.Vector3): THREE.Vector3 => {
    a.identity();
    for (let j: THREE.Object3D | null = joints[i]; j && j !== wrist; j = j.parent) {
      j.updateMatrix();
      a.premultiply(j.matrix);
    }
    return p.clone().applyMatrix4(b.copy(a));
  };
  return {
    side,
    wrist,
    joints,
    skin,
    shape(name, to = name, k = 0) {
      const [x, y] = [turns(side, name), turns(side, to)];
      shown.now.forEach((n, i) => {
        const finger = i < 2 || i >= THUMB ? 0 : Math.floor((i - 2) / 3);
        const late = Math.min(1, Math.max(0, k * 1.24 - 0.08 * finger));
        n.copy(x[i]).slerp(y[i], k >= 1 ? 1 : late * late * (3 - 2 * late));
      });
      lay();
    },
    stir(time, seed, much = 1) {
      for (let i = 2; i < THUMB; i++) {
        const finger = Math.floor((i - 2) / 3);
        const wave = Math.sin(time * 0.9 + seed * 5.1 - finger * 0.45) + 0.6 * Math.sin(time * 2.3 + seed * 2.7 + finger * 1.3) * Math.sin(time * 0.31 + seed);
        shown.now[i].multiply(q.setFromAxisAngle(Z, s * 0.032 * much * wave));
      }
      lay();
    },
    flex(finger, by) {
      for (const [joint, share] of [[2, 1], [3, 0.5]] as const) shown.now[joint + finger * 3].multiply(q.setFromAxisAngle(Z, s * by * share));
      lay();
    },
    at(where) {
      const t = tipsOf(side);
      if (where === 'nib') return PEN.nib.clone().multiply(new THREE.Vector3(s, 1, 1)).multiplyScalar(skin?.root.scale.x ?? 1);
      if (where === 'pinch') return from(4, t.index).lerp(from(THUMB + 1, t.thumb), 0.5);
      if (where === 'hook') return from(5, ORIGIN).add(from(6, ORIGIN)).add(from(7, ORIGIN)).add(from(7, t.middle)).multiplyScalar(0.25);
      if (where === 'web') return from(2, ORIGIN).lerp(from(THUMB, ORIGIN), 0.34);
      return from(5, ORIGIN).multiplyScalar(0.72).add(new THREE.Vector3(s * 0.03, 0, 0));
    },
    shaft: () => PEN.up.clone().multiply(new THREE.Vector3(s, 1, 1)),
    places() {
      const size = skin?.root.scale.x ?? 1;
      const all: [THREE.Vector3, number][] = [[new THREE.Vector3(0, -0.035, 0), 0.016 * size]];
      joints.forEach((_, i) => {
        const [knuckle, end] = [i >= 2 && i < THUMB && (i - 2) % 3 === 0, i === THUMB + 1 || (i < THUMB && i > 1 && (i - 2) % 3 === 2)];
        if (i > 0) all.push([from(i, ORIGIN), (i === 1 ? 0.016 : knuckle ? 0.0125 : 0.0095) * size]);
        if (end) all.push([from(i, TIP), 0.0075 * size]);
      });
      return all;
    },
  };
}
const Z = new THREE.Vector3(0, 0, 1);
const ORIGIN = new THREE.Vector3();
const TIP = new THREE.Vector3(0, -0.017, 0); // a finger's end, from its last joint
const blankTurns = (): { now: THREE.Quaternion[] } => ({ now: Array.from({ length: JOINTS }, () => new THREE.Quaternion()) });

const FIST = /^(palm|thumb|index|middle|ring|little)/;
const SIZE = { own: 1, other: 0.95 }; // the investigator's, and anybody else's, of the hand as it was made
const pages = new Map<string, THREE.Texture>();

/** One of the hand's two pages. */
function page(name: string): THREE.Texture {
  let t = pages.get(name);
  if (!t) {
    t = finePicture(name, [0.5, 0.5, 0.5]);
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    pages.set(name, t);
  }
  return t;
}

/** Takes somebody's own fists off them, and gives the colour those were painted. */
export function handless(f: Figure): Rgb {
  const theirs = paintedTone(f.skin!, FIST);
  if (f.character === 'player') dropPieces(f, (name) => FIST.test(name), 0.35); // (his gloves are pieces of their own)
  else dropBound(f, (name) => FIST.test(name) || /^hand/.test(name), 0.35, true); // (and whatever joined them to the sleeve: a cuff goes there, cuffs.ts)
  return theirs;
}

/** The hand (handModel.ts) on both of someone's wrists, in the colour `theirs` were. */
export function handsOf(f: Figure, theirs: Rgb): Record<Side, Hand> {
  const kind = f.character === 'player' ? 'glove' : 'hand';
  const m = handModel(kind);
  const tint = theirs.map((x, k) => Math.min(1.5, Math.max(0.4, x / m.tone[k]))) as [number, number, number];
  const hand = (side: Side): Hand => {
    const left = side === 'L';
    const wrist = left ? f.handL : f.handR;
    const root = new THREE.Group();
    root.scale.setScalar(f.character === 'player' ? SIZE.own : SIZE.other);
    wrist.add(root);
    const bind = m.bones.map((b) => handBind(b, left));
    const bones: THREE.Object3D[] = m.bones.map(() => new THREE.Bone());
    root.add(bones[0]);
    m.bones.forEach((b, i) => {
      if (b.parent < 0) return void (b.name === FORE && wrist.parent!.add(bones[i]));
      bones[i].position.setFromMatrixPosition(bind[i]).applyMatrix4(bind[b.parent].clone().invert());
      bones[b.parent].add(bones[i]);
    });
    const material = partMaterial(f, 'cloth', 0, true);
    material.uniforms.uMap.value = page(kind);
    material.uniforms.uMap2.value = page(`${kind}.form`);
    material.uniforms.uUvScale.value.set(1, 1);
    material.defines.FITTED_FIGURE = material.defines.FIGURE_BIND = material.defines.FIGURE_FORM = material.defines.FINE_PAGE = '';
    if (left) material.defines.FORM_MIRRORED = '';
    const mesh: FigureSkin['mesh'] = new THREE.Mesh(handGeometry(m, left, tint), material);
    root.add(mesh);
    const worn: FigureSkin = { root, names: m.bones.map((b) => b.name + side), bones, inverseBind: bind.map((b) => b.clone().invert()), blends: [], parts: [], own: new Uint8Array(m.pos.length / 3), mesh, fitted: true };
    mesh.skin = worn;
    const fore = bones[m.bones.findIndex((b) => b.name === FORE)]; // it does not bend with the hand, and turns with it about its own length
    fore.position.copy(wrist.position);
    fore.scale.copy(root.scale);
    fore.updateMatrixWorld = () => {
      fore.quaternion.set(0, wrist.quaternion.y, 0, wrist.quaternion.w).normalize();
      THREE.Object3D.prototype.updateMatrixWorld.call(fore, true);
    };
    attachBones(worn);
    return { ...handOf(side, wrist, bones.slice(1, 1 + JOINTS), blankTurns(), worn), fore };
  };
  const hands = { R: hand('R'), L: hand('L') };
  for (const h of [hands.R, hands.L]) h.shape('loose');
  return hands;
}
