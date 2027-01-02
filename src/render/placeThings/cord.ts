/**
 * The slave's cord (2027-01-02; data/placePeople/tla_yub.ts): off the mantle T'la-yub went "disguised in slaves' garments" in (The Mound), coarse and
 * brown, and closed by the knot he tied under her chin himself, "a fisherman's knot. We tie it at Luarca, and nobody ties it here." The knot is
 * the whole matter, and is a true one (knots.ts); nobody has undone it, and the ends are as his knife left them. Render only.
 */

import * as THREE from 'three';
import { chance, p, tube, V } from '../curioKit';
import type { ErrandForm } from '../errandCurios';
import { scaleRgb, type Rgb } from '../palette';
import { KNOTS } from './knots';
import { cord } from './skin';

const HEMP: Rgb = [0.68, 0.48, 0.29];
const THICK = 0.0076; // metres: a coarse cord

export function slavesCord(): ErrandForm {
  const [a, b] = KNOTS.fishers.map((row) => row.filter(([x], i) => i > 8 || Math.abs(x) < 3).map(([x, y, z]) => V(x, y, z).multiplyScalar(THICK))) as [THREE.Vector3[], THREE.Vector3[]];
  const R = { x: 0.068, y: 0.08 }; // the loop it is closed into, as a collar has shaped it
  const round = Array.from({ length: 15 }, (_, i) => {
    const q = ((i + 1.5) / 17) * Math.PI * 2 - Math.PI / 2; // from the right of the knot over the top to the left of it
    return V(Math.cos(q) * R.x * (1 + 0.05 * Math.sin(q * 3 + 1)), R.y * 0.995 + Math.sin(q) * R.y * (1 + 0.03 * Math.cos(q) * Math.sin(q * 2 + 0.4)), 0.005 * Math.sin(q * 2 + 0.5) + 0.0035 * Math.sin(q * 5));
  });
  const way = new THREE.CatmullRomCurve3([...[...b].reverse(), ...round, ...a]); // one cord, from the one end through the knot, round and back into it
  const soil = (at: THREE.Vector3): number => 0.86 + 0.14 * Math.sin(at.x * 90 + at.y * 70) - 0.16 * Math.max(0, (at.y - 0.11) / 0.05); // dark where it lay about a neck
  const laid = cord(way, THICK / 2, HEMP, { lay: 6.4, hairs: 330, seed: 3, soil, step: 0.42 });
  const frayed = [b, a].flatMap((row, k) => { // each end a little brush
    const [tip, before] = [row.at(-1)!, row.at(-3)!];
    const on = tip.clone().sub(before).normalize();
    return Array.from({ length: 22 }, (_, i) => {
      const q = chance(i, 221 + k) * Math.PI * 2;
      const r = Math.sqrt(chance(i, 223 + k)) * THICK * 0.42;
      const side = V(0, Math.cos(q), Math.sin(q));
      const l = 0.003 + 0.0035 * chance(i, 225 + k);
      return tube([tip.clone().addScaledVector(side, r).addScaledVector(on, -0.001), tip.clone().addScaledVector(side, r * 1.25).addScaledVector(on, l * 0.6), tip.clone().addScaledVector(side, r * 1.7).addScaledVector(on, l)], 0.00045, scaleRgb(HEMP, 0.85 + 0.5 * chance(i, 227 + k)), 4, 5, 0.5);
    });
  });
  return {
    parts: [p('cloth', [...laid, ...frayed])],
    pose: { way: 'stand', spin: 'sway', from: 0.1, pitch: 0.06, fill: 0.95 }, size: 1.6, on: 'stone', lies: [-Math.PI / 2, 0, 0.3], lift: 0.008,
  };
}
