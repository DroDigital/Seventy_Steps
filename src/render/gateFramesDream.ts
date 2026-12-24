/**
 * The frames of the dream's and the Outer Dark's gates (round 104; data/gateFrames.ts says which gate wears which; every one built anew 2026-12-24, docs/PORTALS.md): the living wood
 * out of the Stairs of Slumber, the gate of horn and ivory back up them, Kadath's onyx, the Ultimate Void's hovering stones, and one
 * for each realm of the chain beyond it. Built about their own openings (gateOpenings.ts), whole on both faces, from the kit's pieces (gateFrameKit.ts); what floats in them moves.
 */

import { ANOMALY, BASE, hsvToRgb, type Rgb } from './palette';
import {
  along, archStones, barky, boulder, carve, circle, crystal, dice, mix, moulding, orb, plate, roll, script, shade, SIDES, spiral, stone, studs, thorn, tube, turned,
  type Frame, type Geo, type P, type V3,
} from './gateFrameKit';
import { arch, GATE_OPENING } from './gateOpenings';
import type { Outline } from './portalOutline';

const BONE = BASE.bone;
const GLOWS: readonly Rgb[] = [ANOMALY.purple, ANOMALY.green, ANOMALY.magenta];

/** An opening's line from its right foot round to its left. */
const run = (o: Outline): P[] => [...o.slice(1), o[0]!];
const doorway = (half: number, spring: number, top: number, steps = 12): P[] => [[half, 0], ...arch(half, spring, top, steps), [-half, 0]];
const arcOff = (half: number, spring: number, top: number, out: number, steps = 14): P[] => {
  const a = along(arch(half, spring, top, steps));
  return Array.from({ length: steps * 2 + 1 }, (_, i) => a.at(i / (steps * 2), out));
};

/** The Enchanted Wood: two oaks grown into one another over the way, their roots braided up out of the ground and their boughs still in leaf; fungi alight on the bark, and from the hollows the eyes of Zoogs. */
export function wood(f: Frame): void {
  const BARK: Rgb = [0.74, 0.62, 0.52];
  const LEAF: Rgb = [0.66, 0.98, 0.46];
  const r = dice(101);
  const line = along(doorway(1.7, 2.5, 4.75));
  const bark = (k: number) => (t: number, a: number): Rgb => mix(shade(BARK, 0.72 + 0.34 * Math.abs(Math.sin(a * 2.5 + t * 9 + k))), LEAF, Math.max(0, 0.5 * Math.sin(t * 13 + a + k * 2) - 0.12));
  const leaves: Geo[] = [];
  const spray = (at: V3, big: number, n: number): void => {
    const twigs = Math.round(n / 5);
    const ends = Array.from({ length: twigs }, (_, k): V3 => { const a = (k / twigs) * Math.PI * 2 + r(-0.4, 0.4); return [Math.cos(a) * r(0.55, 1.15) * big, r(-0.5, 0.9) * big, Math.sin(a) * r(0.55, 1.15) * big]; });
    const on = (e: V3, t: number): V3 => [at[0] + e[0] * t, at[1] + e[1] * t + 0.18 * big * Math.sin(t * Math.PI), at[2] + e[2] * t];
    f.add('bark', ends.map((e) => tube([on(e, 0), on(e, 0.5), on(e, 1)], (t) => 0.02 - 0.012 * t, { c: shade(BARK, 0.7), sides: 4, step: 0.16 })));
    for (let k = 0; k < n; k++) { // each on its twig
      const [x, y, z] = on(ends[k % twigs]!, r(0.15, 1));
      const [len, yaw, tip] = [r(0.16, 0.32), r(0, 6.28), r(-0.9, 0.5)];
      const g = plate([[0, 0], [len * 0.3, len * 0.26], [len * 0.72, len * 0.22], [len, 0], [len * 0.72, -len * 0.22], [len * 0.3, -len * 0.26]], 0.006, 0, shade(mix(LEAF, [0.8, 0.52, 0.24], r() ** 3), r(0.6, 1.25)), { bevel: 0 });
      leaves.push(g.rotateX(r(-0.8, 0.8)).rotateZ(tip).rotateY(yaw).translate(x, y, z));
    }
  };
  const bough = (from: V3, to: V3, thick: number, depth: number): void => {
    const mid: V3 = [(from[0] + to[0]) / 2 + r(-0.18, 0.18), (from[1] + to[1]) / 2 + r(0, 0.25), (from[2] + to[2]) / 2 + r(-0.2, 0.2)];
    f.add('bark', tube([from, mid, to], (t) => thick * (1 - 0.72 * t), { c: bark(depth), sides: 7, step: 0.14, skin: barky(Math.round(from[0] * 40 + depth), 0.14) }));
    const len = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
    if (depth > 0) for (let k = 0; k < 3; k++) {
      const p = k === 0 ? mid : to;
      bough(p, [p[0] + (to[0] - from[0]) * 0.35 + r(-0.45, 0.45) * len, p[1] + r(0.05, 0.5) * len, p[2] + r(-0.5, 0.5) * len], thick * 0.42, depth - 1);
    }
    else spray(to, 0.42, 34);
  };
  for (const s of SIDES) {
    // four stems of each tree, wound about one another, up and over and down into the other's
    for (let k = 0; k < 4; k++) {
      const reach = [0.96, 0.72, 0.62, 0.55][k]!;
      const pts = Array.from({ length: 16 }, (_, i): V3 => {
        const t = (i / 15) * reach;
        const w = t * 7.5 * s + (k * Math.PI) / 2;
        const spread = 0.2 + 0.32 * Math.max(0, 0.22 - t) * 4;
        const [x, y] = line.at(s > 0 ? t : 1 - t, 0.46 + Math.cos(w) * spread);
        return [x, i ? y : -0.2, Math.sin(w) * (spread + 0.08)];
      });
      f.add('bark', tube(pts, (t) => (k ? 0.27 : 0.4) * (1 - 0.66 * t) + 0.16 * Math.max(0, 0.16 - t) * 4, { c: bark(k + (s > 0 ? 4 : 0)), sides: 13, step: 0.12, skin: barky(k * 7 + s, 0.2) }));
    }
    for (let k = 0; k < 9; k++) { // the roots
      const a = (s > 0 ? 0 : Math.PI) + (k / 8 - 0.5) * 3.7;
      const [dx, dz, far] = [Math.cos(a), Math.sin(a), r(0.9, 1.75)];
      if (s * (s * 2.2 + dx * far) < 1.75) continue;
      const w = r(-0.3, 0.3);
      f.add('bark', tube([[s * 2.2 + dx * 0.15, r(0.6, 1.1), dz * 0.15], [s * 2.2 + dx * 0.48, 0.32, dz * 0.48], [s * 2.2 + dx * far * 0.65 - dz * w, 0.09, dz * far * 0.65 + dx * w], [s * 2.2 + dx * far, -0.08, dz * far]], (t) => 0.2 - 0.15 * t, { c: bark(k), sides: 8, step: 0.12, skin: barky(k * 5 + 40, 0.2) }));
    }
    // the boughs
    bough([s * 2.35, 3.0, 0.1], [s * 3.45, 4.0, 0.35], 0.18, 2);
    bough([s * 1.95, 4.1, -0.1], [s * 2.7, 5.35, -0.3], 0.17, 2);
    bough([s * 1.0, 5.0, 0.05], [s * 1.3, 6.1, 0.15], 0.14, 2);
    // the hollow, and who is in it
    for (const z of SIDES) {
      const [x, y] = [s * 2.22, 1.62 + (z > 0 ? 0 : 0.5)];
      f.add('bark', [boulder(0.24, 0.32, 0.2, x, y, z * 0.44, shade(BARK, 0.95), { seed: 9 + s, rough: 0.25 }), boulder(0.15, 0.21, 0.08, x, y, z * 0.62, [0.05, 0.05, 0.05], { seed: 10, rough: 0.1, detail: 2 })]);
      f.glow([orb(0.026, x - 0.05, y + 0.03, z * 0.7, ANOMALY.purple, 0), orb(0.026, x + 0.05, y + 0.03, z * 0.7, ANOMALY.purple, 0)]);
    }
    // shelves of fungus, alight beneath
    for (let k = 0; k < 13; k++) {
      const t = 0.05 + k * 0.034;
      const [x, y] = line.at(s > 0 ? t : 1 - t, 0.5 + (k % 3) * 0.12 - 0.1);
      const z = (k % 2 ? 1 : -1) * r(0.36, 0.46);
      const q = r(0.1, 0.22);
      f.add('mycel', turned([[q * 0.8, 0.0], [q, 0.015], [q * 0.8, q * 0.32], [q * 0.3, q * 0.45]], x, z, shade([0.9, 0.86, 0.7], r(0.8, 1.1)), { sides: 12 }).translate(0, y, 0));
      f.glow(turned([[q * 0.3, -0.03], [q * 0.5, -0.02], [q * 0.52, -0.002]], x, z + Math.sign(z) * q * 0.3, ANOMALY.green, { sides: 12 }).translate(0, y, 0));
    }
    // lichen, hung from the boughs and never still
    for (let k = 0; k < 7; k++) {
      const [x, y, z] = [s * r(0.6, 3.0), 0, r(-0.45, 0.45)];
      const top = Math.abs(x) < 1.7 ? 5.15 - Math.abs(x) * 0.25 : 4.4;
      const len = Math.abs(x) < 1.5 ? r(0.25, 0.5) : r(0.5, 1.5);
      f.add('leaves', tube([[x, top + y, z], [x + 0.03, top - len * 0.5, z + 0.03], [x, top - len, z]], (t) => 0.035 * (1 - t * 0.8), { c: shade(LEAF, r(0.7, 1.0)), sides: 5, step: 0.1, skin: (t) => 1 + 0.5 * Math.sin(t * 50 + k) }), { move: { pivot: [x, top, z], axis: [0.3, 0, 1], swing: 0.09, rate: r(0.7, 1.2), phase: k * 1.3 } });
    }
  }
  spray([0, 5.75, 0], 0.65, 70);
  f.add('leaves', leaves);
}

/** The gate of horn and ivory, back up the Stairs of Slumber: by the one true dreams go, by the other the false: a great ridged horn on this side, a carved tusk on that, crossed over a round arch of pale marble with a sleeping moon between. */
export function ivory(f: Frame): void {
  const MARBLE: Rgb = shade(mix(BASE.bone, [0.85, 0.86, 0.95], 0.5), 1.15);
  const path = (s: number): V3[] => [[s * 2.3, -0.15, 0], [s * 2.78, 1.1, 0], [s * 2.98, 2.5, 0], [s * 2.62, 4.05, 0], [s * 1.6, 5.4, s * 0.1], [s * 0.3, 6.22, s * 0.16], [-s * 0.75, 7.0, s * 0.12]];
  const horn = tube(path(-1), (t) => 0.52 * (1 - t) ** 0.75 + 0.02, { c: (t, a) => shade(mix([0.36, 0.27, 0.21], [1.0, 0.78, 0.5], t ** 1.3), 0.85 + 0.2 * Math.cos(a)), sides: 20, step: 0.045, skin: (t, a) => 1 + 0.085 * (1 - t) * Math.abs(Math.sin(t * 74 + 0.25 * Math.sin(a))) ** 0.6 - 0.03 });
  const tusk = tube(path(1), (t) => 0.5 * (1 - t) ** 0.7 + 0.02, { c: (t, a) => shade(mix([0.92, 0.84, 0.66], [1.2, 1.15, 1.02], Math.min(1, t * 2)), 0.92 + 0.1 * Math.cos(a * 2 + t * 8)), sides: 22, step: 0.08 });
  f.add('bone', [horn, tusk]);
  // the tusk's carving: bands about it, and the sleepers' script between
  const girdle = (t: number, wide: number): Geo => {
    const p = path(1);
    const u = t * (p.length - 1);
    const i = Math.min(p.length - 2, Math.floor(u));
    const [a, b] = [p[i]!, p[i + 1]!];
    const c = [0, 1, 2].map((k) => a[k]! + (b[k]! - a[k]!) * (u - i)) as unknown as V3;
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [dx, dy] = [((b[0] - a[0]) / l) * wide, ((b[1] - a[1]) / l) * wide];
    const q = 0.5 * (1 - t) ** 0.7 + 0.05;
    return tube([[c[0] - dx, c[1] - dy, c[2]], [c[0] + dx, c[1] + dy, c[2]]], q, { c: [1.12, 0.84, 0.42], sides: 20, step: wide * 0.6 });
  };
  f.add('hewn', [girdle(0.12, 0.05), girdle(0.36, 0.05), girdle(0.55, 0.045), girdle(0.7, 0.04)], { emissive: 0.12 });
  const dream: readonly (readonly (readonly P[])[])[] = [
    [circle(0.5, 0.5, 0.38, 0.6, 5.2, 14)], [[[0.1, 0.5], [0.3, 0.75], [0.5, 0.5], [0.7, 0.25], [0.9, 0.5]]], [circle(0.5, 0.62, 0.26), [[0.5, 0.36], [0.5, 0]], [[0.3, 0.15], [0.7, 0.15]]], [[[0.2, 0.9], [0.8, 0.9], [0.2, 0.1], [0.8, 0.1]]], [spiral(0.5, 0.5, 0.4, 1.7)],
  ];
  f.glow(carve([tusk, horn], SIDES.flatMap((s) => script(path(s).slice(0, 5).map(([x, y]): P => [x, y]), dream, 15, 0.27, s > 0 ? -0.13 : 0.13 - 0.27, { s0: 0.09, s1: 0.98, wide: 1, seed: 4 + s })), 0.026, ANOMALY.purple));
  // the door: marble, moulded, on little shafts
  const door = doorway(1.6, 3.2, 4.8);
  f.add('marble', moulding(door, [[0, -0.2], [0.06, -0.3], [0.3, -0.36], [0.42, -0.3], [0.42, 0.3], [0.3, 0.36], [0.06, 0.3], [0, 0.2]], MARBLE));
  for (const s of SIDES) {
    f.add('marble', moulding(arcOff(1.6, 3.2, 4.8, 0.36), roll(0, s * 0.36, 0.085, 9), shade(MARBLE, 1.05)));
    for (const x of SIDES) f.add('marble', turned([[0.2, 0], [0.2, 0.14], [0.13, 0.2], [0.15, 0.27], [0.09, 0.33], [0.08, 2.9], [0.1, 2.93], [0.09, 2.97], [0.17, 3.12], [0.19, 3.14], [0.19, 3.24]], x * 1.94, s * 0.37, shade(MARBLE, 1.05), { sides: 16, lobes: (a, y) => (y > 0.35 && y < 2.88 ? 1 + 0.05 * Math.cos(a * 8) : 1) }));
  }
  const ring = moulding(arcOff(1.6, 3.2, 4.8, 0.42), [[0, -0.24], [0.07, -0.24], [0.07, 0.24], [0, 0.24]], shade(MARBLE, 0.85));
  f.add('marble', ring);
  // poppies, for sleep, along the arch
  const a = along(arcOff(1.6, 3.2, 4.8, 0.2));
  f.glow(carve([moulding(door, [[0, -0.33], [0.42, -0.33], [0.42, 0.33], [0, 0.33]], MARBLE)], Array.from({ length: 15 }, (_, k) => { const [x, y] = a.at((k + 0.5) / 15); return k % 2 ? [circle(x, y, 0.075, 0, Math.PI * 2, 12)] : [0, 1, 2, 3].map((q): P[] => [[x, y], [x + Math.cos(q * 1.571 + 0.785) * 0.1, y + Math.sin(q * 1.571 + 0.785) * 0.1]]); }).flat(), 0.024, ANOMALY.purple, { lift: 0.0 }));
  // the moon between them, asleep
  const moon = boulder(0.4, 0.4, 0.22, 0, 5.66, 0, [1.15, 1.14, 1.2], { seed: 3, rough: 0.02, detail: 5 });
  f.add('marble', moon, { emissive: 0.18 });
  f.glow(carve([moon], [circle(-0.13, 5.7, 0.09, Math.PI + 0.4, Math.PI * 2 - 0.4, 8), circle(0.13, 5.7, 0.09, Math.PI + 0.4, Math.PI * 2 - 0.4, 8), circle(0, 5.6, 0.13, Math.PI + 0.6, Math.PI * 2 - 0.6, 8)], 0.024, ANOMALY.purple));
  for (const s of SIDES) f.add('marble', turned([[0.78, 0], [0.78, 0.16], [0.66, 0.22], [0.7, 0.32], [0.56, 0.42]], s * 2.4, 0, MARBLE, { sides: 26 }));
  f.add('marble', stone(3.2, 0.08, 1.6, 0, 0, 0, shade(MARBLE, 0.9), { wear: 0.005, edge: 0.03 }));
}

/** Kadath: a lancet of black onyx, moulded order within order and thin as a blade, under a gable pierced with a rose and pricked with the stars that hang over the castle; on its shoulders night-gaunts, that have no faces. */
export function onyx(f: Frame): void {
  const ONYX: Rgb = shade(mix(BASE.charcoal, [0.55, 0.52, 0.75], 0.45), 1.75);
  const SILVER: Rgb = [0.95, 0.97, 1.12];
  const door = doorway(1.62, 2.9, 5.75);
  const face = plate([[1.95, 0], ...arcOff(1.62, 2.9, 5.75, 0.33, 12), [-1.95, 0], [-2.5, 0], [-2.5, 4.3], [0, 8.3], [2.5, 4.3], [2.5, 0]], 0.44, 0, ONYX, { bevel: 0.02, holes: [circle(0, 6.95, 0.36, 0, Math.PI * 2, 24).slice(0, -1)] });
  f.add('onyx', face);
  f.add('onyx', moulding(door, [[0, -0.1], [0.12, -0.3], [0.36, -0.42], [0.36, 0.42], [0.12, 0.3], [0, 0.1]], shade(ONYX, 1.12)));
  for (const s of SIDES) {
    for (const [out, z, r0] of [[0.16, 0.36, 0.05], [0.32, 0.44, 0.07], [0.47, 0.36, 0.05]] as const) {
      f.add('onyx', moulding(arcOff(1.62, 2.9, 5.75, out), roll(0, s * z, r0, 8), shade(ONYX, 1.25)));
      for (const x of SIDES) f.add('onyx', turned([[r0 * 2, 0], [r0 * 2, 0.2], [r0 * 1.3, 0.27], [r0, 0.34], [r0, 1.45], [r0 * 1.5, 1.48], [r0 * 1.5, 1.54], [r0, 1.57], [r0, 2.7], [r0 * 2, 2.86], [r0 * 2, 2.94]], x * (1.62 + out), s * z, shade(ONYX, 1.25), { sides: 12 }));
    }
    f.add('marble', moulding(arcOff(1.62, 2.9, 5.75, 0.56), roll(0, s * 0.24, 0.022, 6), SILVER), { emissive: 0.14 });
    f.add('onyx', moulding([[2.62, 4.2], [0, 8.4], [-2.62, 4.2]], [[-0.04, s * 0.16], [-0.04, s * 0.4], [0.1, s * 0.34], [0.14, s * 0.16]], shade(ONYX, 1.2)));
    f.add('marble', moulding([[2.52, 4.14], [0, 8.18], [-2.52, 4.14]], roll(-0.08, s * 0.24, 0.02, 6), SILVER), { emissive: 0.14 });
    // the rose's tracery
    f.add('onyx', moulding(circle(0, 6.95, 0.36, Math.PI * 2, 0, 28).slice(0, -1).reverse(), roll(0, s * 0.22, 0.04, 7), shade(ONYX, 1.3), true));
  }
  f.add('onyx', [0, 1, 2, 3, 4, 5].map((k) => moulding(circle(Math.cos(k * 1.047) * 0.2, 6.95 + Math.sin(k * 1.047) * 0.2, 0.15, 0, Math.PI * 2, 14).slice(0, -1), roll(0, 0, 0.022, 6), shade(ONYX, 1.3), true)));
  f.glow(orb(0.09, 0, 6.95, 0, ANOMALY.purple, 1));
  // the crockets and the finial
  for (const s of SIDES) for (let k = 0; k < 8; k++) {
    const t = (k + 0.7) / 8.6;
    const [x, y] = [s * 2.62 * (1 - t), 4.2 + 4.2 * t];
    f.add('onyx', tube([[x, y, 0], [x + s * 0.2, y + 0.16, 0], [x + s * 0.26, y + 0.36, 0], [x + s * 0.16, y + 0.42, 0]], (q) => 0.07 * (1 - q * 0.75), { c: shade(ONYX, 1.25), sides: 6, step: 0.06 }));
  }
  f.add('onyx', turned([[0.14, 8.25], [0.1, 8.5], [0.2, 8.58], [0.08, 8.68], [0.05, 9.2], [0.11, 9.26], [0.02, 9.7], [0.002, 9.85]], 0, 0, shade(ONYX, 1.2), { sides: 8 }));
  // the piers, each a cluster drawn up into a needle
  for (const s of SIDES) {
    const x = s * 2.85;
    f.add('onyx', turned([[0.46, 0], [0.46, 0.35], [0.36, 0.45], [0.32, 4.3], [0.42, 4.42], [0.42, 4.56], [0.3, 4.66], [0.28, 5.5], [0.36, 5.58], [0.2, 5.7], [0.02, 8.0], [0.002, 8.1]], x, 0, (y) => shade(ONYX, 0.9 + y * 0.05), { sides: 32, lobes: (a, y) => (y > 0.45 && y < 4.3 ? 1 + 0.12 * Math.cos(a * 8) : y > 4.66 ? 1 + 0.16 * Math.cos(a * 4) : 1) }));
    f.add('marble', [1.5, 3.0].map((y) => turned([[0.36, y - 0.03], [0.4, y], [0.36, y + 0.03]], x, 0, SILVER, { sides: 24 })), { emissive: 0.14 });
    // the night-gaunt: crouched, horned, its wings half shut, its barbed tail down the pier
    const g: V3 = [s * 2.42, 4.56, 0];
    const at = (dx: number, dy: number, dz: number): V3 => [g[0] + s * dx, g[1] + dy, g[2] + dz];
    const skinOf = shade(ONYX, 0.85);
    f.add('hide', [
      boulder(0.2, 0.3, 0.2, ...at(0.45, 0.72, 0), skinOf, { rough: 0.12, seed: 5, detail: 2 }), boulder(0.12, 0.15, 0.13, ...at(0.42, 1.16, 0.06), skinOf, { rough: 0.04, seed: 6, detail: 2 }),
      ...SIDES.flatMap((z) => [
        tube([at(0.44, 0.52, z * 0.12), at(0.28, 0.7, z * 0.32), at(0.34, 0.36, z * 0.3), at(0.24, 0.16, z * 0.36)], (t) => 0.085 - 0.05 * t, { c: skinOf, sides: 7, step: 0.07 }),
        tube([at(0.45, 0.92, z * 0.16), at(0.2, 0.7, z * 0.3), at(0.16, 0.26, z * 0.2)], (t) => 0.055 - 0.025 * t, { c: skinOf, sides: 6, step: 0.07 }),
        tube([at(0.42, 1.27, z * 0.06), at(0.46, 1.42, z * 0.12), at(0.4, 1.54, z * 0.08)], (t) => 0.03 * (1 - t), { c: shade(ONYX, 1.3), sides: 6, step: 0.04 }),
        ...[0, 1, 2, 3].map((k) => tube([at(0.55, 0.95, z * 0.1), at(0.7 + k * 0.1, 1.5 - k * 0.14, z * (0.35 + k * 0.1)), at(0.8 + k * 0.16, 1.0 - k * 0.24, z * (0.55 + k * 0.08))], (t) => 0.028 * (1 - t * 0.7), { c: skinOf, sides: 5, step: 0.08 })),
        ...[0, 1, 2].map((k) => sail(at(0.55, 0.95, z * 0.1), at(0.72 + k * 0.1, 1.42 - k * 0.14, z * (0.36 + k * 0.1)), at(0.8 + k * 0.16, 1.0 - k * 0.24, z * (0.55 + k * 0.08)), at(0.82 + k * 0.1, 1.28 - k * 0.14, z * (0.46 + k * 0.1)), at(0.96 + k * 0.16, 0.76 - k * 0.24, z * (0.63 + k * 0.08)), shade(ONYX, 0.6))).flat(),
      ]),
      tube([at(0.55, 0.5, 0), at(0.85, 0.2, 0.1), at(0.8, -0.35, 0.16), at(0.95, -0.8, 0.12)], (t) => 0.05 * (1 - t) + 0.012, { c: skinOf, sides: 6, step: 0.08 }), thorn(at(0.95, -0.78, 0.12), at(0.9, -1.02, 0.12), 0.05, skinOf, 4),
    ]);
  }
  // the stars, and what joins them
  const r = dice(211);
  const stars: [number, number, number][] = [];
  for (let tries = 0; stars.length < 26 && tries < 400; tries++) {
    const [x, y] = [r(-2.3, 2.3), r(3.2, 7.6)];
    if (y > 8.0 - Math.abs(x) * 1.6 - 0.35 || Math.hypot(x, y - 6.95) < 0.55 || stars.some((q) => Math.hypot(q[0] - x, q[1] - y) < 0.3)) continue;
    if (Math.abs(x) < 2.15 && y < 5.75 + 0.62 - Math.max(0, Math.abs(x) - 0.2) * 1.35) continue;
    stars.push([x, y, r(0.018, 0.042)]);
  }
  f.glow(studs([face], stars, ANOMALY.purple));
  const joined = stars.flatMap((p, i) => stars.slice(i + 1).filter((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.55).slice(0, 1).map((q): P[] => [[p[0], p[1]], [q[0], q[1]]]));
  f.glow(carve([face], joined, 0.011, ANOMALY.purple));
  f.add('onyx', stone(3.2, 0.08, 1.5, 0, 0, 0, ONYX, { wear: 0.004, edge: 0.02 }));
}
/** A web of skin between two fingers, seen from both faces. */
function sail(root: V3, a0: V3, a1: V3, b0: V3, b1: V3, c: Rgb): Geo[] {
  const t = (p: V3, q: V3, w: V3): Geo => tube([p, q, w], 0.008, { c, sides: 4, step: 0.2 });
  const m: V3 = [(a0[0] + b1[0]) / 2, (a0[1] + b1[1]) / 2, (a0[2] + b1[2]) / 2];
  return [t(root, a0, a1), t(root, b0, b1), tube([root, m, [(a1[0] + b1[0]) / 2, (a1[1] + b1[1]) / 2 + 0.05, (a1[2] + b1[2]) / 2]], (q) => 0.02 + 0.09 * q, { c, sides: 8, step: 0.09, flat: 0.12, up: [0, 1, 0.3] })];
}

/** The Ultimate Void: the six-sided stones of the Ancient Ones' pedestals, adrift about an oval of nothing and never quite still; two graven rings turning through them; and over all the Silver Key, in the act of being turned. */
export function voidFrame(f: Frame): void {
  const HEX: Rgb = shade(mix(BASE.seaGrey, [0.6, 0.56, 0.8], 0.5), 1.2);
  const SILVER: Rgb = [1.0, 1.02, 1.12];
  const r = dice(131);
  const oval = (a: number, out: number): P => [Math.cos(a) * (2.0 + out), 2.35 + Math.sin(a) * (2.65 + out)];
  const six = (R: number, turn: number): P[] => Array.from({ length: 6 }, (_, k): P => [Math.cos(turn + (k * Math.PI) / 3) * R, Math.sin(turn + (k * Math.PI) / 3) * R]);
  const n = 17;
  for (let k = 0; k < n; k++) {
    const a = -0.98 + ((Math.PI + 1.96) * k) / (n - 1);
    const R = 0.36 + 0.13 * Math.sin(k * 2.1) + (k === (n - 1) / 2 ? 0.14 : 0);
    const [x, y] = oval(a, 0.56 + (R - 0.36) * 0.7);
    const z = 0.1 * Math.sin(k * 1.7);
    const depth = 0.62 + 0.2 * Math.cos(k * 1.3);
    const g = plate(six(R, a), depth, z, shade(HEX, r(0.8, 1.15)), { bevel: 0.05 }).translate(x, y, 0);
    const move = { pivot: [x, y, z] as V3, axis: [0, 0, 1] as V3, swing: 0.05, rate: 0.5, bob: 0.035, bobRate: r(0.5, 0.9), phase: k * 0.9 };
    f.glow(carve([g], [six(R * 0.62, a).concat([six(R * 0.62, a)[0]!]).map(([u, v]): P => [x + u, y + v]), ...[0, 1, 2].map((q): P[] => [[x + Math.cos(a + (q * Math.PI) / 3) * R * 0.3, y + Math.sin(a + (q * Math.PI) / 3) * R * 0.3], [x - Math.cos(a + (q * Math.PI) / 3) * R * 0.3, y - Math.sin(a + (q * Math.PI) / 3) * R * 0.3]])], 0.026, k % 3 ? ANOMALY.purple : ANOMALY.green), move);
    f.add('basalt', g, { move });
    for (let q = 0; q < 2; q++) { // chips of it, further out
      const [u, v] = oval(a + r(-0.1, 0.1), r(1.15, 1.75));
      const w = r(0.05, 0.14);
      f.add('basalt', plate(six(w, r(0, 1)), w * 1.4, r(-0.4, 0.4), shade(HEX, r(0.8, 1.2)), { bevel: 0.012 }).translate(u, Math.max(0.3, v), 0), { move: { pivot: [u, Math.max(0.3, v), 0], axis: [r(-1, 1), 1, r(-1, 1)], spin: r(-0.5, 0.5), bob: 0.07, bobRate: r(0.4, 0.9), phase: r(0, 6) } });
    }
  }
  // the rings, graven
  const marks: readonly (readonly (readonly P[])[])[] = [[[[0.5, 0], [0.5, 1]], [[0.2, 0.5], [0.8, 0.5]]], [circle(0.5, 0.5, 0.35, 0, Math.PI * 2, 10)], [[[0.2, 0], [0.5, 1], [0.8, 0]]], [[[0.2, 1], [0.2, 0.3], [0.8, 0.3], [0.8, 0]]], [[[0.5, 0.1], [0.5, 0.9]]]];
  for (const [R, z, spin, hue, wide] of [[3.28, 0.62, 0.05, ANOMALY.purple, 0.2], [3.28, -0.62, -0.05, ANOMALY.purple, 0.2]] as const) {
    const line = circle(0, 2.35, R, 0, Math.PI * 2, 72);
    const band = moulding(line.slice(0, -1), [[0, z - 0.03], [wide, z - 0.03], [wide, z + 0.03], [0, z + 0.03]], SILVER, true);
    const move = { pivot: [0, 2.35, z] as V3, axis: [0, 0, 1] as V3, spin };
    f.add('hewn', band, { emissive: 0.12, move });
    f.glow(carve([band], script(line, marks, 64, 0.13, 0.035, { wide: 0.7, seed: 8 }), 0.018, hue), move);
  }
  // the Silver Key
  const key = [
    plate([[-0.05, 5.25], [0.05, 5.25], [0.05, 6.35], [-0.05, 6.35]], 0.08, 0, SILVER, { bevel: 0.015 }), plate([[0.04, 5.28], [0.3, 5.28], [0.3, 5.4], [0.2, 5.4], [0.2, 5.47], [0.3, 5.47], [0.3, 5.6], [0.04, 5.6]], 0.07, 0, SILVER, { bevel: 0.012 }),
    ...[[0, 6.72, 0.24], [-0.27, 6.52, 0.15], [0.27, 6.52, 0.15], [0, 7.06, 0.12]].map(([x, y, q]) => moulding(circle(x!, y!, q!, 0, Math.PI * 2, 24).slice(0, -1), roll(0, 0, 0.034, 7), SILVER, true)), turned([[0.05, 6.3], [0.1, 6.36], [0.05, 6.42]], 0, 0, SILVER, { sides: 12 }), turned([[0.05, 5.7], [0.08, 5.74], [0.05, 5.78]], 0, 0, SILVER, { sides: 12 }),
  ];
  const turn = { pivot: [0, 6, 0] as V3, spin: 0.45, bob: 0.06, bobRate: 0.7 };
  f.add('hewn', key, { emissive: 0.16, move: turn });
  f.glow([orb(0.075, 0, 6.72, 0, ANOMALY.purple, 1), ...carve([key[0]!], [0, 1, 2, 3].map((k): P[] => [[-0.03, 5.82 + k * 0.12], [0.03, 5.88 + k * 0.12]]), 0.014, ANOMALY.purple)], turn);
  // two of the Shapes on their pedestals, cloaked, mitred and still
  for (const s of SIDES) {
    const x = s * 3.75;
    f.add('basalt', turned([[0.62, 0], [0.62, 0.62], [0.54, 0.7]], x, 0, HEX, { sides: 6 }));
    const cloth = shade(mix(HEX, BONE, 0.3), 0.95);
    f.add('cloth', turned([[0.46, 0.7], [0.42, 0.95], [0.34, 1.5], [0.36, 1.95], [0.3, 2.2], [0.17, 2.34], [0.19, 2.5], [0.18, 2.68], [0.2, 2.74], [0.15, 3.1], [0.03, 3.42]], x, 0, (y, a) => shade(cloth, 0.72 + 0.3 * Math.abs(Math.sin(a * 4.5)) * (y < 2.2 ? 1 : 0.4)), { sides: 40, lobes: (a, y) => 1 + (y < 2.3 ? 0.1 * (1 - (y - 0.7) / 2.2) : 0.015) * Math.sin(a * 9 + y) }));
    f.add('hewn', tube([[x - s * 0.36, 0.7, 0.3], [x - s * 0.36, 2.75, 0.3]], 0.022, { c: SILVER, sides: 6, step: 0.3 }), { emissive: 0.12 });
    f.glow([orb(0.07, x - s * 0.36, 2.83, 0.3, ANOMALY.purple, 1), ...carve([turned([[0.62, 0], [0.62, 0.62]], x, 0, HEX, { sides: 6 })], [circle(x, 0.34, 0.15), [[x, 0.2], [x, 0.48]]], 0.022, ANOMALY.purple)]);
  }
}

/** The Cloud Summit: Hatheg-Kla's own peak, split by the bolt that took Barzai; ice on its ledges, the seams the lightning ran down still white, and on either side, cut fifty cubits deep, the sign no man had seen before. */
export function storm(f: Frame): void {
  const ROCK: Rgb = shade(mix(BASE.seaGrey, BASE.charcoal, 0.25), 1.75);
  const SNOW: Rgb = shade(mix(BASE.bone, [0.7, 0.8, 0.95], 0.6), 1.2);
  const BOLT: Rgb = [0.92, 0.94, 1.15];
  const r = dice(141);
  const line = run(GATE_OPENING.storm);
  const cheeks = archStones(line, 21, 0.62, 1.15, 0, ROCK, { seed: 5, wear: 0.14, edge: 0.05, joint: -0.02 });
  f.add('rock', [...cheeks, moulding(line, [[-0.03, -0.2], [0.3, -0.36], [0.3, 0.36], [-0.03, 0.2]], shade(ROCK, 0.85))]);
  const spires: Geo[] = [];
  for (const s of SIDES) {
    const set: readonly (readonly [x: number, z: number, r: number, h: number, dx: number, dz: number])[] = [
      [2.55, 0.05, 0.72, 5.9, -0.55, 0], [3.25, -0.25, 0.66, 4.5, -0.15, -0.1], [3.05, 0.55, 0.52, 3.3, 0.1, 0.12], [3.85, 0.15, 0.55, 2.7, 0.25, 0], [2.45, -0.65, 0.5, 3.9, 0.0, -0.1], [4.3, -0.4, 0.4, 1.6, 0.3, -0.1], [1.75, 0.0, 0.5, 7.3, -1.0, 0], [2.9, 1.0, 0.3, 1.3, 0.15, 0.2],
    ];
    for (const [i, [x, z, q, h, dx, dz]] of set.entries()) {
      const y0 = i === 6 ? 3.9 : -0.3;
      const g = crystal([s * x, y0, z], [s * (x + dx), h * (s > 0 ? 1 : 0.92), z + dz], q, shade(ROCK, r(0.8, 1.1)), { sides: 5 + (i % 2), seed: i * 3 + s + 20, blunt: 0.62, pale: SNOW });
      spires.push(g);
    }
    for (const [x, z, a, h] of [[2.7, 1.1, 1.0, 0.36], [3.7, -0.9, 1.1, 0.4], [2.5, -1.15, 0.8, 0.28]] as const) f.add('snow', boulder(a, h, a * 0.6, s * x, 0, z, SNOW, { seed: Math.round(x * 9 + s), rough: 0.35 }));
  }
  for (let k = 0; k < 34; k++) { // ice from the edge of the cleft
    const [x, y] = along(line).at(0.3 + 0.4 * r(), -0.02);
    const [z, len] = [(k % 2 ? 1 : -1) * r(0.34, 0.5), 0.14 + 0.5 * r() ** 2];
    f.add('snow', thorn([x, y + 0.08, z], [x, y - len, z + Math.sign(z) * 0.03], 0.03 + len * 0.06, shade(SNOW, 1.05), 5));
  }
  f.add('rock', spires);
  // where the lightning ran
  const vein = (x: number, y: number, dx: number, n: number, out: P[][]): void => {
    const pts: P[] = [[x, y]];
    for (let k = 0; k < n; k++) {
      const [px, py] = pts[pts.length - 1]!;
      const q: P = [px + dx * 0.16 + r(-0.2, 0.2), py - r(0.18, 0.42)];
      pts.push(q);
      if (n > 3 && r() < 0.42) vein(q[0], q[1], dx + r(-2, 2), 3, out);
    }
    out.push(pts);
  };
  const veins: P[][] = [];
  for (const s of SIDES) { vein(s * 1.35, 5.9, s * 1.3, 13, veins); vein(s * 2.6, 4.6, s * 0.8, 9, veins); }
  f.glow(carve([...cheeks, ...spires], veins, 0.034, BOLT, { lift: 0.006 }));
  // the bolt itself, stopped between the two horns of the peak
  const bolt = (from: V3, to: V3, n: number): V3[] => Array.from({ length: n + 1 }, (_, k): V3 => { const t = k / n; const w = k && k < n ? 0.16 : 0; return [from[0] + (to[0] - from[0]) * t + r(-w, w), from[1] + (to[1] - from[1]) * t + r(-w, w) * 1.4, from[2] + (to[2] - from[2]) * t + r(-w, w) * 0.7]; });
  const jag = (pts: V3[], thick: number): Geo[] => pts.slice(1).map((p, i) => tube([pts[i]!, p], thick, { c: BOLT, sides: 5, step: 0.2 }));
  const main = bolt([0.72, 6.85, 0], [-0.72, 6.35, 0], 9);
  f.glow([...jag(main, 0.026), ...jag(bolt(main[4]!, [0.1, 5.4, 0.05], 6), 0.018), ...jag(bolt(main[6]!, [-0.75, 5.6, -0.2], 5), 0.014), ...jag(bolt(main[2]!, [0.95, 5.9, 0.25], 5), 0.014)]);
  // the sign
  for (const s of SIDES) {
    const [x, y] = [s * 2.62, 2.15];
    f.glow(carve(spires, [circle(x, y, 0.36, 0.5, 5.6, 22), [[x - 0.36, y - 0.36], [x + 0.1, y + 0.05], [x - 0.1, y + 0.3], [x + 0.36, y + 0.62]], [[x + 0.02, y - 0.5], [x + 0.02, y - 0.12]], circle(x + 0.02, y - 0.62, 0.09, 0, Math.PI * 2, 10)], 0.036, ANOMALY.purple));
  }
}

/** The Black Wood: ropes of black timber that were never a tree, hooved where they stand; over the way the Goat's own skull looks both ways at once under a yard and more of curled horn, and Her young's eyes are open all down the bark. */
export function goat(f: Frame): void {
  const BLACK: Rgb = shade(mix(BASE.charcoal, BASE.rust, 0.3), 1.75);
  const SKULL: Rgb = shade(mix(BASE.bone, BASE.rust, 0.12), 1.12);
  const r = dice(151);
  const line = along(doorway(1.7, 2.7, 4.6));
  for (const s of SIDES) {
    for (let k = 0; k < 7; k++) {
      const pts = Array.from({ length: 15 }, (_, i): V3 => {
        const t = (i / 14) * (0.42 + 0.14 * (k % 3));
        const w = t * 11 * s + (k / 7) * Math.PI * 2;
        const flare = 0.3 + 0.55 * Math.max(0, 0.12 - t) * 4;
        const [x, y] = line.at(s > 0 ? t : 1 - t, 0.5 + Math.cos(w) * flare);
        return [Math.sign(x) * Math.max(Math.abs(x), t < 0.33 ? 1.72 : 0), i ? y : 0.16, Math.sin(w) * (flare + 0.05)];
      });
      f.add('bark', tube(pts, (t) => 0.17 - 0.07 * t + 0.03 * Math.sin(t * 17 + k), { c: (t, a) => shade(BLACK, 0.8 + 0.35 * Math.cos(a * 2 + t * 6)), sides: 10, step: 0.11, skin: barky(k * 3 + s, 0.22) }));
      // a cloven hoof under each
      const [hx, , hz] = pts[0]!;
      for (const q of SIDES) f.add('hide', turned([[0.12, 0], [0.125, 0.03], [0.08, 0.22], [0.09, 0.27], [0.05, 0.36]], 0, 0, shade(BLACK, 0.8), { sides: 9 }).scale(0.72, 1, 1.25).rotateZ(-q * 0.12).translate(hx + q * 0.085, 0, hz + Math.sign(hz || 1) * 0.05));
    }
    // the horns: out, back and round upon themselves
    const horn: V3[] = [];
    for (let i = 0; i <= 22; i++) {
      const t = i / 22;
      const a = 0.55 + t * 7.6;
      const q = 1.12 * (1 - 0.62 * t);
      horn.push([s * (1.42 - Math.cos(a) * q * 0.98), 5.55 + Math.sin(a) * q, s * (0.05 + 0.5 * t)]);
    }
    f.add('bone', tube([[s * 0.22, 5.62, 0], ...horn], (t) => 0.27 * (1 - t) ** 0.8 + 0.015, { c: (t, a) => shade(mix([0.52, 0.43, 0.34], [0.24, 0.2, 0.18], t), 0.85 + 0.25 * Math.cos(a)), sides: 14, step: 0.045, skin: (t) => 1 + 0.1 * Math.abs(Math.sin(t * 95)) ** 0.7 - 0.04 }));
    // Her young's eyes
    for (let k = 0; k < 11; k++) {
      const t = 0.04 + k * 0.036;
      const [x, y] = line.at(s > 0 ? t : 1 - t, 0.5 + r(-0.22, 0.28));
      const z = (k % 2 ? 1 : -1) * r(0.44, 0.52);
      const q = r(0.035, 0.075);
      f.add('hide', [boulder(q * 1.9, q * 0.8, q, x, y + q * 0.75, z, shade(BLACK, 1.2), { seed: k, rough: 0.1, detail: 1 }), boulder(q * 1.9, q * 0.7, q, x, y - q * 0.8, z, shade(BLACK, 1.1), { seed: k + 20, rough: 0.1, detail: 1 })]);
      f.glow(boulder(q * 1.3, q * 0.62, q * 0.9, x, y, z + Math.sign(z) * q * 0.45, ANOMALY.magenta, { seed: 2, rough: 0.02, detail: 1 }));
    }
    // what hangs from Her, and gropes
    for (let k = 0; k < 6; k++) {
      const t = r(0.2, 0.4);
      const [x, top] = line.at(s > 0 ? t : 1 - t, 0.72);
      const [z, len] = [(k % 2 ? 1 : -1) * r(0.2, 0.42), r(0.7, 1.7)];
      f.add('flesh', tube([[x, top, z], [x + s * r(0.1, 0.25), top - len * 0.4, z * 1.3], [x + s * r(0.05, 0.4), top - len * 0.8, z * 1.4], [x + r(-0.35, 0.35), top - len * 0.92, z * 1.3 + 0.1]], (t) => 0.06 * (1 - t * 0.8), { c: shade(BLACK, 1.2), sides: 7, step: 0.09, skin: (t) => 1 + 0.12 * Math.sin(t * 50) }), { move: { pivot: [x, top, z], axis: [0.4, 0, 1], swing: 0.13, rate: r(0.6, 1.3), phase: k * 1.7 + s } });
    }
  }
  f.add('bark', boulder(0.95, 0.5, 0.55, 0, 5.15, 0, BLACK, { seed: 77, rough: 0.35 }));
  f.add('bark', moulding(doorway(1.7, 2.7, 4.6), [[-0.04, -0.12], [0.1, -0.3], [0.62, -0.34], [0.62, 0.34], [0.1, 0.3], [-0.04, 0.12]], shade(BLACK, 0.75))); // what the ropes are wound about
  // the skull, twice over
  for (const z of SIDES) {
    f.add('bone', [
      tube([[0, 5.85, z * 0.05], [0, 5.72, z * 0.48], [0, 5.25, z * 0.72], [0, 4.62, z * 0.86], [0, 4.4, z * 0.86]], (t) => [0.3, 0.42, 0.33, 0.22, 0.2, 0.15][Math.min(5, Math.round(t * 5))]! , { c: (t, a) => shade(SKULL, 0.8 + 0.25 * Math.abs(Math.cos(a)) - 0.1 * t), sides: 16, step: 0.055, flat: 0.92, up: [1, 0, 0], skin: (t, a) => 1 + 0.06 * Math.cos(a * 2) + 0.03 * Math.sin(t * 20) }),
      ...SIDES.flatMap((q) => [boulder(0.15, 0.1, 0.14, q * 0.27, 5.52, z * 0.72, shade(SKULL, 1.05), { seed: 3, rough: 0.12, detail: 2 }), tube([[q * 0.13, 4.95, z * 0.93], [q * 0.1, 4.55, z * 1.0], [q * 0.07, 4.36, z * 0.99]], (t) => 0.06 - 0.03 * t, { c: shade(SKULL, 1.05), sides: 7, step: 0.06 })]),
      ...Array.from({ length: 8 }, (_, k) => thorn([(k - 3.5) * 0.045, 4.42, z * 0.96], [(k - 3.5) * 0.047, 4.29, z * 0.96], 0.025, shade(SKULL, 1.1), 5)),
    ]);
    for (const q of SIDES) {
      f.add('hide', [boulder(0.11, 0.1, 0.08, q * 0.24, 5.38, z * 0.86, [0.04, 0.03, 0.04], { seed: 4, rough: 0.08, detail: 2 }), boulder(0.035, 0.09, 0.04, q * 0.055, 4.56, z * 1.08, [0.04, 0.03, 0.04], { seed: 4, rough: 0.08, detail: 1 })]);
      f.glow(boulder(0.05, 0.032, 0.04, q * 0.24, 5.38, z * 0.935, ANOMALY.magenta, { seed: 4, rough: 0.02, detail: 1 }));
    }
  }
}

/** The Pale Lattice: crystal that has grown as frost does, outward from the way through in every direction it could; and beyond its points the lattice, rod to node to rod, that holds up that sky. */
export function crystalFrame(f: Frame): void {
  const ICE: Rgb = [0.84, 0.88, 1.04];
  const TIP: Rgb = [1.32, 1.35, 1.5];
  const r = dice(161);
  const line = run(GATE_OPENING.crystal);
  const a = along(line);
  f.add('marble', moulding(line.map(([x, y]): P => [x, Math.max(0, y)]), [[0, -0.1], [0.1, -0.26], [0.26, -0.3], [0.36, 0], [0.26, 0.3], [0.1, 0.26], [0, 0.1]], shade(ICE, 0.95)));
  for (let k = 0; k < 92; k++) {
    const s = r(0.0, 1);
    const big = r() ** 2.2;
    const [x, y] = a.at(s, r(0.16, 0.3));
    const t = a.turn(s) - Math.PI / 2 + r(-0.62, 0.62);
    const z = r(-0.24, 0.24);
    const len = 0.35 + 1.65 * big;
    const dir: V3 = [Math.cos(t), Math.sin(t) + 0.18, z * 2.6 + r(-0.25, 0.25)];
    const l = Math.hypot(...dir);
    const tip: V3 = [x + (dir[0] / l) * len, Math.max(0.12, y + (dir[1] / l) * len), z + (dir[2] / l) * len];
    f.add('hide', crystal([x, Math.max(-0.05, y), z], tip, 0.065 + 0.15 * big + 0.02 * r(), shade(ICE, r(0.75, 1.05)), { seed: k, pale: TIP, blunt: r(0.66, 0.84) }), { emissive: 0.12 });
  }
  for (let k = 0; k < 15; k++) { // some have a light in them
    const s = (k + 0.5) / 15;
    const [x, y] = a.at(s, 0.3);
    const t = a.turn(s) - Math.PI / 2 + r(-0.3, 0.3);
    const [len, z] = [r(0.3, 0.55), (k % 2 ? 1 : -1) * 0.24];
    f.glow(crystal([x, y, z], [x + Math.cos(t) * len, Math.max(0.1, y + Math.sin(t) * len), z * 2.1], 0.05, ANOMALY.green, { seed: 300 + k }));
  }
  // the lattice: two rows of nodes about it, and the rods between
  const node = (row: number, k: number): V3 => {
    const s = 0.03 + (0.94 * (k + (row ? 0.5 : 0))) / 12;
    const [x, y] = a.at(Math.min(1, s), row ? 2.15 : 1.35);
    return [x, Math.max(0.05, y), 0];
  };
  const rod = (p: V3, q: V3, thick: number): void => void f.add('hide', tube([p, q], thick, { c: TIP, sides: 6, step: 0.6 }), { emissive: 0.14 });
  for (let k = 0; k <= 12; k++) {
    const p = node(0, k);
    f.add('hide', orb(0.07, ...p, TIP, 1), { emissive: 0.14 });
    const [bx, by] = a.at(0.03 + (0.94 * k) / 12, 0.25);
    rod([bx, Math.max(0, by), 0], p, 0.024);
    if (k < 12) {
      const q = node(1, k);
      rod(p, node(0, k + 1), 0.028);
      rod(p, q, 0.022);
      rod(node(0, k + 1), q, 0.022);
      f.glow(orb(0.055, ...q, ANOMALY.green, 1));
      if (k < 11) rod(q, node(1, k + 1), 0.024);
    }
  }
  // splinters that have come away and not fallen
  for (let k = 0; k < 16; k++) {
    const s = r(0.08, 0.92);
    const [x, y] = a.at(s, r(1.0, 2.0));
    const z = (k % 2 ? 1 : -1) * r(0.35, 0.8);
    const q = r(0.12, 0.3);
    f.add('hide', crystal([x, Math.max(0.5, y), z], [x + r(-0.1, 0.1), Math.max(0.5, y) + q, z], q * 0.24, TIP, { seed: 500 + k, blunt: 0.6 }), { emissive: 0.14, move: { pivot: [x, Math.max(0.5, y) + q / 2, z], axis: [r(-0.4, 0.4), 1, r(-0.4, 0.4)], spin: r(-0.7, 0.7), bob: 0.08, bobRate: r(0.4, 1), phase: r(0, 6) } });
  }
}

/** The Piping Dark: an organ with no player: ranks of dull pipes standing for jambs and thrown out like rays from the arch, their mouths alight; at its feet two of the pipers, squatting, their thin flutes at what they have for lips. */
export function pipes(f: Frame): void {
  const LEAD: Rgb = shade(mix(BASE.seaGrey, [0.72, 0.7, 0.62], 0.4), 1.4);
  const EBON: Rgb = shade(mix(BASE.charcoal, BASE.rust, 0.35), 2.0);
  /** A pipe from `foot`, `len` long, leant `turn` from the upright, its mouth to `face`. */
  const pipe = (x: number, y: number, z: number, len: number, q: number, turn: number, face: 1 | -1): void => {
    const cut = Math.min(0.5, len * 0.28);
    const body = turned([[q * 0.35, 0], [q * 0.4, 0.04], [q, cut], [q, len - 0.03], [q * 1.12, len - 0.02], [q * 1.12, len + 0.03], [q * 0.92, len + 0.03], [q * 0.88, len - 0.25]], 0, 0, (h) => shade(LEAD, 0.8 + 0.25 * Math.min(1, h / len)), { sides: 18 });
    const lips = [stone(q * 1.35, 0.03, 0.05, 0, cut + 0.02, face * q * 0.93, shade(LEAD, 1.15), { wear: 0, edge: 0.008 }), stone(q * 1.35, 0.03, 0.05, 0, cut + 0.02 + q * 0.62, face * q * 0.93, shade(LEAD, 1.15), { wear: 0, edge: 0.008 }), ...SIDES.map((k) => stone(0.028, q * 1.0, 0.07, k * q * 0.68, cut + q * 0.35, face * q * 0.86, shade(LEAD, 1.1), { wear: 0, edge: 0.006 }))];
    for (const g of [body, ...lips]) f.add('hewn', g.rotateZ(turn).translate(x, y, z));
    f.glow(stone(q * 1.1, q * 0.5, 0.02, 0, cut + 0.02 + q * 0.31, face * q * 0.955, ANOMALY.purple, { wear: 0, edge: 0.004 }).rotateZ(turn).translate(x, y, z));
  };
  const door = doorway(1.62, 3.1, 4.72);
  // the case
  f.add('wood', moulding(door, [[0, -0.12], [0.08, -0.34], [0.3, -0.4], [0.3, 0.4], [0.08, 0.34], [0, 0.12]], EBON));
  const band = moulding(arcOff(1.62, 3.1, 4.72, 0.28), [[0, -0.3], [0.2, -0.3], [0.2, 0.3], [0, 0.3]], shade(EBON, 0.85));
  f.add('wood', band);
  for (const s of SIDES) {
    f.add('wood', moulding(arcOff(1.62, 3.1, 4.72, 0.28), roll(0, s * 0.34, 0.05, 8), shade(EBON, 1.2)));
    f.add('wood', moulding(arcOff(1.62, 3.1, 4.72, 0.48), roll(0, s * 0.32, 0.045, 8), shade(EBON, 1.2)));
  }
  const notes: readonly (readonly (readonly P[])[])[] = [[circle(0.3, 0.15, 0.17, 0, Math.PI * 2, 10), [[0.47, 0.15], [0.47, 1], [0.85, 0.7]]], [circle(0.25, 0.12, 0.15, 0, Math.PI * 2, 10), circle(0.8, 0.2, 0.15, 0, Math.PI * 2, 10), [[0.4, 0.15], [0.4, 0.9], [0.95, 1], [0.95, 0.2]]], [spiral(0.5, 0.4, 0.35, 1.5), [[0.5, 0.05], [0.5, 1]]], [[[0.1, 0.5], [0.9, 0.5]], [[0.3, 0.8], [0.7, 0.2]]]];
  f.glow(carve([band], script(arcOff(1.62, 3.1, 4.72, 0.28), notes, 17, 0.14, 0.03, { wide: 1, seed: 6 }), 0.018, ANOMALY.purple));
  // the rays over the arch
  const a = along(arch(1.62, 3.1, 4.72, 14));
  for (let k = 0; k < 19; k++) {
    const s = 0.045 + (0.91 * k) / 18;
    const [x, y] = a.at(s, 0.46);
    const wave = 0.5 + 0.5 * Math.cos((k - 9) * 1.05);
    pipe(x, y, k % 2 ? 0.14 : -0.14, 0.95 + 1.1 * wave * (0.55 + 0.45 * Math.cos(((k - 9) / 9) * 1.3)) + (k === 9 ? 0.35 : 0), 0.115 + 0.045 * wave, a.turn(s) - Math.PI, k % 2 ? 1 : -1);
  }
  // the ranks at the jambs, two deep, on a carved chest
  for (const s of SIDES) {
    f.add('wood', [stone(1.75, 0.5, 1.25, s * 2.82, 0.25, 0, EBON, { wear: 0.006, edge: 0.03 }), stone(1.86, 0.1, 1.36, s * 2.82, 0.54, 0, shade(EBON, 1.2), { wear: 0.004, edge: 0.03 }), stone(1.86, 0.12, 1.36, s * 2.82, 0.06, 0, shade(EBON, 1.1), { wear: 0.004, edge: 0.03 })]);
    for (let k = 0; k < 6; k++) for (const z of SIDES) pipe(s * (2.12 + k * 0.275 + (z > 0 ? 0 : 0.05)), 0.58, z * (0.33 + 0.08 * (k % 2)), 3.35 - k * 0.42 + 0.2 * (k % 2), 0.135 - k * 0.011, 0, z as 1 | -1);
    f.add('wood', [1.6, 2.35].map((y, i) => stone(1.5 - i * 0.55, 0.09, 0.98, s * (2.72 - i * 0.26), y, 0, shade(EBON, 1.15), { wear: 0.004, edge: 0.02 })));
    // the piper
    const at = (dx: number, dy: number, dz: number): V3 => [s * (3.35 - dx), dy, 1.15 + dz];
    const hide = shade(mix(BASE.seaGrey, BASE.rust, 0.35), 1.05);
    f.add('flesh', [boulder(0.42, 0.36, 0.38, ...at(0, 0.32, 0), hide, { seed: 31, rough: 0.25 }), boulder(0.27, 0.22, 0.25, ...at(0.06, 0.78, 0.12), shade(hide, 1.1), { seed: 32, rough: 0.2 }),
      ...SIDES.flatMap((q) => [boulder(0.17, 0.2, 0.3, ...at(q * 0.34, 0.18, 0.12), hide, { seed: 33 + q, rough: 0.2, detail: 2 }), tube([at(q * 0.3, 0.6, 0.1), at(q * 0.42, 0.42, 0.42), at(q * 0.1, 0.6 - q * 0.05, 0.56 + q * 0.06)], (t) => 0.07 - 0.03 * t, { c: hide, sides: 7, step: 0.07 })])]);
    f.add('bone', tube([at(0.06, 0.74, 0.36), at(0.08, 0.6, 0.62), at(0.1, 0.42, 0.95)], (t) => 0.024 + 0.02 * t ** 3, { c: shade(BONE, 1.1), sides: 8, step: 0.06 }));
    f.glow([orb(0.028, ...at(0.14, 0.86, 0.33), ANOMALY.purple, 0), orb(0.028, ...at(-0.04, 0.88, 0.34), ANOMALY.purple, 0), orb(0.02, ...at(0.05, 0.94, 0.32), ANOMALY.purple, 0)]);
  }
}

/** The Gate of Spheres: a congeries of iridescent globes, crowded about the way as bubbles crowd a ring, the least no greater than an eye; some dull as pearl, some lit with one or other of the three wrong colours, and none of them at rest. */
export function spheres(f: Frame): void {
  const r = dice(181);
  const oval = (a: number, out: number): P => [Math.cos(a) * (1.9 + out), 2.2 + Math.sin(a) * (2.55 + out)];
  const laid: [number, number, number, number][] = [];
  const pearl = (k: number): ((j: number, a: number) => Rgb) => (h, a) => { // bands of oil on water, over pearl
    const u = h * 2.6 + Math.sin(a * 2 + k) * 0.35 + k * 0.37;
    return mix([0.86, 0.9, 1.04], hsvToRgb(0.62 + 0.3 * Math.sin(u * 2.2), 0.42, 1.1), 0.42);
  };
  const globe = (x: number, y: number, z: number, q: number, k: number): void => {
    const move = { pivot: [x, y, z] as V3, axis: [Math.sin(k * 2.1), 1, Math.cos(k * 1.7)] as V3, spin: r(-0.35, 0.35), bob: 0.02 + 0.05 * (0.3 / (q + 0.25)), bobRate: r(0.4, 1.0), phase: r(0, 6.28) };
    const rows = q > 0.3 ? 16 : 10;
    const profile = Array.from({ length: rows - 1 }, (_, i): P => { const b = -Math.PI / 2 + ((i + 1) / rows) * Math.PI; return [Math.cos(b) * q, Math.sin(b) * q]; });
    if (q < 0.13 && k % 5 === 1) {
      f.glow(orb(q * 0.62, x, y, z, GLOWS[k % GLOWS.length]!, 2), move);
    } else {
      f.add('hide', turned(profile, 0, 0, pearl(k), { sides: q > 0.3 ? 26 : 16 }).translate(x, y, z), { emissive: 0.16, move });
      const threads = q > 0.36 ? 1 + (k % 3) : q > 0.18 && k % 3 === 0 ? 1 : 0; // threads of light about the greater, as if another turned within
      for (let w = 0; w < threads; w++) f.glow(moulding(circle(0, 0, q * 1.008, 0, Math.PI * 2, 34).slice(0, -1), roll(0, 0, 0.011, 5), GLOWS[k % 3]!, true).rotateX(1.2 + w * 0.75 + (k % 3) * 0.3).rotateY(k + w * 1.9).translate(x, y, z), move);
    }
  };
  let k = 0;
  for (const [count, lo, hi, near, far] of [[15, 0.42, 0.68, 0.72, 0.95], [70, 0.2, 0.36, 0.42, 1.35], [170, 0.07, 0.17, 0.2, 1.7]] as const) {
    for (let tries = 0, n = 0; n < count && tries < count * 60; tries++) {
      const a = r(-0.95, Math.PI + 0.95);
      const q = r(lo, hi);
      const [x, y] = oval(a, r(near, far));
      const z = r(-0.55, 0.55) * (hi < 0.2 ? 1.3 : 0.7);
      if (y < q * 0.6 || laid.some(([u, v, w, p]) => Math.hypot(u - x, v - y, w - z) < (p + q) * 0.93)) continue;
      const [ix, iy] = [x, y - 2.2];
      if (((Math.abs(ix) - q) / 1.86) ** 2 * Math.sign(Math.abs(ix) - q) + (iy / 2.5) ** 2 < 1 && Math.abs(z) < q + 0.3 && Math.abs(ix) - q < 1.8) continue;
      laid.push([x, y, z, q]);
      globe(x, y, z, q, k++);
      n++;
    }
  }
}

/** The Court at the Centre: what is left of a ring of black glass that something came through, its splinters flung out and round and never landed; in every break of it the same magenta burns. */
export function chaos(f: Frame): void {
  const GLASS: Rgb = [0.62, 0.6, 0.78];
  const r = dice(191);
  const line = run(GATE_OPENING.chaos);
  const a = along(line);
  const ring = archStones(line, 17, 0.5, 0.95, 0, GLASS, { seed: 9, wear: 0.09, edge: 0.03, joint: 0.035 });
  f.add('obsidian', ring);
  // what burns between them
  f.glow(moulding(line.map(([x, y]): P => [x, Math.max(0.05, y)]), [[0.12, -0.3], [0.34, -0.3], [0.34, 0.3], [0.12, 0.3]], ANOMALY.magenta));
  f.add('obsidian', moulding(line, [[-0.03, -0.1], [0.16, -0.24], [0.16, 0.24], [-0.03, 0.1]], shade(GLASS, 0.8))); // and the lip of it, hard by the light
  // the splinters: out, and swept round
  const shards: Geo[] = [];
  for (let k = 0; k < 74; k++) {
    const s = (k + r(0, 0.9)) / 74;
    const big = r() ** 1.7;
    const [x, y] = a.at(s, r(0.18, 0.42));
    const t = a.turn(s) - Math.PI / 2 + 0.42 + r(-0.28, 0.28); // (all leant one way: it came round as it came through)
    const z = r(-0.34, 0.34);
    const len = 0.55 + 2.1 * big;
    const tip: V3 = [x + Math.cos(t) * len, Math.max(0.1, y + Math.sin(t) * len), z * (1 + len * 0.9)];
    const g = crystal([x, Math.max(-0.05, y), z], tip, 0.1 + 0.17 * big, shade(GLASS, r(0.8, 1.25)), { sides: 4 + (k % 2), seed: k + 700, blunt: r(0.3, 0.55) });
    shards.push(g);
  }
  f.add('obsidian', shards);
  const cracks: P[][] = [];
  for (let k = 0; k < 24; k++) {
    let [x, y] = a.at((k + 0.5) / 24, 0.16);
    const t = a.turn((k + 0.5) / 24) - Math.PI / 2;
    const pts: P[] = [[x, y]];
    for (let i = 0; i < 4; i++) {
      const w = t + r(-1, 1);
      [x, y] = [x + Math.cos(w) * 0.2, y + Math.sin(w) * 0.2];
      pts.push([x, y]);
    }
    cracks.push(pts);
  }
  f.glow(carve([...ring, ...shards], cracks, 0.026, ANOMALY.magenta));
  // and those that have never come down, going about it still
  for (let k = 0; k < 34; k++) {
    const [ang, R] = [r(0, Math.PI * 2), r(3.0, 4.1)];
    const [x, y, z] = [Math.cos(ang) * R, 2.5 + Math.sin(ang) * R, r(-0.7, 0.7)];
    const q = r(0.1, 0.42);
    const g = crystal([x - q / 2, y, z], [x + q * r(0.4, 0.8), y + q * r(-0.8, 0.8), z + r(-0.1, 0.1)], q * 0.28, shade(GLASS, r(0.9, 1.4)), { sides: 4, seed: 900 + k, blunt: 0.45 });
    f.add('obsidian', g, { move: { pivot: [0, 2.5, z], axis: [0, 0, 1], spin: 0.07 + 0.03 * (k % 3), bob: 0.05, phase: k } });
    if (k % 4 === 0) f.glow(orb(0.035, x, y + 0.2, z, ANOMALY.magenta, 0), { pivot: [0, 2.5, z], axis: [0, 0, 1], spin: 0.09, bob: 0.05, phase: k });
  }
}
