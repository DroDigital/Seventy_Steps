/**
 * Hatheg-Kla's own pieces ("The Other Gods"; 2026-12-12; world/places/othergods.ts stands them): the moon as Barzai saw it last, "the
 * moon is dark, and the gods dance in the night ... upon the moon hath sunk an eclipse foretold in no books of men or of earth's gods",
 * a black disc with a thread of light about its rim and a corona that turns; and what the Other Gods did to him, "Merciful gods of
 * earth, I am falling into the sky!": the stones and the ice of the summit torn loose and rising about the peak's axis toward the dark
 * moon, each turning about it, and among them the wise man himself. A stone or the man is one piece that stands `p.w` metres out from
 * its own origin and turns about it, so the planner stands each at the column's axis, at its own height. Render only: geometry.
 */

import * as THREE from 'three';
import type { Prop } from '../../world/props';
import { loft } from '../bodyKit';
import { tint } from '../meshKit';
import { moving } from '../motion';
import { scaleRgb, type Rgb } from '../palette';
import type { Piece } from '../propShapes';
import { stem } from '../propKit';
import { stone } from '../workKit';
import { ball, blade, fuse, rnd, stoneLump, type V3 } from './kitPlacesC';

const PALE: Rgb = [0.86, 0.89, 1];
const NIGHT: Rgb = [0.012, 0.012, 0.03];

/** The dark moon: its disc `0.76 p.w` in radius, its middle half of `p.h` up, its face toward +z; the corona in two layers that turn against one another. */
export function hkEclipse(p: Prop): Piece[] {
  const R = p.w * 0.76;
  const y = p.h / 2;
  const disc = tint(new THREE.SphereGeometry(R, 40, 20).scale(1, 1, 0.1), NIGHT).translate(0, y, 0);
  const rim = tint(new THREE.TorusGeometry(R * 1.006, R * 0.026, 6, 72), [1, 1, 1]).translate(0, y, 0.05);
  const bead = ball(R * 0.05, Math.cos(2.2) * R * 1.01, y + Math.sin(2.2) * R * 1.01, 0.1, [1, 1, 1], [1, 1, 0.6], 1); // the last of the light, at one point of the rim
  const rays = (n: number, salt: number, reach: number, z: number): THREE.BufferGeometry => {
    const out: THREE.BufferGeometry[] = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + rnd(p.seed + salt, i) * 0.2;
      const L = R * (0.16 + rnd(p.seed + salt, i + 40) ** 2 * reach);
      const from: V3 = [Math.cos(a) * R * 0.97, y + Math.sin(a) * R * 0.97, z];
      const to: V3 = [Math.cos(a) * (R + L), y + Math.sin(a) * (R + L), z];
      out.push(blade(from, to, R * (0.1 + rnd(p.seed + salt, i + 80) * 0.14), R * 0.01, [-Math.sin(a), Math.cos(a), 0], scaleRgb(PALE, 0.95), scaleRgb(PALE, 0.22)));
    }
    return fuse(out);
  };
  return [
    { mat: 'glow', geo: fuse([disc, rim, bead]) },
    { mat: 'glow', geo: moving(rays(34, 1, 0.9, -0.3), { pivot: [0, y, 0], axis: [0, 0, 1], spin: 0.02 }) },
    { mat: 'glow', geo: moving(rays(22, 2, 0.5, -0.2), { pivot: [0, y, 0], axis: [0, 0, 1], spin: -0.013 }) },
  ];
}

/** A stone of the summit, or (`v` 1) a tooth of its ice, torn loose and rising: `p.h` across, `p.w` out from the axis it turns about. */
export function hkSkystone(p: Prop): Piece[] {
  const [r, out] = [p.h / 2, p.w];
  const ice = p.set?.v === 1;
  const c = ice ? scaleRgb([0.84, 0.9, 1], 1.1) : stone(p, 0.9 + rnd(p.seed, 1) * 0.3);
  const g = ice
    ? fuse([tint(new THREE.ConeGeometry(r * 0.5, r * 2.6, 5).rotateZ(0.5 + rnd(p.seed, 2)), c).translate(0, r * 1.2, 0), tint(new THREE.ConeGeometry(r * 0.3, r * 1.5, 4).rotateZ(-0.9), scaleRgb(c, 0.85)).translate(r * 0.3, r * 0.9, 0.1)])
    : fuse([stoneLump(r, 0, r * 0.82, 0, c, p.seed, 0.26, [1, 0.8 + rnd(p.seed, 3) * 0.3, 0.7 + rnd(p.seed, 4) * 0.5]), stoneLump(r * 0.4, r * 1.2, r * 0.5, r * 0.3, scaleRgb(c, 0.9), p.seed + 9, 0.3)]);
  g.computeBoundingBox();
  g.translate(0, -g.boundingBox!.min.y, 0); // (its foot at its own origin's height: it is stood where it hangs)
  const dir = p.seed % 5 === 0 ? -1 : 1;
  return [{ mat: 'rock', geo: moving(g.translate(out, 0, 0), { pivot: [0, 0, 0], spin: dir * (0.035 + rnd(p.seed, 5) * 0.05), phase: p.seed * 1.3, bob: 0.5 + rnd(p.seed, 6) * 0.5, bobRate: 0.22 + rnd(p.seed, 7) * 0.2 }) }];
}

/** Barzai the Wise, falling into the sky: a robed man a little under two metres, his feet toward the moon, his arms and his beard streaming back at the earth. */
export function hkBarzai(p: Prop): Piece[] {
  const k = p.h / 2.4;
  const robe: Rgb = [0.84, 0.8, 0.66];
  const parts: THREE.BufferGeometry[] = [];
  parts.push(loft([{ y: 0, rx: 0.5, rz: 0.4 }, { y: 0.5, rx: 0.34, rz: 0.3 }, { y: 1.0, rx: 0.26, rz: 0.2 }, { y: 1.38, rx: 0.24, rz: 0.17 }, { y: 1.5, rx: 0.1, rz: 0.09 }], robe, 8, 2.2)); // the robe, its skirt blown wide
  parts.push(ball(0.13, 0, 1.63, 0.02, [0.8, 0.66, 0.54], [1, 1.15, 1], 1)); // the head
  parts.push(blade([0, 1.56, 0.1], [0.05, 1.16, 0.3], 0.14, 0.02, [1, 0, 0], [0.92, 0.92, 0.9])); // the beard
  for (const s of [-1, 1]) {
    parts.push(stem([s * 0.22, 1.36, 0], [s * 0.5, 1.75, 0.12], 0.075, 0.06, 6, robe), stem([s * 0.5, 1.75, 0.12], [s * 0.62, 2.2, 0.05], 0.06, 0.035, 6, robe)); // the arms flung up
    parts.push(blade([s * 0.3, 1.4, 0], [s * 0.66, 1.05, -0.1], 0.3, 0.1, [0, 0.4, 1], scaleRgb(robe, 0.9), scaleRgb(robe, 0.7))); // the sleeves
  }
  parts.push(stem([0.26, 0.2, 0.1], [0.6, 2.3, -0.1], 0.022, 0.018, 5, [0.4, 0.33, 0.27])); // his staff, going with him
  const g = fuse(parts).scale(k, k, k).rotateZ(Math.PI * 0.86).rotateY(0.6); // his head toward the earth
  g.computeBoundingBox();
  g.translate(p.w, -g.boundingBox!.min.y, 0);
  return [{ mat: 'cloth', geo: moving(g, { pivot: [0, 0, 0], spin: 0.06, phase: 2, bob: 0.7, bobRate: 0.3 }) }];
}
