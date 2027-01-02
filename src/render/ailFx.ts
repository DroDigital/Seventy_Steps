/**
 * What the five afflictions do about a body (2026-12-29, docs/AFFLICTIONS.md §2 "Where it shows"), from the points of the body as it is posed, so that
 * all of it goes where the body goes: blood that gushes as the wound opens and drips from one who runs with it; sweat and a sick vapour; flames that stand
 * on its joints, their sparks and their light; frost that falls from it, and its breath before its mouth; and in delirium the motes about its head, among
 * which eyes open. All of it by how much of each is to be seen on the body (ailShown.ts), from nothing up: a gauge that has begun to fill sheds a drop now and then, or has one small flame on a shoulder; smoke, steam and
 * melt-water come off by how fast it goes. A burst as one takes hold, a beat as it hurts. And where a blow finds what a creature is weak to it flashes;
 * where it is turned, it only chips. What lies on the skin itself is shaders/ailed.ts's. Render only, read-only on the simulation.
 */

import * as THREE from 'three';
import type { Entity } from '../core/ecs';
import type { V3 } from '../core/geom';
import { AIL_COLOUR, type AfflictionId } from '../data/afflictions';
import { AIL_FX } from '../data/ailLook';
import { BLOOD } from '../data/gore';
import type { Game } from '../systems/components';
import { inRain, inWater } from '../systems/wet';
import { ailsOn, ailing, goneOf } from './ailShown';
import { GORE_SETTING, type Blood } from './blood';
import type { Figure } from './figures';
import { kindle, standFire } from './looseFires';
import type { BodyPoints } from './models/bodyPoints';
import type { Spot } from './models/modelPlaces';
import { hexToRgb, mixRgb, scaleRgb, type Rgb } from './palette';
import type { Particles } from './particles';
import { woundPoint } from './wound';

export interface AilFx {
  /** Once every body is posed and before the fires and the particles are drawn; `time` is render seconds. */
  update(figures: Iterable<readonly [Entity, Figure]>, eye: V3, time: number): void;
}

const rand = (a: number, b: number): number => a + (b - a) * Math.random();
const share = (n: number): number => n - Math.floor(n);
const COLOUR = Object.fromEntries(Object.entries(AIL_COLOUR).map(([k, v]) => [k, hexToRgb(v)])) as Record<AfflictionId, Rgb>;
const [WHITE, ICE, SMOKE, STEAM]: Rgb[] = [[1, 1, 1], [0.8, 0.92, 1], [0.16, 0.14, 0.13], [0.8, 0.82, 0.84]];
const [WEAK, TURNED]: Rgb[] = [[1, 0.9, 0.66], [0.46, 0.45, 0.44]];
const JOINTS = ['head', 'torso', 'armR', 'armL', 'elbowR', 'elbowL', 'legR', 'legL', 'kneeR', 'kneeL', 'body', 'chest'] as const; // of a figure
const BURNS: readonly (typeof JOINTS)[number][] = ['armL', 'chest', 'armR', 'elbowL', 'legR', 'elbowR', 'torso', 'legL', 'kneeR']; // and where he burns, as they are taken

/** One burning place on a creature's own skin: it catches, burns, dies down, and the fire is somewhere else. */
interface Blaze {
  patch: Spot;
  lick: Spot; // a hand beside it, on the same limb
  from: number; // the render second it catches
  lasts: number;
  tall: number; // metres
  own: number;
}

export function createAilFx(g: Game, fx: Particles, blood: Blood, points: BodyPoints, headOf: (id: Entity) => V3 | undefined): AilFx {
  const c = g.ecs.c;
  const at = new THREE.Vector3();
  const drawn = new Map<Entity, Figure>();
  const alight = new Set<Entity>(); // whose flames give a light
  const standsOn = new Map<Entity, number[]>(); // its joints that burn (`rootsOf`)
  const blazes = new Map<Entity, (Blaze | undefined)[]>(); // ...and the places on the skin of one that is a model
  const breaths = new Map<Entity, number>(); // when each breathes next
  const caught = new Map<Entity, number>(); // when each caught fire
  let last = NaN;
  let clock = 0; // the render second of the last picture
  const ground = (x: number, z: number): number => (fx.ground ?? g.world.ground)(x, z);

  const tall = (id: Entity): number => (drawn.has(id) ? 1.8 : points.height(id) ?? c.body.get(id)?.height ?? 1.8);

  /** Somewhere on its body, `k` (0..1) choosing the joint. */
  function some(id: Entity, k: number): V3 | undefined {
    const f = drawn.get(id);
    if (f) {
      const j = f[JOINTS[Math.floor(k * JOINTS.length)]] ?? f.torso;
      j.getWorldPosition(at);
      return { x: at.x, y: at.y, z: at.z };
    }
    const on = points.some(id, k);
    if (on) return on;
    const [p, b] = [c.transform.get(id)?.pos, c.body.get(id)]; // (one drawn as a sprite)
    return p && b ? { x: p.x + b.radius * 0.7 * Math.cos(k * 40), y: p.y + b.height * (0.15 + 0.75 * share(k * 7.3)), z: p.z + b.radius * 0.7 * Math.sin(k * 40) } : undefined;
  }

  function head(id: Entity): V3 | undefined {
    const f = drawn.get(id);
    if (f) {
      f.head.getWorldPosition(at);
      return { x: at.x, y: at.y + 0.1, z: at.z };
    }
    const h = headOf(id);
    if (h) return h;
    const [p, b] = [c.transform.get(id)?.pos, c.body.get(id)];
    return p && b ? { x: p.x, y: p.y + b.height * 0.9, z: p.z } : undefined;
  }

  /** Where the flames stand on it: `n` of its joints, more of its upper ones than its lower, for fire climbs, but never its head alone. Chosen once, so that none leaps from one to another. */
  function rootsOf(id: Entity, n: number): number[] {
    if (drawn.has(id)) return BURNS.slice(0, n).map((j) => (JOINTS.indexOf(j) + 0.5) / JOINTS.length);
    const tried = Array.from({ length: n * 3 }, (_, i) => ({ k: share(id * 0.377 + i * 0.618034), y: 0 }));
    for (const t of tried) t.y = some(id, t.k)?.y ?? 0;
    return tried.sort((a, b) => b.y - a.y).filter((_, i) => i % 2 === 0 || i > n).slice(0, n).map((t) => t.k);
  }

  /** A new burning place on `id`: anywhere on it, more of them high than low, for fire climbs. */
  function blazeOn(id: Entity, h: number, from: number): Blaze | undefined {
    const [p, b] = [c.transform.get(id)?.pos, c.body.get(id)];
    if (!p || !b) return undefined;
    const B = AIL_FX.burn.skin;
    const [a, up] = [rand(0, Math.PI * 2), h * (B.low + (B.high - B.low) * Math.sqrt(Math.random()))];
    const out = b.radius * rand(0.5, 1.4);
    const near = { x: p.x + Math.cos(a) * out, y: p.y + up, z: p.z + Math.sin(a) * out };
    const patch = points.skin(id, near, { x: p.x + Math.cos(a) * (out + h), y: near.y + h * 0.5, z: p.z + Math.sin(a) * (out + h) });
    if (!patch) return undefined;
    const tall = rand(B.tall[0], B.tall[1]) * Math.min(B.most, Math.max(0.75, (h / 1.8) ** 0.8));
    return { patch, lick: points.beside(id, patch, tall * 0.45) ?? patch, from, lasts: rand(B.lasts[0], B.lasts[1]), tall, own: Math.random() };
  }

  /** The fires on the skin of `id`, as many by its size and as high as there is fire on it (`strong`, 0..1), each `leap` times its height; where their middle is. None for a body that is no model. */
  function blaze(id: Entity, h: number, strong: number, leap: number, time: number): V3 | undefined {
    const B = AIL_FX.burn.skin;
    const many = Math.round(Math.min(B.each[1], B.each[0] * Math.max(0.7, Math.sqrt(h / 1.8))));
    const its = blazes.get(id) ?? blazes.set(id, Array.from({ length: many }, () => blazeOn(id, h, time + rand(0, B.within)))).get(id)!;
    let [x, y, z, n] = [0, 0, 0, 0];
    its.forEach((old, i) => {
      if (!old || time > old.from + old.lasts) its[i] = blazeOn(id, h, time + rand(0, 0.12));
      const f = its[i];
      const [patch, lick] = f ? [points.on(id, f.patch), points.on(id, f.lick)] : [];
      if (!f || !patch || !lick || time < f.from) return;
      const age = (time - f.from) / f.lasts;
      const k = Math.min(1, age / 0.16) * Math.min(1, (1 - age) / 0.34) * burns(i, many, strong);
      if (k < 0.02) return;
      const full = f.tall * leap;
      standFire(patch.x, patch.y - full * 0.2 * k, patch.z, full * 0.8 * (0.3 + 0.7 * k), { own: f.own, gain: 0.6 + 0.5 * k, full: full * 0.8, wide: 1.7, form: 'mantle' });
      standFire(lick.x, lick.y - full * 0.12 * k, lick.z, full * 1.25 * (0.2 + 0.8 * k), { own: share(f.own + 0.37), gain: 0.6 + 0.5 * k, full: full * 1.25, wide: 1.2, form: 'lick' });
      [x, y, z, n] = [x + patch.x, y + patch.y, z + patch.z, n + 1];
    });
    return n ? { x: x / n, y: y / n, z: z / n } : undefined;
  }

  /** How high the `i`-th of `n` flames burns where there is `strong` of a fire: they catch one after another as it grows, each from nothing, and all of them are at their highest in a whole one. */
  function burns(i: number, n: number, strong: number): number {
    return Math.min(1, Math.max(0, strong * (n + 2) - i) / 3) * (0.35 + 0.65 * strong);
  }

  const bleeds = (id: Entity): Rgb | null => {
    const kind = blood.kindOf(id);
    return kind === 'none' || !GORE_SETTING.on ? null : BLOOD[kind];
  };

  const bead = (p: V3, colour: Rgb, size: number, v: readonly [number, number, number] = [0, 0, 0]): void =>
    fx.spawn({ ...p, vx: v[0], vy: v[1], vz: v[2], life: 0.9, size, grow: 0.8, color: mixRgb(colour, WHITE, 0.08), colorEnd: scaleRgb(colour, 0.6), gravity: 9.8, drag: 0.4, floor: ground(p.x, p.z), bounce: 0.03, hold: 0.7 });
  const cloud = (p: V3, colour: Rgb, size: number, vy: number, alpha: number, life = 1.1): void =>
    fx.spawn({ ...p, vx: rand(-0.12, 0.12), vy, vz: rand(-0.12, 0.12), life: life * rand(0.8, 1.2), size: size * rand(0.8, 1.2), grow: 2.6, color: colour, colorEnd: colour, alpha, shape: 'puff', thick: Math.random() * 0.99, spin: rand(-0.8, 0.8), drag: 0.5 });
  const mote = (p: V3, out: number): void =>
    fx.spawn({ ...p, vx: rand(-out, out), vy: rand(-0.1, 0.35), vz: rand(-out, out), life: rand(0.7, 1.3), size: rand(0.045, 0.08), grow: 0.3, color: mixRgb(COLOUR.delirium, WHITE, 0.15), colorEnd: COLOUR.delirium, glow: true, wander: 2.2, rot: rand(0, 6), drag: 1.4 });
  const eyeOpens = (p: V3, strong = 1): void => // (half out of their mind, they see small ones, and faintly)
    fx.spawn({ ...p, vx: rand(-0.1, 0.1), vy: rand(0, 0.12), vz: rand(-0.1, 0.1), life: rand(0.7, 1.1), size: rand(0.2, 0.32) * (0.3 + 0.7 * strong), grow: 1.15, color: mixRgb(COLOUR.delirium, WHITE, 0.2), colorEnd: COLOUR.delirium, glow: true, alpha: 0.25 + 0.75 * strong, hold: 0.7, shape: 'eye', rot: rand(-0.4, 0.4), drag: 1 });
  const chip = (p: V3, colour: Rgb, speed: number, glow = false, size = 0.06): void => {
    const [a, t] = [rand(0, Math.PI * 2), rand(-0.2, 1)];
    fx.spawn({ ...p, vx: Math.cos(a) * speed * rand(0.4, 1), vy: t * speed * 0.8, vz: Math.sin(a) * speed * rand(0.4, 1), life: rand(0.4, 0.8), size: size * rand(0.6, 1.3), grow: 0.6, color: colour, glow, shape: 'shard', spin: rand(-10, 10), gravity: 8, drag: 0.7, floor: ground(p.x, p.z), hold: 0.5 });
  };

  /** One takes hold: once, and plainly. */
  const takes: Record<AfflictionId, (id: Entity, p: V3, h: number) => void> = {
    bleed(id, p, h) {
      const colour = bleeds(id);
      const k = Math.sqrt(h / 1.8);
      if (!colour) return void Array.from({ length: 8 }, () => chip(p, TURNED, 2.4 * k));
      const a = rand(0, Math.PI * 2);
      blood.spray(p, { x: Math.cos(a), z: Math.sin(a) }, blood.kindOf(id), AIL_FX.burst.drops, 3.2 * k, clock);
      blood.spray(p, { x: -Math.cos(a), z: -Math.sin(a) }, blood.kindOf(id), AIL_FX.burst.drops, 2.6 * k, clock);
      blood.gush(p, { x: Math.cos(a + 1), z: Math.sin(a + 1) }, blood.kindOf(id), AIL_FX.burst.gush * k, clock);
      fx.spawn({ ...p, life: 0.22, size: 0.5 * k, grow: 2.4, color: mixRgb(colour, WHITE, 0.2), alpha: 0.85, shape: 'ring', thick: 0.16 });
    },
    poison(_, p, h) {
      const k = Math.sqrt(h / 1.8);
      for (let i = 0; i < AIL_FX.burst.puffs; i++) cloud({ x: p.x + rand(-0.3, 0.3) * k, y: p.y + rand(-0.4, 0.4) * k, z: p.z + rand(-0.3, 0.3) * k }, COLOUR.poison, 0.3 * k, rand(0.1, 0.5), 0.5, 1.3);
      for (let i = 0; i < AIL_FX.burst.drops; i++) bead(p, COLOUR.poison, rand(0.04, 0.07) * k, [rand(-1.6, 1.6) * k, rand(0.6, 2.6) * k, rand(-1.6, 1.6) * k]);
    },
    burn(id, p, h) {
      caught.set(id, clock); // (its flames leap up: `surge`)
      for (let i = 0; i < AIL_FX.burst.sparks; i++) spark(p, 2.4 * Math.sqrt(h / 1.8));
    },
    frost(_, p, h) {
      const k = Math.sqrt(h / 1.8);
      fx.spawn({ ...p, life: 0.3, size: 0.5 * k, grow: 3, color: ICE, glow: true, alpha: 0.8, shape: 'ring', thick: 0.12 });
      for (let i = 0; i < AIL_FX.burst.shards; i++) chip(p, mixRgb(ICE, WHITE, Math.random() * 0.5), 3 * k, i % 3 === 0, 0.08 * k);
      for (let i = 0; i < AIL_FX.burst.puffs; i++) cloud(p, ICE, 0.32 * k, rand(-0.5, 0.1), 0.34, 1.2);
    },
    delirium(id, p, h) {
      const [q, k] = [head(id) ?? p, Math.sqrt(h / 1.8)];
      fx.spawn({ ...q, life: 0.45, size: 0.35 * k, grow: 4, color: COLOUR.delirium, glow: true, alpha: 0.75, shape: 'ring', thick: 0.1 });
      for (let i = 0; i < AIL_FX.burst.motes; i++) mote(q, 1.3 * k);
      for (let i = 0; i < 4; i++) eyeOpens({ x: q.x + rand(-0.5, 0.5) * k, y: q.y + rand(-0.25, 0.45) * k, z: q.z + rand(-0.5, 0.5) * k });
    },
  };

  function spark(p: V3, speed: number): void {
    fx.spawn({ ...p, vx: rand(-speed, speed) * 0.5, vy: rand(0.3, 1) * speed, vz: rand(-speed, speed) * 0.5, life: rand(0.4, 0.9), size: rand(0.02, 0.04), grow: 0.4, color: [1, 0.78, 0.4], colorEnd: [0.85, 0.25, 0.06], glow: true, shape: 'spark', wander: 4, rot: rand(0, 6), drag: 0.8 });
  }

  const near = (id: Entity, eye: V3): boolean => {
    const p = c.transform.get(id)?.pos;
    return !!p && Math.hypot(p.x - eye.x, p.z - eye.z) < AIL_FX.far;
  };
  const middle = (id: Entity): V3 | undefined => {
    const f = drawn.get(id);
    if (f) {
      f.torso.getWorldPosition(at);
      return { x: at.x, y: at.y + 0.25, z: at.z };
    }
    const [p, b] = [c.transform.get(id)?.pos, c.body.get(id)];
    return p && b ? { x: p.x, y: p.y + Math.min(b.aimHeight ?? b.height * 0.6, tall(id) * 0.7), z: p.z } : undefined;
  };

  const seen = { x: 0, y: 0, z: 0 };
  g.events.on('Afflicted', ({ entity, kind }) => {
    const p = middle(entity);
    if (p && near(entity, seen)) takes[kind](entity, p, tall(entity));
  });
  g.events.on('Ailed', ({ entity, kind, damage }) => {
    const p = some(entity, Math.random());
    if (!p || damage <= 0 || !near(entity, seen)) return;
    const k = Math.sqrt(tall(entity) / 1.8);
    if (kind === 'bleed') {
      const colour = bleeds(entity);
      if (colour) for (let i = 0; i < 4; i++) bead(p, colour, rand(0.04, 0.08) * k, [rand(-1, 1), rand(0.2, 1.4), rand(-1, 1)]);
    } else if (kind === 'poison') {
      for (let i = 0; i < 3; i++) bead(p, COLOUR.poison, rand(0.035, 0.06) * k, [rand(-0.7, 0.7), rand(0.2, 1), rand(-0.7, 0.7)]);
      cloud(p, COLOUR.poison, 0.2 * k, 0.35, 0.4);
    } else if (kind === 'burn') for (let i = 0; i < 5; i++) spark(p, 1.7 * k);
  });
  g.events.on('AfflictionEnded', ({ entity, kind, how }) => {
    const p = middle(entity);
    if (!p || how !== 'answered' || !near(entity, seen)) return; // (fire into frost, or frost into fire: that is a hiss. Else it goes as it goes: `leaves`)
    const k = Math.sqrt(tall(entity) / 1.8);
    for (let i = 0; i < 12; i++) cloud(some(entity, Math.random()) ?? p, STEAM, 0.26 * k, rand(0.5, 1.2), 0.42, 1.3);
    if (kind === 'frost') for (let i = 0; i < 12; i++) chip(some(entity, Math.random()) ?? p, ICE, 1.2, i % 4 === 0, 0.06 * k);
  });
  const hissed = new Map<Entity, number>();
  g.events.on('Doused', ({ entity }) => { // fire on a wet body: it hisses, and does not catch
    const p = middle(entity);
    if (!p || clock - (hissed.get(entity) ?? -9) < 0.25 || !near(entity, seen)) return;
    hissed.set(entity, clock);
    const k = Math.sqrt(tall(entity) / 1.8);
    for (let i = 0; i < 3; i++) cloud(some(entity, Math.random()) ?? p, STEAM, 0.16 * k, rand(0.5, 1), 0.34, 0.9);
  });

  /** What comes off a body as one of them goes from it: `much` of the whole of it has gone since the last picture. */
  function leaves(id: Entity, kind: AfflictionId, much: number, k: number): void {
    const all = AIL_FX.leaves[kind as keyof typeof AIL_FX.leaves] ?? 0;
    for (let i = Math.floor(all * much + Math.random()); i > 0; i--) {
      const p = some(id, Math.random());
      if (!p) return;
      if (kind === 'burn') cloud(p, inWater(g, id) || inRain(g, id) ? STEAM : SMOKE, 0.24 * k, rand(0.5, 1.2), 0.4, 1.3);
      else if (kind === 'frost') bead(p, ICE, rand(0.025, 0.045) * k);
      else cloud(p, COLOUR.poison, 0.18 * k, rand(0.2, 0.5), 0.22, 1.2);
    }
  }

  g.events.on('Hit', (e) => { // a wound the blade has opened (systems/edgeWounds.ts) spurts along the way of the cut
    const colour = e.wound ? bleeds(e.target) : null;
    const w = colour && near(e.target, seen) ? woundPoint(g, e.target, e.attacker, 0.25) : undefined;
    if (!colour || !w) return;
    const k = Math.sqrt(tall(e.target) / 1.8);
    for (let i = 0; i < AIL_FX.bleed.opens; i++) {
      const out = rand(1.2, 3.2) * k;
      bead(w.at, colour, rand(0.03, 0.07) * k, [w.dx * out + rand(-0.6, 0.6), rand(0.8, 2.6) * k, w.dz * out + rand(-0.6, 0.6)]);
    }
  });
  g.events.on('Hit', (e) => {
    if (!e.bite || e.damage <= 0) return;
    const w = woundPoint(g, e.target, e.attacker, 0.25);
    if (!w) return;
    if (e.bite === 'weak') {
      fx.spawn({ ...w.at, life: 0.2, size: 0.55, grow: 1.5, color: WEAK, glow: true, alpha: 0.95, shape: 'cross', rot: rand(0.2, 1.3) });
      for (let i = 0; i < AIL_FX.bite.weak; i++) chip(w.at, WEAK, 4.4, true, 0.05);
    } else {
      fx.spawn({ ...w.at, life: 0.16, size: 0.32, grow: 1.6, color: TURNED, alpha: 0.8, shape: 'ring', thick: 0.3 });
      for (let i = 0; i < AIL_FX.bite.turned; i++) chip(w.at, TURNED, 2.2, false, 0.05);
    }
  });

  return {
    update(figures, eye, time) {
      const dt = Number.isNaN(last) ? 0 : Math.min(0.1, Math.max(0, time - last));
      last = time;
      clock = time;
      Object.assign(seen, { x: eye.x, y: eye.y, z: eye.z });
      drawn.clear();
      for (const [id, f] of figures) if (f.rig === 'humanoid') drawn.set(id, f);
      const due = (rate: number): number => (dt > 0 ? Math.floor(rate * dt + Math.random()) : 0); // (nothing is shed while the game stands still, but a flame stands on)
      const burning = new Set<Entity>();
      for (const id of ailing()) {
        const s = ailsOn(id)!;
        if (!near(id, eye) || !c.transform.has(id)) continue;
        const h = tall(id);
        const [k, area] = [Math.sqrt(h / 1.8), Math.min(6, h / 1.8)];
        const m = c.mover.get(id);
        const hurries = !!m && Math.hypot(m.vx, m.vz) > 3.5;
        if (dt > 0) for (const kind of ['burn', 'frost', 'poison'] as const) leaves(id, kind, goneOf(id, kind), k);
        if (s.bleed > 0) {
          const colour = bleeds(id);
          if (colour) for (let i = due(s.bleed * (hurries ? AIL_FX.bleed.hurried : AIL_FX.bleed.drips) * area); i > 0; i--) {
            const p = some(id, Math.random());
            if (p) bead(p, colour, rand(0.035, 0.065) * k);
          }
        }
        if (s.poison > 0) {
          for (let i = due(s.poison * AIL_FX.poison.beads * area); i > 0; i--) {
            const p = some(id, Math.random());
            if (p) bead(p, COLOUR.poison, rand(0.025, 0.045) * k);
          }
          for (let i = due(s.poison * AIL_FX.poison.vapour * area); i > 0; i--) {
            const p = some(id, Math.random());
            if (p) cloud(p, COLOUR.poison, 0.18 * k, rand(0.1, 0.35), 0.24, 1.4);
          }
        }
        if (s.burn > 0) {
          burning.add(id);
          const { flames, tall: [lo, hi], most, before, surge, light, halo } = AIL_FX.burn;
          const leap = 1 + surge[0] * Math.exp(-Math.max(0, time - (caught.get(id) ?? -9)) / surge[1]);
          let [x, y, z, n] = [0, 0, 0, 0];
          const wrapped = drawn.has(id) || points.height(id) !== undefined; // (its own skin burns: render/ails/)
          const mid = wrapped ? middle(id) : undefined;
          if (mid) [x, y, z, n] = [mid.x, mid.y, mid.z, 1];
          const roots = !wrapped ? standsOn.get(id) ?? standsOn.set(id, rootsOf(id, flames)).get(id)! : [];
          for (let i = 0; i < roots.length; i++) {
            const own = share(id * 0.377 + i * 0.618034);
            const p = some(id, roots[i]!);
            if (!p || burns(i, roots.length, s.burn) < 0.02) continue;
            const front = i % 2 === 1; // (one that stands in the middle of a limb is hidden by it: every other one burns on the side he is seen from, and lower, so that he is still seen)
            const full = Math.min(most, h * (lo + (hi - lo) * share(own * 7.7))) * (front ? before[1] : 1);
            const height = full * leap * burns(i, roots.length, s.burn) * (0.88 + 0.12 * Math.sin(time * 11 + i * 2.1));
            const way = Math.max(0.01, Math.hypot(eye.x - p.x, eye.z - p.z));
            const out = front ? before[0] * k : 0;
            standFire(p.x + ((eye.x - p.x) / way) * out, p.y - height * 0.12, p.z + ((eye.z - p.z) / way) * out, height, { own, gain: 1.05, full, wide: 1.25, form: i % 3 === 0 ? 'mantle' : 'lick' }); // (a broad one among the tongues, or it stands there like a chandelier)
            [x, y, z, n] = [x + p.x, y + p.y, z + p.z, n + 1];
          }
          if (n) kindle(`ail:${id}`, { x: x / n, y: y / n + 0.2, z: z / n, kind: 'fire', flame: 0, halo: halo * k, haloGain: 0.35 * s.burn, power: light * s.burn });
          for (let i = due(s.burn * AIL_FX.burn.sparks * area); i > 0; i--) spark(some(id, Math.random()) ?? { x, y, z }, 1.5 * k);
          for (let i = due(s.burn * AIL_FX.burn.smoke * area); i > 0; i--) {
            const p = some(id, Math.random());
            if (p) cloud({ x: p.x, y: p.y + 0.15 * k, z: p.z }, SMOKE, 0.22 * k, rand(0.7, 1.3), 0.34, 1.3);
          }
        }
        if (s.frost > 0) {
          for (let i = due(s.frost * AIL_FX.frost.mist * area); i > 0; i--) {
            const p = some(id, Math.random());
            if (p) cloud(p, ICE, 0.17 * k, rand(-0.6, -0.25), 0.2);
          }
          for (let i = due(s.frost * AIL_FX.frost.flakes * area); i > 0; i--) {
            const p = some(id, Math.random());
            if (p) fx.spawn({ ...p, vx: rand(-0.2, 0.2), vy: rand(-0.4, 0), vz: rand(-0.2, 0.2), life: rand(0.6, 1.1), size: rand(0.02, 0.035) * k, color: ICE, glow: true, shape: 'shard', spin: rand(-5, 5), gravity: 1.4, drag: 0.8 });
          }
          if (dt > 0 && time >= (breaths.get(id) ?? 0)) { // its breath stands before its mouth
            breaths.set(id, time + AIL_FX.frost.breath * rand(0.85, 1.15));
            const [q, yaw] = [head(id), c.transform.get(id)!.yaw];
            if (q) for (let i = Math.floor(5 * s.frost + Math.random()); i > 0; i--) fx.spawn({ x: q.x + Math.sin(yaw) * 0.16 * k, y: q.y - 0.04 * k, z: q.z + Math.cos(yaw) * 0.16 * k, vx: Math.sin(yaw) * rand(0.4, 0.9) + rand(-0.1, 0.1), vy: rand(0, 0.2), vz: Math.cos(yaw) * rand(0.4, 0.9) + rand(-0.1, 0.1), life: rand(0.7, 1.2), size: rand(0.07, 0.11) * k, grow: 3, color: ICE, alpha: 0.32, shape: 'puff', thick: Math.random() * 0.99, spin: rand(-1, 1), drag: 1.6 });
          }
        }
        if (s.delirium > 0) {
          const q = head(id);
          if (q) {
            const about = (r: number): V3 => {
              const a = rand(0, Math.PI * 2);
              return { x: q.x + Math.cos(a) * r, y: q.y + rand(-0.2, 0.35) * k, z: q.z + Math.sin(a) * r };
            };
            for (let i = due(s.delirium * AIL_FX.delirium.motes); i > 0; i--) mote(about(rand(0.2, 0.5) * k), 0.3);
            for (let i = due(s.delirium ** 2 * AIL_FX.delirium.eyes); i > 0; i--) eyeOpens(about(rand(0.5, 0.8) * k), s.delirium);
          }
        }
      }
      for (const id of alight) {
        if (burning.has(id)) continue;
        kindle(`ail:${id}`, null);
        standsOn.delete(id);
        blazes.delete(id);
        caught.delete(id);
        alight.delete(id);
      }
      for (const id of burning) alight.add(id);
      for (const id of breaths.keys()) if (!c.transform.has(id)) breaths.delete(id);
    },
  };
}
