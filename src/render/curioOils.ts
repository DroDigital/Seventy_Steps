/**
 * The five weapon oils as things to turn in the hand (2026-12-29, data/bladeOils.ts; docs/AFFLICTIONS.md §4), each in the vessel it would be
 * found in, so that their outlines tell them apart before their colours do: a leech jar with its cloth tied down; a ribbed six-sided poison
 * bottle, whose edges warn a hand in the dark; a round flask with a long neck, blacked against the light that it makes; a laboratory's
 * bottle in a steel cage, grown over with its own frost; and the zoogs' gourd ("a gourd of sap from a haunted tree", The Dream-Quest of
 * Unknown Kadath: the seed of it fell from the moon). About a hand high, standing at the origin. The same parts lie on the ground where a
 * foe has left one (foeLootFigures.ts). Render only.
 */

import * as THREE from 'three';
import { AIL_COLOUR } from '../data/afflictions';
import { BLADE_OILS, type BladeOilId } from '../data/bladeOils';
import { BLACK, facets, p, ROPE, SILVER, tube, V, type Curio } from './curioKit';
import { cyl, gem, jitter, lathe, merge, ring, rivet } from './lootKit';
import { box, tint } from './meshKit';
import { BASE, mixRgb, scaleRgb, type Rgb } from './palette';

const CORK: Rgb = [0.56, 0.42, 0.27];
const PAPER: Rgb = [0.84, 0.76, 0.58];
const INK: Rgb = [0.15, 0.1, 0.08];
const LINEN: Rgb = [0.72, 0.66, 0.54];
const WAX: Rgb = [0.5, 0.09, 0.09];
const STEEL: Rgb = [0.5, 0.53, 0.58];
const FOIL: Rgb = [0.17, 0.16, 0.18];
const GOURD: Rgb = [0.44, 0.33, 0.17];

/** The colour an oil goes by, everywhere it is seen (data/afflictions.ts). */
export const oilRgb = (id: BladeOilId): Rgb => [1, 3, 5].map((i) => parseInt(AIL_COLOUR[BLADE_OILS[id]].slice(i, i + 2), 16) / 255) as unknown as Rgb;

/** Half the thickness of each, at its widest: how high its middle lies when it is on its side on the ground. */
export const OIL_GIRTH: Readonly<Record<BladeOilId, number>> = { leech: 0.058, aconite: 0.043, phosphorus: 0.054, rime: 0.06, moontree: 0.054 };

const POSE: Curio['pose'] = { way: 'stand', spin: 'round', pitch: 0.16 };

/** A strip of label bent round a vessel of radius `r`, `half` radians to each side of its front. */
const label = (r: number, h: number, y: number, c: Rgb, half: number): THREE.BufferGeometry => tint(new THREE.CylinderGeometry(r, r, h, 14, 1, true, -half, half * 2), c).translate(0, y, 0);

/** Turned about y, six-sided, its flats to the front. */
const six = (profile: readonly (readonly [number, number])[], c: Rgb): THREE.BufferGeometry => facets(lathe(profile, c, 6).rotateY(Math.PI / 6), c, 0.14);

/** A leech jar: broad, its linen tied down with a red thread, and in the dark oil three of what it was steeped with, curled against the glass. */
function leech(): Curio {
  const oil = oilRgb('leech');
  const curl = (at: number, y: number, turn: number, long: number): THREE.BufferGeometry => {
    const pts = Array.from({ length: 7 }, (_, i) => {
      const u = i / 6;
      const a = at + (u - 0.5) * long;
      return V(Math.sin(a) * 0.0505, y + 0.018 * Math.sin(u * Math.PI * 1.6 + turn), Math.cos(a) * 0.0505);
    });
    return tube(pts, 0.0062, jitter([0.13, 0.05, 0.05], at * 9), 6, 18, 0.45);
  };
  const frill = Array.from({ length: 11 }, (_, i) => {
    const a = (i / 11) * Math.PI * 2;
    const long = 0.018 + 0.007 * Math.sin(i * 3.7);
    return box(0.021, long, 0.0035, 0, -long / 2, 0, jitter(LINEN, i, 0.16)).rotateX(-0.42).rotateY(a).translate(Math.sin(a) * 0.043, 0.052, Math.cos(a) * 0.043);
  });
  return {
    parts: [
      p('liquid', lathe([[0, -0.084], [0.046, -0.082], [0.051, -0.07], [0.051, 0.008], [0.046, 0.016], [0, 0.017]], scaleRgb(oil, 0.8), 16), 0.7),
      p('cloth', [
        lathe([[0.042, 0.05], [0.045, 0.057], [0.041, 0.066], [0.022, 0.071], [0, 0.0715]], LINEN, 14), ...frill,
        ring(0.0435, 0.0032, WAX, 18).translate(0, 0.052, 0), tube([V(0.03, 0.052, 0.031), V(0.044, 0.044, 0.042), V(0.04, 0.03, 0.05), V(0.047, 0.016, 0.047)], 0.0022, WAX, 4, 12),
        label(0.0578, 0.036, -0.04, PAPER, 0.62), label(0.0582, 0.0045, -0.03, INK, 0.42), label(0.0582, 0.003, -0.041, INK, 0.36), label(0.0582, 0.003, -0.049, INK, 0.24),
        curl(1.5, -0.02, 0.4, 1.15), curl(-1.35, -0.052, 2.2, 1), curl(2.9, -0.03, 1.1, 1.2),
      ]),
      p('glass', lathe([[0, -0.092], [0.05, -0.091], [0.0572, -0.08], [0.0572, 0.012], [0.05, 0.03], [0.039, 0.04], [0.039, 0.052]], [0.8, 0.82, 0.76], 16)),
      p('glow', gem(0.0062, 2.4, mixRgb(oil, BASE.bone, 0.5)).translate(-0.036, 0.004, 0.046), 1),
    ],
    pose: POSE,
  };
}

/** A druggist's poison bottle: six-sided and ribbed down every face so that no hand takes it for another in the dark, sealed in wax, wolfsbane in flower on its label. */
function aconite(): Curio {
  const oil = oilRgb('aconite');
  const ribs = Array.from({ length: 6 }, (_, side) => [-0.0125, 0, 0.0125].map((x) => box(0.0042, 0.1, 0.004, x, -0.034, 0.0388, mixRgb([0.2, 0.42, 0.24], oil, 0.35)).rotateY((side / 6) * Math.PI * 2))).flat().filter((_, i) => i > 2); // (none on the front, where the label is)
  const violet: Rgb = [0.42, 0.3, 0.66];
  const bloom = (x: number, y: number, k: number): THREE.BufferGeometry[] => [tint(new THREE.SphereGeometry(0.0052 * k, 7, 5, 0, Math.PI * 2, 0, 1.9), violet).scale(1, 1.15, 0.5).translate(x, y, 0.0412), box(0.0088 * k, 0.0014, 0.002, x, y - 0.0028 * k, 0.0416, scaleRgb(violet, 0.6))];
  return {
    parts: [
      p('liquid', six([[0, -0.086], [0.033, -0.085], [0.035, -0.078], [0.035, 0.014], [0, 0.016]], oil), 0.66),
      p('cloth', [
        box(0.032, 0.074, 0.0015, 0, -0.034, 0.0398, PAPER), box(0.032, 0.012, 0.002, 0, -0.063, 0.0402, WAX), box(0.0015, 0.05, 0.002, 0.001, -0.028, 0.0406, [0.25, 0.36, 0.18]), box(0.012, 0.0014, 0.002, 0.005, -0.045, 0.0406, [0.25, 0.36, 0.18]).rotateZ(0.05),
        ...bloom(-0.0062, -0.006, 1), ...bloom(0.0075, -0.017, 1.1), ...bloom(-0.0062, -0.03, 1.2),
        cyl(0.0148, 0.0128, 0.022, CORK, 9).translate(0, 0.078, 0),
      ]),
      p('metal', [lathe([[0.0165, 0.062], [0.0185, 0.066], [0.0178, 0.082], [0.0135, 0.092], [0, 0.0935]], WAX, 9), ...[0.4, 2.3, 4.1].map((a, i) => gem(0.0042, 2.6 + i, jitter(WAX, i)).translate(Math.sin(a) * 0.0165, 0.054 - i * 0.003, Math.cos(a) * 0.0165))], 0.1),
      p('glass', [six([[0, -0.094], [0.038, -0.093], [0.0425, -0.087], [0.0425, 0.018], [0.033, 0.036], [0.0162, 0.045], [0.0162, 0.066]], [0.36, 0.62, 0.4]), ...ribs]),
      p('glow', gem(0.0052, 2.6, mixRgb(oil, BASE.bone, 0.55)).translate(0.0315, 0.004, 0.026), 1),
    ],
    pose: POSE,
  };
}

/** A chemist's round flask, blacked with foil against the day; where the foil is torn the oil shines out of it, and it smokes a little at the stopper. */
function phosphorus(): Curio {
  const oil = oilRgb('phosphorus');
  const hot = mixRgb(oil, [1, 0.94, 0.62], 0.55);
  const shell = new THREE.SphereGeometry(0.0535, 22, 16).toNonIndexed(); // the foil: whole round the back, torn open down the front
  const at = shell.getAttribute('position');
  const keep: number[] = [];
  for (let i = 0; i < at.count; i += 3) {
    const [x, y, z] = [0, 1, 2].map((k) => (at.array[i * 3 + k] + at.array[(i + 1) * 3 + k] + at.array[(i + 2) * 3 + k]) / 3);
    const edge = 0.62 + 0.24 * Math.sin(y * 210) + 0.1 * Math.sin(y * 470 + 1);
    if (Math.abs(Math.atan2(x, z)) > edge * (1 - Math.min(1, Math.abs(y + 0.004) / 0.05) ** 2)) keep.push(i, i + 1, i + 2);
  }
  const foil = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'uv'] as const) {
    const a = shell.getAttribute(name);
    foil.setAttribute(name, new THREE.Float32BufferAttribute(keep.flatMap((i) => Array.from({ length: a.itemSize }, (_, k) => a.array[i * a.itemSize + k])), a.itemSize));
  }
  const Y = -0.036;
  return {
    parts: [
      p('liquid', tint(new THREE.SphereGeometry(0.0465, 18, 12), oil).translate(0, Y, 0), 1),
      p('metal', [facets(foil, FOIL, 0.5).translate(0, Y, 0), lathe([[0.018, 0.006], [0.0205, 0.014], [0.0185, 0.04], [0.0195, 0.052]], FOIL, 12), ring(0.0165, 0.0026, STEEL, 14).translate(0, 0.078, 0)], 0.16),
      p('glass', [tint(new THREE.SphereGeometry(0.0512, 20, 14), [0.95, 0.9, 0.7]).translate(0, Y, 0), lathe([[0.0165, 0.006], [0.0145, 0.03], [0.0145, 0.082], [0.018, 0.086]], [0.95, 0.9, 0.7], 12), lathe([[0.009, 0.08], [0.0125, 0.092], [0.0165, 0.098], [0.0165, 0.104], [0.009, 0.108], [0, 0.1085]], [0.9, 0.9, 0.82], 10)]),
      p('cloth', [box(0.03, 0.02, 0.0015, 0.024, 0.036, 0.022, PAPER).rotateY(0.3), box(0.02, 0.0024, 0.002, 0.024, 0.04, 0.0228, INK).rotateY(0.3), box(0.016, 0.0024, 0.002, 0.024, 0.034, 0.0228, WAX).rotateY(0.3), tube([V(0.0, 0.055, 0.0145), V(0.012, 0.05, 0.02), V(0.022, 0.046, 0.021)], 0.0013, ROPE, 4, 8)]),
      p('glow', [gem(0.017, 1.5, hot).translate(0.004, Y - 0.006, 0.012), gem(0.0045, 2.2, hot).translate(-0.017, Y + 0.02, 0.044), gem(0.0034, 2.2, hot).translate(0.02, Y - 0.022, 0.041), gem(0.0028, 2, hot).translate(-0.004, 0.062, 0)], 1),
    ],
    pose: POSE,
  };
}

/** The cooling engine's brine in a laboratory bottle, thick glass in a cage of steel under a screwed cap; the cold comes through it, and it stands in needles of its own frost. */
function rime(): Curio {
  const oil = oilRgb('rime');
  const pale = mixRgb(oil, [1, 1, 1], 0.55);
  const bars = [0, 1, 2, 3].map((i) => box(0.0066, 0.128, 0.0042, 0, -0.024, 0.0455, STEEL).rotateY((i / 4) * Math.PI * 2 + 0.55));
  const needles = Array.from({ length: 34 }, (_, i) => {
    const a = i * 2.39996;
    const low = i % 3 > 0;
    const y = low ? -0.082 + 0.05 * Math.abs(Math.sin(i * 5.3)) ** 2 : 0.03 + 0.012 * Math.sin(i * 2.1);
    const long = 2.4 + 2.4 * Math.abs(Math.sin(i * 7.9));
    const r = 0.0036 + 0.002 * Math.abs(Math.sin(i * 3.3));
    return facets(gem(r, long, jitter(pale, i, 0.16)), jitter(pale, i, 0.16), 0.24).translate(0, r * long * 0.6, 0).rotateX(low ? 1.05 + 0.5 * Math.sin(i * 1.7) : 2.5).rotateY(a).translate(Math.sin(a) * 0.0445, y, Math.cos(a) * 0.0445);
  });
  const crust = Array.from({ length: 9 }, (_, i) => facets(tint(new THREE.IcosahedronGeometry(0.0135 + 0.005 * Math.sin(i * 2.7), 0), pale), jitter(pale, i, 0.1), 0.18).scale(1, 0.5, 0.42).rotateY(i * 0.7 + 0.2).translate(Math.sin(i * 0.7 + 0.2) * 0.044, 0.026 + 0.008 * Math.sin(i * 1.9), Math.cos(i * 0.7 + 0.2) * 0.044));
  return {
    parts: [
      p('liquid', lathe([[0, -0.082], [0.036, -0.081], [0.0385, -0.074], [0.0385, 0.012], [0, 0.014]], oil, 14), 0.75),
      p('metal', [
        ...bars, ring(0.0455, 0.0044, STEEL, 20).translate(0, -0.086, 0), ring(0.0455, 0.0036, STEEL, 20).translate(0, 0.036, 0), cyl(0.0445, 0.0445, 0.006, scaleRgb(STEEL, 0.75), 16).translate(0, -0.089, 0),
        lathe([[0.02, 0.058], [0.0245, 0.06], [0.0245, 0.078], [0.021, 0.084], [0, 0.0845]], STEEL, 8), box(0.05, 0.007, 0.009, 0, 0.0865, 0, scaleRgb(STEEL, 0.85)), rivet(0.005, SILVER).translate(0.022, 0.0905, 0), rivet(0.005, SILVER).translate(-0.022, 0.0905, 0),
      ], 0.12),
      p('glass', lathe([[0, -0.09], [0.04, -0.089], [0.0425, -0.082], [0.0425, 0.02], [0.034, 0.038], [0.02, 0.046], [0.02, 0.06]], [0.82, 0.93, 1], 14)),
      p('bone', merge([...needles, ...crust]), 0.42),
      p('glow', [gem(0.0052, 2.6, pale).translate(0.03, 0.006, 0.033), gem(0.004, 2.2, pale).translate(-0.036, -0.03, 0.024)], 1),
    ],
    pose: POSE,
  };
}

/** The zoogs' gourd: two lobes of one rind, corded at the waist, a root wound into its neck for a stopper; a moon is cut in its side, and what is within looks out of it. */
function moontree(): Curio {
  const oil = oilRgb('moontree');
  const light = mixRgb(oil, [1, 0.94, 1], 0.4);
  const rind = lathe([[0, -0.092], [0.026, -0.09], [0.045, -0.076], [0.0535, -0.052], [0.05, -0.027], [0.035, -0.008], [0.026, 0.004], [0.0275, 0.018], [0.034, 0.03], [0.0325, 0.046], [0.022, 0.058], [0.0125, 0.066], [0.011, 0.078]], GOURD, 20);
  const pos = rind.getAttribute('position');
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) { // grown, not turned: a lean to it, warts, and the darker streaks down a gourd's side
    const [x, y, z] = [pos.getX(i), pos.getY(i), pos.getZ(i)];
    const a = Math.atan2(x, z);
    const k = 1 + 0.035 * Math.sin(a * 5 + y * 34) + 0.02 * Math.sin(a * 11 - y * 90);
    pos.setXYZ(i, x * k + 0.006 * Math.sin((y + 0.09) * 15), y, z * k);
    const streak = 0.5 + 0.5 * Math.sin(a * 9 + Math.sin(y * 60) * 0.9);
    col.set(mixRgb(mixRgb(GOURD, [0.2, 0.19, 0.09], streak * 0.75), [0.24, 0.12, 0.26], Math.max(0, y * 9 + 0.12)), i * 3);
  }
  rind.setAttribute('color', new THREE.BufferAttribute(col, 3));
  rind.computeVertexNormals();
  const moon = new THREE.Shape(); // a horned moon, cut through
  moon.absarc(0, 0, 0.0185, 0.55, Math.PI * 2 - 0.55, false);
  moon.absarc(0.0118, 0, 0.0112, Math.PI * 2 - 1.05, 1.05, true);
  const horned = (geo: THREE.BufferGeometry, off: number): THREE.BufferGeometry => {
    const q = geo.getAttribute('position');
    for (let i = 0; i < q.count; i++) { // bent to the lobe it is cut in
      const [x, y] = [q.getX(i), q.getY(i) - 0.05];
      const r = 0.0535 - 9 * (y + 0.05) ** 2 + off;
      const a = x / r;
      q.setXYZ(i, Math.sin(a) * r + 0.0035, y, Math.cos(a) * r);
    }
    geo.computeVertexNormals();
    return geo;
  };
  const root = tube([V(0.002, 0.07, 0), V(-0.004, 0.084, 0.004), V(0.008, 0.096, -0.002), V(0.004, 0.108, 0.006), V(0.016, 0.114, 0.004)], 0.0098, [0.24, 0.17, 0.16], 6, 22, 0.35);
  const beads = [[0.0118, 0.071, 0.008, 1], [0.0225, 0.055, 0.0165, 1.5], [0.031, 0.036, 0.0165, 0.8]].map(([x, y, z, k]) => gem(0.0042 * k, 1.8, light).translate(x, y, z));
  return {
    parts: [
      p('leather', rind),
      p('wood', root),
      p('cloth', [...[0, 0.0055, 0.011].map((y, i) => ring(0.0285, 0.0034, jitter(ROPE, i), 18).translate(0.0045, y - 0.002, 0)), tube([V(0.03, 0.004, 0.008), V(0.045, -0.006, 0.022), V(0.052, -0.024, 0.024), V(0.055, -0.04, 0.02)], 0.0026, ROPE, 5, 14), tube([V(0.03, 0.004, 0.008), V(0.046, 0.006, 0.014), V(0.058, -0.006, 0.012)], 0.0024, ROPE, 5, 10)]),
      p('metal', horned(tint(new THREE.ShapeGeometry(moon, 18).scale(1.22, 1.22, 1), BLACK).toNonIndexed(), 0.0016)),
      p('glow', [horned(tint(new THREE.ShapeGeometry(moon, 18), light).toNonIndexed(), 0.0026), ...beads], 1),
    ],
    pose: { ...POSE, from: 0.1 },
  };
}

export const OIL_CURIOS: Readonly<Record<BladeOilId, () => Curio>> = { leech, aconite, phosphorus, rime, moontree };
