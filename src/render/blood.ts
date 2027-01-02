/**
 * Blood (round 113; render only, read-only on the simulation): every blow that lands on a body that bleeds throws its blood out of the
 * wound (data/gore.ts; what each kind of blow throws, woundBurst.ts), first as one torn sheet (bloodSheets.ts), then in ropes and drops that
 * fly, fall and leave each its own mark where they come down, on the ground, on water or on a wall (bloodFlight.ts). A killing cut spurts from the body for a moment and the piece
 * leaves a trail; a body that dies leaves a pool spreading under it. A dry thing (a mummy, a sorcerer of dust, stone) puffs, flakes and
 * leaves pale dust instead. Off with the Gore setting, none of it is drawn.
 */

import type { Entity } from '../core/ecs';
import type { V3 } from '../core/geom';
import { BLOOD_SHEETS } from '../data/bloodSheets';
import { BLOOD, BURSTS, GORE_FX, goreOf, isWet, type BloodKind } from '../data/gore';
import { matterOf, type Matter } from '../data/impact';
import type { Game } from '../systems/components';
import { MODEL_PREFIX } from '../systems/creatures';
import { isPilot } from '../systems/seats';
import { FALLS, landing, wallAhead, type Landing, type WallFace } from './bloodFlight';
import type { BloodMark, BloodPools } from './bloodPools';
import { sheetKind } from './bloodSheets';
import { matterOf as colourOfMatter } from './creatureMatter';
import { hasBody } from './fromBody';
import { WOUNDS } from './models/modelBlows';
import { mixRgb, scaleRgb, type Rgb } from './palette';
import type { Particles } from './particles';
import type { Gobbets } from './physics/gobbets';
import { waterOver } from '../systems/wet';
import { woundPoint } from './wound';
import { woundBurst, type Flung, type WoundBurst } from './woundBurst';

/** The Gore setting, read each frame (main.ts): off, no cut, no blood. */
export const GORE_SETTING = { on: true };

const rand = (a: number, b: number): number => a + (b - a) * Math.random();
const within = ([a, b]: readonly [number, number]): number => rand(a, b);
const WHITE: Rgb = [1, 1, 1];

const keyOf = (g: Game, id: Entity): string | undefined => {
  const model = g.ecs.c.model.get(id);
  return model?.startsWith(MODEL_PREFIX) ? model.slice(MODEL_PREFIX.length) : undefined;
};
/** The blood `id` spills, 'none' for what does not bleed. */
export const bloodOf = (g: Game, id: Entity): BloodKind => {
  if (isPilot(g, id)) return 'red';
  const key = keyOf(g, id);
  return key === undefined ? 'none' : goreOf(key)[1];
};
/** Whether a blow on `id` is shown by its blood now, and needs no other sign of it. */
export const bleedsNow = (g: Game, id: Entity): boolean => GORE_SETTING.on && bloodOf(g, id) !== 'none';

/** What one drop of blood that flies is like: metres across its head, and across the mark it leaves (0: none). */
export interface Drop { rope?: boolean; size: number; mark: number }

export interface Blood {
  /** The blood a creature (or the investigator) spills, 'none' for what does not bleed. */
  kindOf(id: Entity): BloodKind;
  colourOf(kind: BloodKind): Rgb;
  /** What a blow throws out of a body, and what that leaves about it; `matter`, the colour of the body's own bits. */
  burst(b: WoundBurst, kind: BloodKind, time: number, matter?: Rgb): void;
  /** One drop let go at `at` with `v` m/s. */
  drop(at: V3, v: V3, kind: BloodKind, d: Drop, time: number): void;
  /** Drops thrown from `at` along `dir` (level), `count` of them at up to `speed` m/s. */
  spray(at: V3, dir: { x: number; z: number }, kind: BloodKind, count: number, speed: number, time: number): void;
  /** A spurt from `at` for GORE_FX.gush seconds, upward and along `dir`. */
  gush(at: V3, dir: { x: number; z: number }, kind: BloodKind, size: number, time: number): void;
  /** A few drops let go at `at` with `v` m/s, which leave their own small marks: a wound's trail. */
  drip(at: V3, v: V3, kind: BloodKind, count: number, time: number): void;
  /** What flew from `at` along `dir` (a unit vector) lies on the wall it met, if there is one near enough. */
  wall(at: V3, dir: { x: number; z: number }, kind: BloodKind, size: number, time: number): void;
  /** What a bleeding body leaves on the ground it slid over, from one place to the next. */
  smear(from: { x: number; z: number }, to: { x: number; z: number }, kind: BloodKind, wide: number, time: number): void;
  /** What a blade throws off its end as it leaves the wound at `at`, going along `dir`: a line of drops, each its own small mark on the ground. */
  cast(at: V3, dir: V3, kind: BloodKind, heavy: boolean, time: number): void;
  /** Lumps of flesh and splinters of bone torn out at `at` and thrown along `dir`, `size` times as large as they are. */
  lumps(at: V3, dir: { x: number; z: number }, kind: BloodKind, matter: Matter, count: number, time: number, size?: number): void;
  /** A pool spreading under (x, z), `size` metres across when whole. */
  pool(x: number, z: number, kind: BloodKind, size: number, time: number, grow?: number, from?: number): void;
  update(time: number): void;
  /** The particles it throws, which a form's mist is shed into as well (render/models/formViews.ts). */
  readonly fx: Particles;
}

export function createBlood(g: Game, fx: Particles, pools: BloodPools, gobbets?: Gobbets): Blood {
  const c = g.ecs.c;
  const ground = (x: number, z: number, y?: number): number => (fx.ground ?? g.world.ground)(x, z, y);
  /** The top of the water that stands over the ground there; null: it is dry. */
  const water = (x: number, z: number, y?: number): number | null => {
    const top = waterOver(g, x, z, y);
    return top !== null && top > ground(x, z, y) + 0.03 ? top : null;
  };
  const due: { at: number; what: () => void }[] = []; // what is still to leave a wound, or to come down
  const gushes: { until: number; at: V3; dir: { x: number; z: number }; kind: BloodKind; size: number; next: number }[] = [];
  let off = false; // the Gore setting is off, and its blood has been taken away
  let now = 0; // seconds, the picture's clock

  const kindOf = (id: Entity): BloodKind => bloodOf(g, id);
  const colour = (kind: BloodKind): Rgb => (kind === 'none' ? [0, 0, 0] : BLOOD[kind]);
  /** As it is in the air: the light goes through it. (Where it is wet or thick, the shader says: shaders/particleMasks.ts `bloodSheen`.) */
  const flying = (kind: BloodKind): Rgb => scaleRgb(colour(kind), BURSTS.bright * rand(0.82, 1.1));
  const mark = (m: Omit<BloodMark, 'color' | 'wet' | 'grow' | 'life'> & { grow?: number; life?: number }, kind: BloodKind, time: number): void =>
    pools.lay({ grow: 0.1, life: GORE_FX.spatterLife, ...m, color: colour(kind), wet: isWet(kind) }, time);
  /** Blood on a wall's face, `size` metres across. */
  const onWall = (w: Pick<WallFace, 'nx' | 'nz'>, at: V3, kind: BloodKind, size: number, time: number): void =>
    mark({ x: at.x, y: at.y - 0.1 * size, z: at.z, normal: { x: w.nx, y: 0, z: w.nz }, size, kind: 1, yaw: 0, grow: 0.05, life: GORE_FX.poolLife }, kind, time);

  /** One drop lets go at `time`: it flies till it comes down, and its mark is there. Says where that is. */
  function fly(at: V3, v: V3, kind: BloodKind, d: Drop, time: number, wall?: WallFace): Landing {
    const l = landing(at, v, ground, water, wall);
    const { size, stretch } = d.rope ? BURSTS.rope : BURSTS.drop;
    fx.spawn({
      ...at, vx: v.x, vy: v.y, vz: v.z, gravity: FALLS, life: l.t + 0.03, hold: 0.97, size: d.size, color: flying(kind), own: true,
      shape: 'gout', stretch: within(stretch) * Math.sqrt(size[0] / d.size), thick: Math.random() * 0.999, floor: l.on === 'wall' ? undefined : l.y, bounce: 0,
    });
    if (d.mark <= 0) return l;
    const yaw = Math.atan2(v.x, v.z);
    due.push({ at: time + l.t, what: () => {
      if (l.on === 'wall') onWall(wall!, l, kind, d.mark * 1.3, time + l.t);
      else if (l.on === 'water') mark({ x: l.x, z: l.z, y: l.y, size: d.mark * BURSTS.water.wider, kind: 0, yaw, grow: 1.4, life: BURSTS.water.life }, kind, time + l.t);
      else mark({ x: l.x, z: l.z, from: l.y, size: d.mark, kind: d.rope ? 1 : 0, yaw }, kind, time + l.t); // (a rope of it falls apart as it lands, a drop leaves one spot)
    } });
    return l;
  }

  /** What is no drop: the first splash of it, mist, dust, and the torn bits. */
  function bitOf(f: Flung, kind: BloodKind, wet: number, matter: Rgb): void {
    const { at, v } = f;
    if (f.sort === 'sheet' || f.sort === 'burst') {
      const { life, long, drag, falls } = BURSTS.torn;
      fx.spawn({
        ...at, vx: v.x, vy: v.y, vz: v.z, drag, gravity: falls, life: within(life), hold: 1, size: f.size, color: flying(kind), own: true, shape: f.sort, thick: sheetKind(Math.floor(Math.random() * BLOOD_SHEETS.kinds)),
        ...(f.sort === 'sheet' ? { stretch: long } : { rot: rand(0, 6.28) }),
      });
      return;
    }
    if (f.sort === 'bit') {
      fx.spawn({
        ...at, vx: v.x, vy: v.y, vz: v.z, gravity: FALLS, drag: 0.3, life: rand(1, 1.7), hold: 0.8, size: f.size, shape: 'shard', spin: rand(-16, 16), rot: rand(0, 6.28), own: true,
        color: scaleRgb(mixRgb(matter, scaleRgb(colour(kind), BURSTS.bright), wet * rand(0.6, 1.3)), rand(0.75, 1.2)), floor: ground(at.x, at.z, at.y) + f.size * 0.3, bounce: 0.28,
      });
      return;
    }
    const { grow, life, alpha } = f.sort === 'mist' ? BURSTS.mist : BURSTS.dust;
    const col = f.sort === 'mist' ? scaleRgb(colour(kind), BURSTS.mist.dark) : scaleRgb(mixRgb(colour(kind), WHITE, rand(0, 0.12)), BURSTS.dust.dark);
    fx.spawn({ ...at, vx: v.x, vy: v.y, vz: v.z, drag: 3.2, gravity: f.sort === 'dust' ? 0.7 : 1.5, life: within(life), size: f.size, grow, color: col, alpha, shape: 'puff', thick: Math.random() * 0.999, rot: rand(0, 6.28), spin: rand(-1, 1) });
  }

  const blood: Blood = {
    fx,
    kindOf,
    colourOf: colour,
    burst(b, kind, time, matter) {
      if (!GORE_SETTING.on || kind === 'none') return;
      const dry = !isWet(kind);
      const { marks } = BURSTS;
      const own = matter ?? mixRgb(colour(kind), WHITE, 0.25);
      const wet = b.matter ? BURSTS.bits[b.matter].wet : 0;
      const all = woundBurst(b, dry, Math.random);
      const drops = all.filter((f) => f.sort === 'rope' || f.sort === 'drop');
      const way = drops.reduce((s, f) => ({ x: s.x + f.v.x, z: s.z + f.v.z }), { x: 0, z: 0 });
      const face = dry ? undefined : wallAhead(g.world, b.at, way);
      for (const f of all) {
        const leaves = f.sort === 'rope' ? within(marks.rope) : Math.random() < marks.every ? within(marks.drop) : 0;
        const go = (): void => {
          if (f.sort === 'rope' || f.sort === 'drop') fly(f.at, f.v, kind, { rope: f.sort === 'rope', size: f.size, mark: leaves }, time + f.after, face);
          else bitOf(f, kind, wet, own);
        };
        if (f.after < 0.01) go();
        else due.push({ at: time + f.after, what: go });
      }
      const hard = Math.min(1, b.weight + (b.kill ? 0.35 : 0)) * (b.spent ? 0.5 : 1);
      const yaw = Math.atan2(way.x || b.way.x, way.z || b.way.z);
      if (dry) {
        mark({ x: b.at.x + Math.sin(yaw) * 0.4, z: b.at.z + Math.cos(yaw) * 0.4, from: b.at.y, size: 0.4 + 0.5 * hard, kind: 1, yaw }, kind, time);
        return;
      }
      if (b.how === 'stab' || b.how === 'shot') return;
      const main = marks.main[0] + (marks.main[1] - marks.main[0]) * hard;
      if (face) onWall(face, face, kind, main * (1 - 0.25 * (face.far / GORE_FX.walls)), time + 0.05);
      if (hard > 0.5) blood.wall(b.at, { x: -b.out.x, z: -b.out.z }, kind, main * 0.8, time); // (and some goes on behind it)
      const middle = drops.map((f) => landing(f.at, f.v, ground, water)).reduce((s, l) => ({ x: s.x + l.x / drops.length, z: s.z + l.z / drops.length, t: s.t + l.t / drops.length }), { x: 0, z: 0, t: 0 });
      if (!face && drops.length > 8 && water(middle.x, middle.z, b.at.y) === null) due.push({ at: time + middle.t, what: () => mark({ x: middle.x, z: middle.z, from: b.at.y, size: main, kind: 1, yaw }, kind, time + middle.t) });
    },
    drop(at, v, kind, d, time) {
      if (GORE_SETTING.on && isWet(kind)) fly(at, v, kind, d, time);
    },
    spray(at, dir, kind, count, speed, time) {
      if (!GORE_SETTING.on || kind === 'none') return;
      const yaw = Math.atan2(dir.x, dir.z);
      for (let i = 0; i < count; i++) {
        const a = yaw + rand(-0.7, 0.7);
        const s = rand(0.35, 1) * speed;
        const v = { x: Math.sin(a) * s, y: rand(0.4, 2.6), z: Math.cos(a) * s };
        if (!isWet(kind)) bitOf({ sort: 'dust', after: 0, at, v, size: within(BURSTS.dust.size) * 0.7 }, kind, 0, colour(kind));
        else fly(at, v, kind, i % 3 === 0 ? { rope: true, size: within(BURSTS.rope.size), mark: within(BURSTS.marks.rope) } : { size: within(BURSTS.drop.size), mark: within(BURSTS.marks.drop) }, time);
      }
    },
    drip(at, v, kind, count, time) {
      if (!GORE_SETTING.on || !isWet(kind)) return;
      for (let i = 0; i < count; i++) {
        const w = { x: v.x * rand(0.8, 1.15) + rand(-0.12, 0.12), y: v.y * rand(0.8, 1.15), z: v.z * rand(0.8, 1.15) + rand(-0.12, 0.12) };
        const driven = Math.hypot(v.x, v.y, v.z) > 1;
        fly(at, w, kind, { rope: driven, size: within(driven ? BURSTS.rope.size : BURSTS.drop.size), mark: driven ? rand(0.1, 0.24) : rand(0.06, 0.15) }, time);
      }
    },
    wall(at, dir, kind, size, time) {
      if (!GORE_SETTING.on || !isWet(kind)) return;
      const face = wallAhead(g.world, { x: at.x, y: at.y + rand(-0.1, 0.25), z: at.z }, dir);
      if (face) onWall(face, face, kind, size * (1 - 0.25 * (face.far / GORE_FX.walls)), time);
    },
    smear(from, to, kind, wide, time) {
      if (!GORE_SETTING.on || !isWet(kind)) return;
      const far = Math.hypot(to.x - from.x, to.z - from.z);
      mark({ x: (from.x + to.x) / 2, z: (from.z + to.z) / 2, size: Math.max(wide, far * 1.6), kind: 1, yaw: Math.atan2(to.x - from.x, to.z - from.z), life: GORE_FX.poolLife }, kind, time);
    },
    cast(at, dir, kind, heavy, time) {
      if (!GORE_SETTING.on || !isWet(kind)) return;
      const n = GORE_FX.cast[heavy ? 1 : 0];
      for (let i = 0; i < n; i++) {
        const s = 1.4 + (4.4 * (i + rand(0, 0.8))) / n; // (the last to leave goes furthest: they come down in a line)
        const v = { x: dir.x * s + rand(-0.2, 0.2), y: Math.max(-0.5, dir.y * s * 0.5) + rand(0.5, 1.5), z: dir.z * s + rand(-0.2, 0.2) };
        const leaves = time + 0.1 + (0.1 * i) / n; // (as the blade goes on)
        due.push({ at: leaves, what: () => void fly(at, v, kind, { size: within(BURSTS.drop.size), mark: rand(0.05, 0.13) }, leaves) });
      }
    },
    lumps(at, dir, kind, matter, count, time, size = 1) {
      if (GORE_SETTING.on && isWet(kind)) gobbets?.tear(at, dir, matter, colour(kind), count, time, size);
    },
    gush(at, dir, kind, size, time) {
      if (!GORE_SETTING.on || kind === 'none') return;
      gushes.push({ until: time + GORE_FX.gush, at: { ...at }, dir, kind, size, next: time });
    },
    pool(x, z, kind, size, time, grow = GORE_FX.poolGrow, from) {
      if (!GORE_SETTING.on || !isWet(kind)) return; // (dust does not run: it lies where it was strewn)
      const top = water(x, z, from);
      if (top !== null) mark({ x, z, y: top, size: size * BURSTS.water.wider, kind: 0, yaw: 0, grow: grow * 1.5, life: grow * 1.5 + BURSTS.water.life }, kind, time); // (it spreads on it, and is gone)
      else mark({ x, z, from, size, kind: 0, yaw: 0, grow, life: GORE_FX.poolLife }, kind, time);
    },
    update(time) {
      now = time;
      if (!GORE_SETTING.on) { // turned off: what is still to fall or spurt goes, and the blood laid goes once (round 113)
        if (!off) {
          off = true;
          due.length = 0;
          gushes.length = 0;
          pools.clearBlood();
        }
        pools.update(time);
        return;
      }
      off = false;
      for (let i = due.length - 1; i >= 0; i--) {
        if (due[i].at > time) continue;
        const [{ what }] = due.splice(i, 1);
        what();
      }
      for (let i = gushes.length - 1; i >= 0; i--) {
        const s = gushes[i];
        if (time >= s.until) {
          gushes.splice(i, 1);
          continue;
        }
        if (time < s.next) continue;
        s.next = time + 0.03;
        const left = (s.until - time) / GORE_FX.gush; // it weakens
        const k = Math.max(0.6, Math.min(2.5, s.size));
        const wet = isWet(s.kind);
        for (let n = wet ? GORE_FX.gushes : 1; n > 0; n--) {
          const v = { x: s.dir.x * rand(0.4, 1.4) * k + rand(-0.4, 0.4), y: rand(1.5, 3.4) * left * Math.sqrt(k), z: s.dir.z * rand(0.4, 1.4) * k + rand(-0.4, 0.4) };
          if (wet) fly(s.at, v, s.kind, { rope: Math.random() < 0.6, size: within(BURSTS.rope.size) * Math.sqrt(k), mark: rand(0.06, 0.2) }, time);
          else bitOf({ sort: 'dust', after: 0, at: s.at, v, size: within(BURSTS.dust.size) * 0.8 }, s.kind, 0, colour(s.kind));
        }
      }
      pools.update(time);
    },
  };

  g.events.on('Hit', (e) => { // on what is not drawn as its model, or is one that nothing parts: the others bleed from where they were met (models/modelGore.ts), the investigator too (struckWounds.ts)
    if (!GORE_SETTING.on || e.lingering || e.damage <= 0 || !WOUNDS.has(e.outcome)) return;
    const [kind, key] = [kindOf(e.target), keyOf(g, e.target)];
    if (kind === 'none' || key === undefined || (hasBody(e.target) && goreOf(key)[0] !== 'none') || !c.transform.has(e.attacker)) return;
    const w = woundPoint(g, e.target, e.attacker, 0.25);
    if (!w) return;
    blood.burst({
      at: w.at, way: { x: w.dx, y: 0, z: w.dz }, out: { x: -w.dx, y: 0.2, z: -w.dz }, how: isPilot(g, e.attacker) ? 'cut' : 'crush', weight: Math.min(1, e.damage / 60), kill: e.outcome === 'kill',
      tall: (c.body.get(e.target)?.aimHeight ?? 1.1) * 1.6, matter: matterOf(key),
    }, kind, now, colourOfMatter(g, e.target));
  });

  return blood;
}
