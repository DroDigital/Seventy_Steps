/**
 * What Father Iwanicki works with (render/personActs/iwanicki.ts): the low wall he has got so far, its string, the bricks still to lay, the mortar on its board and a trowel; his lantern is lantern.ts.
 * Built of nothing but boxes and cylinders, a brick to a box, each a little out of line as laid bricks are. Metres, in the place where he kneels: x to his left, z ahead.
 *
 * Whoever builds the wall into its place (world/scenes) keeps to WALL, TOP, STRING and FRONT, hides `site`'s own (index.ts PersonAct.site), and leaves SLOTS, PILE and what he holds to him: he lays them. Render only.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { hash2 } from '../../core/rng';
import { cylinder, part, shade, type Figure } from '../figures';
import { box, tint } from '../meshKit';
import { BASE, mixRgb, type Rgb } from '../palette';
import { V } from './limbs';

export const BRICK = { long: 0.21, high: 0.064, deep: 0.1 } as const;
export const COURSE = BRICK.high + 0.009;
const STEP = BRICK.long + 0.012; // from the middle of one brick to the next in its course
export const WALL = { z: 0.68, courses: 6, from: -0.46, to: 0.98 } as const;
export const TOP = COURSE * WALL.courses; // of what stands already, all along it
export const STRING = TOP + 2 * COURSE - 0.004; // where the string runs: the height it is to reach tonight
export const FRONT = WALL.z - 0.115; // the string's own line, a finger before the wall's face

/** Where he lays them, one after the other: three in one course, three in the next, half a brick on. */
export const SLOTS: readonly THREE.Vector3[] = [0.1, -0.122, -0.344].map((x) => V(x, TOP + BRICK.high / 2 + 0.006, WALL.z)).concat([0.21, -0.012, -0.234].map((x) => V(x, TOP + COURSE + BRICK.high / 2 + 0.006, WALL.z)));
/** And where they lie until then, the first to be taken first. */
export const PILE: readonly { at: THREE.Vector3; yaw: number }[] = Array.from({ length: 10 }, (_, i) => {
  const layer = 4 - Math.floor(i / 2);
  return { at: V(0.57 + 0.02 * (hash2(3, i, 1) - 0.5), BRICK.high / 2 + layer * (BRICK.high + 0.001), i % 2 ? 0.445 : 0.33), yaw: 0.16 * (hash2(3, i, 2) - 0.5) };
});
export const BOARD = V(-0.47, 0.05, 0.16); // the middle of the mortar on its board
export const LAMP = V(0.8, TOP + 2 * COURSE, WALL.z); // where the lantern stands, on the wall

const MORTAR: Rgb = shade(mixRgb(BASE.bone, BASE.seaGrey, 0.35), 1.1); // dry
const WET: Rgb = shade(mixRgb(BASE.bone, BASE.seaGrey, 0.15), 1.75); // lime as it comes off the trowel: the palest thing there
const clay = (seed: number): Rgb => shade(mixRgb(BASE.rust, BASE.bone, 0.1 * hash2(7, seed, 1)), 1.05 + 0.4 * hash2(7, seed, 2));
const oneBrick = (seed: number): THREE.BufferGeometry => box(BRICK.long, BRICK.high, BRICK.deep, 0, 0, 0, clay(seed));

/** The wall as he found it tonight: whole to its sixth course, and racked back at his left for the two that he is at. */
export function wallForm(): THREE.BufferGeometry {
  const pieces: THREE.BufferGeometry[] = [];
  const long = WALL.to - WALL.from;
  pieces.push(box(long - 0.03, TOP - 0.008, 0.2, (WALL.from + WALL.to) / 2, TOP / 2 - 0.004, WALL.z, MORTAR));
  const lay = (x: number, course: number, z: number, seed: number): void => {
    const cut = Math.min(BRICK.long, WALL.to - x + BRICK.long / 2, x + BRICK.long / 2 - WALL.from);
    if (cut < 0.05) return;
    const middle = x + BRICK.long / 2 > WALL.to ? WALL.to - cut / 2 : x - BRICK.long / 2 < WALL.from ? WALL.from + cut / 2 : x;
    pieces.push(box(cut, BRICK.high, BRICK.deep, 0, 0, 0, clay(seed)).rotateY(0.03 * (hash2(9, seed, 3) - 0.5)).translate(middle, course * COURSE + BRICK.high / 2 + 0.003, z));
  };
  for (let c = 0; c < WALL.courses; c++) {
    for (let i = -1; i < 7; i++) {
      for (const z of [-0.058, 0.058]) lay(WALL.from + 0.1 + (i + (c % 2) / 2) * STEP, c, WALL.z + z, c * 31 + i * 7 + (z > 0 ? 3 : 0) + 11);
    }
  }
  for (let i = 0; i < 3; i++) lay(SLOTS[0].x + (i + 1) * STEP, WALL.courses, WALL.z, 400 + i);
  for (let i = 0; i < 3; i++) lay(SLOTS[3].x + (i + 1) * STEP, WALL.courses + 1, WALL.z, 420 + i);
  pieces.push(box(WALL.to - SLOTS[0].x - 0.12, COURSE * 0.98, 0.085, (WALL.to + SLOTS[0].x + 0.12) / 2, TOP + COURSE / 2, WALL.z, MORTAR));
  return mergeGeometries(pieces);
}

/** The string, on a nail at either end. */
export function stringForm(): THREE.BufferGeometry {
  const [a, b] = [WALL.from - 0.06, WALL.to + 0.05];
  const nail = (x: number): THREE.BufferGeometry => box(0.012, 0.1, 0.012, x, STRING - 0.03, FRONT, shade(BASE.charcoal, 1.6));
  return mergeGeometries([box(b - a, 0.007, 0.007, (a + b) / 2, STRING, FRONT, shade(BASE.bone, 1.1)), nail(a), nail(b), box(0.012, 0.012, 0.12, a, STRING, FRONT + 0.06, shade(BASE.charcoal, 1.6)), box(0.012, 0.012, 0.1, b, STRING, FRONT + 0.05, shade(BASE.charcoal, 1.6))]);
}

export function boardForm(): THREE.BufferGeometry {
  const plank = shade(mixRgb(BASE.rust, BASE.bone, 0.62), 0.95);
  const heap = tint(new THREE.CylinderGeometry(0.03, 0.105, 0.055, 7).translate(0, 0.045, 0), WET);
  return mergeGeometries([box(0.3, 0.018, 0.13, 0, 0.012, -0.068, plank), box(0.3, 0.018, 0.13, 0, 0.012, 0.068, shade(plank, 0.88)), heap.toNonIndexed(), tint(new THREE.CylinderGeometry(0.02, 0.05, 0.03, 6).translate(0.09, 0.03, 0.05), shade(WET, 1.05)).toNonIndexed()].map((g) => (g.index ? g.toNonIndexed() : g)));
}

/** A brick, and the mortar on its bed (which is up while he butters it): two meshes in one group. */
export function brickParts(f: Figure, parent: THREE.Object3D, i: number): { brick: THREE.Object3D; mortar: THREE.Object3D } {
  const brick = part(f, parent, oneBrick(50 + i), 'stone');
  const mortar = part(f, brick, box(BRICK.long * 0.94, 0.016, BRICK.deep * 0.9, 0, -BRICK.high / 2 - 0.004, 0, WET), 'stone');
  mortar.visible = false;
  return { brick, mortar };
}

/** The trowel along +y: the handle through the fist at 0, its butt below, the blade above, its flat to z. */
export function trowelForm(): { handle: THREE.BufferGeometry; steel: THREE.BufferGeometry } {
  const steel = shade(mixRgb(BASE.seaGrey, BASE.bone, 0.5), 1.9); // worn bright
  const wood = shade(mixRgb(BASE.rust, BASE.bone, 0.3), 0.9);
  const blade = new THREE.CylinderGeometry(0.012, 0.075, 0.17, 4, 1).rotateY(Math.PI / 4).scale(1, 1, 0.09); // broad at the heel, narrow at its tip
  return {
    handle: cylinder(0.014, 0.019, 0.13, -0.005, wood),
    steel: mergeGeometries([cylinder(0.007, 0.007, 0.06, 0.08, steel).toNonIndexed(), tint(blade.translate(0, 0.19, 0.012), steel).toNonIndexed()]),
  };
}
export const TROWEL = { butt: 0.07, blade: 0.19 } as const; // metres from the fist to the end that knocks, and to the middle of the blade

/** What lies on the wall once he has been told that he is to bless bullets: a box of cartridges, and his book of letters. */
export const GIVEN = V(0.6, TOP + 2 * COURSE, WALL.z);
export function cartridgeBox(): THREE.BufferGeometry {
  const card = shade(mixRgb(BASE.rust, BASE.bone, 0.55), 1.05);
  const brass = shade(mixRgb(BASE.bone, BASE.rust, 0.35), 1.1);
  const rounds = Array.from({ length: 6 }, (_, i) => box(0.014, 0.012, 0.014, GIVEN.x - 0.036 + (i % 3) * 0.034, GIVEN.y + 0.058, GIVEN.z - 0.018 + Math.floor(i / 3) * 0.034, brass));
  return mergeGeometries([box(0.12, 0.054, 0.08, GIVEN.x, GIVEN.y + 0.027, GIVEN.z, card), box(0.122, 0.024, 0.082, GIVEN.x, GIVEN.y + 0.02, GIVEN.z, shade(BASE.bone, 0.95)), ...rounds, box(0.12, 0.006, 0.075, GIVEN.x + 0.004, GIVEN.y + 0.09, GIVEN.z + 0.062, card).translate(0, 0, 0)]);
}
export function letterBook(): THREE.BufferGeometry {
  const cloth = shade(mixRgb(BASE.seaGrey, BASE.charcoal, 0.35), 1.0);
  const at = V(GIVEN.x - 0.17, GIVEN.y, GIVEN.z);
  return mergeGeometries([box(0.12, 0.03, 0.155, 0, 0.018, 0, shade(BASE.bone, 1.05)), box(0.13, 0.005, 0.165, 0, 0.0025, 0, cloth), box(0.13, 0.005, 0.165, 0, 0.0355, 0, cloth), box(0.006, 0.036, 0.165, -0.063, 0.018, 0, cloth)].map((g) => g.rotateY(0.35).translate(at.x, at.y, at.z)));
}

/** What is left of his bricks, stacked by the church door: he sits on the one end, and there is room beside him. Low where nobody sits. */
export const SEAT = { high: 4 * (BRICK.high + 0.002) + 0.03 } as const;
export function seatForm(): THREE.BufferGeometry {
  const pieces: THREE.BufferGeometry[] = [];
  for (let layer = 0; layer < 4; layer++) {
    const turned = layer % 2 === 1;
    for (let i = 0; i < (turned ? 8 : 4); i++) {
      for (let j = 0; j < (turned ? 1 : 3); j++) {
        const seed = 700 + layer * 40 + i * 5 + j;
        const brick = turned ? box(BRICK.deep, BRICK.high, 0.32, 0, 0, 0, clay(seed)) : box(BRICK.long, BRICK.high, BRICK.deep, 0, 0, 0, clay(seed));
        const x = turned ? -0.21 + i * 0.106 : -0.155 + i * 0.213;
        pieces.push(brick.rotateY(0.05 * (hash2(5, seed, 1) - 0.5)).translate(x, 0.012 + BRICK.high / 2 + layer * (BRICK.high + 0.002), turned ? -0.12 : -0.225 + j * 0.105));
      }
    }
  }
  pieces.push(box(0.84, 0.018, 0.34, 0.165, SEAT.high - 0.009, -0.12, shade(mixRgb(BASE.rust, BASE.bone, 0.6), 0.9))); // the mortar board, for a seat
  return mergeGeometries(pieces);
}

/** Four new bricks in an old wall, their mortar still pale. Its middle at 0, its face to +z. */
export function patchForm(): THREE.BufferGeometry {
  const [w, h] = [2 * BRICK.long + 0.036, 2 * BRICK.high + 0.036];
  const one = (x: number, y: number, i: number): THREE.BufferGeometry => box(BRICK.long, BRICK.high, 0.05, x, y, 0.006, shade(clay(800 + i), 1.25));
  const [x, y] = [BRICK.long / 2 + 0.006, BRICK.high / 2 + 0.006];
  return mergeGeometries([box(w, h, 0.05, 0, 0, -0.002, shade(MORTAR, 1.15)), one(-x, -y, 0), one(x, -y, 1), one(-x, y, 2), one(x, y, 3)]);
}

/** The nickel cross, as it lies in a palm: its middle at 0, its face to +y, long to z; and what is left of its chain. */
export function crossForm(): THREE.BufferGeometry {
  const nickel = shade(mixRgb(BASE.seaGrey, BASE.bone, 0.55), 1.8);
  const links = Array.from({ length: 9 }, (_, i) => box(0.006, 0.004, 0.012, 0.028 + 0.012 * Math.sin(i * 0.9), -0.004 - 0.017 * Math.max(0, i - 2), 0.05 - 0.012 * Math.min(i, 3), shade(nickel, i % 2 ? 0.75 : 1.05)));
  return mergeGeometries([box(0.017, 0.008, 0.085, 0, 0.004, 0, nickel), box(0.052, 0.008, 0.017, 0, 0.004, 0.014, nickel), ...links]);
}
