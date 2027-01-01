/**
 * What thrusts up out of a floor (2026-12-31): forged nails under rotten boards, coral under the silt, the points of Tsath's blue stone, the stakes the grave-robbers
 * drove. All there is to see of them is the holes they come through, small and dark; stepped on, the floor gives, the points knock against it from below
 * and show their tips, and then they are up, not all at once, with what they broke through; they sink again by fits. Render only.
 */

import * as THREE from 'three';
import { TRAP } from '../../data/tuning';
import { PLATE_LOOK, SPIKE_LOOK } from '../../data/trapLooks';
import { flashLight } from '../flashLights';
import { mixRgb, scaleRgb, type Rgb } from '../palette';
import { giveOf, topOf } from './plates';
import { IRON, METAL, OAK, ROPE, RUST, STONE, WOOD, CLOTH, cord, faceted, flat, join, laid, lightOf, mesh, own, shade, stuff, tube, type Geo, type P3 } from './kit';
import type { MakeTrap, TrapStage } from './made';
import { treadOf } from './tread';
import { bits, dust, drops, often } from './trapFx';
import { tint } from '../meshKit';
import type { WorldMaterialOptions } from '../worldMaterial';

type Stuff = 'metal' | 'wood' | 'stone' | 'cloth' | 'crystal';
interface Point { x: number; z: number; h: number; r: number; seed: number; parts: Partial<Record<Stuff, Geo[]>> }
const DOWN = 0.3; // metres of each that stay under the floor when it is up

const HOLE = (): THREE.ShaderMaterial => {
  const m = stuff('hole', { texture: 'cloth', neutralCloth: true });
  m.polygonOffset = true;
  m.polygonOffsetFactor = -3;
  m.polygonOffsetUnits = -3;
  return m;
};

/** A forged nail, point up: four-sided, a little bent, rusted, its point worn bright. */
function nail(p: Point): void {
  const [bx, bz, turn] = [(own(p.seed) - 0.5) * 0.16, (own(p.seed, 1) - 0.5) * 0.16, own(p.seed, 2) * 6];
  const at: P3[] = [[0, -DOWN, 0], [0, 0, 0], [bx * 0.3, p.h * 0.5, bz * 0.3], [bx, p.h, bz]];
  const old = scaleRgb(mixRgb(RUST, IRON, own(p.seed, 3) * 0.6), 1.7);
  const bloody = own(p.seed, 4) > 0.7;
  const g = tube(at, (t) => p.r * (t < 0.35 ? 1 : 1.06 - ((t - 0.35) / 0.65) ** 1.4 * 1.04), (t) => (t > 0.78 ? [0.95, 0.92, 0.86] : t > 0.6 ? (bloody ? [0.42, 0.1, 0.07] : [0.66, 0.6, 0.54]) : scaleRgb(old, 0.7 + 0.45 * own(Math.floor(t * 14), p.seed))), 4, 14);
  p.parts.metal = [faceted(g.rotateY(turn))];
}

/** A coral that grew to a point, and lesser ones off its sides. */
function coral(p: Point): void {
  const pale: Rgb = [1.15, 1.05, 0.9], deep: Rgb = [0.72, 0.36, 0.34];
  const branch = (from: P3, to: P3, r: number, of: number): Geo => {
    const mid: P3 = [(from[0] + to[0]) / 2 + (own(p.seed, of) - 0.5) * 0.1, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2 + (own(p.seed, of + 1) - 0.5) * 0.1];
    return tube([from, mid, to], (t) => r * (1.02 - t ** 1.6) * (1 + 0.16 * Math.sin(t * 34 + of)), (t) => mixRgb(deep, pale, Math.min(1, t * 1.25 + (own(Math.floor(t * 9), of) - 0.5) * 0.2)), 6, 14);
  };
  const top: P3 = [(own(p.seed) - 0.5) * 0.18, p.h, (own(p.seed, 1) - 0.5) * 0.18];
  const list = [branch([0, -DOWN, 0], top, p.r, 5)];
  const n = 2 + Math.floor(own(p.seed, 9) * 3);
  for (let i = 0; i < n; i++) {
    const [a, up] = [own(p.seed, 20 + i) * 6.28, 0.12 + 0.45 * own(p.seed, 30 + i)];
    const out = 0.07 + 0.09 * own(p.seed, 40 + i);
    list.push(branch([top[0] * up * 0.8, p.h * up, top[2] * up * 0.8], [Math.sin(a) * out + top[0] * up, p.h * (up + 0.28 + 0.15 * own(p.seed, 50 + i)), Math.cos(a) * out + top[2] * up], p.r * 0.55, 60 + i * 7));
  }
  p.parts.stone = list;
}

/** Points of blue stone, three from a root, six-sided. */
function crystal(p: Point): void {
  const shard = (h: number, r: number, tip: number, lean: number, a: number, of: number): Geo => {
    const g = flat(new THREE.CylinderGeometry(r * 0.86, r, h - tip + DOWN, 6, 1).translate(0, (h - tip - DOWN) / 2, 0));
    const cone = flat(new THREE.ConeGeometry(r * 0.86, tip, 6, 1).translate((own(of) - 0.5) * r * 0.5, h - tip / 2, 0));
    const both = join([tint(g, [0.2, 0.36, 0.62]), tint(cone, [0.34, 0.54, 0.8])]);
    shade(both, (_x, y, _z, i) => (0.62 + 0.5 * own(Math.floor(i / 3) + of, 3)) * (0.5 + 0.6 * Math.min(1, Math.max(0, y / h + 0.25))));
    return faceted(laid(both.rotateZ(lean).rotateY(a)));
  };
  const a = own(p.seed) * 6.28;
  p.parts.crystal = [shard(p.h, p.r, p.h * 0.34, (own(p.seed, 1) - 0.5) * 0.2, a, p.seed), shard(p.h * 0.7, p.r * 0.74, p.h * 0.28, 0.27, a + 1.9, p.seed + 1), shard(p.h * 0.52, p.r * 0.6, p.h * 0.22, 0.42, a + 4.1, p.seed + 2)];
}

/** A stake cut with an axe and its point hardened in the fire; here and there a crowbar or a pick's arm among them. */
function stake(p: Point): void {
  const [bx, bz] = [(own(p.seed) - 0.5) * 0.22, (own(p.seed, 1) - 0.5) * 0.22];
  if (own(p.seed, 6) > 0.74) {
    p.parts.metal = [faceted(tube([[0, -DOWN, 0], [0, p.h * 0.4, 0], [bx, p.h, bz]], (t) => 0.024 * (1.02 - t ** 5), (t) => scaleRgb(mixRgb(IRON, RUST, 0.6), t > 0.8 ? 3 : 1.3), 6, 12))];
    return;
  }
  const bark = scaleRgb(mixRgb(OAK, [0.3, 0.25, 0.2], own(p.seed, 2)), 1.5);
  const g = new THREE.CylinderGeometry(p.r * 0.9, p.r, p.h * 0.74 + DOWN, 7, 4).translate(0, (p.h * 0.74 - DOWN) / 2, 0);
  const cone = new THREE.ConeGeometry(p.r * 0.9, p.h * 0.26, 5, 3).translate(0, p.h * 0.87, 0); // five strokes of the axe
  const lean = (q: Geo): Geo => laid(flat(q).rotateZ(-bx).rotateX(bz));
  p.parts.wood = [lean(tint(g, bark)), faceted(shade(lean(tint(cone, [1.02, 0.84, 0.58])), (_x, y) => (y > p.h * 0.95 ? 0.34 : 1)))];
  if (own(p.seed, 7) > 0.6) p.parts.cloth = [cord(Array.from({ length: 13 }, (_, i): P3 => [Math.sin(i * 1.25) * p.r * 1.12, p.h * 0.3 + i * 0.011, Math.cos(i * 1.25) * p.r * 1.12]), 0.012, scaleRgb(ROPE, 0.7), 5)];
}

const MAKE = { nails: nail, coral, crystals: crystal, stakes: stake } as const;
type SpikeForm = keyof typeof MAKE;
/** What the body of each is of, and wears a light of its own on (`SPIKE_LOOK.glow`): the crystals' theirs, the rest just enough to stand out of the dark of a landing. */
const OF: Readonly<Record<SpikeForm, Partial<WorldMaterialOptions>>> = {
  nails: { finish: 'metal' }, coral: { texture: 'hewn', neutralCloth: false, seed: 11, vary: 0.3 }, crystals: { gloss: [0.7, 26, 0.4] }, stakes: { texture: 'wood', neutralCloth: false, seed: 8 },
};

/** Where the points stand: scattered, none near another, the same each time. */
function scatter(form: SpikeForm, seed: number): Point[] {
  const L = SPIKE_LOOK[form];
  const [n, step] = [L.across, (TRAP.spikes.half * 1.72) / (L.across - 1)];
  const out: Point[] = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const k = i * n + j;
    if (own(k, seed) < L.missing) continue;
    const [x, z] = [(i - (n - 1) / 2 + (own(k, seed + 1) - 0.5) * 0.62) * step, (j - (n - 1) / 2 + (own(k, seed + 2) - 0.5) * 0.62) * step];
    if (Math.hypot(x, z) > TRAP.spikes.half * 1.12) continue;
    const mid = 1 - Math.hypot(x, z) / (TRAP.spikes.half * 1.5); // taller toward the middle
    out.push({ x, z, h: L.tall[0] + (L.tall[1] - L.tall[0]) * (0.35 * mid + 0.65 * own(k, seed + 3)), r: L.thick * (0.8 + 0.45 * own(k, seed + 4)), seed: seed % 9973 + k * 13, parts: {} });
  }
  return out;
}

/** The hole a point comes through, at height `y`: before anyone has trodden there, no more than a prick or the hairline about a stopper of the same stone; once it has struck, torn open, the floor's own edge broken pale about it. */
function hole(p: Point, y: number, r: number, form: SpikeForm, s: TrapStage, torn: boolean): Geo {
  const n = form === 'nails' ? 5 : 7;
  const rug = s.rug;
  const at: number[] = [], col: number[] = [];
  const rim = (i: number, k: number): P3 => { const a = ((i % n) / n) * Math.PI * 2 + p.seed; const q = r * k * (0.75 + 0.5 * own(p.seed, 70 + (i % n))); return [p.x + Math.cos(a) * q, y, p.z - Math.sin(a) * q]; };
  const dark: Rgb = torn ? [0.012, 0.011, 0.012] : rug ? [0.1, 0.02, 0.02] : scaleRgb(s.dust, form === 'crystals' ? 0.5 : 0.16);
  const edge = scaleRgb(rug ? [0.24, 0.05, 0.045] : s.dust, 0.5);
  const quad = (a: P3, b: P3, c: P3, d: P3, k: Rgb): void => { at.push(...a, ...c, ...b, ...b, ...c, ...d); for (let i = 0; i < 6; i++) col.push(...k); };
  for (let i = 0; i < n; i++) {
    if (!torn && form === 'crystals') { // only the line about it
      if (own(p.seed, 80 + i) > 0.34) quad(rim(i, 1.5), rim(i + 1, 1.5), rim(i, 1.66), rim(i + 1, 1.66), scaleRgb(dark, 0.8 + 0.5 * own(p.seed, 90 + i)));
      continue;
    }
    const k = torn ? 1 : 0.42;
    at.push(p.x, y, p.z, ...rim(i, k), ...rim(i + 1, k));
    for (let j = 0; j < 3; j++) col.push(...dark);
    if (torn) quad(rim(i, 1), rim(i + 1, 1), rim(i, 1.4), rim(i + 1, 1.4), edge);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(at.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((at.length / 3) * 2), 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}

const GROUPS = 5; // so many bodies of them, each with a time of its own
const ease = (t: number): number => 1 - (1 - t) ** 3;

export const makeSpikes: MakeTrap = (l, s) => {
  const form = l.p.form as SpikeForm;
  const L = SPIKE_LOOK[form];
  const { bed, at } = l.p;
  const root = new THREE.Group();
  const points = scatter(form, s.seed);
  for (const p of points) MAKE[form](p);
  const glow = lightOf(L.glow, OF[form]);
  const stuffOf: Readonly<Record<Stuff, () => THREE.Material>> = { metal: form === 'nails' ? () => glow : METAL, wood: form === 'stakes' ? () => glow : WOOD, stone: form === 'coral' ? () => glow : STONE, cloth: CLOTH, crystal: () => glow };
  const low = bed?.how === 'soft' ? PLATE_LOOK.soft.low[bed.floor] ?? PLATE_LOOK.soft.low.other! : 0;
  const top = (x: number, z: number): number => (topOf(s.dungeon, s.piece, at.x + x, at.z + z) ?? at.y) - at.y - low * (bed ? giveOf(bed, x, z) : 0);

  const [pricks, torn] = [false, true].map((open) => {
    const q = mesh(join(points.map((p) => hole(p, top(p.x, p.z) + 0.004, L.hole, form, s, open))), HOLE());
    q.castShadow = false;
    root.add(q);
    return q;
  }) as [THREE.Mesh, THREE.Mesh];
  let sprung = false;

  const order = [...points].sort((a, b) => a.h - b.h);
  const groups = Array.from({ length: GROUPS }, (_, k) => order.filter((_p, i) => Math.floor((i * GROUPS) / order.length) === k)).map((list, k) => {
    const body = new THREE.Group();
    for (const kind of ['metal', 'wood', 'stone', 'cloth', 'crystal'] as const) {
      const geos = list.flatMap((p) => (p.parts[kind] ?? []).map((q) => q.translate(p.x, top(p.x, p.z), p.z)));
      if (geos.length) body.add(mesh(join(geos), stuffOf[kind]()));
    }
    body.visible = false;
    root.add(body);
    return { body, tall: Math.max(...list.map((p) => p.h)), late: own(k, s.seed + 9) * L.late, fall: 0.2 + 0.5 * own(k, s.seed + 10), beat: 0.7 + own(k, s.seed + 11) };
  });
  const tread = treadOf(l, s);
  const spot = (r = 0.8): { x: number; y: number; z: number } => { const p = points[Math.floor(Math.random() * points.length)]!; return { x: at.x + p.x * r / 0.8, y: at.y + top(p.x, p.z), z: at.z + p.z * r / 0.8 }; };

  return {
    root,
    step(m) {
      tread.step(m);
      const { state, t } = l;
      if (state === 'on') sprung = true;
      pricks.visible = !sprung;
      torn.visible = sprung;
      pricks.position.y = torn.position.y = -tread.sunk();
      groups.forEach((q, k) => {
        let up: number; // metres of its tallest that stand over the floor
        if (state === 'warn') {
          const beat = Math.sin(m.time * (46 + 9 * q.beat) + k * 2.1); // they knock at the floor, and their tips show, more and more
          up = -0.03 + (0.02 + 0.045 * m.warn) * Math.max(-0.2, beat) + 0.02 * m.warn;
        } else if (state === 'on') {
          const k1 = Math.min(1, Math.max(0, (t - q.late) / L.rise));
          const after = Math.max(0, (t - q.late - L.rise) / 60);
          up = q.tall * (ease(k1) + (k1 >= 1 ? 0.055 * Math.exp(-after * 9) * Math.cos(after * 62) : 0));
        } else if (state === 'rest' && sprung) {
          const k1 = Math.min(1, Math.max(0, (t / 60 - q.fall * 0.4) / (0.35 + q.fall)));
          up = q.tall * (1 - k1 * k1 * (3 - 2 * k1)) - 0.06 * k1 + (k1 > 0 && k1 < 1 ? 0.008 * Math.sin(m.time * 50 + k) : 0);
        } else up = -0.06;
        q.body.visible = up > -0.05;
        q.body.position.y = up - q.tall;
        q.body.rotation.set(0.012 * Math.sin(m.time * 61 + k) * (state === 'warn' ? 1 : 0), 0, 0.012 * Math.cos(m.time * 57 + k * 2) * (state === 'warn' ? 1 : 0));
      });
      if (form === 'crystals') glow.uniforms.uEmissive!.value = L.glow + (state === 'warn' ? 0.35 * m.warn : state === 'on' ? 0.35 * Math.exp(-t / 30) : 0);
      if (!m.near) return;
      if (state === 'warn') for (let i = often(SPIKE_LOOK.shaken.grains, m.dt); i > 0; i--) bits(s.particles, spot(), { n: 1, r: 0.03, out: 0.3, up: 0.8 + m.warn, size: SPIKE_LOOK.shaken.size, color: s.dust, caught: i % 2 ? 0 : SPIKE_LOOK.shaken.caught });
      if (state === 'warn') for (let i = often(SPIKE_LOOK.shaken.puffs, m.dt); i > 0; i--) dust(s.particles, spot(), { n: 1, r: 0.05, out: 0.1, up: 0.25, size: 0.16, alpha: 0.3 + 0.3 * m.warn, life: 0.9, color: s.dust, caught: SPIKE_LOOK.shaken.caught * 0.7 });
      if (m.passed('on', 0)) {
        s.felt(at, 0.07, 9);
        for (let i = 0; i < 14; i++) {
          const q = spot();
          dust(s.particles, q, { n: 1, r: 0.08, out: 0.5, up: 0.7, size: 0.3, alpha: 0.3, life: 1.3, color: s.dust });
          bits(s.particles, q, { n: form === 'nails' ? 4 : 2, r: 0.05, out: 0.9, up: 2.6, size: form === 'nails' ? 0.05 : 0.032, long: form === 'nails', color: form === 'nails' ? [0.6, 0.45, 0.3] : s.dust, other: form === 'nails' ? [0.3, 0.22, 0.15] : scaleRgb(s.dust, 0.6) });
        }
        if (form === 'coral') for (let i = 0; i < 9; i++) drops(s.particles, spot(), { n: 3, r: 0.1, up: 2.4, out: 0.7, color: [0.4, 0.5, 0.46] });
        if (form === 'crystals') flashLight({ x: at.x, y: at.y + 0.5, z: at.z }, [0.4, 0.62, 1], 0.8, 5, 0.6);
      }
    },
    drop: () => glow.dispose(),
  };
};
