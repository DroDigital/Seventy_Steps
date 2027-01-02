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
import { AIL_COLOURS, AIL_FX, AIL_GROUND, AIL_SHADOW } from '../data/ailLook';
import { BLOOD_SHEETS } from '../data/bloodSheets';
import { BLOOD } from '../data/gore';
import { SIM } from '../data/tuning';
import type { Game } from '../systems/components';
import { inRain, inWater } from '../systems/wet';
import { ailsOn, ailing, goneOf } from './ailShown';
import { createGroundIce } from './ails/groundIce';
import { createAilMarks, type AilMark } from './ails/groundMarks';
import { createSquatters } from './ails/squatter';
import { GORE_SETTING, type Blood } from './blood';
import { sheetKind } from './bloodSheets';
import type { Figure } from './figures';
import { kindle, standFire } from './looseFires';
import type { BodyPoints } from './models/bodyPoints';
import type { Spot } from './models/modelPlaces';
import { hexToRgb, mixRgb, scaleRgb, type Rgb } from './palette';
import type { Particles } from './particles';
import { pressMelt, snowyAt } from './snowPrints';
import { woundPoint } from './wound';

export interface AilFx {
  /** Once every body is posed and before the fires and the particles are drawn; `time` is render seconds. */
  update(figures: Iterable<readonly [Entity, Figure]>, eye: V3, time: number): void;
}

const rand = (a: number, b: number): number => a + (b - a) * Math.random();
const share = (n: number): number => n - Math.floor(n);
const COLOUR = Object.fromEntries(Object.entries(AIL_COLOUR).map(([k, v]) => [k, hexToRgb(v)])) as Record<AfflictionId, Rgb>;
const [WHITE, ICE, SMOKE, STEAM]: Rgb[] = [[1, 1, 1], [0.8, 0.92, 1], [0.16, 0.14, 0.13], [0.8, 0.82, 0.84]];
const REEK: Rgb = [0.47, 0.44, 0.42]; // the smoke of what has burnt out: pale, as a snuffed candle's is, and seen against the night
const [BILE, VAPOUR]: Rgb[] = [[...AIL_COLOURS.bile], [0.5, 0.5, 0.26]];
const [WEAK, TURNED]: Rgb[] = [[1, 0.9, 0.66], [0.46, 0.45, 0.44]];
const JOINTS = ['head', 'torso', 'armR', 'armL', 'elbowR', 'elbowL', 'legR', 'legL', 'kneeR', 'kneeL', 'body', 'chest'] as const; // of a figure
const BURNS: readonly (typeof JOINTS)[number][] = ['armL', 'chest', 'armR', 'elbowL', 'legR', 'elbowR', 'torso', 'legL', 'kneeR']; // and where he burns, as they are taken

export function createAilFx(g: Game, fx: Particles, blood: Blood, points: BodyPoints, headOf: (id: Entity) => V3 | undefined, liesAt: (id: Entity) => { x: number; z: number } | undefined, scene: THREE.Object3D): AilFx {
  const c = g.ecs.c;
  const at = new THREE.Vector3();
  const drawn = new Map<Entity, Figure>();
  const alight = new Set<Entity>(); // whose flames give a light
  const standsOn = new Map<Entity, number[]>(); // its joints that burn (`rootsOf`)
  const breaths = new Map<Entity, number>(); // when each breathes next
  const caught = new Map<Entity, number>(); // when each caught fire
  let last = NaN;
  let clock = 0; // the render second of the last picture
  const later: { when: number; go: () => void }[] = []; // what of a burst is still to come
  const after = (seconds: number, go: () => void): void => void later.push({ when: clock + seconds, go });
  const ground = (x: number, z: number): number => (fx.ground ?? g.world.ground)(x, z);
  const ice = createGroundIce(scene, ground);
  const shadows = createSquatters(scene);
  const seats = new Map<Entity, Spot>(); // where on the skin of each head it sits
  const marks = createAilMarks(scene, ground);
  const trod = new Map<Entity, Partial<Record<AilMark | 'blood', { x: number; z: number }>>>(); // where each last left some of it

  /** What it leaves where it stands, if it has gone far enough since the last: `strong` (0..1) of it on the body. Nothing in the water, in the air, or (of rime) on snow. */
  function leavesOn(id: Entity, kind: AilMark | 'blood', strong: number, k: number, first = false): void {
    const p = c.transform.get(id)?.pos;
    if (!p || strong < AIL_GROUND.from || inWater(g, id) || p.y - ground(p.x, p.z) > 0.4) return;
    const own = trod.get(id) ?? trod.set(id, {}).get(id)!;
    const { first: wide, each, apart } = AIL_GROUND.kinds[kind === 'blood' ? 'bile' : kind];
    const before = own[kind];
    if (!first && before && Math.hypot(p.x - before.x, p.z - before.z) < apart * k) return;
    own[kind] = { x: p.x, z: p.z };
    const size = (first ? wide : each * (0.6 + 0.4 * strong) * rand(0.8, 1.2)) * k;
    const aside = first ? 0 : 0.2 * k;
    const [x, z] = [p.x + rand(-aside, aside), p.z + rand(-aside, aside)];
    if (kind === 'blood') blood.drip({ x, y: p.y + 0.5 * k, z }, { x: 0, y: 0, z: 0 }, blood.kindOf(id), 2 + Math.round(3 * strong), clock);
    else if (snowyAt(x, z)) {
      if (kind === 'soot') pressMelt(x, z, size * 0.5, 0.12 * strong);
      if (kind !== 'rime') marks.lay(kind, x, z, size, clock);
    } else marks.lay(kind, x, z, size, clock);
  }

  const bodied = new Set<Entity>(); // who has been seen in a body of its own, and not as a sprite
  const laid = new Set<Entity>(); // the dead who have come to rest and marked the ground under them

  /** One who died of fire or of the cold: scorched ground or rime under it once it has come to rest, and smoke that stands on what is charred, thinner and thinner. */
  function diedOf(id: Entity, [charred, frozen]: readonly [number, number], k: number, due: (rate: number) => number): void {
    const a = c.actor.get(id);
    if (a?.move !== 'death') return;
    const since = a.frame / SIM.hz;
    const { rests, wide, smoke, smokes, least } = AIL_FX.dead;
    for (let i = due(smoke * charred * Math.min(1, since / 1.2) * Math.max(0, 1 - since / smokes)); i > 0; i--) { // it goes up from two places of it, a thread from each
      const p = some(id, share(id * 0.618 + (Math.random() < 0.65 ? 0 : 0.41)));
      if (p) fx.spawn({ ...p, x: p.x + rand(-0.04, 0.04) * k, z: p.z + rand(-0.04, 0.04) * k, vx: rand(-0.05, 0.05), vy: rand(0.62, 0.8), vz: rand(-0.05, 0.05), life: rand(2.2, 3.2), size: 0.1 * k, grow: 3.4, color: REEK, colorEnd: REEK, alpha: 0.4, shape: 'puff', thick: Math.random() * 0.99, spin: rand(-0.6, 0.6), drag: 0.15 });
    }
    if (since < rests || laid.has(id) || Math.max(charred, frozen) < least) return;
    laid.add(id);
    const at = liesAt(id) ?? c.transform.get(id)?.pos;
    if (!at || inWater(g, id)) return;
    const size = wide * k * (0.7 + 0.3 * Math.max(charred, frozen));
    if (snowyAt(at.x, at.z)) {
      if (charred > frozen) pressMelt(at.x, at.z, size * 0.5, 0.14 * charred);
    } else marks.lay(charred > frozen ? 'soot' : 'rime', at.x, at.z, size, clock);
  }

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

  /** Where what squats on its head sits, and how far above it (of its own size): on a place of its skin, so that it sinks with one that has no neck to bow (the shoggoth) and does not hang in the air over it. */
  function seat(id: Entity): (V3 & { over: number }) | undefined {
    const q = head(id);
    if (!q || drawn.has(id)) return q && { ...q, over: 0.12 };
    const spot = seats.get(id) ?? points.skin(id, q, { x: q.x, y: q.y + 50, z: q.z });
    const on = spot && points.on(id, spot);
    if (!on) return { ...q, over: 0.12 };
    seats.set(id, spot);
    return { ...on, over: 0.03 };
  }

  /** Where the flames stand on it: `n` of its joints, more of its upper ones than its lower, for fire climbs, but never its head alone. Chosen once, so that none leaps from one to another. */
  function rootsOf(id: Entity, n: number): number[] {
    if (drawn.has(id)) return BURNS.slice(0, n).map((j) => (JOINTS.indexOf(j) + 0.5) / JOINTS.length);
    const tried = Array.from({ length: n * 3 }, (_, i) => ({ k: share(id * 0.377 + i * 0.618034), y: 0 }));
    for (const t of tried) t.y = some(id, t.k)?.y ?? 0;
    return tried.sort((a, b) => b.y - a.y).filter((_, i) => i % 2 === 0 || i > n).slice(0, n).map((t) => t.k);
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
  const chip = (p: V3, colour: Rgb, speed: number, glow = false, size = 0.06): void => {
    const [a, t] = [rand(0, Math.PI * 2), rand(-0.2, 1)];
    fx.spawn({ ...p, vx: Math.cos(a) * speed * rand(0.4, 1), vy: t * speed * 0.8, vz: Math.sin(a) * speed * rand(0.4, 1), life: rand(0.4, 0.8), size: size * rand(0.6, 1.3), grow: 0.6, color: colour, glow, shape: 'shard', spin: rand(-10, 10), gravity: 8, drag: 0.7, floor: ground(p.x, p.z), hold: 0.5 });
  };

  /** Which way its head faces, level. */
  const facing = (id: Entity): { x: number; z: number } => {
    const yaw = c.transform.get(id)?.yaw ?? 0;
    return { x: Math.sin(yaw), z: Math.cos(yaw) };
  };
  /** One breath of what it retches, out of its mouth and down. */
  function retch(id: Entity, k: number, strong: number): void {
    const q = head(id);
    if (!q) return;
    const way = facing(id);
    const mouth = { x: q.x + way.x * 0.14 * k, y: q.y - 0.1 * k, z: q.z + way.z * 0.14 * k };
    for (let i = 0; i < Math.round(6 * strong); i++) {
      const out = rand(0.9, 1.9) * strong * k;
      fx.spawn({
        ...mouth, vx: way.x * out + rand(-0.25, 0.25) * k, vy: rand(-0.3, 0.7) * k, vz: way.z * out + rand(-0.25, 0.25) * k, life: 0.9, size: rand(0.06, 0.13) * k, grow: 0.9, color: mixRgb(BILE, WHITE, 0.2), colorEnd: BILE, own: true,
        gravity: 9.8, drag: 0.3, shape: 'gout', stretch: 0.3, thick: Math.random() * 0.999, floor: ground(mouth.x, mouth.z), bounce: 0, hold: 0.8,
      });
    }
  }

  /** One takes hold: once, and plainly. No ring goes out from any of them: each does what it is. */
  const takes: Record<AfflictionId, (id: Entity, p: V3, h: number) => void> = {
    bleed(id, p, h) { // the wound opens on a beat of the heart, and it beats twice more, each weaker
      const colour = bleeds(id);
      const k = Math.sqrt(h / 1.8);
      if (!colour) return void Array.from({ length: 8 }, () => chip(p, TURNED, 2.4 * k));
      const [kind, a] = [blood.kindOf(id), rand(0, Math.PI * 2)];
      if (!inWater(g, id)) blood.pool(p.x, p.z, kind, 1.1 * k, clock);
      AIL_FX.burst.beats.forEach((strong, i) => after(i * AIL_FX.burst.beat, () => {
        const from = (i ? some(id, share(a * 3.7)) : undefined) ?? middle(id) ?? p;
        const way = { x: Math.cos(a + i * 0.5), z: Math.sin(a + i * 0.5) };
        for (let n = 0; n < Math.round(3 * strong); n++) { // a sheet of it, that tears as it flies
          const [out, aside] = [rand(1.6, 3) * strong * k, rand(-0.5, 0.5)];
          fx.spawn({
            ...from, vx: (way.x - way.z * aside) * out, vy: rand(1.4, 2.8) * strong * k, vz: (way.z + way.x * aside) * out, life: rand(0.34, 0.5), hold: 1, size: rand(0.3, 0.46) * strong * k, color: colour, own: true, shape: 'sheet', thick: sheetKind(Math.floor(Math.random() * BLOOD_SHEETS.kinds)),
            stretch: 1.5, gravity: 7, drag: 1.1,
          });
        }
        blood.spray(from, way, kind, Math.round(AIL_FX.burst.drops * strong), 3.4 * k * strong, clock);
        blood.gush(from, way, kind, AIL_FX.burst.gush * k * strong, clock);
      }));
    },
    poison(id, p, h) { // it heaves, and brings up bile; what it breathes out hangs about its knees
      const k = Math.sqrt(h / 1.8);
      for (let i = 0; i < 9; i++) after(0.12 + i * 0.055, () => retch(id, k, i < 5 ? 1 : 0.6));
      for (let i = 0; i < 4; i++) after(0.85 + i * 0.06, () => retch(id, k, 0.5));
      after(0.55, () => { // (where it comes down)
        const [q, way] = [head(id), facing(id)];
        if (!q || inWater(g, id)) return;
        for (const [out, wide] of [[0.75, 1], [1.15, 0.45]] as const) marks.lay('bile', q.x + way.x * out * k + rand(-0.15, 0.15) * k, q.z + way.z * out * k + rand(-0.15, 0.15) * k, AIL_GROUND.kinds.bile.first * wide * k, clock);
      });
      for (let i = 0; i < AIL_FX.burst.puffs; i++) cloud({ x: p.x + rand(-0.4, 0.4) * k, y: ground(p.x, p.z) + rand(0.15, 0.6) * k, z: p.z + rand(-0.4, 0.4) * k }, VAPOUR, 0.34 * k, rand(-0.05, 0.1), 0.34, 2);
    },
    burn(id, p, h) { // it goes up in one rush (its own fire leaps: render/ailShown.ts), and takes what is loose with it
      caught.set(id, clock);
      leavesOn(id, 'soot', 1, Math.sqrt(h / 1.8), true);
      const [k, foot] = [Math.sqrt(h / 1.8), c.transform.get(id)?.pos.y ?? p.y - 1];
      for (let i = 0; i < AIL_FX.burst.sparks; i++) after(rand(0, 0.28), () => {
        const a = rand(0, Math.PI * 2);
        fx.spawn({ x: p.x + Math.cos(a) * 0.35 * k, y: foot + rand(0.1, 0.8) * h, z: p.z + Math.sin(a) * 0.35 * k, vx: Math.cos(a) * 0.5, vy: rand(2.2, 4.6) * k, vz: Math.sin(a) * 0.5, life: rand(0.5, 1.1), size: rand(0.022, 0.045) * k, grow: 0.3, color: [1, 0.8, 0.42],
          colorEnd: [0.8, 0.2, 0.05], glow: true, shape: 'spark', wander: 7, rot: rand(0, 6), drag: 1.3, hold: 0.3 });
      });
      for (let i = 0; i < 6; i++) after(0.18 + i * 0.05, () => cloud({ x: p.x + rand(-0.2, 0.2) * k, y: foot + h * rand(0.95, 1.2), z: p.z + rand(-0.2, 0.2) * k }, SMOKE, 0.42 * k, rand(1.4, 2.4), 0.42, 1.5));
    },
    frost(id, p, h) { // ice shoots up about its feet (render/ails/groundIce.ts) and over it, and what does not hold flies off
      const k = Math.sqrt(h / 1.8);
      const foot = c.transform.get(id)?.pos;
      leavesOn(id, 'rime', 1, k, true);
      if (foot) ice.shoot(foot, c.body.get(id)?.radius ?? 0.4, k, clock);
      for (let i = 0; i < AIL_FX.burst.shards; i++) chip(some(id, Math.random()) ?? p, mixRgb(ICE, WHITE, Math.random() * 0.5), 2.6 * k, i % 3 === 0, 0.075 * k);
      for (let i = 0; i < AIL_FX.burst.puffs; i++) cloud({ x: p.x + rand(-0.3, 0.3) * k, y: ground(p.x, p.z) + rand(0.1, 0.5) * k, z: p.z + rand(-0.3, 0.3) * k }, ICE, 0.34 * k, rand(-0.12, 0.02), 0.3, 1.6);
    },
    delirium() { /* (the body itself comes apart into three and together again: render/ails/, by the leap of render/ailShown.ts; and something sits down on its head: render/ails/squatter.ts) */ },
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
      for (let i = later.length - 1; i >= 0; i--) if (later[i]!.when <= time) later.splice(i, 1)[0]!.go();
      const burning = new Set<Entity>();
      shadows.begin();
      for (const id of ailing()) {
        const s = ailsOn(id)!;
        if (!near(id, eye) || !c.transform.has(id)) continue;
        const h = tall(id);
        const [k, area] = [Math.sqrt(h / 1.8), Math.min(6, h / 1.8)];
        const m = c.mover.get(id);
        const hurries = !!m && Math.hypot(m.vx, m.vz) > 3.5;
        const wrapped = drawn.has(id) || points.height(id) !== undefined; // (it has a body of its own in the picture, whose skin burns: render/ails/)
        if (wrapped) bodied.add(id);
        const unseen = !wrapped && bodied.has(id); // it has one, but out of the picture: nothing is laid about where it only would be, for the dead lie elsewhere than they stood
        if (unseen && c.actor.get(id)?.move === 'death') continue;
        if (dt > 0) for (const kind of ['burn', 'frost', 'poison'] as const) leaves(id, kind, goneOf(id, kind), k);
        if (dt > 0) {
          leavesOn(id, 'rime', s.frost, k);
          leavesOn(id, 'soot', s.burn, k);
          leavesOn(id, 'bile', s.poison, k);
          if (bleeds(id)) leavesOn(id, 'blood', s.bleed, k);
        }
        if (unseen) { // its light still falls into the picture
          if (s.burn > 0) {
            burning.add(id);
            const { light, halo } = AIL_FX.burn;
            const { x, y, z } = c.transform.get(id)!.pos;
            kindle(`ail:${id}`, { x, y: y + h * 0.5 + 0.2, z, kind: 'fire', flame: 0, halo: halo * k, haloGain: 0.35 * s.burn, power: light * s.burn });
          }
          continue;
        }
        if (s.dead[0] + s.dead[1] > 0) diedOf(id, s.dead, k, due);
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
        if (s.delirium > AIL_SHADOW.from) {
          const q = seat(id);
          const size = Math.min(AIL_SHADOW.most, AIL_SHADOW.per * h ** AIL_SHADOW.grows) * (id === g.player.id ? AIL_SHADOW.his : 1);
          if (q) shadows.sit({ x: q.x, y: q.y + size * q.over, z: q.z }, size, (s.delirium - AIL_SHADOW.from) / (1 - AIL_SHADOW.from), share(id * 0.618034));
        } else seats.delete(id);
      }
      shadows.finish();
      ice.update(time);
      marks.update(time);
      for (const id of alight) {
        if (burning.has(id)) continue;
        kindle(`ail:${id}`, null);
        standsOn.delete(id);
        caught.delete(id);
        alight.delete(id);
      }
      for (const id of burning) alight.add(id);
      for (const own of [breaths, trod, seats, bodied]) for (const id of own.keys()) if (!c.transform.has(id)) own.delete(id);
      for (const id of laid) if (c.actor.get(id)?.move !== 'death') laid.delete(id);
    },
  };
}
