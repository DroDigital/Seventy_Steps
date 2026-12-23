/**
 * Round 116, what stands above the ground's cover, knee to head high, where the realm's climate lets it grow (data/foliage.ts): a shrub's
 * leafy lumps, a sapling's thin stem and crown, a young fir's tiers, a bed of ferns, a bed of cattails, a dry thorn scrub, a dead brush,
 * a fungus stalk and its cap, a stalk hung with spore pods, standing kelp. Low-poly, in the realm's own colours (its trees' bark, leaves
 * and needles: data/propLooks.ts; its litter's: data/coverKinds.ts), blown by the wind as the grass is and parted by a body going through
 * it (shaders/world.ts SWAY). Into the cover's builders, so no draw call is added. Render only, seeded by the chunk's own stream.
 */

import type { Rng } from '../core/rng';
import { PIECE_COLORS } from '../data/coverKinds';
import type { Under } from '../data/foliage';
import { lookOf, type PropLook } from '../data/propLooks';
import { GAIN, shade, type Builder } from './coverBuilder';
import { COLORS } from './groundCover';
import { blades, clump, fernAt, strap, toadstool, toadstools, turned, vary } from './plantForms';
import { floraFor, floraGeometry, FLORA_LEAF_GAIN } from './floraKit';
import { paletteOf } from './floraColours';

type Rgb = readonly [number, number, number];
type V = readonly [number, number, number];
const pick = (cs: readonly Rgb[], rng: Rng, k = 1): Rgb => shade(cs[Math.floor(rng() * cs.length)], GAIN * k);

/** A leafy lump: twelve faces about (x, y, z), its ring of six a little ragged, wound outward, its top blown `sway` metres. */
function lump(b: Builder, rng: Rng, x: number, y: number, z: number, r: number, h: number, c: Rgb, sway: number): void {
  const a = rng() * Math.PI;
  const ring: V[] = [0, 1, 2, 3, 4, 5].map((k) => [x + Math.cos(a + (k * Math.PI) / 3) * r * (0.8 + 0.35 * rng()), y + (rng() - 0.5) * h * 0.25, z + Math.sin(a + (k * Math.PI) / 3) * r * (0.8 + 0.35 * rng())]);
  const [top, foot]: V[] = [[x + (rng() - 0.5) * r * 0.3, y + h * 0.6, z + (rng() - 0.5) * r * 0.3], [x, y - h * 0.4, z]];
  const [lit, dark] = [shade(c, 1.08), shade(c, 0.62)];
  for (let k = 0; k < 6; k++) {
    b.face(top, ring[(k + 1) % 6], ring[k], lit, c, c, [sway, sway * 0.7, sway * 0.7]);
    b.face(foot, ring[k], ring[(k + 1) % 6], dark, c, c, [sway * 0.4, sway * 0.7, sway * 0.7]);
  }
}

/** A thin three-sided stem from (x, y, z) up `h`, leaning to (lx, lz) at its top. */
function stem(b: Builder, x: number, y: number, z: number, h: number, r: number, lx: number, lz: number, c: Rgb, sway: number): void {
  const foot: V[] = [0, 1, 2].map((k) => [x + Math.cos(k * 2.094) * r, y - 0.05, z + Math.sin(k * 2.094) * r]);
  const tip: V[] = [0, 1, 2].map((k) => [x + lx + Math.cos(k * 2.094) * r * 0.45, y + h, z + lz + Math.sin(k * 2.094) * r * 0.45]);
  for (let k = 0; k < 3; k++) {
    const n = (k + 1) % 3;
    b.face(foot[k], tip[n], foot[n], shade(c, 0.7), c, shade(c, 0.7), [0, sway, 0]);
    b.face(foot[k], tip[k], tip[n], shade(c, 0.7), c, c, [0, sway, sway]);
  }
}

/**
 * Round 125: a plant of the library (render/floraKit.ts) laid into the cover at (x, y, z), `h` tall (and `w` across its crown's half,
 * for a bush), turned its own way, in its realm's colours; false if the library is not read (the old lumps are drawn instead).
 */
function plant(b: Builder, rng: Rng, kind: string, form: string, x: number, y: number, z: number, h: number, w: number | null, look: PropLook): boolean {
  const m = floraFor(kind, form, Math.floor(rng() * 1e6));
  if (!m) return false;
  const sy = h / m.info.h;
  const sx = w === null ? sy * (0.85 + 0.3 * rng()) : w / Math.max(m.info.crown[3], m.info.crown[5], 0.1);
  const g = floraGeometry(m, { sy, sx, trunk: 1, fork: 0, turn: rng() * Math.PI * 2, height: h }, paletteOf(look, form, Math.floor(rng() * 4)), rng(), 0.85 + 0.25 * rng(), !!look.snow, FLORA_LEAF_GAIN);
  if (g.wood) b.merge(g.wood, x, y - 0.05, z, false);
  if (g.foliage) b.merge(g.foliage, x, y - 0.05, z, true);
  g.wood?.dispose();
  g.foliage?.dispose();
  return true;
}

function shrub(b: Builder, rng: Rng, x: number, y: number, z: number, look: PropLook): void {
  if (plant(b, rng, 'bush', 'round', x, y, z, 0.7 + 0.5 * rng(), 0.45 + 0.35 * rng(), look)) return;
  const n = 3 + Math.floor(rng() * 3);
  for (let i = 0; i < n; i++) {
    const [ox, oz] = [(rng() - 0.5) * 0.7, (rng() - 0.5) * 0.7];
    const r = 0.22 + 0.22 * rng();
    const hy = 0.25 + 0.55 * rng();
    lump(b, rng, x + ox, y + hy, z + oz, r, r * 1.6, pick(look.leaves, rng, 0.85), 0.03 + 0.04 * hy);
  }
}

function sapling(b: Builder, rng: Rng, x: number, y: number, z: number, look: PropLook): void {
  const h = 1.6 + 1.3 * rng();
  if (plant(b, rng, 'under', 'sapling', x, y, z, h, null, look)) return;
  const [lx, lz] = [(rng() - 0.5) * 0.3, (rng() - 0.5) * 0.3];
  stem(b, x, y, z, h, 0.035 + 0.02 * rng(), lx, lz, shade(look.bark, GAIN * 0.9), 0.08);
  for (let i = 0; i < 3 + Math.floor(rng() * 2); i++) { // a crown of several small clusters, not one ball
    const r = 0.2 + 0.18 * rng();
    lump(b, rng, x + lx + (rng() - 0.5) * 0.55, y + h * (0.68 + 0.3 * rng()), z + lz + (rng() - 0.5) * 0.55, r, r * 1.4, pick(look.leaves, rng), 0.1);
  }
}

function fir(b: Builder, rng: Rng, x: number, y: number, z: number, look: PropLook): void {
  const h = 1.1 + 1.4 * rng();
  if (plant(b, rng, 'under', 'fir', x, y, z, h, null, look)) return;
  stem(b, x, y, z, h * 0.35, 0.04, 0, 0, shade(look.bark, GAIN * 0.8), 0.01);
  const c = shade(look.needles, GAIN * (0.9 + 0.2 * rng()));
  for (let t = 0; t < 3; t++) { // tiers, each a five-sided skirt narrowing up
    const [base, top] = [y + h * (0.2 + t * 0.24), y + h * (0.55 + t * 0.2)];
    const r = (0.6 - t * 0.16) * (h / 2);
    const a = rng();
    const ring: V[] = [0, 1, 2, 3, 4].map((k) => [x + Math.cos(a + k * 1.257) * r, base, z + Math.sin(a + k * 1.257) * r]);
    const tip: V = [x, top, z];
    for (let k = 0; k < 5; k++) b.face(tip, ring[(k + 1) % 5], ring[k], shade(c, 1.1), shade(c, 0.75), shade(c, 0.75), [0.05 * (t + 1), 0.03 * (t + 1), 0.03 * (t + 1)]);
  }
}

function ferns(b: Builder, rng: Rng, x: number, y: number, z: number): void {
  for (let i = 0; i < 3 + Math.floor(rng() * 3); i++) fernAt(b, rng, x + (rng() - 0.5) * 1.2, y, z + (rng() - 0.5) * 1.2, pick(COLORS.fern, rng, 1.05));
}

function cattails(b: Builder, rng: Rng, x: number, y: number, z: number): void {
  for (let i = 0; i < 3 + Math.floor(rng() * 3); i++) {
    const [rx, rz, c] = [x + (rng() - 0.5) * 0.9, z + (rng() - 0.5) * 0.9, pick(COLORS.reed, rng)];
    clump(b, rng, rx, y, rz, 1.1 + 0.6 * rng(), 0.6, c, 'reeds', 2, 0.2); // round 125: the atlas's reeds and their heads
    blades(b, rng, rx, y, rz, 4, 1.15, 0.036, 0.16, c);
  }
  for (let i = 0; i < 2 + Math.floor(rng() * 3); i++) { // and a few standing clear, a brown head on each, its spike above it
    const [rx, rz, h] = [x + (rng() - 0.5) * 0.9, z + (rng() - 0.5) * 0.9, 1.2 + 0.6 * rng()];
    const [lx, lz, sway, phase] = [(rng() - 0.5) * 0.25, (rng() - 0.5) * 0.25, 0.12 * h, rng()];
    turned(b, rx, y, rz, [[0.012, 0], [0.008, h]], 3, 'stem', (t) => shade(pick(COLORS.reed, () => 0), 0.6 + 0.3 * t), { lean: [lx, lz], sway, phase });
    const k = 0.76;
    turned(b, rx + lx * k, y + h * k, rz + lz * k, [[0.004, 0], [0.028, 0.02], [0.03, 0.17], [0, 0.2]], 6, 'stem', (t) => shade([0.42, 0.29, 0.18], GAIN * (0.6 + 0.4 * t)), { sway: sway * k, phase, rigid: true });
  }
}

function scrub(b: Builder, rng: Rng, x: number, y: number, z: number, look: PropLook): void {
  if (plant(b, rng, 'bush', 'scrub', x, y, z, 0.5 + 0.35 * rng(), 0.35 + 0.25 * rng(), look)) return;
  const c = shade(look.bark, GAIN);
  for (let i = 0; i < 10; i++) {
    const a = rng() * Math.PI * 2;
    const len = 0.35 + 0.4 * rng();
    b.tri([x - 0.015, y, z], [x + 0.015, y, z], [x + Math.sin(a) * len * 0.6, y + len, z + Math.cos(a) * len * 0.6], shade(c, 0.6), shade(c, 0.6), c, [0, 0, 0.04]);
  }
  for (let i = 0; i < 2; i++) lump(b, rng, x + (rng() - 0.5) * 0.4, y + 0.3, z + (rng() - 0.5) * 0.4, 0.16, 0.22, shade(look.needles, GAIN * 0.9), 0.02);
}

function brush(b: Builder, rng: Rng, x: number, y: number, z: number, look: PropLook): void {
  const c = shade(look.bark, GAIN * 1.1);
  clump(b, rng, x, y, z, 0.7 + 0.6 * rng(), 0.8 + 0.4 * rng(), c, 'bare', 4, 0.5); // round 125: the atlas's bare twigs, a dead brush's lace
  const phase = rng();
  for (let i = 0, n = 5 + Math.floor(rng() * 4); i < n; i++) { // its limbs, crooked, each breaking into twigs
    const [a, len] = [(i / n) * Math.PI * 2 + rng(), 0.6 + 0.6 * rng()];
    const [s, co] = [Math.sin(a), Math.cos(a)];
    const at = (t: number): V => [x + s * len * 0.55 * t + (t % 1 ? (rng() - 0.5) * 0.1 : 0), y - 0.03 + len * t * (1.1 - 0.25 * t), z + co * len * 0.55 * t + (t % 1 ? (rng() - 0.5) * 0.1 : 0)];
    const pts = [0, 0.35, 0.7, 1].map(at);
    strap(b, pts, (t) => 0.014 * (1 - 0.7 * t), (t) => shade(c, 0.55 + 0.4 * t), { sway: 0.05, phase: phase + i * 0.1, cell: 'solid' });
    const h = len * 0.6;
    b.bent(pts[1], [s * h * 0.5, h, co * h * 0.5], [co * h * 0.4, 0, -s * h * 0.4], [s * h * 0.25, -h * 0.15, co * h * 0.25], 'bare', shade(c, 0.6), shade(c, 1.15), 0.06, 0.5, phase + i * 0.1, [0, 1, 0], { mirror: i % 2 === 0 });
  }
}

/** A fungus as tall as a man's waist or his shoulder, a troop of its young about its foot; or a spore stalk, its pods up its length and swelling at its head. */
function stalk(b: Builder, rng: Rng, x: number, y: number, z: number, pods: boolean): void {
  const h = 0.5 + 1.0 * rng();
  const c = pick(pods ? PIECE_COLORS.pod : PIECE_COLORS.cap, rng);
  if (!pods) {
    toadstool(b, rng, x, y, z, h, 0.2 + 0.24 * rng(), shade(c, 1.1), shade(c, 0.85), undefined, 0.03);
    return toadstools(b, rng, x + (rng() - 0.5) * 0.7, y, z + (rng() - 0.5) * 0.7, shade(c, 1.05), shade(c, 0.85), 1.5);
  }
  const [lx, lz, phase, w] = [(rng() - 0.5) * 0.25, (rng() - 0.5) * 0.25, rng(), 0.045 + 0.02 * rng()];
  turned(b, x, y - 0.03, z, [[w * 1.7, 0], [w, h * 0.2], [w * 1.1, h * 0.55], [w * 0.7, h]], 6, 'stem', (t) => shade(c, 0.55 + 0.4 * t), { lean: [lx, lz], sway: 0.04, phase });
  const pod = (t: number, a: number, r: number): void => {
    const [px, pz] = [x + lx * t + Math.cos(a) * (w + r * 0.6) * (t < 1 ? 1 : 0), z + lz * t + Math.sin(a) * (w + r * 0.6) * (t < 1 ? 1 : 0)];
    turned(b, px, y - 0.03 + h * t - r * 0.7, pz, [[r * 0.25, 0], [r * 0.95, r * 0.55], [r, r * 1.15], [r * 0.55, r * 1.75], [0, r * 1.95]], 7, rng() < 0.5 ? 'warty' : 'cap', (q) => shade(vary(rng, c, 0.04), 0.62 + 0.55 * q), { above: true, sway: 0.04 * t, phase, rigid: true });
  };
  pod(1, 0, 0.08 + 0.05 * rng());
  for (let i = 0, n = 4 + Math.floor(rng() * 4); i < n; i++) pod(0.25 + 0.6 * rng(), i * 2.4 + rng(), 0.035 + 0.045 * rng());
}

function kelp(b: Builder, rng: Rng, x: number, y: number, z: number): void {
  for (let i = 0, n = 4 + Math.floor(rng() * 4); i < n; i++) {
    const c = pick(PIECE_COLORS.wrack, rng, 1.15);
    let p: V = [x + (rng() - 0.5) * 0.5, y - 0.03, z + (rng() - 0.5) * 0.5];
    const [w, a, phase] = [0.045 + 0.035 * rng(), rng() * Math.PI * 2, rng()];
    const pts: V[] = [p];
    for (let s = 1, rows = 6, rise = 0.17 + 0.09 * rng(); s <= rows; s++) { // up, wandering, and over at its head
      const over = s / rows;
      p = [p[0] + (rng() - 0.5) * 0.1 + Math.sin(a) * over * over * 0.16, p[1] + rise * (1 - 1.15 * over * over), p[2] + (rng() - 0.5) * 0.1 + Math.cos(a) * over * over * 0.16];
      pts.push(p);
    }
    strap(b, pts, (t) => w * (0.35 + 1.5 * t) * Math.max(0.12, 1 - t ** 3), (t) => shade(c, 0.6 + 0.6 * t), { sway: 0.2, phase, twist: (rng() - 0.5) * 2.2 });
    if (rng() < 0.6) turned(b, pts[3][0], pts[3][1], pts[3][2], [[0.006, 0], [0.024, 0.03], [0, 0.065]], 5, 'cap', () => shade(c, 1.2), { sway: 0.06, phase, rigid: true }); // a bladder that held it up
  }
}

/** One piece of undergrowth of `kind` at (x, y, z), in the region's colours, into `leaf` (all of it bends with the wind). */
export function underAt(kind: Under, region: string, leaf: Builder, rng: Rng, x: number, y: number, z: number): void {
  const look = lookOf(region);
  if (kind === 'shrub') shrub(leaf, rng, x, y, z, look);
  else if (kind === 'sapling') sapling(leaf, rng, x, y, z, look);
  else if (kind === 'fir') fir(leaf, rng, x, y, z, look);
  else if (kind === 'ferns') ferns(leaf, rng, x, y, z);
  else if (kind === 'cattails') cattails(leaf, rng, x, y, z);
  else if (kind === 'scrub') scrub(leaf, rng, x, y, z, look);
  else if (kind === 'brush') brush(leaf, rng, x, y, z, look);
  else if (kind === 'stalk' || kind === 'sporestalk') stalk(leaf, rng, x, y, z, kind === 'sporestalk');
  else kelp(leaf, rng, x, y, z);
}
