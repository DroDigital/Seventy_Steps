/**
 * The built pieces of the rites (round 61; render/setShapes.ts): the totem of stacked faces, the skull on its pole, and the
 * horned tree of the black grove. In the piece's own frame, feet at the origin. Render only: geometry.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createRng } from '../core/rng';
import type { Prop } from '../world/props';
import { box, tileUv, tint } from './meshKit';
import { BASE, mixRgb, scaleRgb, type Rgb } from './palette';
import { roughen, stem } from './propKit';
import type { Piece } from './propShapes';

const merged = (parts: THREE.BufferGeometry[]): THREE.BufferGeometry => mergeGeometries(parts.some((g) => !g.index) ? parts.map((g) => (g.index ? g.toNonIndexed() : g)) : parts);
const BARK: Rgb = scaleRgb(mixRgb(BASE.charcoal, BASE.rust, 0.25), 1.5);
const BONE: Rgb = scaleRgb(BASE.bone, 0.75);

/** A carved ritual totem pole: tapered weathered timber trunk on a ring of stones, four distinct seed-varied carved spirit visages separated by bound collars, restrained recessed ember eyes, and swept notched pinions or bone antlers at its crown. */
export function totem(p: Prop): Piece[] {
  const rng = createRng(p.seed * 41231 + 3);
  const h = p.h * (0.94 + 0.12 * rng());
  const rBase = Math.min(p.w * 0.62, h * 0.115);
  const lean = (rng() - 0.5) * 0.06;
  const leanY = rng() * Math.PI * 2;
  const wood: THREE.BufferGeometry[] = [];
  const trim: THREE.BufferGeometry[] = [];
  const boneParts: THREE.BufferGeometry[] = [];
  const eyes: THREE.BufferGeometry[] = [];
  const dark = scaleRgb(BARK, 0.45);
  const ember: Rgb = [0.82, 0.44, 0.16];

  // Flared root footing & continuous tapered octagonal timber trunk (sunk below y = 0 for lean)
  wood.push(
    tint(tileUv(new THREE.CylinderGeometry(rBase * 1.04, rBase * 1.38, 0.56, 8).translate(0, 0.18, 0), 2, 0.6), scaleRgb(BARK, 0.72)),
    tint(tileUv(roughen(new THREE.CylinderGeometry(rBase * 0.72, rBase * 1.02, h * 0.92, 8, 6).translate(0, 0.25 + h * 0.46, 0), 0.04, p.seed * 0.13, [0, 0, 0], true), rBase * 5, h), BARK),
  );
  // Ring of rough fieldstones heaped about the foot
  const stoneC = scaleRgb(BASE.seaGrey, 1.15);
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2 + rng() * 0.35;
    const rr = rBase * (1.28 + rng() * 0.25);
    const sz = 0.14 + rng() * 0.08;
    boneParts.push(tint(new THREE.IcosahedronGeometry(sz, 0).scale(1.3, 0.65, 1).rotateY(rng() * 3).translate(Math.cos(a) * rr, sz * 0.32, Math.sin(a) * rr), scaleRgb(stoneC, 0.8 + 0.2 * (k % 2))));
  }

  // Four stacked carved visages along the trunk, shuffled by seed
  const tiers = 4;
  const tierH = (h * 0.78) / tiers;
  const startY = 0.42;
  const litTier = 1 + (p.seed % 2); // only one focal mask glows faintly with ember eyes
  for (let i = 0; i < tiers; i++) {
    const t = i / (tiers - 1);
    const y = startY + (i + 0.5) * tierH;
    const r = rBase * (1.0 - 0.22 * t);
    const turn = (rng() - 0.5) * 0.28;
    const tone = scaleRgb(BARK, 0.88 + 0.18 * (i % 2));
    const maskKind = (p.seed + i * 3) % 4;
    const put = (g: THREE.BufferGeometry): THREE.BufferGeometry => g.rotateY(turn).translate(0, y, 0);

    // Carved collar band / cord binding below each tier
    wood.push(tint(new THREE.CylinderGeometry(r * 1.14, r * 1.14, tierH * 0.1, 8).translate(0, y - tierH * 0.46, 0), scaleRgb(BARK, 0.65)));
    // Carved mask face block wrapping the front of the pole
    wood.push(put(tileUv(box(r * 1.72, tierH * 0.76, r * 0.82, 0, 0, r * 0.56, tone), r * 2, tierH)));
    // Heavy projecting carved brow ridge
    wood.push(put(box(r * 1.88, tierH * 0.15, r * 0.44, 0, tierH * 0.22, r * 0.9, scaleRgb(tone, 1.14))));
    // Shadowed carved eye hollows
    for (const e of [-1, 1]) trim.push(put(box(r * 0.46, tierH * 0.15, 0.06, e * r * 0.44, tierH * 0.08, r * 0.98, dark)));
    if (i === litTier || i === tiers - 1) {
      for (const e of [-1, 1]) eyes.push(put(tint(new THREE.OctahedronGeometry(r * 0.1, 0).scale(1.2, 0.7, 0.6).translate(e * r * 0.44, tierH * 0.08, r * 1.02), ember)));
    }
    if (maskKind === 0) { // Serpent visage: flared cobra hood cheeks + wide fanged maw
      for (const e of [-1, 1]) {
        wood.push(put(box(r * 0.42, tierH * 0.62, r * 0.24, 0, 0, 0, scaleRgb(tone, 0.92)).rotateY(-e * 0.35).translate(e * r * 1.02, -tierH * 0.02, r * 0.62)));
        boneParts.push(put(tint(new THREE.ConeGeometry(r * 0.08, tierH * 0.2, 4).rotateX(Math.PI).translate(e * r * 0.34, -tierH * 0.16, r * 1.04), BONE)));
      }
      trim.push(put(box(r * 0.96, tierH * 0.18, 0.06, 0, -tierH * 0.18, r * 0.98, dark)));
    } else if (maskKind === 1) { // Horned beast: jutting snout + sweeping side horns
      wood.push(put(box(r * 0.76, tierH * 0.28, r * 0.64, 0, -tierH * 0.12, r * 1.04, scaleRgb(tone, 1.1))));
      for (const e of [-1, 1]) boneParts.push(put(stem([e * r * 0.78, tierH * 0.22, r * 0.5], [e * r * 1.55, tierH * 0.48, r * 0.76], r * 0.14, r * 0.04, 8, BONE)));
    } else if (maskKind === 2) { // Night-owl / crow: hooked downward beak + tufted brow horns
      wood.push(put(tint(new THREE.ConeGeometry(r * 0.28, tierH * 0.42, 4).rotateX(Math.PI * 0.68).translate(0, -tierH * 0.06, r * 1.12), scaleRgb(tone, 1.2))));
      for (const e of [-1, 1]) wood.push(put(box(r * 0.22, tierH * 0.28, r * 0.2, 0, 0, 0, scaleRgb(tone, 1.08)).rotateZ(-e * 0.35).translate(e * r * 0.74, tierH * 0.34, r * 0.78)));
    } else { // Hollow watcher: gaunt grooved cheeks + gaping oval mouth
      trim.push(put(box(r * 0.48, tierH * 0.3, 0.06, 0, -tierH * 0.16, r * 0.98, dark)));
      for (const e of [-1, 1]) trim.push(put(box(r * 0.1, tierH * 0.44, 0.05, e * r * 0.66, -tierH * 0.06, r * 0.97, dark)));
    }
  }

  // Crown ornament: serrated swept wooden pinions OR branched bone antlers (varied by seed)
  const topY = startY + tiers * tierH + 0.08;
  wood.push(tint(new THREE.CylinderGeometry(rBase * 0.46, rBase * 0.78, tierH * 0.35, 8).translate(0, topY + tierH * 0.12, 0), scaleRgb(BARK, 0.95)));
  if (p.seed % 3 !== 0) { // Swept notched ritual wings (3 stepped feathers per side, rotated at origin before translating)
    for (const e of [-1, 1]) {
      for (let f = 0; f < 3; f++) {
        const len = rBase * (2.6 - f * 0.45);
        const feather = tileUv(box(len, tierH * 0.22, rBase * (0.24 - f * 0.05), 0, 0, 0, // (2026-12-22: each thinner than the one over it: they lap, and their faces were one plane)
          scaleRgb(BARK, 1.16 - f * 0.1)), len, 0.3)
          .rotateZ(e * (0.28 - f * 0.08))
          .translate(e * (rBase * 0.5 + len * 0.45), topY + tierH * (0.36 - f * 0.18), 0);
        wood.push(feather);
      }
    }
  } else { // Branching bone antler crown
    for (const e of [-1, 1]) {
      boneParts.push(
        stem([e * rBase * 0.32, topY + 0.1, 0], [e * rBase * 1.4, topY + tierH * 0.68, 0.06], rBase * 0.16, rBase * 0.08, 8, BONE),
        stem([e * rBase * 1.4, topY + tierH * 0.68, 0.06], [e * rBase * 1.85, topY + tierH * 1.15, -0.05], rBase * 0.08, rBase * 0.03, 8, BONE),
        stem([e * rBase * 0.95, topY + tierH * 0.44, 0.03], [e * rBase * 1.05, topY + tierH * 0.96, 0.18], rBase * 0.08, rBase * 0.03, 8, BONE),
      );
    }
  }

  const tilt = (g: THREE.BufferGeometry): THREE.BufferGeometry => g.rotateY(-leanY).rotateZ(lean).rotateY(leanY);
  return [
    { mat: 'wood', geo: tilt(merged(wood)) },
    { mat: 'trim', geo: tilt(merged(trim)) },
    { mat: 'stone', geo: tilt(merged(boneParts)) },
    { mat: 'glow', geo: tilt(merged(eyes)) },
  ];
}

/**
 * A skull on a pole, antlered: what the sabbat sets about its fire. Round 117: the pole bound with cords at its crosspiece, small bones
 * and rags hung from the crosspiece's ends on their strings, a jaw under the skull, and a ring of stones heaped about its foot.
 */
export function skullPole(p: Prop): Piece[] {
  const h = p.h;
  const cylGeo = (r0: number, r1: number, len: number, c: Rgb): THREE.BufferGeometry => tint(tileUv(new THREE.CylinderGeometry(r1, r0, len, 8).translate(0, len / 2, 0), 1, len), c);
  const wood = [cylGeo(0.1, 0.07, h, BARK), box(0.5, 0.05, 0.05, 0, h * 0.62, 0, BARK), box(0.05, 0.05, 0.4, 0, h * 0.5, 0, BARK)];
  for (const y of [h * 0.6, h * 0.64, h * 0.48]) wood.push(tint(new THREE.CylinderGeometry(0.095, 0.095, 0.03, 8).translate(0, y, 0), scaleRgb(BARK, 0.6))); // the cords that bind it
  const bone: THREE.BufferGeometry[] = [
    tint(new THREE.SphereGeometry(0.24, 14, 10).scale(1, 0.9, 1.15).translate(0, h + 0.1, 0), BONE),
    box(0.2, 0.12, 0.2, 0, h - 0.06, 0.16, BONE),
    box(0.22, 0.05, 0.16, 0, h - 0.17, 0.12, scaleRgb(BONE, 0.9)), // its jaw
  ];
  for (const e of [-1, 1]) {
    bone.push(cylGeo(0.05, 0.02, 0.7, BONE).rotateZ(e * 0.7).translate(e * 0.14, h + 0.2, 0), cylGeo(0.035, 0.015, 0.4, BONE).rotateZ(e * 1.1).translate(e * 0.4, h + 0.55, 0));
    wood.push(box(0.012, 0.3, 0.012, e * 0.24, h * 0.62 - 0.15, 0, scaleRgb(BARK, 0.7)), box(0.012, 0.22, 0.012, 0, h * 0.5 - 0.11, e * 0.19, scaleRgb(BARK, 0.7))); // strings
    bone.push(box(0.03, 0.16, 0.03, e * 0.24, h * 0.62 - 0.38, 0, BONE), box(0.03, 0.12, 0.03, 0, h * 0.5 - 0.28, e * 0.19, BONE)); // and the small bones on them
  }
  const stones: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 6; k++) { // a ring of stones heaped about its foot
    const a = (k / 6) * Math.PI * 2 + p.seed * 0.3;
    stones.push(tint(new THREE.IcosahedronGeometry(0.13 + 0.04 * (k % 3), 0).scale(1.2, 0.7, 1).translate(Math.cos(a) * 0.3, 0.06, Math.sin(a) * 0.3), scaleRgb(BASE.seaGrey, 1.2 + 0.1 * (k % 2))));
  }
  return [{ mat: 'wood', geo: merged(wood) }, { mat: 'stone', geo: merged([...bone, ...stones]) }];
}

/** The horned tree of the black grove: a trunk that swells at its foot, and limbs that climb and fork like antlers. */
export function hornTree(p: Prop): Piece[] {
  const h = p.h;
  const limb = (len: number, r: number, yaw: number, lean: number, y: number): THREE.BufferGeometry[] => {
    const out: THREE.BufferGeometry[] = [];
    let [x, yy, z, a, b] = [0, y, 0, yaw, lean];
    for (let seg = 0; seg < 3; seg++) {
      const l = len / (seg + 1.4);
      const g = tint(tileUv(new THREE.CylinderGeometry(r * 0.6, r, l, 8).translate(0, l / 2, 0), Math.PI * r * 1.6, l), BARK).rotateX(b).rotateY(a).translate(x, yy, z);
      out.push(g);
      [x, yy, z] = [x + Math.sin(a) * Math.sin(b) * l, yy + Math.cos(b) * l, z + Math.cos(a) * Math.sin(b) * l];
      a += seg % 2 ? 0.5 : -0.5; // forks
      b = Math.max(0.2, b * 0.7);
      r *= 0.6;
    }
    return out;
  };
  const parts = [tint(tileUv(new THREE.CylinderGeometry(p.w * 0.5, p.w * 1.6, 0.8, 14).translate(0, 0.4, 0), Math.PI * p.w * 2.1, 0.8), scaleRgb(BARK, 0.8)), tint(tileUv(new THREE.CylinderGeometry(p.w * 0.35, p.w * 0.55, h * 0.75, 14, 4).translate(0, 0.8 + h * 0.375, 0), Math.PI * p.w * 0.9, h * 0.75), BARK)];
  for (let k = 0; k < 7; k++) parts.push(...limb(h * 0.4, p.w * 0.28, k * 2.4 + p.seed * 0.001, 0.5 + 0.25 * (k % 3), h * (0.55 + 0.05 * k)));
  return [{ mat: 'bark', geo: merged(parts) }];
}
