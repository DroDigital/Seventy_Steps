/**
 * A weapon found (2026-12-10, rebuilt from the round-18 trestle): a sawhorse of rough boards, its legs splayed in an A at each end and
 * braced, a dark cloth thrown over its beam and hanging down both sides, and the weapon laid along it on the cloth, a little askew; a
 * glint runs slowly along its length so it is found in the dark. The names a pose moves: `arm-gleam` (with its run in `userData.run`).
 */
import * as THREE from 'three';
import type { Figure } from './figures';
import { box } from './meshKit';
import { gem, jitter, lootSkeleton, merge, named, put, shadeLow } from './lootKit';
import { BASE, mixRgb, scaleRgb, type Rgb } from './palette';
import { casting } from './moonShadow';
import { createWorldMaterial } from './worldMaterial';
import type { TextureKind } from './textures';

export const RACK = { beam: 0.5, length: 0.9 };

const CLOTH: Rgb = [0.34, 0.15, 0.12]; // an oxblood horse-blanket

export function armRackFigure(geo: () => THREE.BufferGeometry, texture: TextureKind): Figure {
  const f = lootSkeleton();
  const wood = scaleRgb(mixRgb(BASE.rust, BASE.charcoal, 0.45), 1.9);
  const { beam, length } = RACK;
  // The sawhorse: a beam, and at each end two legs splayed front and back, a brace across them.
  const timber = [box(length, 0.06, 0.1, 0, beam - 0.03, 0, wood)];
  for (const [i, x] of [[0, -0.36], [1, 0.36]] as const) {
    const lean = ((beam + 0.04) / 2) * Math.sin(0.32); // each leg's top meets the beam, its foot splayed out by this much from its middle
    for (const s of [-1, 1]) timber.push(box(0.055, beam + 0.04, 0.05, 0, 0, 0, jitter(wood, i * 2 + (s + 1) / 2)).rotateX(s * 0.32).translate(x + s * 0.01, beam / 2 - 0.01, -s * lean));
    timber.push(box(0.04, 0.05, 0.3, x, 0.16, 0, scaleRgb(wood, 0.85)));
  }
  put(f, f.body, shadeLow(merge(timber), 0.5, beam), 'wood');
  // The cloth over the beam, falling down both its sides in a fold or two.
  const cloth = [box(0.62, 0.012, 0.14, 0.02, beam + 0.006, 0, CLOTH)];
  for (const s of [-1, 1]) {
    cloth.push(box(0.6, 0.16, 0.01, 0, 0, 0, scaleRgb(CLOTH, 0.85)).rotateX(-s * 0.16).translate(0.02, beam - 0.075, s * 0.082));
    cloth.push(box(0.12, 0.2, 0.012, 0, 0, 0, scaleRgb(CLOTH, 0.7)).rotateX(-s * 0.2).rotateZ(0.12).translate(0.22, beam - 0.09, s * 0.09));
  }
  put(f, f.body, merge(cloth), 'cloth');
  // The weapon laid along the beam, its longest reach along it, its underside on the cloth.
  const arm = layAlong(geo(), beam + 0.012);
  const material = createWorldMaterial({ texture, uvScale: [0.5, 0.5], emissive: 0.45, vertexColors: true });
  f.materials.push(material);
  f.body.add(casting(new THREE.Mesh(arm, material)));
  arm.computeBoundingBox();
  const span = arm.boundingBox!;
  const gleam = named(f.root, 'arm-gleam', span.max.y + 0.005, span.min.x, (span.min.z + span.max.z) / 2);
  gleam.userData.run = [span.min.x + 0.04, span.max.x - 0.04];
  put(f, gleam, merge([gem(0.016, 2.6, [1, 0.95, 0.8]), gem(0.012, 2.4, [1, 0.95, 0.8]).rotateZ(Math.PI / 2)]), 'glow');
  return f;
}

/**
 * Turns a weapon's geometry so its length lies along x (its two furthest points, whatever slant it was baked at in the hand), rolls it
 * so its flat lies on the cloth, lays it on a surface at `y` and centres it, a little askew.
 */
export function layAlong(geo: THREE.BufferGeometry, y: number): THREE.BufferGeometry {
  const pos = geo.getAttribute('position');
  const at = (i: number, v: THREE.Vector3): THREE.Vector3 => v.fromBufferAttribute(pos, i);
  const [p, q, v] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const furthest = (from: THREE.Vector3, out: THREE.Vector3): void => {
    let best = -1;
    for (let i = 0; i < pos.count; i++) {
      const d = at(i, v).distanceToSquared(from);
      if (d > best) {
        best = d;
        out.copy(v);
      }
    }
  };
  furthest(at(0, new THREE.Vector3()), p);
  furthest(p, q);
  geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(q.sub(p).normalize(), new THREE.Vector3(1, 0, 0)));
  let [roll, least] = [0, Infinity];
  for (let k = 0; k < 12; k++) { // the roll about its length that leaves it lowest: its flat down (its height read off the points turned, no copy made)
    const [c, s] = [Math.cos((k * Math.PI) / 12), Math.sin((k * Math.PI) / 12)];
    let [lo, hi] = [Infinity, -Infinity];
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i) * c - pos.getZ(i) * s; // rotateX's y
      if (y < lo) lo = y;
      if (y > hi) hi = y;
    }
    if (hi - lo < least) [roll, least] = [(k * Math.PI) / 12, hi - lo];
  }
  geo.rotateX(roll);
  geo.computeBoundingBox();
  const b = geo.boundingBox!;
  return geo.translate(-(b.min.x + b.max.x) / 2, y - b.min.y, -(b.min.z + b.max.z) / 2).rotateY(0.12);
}
