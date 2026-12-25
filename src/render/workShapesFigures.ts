/**
 * The monuments' engines (world/monumentKit.ts stands them; render/setShapes.ts holds them with the built pieces): a standing ring that is
 * a gate, a lattice of beams, a great horn in its cradle, a gnomon, a windmill's sails, a gallows, a bell, a coffin-shaped clock, a stone
 * held in a band, and a mill's wheel (its colossi: render/workShapesColossi.ts). In the piece's own frame, feet at the origin, its breadth
 * along x, its front toward +z. Render only: geometry.
 */

import * as THREE from 'three';
import type { Prop } from '../world/props';
import { regionAt } from '../world/worldMap';
import { at, engrave, glyph, scriptOf } from './inscribe';
import { insideOut, tint } from './meshKit';
import { scaleRgb, type Rgb } from './palette';
import { stem } from './propKit';
import type { Piece } from './propShapes';
import { bx, k, lathe, placed, ring, sheet, sp, strand, tube, twoSided, type G } from './scenes/kit';
import { block, body, DARK, glowOf, IRON, lightAt, prism, rnd, stone, TIMBER } from './workKit';
import { finished, straps, type Groups } from './workMasonry';

const TAU = Math.PI * 2;
const BRONZE: Rgb = [0.42, 0.36, 0.26];
const ROPE: Rgb = [0.6, 0.55, 0.42];

/**
 * A standing ring: a gate that stands open on nothing. `p.w` its outer radius, its plane across x, `p.h` its crown: its foot is sunk in the
 * ground, so the way through it is on the level; a film of light within it, and a rim that glows.
 */
export function workRing(p: Prop): Piece[] {
  const [R, girth] = [p.w * 0.86, p.w * 0.14];
  const y = p.h - R - girth;
  const st: G[] = [];
  const rune: G[] = [];
  const n = 22;
  const wedge = (TAU * (R + girth)) / n;
  for (let i = 0; i < n; i++) { // cut in wedges, every other proud and signed on both its faces
    const [a, odd] = [((i + 0.5) / n) * TAU, i % 2 === 1];
    const [deep, wide, chip] = [girth * (odd ? 2.35 : 1.8), girth * (odd ? 2 : 1.86), rnd(p.seed, i) < 0.14 ? 0.86 : 1];
    const outer = wedge - 0.02;
    const inner = outer * ((R - girth) / (R + girth));
    const half = wide / 2;
    const block4: [number, number][] = [[-inner / 2, half], [inner / 2, half], [(outer / 2) * chip, -half], [-outer / 2, -half * chip]]; // (its outline laid flat, x along the ring, -z out)
    const g = prism(block4, -deep / 2, deep / 2, 1, stone(p, (odd ? 1.1 : 0.88) + 0.14 * (rnd(p.seed, i + 40) - 0.5)), true).rotateX(Math.PI / 2);
    st.push(g.rotateZ(a - Math.PI / 2).translate(Math.cos(a) * R, y + Math.sin(a) * R, 0));
    if (odd) for (const side of [-1, 1]) rune.push(engrave(at(glyph(scriptOf(regionAt(p.x, p.z)?.id), p.seed + i), 0, -girth * 0.52, girth * 1.05), {
      o: new THREE.Vector3(Math.cos(a) * R, y + Math.sin(a) * R, (side * deep) / 2),
      u: new THREE.Vector3(Math.sin(a) * side, -Math.cos(a) * side, 0),
      y: new THREE.Vector3(Math.cos(a), Math.sin(a), 0),
      n: new THREE.Vector3(0, 0, side),
    }, scaleRgb(glowOf(p), 0.9)));
  }
  for (const s of [-1, 1]) st.push(ring(R + girth * 0.78, girth * 0.1, 0, y, s * girth * 0.86, stone(p, 1.2), 'z', 48), ring(R - girth * 0.72, girth * 0.08, 0, y, s * girth * 0.86, stone(p, 1.16), 'z', 48));
  const rim = [ring(R - girth * 0.98, 0.07, 0, y, 0, glowOf(p), 'z', 48)];
  const film = [0, Math.PI].map((turn) => tint(new THREE.CircleGeometry(R - girth * 0.9, 48).rotateY(turn).translate(0, y, 0), glowOf(p)));
  return [...finished(p, { stone: st, glow: rim, rune, glass: film }), lightAt('sigil', 0, Math.max(2, y), 1.2), lightAt('sigil', 0, Math.max(2, y), -1.2)];
}

/** A lattice: a cage of beams about a second cage turned within it, lifted on four legs over the heads of those who walk under it; light at its joints. */
export function workFrame(p: Prop): Piece[] {
  const [a, t, lift] = [p.w, Math.max(0.2, p.w * 0.07), 3.6];
  const beam = (w: number, h: number, d: number, x: number, y: number, z: number, c: Rgb): G[] => { // a bar with a sunk face: its edges stand out along it
    const long = Math.max(w, h, d);
    const [bw, bh, bd] = [w, h, d].map((q) => (q === long ? q : q * 0.78)) as [number, number, number];
    const out = [bx(bw, bh, bd, x, y, z, c)];
    for (const s of [-1, 1]) for (const u of [-1, 1]) {
      const e = t * 0.36;
      if (long === h) out.push(bx(t * 0.28, h, t * 0.28, x + s * e, y, z + u * e, scaleRgb(c, 1.2)));
      else if (long === w) out.push(bx(w, t * 0.28, t * 0.28, x, y + s * e, z + u * e, scaleRgb(c, 1.2)));
      else out.push(bx(t * 0.28, t * 0.28, d, x + s * e, y + u * e, z, scaleRgb(c, 1.2)));
    }
    return out;
  };
  const cage = (half: number, tall: number, turn: number, y: number, c: Rgb): G[] => {
    const out: G[] = [];
    for (const s of [-1, 1]) for (const u of [-1, 1]) out.push(...beam(t, tall * 2, t, s * half, y, u * half, c), ...beam(half * 2 - t * 0.97, t, t, 0, y + s * half, u * half, c), ...beam(t, t, half * 2 - t * 0.97, s * half, y + u * half, 0, c));
    return out.map((x) => x.rotateY(turn));
  };
  const y = a + lift;
  // 2026-12-12: the inner cage stood 0.6 of the outer and touched it nowhere: it hung in the air. Turned an eighth, its four posts now run the
  // outer cage's whole height and meet the middles of its top and bottom rails, which carry it.
  const beams = [...cage(a, a, 0, y, stone(p, 1)), ...cage(a * Math.SQRT1_2, a - t * 0.14, Math.PI / 4, y, stone(p, 0.76))];
  for (const s of [-1, 1]) for (const u of [-1, 1]) {
    beams.push(bx(t * 1.2, lift, t * 1.2, s * a, lift / 2, u * a, stone(p, 0.8)), bx(t * 2.2, 0.3, t * 2.2, s * a, 0.15, u * a, stone(p, 0.95)), bx(t * 1.7, 0.22, t * 1.7, s * a, 0.4, u * a, stone(p, 1.1)), bx(t * 1.7, 0.2, t * 1.7, s * a, lift - 0.4, u * a, stone(p, 1.1)));
    beams.push(tube([s * a, lift * 0.62, u * a], [s * a * 0.55, lift + t * 0.2, u * a], t * 0.3, stone(p, 0.9), 6), tube([s * a, lift * 0.62, u * a], [s * a, lift + t * 0.2, u * a * 0.55], t * 0.3, stone(p, 0.9), 6)); // braced
  }
  const nodes: G[] = [];
  for (const s of [-1, 1]) for (const u of [-1, 1]) for (const w of [-1, 1]) {
    beams.push(bx(t * 1.7, t * 0.5, t * 1.7, s * a, y + w * (a + t * 0.55), u * a, stone(p, 1.2)));
    nodes.push(tint(new THREE.OctahedronGeometry(t * 1.05, 0).translate(s * a, y + w * a, u * a), glowOf(p)));
  }
  nodes.push(tint(new THREE.OctahedronGeometry(a * 0.2, 0).translate(0, y, 0), glowOf(p)), ring(a * 0.3, 0.03, 0, y, 0, scaleRgb(glowOf(p), 0.7), 'y', 28), ring(a * 0.36, 0.025, 0, y, 0, scaleRgb(glowOf(p), 0.5), 'x', 28));
  for (const s of [-1, 1]) for (const u of [-1, 1]) beams.push(tube([0, y, 0], [s * a * 0.98, y + a * 0.98, u * a * 0.98], 0.035, k(IRON, 0.8), 4), tube([0, y, 0], [s * a * 0.98, y - a * 0.98, u * a * 0.98], 0.035, k(IRON, 0.8), 4)); // the wires its heart is held by
  return [...finished(p, { stone: beams, glow: nodes }), lightAt('sigil', 0, y, 0)];
}

/** A great horn in a cradle: its mouth `p.w` in radius, its length `2 p.d`, lifted toward the sky before it (+z). */
export function workHorn(p: Prop): Piece[] {
  const [R, L] = [p.w, p.d * 2];
  const pts: [number, number][] = [[0.05, 0], [0.07, 0.02], [0.05, 0.05], [0.08, 0.3], [0.16, 0.55], [0.34, 0.76], [0.66, 0.92], [1, 1]].map(([x, y]) => [x! * R, y! * L]);
  const at = (t: number): number => {
    const i = pts.findIndex((q) => q[1] >= t * L);
    const [a, b] = [pts[Math.max(0, i - 1)]!, pts[i]!];
    return a[0] + ((t * L - a[1]) / Math.max(1e-6, b[1] - a[1])) * (b[0] - a[0]);
  };
  const lift = 0.42;
  const place = (g: G): G => g.rotateX(Math.PI / 2 - lift).translate(0, R * 0.5 + 1.2, -L * 0.46);
  const metal: G[] = [place(lathe(pts, 0, 0, 0, BRONZE, 72)), place(insideOut(tint(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x * 0.96, y * 0.995)), 72), DARK)))]; // its inside, seen down the mouth (2026-12-12: its normals turned inward with its faces; mirrored, it was lit as the outside is)
  for (const t of [0.12, 0.3, 0.46, 0.6, 0.72, 0.83]) metal.push(place(ring(at(t) + 0.01, R * 0.022, 0, t * L, 0, k(BRONZE, 1.5), 'y', 40)), place(ring(at(t + 0.015) + 0.005, R * 0.012, 0, (t + 0.018) * L, 0, k(BRONZE, 0.7), 'y', 40)));
  metal.push(place(ring(R * 0.99, R * 0.03, 0, L * 0.998, 0, k(BRONZE, 1.6), 'y', 72))); // the bead of its lip
  for (let i = 0; i < 24; i++) metal.push(place(sp(R * 0.022, Math.sin((i / 24) * TAU) * R * 0.84, L * 0.962, Math.cos((i / 24) * TAU) * R * 0.84, k(BRONZE, 1.6), 1, 1, 1, 6)));
  const wood: G[] = [];
  for (const z of [-L * 0.3, L * 0.12]) {
    const top = R * 0.5 + 1.2 + (z + L * 0.46) * Math.sin(lift) - 0.2;
    for (const s of [-1, 1]) wood.push(stem([s * R * 0.7, 0, z], [0, top, z], 0.24, 0.2, 12, TIMBER), tube([s * R * 0.4, top * 0.42, z], [s * R * 0.36, 0.1, z + (z < 0 ? 1 : -1) * L * 0.1], 0.12, k(TIMBER, 0.85), 8)); // the shears, and a prop to each
    wood.push(tube([-R * 0.44, top * 0.38, z], [R * 0.44, top * 0.38, z], 0.13, k(TIMBER, 0.9), 8));
    metal.push(placed(ring(0.26, 0.06, 0, 0, 0, IRON, 'z', 14), 0, top - 0.02, z));
  }
  for (const s of [-1, 1]) wood.push(bx(0.34, 0.3, L * 0.62, s * R * 0.7, 0.15, -L * 0.09, k(TIMBER, 0.75))); // the sleds it was drawn here on
  const g: Groups = { metal, wood };
  if (p.set?.glow) g.glow = [place(tint(new THREE.TorusGeometry(R * 0.915, 0.075, 10, 96).rotateX(Math.PI / 2).translate(0, L * 1.006, 0), glowOf(p)))];
  return finished(p, g);
}

/** A gnomon: a fin of stone leaning to its point, `2 p.d` long and `p.h` high, on a slab, edged and coursed, the hours cut in it. */
export function workGnomon(p: Prop): Piece[] {
  const fin = prism([[-p.d, 0], [p.d, 0], [p.d, -p.h]], -p.w, p.w, 1, stone(p, 0.95), true).rotateX(Math.PI / 2).rotateY(Math.PI / 2);
  const st: G[] = [fin, block(p.w * 5, 0.18, p.d * 2.3, 0, 0.09, 0, stone(p, 0.72)), block(p.w * 4.2, 0.12, p.d * 2.2, 0, 0.21, 0, stone(p, 0.92))];
  const [slope, angle] = [Math.hypot(p.d * 2, p.h), Math.atan2(p.h, p.d * 2)];
  // (the fin rises from +z's foot to its height at -z)
  for (const s of [-1, 1]) {
    st.push(placed(bx(0.1, 0.22, slope - 0.1, 0, 0, 0, stone(p, 1.2)), s * (p.w + 0.01), p.h / 2 - 0.16, 0, 0, angle));
    const rows = Math.max(3, Math.round(p.h / 0.9));
    for (let i = 1; i < rows; i++) {
      const y = (i * p.h) / rows;
      const len = p.d * 2 * (1 - y / p.h) - 0.4;
      if (len > 0.3) st.push(bx(0.05, 0.05, len, s * (p.w + 0.005), y, -p.d + len / 2 + 0.05, stone(p, i % 2 ? 1.12 : 0.8)));
    }
  }
  st.push(placed(bx(p.w * 2 + 0.16, 0.12, slope, 0, 0, 0, stone(p, 1.22)), 0, p.h / 2 + 0.03, 0, 0, angle));
  const g: Groups = { stone: st };
  if (p.set?.glow) {
    g.glow = [-1, 1].map((s) => bx(0.05, 0.08, p.d * 2, s * (p.w + 0.035), 0.5, 0, glowOf(p)));
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) g.glow.push(bx(0.05, 0.3 + 0.16 * (i % 2), 0.06, s * (p.w + 0.035), 0.72, -p.d * 0.9 + i * p.d * 0.25, glowOf(p)));
  }
  return finished(p, g);
}

/** A windmill's sails: four lattice arms on a hub, `p.w` long, turned a little from the upright, their cloth half furled and torn. */
export function workSails(p: Prop): Piece[] {
  const R = p.w;
  const wood: G[] = [tint(new THREE.CylinderGeometry(0.34, 0.34, 1.1, 16).rotateX(Math.PI / 2), TIMBER), bx(0.62, 0.62, 0.34, 0, 0, 0.5, k(TIMBER, 0.85)).rotateZ(0.3)];
  const metal: G[] = [ring(0.36, 0.05, 0, 0, 0.32, IRON, 'z', 18), ring(0.36, 0.05, 0, 0, -0.3, IRON, 'z', 18), sp(0.2, 0, 0, 0.68, IRON, 1, 1, 0.6, 12)];
  const cloth: G[] = [];
  for (let i = 0; i < 4; i++) {
    const turn = i * (Math.PI / 2) + 0.3;
    const arm: G[] = [bx(0.18, R, 0.16, 0, R / 2, 0.5, TIMBER), bx(0.1, R * 0.8, 0.08, R * 0.17, R * 0.58, 0.5, TIMBER), bx(0.08, R * 0.8, 0.07, -R * 0.07, R * 0.58, 0.5, k(TIMBER, 0.9))];
    const bars = 11;
    for (let j = 0; j < bars; j++) if (rnd(p.seed, i * 13 + j) > 0.12) arm.push(placed(bx(R * 0.255, 0.05, 0.05, 0, 0, 0, k(TIMBER, 0.8 + 0.4 * rnd(p.seed, i * 13 + j + 3))), R * 0.05, R * (0.19 + (0.78 * j) / (bars - 1)), 0.5, 0, 0, (rnd(p.seed, i * 7 + j) - 0.5) * 0.06)); // the lattice, a bar gone here and there
    metal.push(bx(0.24, 0.12, 0.22, 0, R * 0.12, 0.5, IRON).rotateZ(turn), bx(0.24, 0.12, 0.22, 0, R * 0.3, 0.5, IRON).rotateZ(turn));
    for (const x of arm) wood.push(x.rotateZ(turn));
    const torn = 0.35 + 0.5 * rnd(p.seed, i + 60);
    const [x0, x1, y1] = [0.02 * R, 0.165 * R, R * 0.97];
    const drop = R * (i % 2 ? 0.26 : 0.62);
    cloth.push(twoSided(sheet(7, 12, (u, v) => k([0.7, 0.66, 0.57], 0.72 + 0.3 * rnd(p.seed, Math.round(u * 7) + Math.round(v * 12) * 9 + i)), (u, v) => { // the cloth bellied in its frame, its foot in rags
      const rag = v < 0.1 ? R * 0.09 * rnd(p.seed, Math.round(u * 7) + i * 8) * torn : 0;
      return [x0 + (x1 - x0) * u, y1 - drop * (1 - v) + rag, 0.45 - 0.09 * Math.sin(u * Math.PI) * Math.sin(Math.min(1, v + 0.2) * Math.PI)];
    })).rotateZ(turn));
    cloth.push(tube([x0, y1 - drop - 0.02, 0.44], [x1, y1 - drop * 0.96, 0.44], 0.03, k(ROPE, 0.8), 5).rotateZ(turn));
  }
  return finished(p, { wood, metal, cloth }, [], { foot: 1 });
}

/** A gallows: two posts, a beam, braces and three nooses, `2 p.w` across and `p.h` high, on a scaffold of boards with its traps and its steps. */
export function workGallows(p: Prop): Piece[] {
  const [W, H] = [p.w, p.h];
  const wood: G[] = [];
  const n = Math.max(6, Math.round((W * 2.2) / 0.28));
  for (let i = 0; i < n; i++) wood.push(bx((W * 2.2) / n - 0.018, 0.1, p.d * 2 * (0.97 + 0.03 * rnd(p.seed, i)), (i + 0.5) * ((W * 2.2) / n) - W * 1.1, 1.35 + 0.012 * rnd(p.seed, i + 20), 0, k(TIMBER, 0.74 + 0.4 * rnd(p.seed, i + 40))));
  for (const u of [-1, 1]) wood.push(bx(W * 2.2, 0.2, 0.14, 0, 1.2, u * (p.d - 0.12), k(TIMBER, 0.85)));
  wood.push(bx(W * 2.24, 0.26, 0.26, 0, H, 0, TIMBER), bx(W * 2.3, 0.05, 0.34, 0, H + 0.15, 0, k(TIMBER, 1.15)));
  const metal: G[] = [];
  for (const s of [-1, 1]) {
    wood.push(bx(0.3, H, 0.3, s * W, H / 2, 0, TIMBER), tube([s * W, H * 0.72, 0], [s * W * 0.6, H - 0.06, 0], 0.09, TIMBER, 4), tube([s * W, 1.4, p.d - 0.2], [s * W, H * 0.6, 0.06], 0.07, k(TIMBER, 0.9), 4));
    metal.push(...straps(0.3, 0.3, [H - 0.3, 1.6]).map((x) => x.translate(s * W, 0, 0)));
    for (const u of [-1, 1]) wood.push(bx(0.2, 1.2, 0.2, s * W, 0.6, u * (p.d - 0.15), k(TIMBER, 0.8)));
    wood.push(tube([s * W, 0.15, -p.d + 0.15], [s * W, 1.1, p.d - 0.15], 0.05, k(TIMBER, 0.75), 4));
  }
  const cloth: G[] = [];
  for (const [i, q] of [-0.5, 0, 0.5].entries()) {
    const [x, drop] = [q * W, H * (0.2 + 0.05 * rnd(p.seed, i + 70))];
    cloth.push(ring(0.17, 0.03, x, H - 0.02, 0, ROPE, 'x', 12), tube([x, H - 0.13, 0], [x, H - drop, 0], 0.022, ROPE, 5), sp(0.05, x, H - drop, 0, ROPE, 1, 2.2, 1, 7));
    if (i !== 1) cloth.push(strand([[x, H - drop - 0.06, 0], [x - 0.15, H - drop - 0.25, 0], [x, H - drop - 0.42, 0], [x + 0.15, H - drop - 0.25, 0], [x, H - drop - 0.06, 0]], 0.02, 0.02, ROPE, 5, 18)); // (the middle one is cut)
    wood.push(bx(0.5, 0.03, 0.62, x, 1.42, 0, k(TIMBER, 0.5)));
    metal.push(bx(0.5, 0.02, 0.05, x, 1.44, -0.2, IRON), bx(0.5, 0.02, 0.05, x, 1.44, 0.2, IRON)); // the traps and their straps
  }
  return finished(p, { wood, metal, cloth });
}

/** A bell of bronze, hung by its crown: `p.w` its mouth's radius, `p.h` its height, banded and lettered; a light in its mouth where its place glows. */
export function workBell(p: Prop): Piece[] {
  const [r, H] = [p.w, p.h];
  const metal: G[] = [
    lathe([[r * 0.95, 0], [r, H * 0.02], [r * 0.98, H * 0.06], [r * 0.88, H * 0.14], [r * 0.72, H * 0.32], [r * 0.6, H * 0.56], [r * 0.53, H * 0.76], [r * 0.45, H * 0.85], [r * 0.2, H * 0.9], [0.02, H * 0.91]], 0, 0, 0, BRONZE, 36),
    insideOut(lathe([[r * 0.94, 0.005], [r * 0.7, H * 0.3], [r * 0.5, H * 0.7], [0.02, H * 0.86]], 0, 0, 0, k(BRONZE, 0.32), 36)),
    bx(r * 0.3, H * 0.1, r * 0.3, 0, H * 0.95, 0, IRON),
    tube([0, H * 0.92, 0], [0, H * 0.02, 0], r * 0.035, IRON, 6), sp(r * 0.13, 0, H * 0.03, 0, IRON, 1, 1.1, 1, 10),
  ];
  for (const [t, w] of [[0.09, 0.95], [0.12, 0.915], [0.42, 0.665], [0.72, 0.55], [0.79, 0.515]] as const) metal.push(ring(r * w, r * 0.018, 0, H * t, 0, k(BRONZE, 1.5), 'y', 36));
  for (let i = 0; i < 22; i++) { // the line of letters about its shoulder
    const a = (i / 22) * TAU;
    metal.push(bx(r * (0.03 + 0.05 * rnd(p.seed, i)), H * 0.035, r * 0.03, 0, H * 0.755, r * 0.545, k(BRONZE, 1.6)).rotateY(a), ...(i % 2 ? [bx(r * 0.02, H * 0.055, r * 0.03, 0, H * 0.755, r * 0.545, k(BRONZE, 1.6)).rotateY(a + 0.08)] : []));
  }
  for (const a of [0, Math.PI / 2]) for (const s of [-1, 1]) metal.push(strand([[s * r * 0.24, H * 0.88, 0], [s * r * 0.26, H * 0.97, 0], [s * r * 0.08, H * 1.0, 0]], r * 0.045, r * 0.04, k(BRONZE, 1.1), 6).rotateY(a)); // its cannons
  const g: Groups = { metal };
  if (p.set?.glow) g.glow = [tint(new THREE.SphereGeometry(r * 0.2, 14, 10).translate(0, -r * 0.1, 0), glowOf(p))];
  return finished(p, g, p.set?.glow ? [lightAt('sigil', 0, -0.3, 0)] : [], { foot: 1 });
}

/**
 * A coffin-shaped clock, stood upright: `p.w` its half breadth at the shoulder, `p.d` its half depth, `p.h` its height. A dial on its face with
 * four hands that keep no hour of this world, marks about it at no even spacing, and a slit of light where its pendulum swings.
 */
export function workClock(p: Prop): Piece[] {
  const [W, D, H] = [p.w, p.d, p.h];
  const out: [number, number][] = [[-W * 0.55, 0], [-W, -H * 0.72], [-W * 0.6, -H], [W * 0.6, -H], [W, -H * 0.72], [W * 0.55, 0]]; // (x, -height): foot, shoulder, head
  const upright = (g: G): G => g.rotateX(Math.PI / 2);
  const scaled = (q: number, w: number): [number, number][] => out.map(([x, y]) => [x * q, -H / 2 + (y + H / 2) * w]);
  const st: G[] = [upright(prism(out, -D, D, 1, stone(p, 0.7), true)), upright(prism(scaled(1.06, 1.01), -D * 0.5, D * 0.5, 1, stone(p, 1.05), true))];
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { // a moulding inside the edge of each face
    const q = scaled(0.86, 0.95);
    const [a, b] = [q[i]!, q[(i + 1) % 6]!];
    st.push(tube([a[0], -a[1], s * (D + 0.02)], [b[0], -b[1], s * (D + 0.02)], Math.min(0.07, W * 0.07), stone(p, 1.16), 6));
  }
  for (const [y, w] of [[H * 0.06, 0.62], [H * 0.47, 0.84]] as const) st.push(bx(W * 2 * w, H * 0.03, D * 2 + 0.16, 0, y, 0, stone(p, 1.12)));
  for (const s of [-1, 1]) st.push(tube([s * W * 0.4, H * 0.985, 0], [s * W * 0.44, H * 1.045, 0], W * 0.05, stone(p, 1.1), 8), sp(W * 0.08, s * W * 0.44, H * 1.045, 0, stone(p, 1.2), 1, 1, 1, 10));
  const [cy, r] = [H * 0.7, W * 0.62];
  st.push(tint(new THREE.CylinderGeometry(r, r, 0.12, 36).rotateX(Math.PI / 2).translate(0, cy, D + 0.04), DARK), ring(r * 1.02, r * 0.07, 0, cy, D + 0.08, stone(p, 1.3), 'z', 36), ring(r * 0.72, r * 0.018, 0, cy, D + 0.11, stone(p, 0.9), 'z', 36), sp(r * 0.07, 0, cy, D + 0.14, k(BRONZE, 1.4), 1, 1, 0.5, 10));
  const glow: G[] = [];
  for (const [turn, len] of [[0.4, 0.9], [2.1, 0.7], [3.3, 0.55], [5.2, 0.4]] as const) glow.push(prism([[-r * 0.035, 0], [r * 0.035, 0], [0, r * len]], -0.03, 0.03, 1, glowOf(p), true).rotateX(-Math.PI / 2).rotateZ(turn).translate(0, cy, D + 0.13)); // its four hands
  for (let i = 0; i < 11; i++) {
    const a = i * 0.571 + rnd(p.seed, i) * 0.35; // the marks: eleven, at no even spacing
    glow.push(bx(r * (i % 3 ? 0.05 : 0.08), r * 0.13, 0.06, 0, r * 0.86, 0, glowOf(p)).rotateZ(-a).translate(0, cy, D + 0.1));
  }
  const [low, tall, half] = [H * 0.1, H * 0.31, W * 0.2];
  st.push(bx(half * 2, tall, 0.06, 0, low + tall / 2, D + 0.01, k(DARK, 0.6)));
  for (const s of [-1, 1]) st.push(bx(0.09, tall + 0.18, 0.16, s * (half + 0.03), low + tall / 2, D + 0.03, stone(p, 1.2)), bx(half * 2 + 0.24, 0.09, 0.18, 0, low + tall / 2 + s * (tall / 2 + 0.05), D + 0.03, stone(p, 1.2)));
  glow.push(bx(W * 0.03, tall * 0.7, 0.03, 0, low + tall * 0.62, D + 0.07, glowOf(p)), tint(new THREE.CylinderGeometry(W * 0.12, W * 0.12, 0.04, 20).rotateX(Math.PI / 2).translate(0, low + tall * 0.24, D + 0.08), glowOf(p))); // the pendulum in its case
  return [...finished(p, { stone: st, glow }), lightAt('sigil', 0, cy, D + 1.4)];
}

/**
 * A crazily angled stone held in a band on seven supports: `p.w` its half breadth, `p.h` its height over the ground. Nearly black, with
 * striations of light, and a light in it where its place glows.
 */
export function workGem(p: Prop): Piece[] {
  const [r, H] = [p.w, p.h];
  const cy = H - r * 1.25;
  const gem = new THREE.OctahedronGeometry(1, 0);
  const at = gem.getAttribute('position');
  for (let i = 0; i < at.count; i++) { // every face its own angle: the points pulled by where they are, so shared corners stay joined
    const [x, y, z] = [at.getX(i), at.getY(i), at.getZ(i)];
    const k = 0.74 + 0.5 * rnd(p.seed, Math.round(x * 3 + y * 5 + z * 7));
    at.setXYZ(i, x * r * k + y * r * 0.22, y * r * 1.25 * (0.86 + 0.28 * rnd(p.seed, Math.round(x * 11 + z * 13) + 3)), z * r * k - y * r * 0.16);
  }
  gem.computeVertexNormals();
  const metal: G[] = [tint(new THREE.TorusGeometry(r * 0.96, r * 0.03, 8, 40).rotateX(Math.PI / 2).translate(0, cy + r * 0.06, 0), k(BRONZE, 1.5)), tint(new THREE.TorusGeometry(r * 0.92, r * 0.07, 8, 28).rotateX(Math.PI / 2).translate(0, cy, 0), BRONZE)];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * 6.283;
    metal.push(stem([Math.sin(a) * r * 1.0, 0, Math.cos(a) * r * 1.0], [Math.sin(a) * r * 0.92, cy, Math.cos(a) * r * 0.92], r * 0.07, r * 0.05, 8, BRONZE));
  }
  const glow = [0, 1, 2, 3, 4].map((i) => bx(r * 0.05, r * (0.7 + 0.5 * rnd(p.seed, i + 20)), r * 0.05, 0, 0, 0, glowOf(p)).rotateZ(0.5 + i * 0.37).rotateY(i * 1.26).translate(Math.sin(i * 1.26) * r * 0.5, cy + (rnd(p.seed, i + 30) - 0.5) * r, Math.cos(i * 1.26) * r * 0.5));
  return [...finished(p, { stone: [tint(gem.translate(0, cy, 0), scaleRgb(stone(p), 0.3))], metal, glow }), lightAt('sigil', 0, cy, 0)];
}

/** A car's wheel, of iron: a coned tread and its flange (inward, on +z), a dished plate pierced round its hub. */
function railWheel(p: Prop): Piece[] {
  const [R, T] = [p.w, p.d * 2];
  const c = body(p, 0.8, 'metal');
  const lying = (g: G): G => g.rotateX(Math.PI / 2).translate(0, R * 0.8, 0);
  const metal: G[] = [
    lying(lathe([[R * 0.8, -T / 2], [R * 0.93, -T / 2], [R * 0.95, T * 0.2], [R * 1.08, T * 0.26], [R * 1.08, T / 2], [R * 0.8, T / 2]], 0, 0, 0, k(c, 1.2), 24)),
    lying(tint(new THREE.CylinderGeometry(R * 0.82, R * 0.82, T * 0.4, 24), k(c, 0.7))),
    lying(tint(new THREE.CylinderGeometry(R * 0.26, R * 0.3, T * 1.5, 12), k(c, 1.1))),
    ...Array.from({ length: 6 }, (_, i) => bx(R * 0.11, R * 0.5, T * 0.62, 0, R * 0.5, 0, k(c, 0.95)).rotateZ((i / 6) * TAU).translate(0, R * 0.8, 0)),
  ];
  return finished(p, { metal });
}

/** A mill's wheel: a rim of felloes, spokes and buckets about an axle along z, `p.w` in radius, half sunk in its race. */
export function workWheel(p: Prop): Piece[] {
  if (p.w < 1) return railWheel(p);
  const [R, T] = [p.w, p.d * 2];
  const wood: G[] = [tint(new THREE.CylinderGeometry(0.3, 0.3, T + 1, 16).rotateX(Math.PI / 2).translate(0, R * 0.8, 0), TIMBER)];
  const metal: G[] = [-1, 1].flatMap((s) => [ring(0.33, 0.05, 0, R * 0.8, s * (T / 2 + 0.3), IRON, 'z', 18), ring(0.5, 0.05, 0, R * 0.8, s * (T / 2 + 0.05), IRON, 'z', 18)]);
  for (const z of [-T / 2, T / 2]) {
    wood.push(tint(new THREE.TorusGeometry(R, 0.13, 6, 40).translate(0, R * 0.8, z), k(TIMBER, 0.9)), tint(new THREE.TorusGeometry(R * 0.82, 0.08, 6, 40).translate(0, R * 0.8, z), k(TIMBER, 0.8)));
    wood.push(tint(new THREE.CylinderGeometry(0.55, 0.55, 0.16, 12).rotateX(Math.PI / 2).translate(0, R * 0.8, z), k(TIMBER, 0.75)));
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    for (const z of [-T / 2, T / 2]) {
      wood.push(bx(0.15, R, 0.13, 0, R / 2, 0, k(TIMBER, 0.85 + 0.3 * rnd(p.seed, i))).rotateZ(a).translate(0, R * 0.8, z), tube([0, 0, 0], [0, R * 0.52, 0], 0.045, k(TIMBER, 0.7), 4).translate(R * 0.41, 0, 0).rotateZ(a + 0.39).translate(0, R * 0.8, z));
      metal.push(bx(0.3, 0.1, 0.17, 0, R * 0.95, 0, IRON).rotateZ(a).translate(0, R * 0.8, z));
    }
  }
  for (let i = 0; i < 20; i++) { // the buckets, each a float and its back; one is gone
    if (rnd(p.seed, i + 40) < 0.08) continue;
    const a = (i / 20) * TAU + 0.1;
    const c = k(TIMBER, 0.62 + 0.45 * rnd(p.seed, i + 20));
    wood.push(placed(bx(R * 0.2, 0.06, T - 0.04, 0, 0, 0, c), 0.02, R * 0.92, 0, 0, 0, 1.15).rotateZ(a).translate(0, R * 0.8, 0), bx(((TAU * R) / 20) * 0.86, 0.05, T - 0.02, 0, R * 0.835, 0, k(c, 0.8)).rotateZ(a + 0.1).translate(0, R * 0.8, 0));
  }
  return finished(p, { wood, metal });
}
