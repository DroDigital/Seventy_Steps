/**
 * The things an ordinary foe may leave (2026-12-28, docs/LOOT.md; data/foeLoot.ts), as they lie on the ground: a corked phial of the
 * Reagent, green and beating; a squat brown bottle of Laudanum behind its druggist's label; lamp oil with a rag in its neck; cartridges
 * rolled apart; a weapon oil in its own kind of bottle (2026-12-29, curioOils.ts); a chemist's paper, thrown shut and burst open on its crystals; the lantern's oils in their six vessels (oilVessels.ts); pale foreign gold, an armlet and coins; a great ruby of the
 * black galleys; a leaf torn out of its book; a star-stone; a splinter of the Shining Trapezohedron, which does not lie but hangs. Larger
 * than life by about a half, and laid larger still (LOOT_SIZE), or they would be lost at the game's resolution. Built once each and shared: a drop in the middle of a fight
 * must cost nothing. What moves them is foeLootPose.ts, by the names they give their parts. Render only.
 */
import * as THREE from 'three';
import { isBladeOil, type BladeOilId } from '../data/bladeOils';
import type { LootId } from '../data/foeLoot';
import { LOOT_SIZE } from '../data/foeLootTuning';
import { isLanternOil, type LanternOilId } from '../data/lanternOils';
import { SALTS, type SaltId } from '../data/salts';
import type { CurioPart } from './curioKit';
import { OIL_GIRTH } from './curioOils';
import { curio } from './curios';
import type { Figure } from './figures';
import { cyl, gem, jitter, lathe, lootSkeleton, merge, named, put, ring, rivet, type LootMat } from './lootKit';
import { bottle, round } from './lootSupplies';
import { box, tint } from './meshKit';
import { oilVessel, type Vessel } from './oilVessels';
import { ANOMALY, BASE, mixRgb, scaleRgb, type Rgb } from './palette';

/** How a thing lies once it is still: its middle's height over the ground, and how it is turned from the way it is built. */
export interface Lie { y: number; x: number; z: number }
/** The parts that scatter (cartridges, coins): where each comes to lie. */
export interface Bit { x: number; y: number; z: number; rx: number; ry: number; rz: number }

const SILVER: Rgb = [0.74, 0.76, 0.8];
const CORK: Rgb = [0.56, 0.42, 0.27];
const PAPER: Rgb = [0.82, 0.74, 0.56];
const INK: Rgb = [0.15, 0.1, 0.08];
const RED: Rgb = [0.55, 0.12, 0.09];
const TWINE: Rgb = [0.5, 0.4, 0.26];
const PALE_GOLD: Rgb = [0.93, 0.8, 0.45]; // "some strange kind of gold" (The Shadow over Innsmouth): paler than ours, with a lustre of its own
const RUBY: Rgb = [0.86, 0.06, 0.13];

const made = new Map<string, THREE.BufferGeometry>();
/** A piece built the first time it is asked for, and shared by every one of its kind after. */
function once(key: string, make: () => THREE.BufferGeometry): THREE.BufferGeometry {
  let geo = made.get(key);
  if (!geo) made.set(key, (geo = make()));
  return geo;
}

/** The figure's one group that tumbles, its middle at the origin, and in it what lies as `lie` says. */
function lying(f: Figure, lie: Lie): THREE.Group {
  f.body.position.y = lie.y;
  f.body.userData.lie = lie;
  const rest = named(f.body, 'loot-lie');
  rest.rotation.set(lie.x, 0, lie.z);
  return rest;
}

const hex = (c: string): Rgb => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255) as unknown as Rgb;

/** A slender phial of the Reagent, 0.3 m from foot to cap: a silver cap and foot, a twist of twine and its tag, the green in it lit from within. */
function reagent(f: Figure): void {
  const at = lying(f, { y: 0.05, x: 0, z: 1.5 }); // on its side, its neck a hair up on the cap
  const green = ANOMALY.green;
  put(f, at, once('reagent:in', () => lathe([[0, -0.128], [0.036, -0.126], [0.039, -0.11], [0.039, 0.055], [0.031, 0.082], [0, 0.084]], mixRgb(green, BASE.bone, 0.18), 12)), 'liquid', 0.8);
  put(f, at, once('reagent:metal', () => merge([
    lathe([[0, -0.15], [0.043, -0.15], [0.048, -0.142], [0.048, -0.122], [0.043, -0.118]], SILVER, 12),
    lathe([[0.026, 0.108], [0.034, 0.11], [0.036, 0.12], [0.036, 0.14], [0.03, 0.15], [0.012, 0.156], [0, 0.157]], SILVER, 12),
    ring(0.044, 0.0035, SILVER, 14).translate(0, 0.05, 0),
  ])), 'metal', 0.3);
  put(f, at, once('reagent:tag', () => merge([
    tint(new THREE.TorusGeometry(0.028, 0.0045, 4, 12).rotateX(Math.PI / 2), TWINE).translate(0, 0.098, 0),
    box(0.05, 0.004, 0.075, -0.052, 0.094, 0.05, PAPER), box(0.03, 0.006, 0.006, -0.052, 0.094, 0.035, INK), box(0.036, 0.006, 0.006, -0.052, 0.094, 0.052, INK), box(0.012, 0.006, 0.012, -0.052, 0.094, 0.072, RED),
  ])), 'cloth', 0.1);
  put(f, at, once('reagent:glass', () => lathe([[0, -0.14], [0.044, -0.138], [0.047, -0.12], [0.047, 0.058], [0.036, 0.088], [0.026, 0.1], [0.026, 0.112]], [0.72, 0.84, 0.76], 12)), 'glass');
  const core = named(at, 'loot-heart', -0.03);
  put(f, core, once('reagent:core', () => gem(0.021, 3.4, mixRgb(green, BASE.bone, 0.5))), 'glow');
  for (let i = 0; i < 3; i++) put(f, named(at, `loot-bead-${i}`, 0, -0.016), once('reagent:bead', () => rivet(0.007, mixRgb(green, BASE.bone, 0.65))), 'glow');
}

/** A druggist's bottle: squat, brown, its tincture dark red behind a label with a black band and a death's head no larger than a thumb. */
function laudanum(f: Figure): void {
  const at = lying(f, { y: 0.072, x: -1.15, z: -1.52 }); // on its side, its label uppermost
  put(f, at, once('laudanum:in', () => lathe([[0, -0.108], [0.06, -0.106], [0.063, -0.095], [0.063, 0.02], [0.05, 0.034], [0, 0.036]], [0.72, 0.2, 0.09], 12)), 'liquid', 0.62);
  put(f, at, once('laudanum:dry', () => {
    const label = (r: number, h: number, y: number, c: Rgb, half = 1.15): THREE.BufferGeometry => tint(new THREE.CylinderGeometry(r, r, h, 12, 1, true, -half, half * 2), c).translate(0, y, 0);
    const skull = [box(0.026, 0.024, 0.004, 0, 0.004, 0.0735, INK), box(0.016, 0.012, 0.004, 0, -0.013, 0.0735, INK), box(0.006, 0.006, 0.005, -0.006, 0.004, 0.0745, PAPER), box(0.006, 0.006, 0.005, 0.006, 0.004, 0.0745, PAPER)];
    return merge([label(0.0715, 0.105, -0.032, PAPER), label(0.0722, 0.014, 0.012, RED), label(0.0722, 0.016, -0.074, INK), ...skull.map((g) => g.translate(0, -0.032, 0)), cyl(0.024, 0.02, 0.04, CORK, 9).translate(0, 0.128, 0)]);
  }), 'cloth', 0.14);
  put(f, at, once('laudanum:glass', () => lathe([[0, -0.118], [0.066, -0.116], [0.07, -0.104], [0.07, 0.026], [0.056, 0.05], [0.03, 0.068], [0.026, 0.078], [0.026, 0.108], [0.033, 0.11], [0.033, 0.122], [0.022, 0.124]], [0.62, 0.42, 0.28], 12)), 'glass');
  put(f, named(at, 'loot-gleam', 0.045, 0.036, 0.05), once('gleam', gleam), 'glow');
}

/** A star of light a finger wide, for a catch on glass or a cut stone. */
const gleam = (): THREE.BufferGeometry => merge([gem(0.016, 2.8, [1, 0.95, 0.85]), gem(0.012, 2.4, [1, 0.95, 0.85]).rotateZ(Math.PI / 2)]);

/** A bottle of lamp oil with a rag knotted in its neck, ready for a match. */
function oil(f: Figure): void {
  const at = lying(f, { y: 0.072, x: 0, z: 1.46 });
  const pieces = (key: 'oil' | 'dry' | 'glass'): THREE.BufferGeometry => once(`oil:${key}`, () => {
    const b = bottle(0.118, false);
    const geo = key === 'dry' ? merge(b.dry) : b[key];
    return geo.translate(0, -0.11, 0).scale(1.42, 1.42, 1.42);
  });
  put(f, at, pieces('oil'), 'liquid', 0.7);
  put(f, at, pieces('dry'), 'cloth', 0.12);
  put(f, at, pieces('glass'), 'glass');
  put(f, named(at, 'loot-gleam', 0.05, 0.03, 0.055), once('gleam', gleam), 'glow');
}

/** How much larger than the hand's an oil's vessel lies on the ground, and how brightly each of its parts shows by itself. */
const VESSEL = { size: 1.42, shows: { liquid: 0.75, cloth: 0.14, metal: 0.24, stone: 0.12, smooth: 0.12, glass: 0.12, glow: 1, wood: 0 } satisfies Record<LootMat, number> };
const vessels = new Map<LanternOilId, Vessel & { y: number }>();

/** How high a vessel's middle comes to lie, turned on its side: with its lowest edge on the ground. */
function restingHeight(v: Vessel): number {
  const turn = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(v.lie.x, 0, v.lie.z));
  const at = new THREE.Vector3();
  let low = 0;
  for (const geo of Object.values(v.parts)) {
    const pos = geo.getAttribute('position');
    for (let i = 0; i < pos.count; i++) low = Math.min(low, at.set(pos.getX(i), pos.getY(i) - v.high / 2, pos.getZ(i)).applyMatrix4(turn).y);
  }
  return -low;
}

/** One of the lantern's oils, laid on its side in what it comes in. */
function lanternOil(f: Figure, id: LanternOilId): void {
  let v = vessels.get(id);
  if (!v) {
    const made = oilVessel(id);
    vessels.set(id, (v = { ...made, y: restingHeight(made) }));
  }
  const at = lying(f, { y: v.y * VESSEL.size, x: v.lie.x, z: v.lie.z });
  const [mid, size] = [v.high / 2, VESSEL.size];
  for (const mat of ['liquid', 'cloth', 'metal', 'glow', 'glass'] as const) {
    const geo = v.parts[mat];
    if (geo) put(f, at, once(`${id}:${mat}`, () => geo.translate(0, -mid, 0).scale(size, size, size)), mat, VESSEL.shows[mat]);
  }
  put(f, named(at, 'loot-gleam', 0.03, v.lie.r * size * 0.7, v.lie.r * size * 0.7), once('gleam', gleam), 'glow');
}

/** Where up to five cartridges roll to, the first ones nearest the middle. */
const ROLLED: readonly Bit[] = [[0, 0, 0.35], [-0.2, -0.09, 1.7], [0.17, -0.13, -0.75], [-0.12, 0.16, 2.6], [0.17, 0.13, 1.15]].map(([x, z, ry]) => ({ x, y: 0.031, z, rx: 0, ry, rz: Math.PI / 2 }));

function rounds(f: Figure, n: number): void {
  const [brass, lead] = [0, 1].map((k) => once(`rounds:${k}`, () => round()[k].translate(0, -0.09, 0).scale(1.08, 1.08, 1.08)));
  ROLLED.slice(0, Math.max(1, n)).forEach((b, i) => {
    const o = bit(f, i, b);
    put(f, o, brass, 'metal', 0.34);
    put(f, o, lead, 'metal', 0.14);
  });
}

/** One part that scatters: named, and laid where it will lie. */
function bit(f: Figure, i: number, b: Bit): THREE.Group {
  const o = named(f.body, `loot-bit-${i}`, b.y, b.x, b.z);
  o.rotation.set(b.rx, b.ry, b.rz, 'YXZ');
  o.userData.bit = b;
  return o;
}

type Lent = 'star_stone' | 'shard' | SaltId | BladeOilId;
const OILS = 1.5;
/** How much larger than the menus' each curio lies on the ground, and how it is laid. */
const LENT: Readonly<Record<Lent, readonly [size: number, lay: (g: THREE.BufferGeometry) => THREE.BufferGeometry]>> = {
  star_stone: [1.75, (g) => g.rotateX(-Math.PI / 2)], // on its back
  shard: [1.85, (g) => g],
  copper: [1.7, (g) => g.translate(0, 0.004, 0)], verdigris: [1.7, (g) => g.translate(0, 0.004, 0)], potash: [1.7, (g) => g.translate(0, 0.004, 0)],
  leech: [OILS, (g) => g], aconite: [OILS, (g) => g], phosphorus: [OILS, (g) => g], rime: [OILS, (g) => g], moontree: [OILS, (g) => g],
};
const lent = new Map<Lent, readonly CurioPart[]>();
const MAT_OF: Partial<Record<CurioPart['matter'], LootMat>> = { bone: 'stone', leather: 'cloth' };

function lentParts(id: Lent): readonly CurioPart[] {
  const [size, lay] = LENT[id];
  let parts = lent.get(id);
  if (!parts) lent.set(id, (parts = curio(id).parts.map((p) => ({ ...p, geo: lay(p.geo.scale(size, size, size)) }))));
  return parts;
}
const curioMatter = (id: Lent): CurioPart['matter'][] => lentParts(id).map((p) => p.matter);

/** Parts of a curio (curios.ts) in the ground's materials, with `light` of their own where they are not all light. */
function fromCurio(f: Figure, at: THREE.Object3D, id: Lent, which: readonly number[], light: number): void {
  const parts = lentParts(id);
  for (const i of which) put(f, at, parts[i].geo, MAT_OF[parts[i].matter] ?? (parts[i].matter as LootMat), parts[i].matter === 'glow' ? 1 : light);
}

/** The chemist's paper: shut in the air, a flat packet tied with thread, and burst open on its crystals as it lands (foeLootPose.ts turns the one into the other). */
function salt(f: Figure, id: SaltId): void {
  f.body.position.y = 0;
  const crystal = hex(SALTS[id].crystal);
  const shut = named(f.body, 'loot-shut', 0.05);
  put(f, shut, once(`${id}:shut`, () => merge([
    box(0.17, 0.045, 0.13, 0, 0, 0, PAPER), box(0.172, 0.02, 0.05, 0, 0.018, 0.02, scaleRgb(PAPER, 0.86)), box(0.06, 0.048, 0.05, 0.03, 0.001, -0.02, mixRgb(PAPER, crystal, 0.7)),
    box(0.176, 0.05, 0.008, 0, 0, 0.012, TWINE), box(0.008, 0.05, 0.136, -0.02, 0, 0, TWINE), gem(0.013, 1, TWINE).translate(-0.02, 0.028, 0.012),
  ])), 'cloth', 0.2);
  const open = named(f.body, 'loot-open');
  fromCurio(f, open, id, [0], 0.3);
  fromCurio(f, open, id, [1], 0.95);
  put(f, named(open, 'loot-gleam', 0.11, 0.02, 0.01), once('gleam', gleam), 'glow');
}

/** A weapon oil's bottle, on its side; what is in it shines a little by itself, or it would be one more dark bottle in the grass. */
const OIL_LIE: Readonly<Record<BladeOilId, readonly [x: number, z: number]>> = { leech: [-1.05, 1.5], aconite: [-1.2, -1.5], phosphorus: [-0.95, 1.36], rime: [0.3, 1.5], moontree: [-1.1, 1.42] };
function weaponOil(f: Figure, id: BladeOilId): void {
  const [x, z] = OIL_LIE[id];
  const at = lying(f, { y: OIL_GIRTH[id] * OILS, x, z });
  const matter = curioMatter(id);
  matter.forEach((m, i) => m !== 'glow' && fromCurio(f, at, id, [i], m === 'liquid' ? 0.85 : m === 'bone' ? 0.6 : m === 'glass' ? 0.12 : 0.16));
  fromCurio(f, at, id, matter.flatMap((m, i) => (m === 'glow' ? [i] : [])), 1);
  put(f, named(at, 'loot-gleam', 0.045, OIL_GIRTH[id] * 0.7, OIL_GIRTH[id]), once('gleam', gleam), 'glow');
}

/** Pale gold of no country's: an armlet worked in waves, one side of it broken off to a spike, and five coins that rolled from it. */
function gold(f: Figure): void {
  const lies: readonly Bit[] = [
    { x: 0, y: 0.05, z: 0, rx: 0.38, ry: 0.5, rz: 0.1 },
    ...[[0.15, 0.05, 0.02], [-0.15, 0.07, -0.05], [0.06, 0.17, 0.3], [-0.09, -0.15, 0.02], [0.13, -0.11, -0.35]].map(([x, z, rx], i) => ({ x, y: 0.012 + Math.abs(rx) * 0.07, z, rx, ry: i * 1.9, rz: 0 })),
  ];
  const coin = (i: number): THREE.BufferGeometry => once(`gold:coin:${i % 3}`, () => {
    const k = 0.95 + 0.12 * (i % 3);
    const c = jitter(PALE_GOLD, i, 0.1);
    return merge([cyl(0.05 * k, 0.05 * k, 0.012, c, 12), ring(0.046 * k, 0.005, jitter(PALE_GOLD, i + 5, 0.1), 14).translate(0, 0.005, 0), gem(0.02, 0.4, scaleRgb(PALE_GOLD, 0.62)).translate(0, 0.006, 0)]);
  });
  const armlet = once('gold:armlet', () => {
    const R = 0.088;
    const parts = [ring(R, 0.02, PALE_GOLD, 18).scale(1, 1.5, 0.86), ring(R, 0.0075, scaleRgb(PALE_GOLD, 1.12), 22).scale(1, 1, 0.86).translate(0, 0.031, 0), ring(R, 0.0075, scaleRgb(PALE_GOLD, 1.12), 22).scale(1, 1, 0.86).translate(0, -0.031, 0)];
    for (let i = 0; i < 9; i++) { // the waves of its work, which are something's scales as well
      const a = (i / 9) * Math.PI * 2;
      parts.push(gem(0.02, 1.5, scaleRgb(PALE_GOLD, i % 2 ? 0.7 : 0.86)).rotateZ(0.5).rotateY(-a).translate(Math.cos(a) * (R + 0.017), 0, Math.sin(a) * (R + 0.017) * 0.86));
    }
    return merge(parts);
  });
  lies.forEach((b, i) => put(f, bit(f, i, b), i === 0 ? armlet : coin(i), 'metal', 0.55));
  put(f, named(f.body, 'loot-gleam', 0.13, 0.05, 0.04), once('gleam', gleam), 'glow');
}

/** A great ruby, cut like nothing a jeweller here would cut: a table, a crown of eight, a deep point, a coal in its heart. */
function ruby(f: Figure): void {
  const at = lying(f, { y: 0.082, x: 0.5, z: 0.62 });
  put(f, at, once('ruby:cut', () => {
    const g = new THREE.LatheGeometry([[0.0001, -0.105], [0.062, -0.03], [0.1, 0.018], [0.094, 0.032], [0.058, 0.066], [0.0001, 0.068]].map(([r, y]) => new THREE.Vector2(r, y)), 8).toNonIndexed();
    g.computeVertexNormals();
    const n = g.getAttribute('position').count;
    const col = new Float32Array(n * 3);
    for (let i = 0; i < n; i += 3) for (let j = 0; j < 3; j++) col.set(jitter(RUBY, i / 3 + 2, 0.42), (i + j) * 3); // each facet its own shade
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return g;
  }), 'metal', 0.42);
  put(f, named(at, 'loot-heart', 0.02), once('ruby:heart', () => merge([tint(new THREE.CylinderGeometry(0.036, 0.05, 0.004, 8), [1, 0.42, 0.4]).translate(0, 0.05, 0), gem(0.02, 1.2, [1, 0.5, 0.45]).translate(0, 0.045, 0)])), 'glow', 0.9);
  put(f, named(at, 'loot-gleam', 0.085, 0.045, 0.02), once('gleam', gleam), 'glow');
}

/** One leaf, torn down its inner edge: two halves that work on the crease it was folded along, written close, a figure drawn in the margin that is not quite ink. */
function leaf(f: Figure): void {
  f.body.position.y = 0.016;
  const [W, H] = [0.15, 0.42]; // half the leaf's breadth, and its height
  const half = (s: 1 | -1): { sheet: THREE.BufferGeometry; marks: THREE.BufferGeometry } => {
    const curl = (x: number, z: number): number => 0.05 * (x / W) ** 2 * (0.5 + 0.5 * Math.sin(z * 9 + s)) + 0.03 * (z / (H / 2)) ** 4;
    const sheet = new THREE.PlaneGeometry(W, H, 6, 12).rotateX(-Math.PI / 2).translate((s * W) / 2, 0, 0);
    const p = sheet.getAttribute('position');
    const col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      let [x, z] = [p.getX(i), p.getZ(i)];
      if (s < 0 && x < -W + 0.001) x += 0.014 + 0.022 * Math.abs(Math.sin(z * 61) + 0.5 * Math.sin(z * 143 + 1)); // torn out of its book
      p.setXYZ(i, x, curl(Math.abs(x), z), z);
      const burnt = Math.max(0, Math.abs(z) / (H / 2) - 0.72) + Math.max(0, Math.abs(x) / W - 0.7) * 0.8;
      col.set(mixRgb([0.88, 0.8, 0.62], [0.4, 0.26, 0.14], Math.min(1, burnt * 1.5)), i * 3);
    }
    sheet.setAttribute('color', new THREE.BufferAttribute(col, 3));
    sheet.computeVertexNormals();
    const back = sheet.clone().translate(0, -0.0015, 0); // seen from below as it comes down
    back.setIndex([...sheet.getIndex()!.array].reverse());
    back.computeVertexNormals();
    const word = (x: number, z: number, w: number): THREE.BufferGeometry => box(w, 0.002, 0.0045, x, curl(Math.abs(x), z) + 0.004, z, mixRgb([0.34, 0.23, 0.14], [0.56, 0.42, 0.27], 0.5 + 0.5 * Math.sin(x * 70 + z * 31)));
    const marks: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 15; i++) { // a close hand, its words of every length
      const z = -H / 2 + 0.042 + i * 0.0245;
      if (s > 0 && i > 3 && i < 11) continue; // the drawing stands there
      for (let x = 0.02, k = 0; x < W * 0.84; k++) {
        const w = 0.012 + 0.02 * Math.abs(Math.sin(i * 7.3 + k * 2.9 + s));
        marks.push(word(s * (x + w / 2), z, w));
        x += w + 0.0065;
      }
    }
    return { sheet: merge([sheet, back]), marks: merge(marks) };
  };
  for (const s of [-1, 1] as const) {
    const o = named(f.body, s < 0 ? 'loot-half-0' : 'loot-half-1');
    put(f, o, once(`leaf:${s}`, () => half(s).sheet), 'cloth', 0.5);
    put(f, o, once(`leaf:${s}:ink`, () => half(s).marks), 'cloth');
    if (s > 0) put(f, named(o, 'loot-figure', 0.012, W * 0.5, 0.004), once('leaf:figure', () => merge([
      ring(0.05, 0.0045, [0.5, 1, 0.62], 16), ...[0, 1, 2, 3, 4].map((i) => box(0.0065, 0.003, 0.09, 0, 0, 0, [0.5, 1, 0.62]).translate(0.02, 0, 0).rotateY((i / 5) * Math.PI * 2)),
    ])), 'glow', 0.8);
  }
}

function starStone(f: Figure): void {
  const at = lying(f, { y: 0.06, x: 0.2, z: -0.12 });
  fromCurio(f, at, 'star_stone', [0], 0.72);
  fromCurio(f, named(at, 'loot-dots'), 'star_stone', [1], 1);
}

/** The height a shard hangs at, over the ground (of the model: LOOT_SIZE times that in the world). */
export const SHARD_HANGS = 0.42;
function shard(f: Figure): void {
  f.body.position.y = 0;
  fromCurio(f, named(f.body, 'loot-stone', SHARD_HANGS), 'shard', [0, 1], 0.34);
  fromCurio(f, named(f.body, 'loot-chips', SHARD_HANGS), 'shard', [2], 1);
}

/** A thing a foe has left, `n` of it where that shows (the cartridges). */
export function foeLootFigure(id: LootId, n = 3): Figure {
  const f = lootSkeleton();
  f.root.userData.foeLoot = id;
  f.root.scale.setScalar(LOOT_SIZE);
  if (id === 'reagent') reagent(f);
  else if (id === 'laudanum') laudanum(f);
  else if (id === 'oil') oil(f);
  else if (id === 'rounds') rounds(f, Math.min(ROLLED.length, n));
  else if (id === 'gold') gold(f);
  else if (id === 'ruby') ruby(f);
  else if (id === 'leaf') leaf(f);
  else if (id === 'star_stone') starStone(f);
  else if (id === 'shard') shard(f);
  else if (isBladeOil(id)) weaponOil(f, id);
  else if (isLanternOil(id)) lanternOil(f, id);
  else salt(f, id);
  return f;
}
