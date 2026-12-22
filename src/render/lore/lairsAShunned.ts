/**
 * The Shunned House, 135 Benefit Street, Providence ("The Shunned House", 1924; 2026-12-12): its cellar, half above the street on the
 * hill's side with its door to the pavement, its "damp earth floor", "the white fungous growths" and the "nitrous" mould that formed
 * on the floor before the fireplace "the vague outline of a doubled-up human form", the "yellowish" vapour and its "phosphorescence";
 * the vigil Elihu Whipple and his nephew kept there with "a Crookes tube operated by powerful storage batteries" and "two military
 * flame-throwers of the sort used in the world war", their camp chairs and cot; and the end: the pit dug with spade and pick through
 * the earth where the form lay, the "titan elbow" of the thing found at last, "a kind of semi-putrid congealed jelly with suggestions
 * of translucency", and the six carboys of sulphuric acid poured down on it. The set pieces (`SHAPES`) and the rooms' own builders
 * (`ROOMS`). Render only.
 */

import { DUNGEON } from '../../data/tuning';
import { candleFire } from '../fireSpot';
import { fitWallPatch, wallWash } from '../wallWash';
import { soft } from '../roomLedger';
import type { RoomOwnFn } from '../roomOwn';
import { stepAt } from './wakingARoom';
import type { Rgb } from '../palette';
import { IRON, OAK, BRASS, bx, chain, cone, cy, gather, k, lathe, loc, lying, merged, rnd, sp, spike, tube, spans, type G, type Frame, type Loc } from './lairsAKit';
import { blot, cobweb, picture } from './lairsAParts';
import type { ShapeFn } from './types';

const FUNGUS: Rgb = [0.82, 0.82, 0.72];
const NITRE: Rgb = [0.78, 0.8, 0.66];
const VAPOUR: Rgb = [0.86, 0.82, 0.5]; // "yellowish"
const EARTH: Rgb = [0.3, 0.24, 0.18];
const JELLY: Rgb = [0.74, 0.72, 0.6];
const WICKER: Rgb = [0.52, 0.42, 0.26];
const KHAKI: Rgb = [0.4, 0.38, 0.26];
const CANVAS: Rgb = [0.5, 0.48, 0.38];
const PANEL: Rgb = [0.5, 0.4, 0.3];

/** The shape in the nitre: a doubled-up human form drawn on the earth by the white mould, faintly lit of itself. */
const form: ShapeFn = (p) => {
  const s = p.w / 1.2;
  const mould: G[] = [];
  const line = (pts: readonly (readonly [number, number])[], w: number): void => {
    for (let i = 0; i + 1 < pts.length; i++) {
      const [a, b] = [pts[i]!, pts[i + 1]!];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      mould.push(bx(w * s, 0.012, len * s + w * s, 0, 0, 0, k(NITRE, 0.85 + 0.15 * rnd(p.seed, i))).rotateY(Math.atan2(b[0] - a[0], b[1] - a[1])).translate((a[0] + b[0]) / 2 * s, 0.015, (a[1] + b[1]) / 2 * s));
    }
  };
  // knees drawn up to the chin, the head bowed, the arms about the shins: a figure lying on its side
  const head: [number, number][] = [];
  for (let i = 0; i <= 12; i++) head.push([0.62 + Math.cos((i / 12) * Math.PI * 2) * 0.22, 0.55 + Math.sin((i / 12) * Math.PI * 2) * 0.24]);
  line(head, 0.07);
  line([[0.45, 0.45], [0.05, 0.6], [-0.45, 0.45], [-0.75, 0.05], [-0.65, -0.35], [-0.3, -0.55]], 0.08); // the back's curve
  line([[0.4, 0.3], [0.1, 0.05], [-0.2, -0.1], [-0.3, -0.55]], 0.06); // the belly to the haunch
  line([[0.1, 0.05], [0.55, -0.05], [0.65, -0.4], [0.1, -0.55], [-0.3, -0.55]], 0.06); // the thigh, the shin, the foot
  line([[0.35, 0.25], [0.7, 0.0], [0.65, -0.3]], 0.05); // the arm about the shins
  for (let i = 0; i < 16; i++) mould.push(blot(0.05 + 0.08 * rnd(p.seed, i + 30), (rnd(p.seed, i + 40) - 0.5) * 1.8 * s, 0.02, (rnd(p.seed, i + 50) - 0.5) * 1.4 * s, k(NITRE, 0.7), p.seed + i, true, 0.4));
  return gather({ glow: mould });
};

/** The vigil: two camp chairs and the cot, the table with the Crookes tube on its stand and the storage batteries, and the flame-throwers leant ready. */
const vigil: ShapeFn = (p) => {
  const [w, d] = [p.w, p.d];
  const wood: G[] = [];
  const metal: G[] = [];
  const cloth: G[] = [];
  // the table and its gear
  wood.push(bx(1.2, 0.05, 0.7, 0, 0.75, 0, k(OAK, 1.05)));
  for (const [x, z] of [[-0.55, -0.3], [0.55, -0.3], [-0.55, 0.3], [0.55, 0.3]] as const) wood.push(bx(0.05, 0.75, 0.05, x, 0.375, z, k(OAK, 0.9)));
  for (let i = 0; i < 3; i++) metal.push(bx(0.2, 0.24, 0.16, -0.4 + i * 0.22, 0.9, -0.15, [0.14, 0.14, 0.13]), cy(0.02, 0.02, 0.04, -0.45 + i * 0.22, 1.02, -0.15, BRASS, 6), cy(0.02, 0.02, 0.04, -0.35 + i * 0.22, 1.02, -0.15, BRASS, 6)); // the batteries
  metal.push(cy(0.08, 0.06, 0.04, 0.35, 0.78, 0.05, BRASS, 8), tube([0.35, 0.8, 0.05], [0.35, 1.05, 0.05], 0.015, BRASS, 5), tube([0.15, 1.08, 0.05], [0.55, 1.08, 0.05], 0.01, BRASS, 4));
  metal.push(tube([-0.2, 1.04, -0.15], [0.15, 1.08, 0.05], 0.008, [0.4, 0.2, 0.12], 3), tube([0.0, 1.04, -0.15], [0.55, 1.08, 0.05], 0.008, [0.4, 0.2, 0.12], 3));
  const tube0 = lathe([[0.01, 0], [0.06, 0.02], [0.07, 0.1], [0.06, 0.18], [0.03, 0.24], [0.01, 0.28]], 0, 0, 0, [0.82, 0.86, 0.9], 10).rotateZ(Math.PI / 2).translate(0.49, 1.13, 0.05);
  const glowTube = sp(0.05, 0.35, 1.13, 0.05, [0.72, 0.82, 0.92], 1.6, 0.8, 0.8, 8); // its pale glow
  // two camp chairs of canvas and the cot
  for (const [x, z, t] of [[-1.4, 0.6, 0.5], [1.3, 0.8, -0.4]] as const) {
    const c = (g: G): G => g.rotateY(t).translate(x, 0, z);
    for (const e of [-1, 1]) wood.push(c(tube([e * 0.25, 0, -0.25], [e * 0.25, 0.85, 0.25], 0.02, OAK, 4)), c(tube([e * 0.25, 0, 0.25], [e * 0.25, 0.45, -0.25], 0.02, OAK, 4)));
    cloth.push(c(bx(0.5, 0.02, 0.45, 0, 0.42, 0, CANVAS)), c(bx(0.5, 0.4, 0.02, 0, 0.68, 0.22, CANVAS)));
  }
  wood.push(bx(0.06, 0.4, 1.9, -w + 0.4, 0.2, -d * 0.1, k(OAK, 0.9)), bx(0.06, 0.4, 1.9, -w + 1.1, 0.2, -d * 0.1, k(OAK, 0.9)));
  cloth.push(bx(0.72, 0.06, 1.86, -w + 0.75, 0.42, -d * 0.1, CANVAS), bx(0.66, 0.12, 0.5, -w + 0.75, 0.5, -d * 0.1 - 0.6, k([0.4, 0.34, 0.3], 1)), bx(0.78, 0.08, 1.0, -w + 0.75, 0.48, -d * 0.1 + 0.3, [0.32, 0.26, 0.22])); // its blanket and pillow
  // the flame-throwers: a pair of tanks on their straps, the hose, the lance, stood against the wall's way
  for (const x of [w - 0.4, w - 1.0]) {
    metal.push(cy(0.13, 0.13, 0.8, x - 0.1, 0, -d + 0.35, KHAKI, 10), cy(0.13, 0.13, 0.8, x + 0.18, 0, -d + 0.35, KHAKI, 10), sp(0.13, x - 0.1, 0.8, -d + 0.35, KHAKI, 1, 0.5, 1, 8), sp(0.13, x + 0.18, 0.8, -d + 0.35, KHAKI, 1, 0.5, 1, 8));
    metal.push(tube([x + 0.04, 0.2, -d + 0.5], [x + 0.25, 0.05, -d + 0.9], 0.03, [0.14, 0.13, 0.12], 5), tube([x + 0.25, 0.05, -d + 0.9], [x + 0.1, 1.1, -d + 0.55], 0.025, k(IRON, 1.3), 5));
  }
  // the lamp they sat by, on the table's near corner: its font, its burner and its chimney (2026-12-22: its flame hung in the air over a chair)
  const [lx, lz] = [-0.46, 0.2];
  metal.push(lathe([[0.075, 0], [0.08, 0.015], [0.03, 0.035], [0.06, 0.07], [0.062, 0.11], [0.022, 0.13], [0.03, 0.15], [0.012, 0.16]], lx, 0.775, lz, BRASS, 12));
  const chimney = lathe([[0.03, 0], [0.045, 0.05], [0.03, 0.12], [0.022, 0.24]], lx, 0.925, lz, [0.86, 0.88, 0.84], 12);
  return gather({ wood, metal, cloth, glassware: [tube0, chimney], glow: [glowTube] }, [{ mat: 'glow', ...candleFire('torch', [[lx, 0.935, lz]], 0.5) }]);
};

/** Six carboys of the acid in their wicker, one on its side and empty, their stoppers out. */
const carboys: ShapeFn = (p) => {
  const glass: G[] = [];
  const wicker: G[] = [];
  const liquid: G[] = [];
  const spot: [number, number, boolean][] = [[-0.5, -0.2, false], [0.1, -0.35, false], [0.6, -0.1, false], [-0.3, 0.4, false], [0.3, 0.35, false], [-1.0, 0.3, true]];
  spot.forEach(([x, z, down], i) => {
    const bottle = lathe([[0.02, 0], [0.24, 0.02], [0.27, 0.2], [0.24, 0.42], [0.1, 0.55], [0.05, 0.6], [0.05, 0.68]], 0, 0, 0, [0.72, 0.78, 0.74], 10);
    const basket = lathe([[0.02, 0], [0.29, 0.01], [0.3, 0.32], [0.27, 0.36]], 0, 0, 0, k(WICKER, 0.85 + 0.2 * rnd(p.seed, i)), 10);
    const acid = lathe([[0.02, 0], [0.23, 0.02], [0.25, 0.3], [0.02, 0.31]], 0, 0, 0, [0.7, 0.66, 0.42], 10);
    const put = (g: G): G => (down ? g.rotateZ(Math.PI / 2).translate(x + 0.34, 0.3, z) : g.translate(x, 0, z));
    glass.push(put(bottle));
    wicker.push(put(basket));
    if (!down) liquid.push(put(acid));
  });
  liquid.push(blot(0.5, -0.4, 0.015, 0.45, [0.3, 0.3, 0.2], p.seed, true, 0.4)); // what spilt and ate the earth
  return gather({ glassware: glass, cloth: wicker, liquid });
};

/** The pit they dug where the form lay: the earth thrown up about it, the spade and pick, and in it the titan elbow, pale jelly with a light of its own under the skin. */
const pit: ShapeFn = (p) => {
  const [w, d, h] = [p.w, p.d, p.h];
  const earth: G[] = [];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    earth.push(sp(0.55 + 0.25 * rnd(p.seed, i), Math.cos(a) * w * 0.85, 0, Math.sin(a) * d * 0.85, k(EARTH, 0.75 + 0.3 * rnd(p.seed, i + 4)), 1.3, 0.5 + 0.3 * rnd(p.seed, i + 8), 1, 8));
  }
  const hole = [cy(w * 0.62, w * 0.55, 0.06, 0, -0.03, 0, [0.03, 0.025, 0.02], 16)];
  // the elbow: the upper arm out of the earth at a slant, the joint high, the forearm going back down into it
  const jelly: G[] = [tube([-w * 0.35, -0.2, -d * 0.1], [0, h * 0.82, 0], 0.42 * w, JELLY, 10, 0.36 * w), sp(0.4 * w, 0, h * 0.82, 0, k(JELLY, 1.05), 1.1, 1, 1, 12), tube([0, h * 0.82, 0], [w * 0.4, -0.2, d * 0.2], 0.36 * w, k(JELLY, 0.95), 10, 0.3 * w)];
  for (let i = 0; i < 9; i++) jelly.push(sp(0.08 * w + 0.06 * w * rnd(p.seed, i + 20), (rnd(p.seed, i + 30) - 0.5) * w * 0.6, h * (0.3 + 0.5 * rnd(p.seed, i + 40)), (rnd(p.seed, i + 50) - 0.5) * 0.4 * w, k(JELLY, 0.85), 1.3, 0.8, 1, 6)); // its blebs
  const veins: G[] = [];
  for (let i = 0; i < 5; i++) veins.push(tube([-w * 0.3 + i * 0.05, 0.2 + i * 0.1, -d * 0.08], [-w * 0.02, h * 0.78, 0.1 * w], 0.035, [0.95, 0.9, 0.62], 4));
  const tools: G[] = [tube([w * 0.95, 0.1, -d * 0.3], [w * 1.25, 1.3, -d * 0.6], 0.025, OAK, 5), tube([-w * 1.0, 0.05, d * 0.5], [-w * 1.6, 0.25, d * 0.9], 0.025, OAK, 5)];
  const iron = [bx(0.24, 0.3, 0.03, 0, 0, 0, k(IRON, 1.2)).rotateZ(-0.24).translate(w * 0.92, 0.12, -d * 0.28), cone(0.03, 0.5, 0, 0, 0, IRON, 4).rotateZ(Math.PI / 2).translate(-w * 1.0, 0.08, d * 0.5)];
  return gather({ stone: [...earth, ...hole], wax: jelly, glow: veins, wood: tools, metal: iron });
};

/** White fungi in a clump: caps on their pale stalks, a little lit. */
function fungi(x: number, z: number, n: number, seed: number, y = 0, s = 1, deep = Infinity): G[] {
  const g: G[] = [];
  for (let i = 0; i < n; i++) {
    const [a, r] = [rnd(seed, i) * 6.28, 0.35 * s * Math.sqrt(rnd(seed, i + 20))];
    const hh = (0.08 + 0.22 * rnd(seed, i + 40)) * s;
    const [fx, fz] = [x + Math.cos(a) * r, z + Math.max(-deep, Math.min(deep, Math.sin(a) * r))]; // (no further than `deep` along z: the depth of a step)
    g.push(cy(0.015 * s, 0.012 * s, hh, fx, y, fz, k(FUNGUS, 0.9), 5), sp((0.04 + 0.05 * rnd(seed, i + 60)) * s, fx, y + hh, fz, k(FUNGUS, 0.85 + 0.2 * rnd(seed, i + 80)), 1, 0.45, 1, 6));
  }
  return g;
}

const fungusClump: ShapeFn = (p) => gather({ glow: fungi(0, 0, 22, p.seed, 0, p.w / 0.5) });

export const SHAPES: Readonly<Record<string, ShapeFn>> = { shn_form: form, shn_vigil: vigil, shn_carboys: carboys, shn_pit: pit, shn_fungi: fungusClump };

/** Fungi along a wall's foot and nitre on its brick. */
function wallFoot(F: Frame, z: number, a: number, b: number, seed: number, grown = true): void {
  const g: G[] = [];
  if (grown) for (let at = a + 0.6; at < b - 0.3; at += 1.4 + rnd(seed, at)) g.push(...fungi(at, z - 0.35, 5 + Math.round(5 * rnd(seed, at + 3)), seed + at, 0, 0.8));
  if (g.length) F('glow', merged(g));
  const n: G[] = [];
  for (let i = 0; i < Math.max(2, Math.round((b - a) / 2.5)); i++) {
    const r = 0.6 + 0.7 * rnd(seed, i + 9);
    const patch = wallWash(r * 1.5, r * 0.9, a + (b - a) * rnd(seed, i), 0.25 + r * 0.6 + 0.6 * rnd(seed, i + 3), z - 0.012, NITRE, seed + i, { strength: 0.5 + 0.2 * rnd(seed, i + 6), foot: 0.7 });
    n.push(fitWallPatch(patch, a, b));
  }
  F('trim', merged(n));
}

/** The cellar: fungi along every wall, nitre on the brick, the street door in its wall with the lamplight of Benefit Street under it, the joists of the floor above, and the cobweb. */
const cellar: RoomOwnFn = (x) => {
  const L = loc(x);
  const H = L.H;
  for (const w of spans(L)) wallFoot(w.F, w.z, w.a, w.b, w.a * 2 + w.side.length);
  // the joists of the house's floor overhead, and the beam that bears them
  const joists: G[] = [];
  for (let v = -22.5; v <= 22.5; v += 1.5) joists.push(bx(L.inner * 2, 0.26, 0.16, 0, H - 0.13, v, k(OAK, 0.55 + 0.1 * rnd(v, 3))));
  L.add('beam', merged(joists));
  for (const u of [-8, 8]) L.add('beam', bx(0.4, 0.4, L.inner * 2, u, H - 0.46, 0, k(OAK, 0.5)));
  // the street door on the right wall: old planks, a fanlight's dead glass, the street's lamp coming under it
  const side = L.open.right ? 'left' : 'right';
  const F = L.to(side);
  F('trim', bx(1.4, 2.4, 0.08, -10, 1.2, L.inner - 0.04, k(OAK, 0.6)), bx(1.8, 0.16, 0.14, -10, 2.5, L.inner - 0.07, k(OAK, 0.5)), bx(0.16, 2.6, 0.14, -10.85, 1.3, L.inner - 0.07, k(OAK, 0.5)), bx(0.16, 2.6, 0.14, -9.15, 1.3, L.inner - 0.07, k(OAK, 0.5)));
  for (let i = 0; i < 4; i++) F('trim', bx(1.36, 0.05, 0.03, -10, 0.4 + i * 0.6, L.inner - 0.09, k(OAK, 0.45)));
  F('shine', bx(1.3, 0.05, 0.02, -10, 0.03, L.inner - 0.1, [0.9, 0.8, 0.52]), bx(1.3, 0.36, 0.02, -10, 2.78, L.inner - 0.02, [0.42, 0.38, 0.28]));
  // cobweb heavy in the joists' corners
  for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]] as const) cobweb(L.add, sx * L.inner, sz * L.inner, H - 0.26, (-sx) as 1 | -1, (-sz) as 1 | -1, 2.0, sx * 3 + sz);
  // the earth floor: damp patches, the trodden way to the hearth
  for (let i = 0; i < 9; i++) L.add('trim', blot(1 + 1.8 * rnd(6.1, i), (rnd(1.6, i) - 0.5) * 38, 0.02, (rnd(2.7, i) - 0.5) * 38, k(EARTH, 0.6), 60 + i, true, 0.45, 1.3, 0.9));
  // hanging from the joists: a lantern of the vigil on its nail
  const lamp = [tube([3, H - 0.26, -6], [3, H - 0.8, -6], 0.01, IRON, 3), bx(0.2, 0.3, 0.2, 3, H - 0.98, -6, k(IRON, 0.8)), cone(0.17, 0.14, 3, H - 0.83, -6, k(IRON, 0.7), 4)];
  L.add.mov('trim', { pivot: [3, H - 0.26, -6], axis: [1, 0, 0.2], swing: 0.03, rate: 0.6 }, ...lamp);
  L.add.mov('glow', { pivot: [3, H - 0.26, -6], axis: [1, 0, 0.2], swing: 0.03, rate: 0.6 }, sp(0.06, 3, H - 0.98, -6, [1, 0.82, 0.5], 1, 1.4, 1, 6));
};

/** A room of the house above: its panelling, its paper, the house's damp coming through. */
const roomAbove = (seed: number, pictures = false): RoomOwnFn => (x) => {
  const L = loc(x);
  for (const w of spans(L)) {
    const n = Math.max(1, Math.floor((w.b - w.a) / 0.9));
    const g: G[] = [];
    for (let i = 0; i < n; i++) g.push(bx((w.b - w.a) / n - 0.058, 0.7, 0.04, w.a + ((i + 0.5) * (w.b - w.a)) / n, 0.5, w.z - 0.045, k(PANEL, 0.85 + 0.15 * (i % 2)))); // the dado's fielded panels
    g.push(bx(w.b - w.a, 0.08, 0.08, (w.a + w.b) / 2, 0.92, w.z - 0.045, k(PANEL, 0.7)), bx(w.b - w.a, 0.2, 0.12, (w.a + w.b) / 2, L.H - 0.1, w.z - 0.065, k(PANEL, 0.75)));
    w.F('trim', soft(merged(g)));
    const damp: G[] = [];
    for (let i = 0; i < Math.max(1, Math.round((w.b - w.a) / 4)); i++) {
      const r = 0.6 + 0.6 * rnd(seed, i + w.a);
      const patch = wallWash(r, r * 1.5, w.a + (w.b - w.a) * rnd(seed + w.a, i), 1.6 + 2.4 * rnd(seed, i + 7), w.z - 0.012, [0.3, 0.3, 0.22], seed + i, { strength: 0.55, foot: -0.3 });
      damp.push(fitWallPatch(patch, w.a, w.b));
    }
    w.F('trim', merged(damp));
    if (pictures && w.b - w.a > 5) picture(w.F, w.z, (w.a + w.b) / 2, 2.6, 0.9, 1.1, [0.1, 0.09, 0.08], [0.5, 0.4, 0.2]);
  }
  if (x.r.def.kind === 'hall') cobweb(L.add, -L.inner, L.inner, L.H, 1, -1, 1.2, seed);
};

/** The nitre passage and the grave: the fungi thicker, the nitre over all, a stain's yellow on the earth. */
const nitreRoom = (seed: number): RoomOwnFn => (x) => {
  const L = loc(x);
  const stair = x.r.def.kind === 'stair';
  for (const w of spans(L)) wallFoot(w.F, w.z, w.a, w.b, seed + w.a, !stair);
  if (!stair) L.add('trim', blot(1.2, 0, 0.02, 0, k(VAPOUR, 0.4), seed, true, 0.5, 1, 1.4));
  else for (const e of [-1, 1]) for (let v = -L.half + 0.7; v < L.half - 0.6; v += 1 + rnd(seed, v * e)) { // on a stair they grow on its steps, along the wall (2026-12-22: they were laid level with its head, in the air over all below it)
    const step = stepAt(x, v);
    const deep = (step.v1 - step.v0) / 2 - 0.06;
    L.add('glow', merged(fungi(e * (DUNGEON.stairLane / 2 - 0.32), (step.v0 + step.v1) / 2, 5 + Math.round(4 * rnd(seed, v + e)), seed + v * e, step.y, 0.8, deep)));
  }
};

/** The grave's pit room: fungi about the brink, nitre on every wall, a rope let down. */
const grave: RoomOwnFn = (x) => {
  const L = loc(x);
  for (const s of ['far', 'right', 'left', 'entry'] as const) {
    const F = L.to(s);
    F('glow', merged([...fungi(-5, L.inner - 1.2, 14, s.length, 0, 1.2), ...fungi(5, L.inner - 1.4, 12, s.length + 5, 0, 1.1)]));
    wallFoot(F, L.inner, -6.5, 6.5, s.length * 2.3);
  }
  L.add('beam', bx(0.25, 0.25, 9.5, 0, L.H - 0.15, 0, OAK));
  L.add.mov('trim', { pivot: [0, L.H - 0.27, 1], axis: [1, 0, 0], swing: 0.02, rate: 0.5 }, chain(0, L.H - 0.27, 1, 6.5));
};

export const ROOMS: Readonly<Record<string, RoomOwnFn>> = {
  'shunned_cellar/cellar': cellar, 'shunned_cellar/nitre': nitreRoom(3.1), 'shunned_cellar/grave': grave,
  'shunned_cellar/parlour': roomAbove(2.2, true), 'shunned_cellar/doorway': roomAbove(4.4), 'shunned_cellar/stairwell': roomAbove(5.5),
  'shunned_cellar/bedroom': roomAbove(6.6, true), 'shunned_cellar/upper_landing': roomAbove(7.7), 'shunned_cellar/gable': roomAbove(8.8),
  'shunned_cellar/upstairs': roomAbove(9.9), 'shunned_cellar/cellar_stair': nitreRoom(1.7),
};

export type _L = Loc;
void lying; void spike;
