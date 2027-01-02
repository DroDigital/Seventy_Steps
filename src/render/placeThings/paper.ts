/**
 * The paper off Old Zebulon's back (2027-01-02; data/placePeople/zebulon.ts): a sheet out of a ruled pad, folded in four, the pin his daughter put
 * it to his nightshirt with still through it, and what she wrote for whoever should meet him. It is there to be read. Render only.
 */

import * as THREE from 'three';
import { p, stain, stroke, tube, V } from '../curioKit';
import type { ErrandForm } from '../errandCurios';
import { mixRgb, scaleRgb, type Rgb } from '../palette';
import { roundHand, roundLength, type Lay, type XY } from './lettering';
import { skin } from './skin';

const [W, H] = [0.107, 0.138]; // a quarter of the sheet, metres
const PAPER: Rgb = [0.93, 0.89, 0.78];
const WRITING: Rgb = [0.1, 0.11, 0.24]; // blue-black, out of the bottle on the sill
const RULE: Rgb = [0.66, 0.78, 0.92];
const STEEL: Rgb = [0.8, 0.77, 0.66];
const SAYS = ['This is', 'Z. Whateley', 'of Dunwich.', 'He walks.', 'Please telephone,', 'three long.'] as const;
const LINE = 0.0094; // from one rule to the next

const PIN = { x: 0.012, y: 0.0605, long: 0.05, tilt: 0.42 }; // put in aslant, in a hurry, and its one end stands out past the paper

export function pinnedPaper(): ErrandForm {
  const damp = (x: number, y: number): number => Math.max(0, 1 - Math.hypot(x - 0.05, y + 0.06) / 0.04) + 0.7 * Math.max(0, 1 - Math.hypot(x + 0.06, y - 0.01) / 0.025);
  const bend = (x: number, y: number): number => {
    const pinch = Math.exp(-(((x - PIN.x) / 0.02) ** 2) - ((y - PIN.y) / 0.008) ** 2);
    return 0.0035 * Math.sin(x * 26 + 0.5) + 0.0016 * Math.sin(y * 47 + x * 20) + 0.0034 * pinch + 0.084 * Math.max(0, (x / (W / 2)) * 0.5 - (y / (H / 2)) * 0.5 - 0.62) ** 1.4;
  };
  const leaf = (k: number): THREE.BufferGeometry => { // the four thicknesses: folded at the left and at the top, and standing open a little at the other two sides
    const open = [0, 0.0012, 0.0034, 0.0052][k]!;
    const [dx, dy] = [[0, 0], [0.0016, -0.0012], [0.003, -0.0046], [0.0062, -0.0072]][k]!;
    return stain(skin(26, 32, (u, v) => {
      const [x, y] = [(u - 0.5) * W, (v - 0.5) * H];
      const fold = Math.min(1, u * 9) ** 0.5 * Math.min(1, (1 - v) * 11) ** 0.5; // what is folded runs round into the leaf behind it
      const away = 0.0008 * k + open * (0.25 * u + 0.75 * (1 - v)) * (0.5 + 0.5 * u);
      return V(x + dx! * u, y + dy! * (1 - v), bend(x, y) - away * (0.35 + 0.65 * fold));
    }, () => scaleRgb(PAPER, 1 - 0.07 * k)), (x, y, _z, was) => {
      const edge = Math.max(Math.abs(x) / (W / 2), Math.abs(y) / (H / 2));
      const worn = mixRgb(was, [0.6, 0.47, 0.32], Math.max(0, edge - 0.86) * 2.4 + 0.1 * Math.max(0, Math.sin(x * 70 + 1) * Math.sin(y * 52)));
      return mixRgb(worn, [0.42, 0.34, 0.24], Math.min(0.55, damp(x, y) * 0.55));
    });
  };
  const at: Lay = (x, y) => V(x, y, bend(x, y) + 0.0007);
  const foot = (row: number): number => 0.0375 - row * LINE * 1.9;
  const across = (y: number, c: Rgb, wide: number): THREE.BufferGeometry => stroke(Array.from({ length: 11 }, (_, i): XY => [-W / 2 + 0.0012 + (i / 10) * (W - 0.0024), y]), wide, c, at);
  const rules = Array.from({ length: 11 }, (_, i) => across(0.0363 - i * LINE * 0.95, RULE, 0.00036));
  const tall = (W - 0.014) / (Math.max(...SAYS.map(roundLength)) + 0.2); // as large as the longest of her lines allows
  const hand = SAYS.flatMap((text, row) => roundHand(text, -W / 2 + 0.0075 + (row % 2 ? 0.0008 : 0), foot(row), tall, 0.14, 0.05)).map((line) => stroke(line, 0.00058, WRITING, at));
  // The pin: one wire, from the clasp along to the coil and back; its point has gone in and out of the paper, and lies shut in the clasp.
  const set = (g: THREE.BufferGeometry): THREE.BufferGeometry => g.rotateZ(PIN.tilt).translate(PIN.x, PIN.y, bend(PIN.x, PIN.y));
  const L = PIN.long / 2;
  const back = tube([V(-L, 0.0034, 0.0022), V(-L * 0.4, 0.0042, 0.0028), V(L * 0.5, 0.004, 0.0027), V(L, 0.0016, 0.0022)], 0.00062, STEEL, 7, 26);
  const coil = tube(Array.from({ length: 22 }, (_, i) => V(L + 0.0023 + Math.cos(i * 0.62 + 2) * 0.0023, 0.0006 + Math.sin(i * 0.62 + 2) * 0.0023, 0.0026 - i * 0.0001)), 0.0006, STEEL, 7, 90);
  const pointed = tube([V(L, -0.001, 0.0016), V(L * 0.72, -0.0016, 0.0014), V(L * 0.45, -0.0018, -0.0022), V(-L * 0.4, -0.0018, -0.0024), V(-L * 0.66, -0.0014, 0.0014), V(-L * 0.98, 0, 0.0019)], 0.00055, STEEL, 7, 40);
  const clasp = skin(20, 18, (u, v) => {
    const q = u * Math.PI * 2;
    const r = 0.0027 * Math.sqrt(Math.max(0.02, 1 - Math.abs(v * 2 - 1) ** 3.4)) * (1 - 0.12 * v);
    return V(-L - 0.0036 + v * 0.0078, 0.0014 + Math.cos(q) * r * 1.15, 0.0021 + Math.sin(q) * r * 0.55);
  }, () => scaleRgb(STEEL, 1.05));
  const holes = [[L * 0.58, -0.0017], [-L * 0.53, -0.0016]].map(([x, y]) => stroke([[x! - 0.0012, y!], [x! + 0.0012, y!]], 0.0006, [0.3, 0.25, 0.18], (a, b) => V(a, b, 0.0009)));
  return {
    parts: [{ ...p('cloth', [0, 1, 2, 3].map(leaf)), grain: 0 }, p('cloth', [...rules, ...hand, ...holes.map(set)]), p('metal', [back, coil, pointed, clasp].map(set))],
    pose: { way: 'stand', spin: 'sway', from: 0.12, pitch: 0.04, fill: 0.97 }, size: 1.7, on: 'stone', lies: [-1.36, 0, 0.1], lift: 0.014,
  };
}
