/**
 * Dr. Muñoz's rooms ("Cool Air", 1926; 2026-12-12): the brownstone in West Fourteenth Street with its "ridiculously ornate stucco
 * cornices", the ammonia that "dripped through the ceiling" of the room below his, the "absorption system of ammonia cooling, the
 * gasoline engine of whose pumps" beat through the floor, the cold kept at twenty-eight degrees, the "spices and Egyptian incense"
 * against what the cold could not hide, the bath heaped with ice at the end, and the "dark, slimy trail" that led from it to the desk
 * "where a terrible little pool had accumulated". The set pieces (`SHAPES`) and the rooms' own builders (`ROOMS`). Render only.
 */

import { fireMouth } from '../fireBodies';
import { bowlFire, candleFire } from '../fireSpot';
import { gasGlobe, together, type Lamp } from '../lampForms';
import { soft } from '../roomLedger';
import { wallWash } from '../wallWash';
import type { RoomOwnFn } from '../roomOwn';
import { BRASS, ICE, IRON, MAHOGANY, OAK, RUST, SOOT, bx, chain, cone, cy, disc, gather, k, lathe, lit, loc, lying, merged, mix, mover, ring, rnd, sp, spike, tube, arms, spans, stairAt, type G, type Loc, hangsAt } from './lairsAKit';
import { blot, censer, cornice, pendant, picture, pipeRun, valve } from './lairsAParts';
import type { ShapeFn } from './types';
import type { Rgb } from '../palette';

const RIME: Rgb = [0.72, 0.86, 0.94];
const ENAMEL: Rgb = [0.86, 0.87, 0.84];
const AMMONIA: Rgb = [0.5, 0.52, 0.3]; // the stain it leaves
const HANGING: Rgb = [0.4, 0.1, 0.12];

/** The refrigerating plant: a gasoline engine on its bed, its great flywheel turning, a belt to the pumps, the absorber's tank rimed white. */
const engine: ShapeFn = (p) => {
  const s = p.h / 4.6;
  const iron = k(IRON, 1.1);
  const [fx, fy, fz, fr] = [-0.3 * s, 2.35 * s, 0.85 * s, 1.85 * s]; // the flywheel
  const [px, py, pr] = [2.3 * s, 1.25 * s, 0.5 * s]; // the pumps' pulley
  const body: G[] = [
    bx(6.2 * s, 0.35 * s, 2.4 * s, 0, 0.175 * s, 0, k(iron, 0.8)),
    bx(1.5 * s, 1.5 * s, 1.1 * s, -1.9 * s, 1.1 * s, -0.2 * s, iron), // the engine's crankcase
    lying(0.42 * s, 1.6 * s, -1.9 * s, 2.3 * s, -0.2 * s, k(iron, 1.15), 'z', 12), // its cylinder
    lying(0.1 * s, 2.3 * s, fx, fy, -0.2 * s, k(iron, 1.3), 'z', 8), // the shaft
    bx(0.5 * s, 2.0 * s, 0.5 * s, fx, 1.35 * s, -0.55 * s, iron), bx(0.5 * s, 2.0 * s, 0.4 * s, fx, 1.35 * s, 0.3 * s, iron), // its bearings' pedestals
    cy(0.34 * s, 0.34 * s, 1.3 * s, px - 0.35 * s, 0.35 * s, 0.1 * s, iron, 10), cy(0.34 * s, 0.34 * s, 1.3 * s, px + 0.4 * s, 0.35 * s, 0.1 * s, iron, 10), // the pumps
    lying(0.07 * s, 1.0 * s, px, py, 0.5 * s, k(iron, 1.3), 'z', 6),
    tube([-1.9 * s, 2.7 * s, -0.5 * s], [-1.9 * s, 4.5 * s, -0.5 * s], 0.11 * s, k(RUST, 0.8), 8), tube([-1.9 * s, 4.5 * s, -0.5 * s], [-1.9 * s, 4.5 * s, -1.25 * s], 0.11 * s, k(RUST, 0.8), 8), // the exhaust, up and back through the wall
    tube([-2.95 * s, 0.35 * s, 0.9 * s], [-2.95 * s, 2.9 * s, 0.9 * s], 0.04 * s, iron, 6), tube([-2.95 * s, 2.9 * s, 0.9 * s], [-2.55 * s, 2.9 * s, 0.9 * s], 0.03 * s, iron, 5), // the lantern's hook
    tube([fx + fr * 0.2, fy + 0.34 * s, fz], [px, py + pr, fz], 0.035 * s, [0.2, 0.15, 0.12], 4), tube([fx + fr * 0.2, fy - 0.34 * s, fz], [px, py - pr, fz], 0.035 * s, [0.2, 0.15, 0.12], 4), // the belt
  ];
  for (let i = 0; i < 6; i++) body.push(bx(1.0 * s, 0.04 * s, 1.5 * s, -1.9 * s, (2.02 + i * 0.11) * s, -0.2 * s, k(iron, 0.9))); // the cylinder's fins
  const tank: G[] = [cy(0.6 * s, 0.6 * s, 3.3 * s, 1.0 * s, 0.35 * s, -0.5 * s, mix(iron, RIME, 0.35), 28), sp(0.6 * s, 1.0 * s, 3.65 * s, -0.5 * s, mix(iron, RIME, 0.6), 1, 0.5, 1, 28)]; // the absorber
  for (const y of [0.9, 1.9, 2.9]) tank.push(ring(0.61 * s, 0.035 * s, 1.0 * s, y * s, -0.5 * s, k(iron, 0.7), 'y', 32));
  tank.push(tube([1.0 * s, 3.9 * s, -0.5 * s], [1.0 * s, 4.45 * s, -0.5 * s], 0.09 * s, mix(iron, RIME, 0.7), 8), tube([1.0 * s, 4.45 * s, -0.5 * s], [3.05 * s, 4.45 * s, -0.5 * s], 0.09 * s, mix(iron, RIME, 0.7), 8), tube([2.3 * s, 1.65 * s, 0.1 * s], [2.3 * s, 4.45 * s, -0.5 * s], 0.06 * s, mix(iron, RIME, 0.5), 6));
  tank.push(lying(0.2 * s, 0.1 * s, 1.0 * s, 2.3 * s, 0.13 * s, BRASS, 'z', 12)); // its gauge
  const rime: G[] = [sp(0.62 * s, 1.0 * s, 3.66 * s, -0.5 * s, k(RIME, 0.5), 1, 0.42, 1, 28), lying(0.118 * s, 2.0 * s, 2.02 * s, 4.462 * s, -0.5 * s, k(RIME, 0.5), 'x', 16), disc(0.17 * s, 1.0 * s, 2.3 * s, 0.19 * s, [0.6, 0.6, 0.5]).rotateX(Math.PI / 2).translate(0, 2.3 * s + 0.19 * s, 0.19 * s - 2.3 * s)];
  rime.pop(); // (the gauge's face is laid below, turned to the front)
  rime.push(disc(0.17 * s, 0, 0, 0, [0.62, 0.62, 0.52]).rotateX(Math.PI / 2).translate(1.0 * s, 2.3 * s, 0.19 * s));
  for (let i = 0; i < 9; i++) rime.push(spike(0.04 * s, (0.2 + 0.45 * rnd(p.seed, i)) * s, (1.2 + i * 0.21) * s, 4.4 * s, -0.5 * s, k(RIME, 0.42 + 0.2 * rnd(p.seed, i + 9))));
  const wheel: G[] = [ring(fr, 0.13 * s, fx, fy, fz, k(iron, 1.2), 'z', 28), lying(0.26 * s, 0.3 * s, fx, fy, fz, iron, 'z', 10), bx(0.5 * s, 0.34 * s, 0.28 * s, fx, fy + fr - 0.2 * s, fz, k(iron, 0.7))];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    wheel.push(tube([fx, fy, fz], [fx + Math.cos(a) * fr, fy + Math.sin(a) * fr, fz], 0.06 * s, k(iron, 1.1), 5));
  }
  const pulley: G[] = [ring(pr, 0.07 * s, px, py, fz, k(iron, 1.2), 'z', 14), lying(0.12 * s, 0.2 * s, px, py, fz, iron, 'z', 8)];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    pulley.push(tube([px, py, fz], [px + Math.cos(a) * pr, py + Math.sin(a) * pr, fz], 0.035 * s, iron, 4));
  }
  const rods = [cy(0.05 * s, 0.05 * s, 0.9 * s, px - 0.35 * s, 1.55 * s, 0.1 * s, k(BRASS, 0.9), 6), cy(0.05 * s, 0.05 * s, 0.9 * s, px + 0.4 * s, 1.55 * s, 0.1 * s, k(BRASS, 0.9), 6)];
  const [hx, hz] = [-2.55 * s, 0.9 * s]; // the engineman's lantern on its hook (2026-12-23: it was an egg of light with its flame shut inside): a tank, two side tubes, a cap and its bail, and a flame on a wick in clear glass
  const lantern: G[] = [
    lathe([[0, 0], [0.09 * s, 0.006 * s], [0.095 * s, 0.06 * s], [0.045 * s, 0.085 * s], [0.032 * s, 0.11 * s], [0.012 * s, 0.115 * s]], hx, 2.38 * s, hz, BRASS, 12),
    lathe([[0.05 * s, 0], [0.078 * s, 0.012 * s], [0.045 * s, 0.05 * s], [0.04 * s, 0.085 * s], [0, 0.095 * s]], hx, 2.71 * s, hz, k(BRASS, 0.85), 12),
    ring(0.074 * s, 0.006 * s, hx, 2.6 * s, hz, k(BRASS, 0.8), 'y', 14),
    ...[-1, 1].flatMap((e) => [tube([hx + e * 0.09 * s, 2.42 * s, hz], [hx + e * 0.098 * s, 2.73 * s, hz], 0.009 * s, k(BRASS, 0.8), 5), tube([hx + e * 0.098 * s, 2.73 * s, hz], [hx + e * 0.04 * s, 2.76 * s, hz], 0.009 * s, k(BRASS, 0.8), 5), tube([hx + e * 0.098 * s, 2.7 * s, hz], [hx, 2.885 * s, hz], 0.006 * s, iron, 4)]),
  ];
  const pane = lathe([[0.042 * s, 0], [0.068 * s, 0.05 * s], [0.07 * s, 0.11 * s], [0.05 * s, 0.19 * s], [0.045 * s, 0.22 * s]], hx, 2.49 * s, hz, [0.88, 0.86, 0.78], 12);
  return gather({ metal: [...body, ...tank, ...lantern], glassware: [pane], glow: rime }, [
    mover('metal', wheel, { pivot: [fx, fy, fz], axis: [0, 0, 1], spin: 0.8 }),
    mover('metal', pulley, { pivot: [px, py, fz], axis: [0, 0, 1], spin: 2.9 }),
    mover('metal', [rods[0]!], { pivot: [px, 1.5 * s, 0.1 * s], bob: 0.16 * s, bobRate: 2.9 }),
    mover('metal', [rods[1]!], { pivot: [px, 1.5 * s, 0.1 * s], bob: 0.16 * s, bobRate: 2.9, phase: 1.85 }),
    { mat: 'glow', ...candleFire('lamp', [[hx, 2.495 * s, hz]], 0.75, { halo: 0.7, haloGain: 0.5 }) },
  ]);
};

/** The bath at the end: a claw-footed tub heaped with the ice they carried up to him all that last day. */
const bath: ShapeFn = (p) => {
  const s = p.w / 1.05;
  const tub: G[] = [
    lathe([[0.02, 0], [0.3, 0.02], [0.44, 0.2], [0.5, 0.55], [0.52, 0.58]], 0, 0.14 * s, 0, ENAMEL, 14).scale(2 * s, s, s),
    ring(0.5, 0.04, 0, 0.72 * s, 0, k(ENAMEL, 1.06), 'y', 20).scale(2.04 * s, 1, 1.04 * s),
  ];
  const brass: G[] = [tube([0.92 * s, 0.6 * s, 0], [0.92 * s, 1.0 * s, 0], 0.025 * s, BRASS, 6), tube([0.92 * s, 1.0 * s, 0], [0.74 * s, 0.95 * s, 0], 0.025 * s, BRASS, 6)];
  for (const [fx, fz] of [[-0.6, -0.3], [0.6, -0.3], [-0.6, 0.3], [0.6, 0.3]] as const) brass.push(sp(0.07 * s, fx * s, 0.07 * s, fz * s, BRASS, 1, 1, 1.3, 6), tube([fx * s, 0.07 * s, fz * s], [fx * 0.9 * s, 0.26 * s, fz * 0.8 * s], 0.04 * s, BRASS, 5));
  const ice: G[] = [disc(0.5, 0, 0.7 * s, 0, k(ICE, 0.34), true, 18, 1.96 * s, 0.96 * s)];
  for (let i = 0; i < 16; i++) {
    const [a, d] = [rnd(p.seed, i) * 6.28, Math.sqrt(rnd(p.seed, i + 20))];
    const size = (0.16 + 0.16 * rnd(p.seed, i + 40)) * s;
    const g = bx(size, size * 0.8, size * 0.9, 0, 0, 0, k(ICE, 0.3 + 0.36 * rnd(p.seed, i + 60))).rotateX(rnd(p.seed, i + 80) - 0.5).rotateY(a * 2);
    ice.push(g.translate(Math.cos(a) * d * 0.72 * s, (0.78 + 0.3 * (1 - d) + 0.06 * rnd(p.seed, i + 3)) * s, Math.sin(a) * d * 0.3 * s));
  }
  return gather({ stone: tub, metal: brass, glow: ice });
};

/** A bank of the plant's coils on its iron rack: the pipe doubling back on itself a dozen times, white with rime, hung with icicles. */
const coil: ShapeFn = (p) => {
  const [w, h] = [p.w, p.h];
  const frame: G[] = [bx(0.1, h, 0.14, -w + 0.05, h / 2, 0, IRON), bx(0.1, h, 0.14, w - 0.05, h / 2, 0, IRON), bx(w * 2, 0.1, 0.14, 0, h - 0.05, 0, IRON), bx(w * 2 + 0.04, 0.12, 0.2, 0, 0.06, 0, k(IRON, 0.8))];
  const pipe: G[] = [];
  const n = Math.floor((h - 0.7) / 0.3);
  for (let i = 0; i < n; i++) {
    const y = 0.45 + i * 0.3;
    const shade = 0.34 + 0.22 * rnd(p.seed, i) + 0.2 * (i / n); // more rime toward the top
    pipe.push(lying(0.055, w * 2 - 0.5, 0, y, 0.02, k(RIME, shade), 'x', 7));
    if (i < n - 1) { const e = i % 2 ? -1 : 1; pipe.push(ring(0.15, 0.055, 0, 0, 0, k(RIME, shade), 'z', 8, Math.PI).rotateZ(-e * Math.PI / 2).translate(e * (w - 0.25), y + 0.15, 0.02)); }
    for (let j = 0; j < 3; j++) if (rnd(p.seed, i * 7 + j) > 0.45) pipe.push(spike(0.03, 0.1 + 0.22 * rnd(p.seed, i * 5 + j), (rnd(p.seed, i * 3 + j) * 2 - 1) * (w - 0.4), y - 0.04, 0.02, k(RIME, shade * 0.8)));
  }
  return gather({ metal: frame, glow: pipe });
};

/**
 * A stand of the plant's pipes (2026-12-22: in place of a kit's loose pipes, which had stood in the room as they lay on their maker's
 * sheet, one above another in the air): two risers bolted to the floor and joined over by a bend, the cross-pipe between them with its
 * valve and wheel, a gauge, and the return that goes down again beside; rimed toward the top, where the cold runs, and hung with ice.
 */
const standpipe: ShapeFn = (p) => {
  const s = p.h / 2.9;
  const [a, r, iron] = [0.42 * s, 0.1 * s, k(IRON, 1.15)];
  const top = p.h - a - r;
  const cold = (y: number): Rgb => mix(iron, RIME, 0.12 + 0.45 * Math.min(1, y / p.h));
  const flange = (x: number, y: number, thick = 0.05): G => cy(r * 1.6, r * 1.6, thick * s, x, y, 0, k(cold(y), 0.85), 12);
  const bolts = (x: number, y: number): G[] => Array.from({ length: 6 }, (_, i) => cy(0.014 * s, 0.014 * s, 0.075 * s, x + Math.cos(i * 1.047) * r * 1.34, y - 0.012 * s, Math.sin(i * 1.047) * r * 1.34, k(iron, 0.7), 5));
  const metal: G[] = [ring(a, r, 0, top, 0, cold(p.h), 'z', 14, Math.PI)];
  for (const e of [-1, 1]) {
    metal.push(tube([e * a, 0, 0], [e * a, 0.6 * s, 0], r, cold(0.3), 12), tube([e * a, 0.6 * s, 0], [e * a, 1.7 * s, 0], r, cold(1.2), 12), tube([e * a, 1.7 * s, 0], [e * a, top, 0], r, cold(2.2), 12));
    for (const y of [0, 0.56 * s, top - 0.06 * s]) metal.push(flange(e * a, y), ...bolts(e * a, y));
  }
  const [cross, turn] = [1.15 * s, 0.34 * s]; // the cross-pipe's height, and how far before it the valve's wheel stands
  metal.push(lying(r * 0.72, a * 2, 0, cross, 0, cold(cross), 'x', 10), sp(r * 1.35, 0, cross, 0, k(cold(cross), 0.9), 1, 1, 1, 10), tube([0, cross, 0], [0, cross, turn], 0.022 * s, BRASS, 6), lying(r * 0.7, 0.1 * s, 0, cross, r * 1.35, k(iron, 0.85), 'z', 10));
  for (const e of [-1, 1]) metal.push(lying(r * 1.2, 0.05 * s, e * 0.2 * s, cross, 0, k(cold(cross), 0.8), 'x', 12));
  const wheel: G[] = [ring(0.15 * s, 0.02 * s, 0, cross, turn, [0.5, 0.16, 0.12], 'z', 16)];
  for (let i = 0; i < 3; i++) wheel.push(tube([Math.cos(i * 1.047) * -0.15 * s, cross + Math.sin(i * 1.047) * -0.15 * s, turn], [Math.cos(i * 1.047) * 0.15 * s, cross + Math.sin(i * 1.047) * 0.15 * s, turn], 0.013 * s, [0.45, 0.15, 0.11], 5));
  metal.push(...wheel);
  const out = a + 0.3 * s; // the return, out from the right riser and down
  metal.push(lying(r * 0.7, out - a, (out + a) / 2, 0.86 * s, 0, cold(0.9), 'x', 10), sp(r * 0.86, out, 0.86 * s, 0, cold(0.9), 1, 1, 1, 10), tube([out, 0, 0], [out, 0.86 * s, 0], r * 0.7, cold(0.4), 10), cy(r * 1.15, r * 1.15, 0.045 * s, out, 0, 0, k(iron, 0.85), 10));
  metal.push(lying(0.035 * s, 0.2 * s, -a, 1.95 * s, 0.12 * s, k(BRASS, 0.8), 'z', 6), lying(0.12 * s, 0.07 * s, -a, 1.95 * s, 0.22 * s, BRASS, 'z', 14)); // its gauge
  const pale: G[] = [disc(0.1 * s, 0, 0, 0, [0.6, 0.6, 0.52]).rotateX(Math.PI / 2).translate(-a, 1.95 * s, 0.258 * s)];
  const ice: G[] = [];
  for (let i = 0; i < 9; i++) {
    const t = 0.35 + (i / 8) * 2.45; // about the bend
    ice.push(spike(0.026 * s, (0.1 + 0.2 * rnd(p.seed, i)) * s, Math.cos(t) * a, top + Math.sin(t) * a - r * 0.8, 0, k(RIME, 0.4 + 0.18 * rnd(p.seed, i + 20))));
    if (rnd(p.seed, i + 40) > 0.35) ice.push(spike(0.02 * s, (0.07 + 0.14 * rnd(p.seed, i + 50)) * s, (rnd(p.seed, i + 60) * 2 - 1) * a * 0.85, cross - r * 0.55, 0, k(RIME, 0.36 + 0.16 * rnd(p.seed, i + 70))));
  }
  return gather({ metal, stone: pale, glow: ice });
};

/** His desk: mahogany, a green-shaded lamp, the paper "hideously smeared", and the little pool. */
const desk: ShapeFn = (p) => {
  const s = p.w / 0.95;
  const wood: G[] = [bx(1.9 * s, 0.06 * s, 1.0 * s, 0, 0.78 * s, 0, MAHOGANY), bx(0.5 * s, 0.75 * s, 0.9 * s, -0.65 * s, 0.375 * s, 0, k(MAHOGANY, 0.9)), bx(0.5 * s, 0.75 * s, 0.9 * s, 0.65 * s, 0.375 * s, 0, k(MAHOGANY, 0.9)), bx(0.8 * s, 0.12 * s, 0.9 * s, 0, 0.69 * s, 0, k(MAHOGANY, 0.85))];
  for (const e of [-1, 1]) for (const y of [0.2, 0.42, 0.62]) wood.push(bx(0.4 * s, 0.17 * s, 0.03 * s, e * 0.65 * s, y * s, 0.46 * s, k(MAHOGANY, 1.15)));
  const brass: G[] = [cy(0.09 * s, 0.07 * s, 0.03 * s, -0.6 * s, 0.81 * s, -0.15 * s, BRASS, 8), tube([-0.6 * s, 0.84 * s, -0.15 * s], [-0.6 * s, 1.22 * s, -0.15 * s], 0.014 * s, BRASS, 5)];
  const shade = cone(0.2 * s, 0.16 * s, -0.6 * s, 1.2 * s, -0.15 * s, [0.12, 0.3, 0.2], 10);
  const paper: G[] = [bx(0.3 * s, 0.012, 0.22 * s, 0.1 * s, 0.82 * s, 0.05 * s, [0.8, 0.77, 0.66]).rotateY(0.2), bx(0.3 * s, 0.012, 0.22 * s, 0.34 * s, 0.825 * s, -0.2 * s, [0.74, 0.7, 0.6])];
  const pool = blot(0.24 * s, 0.22 * s, 0.84 * s, 0.1 * s, [0.07, 0.06, 0.05], p.seed + 3, true, 0.4);
  return gather({ wood, metal: brass, cloth: [shade], stone: paper, trim: [pool], glow: [sp(0.05 * s, -0.6 * s, 1.2 * s, -0.15 * s, [0.95, 0.8, 0.5], 1, 1, 1, 6)] }, [lit('lamp', -0.6 * s, 1.16 * s, -0.15 * s, 0)]); // (an electric lamp: no flame stands in it)
};

/** A heap of coal tipped from the street chute: lumps on a black drift, a shovel left in it. */
const coalHeap: ShapeFn = (p) => {
  const [w, d] = [p.w, p.d];
  const lumps: G[] = [sp(w * 0.9, 0, 0, 0, k(SOOT, 0.9), 1, (p.h * 0.85) / (w * 0.9), d / w, 12)];
  for (let i = 0; i < 40; i++) {
    const [a, r] = [rnd(p.seed, i) * 6.28, 0.25 + 0.75 * rnd(p.seed, i + 50)];
    const y = p.h * 0.85 * Math.sqrt(Math.max(0, 1 - r * r)) * 0.92;
    lumps.push(sp(0.06 + 0.07 * rnd(p.seed, i + 9), Math.cos(a) * r * w * 0.85, y, Math.sin(a) * r * d * 0.85, k(SOOT, 0.7 + 0.6 * rnd(p.seed, i + 3)), 1.2, 0.8, 1, 5));
  }
  const shovel: G[] = [tube([w * 0.2, p.h * 0.55, d * 0.1], [w * 0.95, 0.12, d * 0.75], 0.022, k(OAK, 0.7), 5), bx(0.24, 0.03, 0.3, 0, 0, 0, k(IRON, 0.9)).rotateX(-0.5).rotateY(0.7).translate(w * 0.12, p.h * 0.5, 0)];
  return gather({ rock: lumps, wood: shovel.slice(0, 1), metal: shovel.slice(1) });
};

/** The house's furnace in the coal cellar: a cast-iron boiler, its fire door ajar, the flue going up through the floors. */
const boiler: ShapeFn = (p) => {
  const [r, h] = [p.w, p.h];
  const body: G[] = [cy(r * 0.95, r * 0.9, h * 0.62, 0, 0.1, 0, k(IRON, 1.05), 14), sp(r * 0.9, 0, h * 0.62 + 0.1, 0, IRON, 1, 0.45, 1, 14), cy(r, r, 0.1, 0, 0, 0, k(IRON, 0.7), 14)];
  for (const y of [0.35, 0.62 * h * 0.5, 0.62 * h - 0.1]) body.push(ring(r * 0.94, 0.04, 0, y, 0, k(IRON, 0.75), 'y', 18));
  body.push(tube([0, h * 0.62 + 0.1, 0], [0, h, 0], r * 0.22, k(RUST, 0.7), 10));
  // the throat of its firebox, standing out of the drum with the mouth in it (2026-12-22: the mouth was a panel of orange on a plate), the ash pit under it, and the door ajar on its hinge
  const [back, face] = [r * 0.93, r * 0.93 + 0.3];
  const deep = face - back;
  for (const e of [-1, 1]) body.push(bx(0.09, 0.62, deep, e * 0.295, 0.72, (back + face) / 2, k(IRON, 0.8)));
  body.push(bx(0.5, 0.11, deep, 0, 0.975, (back + face) / 2, k(IRON, 0.8)), bx(0.5, 0.1, deep, 0, 0.46, (back + face) / 2, k(IRON, 0.8)), bx(0.74, 0.04, 0.05, 0, 0.49, face + 0.02, k(IRON, 0.7)));
  for (const e of [-1, 1]) body.push(bx(0.05, 0.2, deep - 0.06, e * 0.225, 0.24, (back + face) / 2 - 0.03, k(IRON, 0.7)));
  for (const y of [0.155, 0.325]) body.push(bx(0.5, 0.03, deep - 0.06, 0, y, (back + face) / 2 - 0.03, k(IRON, 0.7)));
  for (let i = 0; i < 5; i++) body.push(bx(0.022, 0.14, 0.022, -0.16 + i * 0.08, 0.24, face - 0.09, k(IRON, 0.6))); // the grate's ends, over the ash
  body.push(bx(0.5, 0.5, 0.05, 0.25, 0, 0, IRON).rotateY(-1.1).translate(0.27, 0.72, face + 0.03));
  const fire: G[] = [fireMouth(0.486, 0.396, deep - 0.05).translate(0, 0.517, face - 0.006), fireMouth(0.386, 0.126, deep - 0.12).translate(0, 0.177, face - 0.075)]; // (set in by a few millimetres: no wall of it in the plane of the iron about it)
  return gather({ metal: body, glow: fire }, [{ mat: 'glow', ...bowlFire('fire', [0, 0.56, face - 0.15], 0.15, 0.36, 0.85) }]);
};

export const SHAPES: Readonly<Record<string, ShapeFn>> = { mun_engine: engine, mun_bath: bath, mun_coil: coil, mun_pipes: standpipe, mun_desk: desk, mun_boiler: boiler, mun_coal: coalHeap };

/**
 * Rime crept up a wall from its foot (2026-12-14, asked: the frost had grown as glowing snowflakes, stars of fern a metre or more across,
 * hanging on the wall and over its openings): fronds rooted along the foot between `a` and `b`, leaning up and outward, each a stem
 * with short barbs, thickest at the foot and the stretch's ends, where the cold pools; never past [a, b] or above `top`, and drawn in
 * the room's faint light, as nitre and webs are, not as a light of its own. `foot(x)` is the floor under the wall at x.
 */
function frost(F: ReturnType<Loc['to']>, inner: number, a: number, b: number, foot: (x: number) => number, rise: number, n: number, seed: number, top: number): void {
  if (b - a < 0.6) return;
  const parts: G[] = [];
  const stroke = (x0: number, y0: number, x1: number, y1: number, w: number, sh: number): void => {
    if (Math.min(x0, x1) < a || Math.max(x0, x1) > b || Math.max(y0, y1) > top - 0.2) return;
    const g = bx(w, Math.hypot(x1 - x0, y1 - y0), 0.02, 0, 0, 0, k(RIME, sh)).rotateZ(Math.atan2(x0 - x1, y1 - y0));
    parts.push(g.translate((x0 + x1) / 2, (y0 + y1) / 2, inner - 0.02));
  };
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5 * rnd(seed, i + 120)) / n;
    const x = a + (b - a) * t;
    const edge = Math.min(t, 1 - t) * 2; // 0 at the stretch's ends, 1 at its middle
    const len = rise * (0.35 + 0.45 * rnd(seed, i + 40)) * (1.25 - 0.5 * edge);
    const lean = (t - 0.5) * 1.1 + (rnd(seed, i) - 0.5) * 0.6; // fanning out from the middle, as frost does from a cold floor
    const [dx, dy] = [Math.sin(lean), Math.cos(lean)];
    const shade = 0.3 + 0.18 * rnd(seed, i + 80);
    const y = foot(x) + 0.05;
    stroke(x, y, x + dx * len, y + dy * len, 0.06, shade);
    for (let j = 1; j < 5; j++) {
      const f = j / 5;
      const bl = len * 0.18 * (1 - f * 0.7);
      const [sx, sy] = [x + dx * len * f, y + dy * len * f];
      const side = j % 2 ? 1 : -1; // barbs alternate, as a frond's do
      stroke(sx, sy, sx + Math.sin(lean + side * 0.7) * bl, sy + Math.cos(lean + side * 0.7) * bl, 0.035, shade * 0.85);
    }
  }
  if (parts.length) F('faint', soft(merged(parts)));
}

/** The cold room: the plant across the far wall under its bloom of frost, the mains overhead, censers, the bath, and the trail to the desk. */
const cold: RoomOwnFn = (x) => {
  const L = loc(x);
  const far = L.to('far');
  const iron = k(IRON, 1.2);
  const flat = (): number => 0;
  frost(far, L.inner, -11, 11, flat, 3.6, 30, 3.1, L.H); // the rime the plant stands in
  frost(far, L.inner, -20, -10, flat, 2.2, 10, 5.7, L.H);
  frost(far, L.inner, 10, 20, flat, 2.4, 10, 9.3, L.H);
  for (const s of ['right', 'left'] as const) frost(L.to(s), L.inner, 8.5, 19.5, flat, 2.6, 12, s === 'right' ? 12.1 : 15.4, L.H);
  // the ammonia mains: two under the roof the length of the room, joined over the plant, white with rime and hung with ice
  for (const u of [-9, 9]) {
    L.add('wall', lying(0.2, L.inner * 2 - 2, u, L.H - 0.55, 0, mix(iron, RIME, 0.3), 'z', 10));
    L.add('faint', lying(0.215, L.inner * 2 - 2.2, u, L.H - 0.5, 0, k(RIME, 0.45), 'z', 10));
    const ice: G[] = [];
    for (let i = 0; i < 46; i++) {
      const v = (rnd(u + 20, i) * 2 - 1) * (L.inner - 1.5);
      ice.push(spike(0.05 + 0.05 * rnd(u, i + 60), 0.3 + 1.2 * rnd(u, i + 100) * (0.4 + 0.6 * (v + L.inner) / (2 * L.inner)), u, L.H - 0.72, v, k(RIME, 0.36 + 0.3 * rnd(u, i + 7))));
    }
    L.add('faint', merged(ice));
    for (let i = 0; i < 9; i++) L.add('trim', bx(0.06, 0.4, 0.06, u, L.H - 0.2, -L.inner + 2.5 + i * 5.3, IRON)); // its hangers
  }
  far('wall', lying(0.2, 18, 0, L.H - 0.55, L.inner - 1.6, mix(iron, RIME, 0.3), 'x', 10));
  far('faint', lying(0.215, 17.9, 0, L.H - 0.5, L.inner - 1.6, k(RIME, 0.45), 'x', 10));
  for (const u of [-9, 9]) far('wall', ring(0.2, 0.26, u, L.H - 0.55, L.inner - 1.6, k(iron, 0.8), 'z', 8).scale(1, 1, 0.5).translate(0, 0, (L.inner - 1.6) * 0.5));
  // censers on their chains, out past the pillars: "spices and Egyptian incense"
  for (const [u, v, ph] of [[-19, -14, 0], [19, -14, 1.7], [-19, 6, 3.1], [19, 6, 4.4], [-12, 20, 2.2], [12, 20, 5.3]] as const) censer(L.add, u, v, L.H, 2.1, ph);
  // the trail: from the bath, by the door, to the desk
  const trail: G[] = [];
  const path: [number, number][] = [[-19, 2], [-15, -6], [-8, -16], [0, -19], [8, -15], [14, -6], [17.2, 3.2]];
  for (let i = 0; i + 1 < path.length; i++) {
    const [a, b] = [path[i]!, path[i + 1]!];
    for (let j = 0; j < 7; j++) {
      const t = j / 7;
      trail.push(blot(0.26 + 0.22 * rnd(i * 9.1, j), a[0] + (b[0] - a[0]) * t + (rnd(i * 3.3, j) - 0.5) * 0.5, 0.035, a[1] + (b[1] - a[1]) * t + (rnd(i * 5.7, j) - 0.5) * 0.5, [0.07, 0.065, 0.05], i * 10 + j, true, 0.45, 1.5, 0.8).rotateY(0));
    }
  }
  L.add('trim', merged(trail));
  L.add('trim', blot(1.8, -19.5, 0.03, 2.5, [0.1, 0.11, 0.12], 4.4, true, 0.3)); // the melt about the bath
  // his study's corner: the sumptuous hangings and the old paintings, out of the cold's reach
  const right = L.to('right');
  for (const [at, w, h, yy] of [[-17, 1.5, 1.1, 2.6], [-13.6, 1.0, 1.5, 2.7], [-10.4, 1.7, 1.2, 2.5]] as const) if (hangsAt(x, 'right', at, w + 0.2, yy - h / 2 - 0.1, yy + h / 2 + 0.1)) picture(right, L.inner, at, yy, w, h, [0.12, 0.1, 0.08]); // (2026-12-22: none behind the door he keeps there)
  for (const at of [-20.6, -7.2]) right('cloth', hanging(at, L.inner, L.H, 2.2, HANGING, at));
};

/** A hanging on the wall the frame looks at: heavy cloth in folds from a rod under the cornice to the floor. */
function hanging(at: number, inner: number, H: number, w: number, c: Rgb, seed: number): G {
  const parts: G[] = [lying(0.04, w + 0.3, at, H - 0.75, inner - 0.14, BRASS, 'x', 6)];
  const n = 7;
  for (let i = 0; i < n; i++) {
    const fold = 0.06 + 0.05 * (i % 2) + 0.03 * rnd(seed, i);
    parts.push(bx(w / n + 0.01, H - 0.95, fold, at - w / 2 + (i + 0.5) * (w / n), (H - 0.75) / 2 + 0.06, inner - 0.05 - fold / 2, k(c, 0.75 + 0.35 * (i % 2) + 0.1 * rnd(seed, i + 9))));
  }
  return merged(parts);
}

/** The refrigerating plant's passage: pipes down both walls of each arm, rimed and dripping ice, valves; the pumps' second flywheel on a blind end, a board of gauges on another. */
const plant: RoomOwnFn = (x) => {
  const L = loc(x);
  const iron = k(IRON, 1.2);
  for (const w of spans(L)) {
    if (w.b - w.a > 4) {
      const warm = (w.a + w.b) / 2; // (the wall's torch burns at its middle)
      pipeRun(w.F, w.z, w.a, w.b, 3.3, 0.11, mix(iron, RIME, 0.35), { frost: 2.2, seed: w.a * 3.1 + 1, warm });
      pipeRun(w.F, w.z, w.a, w.b, 2.75, 0.07, mix(iron, RIME, 0.2), { d: 0.18, frost: 1.2, seed: w.a * 5.3 + 2, warm });
      pipeRun(w.F, w.z, w.a, w.b, 0.5, 0.09, iron, { d: 0.2 });
      valve(w.F, w.a + (w.b - w.a) * 0.27, 2.75, w.z - 0.34, 0.17, w.a); // (2026-12-23: aside of the wall's torch, whose flame it hung in)
      continue;
    }
    const F = w.F;
    if (w.side === arms(L).shut[0]) { // the pumps' flywheel on its bracket, turning
      const [cx, cyy, r] = [0, 3.1, 1.15];
      const wheel: G[] = [ring(r, 0.09, cx, cyy, 1.62, iron, 'z', 22), lying(0.16, 0.24, cx, cyy, 1.62, iron, 'z', 8), bx(0.3, 0.2, 0.14, cx, cyy + r - 0.12, 1.62, k(iron, 0.7))];
      for (let j = 0; j < 5; j++) {
        const a = (j / 5) * Math.PI * 2;
        wheel.push(tube([cx, cyy, 1.62], [cx + Math.cos(a) * r, cyy + Math.sin(a) * r, 1.62], 0.04, iron, 4));
      }
      F.mov('wall', { pivot: [cx, cyy, 1.62], axis: [0, 0, 1], spin: 1.1 }, ...wheel);
      F('wall', lying(0.08, 0.5, cx, cyy, 1.78, k(iron, 1.3), 'z', 8), bx(0.5, 0.5, 0.12, cx, cyy, 1.94, k(iron, 0.8)), bx(1.2, 0.9, 0.3, cx, 0.45, 1.82, iron), cy(0.2, 0.2, 1.0, cx - 0.35, 0.9, 1.8, iron, 8), cy(0.2, 0.2, 1.0, cx + 0.35, 0.9, 1.8, iron, 8));
    } else { // a board of gauges
      F('beam', bx(1.6, 1.0, 0.05, 0, 2.0, 1.96, OAK));
      for (let j = 0; j < 3; j++) {
        F('trim', lying(0.17, 0.06, -0.5 + j * 0.5, 2.05, 1.92, BRASS, 'z', 12));
        F('shine', disc(0.14, 0, 0, 0, [0.5, 0.5, 0.42]).rotateX(-Math.PI / 2).translate(-0.5 + j * 0.5, 2.05, 1.885));
      }
    }
  }
  L.add('trim', blot(1.3, 0.3, L.H - 0.03, -0.2, k(RIME, 0.5), 2.2, false, 0.4)); // rime on the ceiling over the crossing
};

/** The landing before his door: the cold comes under it; frost over the lane's walls, a censer swinging, the hangings begin. */
const landing: RoomOwnFn = (x) => {
  const L = loc(x);
  for (const w of spans(L)) {
    frost(w.F, w.z, w.a, w.b, () => 0, 1.8, Math.max(4, Math.round((w.b - w.a) * 1.4)), w.a * 2.7 + 1, L.H);
    if (w.b - w.a > 4) w.F('cloth', hanging((w.a + w.b) / 2 + 1.2, w.z, L.H, 1.6, HANGING, w.a * 4));
  }
  L.add('trim', blot(1.6, 0, 0.03, 0, k(RIME, 0.45), 8.8, true, 0.35, 1.1, 1));
  censer(L.add, 0, 0, L.H, 2.0, 1.3);
};

/** The street hall: a peg rail and wainscot down its lane with coats left on the pegs, a gas pendant, and on the ceiling the stain where the ammonia came through. */
const hall: RoomOwnFn = (x) => {
  const L = loc(x);
  pendant(L.add, 0, 0, L.H, 2.3, { shade: [0.2, 0.26, 0.2], phase: 0.4 });
  L.add('trim', blot(0.9, 0.5, L.H - 0.03, -3.5, AMMONIA, 6.1, false, 0.4), blot(0.6, 0.6, 0.03, -3.4, k(AMMONIA, 0.5), 6.6, true, 0.4));
  for (const [i, w] of spans(L).entries()) {
    const at = (w.a + w.b) / 2;
    const len = w.b - w.a;
    w.F('beam', bx(len, 1.0, 0.04, at, 0.5, w.z - 0.025, k(OAK, 0.8)));
    if (len < 4) continue;
    w.F('beam', bx(2.8, 0.12, 0.05, at, 1.75, w.z - 0.03, OAK));
    for (let j = -1; j <= 1; j++) w.F('beam', lying(0.02, 0.12, at + j * 0.9, 1.75, w.z - 0.1, BRASS, 'z', 5));
    if (i % 2 === 0) w.F('cloth', bx(0.5, 1.1, 0.12, at - 0.9, 1.2, w.z - 0.12, [0.16, 0.15, 0.17]), bx(0.42, 0.9, 0.1, at + 0.9, 1.3, w.z - 0.11, [0.3, 0.24, 0.18]));
  }
};

/** The parlour: "ridiculously ornate stucco cornices", the paper in its stripes, a gasolier on its ceiling rose, and the ammonia's stain and drip. */
const parlour: RoomOwnFn = (x) => {
  const L = loc(x);
  const stucco: Rgb = [0.86, 0.84, 0.78];
  cornice(L, stucco);
  for (const s of ['far', 'entry', 'right', 'left'] as const) { // the paper: stripes between the dado and the rail
    const F = L.to(s);
    const paper: G[] = [];
    for (let i = -11; i <= 11; i++) if (!L.open[s] || Math.abs(i * 0.62) > 2.1) paper.push(bx(0.2, L.H - 2.7, 0.015, i * 0.62, 1.1 + (L.H - 2.7) / 2, L.inner - 0.012, i % 2 ? [0.42, 0.2, 0.2] : [0.5, 0.44, 0.3]));
    F('trim', soft(merged(paper)));
    const e = L.inner - 0.5;
    for (const [a, b] of L.open[s] ? [[-e, -2.2], [2.2, e]] : [[-e, e]]) F('trim', bx(b! - a!, 0.09, 0.07, (a! + b!) / 2, 1.05, L.inner - 0.035, k(OAK, 1.1))); // the dado's rail, broken at a doorway
  }
  // the ceiling rose and its gasolier: four arms, a jet alight in the globe on each
  L.add('trim', lathe([[0.1, 0], [0.9, 0.02], [1.0, 0.08], [0.7, 0.1], [0.5, 0.16], [0.1, 0.18]], 0, 0, 0, stucco, 20).rotateX(Math.PI).translate(0, L.H, 0));
  const m = { pivot: [0, L.H, 0] as const, axis: [1, 0, 0.6] as const, swing: 0.022, rate: 0.7, phase: 0.6 };
  const brass: G[] = [tube([0, L.H - 0.12, 0], [0, L.H - 1.36, 0], 0.024, BRASS, 8), ring(0.05, 0.014, 0, L.H - 0.72, 0, k(BRASS, 1.2)),
    lathe([[0, -1.86], [0.03, -1.83], [0.02, -1.79], [0.07, -1.74], [0.15, -1.62], [0.13, -1.5], [0.05, -1.42], [0.06, -1.38], [0, -1.35]], 0, L.H, 0, BRASS, 14)];
  const arm = (a: number, r: number, y: number): [number, number, number] => [Math.cos(a) * r, L.H + y, Math.sin(a) * r];
  const jets: (readonly [Lamp, number, number, number])[] = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    const curl = [arm(a, 0.1, -1.6), arm(a, 0.3, -1.76), arm(a, 0.52, -1.79), arm(a, 0.69, -1.72), arm(a, 0.75, -1.56)];
    for (let j = 1; j < curl.length; j++) brass.push(tube(curl[j - 1]!, curl[j]!, 0.017, BRASS, 6));
    brass.push(sp(0.03, ...arm(a, 0.52, -1.79), k(BRASS, 1.15), 1, 1, 1, 6), bx(0.05, 0.016, 0.016, ...arm(a, 0.745, -1.6), k(BRASS, 0.8))); // (its cock)
    jets.push([gasGlobe(), Math.cos(a) * 0.75, -1.56, Math.sin(a) * 0.75]);
  }
  L.add.mov('iron', m, ...brass);
  L.add.hang({ ...together(jets), below: 0.55 }, 0, L.H, 0, m);
  // where it came through: "the ceiling was wet and dripping... the smell of ammonia"
  L.add('trim', blot(1.5, 3.6, L.H - 0.03, 2.4, AMMONIA, 3.3, false, 0.45), blot(0.8, 3.9, L.H - 0.032, 2.2, k(AMMONIA, 0.7), 3.9, false, 0.4).translate(0, -0.012, 0), blot(1.0, 3.7, 0.03, 2.4, k(AMMONIA, 0.45), 4.2, true, 0.45));
  // old paintings on the blind walls
  for (const [i, s] of (['far', 'right', 'left', 'entry'] as const).entries()) if (!L.open[s]) picture(L.to(s), L.inner, i % 2 ? 2.4 : -2.6, 3.0, 1.5 - 0.2 * i, 1.1, [0.13, 0.11, 0.09], [0.7, 0.56, 0.24], i % 2 ? 0.03 : -0.02);
};

/** The kitchen: pans hung from a rack over the lane, swinging; a shelf of crocks on its blind walls. */
const kitchen: RoomOwnFn = (x) => {
  const L = loc(x);
  const copper: Rgb = [0.56, 0.32, 0.2];
  L.add('beam', bx(0.08, 0.08, 3.4, -0.7, L.H - 1.6, 0, IRON), bx(0.08, 0.08, 3.4, 0.7, L.H - 1.6, 0, IRON));
  for (const [u, v] of [[-0.7, -1.6], [0.7, -1.6], [-0.7, 1.6], [0.7, 1.6]] as const) L.add('trim', chain(u, L.H, v, 1.56));
  for (let i = 0; i < 6; i++) {
    const [u, v] = [i % 2 ? 0.7 : -0.7, -1.3 + (i >> 1) * 1.3];
    const r = 0.16 + 0.05 * rnd(4.1, i);
    L.add.mov('trim', { pivot: [u, L.H - 1.64, v], axis: [0, 0, 1], swing: 0.1, rate: 0.9 + 0.2 * rnd(2.2, i), phase: i * 1.3 }, tube([u, L.H - 1.64, v], [u, L.H - 2.05, v], 0.012, IRON, 4), cy(r, r * 0.85, 0.12, 0, 0, 0, i % 3 ? copper : k(IRON, 1.3), 10).rotateZ(Math.PI / 2).translate(u, L.H - 2.05 - r, v));
  }
  for (const w of spans(L)) {
    const at = (w.a + w.b) / 2;
    const len = Math.min(2.6, w.b - w.a - 0.4);
    w.F('beam', bx(len, 0.06, 0.3, at, 1.7, w.z - 0.16, OAK), bx(len, 0.06, 0.3, at, 2.3, w.z - 0.16, OAK));
    for (let i = 0; i < Math.floor(len / 0.36); i++) w.F('wall', cy(0.1, 0.08, 0.18 + 0.1 * rnd(7.7, i), at - len / 2 + 0.2 + i * 0.36, i % 2 ? 1.73 : 2.33, w.z - 0.16, [0.6, 0.56, 0.46], 8));
  }
  L.add('trim', blot(0.8, -0.4, L.H - 0.03, 0.6, SOOT, 9.9, false, 0.4));
};

/** The upper hall: a gentleman's house begins here; paintings down the lane, hangings, a pendant lamp. */
const upperHall: RoomOwnFn = (x) => {
  const L = loc(x);
  pendant(L.add, 0, 0, L.H, 2.2, { shade: [0.3, 0.1, 0.1], phase: 2.0 });
  for (const [i, w] of spans(L).entries()) {
    const at = (w.a + w.b) / 2;
    if (w.b - w.a < 4) { picture(w.F, w.z, 0, 2.6, 1.3, 1.0, [0.12, 0.1, 0.09]); continue; }
    picture(w.F, w.z, at - 1.2, 2.5, 1.2, 0.9, [0.12, 0.1, 0.09]);
    picture(w.F, w.z, at + 1.4, 2.7, 0.8, 1.2, [0.1, 0.1, 0.12], [0.6, 0.48, 0.2], 0.03 * (i % 2 ? 1 : -1));
    w.F('cloth', hanging(i % 2 ? w.b - 0.6 : w.a + 0.6, w.z, L.H, 0.8, HANGING, i + 3));
  }
};

/** The coal cellar: the heaps, the chute's shaft of grey from the street, the flue's pipes under the vault. */
const coal: RoomOwnFn = (x) => {
  const L = loc(x);
  const heap = (u: number, v: number, r: number, seed: number): void => {
    const parts: G[] = [];
    for (let i = 0; i < 26; i++) {
      const [a, d] = [rnd(seed, i) * 6.28, Math.sqrt(rnd(seed, i + 30)) * r];
      const sz = 0.14 + 0.12 * rnd(seed, i + 60);
      parts.push(bx(sz, sz * 0.8, sz, 0, 0, 0, k(SOOT, 0.8 + 0.9 * rnd(seed, i + 90))).rotateY(a).rotateX(0.2 + 0.7 * rnd(seed, i + 120)).translate(u + Math.cos(a) * d, sz * 0.25 + 0.324 * r * Math.sqrt(Math.max(0, 1 - (d / (0.9 * r)) ** 2)), v + Math.sin(a) * d)); // (on the heap under it, whose own roundness it follows)
    }
    parts.push(sp(r * 0.9, u, 0, v, k(SOOT, 0.9), 1, 0.36, 1, 9));
    L.add('wall', merged(parts));
  };
  heap(-5.6, 5.4, 1.5, 1.1);
  heap(5.4, 5.8, 1.3, 2.3);
  heap(-5.8, -5.6, 1.1, 3.7);
  const far = L.to('far');
  far('beam', bx(1.2, 0.08, 2.6, -4.4, 2.6, L.inner - 1.2, OAK).rotateX(0).translate(0, 0, 0)); // the chute's board
  far('shine', bx(0.9, 0.5, 0.02, -4.4, L.H - 0.9, L.inner - 0.02, [0.3, 0.33, 0.38])); // the street's grating, grey with night
  pipeRun(L.to('left'), L.inner, -6, 6, L.H - 0.7, 0.16, k(RUST, 0.8), { d: 0.4 });
  pipeRun(L.to('right'), L.inner, -6, 6, L.H - 1.2, 0.1, k(IRON, 1.2), { d: 0.3 });
};

/** The servants' back hall: the bell-board high on its wall, each bell on its spring still trembling; the ammonia's stain come down here too. */
const backHall: RoomOwnFn = (x) => {
  const L = loc(x);
  const ws = spans(L);
  const w = ws[0];
  if (w) {
    const mid = (w.a + w.b) / 2;
    w.F('beam', bx(2.6, 0.7, 0.05, mid, 3.4, w.z - 0.03, k(MAHOGANY, 1.1)));
    for (let i = 0; i < 6; i++) {
      const bxx = mid - 1.05 + i * 0.42;
      w.F('trim', tube([bxx, 3.55, w.z - 0.06], [bxx, 3.35, w.z - 0.2], 0.008, BRASS, 3));
      w.F.mov('trim', { pivot: [bxx, 3.35, w.z - 0.2], axis: [0, 0, 1], swing: 0.06 + 0.04 * (i % 3), rate: 2.2 + 0.4 * i, phase: i }, lathe([[0.02, 0], [0.09, 0.02], [0.07, 0.1], [0.02, 0.14]], bxx, 3.21, w.z - 0.2, BRASS, 8));
    }
  }
  for (const s0 of ws) frost(s0.F, s0.z, s0.a, s0.b, () => 0, 1.2, 6, s0.a * 3.3, L.H);
  L.add('trim', blot(0.7, 0.3, L.H - 0.03, 0.4, AMMONIA, 1.4, false, 0.4), blot(0.5, 0.3, 0.03, 0.5, k(AMMONIA, 0.5), 1.9, true, 0.4));
};

/** A stair toward the cold: frost climbing its walls the higher it goes, the paper above the rail stained by the ammonia. */
const coldStair = (seed: number): RoomOwnFn => (x) => {
  const L = loc(x);
  for (const w of spans(L)) {
    const sgn = w.side === 'right' ? -1 : 1;
    const top = sgn * (x.r.rise > 0 ? 1 : -1); // which end of the frame's run is the stair's head
    for (let i = 0; i < 4; i++) {
      const at = top * (6.5 - i * 2.2);
      frost(w.F, w.z, at - 1.1, at + 1.1, (u) => stairAt(L, u * sgn), 2.2 - 0.4 * i, 7 - i, seed + i * 3 + w.side.length, L.H);
    }
    w.F('trim', tube([-7.5, stairAt(L, -7.5 * sgn) + 1.0, w.z - 0.1], [7.5, stairAt(L, 7.5 * sgn) + 1.0, w.z - 0.1], 0.035, k(MAHOGANY, 1.1), 6));
  }
};

/** The boiler's stair down to the coal cellar: the furnace's flues and the hot-water pipes running down its walls, soot. */
const boilerStair: RoomOwnFn = (x) => {
  const L = loc(x);
  for (const w of spans(L)) {
    const sgn = w.side === 'right' ? -1 : 1;
    const pts = [-7.5, 7.5].map((at) => [at, stairAt(L, at * sgn) + 3.4] as const);
    w.F('wall', tube([pts[0]![0], pts[0]![1], w.z - 0.3], [pts[1]![0], pts[1]![1], w.z - 0.3], 0.16, k(RUST, 0.8), 8), tube([pts[0]![0], pts[0]![1] - 0.6, w.z - 0.22], [pts[1]![0], pts[1]![1] - 0.6, w.z - 0.22], 0.08, k(IRON, 1.2), 6));
    w.F('trim', wallWash(3.4, 1.2, 0, stairAt(L, 0) + 4.5, w.z - 0.012, SOOT, 3.3, { strength: 0.55, foot: -0.6 })); // (2026-12-14: the soot worked into the wall: render/wallWash.ts)
  }
};

export const ROOMS: Readonly<Record<string, RoomOwnFn>> = {
  'munoz_rooms/back_hall': backHall, 'munoz_rooms/back_stair': coldStair(2.2), 'munoz_rooms/stairs': coldStair(5.9), 'munoz_rooms/boiler': boilerStair,
  'munoz_rooms/cold': cold, 'munoz_rooms/plant': plant, 'munoz_rooms/landing': landing, 'munoz_rooms/hall': hall, 'munoz_rooms/parlour': parlour,
  'munoz_rooms/kitchen': kitchen, 'munoz_rooms/upper_hall': upperHall, 'munoz_rooms/coal_room': coal,
};
