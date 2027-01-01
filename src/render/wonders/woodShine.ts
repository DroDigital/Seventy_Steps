/**
 * The wood that shines (2026-12-31; data/wonders.ts WOOD_SHINE). In Vermont it is foxfire: dead trees, stumps and fallen logs glow cold where the fungus runs in them, as rotten wood does, and a
 * few living trunks at the foot. No tale tells of it; what does is told by it: now and then a darkness goes over the hill, tree after tree, as if something flew there (The Whisperer in
 * Darkness). In the Dreamlands it is the enchanted wood's oaks, which "twine groping boughs and shine dim with the phosphorescence of strange fungi" (The Dream-Quest of Unknown Kadath): the
 * same slow waves go over them as over what grows at their feet (glowGrowths.ts). Which trees, and where on them, is worked out from the land and the very models that stand there; the light is
 * in the bark itself (woodGlow.ts), and in the shelves that grow in troops on some of Vermont's trunks (growthBatch.ts). Render only.
 */

import { WOOD_SHINE, type ShineWay, type WoodShineDef } from '../../data/wonders';
import { createRng } from '../../core/rng';
import { chunkContent, type Prop } from '../../world/chunks';
import { propDrop } from '../../world/propDrop';
import { surface } from '../../world/terrain';
import { floraReady } from '../floraData';
import { blown, type Blown } from '../windField';
import { worldUniforms } from '../worldMaterial';
import { chunksWithin } from './beds';
import type { GlowLights } from './glowLights';
import { createGrowthBatch, type Growing, type Trunk } from './growthBatch';
import { darkOver, newPass, shineOf, type DarkPass } from './growthWays';
import { BARE, formOfTree, stretchesOf } from './twigs';
import type { Wonder } from './wonder';
import { createWoodGlow, type WoodEnd } from './woodGlow';
import type * as THREE from 'three';

type End = WoodEnd & Blown;
interface Shelf extends Omit<Growing, 'shine' | 'off'> { trunk: Trunk }
interface Shining { x: number; y: number; z: number; seed: number; share: number; strong: number; stretches: readonly { from: End; to: End; high: number }[]; shelves: readonly Shelf[] }

const still = { sway: 0, plant: 0, reach: 0, bough: 0 };

/** Two chances of a prop's own. */
function chancesOf(p: Prop): readonly [number, number] {
  const rng = createRng((Math.abs(p.seed) ^ 0x666f78) >>> 0);
  rng();
  return [rng(), rng()];
}

/** How a tree of this form shines, if this one does. */
function wayOf(p: Prop, def: WoodShineDef): ShineWay | null {
  const form = formOfTree(p, def.region);
  const way = BARE.has(form) ? def.dead : def.living[form] ?? def.living.other;
  return way && chancesOf(p)[0] <= way.often ? way : null;
}

/** Whether any of prop `p` shines, by its realm's `def`. */
export function shines(p: Prop, def: WoodShineDef): boolean {
  if (p.kind === 'stump' || p.kind === 'log') return !p.set && !p.built && chancesOf(p)[0] <= def.fallen;
  return (p.kind === 'tree' || p.kind === 'pine') && wayOf(p, def) !== null;
}

/** The shelves on a trunk: in troops, most of them on one side of it, each where the wood is stout enough to bear one. */
function shelvesOn(p: Prop, stretches: readonly { from: End; to: End }[], def: NonNullable<WoodShineDef['shelves']>): readonly Shelf[] {
  const rng = createRng((Math.abs(p.seed) ^ 0x73686c66) >>> 0);
  rng();
  if (p.kind === 'log' || rng() > def.often) return [];
  const out: Shelf[] = [];
  const side = rng() * Math.PI * 2;
  const most = Math.round(def.troops[0] + (def.troops[1] - def.troops[0]) * rng());
  for (let k = 0; k < most; k++) {
    const y = p.y + 0.12 + (p.kind === 'stump' ? 0.1 : def.top) * ((k + 0.7 * rng()) / most);
    const [yaw, size, seed] = [side + (rng() - 0.5) * 2.2, def.size[0] + (def.size[1] - def.size[0]) * rng(), rng()];
    const at = stretches.filter(({ from, to }) => Math.min(from.y, to.y) <= y && Math.max(from.y, to.y) > y && Math.abs(to.y - from.y) > 0.75 * Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z)).sort((a, b) => b.from.r - a.from.r)[0];
    if (!at) continue;
    const [lo, hi] = at.from.y < at.to.y ? [at.from, at.to] : [at.to, at.from];
    const [tall, u] = [hi.y - lo.y, (y - lo.y) / (hi.y - lo.y)];
    const r = lo.r + (hi.r - lo.r) * u;
    if (r < 0.11) continue;
    const trunk = { r, taper: (hi.r - lo.r) / tall, leanX: (hi.x - lo.x) / tall, leanZ: (hi.z - lo.z) / tall };
    out.push({ x: lo.x + (hi.x - lo.x) * u, y, z: lo.z + (hi.z - lo.z) * u, yaw, seed, trunk, size: Math.min(size, r * 2.6, p.kind === 'stump' ? p.h * 0.6 : 9) });
  }
  return out;
}

/** What of it shines; null: nothing. */
export function shiningOf(p: Prop, def: WoodShineDef): Shining | null {
  if (!shines(p, def)) return null;
  const seed = chancesOf(p)[1];
  const foot = p.y - propDrop(p);
  const it = (share: number, strong: number, stretches: readonly { from: End; to: End }[]): Shining | null => (stretches.length ? { x: p.x, y: p.y, z: p.z, seed, share, strong, shelves: def.shelves ? shelvesOn(p, stretches, def.shelves) : [], stretches: stretches.map((s) => ({ ...s, high: Math.max(s.from.y, s.to.y) - p.y })) } : null);
  if (p.kind === 'stump' || p.kind === 'log') {
    if (p.kind === 'stump') return it(0.9, 1, [{ from: { ...still, x: p.x, y: foot, z: p.z, r: p.w * 1.3 }, to: { ...still, x: p.x, y: foot + p.h + 0.04, z: p.z, r: p.w } }]);
    const [dx, dz] = [Math.cos(p.yaw) * p.w, -Math.sin(p.yaw) * p.w];
    const end = (k: number): End => ({ ...still, x: p.x + dx * k, y: surface(p.x + dx * k, p.z + dz * k) - 0.15 + p.d, z: p.z + dz * k, r: p.d }); // (it lies along the land: render/propSettle.ts)
    return it(0.9, 1, [-1, -0.5, 0, 0.5].map((k) => ({ from: end(k), to: end(k + 0.5) })));
  }
  const way = wayOf(p, def)!;
  return it(way.share, way.strong, stretchesOf(p, def.region, way.least, way.top * (0.7 + 0.6 * seed)));
}

/** The shining wood of one realm. */
export function createWoodShine(scene: THREE.Object3D, lights: GlowLights, kind: keyof typeof WOOD_SHINE, name: string): Wonder {
  const def = WOOD_SHINE[kind];
  const glow = createWoodGlow(def.most);
  scene.add(glow.mesh);
  const shelves = def.shelves ? createGrowthBatch(scene, { tone: def.tone, shines: def.shelves.shines }, def.shelves.sculpt, { capacity: 260, wood: true }) : null;
  const about = new Map<string, { left: Prop[]; all: Shining[] }>(); // by the chunk: what of it has still to be read, and what shines there
  let looked = 0;
  let pass: DarkPass | null = null;
  const [a, b] = [{ x: 0, y: 0, z: 0, r: 0 }, { x: 0, y: 0, z: 0, r: 0 }];
  const end = (e: End, moves: boolean, time: number, wind: number, out: WoodEnd): void => {
    if (moves) blown(time, e.x, e.y, e.z, e, wind, out);
    else [out.x, out.y, out.z] = [e.x, e.y, e.z];
    out.r = e.r;
  };
  return {
    names: [name],
    regions: [def.region],
    places: () => [...about.values()].flatMap((c) => c.all).map((s) => ({ x: s.x, y: s.y + 0.9, z: s.z })),
    update(f, here) {
      glow.begin();
      shelves?.begin();
      if (!here) {
        about.clear();
        pass = null;
        looked = 0;
        glow.end();
        shelves?.end();
        return;
      }
      if ((looked -= f.dt) <= 0 && floraReady()) {
        looked = 0.3;
        const keep = new Set<string>();
        for (const [cx, cz] of chunksWithin(f.eye.x, f.eye.z, def.near)) {
          const key = `${cx},${cz}`;
          keep.add(key);
          if (!about.has(key)) about.set(key, { left: chunkContent(cx, cz).props.filter((p) => shines(p, def)), all: [] });
        }
        for (const key of about.keys()) if (!keep.has(key)) about.delete(key);
      }
      let read = 0; // (a tree's limbs are some thousandths of a second's work: a few to a frame)
      for (const c of about.values()) while (read < 2 && c.left.length) {
        const one = shiningOf(c.left.pop()!, def);
        if (one) c.all.push(one);
        read++;
      }
      if (def.way === 'passing' && (!pass || f.time > pass.next)) pass = newPass(f.seen.me.x, f.seen.me.z, f.time, Math.random);
      const clock = worldUniforms.uTime.value as number;
      const wind = worldUniforms.uWind.value as number;
      const night = (0.5 + 0.5 * f.dark) * (1 + def.wet * f.rain); // (wet wood shines the more)
      let lit = 0;
      for (const { all } of about.values()) for (const s of all) {
        const d = Math.hypot(s.x - f.eye.x, s.z - f.eye.z);
        if (d > def.near) continue;
        const off = Math.hypot(s.x - f.seen.me.x, s.z - f.seen.me.z);
        const gone = pass ? darkOver(pass, s.x, s.z, f.time) : 0;
        const shine = (def.dim + (def.bright - def.dim) * shineOf(def.way, s.x, s.z, s.seed, f.time, off)) * (1 - gone) * s.strong * night * Math.min(1, (def.near - d) / 14);
        if (shine > 0.01) for (const q of s.stretches) {
          const moves = q.high > 1.4 && d < 32;
          end(q.from, moves, clock, wind, a);
          end(q.to, moves, clock, wind, b);
          const fade = q.high < 0.6 ? 1 : 1 - 0.55 * Math.min(1, (q.high - 0.6) / 4); // (most of it at the foot, where it is wet)
          glow.put(a, b, def.tone, shine * fade, s.share, a.x - q.from.x, a.y - q.from.y, a.z - q.from.z);
        }
        const small = def.shelves ? Math.min(1, (def.shelves.near - d) / 8) : 0;
        if (small > 0) for (const q of s.shelves) shelves!.put({ x: q.x, y: q.y, z: q.z, yaw: q.yaw, seed: q.seed, size: q.size * small, shine, off: d }, q.trunk);
        if (d < def.light.near && shine > 0.04 && lit < def.light.most && lights.put(s.x, s.y + 0.7, s.z, def.light.reach, def.tone, def.light.gain * shine)) lit++;
      }
      glow.end();
      shelves?.end();
    },
  };
}
