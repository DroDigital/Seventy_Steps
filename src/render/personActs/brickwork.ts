/**
 * What Father Iwanicki works with (render/personActs/iwanicki.ts): the low wall he has got so far, its string, the bricks still to lay, his bucket of mortar and a trowel; his lantern is lantern.ts.
 * The bricks are laid one by one, each a little out of line as laid bricks are. Metres, in the place where he kneels: x to his left, z ahead.
 *
 * The wall and its string stand in the church itself (`sc_new_wall`, scenes/masonry.ts, which draws them by the forms here, so that he lays to the wall that is there); what he moves is his:
 * SLOTS, PILE, what he holds. Trowel and bucket are the generator's (personThings.ts), and stand here in boxes for where their files are not. Render only.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { hash2 } from '../../core/rng';
import { cylinder, part, shade, type Figure } from '../figures';
import { box, tint, worldUv } from '../meshKit';
import { BASE, mixRgb, type Rgb } from '../palette';
import { V } from './limbs';

export const BRICK = { long: 0.21, high: 0.064, deep: 0.1 } as const;
export const COURSE = BRICK.high + 0.009;
const STEP = BRICK.long + 0.012; // from the middle of one brick to the next in its course
export const WALL = { z: 0.68, courses: 6, from: -0.46, to: 0.98 } as const;
export const TOP = COURSE * WALL.courses; // of what stands already, all along it
export const STRING = TOP + 2 * COURSE - 0.004; // where the string runs: the height it is to reach tonight
export const FRONT = WALL.z - 0.115; // the string's own line, a finger before the wall's face

const WYTHES = [WALL.z + 0.058, WALL.z - 0.058] as const; // a wall two bricks thick: the far one, and the near
const FIRST = [0.1, -0.122, -0.344] as const; // where they lie along it, in the one course
const SECOND = [0.21, -0.012, -0.234] as const; // and in the next, half a brick on

/** Where he lays them, one after the other: three on the far side and three on the near, and the same again a course higher. */
export const SLOTS: readonly THREE.Vector3[] = [FIRST, SECOND].flatMap((course, c) => WYTHES.flatMap((z) => course.map((x) => V(x, TOP + c * COURSE + BRICK.high / 2 + 0.006, z))));
/** And where they lie until then, the first to be taken first. */
export const PILE: readonly { at: THREE.Vector3; yaw: number }[] = Array.from({ length: 15 }, (_, i) => {
  const layer = 4 - Math.floor(i / 3);
  return { at: V(0.58 + 0.02 * (hash2(3, i, 1) - 0.5), BRICK.high / 2 + layer * (BRICK.high + 0.001), 0.445 - 0.112 * (i % 3)), yaw: 0.12 * (hash2(3, i, 2) - 0.5) };
});
/** The bucket at his right hand, the board over it from him to the wall and out of the trowel's way. */
export const BUCKET = { at: V(-0.52, 0, 0.21), yaw: Math.PI / 2 + 0.12 } as const;
export const MORTAR_AT = V(-0.42, 0.285, 0.2); // where he takes it out: on his own side of the board
export const LAMP = V(0.8, TOP + 2 * COURSE, WALL.z); // where the lantern stands, on the wall

/** Lime is grey, and the sand whose even grain it is drawn in is yellow: so much is taken back. */
const lime = (c: Rgb, k: number): Rgb => [c[0] * k * 0.9, c[1] * k * 1.03, c[2] * k * 1.55];
const MORTAR = lime(mixRgb(BASE.bone, BASE.seaGrey, 0.35), 1.05); // dry
const WET = lime(mixRgb(BASE.bone, BASE.seaGrey, 0.15), 1.35); // as it comes off the trowel: the palest thing there
/** Fired in a clamp: most of one red, one in seven burnt dark, one in nine pale and soft. */
const clay = (seed: number): Rgb => {
  const kind = hash2(7, seed, 3);
  const red = mixRgb(BASE.rust, BASE.bone, 0.03 + 0.1 * hash2(7, seed, 1));
  const [r, g, b] = shade(kind < 0.14 ? mixRgb(red, BASE.charcoal, 0.5) : kind > 0.89 ? mixRgb(red, BASE.bone, 0.18) : red, 0.82 + 0.34 * hash2(7, seed, 2));
  return [r * 0.84, g * 0.8, b * 1.2]; // (the same yellow taken out of the sand's grain: by the lantern a stack of them was a truss of straw)
};
export const GRAIN = 0.8; // metres the stone's texture is laid over: a brick is a piece of it, and not all of it
const grained = (geo: THREE.BufferGeometry): THREE.BufferGeometry => worldUv(geo, { x: 0, z: 0 }, GRAIN);
const oneBrick = (seed: number): THREE.BufferGeometry => box(BRICK.long, BRICK.high, BRICK.deep, 0, 0, 0, clay(seed));

/** The wall as he found it tonight: whole to its sixth course, and racked back at his left for the two that he is at. */
export function wallForm(): THREE.BufferGeometry {
  const pieces: THREE.BufferGeometry[] = [];
  const long = WALL.to - WALL.from;
  const joint = (from: number, to: number, foot: number, head: number): void => { // the mortar, a finger's breadth of a joint behind the bricks' faces
    pieces.push(box(to - from, head - foot, 0.204, (from + to) / 2, (foot + head) / 2, WALL.z, MORTAR));
  };
  const lay = (x: number, course: number, z: number, seed: number): void => {
    const cut = Math.min(BRICK.long, WALL.to - x + BRICK.long / 2, x + BRICK.long / 2 - WALL.from);
    if (cut < 0.02) return;
    const middle = x + BRICK.long / 2 > WALL.to ? WALL.to - cut / 2 : x - BRICK.long / 2 < WALL.from ? WALL.from + cut / 2 : x;
    const proud = 0.004 * (hash2(9, seed, 5) - 0.5);
    pieces.push(box(cut, BRICK.high, BRICK.deep, 0, 0, 0, clay(seed)).rotateY(0.02 * (hash2(9, seed, 3) - 0.5)).translate(middle, course * COURSE + BRICK.high / 2 + 0.003, z + proud));
  };
  joint(WALL.from + 0.012, WALL.to - 0.012, -0.05, TOP - 0.004);
  pieces.push(box(long + 0.08, 0.1, 0.3, (WALL.from + WALL.to) / 2, -0.035, WALL.z, shade(MORTAR, 0.62))); // its footing, that no light goes under it where the floor falls away
  for (let c = 0; c < WALL.courses; c++) {
    for (let i = -1; i < 7; i++) {
      for (const z of WYTHES) lay(WALL.from + 0.1 + (i + (c % 2) / 2) * STEP, c, z, c * 31 + i * 7 + (z > WALL.z ? 3 : 0) + 11);
    }
  }
  [FIRST, SECOND].forEach((course, c) => {
    for (let i = 0; i < 5; i++) for (const z of WYTHES) lay(course[0] + (i + 1) * STEP, WALL.courses + c, z, 400 + c * 20 + i + (z > WALL.z ? 7 : 0));
    joint(course[0] + STEP - BRICK.long / 2 + 0.014, WALL.to - 0.012, TOP - 0.004 + c * COURSE, TOP - 0.004 + (c + 1) * COURSE);
  });
  for (let i = 0; i < 26; i++) { // what was squeezed out of the joints, and what fell
    const [a, b, c] = [hash2(17, i, 1), hash2(17, i, 2), hash2(17, i, 3)];
    const front = i % 3 ? -1 : 1;
    if (i < 15) pieces.push(box(0.03 + 0.05 * a, 0.008 + 0.006 * b, 0.008, WALL.from + 0.06 + (long - 0.12) * c, (1 + Math.floor(5 * b)) * COURSE - 0.002, WALL.z + front * 0.109, shade(MORTAR, 1.1)));
    else pieces.push(box(0.02 + 0.04 * a, 0.012, 0.02 + 0.03 * b, 0, 0.004, 0, shade(MORTAR, 0.95)).rotateY(a * 6).translate(WALL.from + long * c, 0, WALL.z + front * (0.15 + 0.12 * b)));
  }
  return grained(mergeGeometries(pieces));
}
export const WALL_MIDDLE = (WALL.from + WALL.to) / 2; // along x: where the piece in the church has its own middle

/** The bricks that wait for the nights to come, as they were tipped off the cart and squared up: their middle at 0, long to x. */
export function stackForm(): THREE.BufferGeometry {
  const pieces: THREE.BufferGeometry[] = [];
  const wide = [0.86, 0.44] as const;
  for (let layer = 0; layer < 6; layer++) {
    const along = layer % 2 === 0;
    const [nx, nz] = along ? [4, 4] : [8, 2];
    for (let i = 0; i < nx * nz; i++) {
      const [a, b] = [i % nx, Math.floor(i / nx)];
      const seed = 900 + layer * 40 + i;
      if (layer === 5 && hash2(21, seed, 1) < 0.55) continue; // the top of it has gone into the wall
      if (layer === 4 && a > nx - 2 && b === 0) continue;
      const brick = oneBrick(seed);
      if (!along) brick.rotateY(Math.PI / 2);
      brick.rotateY(0.07 * (hash2(21, seed, 2) - 0.5));
      pieces.push(brick.translate(((a + 0.5) / nx - 0.5) * wide[0], BRICK.high / 2 + layer * (BRICK.high + 0.001), ((b + 0.5) / nz - 0.5) * wide[1]));
    }
  }
  for (const [x, z, turn] of [[0.52, 0.12, 0.7], [0.47, -0.2, 2.1], [-0.3, 0.33, 0.25]] as const) pieces.push(oneBrick(1300 + Math.round(x * 10)).rotateY(turn).translate(x, BRICK.high / 2, z));
  return grained(mergeGeometries(pieces));
}

/** The string, on a nail at either end. */
export function stringForm(): THREE.BufferGeometry {
  const [a, b] = [WALL.from - 0.06, WALL.to + 0.05];
  const nail = (x: number): THREE.BufferGeometry => box(0.012, 0.1, 0.012, x, STRING - 0.03, FRONT, shade(BASE.charcoal, 1.6));
  return mergeGeometries([box(b - a, 0.007, 0.007, (a + b) / 2, STRING, FRONT, shade(BASE.bone, 1.1)), nail(a), nail(b), box(0.012, 0.012, 0.12, a, STRING, FRONT + 0.06, shade(BASE.charcoal, 1.6)), box(0.012, 0.012, 0.1, b, STRING, FRONT + 0.05, shade(BASE.charcoal, 1.6))]);
}

/** The bucket, its mortar and the board across it, where the generator's is not here; in its frame (tools/people/thing.py): it stands at 0, the board along x. */
export function bucketForm(): THREE.BufferGeometry {
  const zinc = shade(mixRgb(BASE.seaGrey, BASE.bone, 0.3), 1.1);
  const plank = shade(mixRgb(BASE.rust, BASE.bone, 0.62), 0.95);
  return mergeGeometries([
    tint(new THREE.CylinderGeometry(0.166, 0.125, 0.285, 14, 1).translate(0, 0.1425, 0), zinc).toNonIndexed(), tint(new THREE.CylinderGeometry(0.152, 0.152, 0.01, 14).translate(0, 0.284, 0), WET).toNonIndexed(),
    box(0.42, 0.018, 0.078, 0, 0.306, 0.005, plank).toNonIndexed(), tint(new THREE.CylinderGeometry(0.02, 0.036, 0.024, 7).translate(0.105, 0.327, 0.01), WET).toNonIndexed(),
  ]);
}

/** A brick, and the mortar on its bed (which is up while he butters it): two meshes in one group. */
export function brickParts(f: Figure, parent: THREE.Object3D, i: number): { brick: THREE.Object3D; mortar: THREE.Object3D } {
  const brick = part(f, parent, grained(oneBrick(50 + i)), 'sand');
  brick.name = 'brick';
  const mortar = part(f, brick, box(BRICK.long * 0.94, 0.016, BRICK.deep * 0.9, 0, -BRICK.high / 2 - 0.004, 0, WET), 'sand');
  mortar.visible = false;
  return { brick, mortar };
}

/** The trowel along +y, where the generator's is not here: the handle through the fist at 0, its butt below, the blade above, the face that carries the mortar to +z. */
export function trowelForm(): { handle: THREE.BufferGeometry; steel: THREE.BufferGeometry } {
  const steel = shade(mixRgb(BASE.seaGrey, BASE.bone, 0.5), 1.9); // worn bright
  const wood = shade(mixRgb(BASE.rust, BASE.bone, 0.3), 0.9);
  const blade = new THREE.CylinderGeometry(0.004, 0.062, 0.16, 4, 1).rotateY(Math.PI / 4).scale(1, 1, 0.09); // broad at the heel, narrow at its tip
  return {
    handle: cylinder(0.014, 0.016, 0.145, -0.0075, wood),
    steel: mergeGeometries([cylinder(0.007, 0.007, 0.09, 0.105, steel).toNonIndexed(), tint(blade.translate(0, 0.22, 0.012), steel).toNonIndexed()]),
  };
}
export const TROWEL = { butt: 0.08, blade: 0.21 } as const; // metres from the fist to the end that knocks, and to the middle of what the blade carries
/** What he fills the joint between the two sides of the wall with, from his right: it grows from x 0 of its own to its whole length. */
export function fillForm(): THREE.BufferGeometry {
  const [from, to] = [SLOTS[SLOTS.length - 1].x - BRICK.long / 2 + 0.01, SLOTS[SLOTS.length - 3].x + BRICK.long / 2];
  const n = 9;
  const lumps = Array.from({ length: n }, (_, i) => box((to - from) / n + 0.006, 0.02, 0.022 + 0.012 * hash2(29, i, 1), (to - from) * ((i + 0.5) / n), 0.002 * hash2(29, i, 2), 0.004 * (hash2(29, i, 3) - 0.5), shade(WET, 0.86 + 0.1 * hash2(29, i, 4))));
  return mergeGeometries(lumps).translate(0, TOP + 2 * COURSE - 0.013, WALL.z);
}
export const FILL_FROM = SLOTS[SLOTS.length - 1].x - BRICK.long / 2 + 0.01;
/** The mortar on it: its foot on the blade, which tilts a little toward its tip. */
export function loadForm(): THREE.BufferGeometry {
  const heap = tint(new THREE.SphereGeometry(1, 9, 5, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(0.03, 0.058, 0.024), WET);
  const at = heap.getAttribute('position');
  for (let i = 0; i < at.count; i++) at.setXYZ(i, at.getX(i) * (0.85 + 0.3 * hash2(23, i % 9, 1)), at.getY(i) * (0.85 + 0.3 * hash2(23, i % 7, 2)), at.getZ(i));
  heap.computeVertexNormals();
  return heap.rotateX(-0.2).translate(0, TROWEL.blade - 0.01, 0.006);
}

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
  return grained(mergeGeometries(pieces));
}

/** Four new bricks in an old wall, their mortar still pale. Its middle at 0, its face to +z. */
export function patchForm(): THREE.BufferGeometry {
  const [w, h] = [2 * BRICK.long + 0.036, 2 * BRICK.high + 0.036];
  const one = (x: number, y: number, i: number): THREE.BufferGeometry => box(BRICK.long, BRICK.high, 0.05, x, y, 0.006, shade(clay(800 + i), 1.25));
  const [x, y] = [BRICK.long / 2 + 0.006, BRICK.high / 2 + 0.006];
  return grained(mergeGeometries([box(w, h, 0.05, 0, 0, -0.002, shade(MORTAR, 1.15)), one(-x, -y, 0), one(x, -y, 1), one(-x, y, 2), one(x, y, 3)]));
}

/** The nickel cross, as it lies in a palm: its middle at 0, its face to +y, long to z; and what is left of its chain. */
export function crossForm(): THREE.BufferGeometry {
  const nickel = shade(mixRgb(BASE.seaGrey, BASE.bone, 0.55), 1.8);
  const links = Array.from({ length: 9 }, (_, i) => box(0.006, 0.004, 0.012, 0.028 + 0.012 * Math.sin(i * 0.9), -0.004 - 0.017 * Math.max(0, i - 2), 0.05 - 0.012 * Math.min(i, 3), shade(nickel, i % 2 ? 0.75 : 1.05)));
  return mergeGeometries([box(0.017, 0.008, 0.085, 0, 0.004, 0, nickel), box(0.052, 0.008, 0.017, 0, 0.004, 0.014, nickel), ...links]);
}
