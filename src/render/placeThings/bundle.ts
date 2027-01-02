/**
 * The last of the Old Ones' bundle (2027-01-02; data/placePeople/old_one.ts): what was left of the sixth of those Lake cut up, done up by one of its
 * own kind in the tent-cloth that lay about the camp, "Stiff canvas, longer than I am, corded in five places. The knots are all alike." Nobody is
 * told what is in it, and nothing of it hangs out: one sees a barrel, and that five ridges run down it. Render only.
 */

import * as THREE from 'three';
import { BRASS, chance, p, tube, V } from '../curioKit';
import type { ErrandForm } from '../errandCurios';
import { tint } from '../meshKit';
import { mixRgb, scaleRgb, type Rgb } from '../palette';
import { KNOTS } from './knots';
import { closed, cord, skin } from './skin';

const LONG = 1.96; // metres, longer than a man
const CANVAS: Rgb = [0.68, 0.61, 0.48];
const FROST: Rgb = [0.86, 0.9, 0.95];
const ROPE: Rgb = [0.84, 0.72, 0.5];
const CORDS = [-0.78, -0.4, 0, 0.4, 0.78] as const; // metres from its middle
const CORD = 0.0112; // the cord's radius

const TAU = Math.PI * 2;
const near = (x: number, at: number, wide: number): number => Math.exp(-(((x - at) / wide) ** 2));

/** How far its cloth stands from its middle line, `x` along it and `a` about it. */
function out(x: number, a: number): number {
  const end = Math.abs(x) / (LONG / 2);
  const barrel = 0.255 * (1 - 0.44 * end ** 2); // what is in it
  const ridge = Math.abs(Math.cos(a * 2.5 - 0.35)); // five of them, and the cloth drawn straight from one to the next
  const within = barrel * (0.83 + 0.27 * ridge ** 2.6);
  const tied = Math.max(...CORDS.map((c) => near(x, c, 0.034)));
  const pleat = Math.sin(a * 17 + 2.1 * Math.sin(a * 3) + x * 2) * 0.6 + 0.4 * Math.sin(a * 29 + x * 5);
  const about = Math.max(...CORDS.map((c) => near(x, c, 0.1)));
  const slack = 0.006 * Math.sin(x * 21 + a * 2) * Math.sin(a * 4 - x * 9) + 0.004 * Math.sin(x * 43 - a * 7); // stiff, it keeps what folds it was given
  const closing = Math.sqrt(Math.max(0, 1 - Math.max(0, (end - 0.93) / 0.07) ** 2.6)); // folded in at its ends
  return (within * (1 - 0.17 * tied) + 0.0075 * pleat * about + slack * (1 - tied)) * Math.max(0.02, closing);
}
/** The edge of the sheet, which goes round it a little aslant from end to end. */
const hem = (x: number): number => 1.02 + 0.32 * x + 0.05 * Math.sin(x * 7);

export function tentCloth(fine: boolean): ErrandForm {
  const [nu, nv] = fine ? [150, 230] : [72, 96];
  const at = (x: number, a: number, over = 0): THREE.Vector3 => {
    const r = out(x, a) + over;
    return V(x, Math.cos(a) * r, Math.sin(a) * r);
  };
  const along = (v: number): number => { // (more rows where the ends are drawn in)
    const s = v * 2 - 1;
    return (LONG / 2) * Math.sign(s) * (1 - (1 - Math.abs(s)) ** 1.25);
  };
  const cloth = closed(skin(nu, nv, (u, v) => {
    const [x, a] = [along(v), u * TAU];
    const past = (((a - hem(x)) % TAU) + TAU) % TAU; // the sheet laps over itself from its hem on
    return at(x, a, 0.0075 * (past < 0.9 ? 1 - past / 0.9 : 0));
  }, (u, v) => {
    const [x, a] = [along(v), u * TAU];
    const r = out(x, a);
    const hollow = Math.min(1, Math.max(0, 0.5 + (r - (out(x, a + 0.09) + out(x, a - 0.09)) / 2) * 95)); // dark in its folds
    const weather = 0.5 + 0.5 * Math.sin(x * 8 + 2 * Math.sin(a)) * Math.sin(a * 2 + 1);
    const grain = 0.94 + 0.12 * chance(Math.round(u * nu) * 7 + Math.round(v * nv) * 131, 241);
    const rime = Math.max(0, Math.cos(a)) * 0.5 + 0.55 * hollow - 0.42 + 0.3 * (chance(Math.round(u * nu) * 3 + Math.round(v * nv) * 57, 242) - 0.5);
    const c = mixRgb(scaleRgb(CANVAS, 0.52 + 0.6 * hollow), [0.34, 0.33, 0.33], weather * 0.35);
    return scaleRgb(mixRgb(c, FROST, Math.min(0.72, Math.max(0, rime) * 1.25)), grain);
  }), nu, nv);
  // Its hem: turned over and sewn, with the eyes a tent's rope goes through.
  const [from, to] = [-LONG / 2 + 0.11, LONG / 2 - 0.11];
  const edge = (t: number, off: number, over: number): THREE.Vector3 => at(from + (to - from) * t, hem(from + (to - from) * t) + off, over);
  const turned = skin(4, 150, (u, v) => edge(v, -0.012 + u * 0.16, 0.0105 - 0.004 * Math.abs(u * 2 - 1) ** 4 + 0.001 * Math.sin(v * 90)), (u, v) => mixRgb(scaleRgb(CANVAS, (u < 0.1 ? 0.6 : 1.02) + 0.06 * Math.sin(v * 200)), FROST, 0.26 * Math.max(0, Math.sin(v * 31) * Math.sin(u * 3))));
  const sewn = Array.from({ length: 120 }, (_, i) => tube([edge(i / 120, 0.118, 0.0112), edge((i + 0.3) / 120, 0.118, 0.0128), edge((i + 0.6) / 120, 0.118, 0.0112)], 0.0011, [0.72, 0.67, 0.54], 4, 4));
  const eyes = Array.from({ length: 8 }, (_, i) => 0.05 + (i / 7) * 0.9).filter((t) => CORDS.every((c) => Math.abs(from + (to - from) * t - c) > 0.04)).map((t) => {
    const [o, n] = [edge(t, 0.056, 0.0118), edge(t, 0.056, 1)];
    const turn = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), n.sub(o).normalize());
    return {
      ring: tint(new THREE.TorusGeometry(0.0098, 0.0031, 7, 18).applyQuaternion(turn).translate(o.x, o.y, o.z), scaleRgb(BRASS, 0.8)),
      hole: tint(new THREE.CircleGeometry(0.0085, 14).applyQuaternion(turn).translate(o.x, o.y, o.z), [0.06, 0.05, 0.05]),
    };
  });
  // The cords: twice round each time, and the same knot five times over in the same place, as whoever has done it once does it again.
  const WHERE = 0.62; // the knots' place about it, toward whoever looks
  const ties = CORDS.flatMap((c, k) => {
    const [a, b] = KNOTS.reef.map((row) => row.map(([x, y, z]): THREE.Vector3 => {
      const d = CORD * 2;
      const q = WHERE + (x * d) / out(c, WHERE); // the knot is laid about the barrel, x round it and y along it
      const r = out(c, q) + CORD * 1.55 + z * d;
      return V(c + y * d, Math.cos(q) * r, Math.sin(q) * r);
    })) as [THREE.Vector3[], THREE.Vector3[]];
    const reach = (Math.max(...KNOTS.reef[0].map(([x]) => -x)) * CORD * 2) / out(c, WHERE);
    const round = Array.from({ length: 52 }, (_, i) => { // from the one end of the knot twice round the barrel to the other
      const s = (i + 1) / 53;
      return at(c - CORD * 1.1 * (s * 2 - 1) * (1 - 0.5 * near(s, 0, 0.08)), WHERE + reach + s * (2 * TAU - 2 * reach), CORD * 0.75);
    });
    return cord(new THREE.CatmullRomCurve3([...[...b].reverse(), ...round, ...a]), CORD, ROPE, { lay: 6.6, hairs: fine ? 24 : 0, seed: 10 + k, step: fine ? 0.9 : 1.6, soil: (q) => 0.95 + 0.2 * Math.max(0, q.y / 0.2) });
  });
  const laid = (g: THREE.BufferGeometry): THREE.BufferGeometry => g.rotateX(0.35).rotateZ(-0.5);
  return {
    parts: [p('cloth', [cloth, turned, ...sewn].map(laid)), p('cloth', ties.map(laid)), p('metal', eyes.map((e) => laid(e.ring))), p('cloth', eyes.map((e) => laid(e.hole)))],
    pose: { way: 'stand', spin: 'sway', from: 0.22, pitch: 0.16, fill: 0.96 }, size: 0.46, on: 'ground', lies: [0, 0, 0.5], // (it is handed over and never lies anywhere to be found; if it ever did, the ring of chalk would be about a small likeness)
  };
}
