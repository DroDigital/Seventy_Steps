/**
 * A compartment of a day coach (2026-12-25; 2026-12-26, asked for: the film's things less crude): mahogany panels with the line's resorts on them, two sprung seats in figured plush with a linen
 * cloth where heads rest, the racks with their nets, a door to the corridor with its blind down and a light behind it, a blind and a strap at the window. Render only.
 */

import * as THREE from 'three';
import type { Rgb } from '../palette';
import { cornice, panelled } from './panelling';
import { partOf, prop } from './propModel';
import { BRASS, rod, turned } from './furnish';
import { casts, pierced, sash, sheet, slab, type Kit, type Opening } from './setKit';
import { headCloth, resort } from './views';

export const [LEFT, RIGHT, END, HIGH] = [-1, 1.3, 1.2, 2.3];
export const PANE: Opening = { x: 0, wide: 1.4, sill: 0.88, head: 1.86 };
const MAHOGANY: Rgb = [0.4, 0.23, 0.15];
const DEEP: Rgb = [0.27, 0.15, 0.1];
const PLUSH: Rgb = [0.2, 0.29, 0.23];
const STRING: Rgb = [0.5, 0.42, 0.3];
const [MID, WIDE] = [(LEFT + RIGHT) / 2, RIGHT - LEFT];
const [SEAT, TOP] = [0.44, 1.34]; // the foot of a seat's back, and its head

/** How far from the compartment's middle a seat's back stands, at `x` along it and `y` over the floor: in flutes from its seat to the roll along its head. */
function back(x: number, y: number): number {
  const [u, v] = [(x - LEFT) / WIDE, (y - SEAT) / (TOP - SEAT)];
  const e = Math.min(1, Math.min(u, 1 - u) * 26, v * 14);
  const roll = 0.045 * Math.exp(-(((v - 0.92) / 0.075) ** 2)); // the roll
  const seam = 0.02 * Math.exp(-(((v - 0.82) / 0.012) ** 2));
  const flutes = v < 0.82 ? 0.017 * Math.abs(Math.sin((x - LEFT) * (Math.PI / 0.115))) ** 0.55 * Math.min(1, (0.82 - v) * 16) : 0;
  const rounds = v > 0.9 ? 0.075 * (1 - Math.sqrt(Math.max(0, 1 - ((v - 0.9) / 0.1) ** 2))) : 0;
  return END - 0.035 - 0.115 * Math.sqrt(Math.max(0, e)) - roll + seam - flutes + rounds + 0.012 * Math.sin(Math.PI * v) * -1;
}

/** Where linen hung over it lies: on the crests of its flutes, sinking a little between them, and over its seam. */
function draped(x: number, y: number): number {
  let crest = Infinity;
  for (let i = -3; i <= 3; i++) for (const dy of [-0.014, 0, 0.014]) crest = Math.min(crest, back(x + i * 0.02, Math.min(TOP - 0.004, y + dy)));
  return crest + 0.15 * (back(x, Math.min(TOP - 0.004, y)) - crest);
}

/** The net of a rack: cords both ways aslant from its rail to the wall, hanging a little. */
function net(z: (k: number) => number): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = [];
  const [y0, y1, step] = [1.795, 1.86, 0.062];
  const at = (x: number, k: number): [number, number, number] => [x, y0 + (y1 - y0) * k - 0.045 * Math.sin(Math.PI * k) * (0.8 + 0.2 * Math.sin(x * 7)), z(k)];
  for (const s of [-1, 1])
    for (let x = LEFT - 0.36; x < RIGHT + 0.36; x += step) {
      const cord = [0, 0.25, 0.5, 0.75, 1].map((k) => [x + s * 0.34 * k, k] as const).filter(([a]) => a > LEFT + 0.01 && a < RIGHT - 0.01);
      for (let i = 1; i < cord.length; i++) out.push(rod(at(...cord[i - 1]), at(...cord[i]), 0.0017, STRING, 4));
    }
  return out;
}

function seat(kit: Kit, s: 1 | -1): void {
  const z = (off: number): number => s * off;
  const between = (a: number, b: number): [number, number] => [Math.min(z(a), z(b)), Math.max(z(a), z(b))];
  kit.lay('polish', slab(LEFT, RIGHT, 0.05, 0.27, ...between(0.64, END), DEEP), slab(LEFT, RIGHT, 0.27, 0.3, ...between(0.6, END), MAHOGANY, 0.012));
  kit.lay('polish', slab(LEFT, RIGHT, 0, 0.05, ...between(0.7, END), DEEP));
  // its cushion, a roll along its front edge
  kit.lay('plush', sheet(60, 20, (u, v) => {
    const e = Math.min(1, Math.min(u, 1 - u) * 24, v * 16);
    const roll = 0.022 * Math.exp(-(((v - 0.1) / 0.07) ** 2)) - 0.012 * Math.exp(-(((v - 0.22) / 0.018) ** 2));
    const x = LEFT + WIDE * u;
    const flutes = v > 0.24 ? 0.012 * Math.abs(Math.sin((x - LEFT) * (Math.PI / 0.115))) ** 0.55 * Math.min(1, (v - 0.24) * 14) : 0;
    const off = 0.585 + (END - 0.585) * v;
    return [s < 0 ? x : LEFT + RIGHT - x, 0.3 + 0.155 * Math.sqrt(Math.max(0, e)) + roll + flutes - 0.02 * Math.sin(Math.PI * v), -s * -off];
  }, PLUSH));
  kit.lay('plush', sheet(120, 60, (u, v) => {
    const [x, y] = [LEFT + WIDE * u, SEAT + (TOP - SEAT) * v];
    return [s < 0 ? x : LEFT + RIGHT - x, y, s * back(x, y)];
  }, PLUSH));
  kit.lay('polish', slab(LEFT, RIGHT, TOP - 0.02, TOP + 0.02, ...between(END - 0.1, END), MAHOGANY, 0.008));
  // the rest for an arm, by the window and by the door
  for (const x of [LEFT + 0.035, RIGHT - 0.035]) {
    kit.lay('polish', slab(x - 0.03, x + 0.03, 0.3, 0.68, ...between(0.94, END), MAHOGANY), slab(x - 0.034, x + 0.034, 0.655, 0.69, ...between(0.66, END), MAHOGANY, 0.014), slab(x - 0.02, x + 0.02, 0.3, 0.66, ...between(0.68, 0.72), MAHOGANY, 0.01));
    kit.lay('leather', slab(x - 0.028, x + 0.028, 0.688, 0.708, ...between(0.7, END - 0.12), [0.3, 0.16, 0.1], 0.009));
  }
  // the rack over it
  const rail = END - 0.33;
  kit.lay('metal', rod([LEFT, 1.795, z(rail)], [RIGHT, 1.795, z(rail)], 0.011, BRASS), rod([LEFT, 1.84, z(rail - 0.008)], [RIGHT, 1.84, z(rail - 0.008)], 0.006, BRASS), rod([LEFT, 1.86, z(END - 0.012)], [RIGHT, 1.86, z(END - 0.012)], 0.007, BRASS));
  kit.lay('cloth', ...net((k) => z(rail + (END - 0.012 - rail) * k)));
  for (const x of [LEFT + 0.09, MID, RIGHT - 0.09]) { // on cast brackets, each a scroll
    const scroll = new THREE.TorusGeometry(0.17, 0.0085, 10, 30, Math.PI / 2).rotateY(Math.PI / 2);
    kit.put('metal', { x, y: 1.625, z: z(END - 0.012), yaw: s < 0 ? Math.PI : 0 }, tintedBrass(scroll));
    kit.lay('metal', rod([x, 1.795, z(rail)], [x, 1.86, z(END - 0.012)], 0.009, BRASS), rod([x, 1.6, z(END - 0.012)], [x, 1.87, z(END - 0.012)], 0.01, BRASS), rod([x, 1.795, z(rail)], [x, 1.85, z(rail - 0.01)], 0.007, BRASS));
    kit.put('metal', { x, y: 1.735, z: z(END - 0.075), yaw: Math.PI / 2 }, tintedBrass(new THREE.TorusGeometry(0.045, 0.006, 10, 30)));
  }
}
const tintedBrass = (g: THREE.BufferGeometry): THREE.BufferGeometry => {
  const n = g.getAttribute('position').count;
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).map((_, i) => BRASS[i % 3]), 3));
  return g;
};

/** Where heads rest, a linen cloth; and two framed views of the line's resorts. */
function trimmings(root: THREE.Object3D): void {
  const [CLOTH_Y, PRINT_Y] = [1.195, 1.585];
  for (const [side, turn] of [[-1, 0], [1, Math.PI]]) {
    const wall = new THREE.Group(); // (the one is the other turned about)
    wall.position.x = turn ? LEFT + RIGHT : 0;
    wall.rotation.y = turn;
    const along = (x: number): number => (turn ? LEFT + RIGHT - x : x);
    for (const x of [-0.42, 0.62].map(along)) {
      const cloth = headCloth(0.4, 0.25, (dx, dy) => -draped(x + dx, CLOTH_Y + dy));
      cloth.mesh.position.set(x, CLOTH_Y, 0);
      wall.add(cloth.mesh);
    }
    for (const x of [-0.42, 0.72].map(along)) {
      const print = resort(0.36, 0.205, x * side < 0 ? 'shore' : 'hills');
      print.position.set(x, PRINT_Y, -(END - 0.0275));
      wall.add(print);
    }
    root.add(wall);
  }
}

export function carriage(kit: Kit): void {
  const outer = { x: LEFT, yaw: Math.PI / 2 };
  kit.lay('runner', slab(LEFT, RIGHT, -0.1, 0, -END, END, [0.36, 0.3, 0.28]));
  // the wall with the window
  kit.put('polish', outer, pierced(2 * END + 0.4, HIGH, 0.09, [PANE], MAHOGANY));
  kit.put('polish', outer, ...sash(PANE, 0.045, 1, 1, DEEP));
  kit.put('polish', outer, slab(-0.81, 0.81, PANE.sill - 0.045, PANE.sill, -0.02, 0.075, MAHOGANY, 0.012), slab(-0.78, 0.78, PANE.sill - 0.075, PANE.sill - 0.045, 0, 0.04, DEEP, 0.008));
  for (const x of [-1, 1]) kit.put('polish', outer, slab(x * 0.745 - 0.045, x * 0.745 + 0.045, PANE.sill, PANE.head, 0, 0.026, MAHOGANY, 0.007), slab(x * 0.715 - 0.01, x * 0.715 + 0.01, PANE.sill, PANE.head, 0, 0.034, DEEP, 0.005));
  kit.put('polish', outer, slab(-0.81, 0.81, PANE.head, PANE.head + 0.1, 0, 0.03, MAHOGANY, 0.008), ...cornice(1.66, 0.045, 0.06, DEEP).map((g) => g.translate(0, PANE.head + 0.1, 0)));
  kit.put('polish', { ...outer, y: 0.1 }, ...panelled(1.16, 0.68, MAHOGANY, { across: [-0.2, 0.2] }));
  // its blind, most of it on its roller, and the strap that lets the sash down
  kit.put('cloth', outer, sheet(48, 10, (u, v) => {
    const x = (u - 0.5) * 1.34;
    return [x, PANE.head - 0.015 - 0.125 * v, 0.004 + 0.004 * Math.sin(x * 9) * v + 0.003 * Math.sin(x * 23 + 2) * v];
  }, [0.22, 0.27, 0.2]));
  kit.put('metal', outer, rod([-0.69, PANE.head - 0.018, 0.012], [0.69, PANE.head - 0.018, 0.012], 0.016, BRASS));
  kit.put('polish', outer, slab(-0.67, 0.67, PANE.head - 0.158, PANE.head - 0.134, -0.002, 0.012, DEEP, 0.004));
  kit.put('cloth', outer, rod([0, PANE.head - 0.158, 0.008], [0.004, PANE.head - 0.24, 0.012], 0.0022, STRING, 6));
  kit.put('cloth', { x: LEFT + 0.012, y: PANE.head - 0.275, z: -0.004 }, turned([[0, 0], [0.012, 0.004], [0.013, 0.014], [0.0075, 0.026], [0.008, 0.032], [0.002, 0.038], [0, 0.038]], STRING, 14));
  kit.put('leather', outer, slab(-0.024, 0.024, PANE.sill - 0.4, PANE.sill + 0.03, 0.077, 0.082, [0.3, 0.17, 0.1], 0.002), slab(-0.024, 0.024, PANE.sill + 0.004, PANE.sill + 0.03, -0.03, 0.082, [0.3, 0.17, 0.1], 0.002));
  kit.put('metal', outer, ...[0.1, 0.17, 0.24, 0.31].map((d) => rod([0, PANE.sill - d, 0.079], [0, PANE.sill - d, 0.0835], 0.006, BRASS, 12)));
  // the ends, over the seats
  for (const s of [-1, 1] as const) {
    const at = { x: MID, z: s * END, yaw: s < 0 ? 0 : Math.PI };
    kit.put('polish', at, slab(-WIDE / 2, WIDE / 2, 0, HIGH, -0.06, 0, MAHOGANY));
    kit.put('polish', { ...at, y: TOP + 0.02 }, ...panelled(WIDE, 0.44, MAHOGANY, { across: [0], flat: true }));
    kit.put('polish', { ...at, y: 1.89 }, ...panelled(WIDE, 0.32, MAHOGANY, { across: [-0.38, 0.38], rail: 0.06 }));
    kit.put('polish', { ...at, y: HIGH - 0.09 }, ...cornice(WIDE, 0.09, 0.07, DEEP));
    for (const x of [-0.42, 0.72]) kit.put('polish', { x: s < 0 ? x : LEFT + RIGHT - x, y: 1.585, z: s * (END - 0.012), yaw: at.yaw }, slab(-0.215, 0.215, 0.1, 0.13, 0, 0.026, DEEP, 0.007), slab(-0.215, 0.215, -0.13, -0.1, 0, 0.026, DEEP, 0.007), slab(-0.215, -0.185, -0.13, 0.13, 0, 0.026, DEEP, 0.007), slab(0.185, 0.215, -0.13, 0.13, 0, 0.026, DEEP, 0.007), slab(-0.19, 0.19, -0.11, 0.11, 0, 0.012, DEEP, 0));
    seat(kit, s);
  }
  // the door to the corridor, its blind down and the corridor's lamp behind it
  const inner = { x: RIGHT, yaw: -Math.PI / 2 };
  kit.put('polish', inner, pierced(2 * END + 0.2, HIGH, 0.06, [{ x: 0, wide: 0.5, sill: 1, head: 1.82 }], MAHOGANY));
  kit.put('polish', inner, slab(-0.37, -0.33, 0, 2.02, 0, 0.022, DEEP, 0.006), slab(0.33, 0.37, 0, 2.02, 0, 0.022, DEEP, 0.006), slab(-0.37, 0.37, 1.98, 2.02, 0, 0.022, DEEP, 0.006));
  kit.put('polish', { ...inner, y: 0.12 }, ...panelled(0.62, 0.8, MAHOGANY, { up: [0.42] }));
  for (const x of [-0.27, 0.27]) kit.put('polish', inner, slab(x - 0.025, x + 0.025, 0.98, 1.84, 0, 0.018, DEEP, 0.006));
  for (const y of [0.985, 1.835]) kit.put('polish', inner, slab(-0.295, 0.295, y - 0.025, y + 0.025, 0, 0.018, DEEP, 0.006));
  kit.put('faint', inner, sheet(20, 24, (u, v) => [(u - 0.5) * 0.5, 1 + 0.82 * v, -0.03 + 0.003 * Math.sin(u * 40)], (u, v) => { // (lit from where the lamp is, and barred by its own frame)
    const near = Math.exp(-(((u - 0.62) / 0.42) ** 2) - (((v - 0.72) / 0.5) ** 2));
    return [0.34 * near + 0.05, 0.235 * near + 0.034, 0.125 * near + 0.02];
  }));
  kit.put('metal', { x: RIGHT - 0.03, y: 1.02, z: -0.3 }, turned([[0, -0.018], [0.02, -0.014], [0.025, 0], [0.02, 0.014], [0, 0.018]], BRASS, 20));
  // the roof
  kit.lay('plaster', sheet(24, 1, (u, v) => [LEFT + WIDE * u, HIGH + 0.18 * Math.sin(Math.PI * u) - 0.02, (v - 0.5) * 2 * END], [0.62, 0.57, 0.46]));
  for (const z of [-0.62, 0.62]) kit.lay('polish', sheet(24, 1, (u, v) => [LEFT + WIDE * u, HIGH + 0.18 * Math.sin(Math.PI * u) - 0.045, z + (v - 0.5) * 0.07], MAHOGANY));
  trimmings(kit.root);
  // and what is in the nets: his own case, and somebody else's
  const [mine, other] = ['one', 'two'].map((k) => casts(partOf(prop('suitcase'), k)));
  mine.position.set(-0.4, 1.915, -END + 0.01);
  mine.rotation.set(Math.PI / 2, 0.05, -0.04);
  mine.scale.setScalar(0.76);
  other.position.set(0.62, 1.915, END - 0.01);
  other.rotation.set(-Math.PI / 2, -0.04, Math.PI + 0.05);
  other.scale.setScalar(0.7);
  kit.root.add(mine, other);
}
