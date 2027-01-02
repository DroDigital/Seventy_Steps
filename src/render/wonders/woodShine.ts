/**
 * The wood that shines (2026-12-31, 2027-01-01; data/wonders.ts WOOD_SHINE). In Vermont it is foxfire: on dead trees, stumps and fallen trunks stand tiers of fungus, shelf over shelf, cold light in
 * their gills and their caps dark against it; it lies on the bark they grow from and the leaves below. No tale tells of it; what does is told by it: now and then a darkness goes over the hill, tree
 * after tree, as if something flew there (The Whisperer in Darkness). And it is shy: it goes dim as one comes up to it, and comes back to whoever stands still. In the Dreamlands it is the enchanted
 * wood's oaks, which "twine groping boughs and shine dim with the phosphorescence of strange fungi" (The Dream-Quest of Unknown Kadath): the same slow waves go over them as over what grows at their feet
 * (glowGrowths.ts). Only wood that can be seen from a path or across a gap has any (world/deadwood.ts), on the side it is seen from; and each shelf sits on the very bark of the model that stands there.
 * Render only.
 */

import type * as THREE from 'three';
import type { V3 } from '../../core/geom';
import { createRng, type Rng } from '../../core/rng';
import { WORLD } from '../../data/tuning';
import { WOOD_SHINE, type ShelfWay, type WoodShineDef } from '../../data/wonders';
import { chunkContent, type Prop } from '../../world/chunks';
import { outlookOf, type Outlook } from '../../world/deadwood';
import { surface } from '../../world/terrain';
import { floraReady } from '../floraData';
import type { FloraStretch } from '../floraKit';
import { chunksWithin } from './beds';
import { createGlowLights, type GlowLights } from './glowLights';
import { createGrowthBatch, type Growing, type Trunk } from './growthBatch';
import { darkAt, darkOver, newPass, shineOf, type DarkPass } from './growthWays';
import { BARE, formOfTree, stretchesOf } from './twigs';
import { tellOf } from '../forebodings';
import type { Wonder } from './wonder';

/** A troop of shelves on a piece of wood, and where its light is: a little before them, and under them. */
export interface Troop extends Omit<Growing, 'shine' | 'off'> { trunk: Trunk; light: V3 }
export interface Shining { x: number; y: number; z: number; seed: number; troops: readonly Troop[]; lit: number }

const TROOP = { foot: 0.26, head: 1.04 } as const; // how high over its own foot the lowest and the highest of its shelves are, of its size (tools/wonders/bake.py)
const LOG = { radius: 0.44, axis: 0.41, high: 1.25, front: [-0.4, 0.12, 0.6], back: [-0.5, 0.15] } as const; // the sculpted trunk (data/stands.ts nurse_log): its girth, its middle, and where along it there is bark for them

const between = (rng: Rng, [lo, hi]: readonly [number, number]): number => lo + (hi - lo) * rng();

/** A prop's own chances. */
function rngOf(p: Prop): Rng {
  const rng = createRng((Math.abs(p.seed) ^ 0x666f78) >>> 0);
  rng();
  return rng;
}

/** How a tree of this form has them, if this realm's do. */
function wayOf(p: Prop, def: WoodShineDef): ShelfWay | undefined {
  const form = formOfTree(p, def.region);
  return BARE.has(form) ? def.dead : def.living[form];
}

/** Whether a prop is of the wood that may shine, if it can be seen; `seen`: from a path, or out of a gap alone. */
export function mayShine(p: Prop, def: WoodShineDef, seen: 'path' | 'gap' = 'path'): boolean {
  if (p.set || p.built) return false;
  const often = p.kind === 'stump' || p.kind === 'log' ? (p.form === 'nurse_log' ? 9 : def.fallen) : p.kind === 'tree' || p.kind === 'pine' ? wayOf(p, def)?.often ?? 0 : 0;
  return rngOf(p)() < often * (seen === 'gap' ? def.gaps : 1);
}

/** A troop on what stands: `r` is the trunk's radius at (x, y, z), its middle there. */
function standing(x: number, y: number, z: number, yaw: number, size: number, seed: number, trunk: Trunk): Troop {
  const out = trunk.r + 0.14;
  const mid = size * 0.55;
  return { x, y, z, yaw, size, seed, trunk, light: { x: x + Math.sin(yaw) * out + trunk.leanX * mid, y: y + mid, z: z + Math.cos(yaw) * out + trunk.leanZ * mid } };
}

/** A troop on what lies, or leans out: (x, y, z) is the middle of the wood there, `r` its radius, `slope` how it climbs the way `yaw`'s right hand points; `foot`: how high its own foot is, if not so that its middle is a little over the wood's. */
function lying(x: number, y: number, z: number, yaw: number, size: number, seed: number, r: number, slope: number, foot = y + 0.12 * r - 0.62 * size): Troop {
  return { x, y: foot, z, yaw, size, seed, trunk: { r: -r, taper: y - foot, leanX: slope, leanZ: 0 }, light: { x: x + Math.sin(yaw) * (r + 0.14), y: y - 0.1 * r, z: z + Math.cos(yaw) * (r + 0.14) } };
}

const steep = ({ from, to }: FloraStretch): boolean => Math.abs(to.y - from.y) > 0.75 * Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z);

/** The troops on a tree: up its trunk on the side that is seen, tier over tier, where it is stout enough to bear them; and along its great boughs. */
function onTree(p: Prop, def: WoodShineDef, way: ShelfWay, yaw: number, rng: Rng): Troop[] {
  const stretches = stretchesOf(p, def.region, 0.085, Math.max(way.high[1], 5.5));
  const out: Troop[] = [];
  const many = Math.round(between(rng, way.troops));
  let y = p.y + way.high[0] * (0.6 + 0.8 * rng());
  for (let k = 0; k < many; k++) {
    const [turn, size, seed] = [yaw + (rng() - 0.5) * 1.1, between(rng, def.size), rng()];
    const at = stretches.filter((s) => steep(s) && Math.min(s.from.y, s.to.y) <= y && Math.max(s.from.y, s.to.y) > y).sort((a, b) => b.from.r - a.from.r)[0];
    if (!at || y > p.y + way.high[1]) break;
    const [lo, hi] = at.from.y < at.to.y ? [at.from, at.to] : [at.to, at.from];
    const [tall, u] = [hi.y - lo.y, (y - lo.y) / (hi.y - lo.y)];
    const r = lo.r + (hi.r - lo.r) * u;
    if (r < 0.085) break;
    const fits = Math.min(size, r * 4.6);
    out.push(standing(lo.x + (hi.x - lo.x) * u, y - TROOP.foot * fits * 0.7, lo.z + (hi.z - lo.z) * u, turn, fits, seed, { r, taper: (hi.r - lo.r) / tall, leanX: (hi.x - lo.x) / tall, leanZ: (hi.z - lo.z) / tall }));
    y += fits * (0.85 + 0.5 * rng());
  }
  const boughs = stretches.filter((s) => !steep(s) && Math.min(s.from.y, s.to.y) > p.y + 1.6 && Math.min(s.from.r, s.to.r) > 0.1 && Math.hypot(s.to.x - s.from.x, s.to.z - s.from.z) > 0.3);
  for (let k = 0; k < (way.boughs ?? 0) && boughs.length; k++) {
    const [s] = boughs.splice(Math.floor(rng() * boughs.length), 1) as [FloraStretch];
    const u = 0.3 + 0.4 * rng();
    const [dx, dy, dz] = [s.to.x - s.from.x, s.to.y - s.from.y, s.to.z - s.from.z];
    const flat = Math.hypot(dx, dz);
    const side = dz * Math.sin(yaw) - dx * Math.cos(yaw) > 0 ? 1 : -1;
    const turn = Math.atan2(dz * side, -dx * side); // (square to the bough, on the side that is seen)
    const r = s.from.r + (s.to.r - s.from.r) * u;
    out.push(lying(s.from.x + dx * u, s.from.y + dy * u, s.from.z + dz * u, turn, Math.min(between(rng, def.size), r * 2.6), rng(), r, (dy / flat) * ((dx * Math.cos(turn) - dz * Math.sin(turn)) / flat)));
  }
  return out;
}

/** The troops on a trunk that has fallen: in a row along the side that is seen; a great one has some on its other side too. */
function onLog(p: Prop, def: WoodShineDef, yaw: number, rng: Rng): Troop[] {
  const [cos, sin] = [Math.cos(p.yaw), Math.sin(p.yaw)];
  const front = sin * Math.sin(yaw) + cos * Math.cos(yaw) >= 0;
  if (p.form === 'nurse_log') {
    const scale = p.h / 0.8 / LOG.high;
    const first = rng() < 0.5 ? 0 : 1;
    const row = (at: readonly number[], turned: boolean): Troop[] => at.map((u, n) => {
      const k = (u + 0.14 * (rng() - 0.5)) * scale;
      const [y, r, high] = [p.y - 0.05 * p.h + LOG.axis * scale, LOG.radius * scale, n % 2 === first];
      const size = (high ? 0.5 + 0.16 * rng() : 0.78 + 0.2 * rng()) * scale;
      const [x, z, turn] = [p.x + cos * k, p.z - sin * k, p.yaw + (turned ? Math.PI : 0)];
      const ground = surface(x + Math.sin(turn) * (r + 0.14), z + Math.cos(turn) * (r + 0.14)); // (before it: the lowest shelf is out of it)
      // (a small one high on the bark and a broad one low, turn about: two alike side by side are a pair of eyes in the dark)
      return lying(x, y, z, turn, size, rng(), r, 0, Math.max(y + (high ? 0.34 : 0.02) * r - 0.62 * size, ground + 0.03 - TROOP.foot * size));
    });
    return [...row(front ? LOG.front : LOG.back, !front), ...row((front ? LOG.back : LOG.front).slice(0, 1 + Math.floor(2 * rng())), front)];
  }
  const out: Troop[] = [];
  const turn = p.yaw + (front ? 0 : Math.PI);
  const many = 2 + Math.floor(2 * rng());
  const lies = (k: number): number => surface(p.x + cos * k, p.z - sin * k) - 0.15 + p.d; // (it lies along the land: render/propSettle.ts)
  const slope = ((lies(p.w * 0.8) - lies(-p.w * 0.8)) / (1.6 * p.w)) * (front ? 1 : -1);
  for (let n = 0; n < many; n++) {
    const k = p.w * (((n + 0.3 + 0.4 * rng()) / many) * 1.7 - 0.85);
    const [y, bare] = [lies(k), 2 * p.d * 0.9 - 0.19]; // (half of it is in the ground: they stand on what is not)
    const size = Math.min(between(rng, def.size), bare / (TROOP.head - TROOP.foot));
    out.push(lying(p.x + cos * k, y, p.z - sin * k, turn, size, rng(), p.d, slope, y - p.d + 0.19 - TROOP.foot * size));
  }
  return out;
}

/** What shines on prop `p`, seen from `to`; null: nothing. */
export function shiningOf(p: Prop, def: WoodShineDef, to: Outlook): Shining | null {
  const rng = rngOf(p);
  rng(); // (whether it does at all: `mayShine`)
  const seed = rng();
  let troops: Troop[];
  if (p.kind === 'log') troops = onLog(p, def, to.yaw, rng);
  else if (p.kind === 'stump') {
    const size = Math.min(between(rng, def.size), (p.h - 0.06) / (TROOP.head - TROOP.foot));
    troops = [0, 1].slice(0, p.w > 0.38 ? 2 : 1).map((k) => {
      const turn = to.yaw + (k ? 1.9 : 0) + (rng() - 0.5) * 0.8;
      const foot = Math.max(...[0, 0.16].map((e) => surface(p.x + Math.sin(turn) * (p.w + e), p.z + Math.cos(turn) * (p.w + e)))) + 0.04; // (the ground before them, which may slope)
      const big = Math.min(size * (k ? 0.8 : 1), Math.max(0.16, p.y + p.h - 0.02 - foot) / (TROOP.head - TROOP.foot)); // (and none over its top)
      return standing(p.x, foot - TROOP.foot * big, p.z, turn, big, rng(), { r: p.w, taper: 0, leanX: 0, leanZ: 0 });
    });
  } else {
    const way = wayOf(p, def);
    troops = way ? onTree(p, def, way, to.yaw, rng) : [];
  }
  return troops.length ? { x: p.x, y: p.y, z: p.z, seed, troops, lit: 1 } : null;
}

/** Every thing in the chunks about (cx, cz), and the pieces of road there. */
function about(cx: number, cz: number): { props: Prop[]; ways: ReturnType<typeof chunkContent>['roads'] } {
  const all = [-1, 0, 1].flatMap((i) => [-1, 0, 1].map((j) => chunkContent(cx + i, cz + j)));
  return { props: all.flatMap((c) => c.props), ways: [...new Set(all.flatMap((c) => c.roads))] };
}

/** What of a chunk shines, as a list of what has still to be worked out (a tree's limbs are some thousandths of a second's work). */
export function* shiningIn(cx: number, cz: number, def: WoodShineDef): Generator<Shining | null, void> {
  const here = chunkContent(cx, cz);
  if (here.region?.id !== def.region) return; // (the wood over the border is another's)
  const mine = here.props.filter((p) => mayShine(p, def));
  if (!mine.length) return;
  const { props, ways } = about(cx, cz);
  for (const p of mine) {
    const near = props.filter((q) => Math.abs(q.x - p.x) < 24 && Math.abs(q.z - p.z) < 24);
    const to = outlookOf(p.x, p.z, ways, near, p);
    yield to && (to.path || mayShine(p, def, 'gap')) ? shiningOf(p, def, to) : null;
  }
}

/** How far a light that is shy is there, a moment later: it goes as somebody comes up to it, and comes back when they have stood still. */
export function shyer(lit: number, off: number, still: number, dt: number, shy: NonNullable<WoodShineDef['shy']>): number {
  const t = Math.min(1, Math.max(0, (off - shy.near) / (shy.from - shy.near)));
  const to = still > shy.still ? 1 : shy.to + (1 - shy.to) * t * t * (3 - 2 * t);
  return to < lit ? Math.max(to, lit - dt / shy.off) : Math.min(to, lit + dt / shy.back);
}

/** The shining wood of one realm. */
export function createWoodShine(scene: THREE.Object3D, lights: GlowLights, kind: keyof typeof WOOD_SHINE, name: string): Wonder {
  const def = WOOD_SHINE[kind];
  const shelves = createGrowthBatch(scene, def, 'foxfire', { capacity: 420, wood: true });
  const breath = createGlowLights(320, true);
  scene.add(breath.mesh);
  const chunks = new Map<string, { x: number; z: number; left: Iterator<Shining | null, void> | null; all: Shining[] }>();
  let looked = 0;
  let pass: DarkPass | null = null;
  const end = (): void => {
    shelves.end();
    breath.end();
  };
  return {
    names: [name],
    regions: [def.region],
    reach: def.near,
    places: () => [...chunks.values()].flatMap((c) => c.all).map((s) => s.troops[0]!.light),
    update(f, here) {
      shelves.begin();
      breath.begin();
      if (!here) {
        chunks.clear();
        pass = null;
        looked = 0;
        return end();
      }
      if ((looked -= f.dt) <= 0 && floraReady()) {
        looked = 0.3;
        const keep = new Set<string>();
        for (const [cx, cz] of chunksWithin(f.eye.x, f.eye.z, def.near)) {
          const key = `${cx},${cz}`;
          keep.add(key);
          if (!chunks.has(key)) chunks.set(key, { x: (cx + 0.5) * WORLD.chunk, z: (cz + 0.5) * WORLD.chunk, left: shiningIn(cx, cz, def), all: [] });
        }
        for (const key of chunks.keys()) if (!keep.has(key)) chunks.delete(key);
      }
      const offOf = (c: { x: number; z: number }): number => Math.hypot(c.x - f.eye.x, c.z - f.eye.z);
      const working = [...chunks.values()].filter((c) => c.left).sort((a, b) => offOf(a) - offOf(b))[0]; // (the nearest first)
      const next = working?.left?.next();
      if (working && next?.done) working.left = null;
      else if (next?.value) working!.all.push(next.value);
      if (def.way === 'passing' && (!pass || f.time > pass.next)) {
        const over = (pass = newPass(f.seen.me.x, f.seen.me.z, f.time, Math.random));
        const height = f.seen.me.y + 9;
        tellOf({ who: 'dark', at: (t) => (t > over.next ? null : { ...darkAt(over, t), y: height }) }); // (2027-01-01: the deer know that it comes, and from where)
      }
      const night = (0.6 + 0.4 * f.dark) * (1 + def.wet * f.rain) * (0.35 + 0.65 * f.seen.peace); // (wet wood shines the more; and it gives way to a fight)
      const shown = [...chunks.values()].flatMap((c) => c.all).map((s) => ({ s, d: Math.hypot(s.x - f.eye.x, s.z - f.eye.z) })).filter(({ d }) => d < def.near).sort((a, b) => a.d - b.d);
      let lit = 0;
      for (const { s, d } of shown) {
        const off = Math.hypot(s.x - f.seen.me.x, s.z - f.seen.me.z);
        if (def.shy) s.lit = shyer(s.lit, off, f.seen.still, f.dt, def.shy);
        const gone = pass ? darkOver(pass, s.x, s.z, f.time) : 0;
        const shine = (def.dim + (def.bright - def.dim) * shineOf(def.way, s.x, s.z, s.seed, f.time, off)) * (1 - gone) * s.lit * night * Math.min(1, (def.near - d) / 12);
        const up = Math.min(1, (def.near - d) / 6);
        for (const t of d < 34 ? s.troops : s.troops.slice(0, 2)) {
          shelves.put({ x: t.x, y: t.y, z: t.z, yaw: t.yaw, seed: t.seed, size: t.size * up, shine, off: 2 * d }, t.trunk);
          breath.put(t.light.x, t.light.y, t.light.z, def.breath.reach * (0.55 + 0.6 * t.size), def.tone, def.breath.strong * shine);
        }
        const low = s.troops[0]!.light;
        if (d < def.light.near && shine > 0.04 && lit < def.light.most && lights.put(low.x, low.y, low.z, def.light.reach, def.tone, def.light.gain * shine)) lit++;
      }
      end();
    },
  };
}
