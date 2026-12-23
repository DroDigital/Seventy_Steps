/**
 * Martin's Beach built in code ("The Horror at Martin's Beach", Lovecraft and Sonia Greene; 2026-12-12, render/lore/shapesPlacesB.ts gathers
 * it): "the cliff-perched Wavecrest Inn", a summer hotel of white boards with its tower and its piazzas one over another, lit; the life-line
 * that none could let go of, run out from the life-guards' reel into the sea with the men on it leaning back against the pull, the foremost
 * already in to the chest, the rope beyond them jerking where it goes under; and the empty cradle of Capt. Orne's floating museum where the
 * fifty-foot thing the smack Alma killed was shown, "its thick and scaly hide" left on its ribs in rags, the "single, deep-set eye" in what
 * is left. Each in its own frame, feet at the origin, its length along x, its front toward +z, fitted to its prop's box. Render only.
 */

import * as THREE from 'three';
import { mixRgb, scaleRgb, type Rgb } from '../palette';
import type { Piece } from '../propShapes';
import { loft } from '../bodyKit';
import { lumpAt, movers, pick, plate, slab, solid, tube, turned, type V3 } from './placesBKit';
import type { ShapeFn } from './types';

const BOARDS: Rgb = [0.74, 0.72, 0.66]; // the inn's white paint in the moon
const SHINGLE: Rgb = [0.26, 0.25, 0.27];
const TRIMC: Rgb = [0.86, 0.84, 0.78];
const DARKPANE: Rgb = [0.05, 0.06, 0.08];
const WARMPANE: Rgb = [1, 0.78, 0.46];
const HIDE: Rgb = [0.26, 0.3, 0.27];
const TIMBER: Rgb = [0.36, 0.32, 0.27];

/** A gable roof's prism, its ridge along x: `w` half length, `d` half span, `h` its rise, its eaves on `y`. */
function gableRoof(w: number, d: number, h: number, y: number, c: Rgb): THREE.BufferGeometry {
  return plate([[-d, 0], [d, 0], [0, h]], 2 * w, -w, c).rotateY(Math.PI / 2).translate(0, y, 0);
}

/**
 * The Wavecrest Inn: three storeys of white boards thirty metres long under a gable of dark shingle with its dormers, a round tower at its
 * seaward corner with a conical cap and a flagstaff, a piazza on each of the two lower floors along the front on their posts and railings, the
 * chimneys, its name-board over the steps; a few of its windows lit (each lit pane a light), the rest dark. 34 m by 12 m, 20 m high.
 */
export const inn: ShapeFn = (p) => {
  const [W, D, H] = [17, 6, 20];
  const walls: THREE.BufferGeometry[] = [];
  const roof: THREE.BufferGeometry[] = [];
  const trim: THREE.BufferGeometry[] = [];
  const glow: THREE.BufferGeometry[] = [];
  const brick: THREE.BufferGeometry[] = [];
  const extra: Piece[] = [];
  const [bw, bd, storey] = [14.6, 4.4, 3.3];
  const top = storey * 3 + 0.6;
  walls.push(slab(2 * bw + 0.4, 0.6, 2 * bd + 0.4, 0, 0.3, 0, [0.4, 0.38, 0.36])); // the foundation
  walls.push(slab(2 * bw, top - 0.6, 2 * bd, 0, 0.6 + (top - 0.6) / 2, 0, BOARDS));
  for (let s = 1; s < 3; s++) trim.push(slab(2 * bw + 0.12, 0.18, 2 * bd + 0.12, 0, 0.6 + s * storey, 0, TRIMC)); // the belt courses
  trim.push(slab(2 * bw + 0.5, 0.3, 2 * bd + 0.5, 0, top + 0.05, 0, TRIMC)); // the cornice
  roof.push(gableRoof(bw + 0.6, bd + 0.9, 5.2, top - 0.1, SHINGLE));
  for (const s of [-1, 1]) walls.push(plate([[-bd, 0], [bd, 0], [0, 4.9]], 0.2, -0.1, BOARDS).rotateY(Math.PI / 2).translate(s * (bw - 0.05), top, 0)); // the gable ends
  for (let k = 0; k < 5; k++) { // dormers on the front slope
    const x = -10 + k * 5;
    walls.push(slab(1.8, 1.8, 2.2, x, top + 1.2, bd - 0.6, BOARDS));
    roof.push(gableRoof(1.2, 1.25, 1, top + 2.1, SHINGLE).rotateY(Math.PI / 2).translate(x, 0, bd - 0.6));
  }
  for (const x of [-9, 3, 11]) brick.push(slab(1.2, 3.4, 1, x, top + 4.6, -0.6, [0.36, 0.24, 0.2]), slab(1.4, 0.2, 1.2, x, top + 6.4, -0.6, [0.3, 0.2, 0.18]));
  // the tower at the seaward corner, round, its cap, its flag
  const [tx, tz, tr] = [bw + 0.4, bd - 0.2, 2.9];
  walls.push(turned([[tr, -0.12], [tr, top + 3.4]], 16, BOARDS).translate(tx, 0, tz)); // (its foot a little under the foundation's: they shared a plane)
  trim.push(turned([[tr + 0.15, top + 3.3], [tr + 0.25, top + 3.6]], 16, TRIMC).translate(tx, 0, tz));
  roof.push(turned([[tr + 0.5, top + 3.6], [tr * 0.55, top + 5.8], [0.15, top + 8.4], [0.05, top + 8.6]], 16, SHINGLE).translate(tx, 0, tz));
  trim.push(tube([[tx, top + 8.4, tz], [tx, top + 10.6, tz]], 0.05, 4, TRIMC, { steps: 1 }));
  // the piazzas: two decks along the front, their posts, rails and the roof over the upper
  const [p0, p1] = [bd, bd + 2.7];
  for (const [y, roofY] of [[0.7, storey + 0.6], [storey + 0.7, storey * 2 + 0.4]] as const) {
    trim.push(slab(2 * bw - 0.4, 0.2, p1 - p0, 0, y, (p0 + p1) / 2, [0.5, 0.46, 0.42]));
    for (let x = -bw + 0.4; x <= bw - 0.3; x += 2.4) trim.push(slab(0.18, roofY - y, 0.18, x, (y + roofY) / 2, p1 - 0.15, TRIMC));
    trim.push(slab(2 * bw - 0.4, 0.1, 0.1, 0, y + 0.95, p1 - 0.15, TRIMC), slab(2 * bw - 0.4, 0.08, 0.08, 0, y + 0.25, p1 - 0.15, TRIMC));
    for (let x = -bw + 0.55; x < bw - 0.4; x += 0.34) trim.push(slab(0.05, 0.62, 0.05, x, y + 0.58, p1 - 0.15, TRIMC)); // balusters
    trim.push(slab(2 * bw - 0.2, 0.16, p1 - p0 + 0.4, 0, roofY + 0.1, (p0 + p1) / 2 + 0.2, [0.46, 0.43, 0.4]));
  }
  for (let k = 0; k < 4; k++) trim.push(slab(3, 0.18, 0.4, 0, 0.5 - k * 0.16, p1 + 0.2 + k * 0.4, [0.5, 0.46, 0.42])); // the steps
  trim.push(slab(6.4, 0.7, 0.12, 0, storey * 2 + 0.85, p1 + 0.12, [0.3, 0.26, 0.22])); // its name-board
  // the windows: tall sashes on every floor, front and ends; a few lit
  let lit = 0;
  const pane = (x: number, y: number, z: number, along: 'x' | 'z', side: number, seed: number): void => {
    const [gw, gh] = [0.9, 1.7];
    const sx = along === 'x' ? gw : 0.08, sz = along === 'x' ? 0.08 : gw;
    const frame = (w: number, h: number, dx: number, dy: number): void => void trim.push(slab(along === 'x' ? w : 0.1, h, along === 'x' ? 0.1 : w, x + (along === 'x' ? dx : side * 0.04), y + dy, z + (along === 'z' ? dx : side * 0.04), TRIMC));
    frame(gw + 0.24, 0.12, 0, gh / 2 + 0.06);
    frame(gw + 0.3, 0.1, 0, -gh / 2 - 0.05);
    frame(0.1, gh, -gw / 2 - 0.07, 0);
    frame(0.1, gh, gw / 2 + 0.07, 0);
    const on = pick(p.seed, seed) < 0.24;
    if (on) {
      glow.push(slab(sx, gh, sz, x, y, z, mixRgb(WARMPANE, [1, 0.6, 0.3], pick(p.seed, seed + 3))));
      if (lit++ < 7) extra.push({ mat: 'glow', light: 'window', at: along === 'x' ? [x, y, z + side * 0.6] : [x + side * 0.6, y, z], glass: [x, y, z] });
    } else trim.push(slab(sx, gh, sz, x, y, z, DARKPANE));
  };
  let n = 0;
  for (let s = 0; s < 3; s++) {
    const y = 0.6 + s * storey + 1.55;
    for (let x = -bw + 1.4; x <= bw - 1.3; x += 2.4) pane(x, y, bd + 0.03, 'x', 1, n++);
    for (const side of [-1, 1]) for (const z of [-2.2, 1.6]) if (!(side > 0 && z > 0)) pane(side * (bw + 0.03), y, z, 'z', side, n++);
    for (let k = 0; k < 3; k++) { const a = (k - 1) * 0.7 + 0.2; pane(tx + Math.sin(a) * (tr + 0.03), y, tz + Math.cos(a) * (tr + 0.03), 'x', 1, n++); }
  }
  for (let k = 0; k < 5; k++) pane(-10 + k * 5, top + 1.2, bd + 0.52, 'x', 1, n++); // the dormers'
  const fit = (g: THREE.BufferGeometry): THREE.BufferGeometry => g.scale(p.w / W, p.h / H, p.d / D);
  const k = [p.w / W, p.h / H, p.d / D] as const;
  return [
    { mat: 'clapboard', geo: fit(solid(walls, { metres: 2 })) },
    { mat: 'shingle', geo: fit(solid(roof, { metres: 2 })) },
    { mat: 'trim', geo: fit(solid(trim, { metres: 1 })) },
    { mat: 'brick', geo: fit(solid(brick)), smoke: [[-9 * k[0], (top + 6.5) * k[1], -0.6 * k[2]]] },
    ...(glow.length ? [{ mat: 'glow' as const, geo: fit(solid(glow)) }] : []),
    ...extra.map((e) => ({ ...e, at: [e.at![0] * k[0], e.at![1] * k[1], e.at![2] * k[2]] as [number, number, number], glass: e.glass && ([e.glass[0] * k[0], e.glass[1] * k[1], e.glass[2] * k[2]] as [number, number, number]) })),
  ];
};

/** The sand under the rope, by x: the beach, the bank into the basin, its bed (the piece stood with its middle 27.3 m behind the fight's, +x out to sea: the basin's edge 1.9 m past it). */
const groundAt = (x: number): number => (x < 1.9 ? 0 : x > 4.6 ? -1.1 : -((x - 1.9) / 2.7) * 1.1);

/** A man on the rope, leaning back from the sea against its pull, his hands on it at `hand`, his feet on `g`; `sink` metres more of him under. */
function man(x: number, z: number, g: number, sink: number, seed: number, hat: number): { cloth: THREE.BufferGeometry[]; skin: THREE.BufferGeometry[]; hand: V3 } {
  const coat: Rgb = scaleRgb([[0.14, 0.14, 0.17], [0.2, 0.17, 0.14], [0.6, 0.58, 0.54], [0.11, 0.12, 0.12]][seed % 4] as unknown as Rgb, 0.9 + pick(seed, 1) * 0.2);
  const legs: Rgb = seed % 4 === 2 ? [0.2, 0.22, 0.3] : [0.1, 0.1, 0.11];
  const skin: Rgb = mixRgb([0.62, 0.5, 0.42], [0.5, 0.5, 0.5], pick(seed, 2) * 0.4);
  const y = g - sink;
  const lean = 0.42 + pick(seed, 3) * 0.16; // the angle off upright, back toward the land
  const hip: V3 = [x, y + 0.92, z];
  const sh: V3 = [x - Math.sin(lean) * 0.62, y + 0.92 + Math.cos(lean) * 0.62, z];
  const head: V3 = [sh[0] - Math.sin(lean) * 0.26, sh[1] + Math.cos(lean) * 0.24, z];
  const hand: V3 = [x + 0.28, y + 1.12, z];
  const cloth: THREE.BufferGeometry[] = [];
  const out: THREE.BufferGeometry[] = [];
  const torso = loft([{ y: 0, rx: 0.17, rz: 0.12 }, { y: 0.3, rx: 0.18, rz: 0.12 }, { y: 0.58, rx: 0.22, rz: 0.13 }, { y: 0.68, rx: 0.12, rz: 0.1 }], coat, 8, 2.6);
  cloth.push(torso.rotateX(0).rotateZ(lean).translate(hip[0], hip[1] - 0.04, hip[2]));
  for (const s of [-1, 1]) {
    const shoulder: V3 = [sh[0], sh[1] - 0.06, z + s * 0.2];
    const elbow: V3 = [(shoulder[0] + hand[0]) / 2 + 0.06, (shoulder[1] + hand[1]) / 2 - 0.12, z + s * 0.16];
    cloth.push(tube([shoulder, elbow, [hand[0] - 0.06, hand[1], z + s * 0.07]], 0.055, 5, coat, { steps: 6 }));
    out.push(lumpAt(0.06, hand[0], hand[1], z + s * 0.06, skin, [1.2, 0.9, 0.8], seed + s, 0.1, 0));
    // the legs: the forward one braced straight into the sand, the other bent under him
    const foot: V3 = s < 0 ? [x + 0.5, y + 0.06, z + s * 0.12] : [x + 0.05, y + 0.06, z + s * 0.12];
    const knee: V3 = s < 0 ? [x + 0.26, y + 0.5, z + s * 0.11] : [x + 0.32, y + 0.42, z + s * 0.12];
    cloth.push(tube([[hip[0], hip[1] - 0.05, z + s * 0.1], knee, foot], 0.075, 5, legs, { steps: 6 }));
    cloth.push(slab(0.28, 0.1, 0.11, foot[0] + 0.06, y + 0.05, foot[2], [0.08, 0.07, 0.06], 0, 0, s < 0 ? -0.3 : 0));
  }
  out.push(lumpAt(0.12, head[0], head[1], head[2], skin, [0.85, 1.05, 0.9], seed, 0.06, 1), tube([[sh[0] + 0.02, sh[1] - 0.04, z], [head[0], head[1] - 0.03, z]], 0.055, 6, skin, { steps: 1 })); // (his neck; 2026-12-22: his head stood off his collar)
  if (hat === 1) cloth.push(turned([[0.17, 0], [0.17, 0.02], [0.1, 0.03], [0.1, 0.1]], 10, [0.72, 0.66, 0.5]).rotateZ(lean * 0.6).translate(head[0], head[1] + 0.07, head[2])); // a boater
  if (hat === 2) cloth.push(lumpAt(0.13, head[0] - 0.02, head[1] + 0.07, head[2], [0.14, 0.13, 0.13], [1.05, 0.5, 1.05], seed + 9, 0.02, 1)); // a cap
  return { cloth, skin: out, hand };
}

/**
 * The life-line: the life-guards' reel on its posts with the ring-buoy hung by it, the rope run out from it down the sand and into the
 * basin, and on it, all one way, the men who took hold to haul and could not let go: leaning back against it, heels dug in, the last
 * ones in the water to the waist and the chest; beyond the foremost the rope goes under, and that end of it jerks. Along x 14 m, +x out to sea.
 */
export const lifeline: ShapeFn = (p) => {
  const [W, D, H] = [7, 0.8, 2.2];
  const cloth: THREE.BufferGeometry[] = [];
  const skin: THREE.BufferGeometry[] = [];
  const wood: THREE.BufferGeometry[] = [];
  const hemp: Rgb = [0.6, 0.52, 0.38];
  // the reel: two posts, the drum, the crank, the ring-buoy on a peg
  const rx = -6.6;
  for (const s of [-1, 1]) wood.push(slab(0.14, 1.3, 0.14, rx, 0.55, s * 0.45, TIMBER));
  wood.push(tint2(new THREE.CylinderGeometry(0.3, 0.3, 0.76, 12).rotateX(Math.PI / 2).translate(rx, 0.95, 0), [0.5, 0.42, 0.3]));
  wood.push(tint2(new THREE.CylinderGeometry(0.33, 0.33, 0.04, 12).rotateX(Math.PI / 2).translate(rx, 0.95, 0.39), [0.3, 0.26, 0.2]), tint2(new THREE.CylinderGeometry(0.33, 0.33, 0.04, 12).rotateX(Math.PI / 2).translate(rx, 0.95, -0.39), [0.3, 0.26, 0.2]));
  wood.push(tint2(new THREE.TorusGeometry(0.31, 0.04, 5, 14).rotateY(Math.PI / 2).translate(rx, 0.95, 0), hemp)); // rope still on the drum
  wood.push(slab(0.05, 0.3, 0.05, rx, 0.85, 0.5, [0.3, 0.3, 0.32]), slab(0.05, 0.05, 0.22, rx, 0.72, 0.6, [0.3, 0.3, 0.32]));
  wood.push(tint2(new THREE.TorusGeometry(0.34, 0.08, 6, 16).translate(rx - 0.32, 1.0, -0.56), [0.86, 0.84, 0.8])); // the ring-buoy, white...
  for (let k = 0; k < 4; k++) wood.push(slab(0.1, 0.17, 0.17, rx - 0.32 + Math.cos(k * Math.PI / 2) * 0.34, 1.0 + Math.sin(k * Math.PI / 2) * 0.34, -0.56, [0.7, 0.16, 0.12])); // ...banded red
  // the men, and the rope through their hands
  const at = [-5.2, -4, -2.8, -1.6, -0.4, 0.8, 2, 3.2, 4.3, 5.3];
  const rope: V3[] = [[rx + 0.2, 0.95, 0]];
  for (const [i, x] of at.entries()) {
    const g = groundAt(x);
    const sink = x > 3 ? 0.3 + (x - 3) * 0.3 : 0; // the foremost drawn down into the bed
    const z = (i % 2 ? 0.14 : -0.14) + (pick(p.seed, i) - 0.5) * 0.1;
    const m = man(x, z, g, sink, p.seed + i * 13, i % 3 === 0 ? 1 : i % 3 === 1 ? 2 : 0);
    cloth.push(...m.cloth);
    skin.push(...m.skin);
    rope.push([m.hand[0], m.hand[1], m.hand[2] * 0.3]);
  }
  cloth.push(tube(rope, 0.035, 5, hemp, { steps: rope.length * 4 }));
  // beyond the foremost: the rope goes down into the water, and jerks
  const last = rope[rope.length - 1]!;
  const under: V3[] = [last, [last[0] + 0.6, last[1] - 0.5, 0], [W - 0.1, -1.25, 0.1]];

  for (let k = 0; k < 6; k++) wood.push(slab(0.35, 0.05, 0.12, at[k]! + 0.55, groundAt(at[k]! + 0.55) + 0.01, (pick(p.seed, k + 30) - 0.5) * 0.4, [0.42, 0.38, 0.3], 0.1)); // the furrows their heels have ploughed
  const fit = (g: THREE.BufferGeometry): THREE.BufferGeometry => g.scale(p.w / W, p.h / H, p.d / D);
  const jerk = movers([{ geo: fit(tube(under, 0.035, 5, scaleRgb(hemp, 0.8), { steps: 8 })), move: { pivot: [last[0] * (p.w / W), last[1] * (p.h / H), last[2] * (p.d / D)], axis: [0, 0, 1], swing: 0.06, rate: 2.6, phase: p.seed } }], 0.8);
  return [
    { mat: 'cloth', geo: fit(solid(cloth, { metres: 0.6 })) },
    { mat: 'wax', geo: fit(solid(skin, { metres: 0.4 })) },
    { mat: 'wood', geo: fit(solid(wood, { metres: 0.8 })) },
    { mat: 'cloth', geo: jerk },
  ];
};
const tint2 = (g: THREE.BufferGeometry, c: Rgb): THREE.BufferGeometry => {
  const n = g.getAttribute('position').count;
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) col.set(c, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
};

/**
 * The cradle of Capt. Orne's floating museum, come ashore when the vessel broke from the hotel wharf: a keelson and a row of curved ribs
 * shaped to hold a body fifty feet long and ten through, the frame of its glass case broken over one end with two panes left, the placard
 * board, and on the ribs what the sea did not take: rags of the grey, scaled hide hanging from the beam and stirring, and over the far ribs a
 * great sheet of it still draped, the socket of the single deep-set eye in it. Along x 14 m.
 */
export const cradle: ShapeFn = (p) => {
  const [W, D, H] = [7, 2.2, 4.2];
  const wood: THREE.BufferGeometry[] = [];
  const hide: THREE.BufferGeometry[] = [];
  const glass: THREE.BufferGeometry[] = [];
  const dark: THREE.BufferGeometry[] = [];
  const R = 1.55, cy = 1.95;
  wood.push(slab(2 * W - 0.4, 0.3, 0.4, 0, 0.15, 0, TIMBER));
  for (let k = 0; k < 9; k++) {
    const x = -W + 0.8 + k * 1.6;
    wood.push(slab(0.3, 0.16, 2 * D - 0.2, x, 0.08, 0, scaleRgb(TIMBER, 0.85))); // a sleeper
    const arc: V3[] = [];
    for (let i = 0; i <= 10; i++) { const a = Math.PI + (i / 10) * Math.PI; arc.push([x, cy + Math.sin(a) * R, Math.cos(a) * R]); }
    wood.push(tube(arc, 0.09, 5, scaleRgb(TIMBER, 0.9 + pick(p.seed, k) * 0.2), { steps: 20 }));
    for (const s of [-1, 1]) wood.push(slab(0.14, cy + 0.3, 0.14, x, (cy + 0.3) / 2, s * R, TIMBER));
  }
  for (const s of [-1, 1]) wood.push(slab(2 * W - 0.6, 0.16, 0.16, 0, cy + 0.32, s * R, TIMBER)); // the rails along the ribs' heads
  // the gallows at each end and the beam between, that the case and the awning hung from
  for (const x of [-W + 0.3, W - 0.3]) wood.push(slab(0.2, H - 0.1, 0.2, x, (H - 0.1) / 2, 0, TIMBER));
  wood.push(slab(2 * W - 0.2, 0.2, 0.22, 0, H - 0.1, 0, TIMBER));
  // the glass case over the near third: its frame, broken, two panes still in it
  for (const x of [-W + 0.6, -W + 2.6, -W + 4.6]) for (const s of [-1, 1]) wood.push(slab(0.08, 2.4, 0.08, x, cy + 1.5 - (x > -W + 4 && s > 0 ? 0.5 : 0), s * (R + 0.15), [0.3, 0.24, 0.18]));
  for (const s of [-1, 1]) wood.push(slab(4.2, 0.08, 0.08, -W + 2.6, cy + 2.66, s * (R + 0.15), [0.3, 0.24, 0.18], 0, 0, s > 0 ? 0.12 : 0));
  glass.push(slab(1.9, 1.9, 0.02, -W + 1.6, cy + 1.5, R + 0.15, [0.5, 0.56, 0.6]), slab(1.9, 1.2, 0.02, -W + 3.6, cy + 1.2, -(R + 0.15), [0.5, 0.56, 0.6]));
  for (let k = 0; k < 8; k++) glass.push(slab(0.2 + pick(p.seed, k) * 0.2, 0.02, 0.14, -W + 0.6 + pick(p.seed, k + 5) * 4, 0.02, (pick(p.seed, k + 9) - 0.5) * 3.6, [0.5, 0.56, 0.6], pick(p.seed, k) * 3)); // shards on the sand
  // the placard on its post
  wood.push(slab(0.1, 1.5, 0.1, -W - 0.3, 0.75, 1.9, TIMBER), slab(1.2, 0.8, 0.06, -W - 0.3, 1.5, 1.95, [0.6, 0.56, 0.48]));
  // the sheet of hide still draped over the far ribs: a membrane over the half round, sagging between the ribs, ragged at its edges
  const nx = 28, na = 16;
  const x0 = W - 6.4, x1 = W - 0.4;
  const pos: number[] = [];
  const col: number[] = [];
  const P = (i: number, j: number): [number, number, number] => {
    const u = i / nx, v = j / na;
    const x = x0 + (x1 - x0) * u;
    const a = Math.PI * (0.04 + v * 0.92); // over the top of the cradle, from one rail to the other
    const between = Math.abs(Math.sin(((x - (-W + 0.8)) / 1.6) * Math.PI));
    const r = R + 0.16 - 0.25 * between * Math.sin(v * Math.PI) ** 2;
    const droop = (u < 0.15 ? (0.15 - u) * 3 : 0) * Math.sin(v * Math.PI); // its torn end sags in
    return [x, cy + 0.3 + Math.sin(a) * r * 0.55 - droop, Math.cos(a) * r];
  };
  const eye = { u: 0.78, v: 0.5 };
  const C = (i: number, j: number): Rgb => {
    const u = i / nx, v = j / na;
    const scale = (Math.sin(u * 90 + Math.sin(v * 30) * 2) * Math.sin(v * 50) > 0.2 ? 0.8 : 1) * (0.85 + 0.3 * pick(p.seed, i * 31 + j));
    const near = Math.hypot((u - eye.u) * 3, v - eye.v);
    return near < 0.12 ? [0.03, 0.03, 0.04] : near < 0.18 ? scaleRgb(HIDE, 0.5) : scaleRgb(mixRgb(HIDE, [0.4, 0.42, 0.36], v), scale);
  };
  for (let i = 0; i < nx; i++) for (let j = 0; j < na; j++) {
    const ragged = (i === 0 || j === 0 || j === na - 1) && pick(p.seed, i * 7 + j) < 0.45;
    if (ragged) continue;
    const q = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)];
    const c = [C(i, j), C(i + 1, j), C(i + 1, j + 1), C(i, j + 1)];
    for (const [a, b, d] of [[0, 2, 1], [0, 3, 2], [0, 1, 2], [0, 2, 3]] as const) { pos.push(...q[a]!, ...q[b]!, ...q[d]!); col.push(...c[a]!, ...c[b]!, ...c[d]!); } // (both sides: it is seen from within the ribs too)
  }
  const sheet = new THREE.BufferGeometry();
  sheet.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  sheet.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  sheet.computeVertexNormals();
  hide.push(sheet);
  const [ex, ey, ez] = P(Math.round(eye.u * nx), Math.round(eye.v * na));
  dark.push(lumpAt(0.36, ex, ey - 0.12, ez, [0.02, 0.02, 0.03], [1.3, 0.7, 1], 3, 0.1, 1)); // the socket's dark, sunk under the hide
  hide.push(tint2(new THREE.TorusGeometry(0.42, 0.09, 6, 14).rotateX(Math.PI / 2).translate(ex, ey + 0.04, ez), scaleRgb(HIDE, 0.7))); // its rim
  // rags of it hanging from the beam, stirring
  const rags: { geo: THREE.BufferGeometry; move: { pivot: V3; axis: V3; swing: number; rate: number; phase: number } }[] = [];
  for (let k = 0; k < 7; k++) {
    const x = -W + 4.6 + k * 1.1 + pick(p.seed, k + 50) * 0.4;
    const long = 1.1 + pick(p.seed, k + 60) * 1.4;
    const top: V3 = [x, H - 0.2, 0.12 * (k % 2 ? 1 : -1)];
    rags.push({ geo: tube([top, [x + 0.1, H - 0.2 - long * 0.5, top[2]], [x - 0.05, H - 0.2 - long, top[2] * 1.5]], (t) => 0.22 * (1 - t * 0.5), 4, scaleRgb(HIDE, 0.8 + pick(p.seed, k) * 0.4), { steps: 6, flat: 0.15 }), move: { pivot: top, axis: [1, 0, 0], swing: 0.12, rate: 0.6 + pick(p.seed, k + 70) * 0.4, phase: k * 1.3 } });
  }
  const fit = (g: THREE.BufferGeometry): THREE.BufferGeometry => g.scale(p.w / W, p.h / H, p.d / D);
  const kk = [p.w / W, p.h / H, p.d / D] as const;
  return [
    { mat: 'wood', geo: fit(solid(wood, { metres: 1 })) },
    { mat: 'cloth', geo: fit(solid(hide, { metres: 0.8 })) },
    { mat: 'rock', geo: fit(solid(dark)) },
    { mat: 'glass', geo: fit(solid(glass)) },
    { mat: 'cloth', geo: movers(rags.map(({ geo, move }) => ({ geo: fit(geo), move: { ...move, pivot: [move.pivot[0] * kk[0], move.pivot[1] * kk[1], move.pivot[2] * kk[2]] as V3 } })), 0.8) },
  ];
};

/**
 * The crag the inn stands on (2026-12-22: it hung seven metres up over the shoulder of one rock): a headland of bedded rock `p.w` by `p.d`
 * (half) and `p.h` high, level on its head, its sides broken into buttresses and clefts and stepped where a bed stands out, wider at its foot.
 */
export const crag: ShapeFn = (p) => {
  const [W, D, H] = [p.w, p.d, p.h];
  const n = 40;
  const noise = (i: number, k: number): number => { const s = Math.sin((i % n) * 127.1 + k * 311.7 + p.seed * 7.3) * 43758.5453; return s - Math.floor(s) - 0.5; };
  const beds = [[-0.08, 1.2], [0.1, 1.16], [0.24, 1.13], [0.27, 1.05], [0.46, 1.03], [0.6, 1.06], [0.64, 0.98], [0.82, 0.97], [0.94, 0.99], [1, 0.95]] as const; // [share of the height, share of the plan]
  const at = (i: number, k: number): V3 => {
    const a = (i / n) * Math.PI * 2;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const cleft = Math.sin(i * 1.7 + p.seed) > 0.72 ? 1 : 0; // a gully down the face
    const r = beds[k]![1] + (1.1 - beds[k]![0]) * (0.1 * noise(i, 0) + 0.07 * noise(i, k + 3) - 0.09 * cleft);
    return [W * Math.sign(c) * Math.abs(c) ** 0.62 * r, H * beds[k]![0] + (k && k < beds.length - 1 ? H * 0.035 * noise(i, k + 20) : 0), D * Math.sign(s) * Math.abs(s) ** 0.62 * r];
  };
  const [pos, col]: [number[], number[]] = [[], []];
  const tone = p.set?.tint ?? [0.42, 0.41, 0.38];
  const face = (a: V3, b: V3, c: V3, k: number): void => { pos.push(...a, ...b, ...c); for (let j = 0; j < 3; j++) col.push(tone[0] * k, tone[1] * k, tone[2] * k); };
  for (let k = 0; k + 1 < beds.length; k++) for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1)];
    const shade = 0.78 + 0.16 * (k % 2) + 0.2 * noise(i, k + 40);
    face(a, d, c, shade);
    face(a, c, b, shade * 0.96);
  }
  for (let i = 0; i < n; i++) face([0, H, 0], at(i + 1, beds.length - 1), at(i, beds.length - 1), 1.02);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3));
  g.computeVertexNormals();
  return [{ mat: 'rock', geo: solid([g]) }];
};

export const MARTINS_SHAPES: Readonly<Record<string, ShapeFn>> = { mb_crag: crag, mb_inn: inn, mb_lifeline: lifeline, mb_cradle: cradle };
