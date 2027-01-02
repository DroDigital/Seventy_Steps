/**
 * What the Major has about him (render/personActs/clapham_lee.ts; docs/those_who_wait/clapham_lee.md): his black case, and how it hangs from a hand with all that is in it; the
 * ammunition box he sits down on; the sheet of paper for Mrs. Hill, and a candle's end; the coat that is put round him. Metres. Render only.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { hash2 } from '../../core/rng';
import { part, shade, type Figure } from '../figures';
import { box, tint } from '../meshKit';
import { BASE, mixRgb, type Rgb } from '../palette';
import { thing } from '../personThings';
import { clamp, Follower, mix, V } from './limbs';

/** From the middle of its handle: down to its lid and its foot, half as broad and half as deep; where its catch is, and the corner that was struck in (tools/people/thing.py `case`). */
export const CASE = { lid: 0.051, foot: 0.366, half: 0.17, deep: 0.165, catch: V(0, -0.15, 0.17), dent: V(0.15, -0.335, 0.135) } as const;
/** The upturned box: how high, half as broad, half as deep. */
export const CRATE = { high: 0.41, half: 0.2, deep: 0.16 } as const;

const joined = (all: readonly THREE.BufferGeometry[]): THREE.BufferGeometry => mergeGeometries(all.map((g) => (g.index ? g.toNonIndexed() : g)));

/** The case as it was before it had a model: shown where its file is not. */
function builtCase(): (readonly [THREE.BufferGeometry, 'cloth'])[] {
  const [black, brass] = [shade(BASE.charcoal, 0.55), mixRgb(BASE.rust, BASE.bone, 0.5)];
  const tall = CASE.foot - CASE.lid;
  const handle = tint(new THREE.TorusGeometry(0.06, 0.011, 5, 10, Math.PI).translate(0, -CASE.lid + 0.002, 0), black);
  const all = [box(CASE.half * 2, tall, CASE.deep * 2, 0, -CASE.foot + tall / 2, 0, black), box(CASE.half * 2 + 0.01, 0.012, CASE.deep * 2 + 0.01, 0, -CASE.lid - 0.07, 0, shade(black, 1.5)), box(0.05, 0.07, 0.014, 0, CASE.catch.y, CASE.deep + 0.005, brass), handle];
  return [[joined(all), 'cloth']];
}

/** The case, as it is and as it swings: whoever holds it says where its handle is and which way it lies, and it hangs from there, a moment late. */
export class BlackCase {
  readonly object: THREE.Object3D;
  private readonly late = [new Follower(0.95, 0.3), new Follower(0.88, 0.3)] as const;
  private readonly turn = new Follower(1.5, 0.55, true);

  constructor(f: Figure) {
    this.object = thing(f, f.root, 'black_case', builtCase);
    this.object.scale.setScalar(1 / f.root.scale.y);
  }

  /** `yaw`: the way its catch looks, radians to the figure's left; `free`: 0 to 1, how freely it hangs (not at all where it stands on somebody's knees). */
  hang(at: THREE.Vector3, yaw: number, dt: number, free = 1): void {
    const [dx, dz] = [this.late[0].step(at.x, dt) - at.x, this.late[1].step(at.z, dt) - at.z];
    const [aside, along] = [clamp(dx * 2.2, -0.22, 0.22) * free, clamp(dz * 2.2, -0.22, 0.22) * free];
    const way = mix(yaw, this.turn.step(yaw, dt), free);
    this.object.position.copy(at);
    // what is below is left behind by what is above: about the world's axes, and then its own way
    this.object.quaternion.setFromEuler(new THREE.Euler(-along, 0, aside)).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), way));
  }

  /** A point of it in the figure's frame, as it hangs now. */
  point(p: THREE.Vector3): THREE.Vector3 {
    return p.clone().multiplyScalar(this.object.scale.y).applyQuaternion(this.object.quaternion).add(this.object.position);
  }
  /** A direction of it likewise. */
  way(p: THREE.Vector3): THREE.Vector3 {
    return p.clone().applyQuaternion(this.object.quaternion);
  }
}

/** A box for rifle ammunition, set on its end: boards, two battens, a loop of rope at either side. Its foot at 0. */
export function crateForm(): THREE.BufferGeometry {
  const wood = (i: number): Rgb => shade(mixRgb([0.5, 0.42, 0.29], BASE.charcoal, 0.35), 0.8 + 0.3 * hash2(915, i, 2));
  const [h, x, z] = [CRATE.high, CRATE.half, CRATE.deep];
  const all: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 4; i++) {
    const at = -x + (x / 2) * (i + 0.5);
    for (const s of [-1, 1]) all.push(box(x / 2 - 0.006, h - 0.02, 0.018, at, (h - 0.02) / 2, s * z, wood(i * 2 + (s + 3) / 2)));
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) all.push(box(0.018, h - 0.02, (2 * z) / 3 - 0.006, s * x, (h - 0.02) / 2, -z + ((2 * z) / 3) * (i + 0.5), wood(20 + i * 2 + s)));
    for (const y of [0.07, h - 0.085]) all.push(box(2 * x + 0.05, 0.05, 0.02, 0, y, s * (z + 0.017), wood(30 + s + Math.round(y * 10))));
    all.push(tint(new THREE.TorusGeometry(0.045, 0.009, 5, 9, Math.PI).rotateZ(Math.PI).rotateY(Math.PI / 2).translate(s * (x + 0.02), h * 0.62, 0), mixRgb(BASE.bone, BASE.charcoal, 0.55)));
  }
  for (let i = 0; i < 3; i++) all.push(box(2 * x + 0.03, 0.022, (2 * z + 0.03) / 3 - 0.006, 0, h - 0.011, -z - 0.015 + ((2 * z + 0.03) / 3) * (i + 0.5), wood(40 + i)));
  return joined(all);
}

/** A sheet of letter paper, some lines of it written; and the pencil, its point at 0, along +y. */
export const PAPER = { half: 0.135, deep: 0.074 } as const; // (a large sheet, or nobody sees past the handle what he is at)
export function paperForm(): THREE.BufferGeometry {
  const sheet = tint(new THREE.PlaneGeometry(PAPER.half * 2, PAPER.deep * 2, 6, 4).rotateX(-Math.PI / 2), [0.88, 0.84, 0.71]);
  const p = sheet.getAttribute('position');
  for (let i = 0; i < p.count; i++) p.setY(i, 0.006 * Math.abs(p.getX(i) / PAPER.half) ** 3); // (it has been folded, and does not lie quite flat)
  const ink: Rgb = [0.24, 0.23, 0.24];
  const lines = [0, 1, 2].map((i) => box([0.1, 0.21, 0.17][i]!, 0.0012, 0.005, [-0.06, -0.008, -0.028][i]!, 0.0025, -0.048 + i * 0.022, ink));
  return joined([sheet, ...lines]);
}
/** A candle's end, stuck on the lid in its own tallow: where (to his left, and before him), how high its wick, its flame, and what it gives of a torch's light. */
export const CANDLE = { at: [0.128, 0.118], high: 0.062, flame: 0.085, power: 0.34 } as const;
export function candleForm(): THREE.BufferGeometry {
  const tallow: Rgb = [0.84, 0.77, 0.58];
  return joined([
    tint(new THREE.CylinderGeometry(0.019, 0.034, 0.008, 9).translate(0.003, 0.004, 0.002), shade(tallow, 0.85)),
    tint(new THREE.CylinderGeometry(0.0125, 0.0145, 0.045, 8).translate(0, 0.03, 0), tallow),
    tint(new THREE.CylinderGeometry(0.0015, 0.002, 0.012, 4).translate(0, 0.057, 0), BASE.charcoal),
  ]);
}
export function pencilForm(): THREE.BufferGeometry {
  const red: Rgb = [0.4, 0.12, 0.08];
  return joined([tint(new THREE.CylinderGeometry(0.005, 0.005, 0.13, 6).translate(0, 0.082, 0), red), tint(new THREE.ConeGeometry(0.005, 0.018, 6).rotateX(Math.PI).translate(0, 0.009, 0), mixRgb(BASE.bone, BASE.rust, 0.3))]);
}

/**
 * A soldier's greatcoat hung about the shoulders of one who sits: its collar up at the neck, its front open, its sleeves empty at his sides, its skirts down to the ground behind the
 * box. In the trunk's frame (`hips` below it, `ground` below that); wool, heavy, in folds that run down from the shoulders.
 */
export function coatForm(hips: number, ground: number): THREE.BufferGeometry {
  const wool: Rgb = [0.52, 0.43, 0.29]; // the drab of all of them, darker than an officer's
  const [cols, rows] = [40, 16];
  const rings: readonly (readonly [y: number, side: number, depth: number, mid: number, open: number])[] = [
    [0.765, 0.13, 0.125, 0.0, 0.9], // the collar's edge
    [0.675, 0.118, 0.122, -0.01, 0.7],
    [0.692, 0.235, 0.165, -0.01, 0.58],
    [0.632, 0.372, 0.2, -0.005, 0.56],
    [0.5, 0.412, 0.218, 0.0, 0.62],
    [0.35, 0.425, 0.238, 0.0, 0.8],
    [0.15, 0.432, 0.255, 0.0, 1.02],
    [-0.02, 0.44, 0.285, -0.01, 1.1],
    [-hips - ground * 0.5, 0.45, 0.33, -0.05, 1.2],
    [-hips - ground + 0.015, 0.47, 0.35, -0.07, 1.26],
  ];
  const at = (u: number, v: number): THREE.Vector3 => {
    const x = v * (rings.length - 1);
    const i = Math.min(rings.length - 2, Math.floor(x));
    const k = x - i;
    const r = rings[i]!.map((a, j) => mix(a, rings[i + 1]![j]!, k)) as [number, number, number, number, number];
    const a = mix(r[4], 2 * Math.PI - r[4], u); // from the left edge of the front, round the back
    const deep = clamp((v - 0.3) / 0.5);
    const fold = 1 + deep * (0.05 * Math.sin(a * 9 + 0.7) + 0.03 * Math.sin(a * 17 + 2.1)) + 0.012 * Math.sin(a * 5 + v * 21);
    return V(Math.sin(a) * r[1] * fold, r[0], Math.cos(a) * r[2] * fold + r[3]);
  };
  const pos: number[] = [];
  const shadeOf: number[] = [];
  const quad = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, tone: number): void => {
    for (const p of [a, b, c, a, c, d]) pos.push(p.x, p.y, p.z), shadeOf.push(tone);
  };
  for (const inner of [false, true]) {
    for (let i = 0; i < cols; i++) {
      for (let j = 0; j < rows; j++) {
        const [p, q, r, s] = [at(i / cols, j / rows), at((i + 1) / cols, j / rows), at((i + 1) / cols, (j + 1) / rows), at(i / cols, (j + 1) / rows)];
        const tone = 0.9 + 0.16 * hash2(916, i, j);
        if (inner) {
          for (const x of [p, q, r, s]) x.multiply(V(0.965, 1, 0.965));
          quad(p, q, r, s, 0.42);
        } else quad(p, s, r, q, tone);
      }
    }
  }
  const shell = new THREE.BufferGeometry();
  shell.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  shell.computeVertexNormals();
  const colour = shadeOf.flatMap((t) => wool.map((c) => c * t));
  shell.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3));
  shell.setAttribute('uv', new THREE.Float32BufferAttribute(pos.filter((_, i) => i % 3 === 0).flatMap((x, i) => [x * 1.6, pos[i * 3 + 1]! * 1.6]), 2));
  const sleeves = [-1, 1].map((s) => {
    const tube = tint(new THREE.CylinderGeometry(0.066, 0.082, 0.56, 9, 4), shade(wool, 0.94));
    const q = tube.getAttribute('position');
    for (let i = 0; i < q.count; i++) {
      const top = clamp((q.getY(i) - 0.1) / 0.18); // (it goes in under the shoulder, and nothing is in it)
      q.setXYZ(i, q.getX(i) * mix(0.55, 0.3, top) + 0.02 * s * Math.sin(q.getY(i) * 9) - 0.05 * s * top, q.getY(i), q.getZ(i) * mix(1, 0.55, top));
    }
    return tube.rotateZ(s * 0.05).translate(s * 0.45, 0.24, 0.04);
  });
  return joined([shell, ...sleeves].map(plain));
}

/** Of one kind with the others, whatever it was made by: place, normal, colour and place on the cloth, no index. */
function plain(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const one = g.index ? g.toNonIndexed() : g;
  one.computeVertexNormals();
  for (const name of Object.keys(one.attributes)) if (!['position', 'normal', 'color', 'uv'].includes(name)) one.deleteAttribute(name);
  return one;
}

/** Hangs `form` on `parent`. */
export const hung = (f: Figure, parent: THREE.Object3D, form: THREE.BufferGeometry, stuff: 'cloth' | 'wood'): THREE.Object3D => part(f, parent, form, stuff);

/** How often something low has been said out of the case: his man hears it, and comes half a step nearer (majors_man.ts). There is one of them. */
export const SAID = { n: 0 };
