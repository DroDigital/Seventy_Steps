/**
 * The eyes and the mouth that open on the tall man (2026-12-26; finaleGrowth.ts): flesh that swells out of the cloth and parts, a wet rim to either lid, and behind
 * them an eye with its veins, its iris and a slit, which looks at the one before him; or gums and uneven teeth. Render only.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { FigureSkin } from './figureSkin';
import type { Rgb } from './palette';

const FLESH: Rgb = [0.3, 0.09, 0.12];
const RIM: Rgb = [0.52, 0.16, 0.18];
const CLOTH: Rgb = [0.09, 0.09, 0.115];
const WHITE: Rgb = [0.5, 0.4, 0.3];
const BLOOD: Rgb = [0.42, 0.08, 0.07];
const IRIS: Rgb = [0.5, 0.29, 0.05];
const GUM: Rgb = [0.2, 0.03, 0.05];
const TOOTH: Rgb = [0.46, 0.37, 0.22];
const PIT: Rgb = [0.012, 0.004, 0.008];

const { lerp, smoothstep } = THREE.MathUtils;
const mix = (a: Rgb, b: Rgb, k: number): Rgb => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];

/** Colours each point by where it is. */
function painted(geo: THREE.BufferGeometry, tone: (x: number, y: number, z: number) => Rgb): THREE.BufferGeometry {
  const pos = geo.getAttribute('position');
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) col.set(tone(pos.getX(i), pos.getY(i), pos.getZ(i)), 3 * i);
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}

/** The eye itself, looking along +z: `r` metres, `dark` of its colours. */
function ball(r: number, dark: number, seed: number): THREE.BufferGeometry {
  return painted(new THREE.SphereGeometry(r, 72, 44, 0, 2 * Math.PI, 0, 2).rotateX(Math.PI / 2), (px, py, pz) => {
    const [x, y] = [px / r, py / r];
    const off = Math.acos(Math.min(1, pz / r));
    const round = Math.atan2(y, x);
    let c: Rgb;
    if (Math.hypot(x * 2.1, y * 0.66) < 0.24) c = PIT;
    else if (off < 0.66) {
      const fibre = 0.5 + 0.5 * Math.sin(round * 23 + 2 * Math.sin(round * 7 + seed));
      c = mix(IRIS, PIT, 0.25 + 0.4 * fibre * smoothstep(off, 0.1, 0.6) + 0.5 * smoothstep(off, 0.5, 0.66));
    } else {
      const vein = Math.abs(Math.sin(round * 6 + seed + 1.6 * Math.sin(off * 6 + round * 3)));
      c = mix(WHITE, BLOOD, 0.75 * smoothstep(off, 0.8, 1.35) + (vein < 0.13 ? 0.5 * smoothstep(off, 0.68, 0.95) : 0));
    }
    return mix(PIT, c, dark);
  });
}

/** One lid, its edge level before the eye: half a shell that is turned about its corners. */
function lid(r: number, wide: number, dark: number, upper: boolean, seed: number): THREE.BufferGeometry {
  const shell = painted(new THREE.SphereGeometry(r, 48, 18, 0, 2 * Math.PI, 0, Math.PI / 2).toNonIndexed(), (x, y, z) => {
    const fold = 0.5 + 0.5 * Math.sin((y / r) * 21 + 1.5 * Math.sin((x / r) * 5 + seed) + z / r);
    return mix(PIT, mix(FLESH, RIM, 0.5 * (1 - smoothstep(y / r, 0, 0.2))), dark * (0.62 + 0.38 * fold));
  });
  const edge = painted(new THREE.TorusGeometry(r, r * 0.085, 8, 48, Math.PI).rotateX(Math.PI / 2).toNonIndexed(), () => mix(PIT, RIM, dark));
  const geo = mergeGeometries([shell, edge])!.scale(wide, 1, 1);
  if (!upper) geo.rotateZ(Math.PI);
  return geo;
}

/** Teeth along the inside of a lip, no two alike. */
function teeth(r: number, wide: number, dark: number, upper: boolean, seed: number): THREE.BufferGeometry {
  const way = upper ? -1 : 1;
  const row: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 11; i++) {
    const a = 0.42 + (i / 10) * (Math.PI - 0.84);
    const odd = Math.sin(i * 12.9 + seed * 7.3);
    const [long, thick] = [r * (0.5 + 0.24 * odd), r * (0.13 + 0.03 * Math.sin(i * 5.1 + seed))];
    const tooth = painted(new THREE.ConeGeometry(thick, long, 9, 3).toNonIndexed(), (_x, y) => mix(PIT, mix(TOOTH, GUM, 0.6 * (1 - smoothstep(y / long, -0.5, -0.1))), dark));
    if (upper) tooth.rotateX(Math.PI);
    tooth.rotateZ(0.2 * odd).rotateX(way * -0.12);
    row.push(tooth.translate(Math.cos(a) * r * wide * 0.9, way * long * 0.36, Math.sin(a) * r * 0.86));
  }
  return mergeGeometries(row)!;
}

/** The share of flesh in it, so far `out` from its middle. */
const raw = (fold: number, out: number): number => (1 - smoothstep(out, 0.6, 0.97)) * (0.6 + 0.4 * fold);

/** What stands out of the cloth about it, ragged, and goes back into the cloth and its colour. */
function welt(r: number, wide: number, dark: number, seed: number): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(1, 72, 20, 0, 2 * Math.PI, 0, Math.PI / 2).rotateX(Math.PI / 2);
  const pos = geo.getAttribute('position');
  const tone = new Map<number, number>();
  for (let i = 0; i < pos.count; i++) {
    const [x, y, z] = [pos.getX(i), pos.getY(i), pos.getZ(i)];
    const [round, out] = [Math.atan2(y, x), Math.hypot(x, y)];
    const torn = 1 + 0.17 * Math.sin(round * 3 + seed) + 0.11 * Math.sin(round * 7 + 2 * seed) + 0.07 * Math.sin(round * 13 + 5 * seed);
    const reach = r * (1 + (torn * 1.05 - 0.05) * out * 0.9) * out;
    const fold = 0.5 + 0.5 * Math.sin(round * 9 + 4 * out + 2 * Math.sin(round * 4 + seed));
    pos.setXYZ(i, x === 0 && y === 0 ? 0 : Math.cos(round) * reach * wide * 1.12, Math.sin(round) * reach * 0.92, r * (0.42 * z * (0.8 + 0.2 * fold) - 0.16)); // (its rim lies under the cloth)
    tone.set(i, raw(fold, out));
  }
  geo.computeVertexNormals();
  let i = 0;
  return painted(geo, () => {
    const k = tone.get(i++)!;
    return mix(PIT, mix(CLOTH, FLESH, k), dark * (0.55 + 0.45 * k));
  });
}
export interface Opening {
  readonly root: THREE.Group;
  /** `open` 0..1: how far its lids are apart; `look`: where its eye is turned, radians aside and up. */
  part(open: number, look?: readonly [number, number]): void;
}

/** An eye `r` metres in radius, or (`mouth`) a mouth twice as wide as that, opening along +z out of what it stands on. */
export function opening(r: number, flesh: THREE.Material, wet: THREE.Material, dark: number, seed: number, mouth = false): Opening {
  const wide = mouth ? 1.9 : 1;
  const root = new THREE.Group();
  const [upper, lower] = [new THREE.Group(), new THREE.Group()];
  const within = new THREE.Mesh(mouth ? painted(new THREE.SphereGeometry(r * 0.8, 24, 12).scale(wide, 1, 0.7), () => PIT) : ball(r, dark, seed), wet);
  for (const [half, up] of [[upper, true], [lower, false]] as const) {
    half.add(new THREE.Mesh(lid(r * 1.09, wide, dark, up, seed), flesh));
    if (mouth) half.add(new THREE.Mesh(teeth(r, wide, dark, up, seed), wet));
  }
  const inside = new THREE.Group();
  inside.position.z = -0.4 * r;
  inside.add(within, upper, lower);
  root.add(new THREE.Mesh(welt(r, wide, dark, seed), flesh), inside);
  return {
    root,
    part(open, look) {
      upper.rotation.x = -open * (mouth ? 0.62 : 0.86);
      lower.rotation.x = open * (mouth ? 0.7 : 0.6);
      if (look) within.rotation.set(-look[1], look[0], 0, 'YXZ');
    },
  };
}

const [a, b, c, n, z] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(0, 0, 1)];

/** Sets `thing` on the front of his clothes or his face, at `x` and `y` metres on him as he was made, looking the way they face there; it goes with `joint` from then on. False if nothing of him is there. */
export function setOn(skin: FigureSkin, thing: THREE.Object3D, joint: string, x: number, y: number): boolean {
  const at = skin.names.indexOf(joint);
  const { index, attributes } = skin.mesh.geometry;
  const pos = attributes.position;
  let front = -Infinity;
  for (let i = 0; at >= 0 && index && i < index.count; i += 3) {
    a.fromBufferAttribute(pos, index.getX(i));
    b.fromBufferAttribute(pos, index.getX(i + 1));
    c.fromBufferAttribute(pos, index.getX(i + 2));
    const area = (b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y);
    if (Math.abs(area) < 1e-10) continue;
    const u = ((b.x - x) * (c.y - y) - (c.x - x) * (b.y - y)) / area;
    const v = ((c.x - x) * (a.y - y) - (a.x - x) * (c.y - y)) / area;
    const deep = u * a.z + v * b.z + (1 - u - v) * c.z;
    if (u < 0 || v < 0 || u + v > 1 || deep <= front) continue;
    front = deep;
    n.crossVectors(b.sub(a), c.sub(a)).normalize();
    if (n.z < 0) n.negate();
  }
  if (front === -Infinity) return false;
  n.lerp(z, 0.35).normalize(); // (a fold of the cloth does not turn it aside)
  thing.quaternion.setFromUnitVectors(z, n);
  thing.position.set(x, y, front);
  thing.updateMatrix();
  thing.matrix.premultiply(skin.inverseBind[at]).decompose(thing.position, thing.quaternion, thing.scale);
  skin.bones[at].add(thing);
  return true;
}
