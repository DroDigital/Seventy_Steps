/**
 * 2026-12-23, snow that gives way (docs/SURFACE_MAPS.md): what presses it (render/snowField.ts keeps it). Each drawn frame, on a land of snow:
 *  - The boots of the investigator, of a companion and of the people near, as the posed figure has them: a sole below the snow's face presses it that
 *    far, so the print lies under the very boot, a trailing toe draws its line and a run goes deeper. (The figure is set down into it by `sinkOf`,
 *    render/actorViews.ts: it stood on top of it before.)
 *  - Whatever else of a body comes down on it: a knee, a hand, the hips, the back and the head of one who kneels, rolls or lies there.
 *  - The creatures, which are pictures and have no feet to ask, by their stride and their breadth, as render/creatureTracks.ts lays their prints on
 *    other ground; one that crawls or flows leaves a trough. The mounts' wheels where the model has them, and their hooves as they land (`pressHoof`,
 *    render/hoofFx.ts). A creature drawn as its model presses it with its own hands and feet, where and when its clip sets them down
 *    (render/models/modelSteps.ts), but for one that crawls. A blast throws it out of a hole; oil that burns on it melts it; what falls dead there leaves its shape.
 * `snowAt` says where there is snow to press. Read-only on the simulation.
 */
import * as THREE from 'three';
import type { Entity } from '../core/ecs';
import { PUFFS } from '../data/bodyTuning';
import type { Silhouette } from '../data/schema';
import { SNOW } from '../data/snowTuning';
import { SIM } from '../data/tuning';
import type { Game } from '../systems/components';
import { defOf } from '../systems/creatures';
import { chunkContent } from '../world/chunks';
import { groundAt } from '../world/groundKind';
import { segmentDistance } from '../world/roads';
import { chunkOf, realmAt } from '../world/worldMap';
import { inDungeon } from '../world/terrain';
import { BLASTS, type Wave } from './blastWaves';
import type { Figure } from './figures';
import { MODEL_STEPS, stepReader } from './models/modelSteps';
import type { Particles } from './particles';
import { ROLLING } from './rolling';
import { snowAbout } from './snow';
import { crustAt, lumps, snowField } from './snowField';
import { leavesNone } from './traceless';

const smooth = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, t: number): number => a + (b - a) * t;

const known = new Map<number, number>(); // the ground does not change: a place asked about once is known (half a metre a side)
/** How much snow lies at a point: 1 on the open snow, `SNOW.boots.trodden` on a road through it, 0 where there is none. */
export function snowAt(g: Game, x: number, z: number, y?: number): number {
  if (y !== undefined && inDungeon(x, z, y)) return 0; // (under the land, or on a floor of a hollow: none falls there)
  const key = (Math.floor(x * 2) + 65536) * 262144 + Math.floor(z * 2) + 65536;
  let share = known.get(key);
  if (share === undefined) {
    if (known.size > 30000) known.clear();
    const kind = groundAt(g, x, g.world.ground(x, z), z);
    share = kind !== 'snow' ? 0 : chunkContent(chunkOf(x), chunkOf(z)).roads.some((s) => segmentDistance(x, z, s.a, s.b) < s.width / 2) ? SNOW.boots.trodden : 1;
    known.set(key, share);
  }
  return share;
}

/** Whether a land of snow lies within reach of (x, z): its own realm, or one a little way over the border. */
export function snowyAt(x: number, z: number): boolean {
  const reach = SNOW.look.far[1];
  for (const [dx, dz] of [[0, 0], [reach, 0], [-reach, 0], [0, reach], [0, -reach]] as const) if (realmAt(x + dx, z + dz)?.biome.texture === 'snow') return true;
  return false;
}

/** How far a body on foot goes down into the snow at a point (metres), at a pace of `speed`. */
export const sinkOf = (g: Game, x: number, z: number, speed: number, y?: number): number => {
  const share = snowAt(g, x, z, y);
  return share && share * crustAt(x, z) * mix(SNOW.boots.stand, SNOW.boots.run, smooth(2.2, 5.5, speed));
};

/** How far a mount's wheels and hooves do. */
export const rutOf = (g: Game, x: number, z: number, rubber = false, y?: number): number => {
  const share = snowAt(g, x, z, y);
  return share && share * crustAt(x, z) * (rubber ? SNOW.mount.rubber : SNOW.mount.iron);
};

/** A boot, its middle at (x, z), pointing along `yaw`: `heel` and `toe`, how deep each is; `size`, against the investigator's. */
export function pressBoot(x: number, z: number, yaw: number, heel: number, toe: number, size = 1, bare = false): void {
  const B = SNOW.boots;
  const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
  const [ball, back] = [(B.width / 2) * size, B.width * 0.41 * size];
  const half = (B.length / 2) * size;
  const [from, to] = [-half + back, half - ball];
  const reach = half + 0.02;
  const along = (px: number, pz: number): number => Math.min(1, Math.max(0, ((px - x) * s + (pz - z) * c - from) / (to - from)));
  snowField.press({
    x0: x - reach, z0: z - reach, x1: x + reach, z1: z + reach, wall: B.wall, lip: B.lip, spill: B.spill, rough: 0.008,
    inside(px, pz) {
      const t = along(px, pz);
      const [dx, dz] = [px - x - s * mix(from, to, t), pz - z - c * mix(from, to, t)];
      const waist = (bare ? 0.55 : 0.2) * 4 * t * (1 - t) * back * 0.5; // (a bare foot's arch hardly touches)
      return mix(back, ball, t) - waist - Math.hypot(dx, dz);
    },
    depth: (px, pz) => mix(heel, toe, along(px, pz)),
  });
}

/** A round weight come down on the snow, its lowest point `deep` metres in: a knee, a hand, a hip. */
export function pressBall(x: number, z: number, radius: number, deep: number): void {
  const reach = Math.sqrt(Math.max(0, radius * radius - (radius - Math.min(deep, radius)) ** 2));
  if (reach < 0.02) return;
  snowField.press({
    x0: x - reach, z0: z - reach, x1: x + reach, z1: z + reach, wall: SNOW.body.wall * Math.min(1, reach / 0.12), lip: SNOW.body.lip * Math.min(1, reach / 0.1), spill: 0.09, firm: 0.6, rough: 0.012,
    inside: (px, pz) => reach - Math.hypot(px - x, pz - z),
    depth: (px, pz) => deep - radius + Math.sqrt(Math.max(0, radius * radius - (px - x) ** 2 - (pz - z) ** 2)),
  });
}

/** A lane from `a` to `b`, `half` metres to each side: a wheel's rut, a belly's trough. It goes on from what was pressed before it, so nothing is thrown up behind `a`: that fell into the lane again at every step, and it was all scales. */
export function pressLane(a: { x: number; z: number }, b: { x: number; z: number }, half: number, deep: number | ((x: number, z: number) => number), o: { wall: number; lip: number; spill: number; firm?: number; rough?: number }): void {
  const [dx, dz] = [b.x - a.x, b.z - a.z];
  const l2 = dx * dx + dz * dz;
  snowField.press({
    x0: Math.min(a.x, b.x) - half, z0: Math.min(a.z, b.z) - half, x1: Math.max(a.x, b.x) + half, z1: Math.max(a.z, b.z) + half, ...o, depth: deep,
    inside(px, pz) {
      const on = l2 < 1e-8 ? 0 : ((px - a.x) * dx + (pz - a.z) * dz) / l2;
      const t = Math.min(1, Math.max(0, on));
      const e = half - Math.hypot(px - a.x - dx * t, pz - a.z - dz * t);
      return on < 0 && e <= 0 ? -Infinity : e;
    },
  });
}

/** An oval pressed along the way a creature goes. */
function pressOval(x: number, z: number, yaw: number, along: number, across: number, deep: number, lip: number, spill: number, firm = 1): void {
  const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
  const reach = Math.max(along, across);
  snowField.press({
    x0: x - reach, z0: z - reach, x1: x + reach, z1: z + reach, wall: SNOW.creature.wall, lip, spill, firm, rough: 0.014, depth: deep,
    inside(px, pz) {
      const [u, v] = [((px - x) * s + (pz - z) * c) / along, ((px - x) * c - (pz - z) * s) / across];
      return (1 - Math.hypot(u, v)) * across;
    },
  });
}

/** A hole blown in it: ragged, deepest in the middle, what was in it thrown out in clods, farther here than there. */
export function pressBlast(x: number, z: number, radius: number, deep: number): void {
  const [turn, reach] = [(x * 7.3 + z * 3.1) % 6.283, radius * 1.35];
  snowField.press({
    x0: x - reach, z0: z - reach, x1: x + reach, z1: z + reach, wall: radius * 0.85, lip: SNOW.blast.lip, spill: radius * 0.9, clods: 0.13, firm: 0.15, rough: 0.012, depth: deep,
    inside(px, pz) {
      const [dx, dz] = [px - x, pz - z];
      const [a, d] = [Math.atan2(dz, dx) + turn, Math.hypot(dx, dz)];
      const ragged = 0.13 * Math.sin(a * 3) + 0.09 * Math.sin(a * 5 + 1.7) + 0.07 * Math.sin(a * 11 + 0.4); // (its outline's: at the middle there is no way that is another way, and it would be a star)
      return radius * (1 + ragged * Math.min(1, (d / radius) ** 2) + 0.34 * (lumps(px, pz, 0.35) - 0.5)) - d;
    },
  });
}

/** What a body leaves that fell there, `r` metres broad, its head along `yaw`: the trunk, the head, the limbs flung as they fell (by `seed`), none of it with a drawn edge. */
export function pressBody(x: number, z: number, yaw: number, r: number, deep: number, seed: number): void {
  const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
  const at = (along: number, across: number): { x: number; z: number } => ({ x: x + (s * along - c * across) * r, z: z + (c * along + s * across) * r });
  const limb = (from: readonly [number, number], to: readonly [number, number], half: number, share: number): void => {
    const [a, b] = [at(...from), at(...to)];
    const half1 = half * r, reach = half1 * 1.35;
    const [dx, dz] = [b.x - a.x, b.z - a.z], l2 = dx * dx + dz * dz;
    snowField.press({
      x0: Math.min(a.x, b.x) - reach, z0: Math.min(a.z, b.z) - reach, x1: Math.max(a.x, b.x) + reach, z1: Math.max(a.z, b.z) + reach, wall: half1 * 0.8, lip: SNOW.creature.lip * 0.7, spill: SNOW.creature.spill, firm: 0.5, rough: 0.02, clods: 0.1, depth: deep * share,
      inside(px, pz) {
        const t = Math.min(1, Math.max(0, ((px - a.x) * dx + (pz - a.z) * dz) / l2));
        return half1 * (1 + 0.6 * (lumps(px, pz, 0.24) - 0.5)) - Math.hypot(px - a.x - dx * t, pz - a.z - dz * t);
      },
    });
  };
  const fall = (k: number): number => (Math.sin(seed * 12.9898 + k * 78.233) * 43758.5453) % 1; // -1..1, the same for the same body
  limb([-0.45, 0], [0.55, 0], 0.62, 1);
  limb([1.15, 0.12 * fall(1)], [1.25, 0.2 * fall(1)], 0.3, 0.75);
  for (const side of [-1, 1]) {
    limb([0.6, 0.45 * side], [0.45 + 0.75 * fall(3 + side), (1.25 + 0.2 * fall(8 + side)) * side], 0.17, 0.55);
    limb([-0.6, 0.28 * side], [-1.85 + 0.25 * fall(13 + side), (0.45 + 0.35 * fall(18 + side)) * side], 0.21, 0.65);
  }
}

/** What fire has melted, `radius` metres about it: sunk to no even depth, its edge eaten in and out, and nothing thrown up beside it. */
export function pressMelt(x: number, z: number, radius: number, deep: number): void {
  const reach = radius * 1.15;
  snowField.press({
    x0: x - reach, z0: z - reach, x1: x + reach, z1: z + reach, wall: radius * 0.6, lip: 0, spill: 0, firm: 0.9, rough: 0.05,
    inside: (px, pz) => radius * (0.92 + 0.8 * (lumps(px, pz, 0.7) - 0.5) + 0.3 * (lumps(px, pz, 0.21) - 0.5)) - Math.hypot(px - x, pz - z),
    depth: (px, pz) => deep * (0.7 + 0.45 * lumps(px + 9, pz - 4, 0.4)),
  });
}

/** A mount's hoof come down. */
export function pressHoof(g: Game, x: number, z: number, yaw: number): void {
  const deep = rutOf(g, x, z) * (SNOW.mount.hoof / SNOW.mount.iron);
  if (deep) pressOval(x, z, yaw, 0.095, 0.08, deep, SNOW.mount.lip, SNOW.mount.spill);
}

/** What goes on its belly, and what has no weight or no foot to set down. */
const CRAWLS: ReadonlySet<Silhouette> = new Set<Silhouette>(['blob', 'serpent', 'cone']);
const DRIFTS: ReadonlySet<Silhouette> = new Set<Silhouette>(['swarm', 'orb', 'spectre']);

export interface SnowPrints {
  /** Each drawn frame, once the figures are posed: presses what lies on the snow, and brings the snow about the investigator up to date. `time` is render seconds, `alpha` between two ticks. */
  update(time: number, alpha: number): void;
}

export function createSnowPrints(g: Game, figures: () => Iterable<readonly [Entity, Figure]>, particles: Particles): SnowPrints {
  const [B, C, M] = [SNOW.boots, SNOW.creature, SNOW.mount];
  const at = new THREE.Vector3();
  const feet = new Map<THREE.Object3D, { x: number; z: number }>();
  const strides = new Map<Entity, { x: number; z: number; side: number }>();
  const wheels: ({ x: number; z: number; far: number } | null)[] = [];
  const fires = new Map<Entity, number>();
  const contacts = stepReader();
  const blown = new WeakSet<Wave>();
  let [last, seen, motes] = [-1, 0, 0];

  const powder = (x: number, z: number, from: number | undefined, n: number, vx: number, vz: number, up: number): void => {
    const P = PUFFS.snow, y = g.world.ground(x, z, from);
    for (; n > 0 && motes >= 1; n--, motes--) {
      const a = Math.random() * Math.PI * 2, out = 0.2 + 0.7 * Math.random();
      particles.spawn({
        x: x + Math.cos(a) * 0.15, y: y + 0.05, z: z + Math.sin(a) * 0.15, vx: vx + Math.cos(a) * out * up, vy: up * (0.5 + Math.random()), vz: vz + Math.sin(a) * out * up,
        life: mix(P.life[0], P.life[1], Math.random()), size: mix(P.size[0], P.size[1], Math.random()), grow: P.grow, color: [...P.color], alpha: P.alpha, shape: P.shape, gravity: P.gravity, drag: P.drag,
      });
    }
  };

  /** One of the figure's joints, `off` metres along its own up: pressed as a ball of `radius` where it is below the snow's face. */
  const low = (joint: THREE.Object3D, off: number, radius: number): number => {
    const e = joint.matrixWorld.elements;
    const [x, y, z] = [e[12]! + e[4]! * off, e[13]! + e[5]! * off, e[14]! + e[6]! * off];
    const deep = g.world.ground(x, z, y) - (y - radius);
    if (deep < 0.012 || deep > radius * 2) return 0;
    const share = snowAt(g, x, z, y);
    if (share) pressBall(x, z, radius, Math.min(deep, 0.16 * share));
    return share * deep;
  };

  const figure = (f: Figure, dt: number, vx: number, vz: number): void => {
    f.root.updateMatrixWorld(true);
    for (const foot of [f.footR, f.footL]) {
      const e = foot.matrixWorld.elements;
      // the sole's plane: from the ankle down, and a little ahead
      at.set(e[12]! - e[4]! * f.ankle + e[8]! * 0.04, e[13]! - e[5]! * f.ankle + e[9]! * 0.04, e[14]! - e[6]! * f.ankle + e[10]! * 0.04);
      const was = feet.get(foot);
      const pace = was ? Math.hypot(at.x - was.x, at.z - was.z) / dt : 99;
      if (was) [was.x, was.z] = [at.x, at.z];
      else feet.set(foot, { x: at.x, z: at.z });
      const flat = Math.hypot(e[8]!, e[10]!);
      if (flat < 0.35) continue; // (on its toe or in the air: a knee's business)
      const share = snowAt(g, at.x, at.z, at.y);
      if (!share) continue;
      const [ax, az] = [(e[8]! / flat) * 0.13, (e[10]! / flat) * 0.13];
      const tilt = (e[9]! / flat) * 0.13;
      const slack = 1 - smooth(B.drag[0], B.drag[1], pace); // (a boot swinging through it hardly marks it)
      const [heel, toe] = [(g.world.ground(at.x - ax, at.z - az, at.y) - at.y + tilt) * slack, (g.world.ground(at.x + ax, at.z + az, at.y) - at.y - tilt) * slack];
      if (Math.max(heel, toe) < 0.012) continue;
      const most = 0.17 * share;
      pressBoot(at.x, at.z, Math.atan2(e[8]!, e[10]!), Math.min(most, heel), Math.min(most, toe), f.root.scale.x);
    }
    const P = SNOW.body;
    const down = low(f.body, 0, P.hips) + low(f.torso, 0.36, P.chest) + low(f.head, 0.12, P.head);
    for (const joint of [f.kneeR, f.kneeL]) low(joint, 0, P.knee);
    for (const joint of [f.handR, f.handL]) low(joint, -0.06, P.hand);
    const speed = Math.hypot(vx, vz);
    if (down > 0.02 && speed > 1.5) powder(f.root.position.x, f.root.position.z, f.root.position.y, Math.round(Math.random() * 2), vx * 0.35, vz * 0.35, 1); // (a roll goes through it in a cloud)
  };

  const creature = (id: Entity, x: number, y: number, z: number, radius: number, moving: boolean, look: Silhouette | undefined): void => {
    const s = strides.get(id);
    if (!s) return void strides.set(id, { x, z, side: 1 });
    const [dx, dz] = [x - s.x, z - s.z];
    const gone = Math.hypot(dx, dz);
    if (gone > 6 || (!moving && look && !CRAWLS.has(look))) return void Object.assign(s, { x, z });
    const crawls = !!look && CRAWLS.has(look);
    if (gone < (crawls ? 0.12 : 0.45 + 1.1 * radius)) return;
    const deep = Math.min(C.most, C.depth[0] + C.depth[1] * radius) * crustAt(x, z) * snowAt(g, x, z, y);
    if (deep > 0) {
      const yaw = Math.atan2(dx, dz);
      if (crawls) pressLane(s, { x, z }, Math.max(0.12, radius * C.belly), deep, { wall: Math.max(C.wall, radius * 0.25), lip: C.lip * 1.6, spill: C.spill * 1.5, firm: 0.7, rough: 0.03 });
      else {
        const off = (C.off[0] + C.off[1] * radius) * s.side;
        pressOval(x - Math.cos(yaw) * off, z + Math.sin(yaw) * off, yaw, C.along[0] + C.along[1] * radius, C.across[0] + C.across[1] * radius, deep, C.lip, C.spill);
        if (radius > 0.9) powder(x, z, y, 2, 0, 0, 0.8);
      }
    }
    Object.assign(s, { x, z, side: -s.side });
  };

  const roll = (): void => {
    if (ROLLING.serial === seen) return;
    seen = ROLLING.serial;
    wheels.length = ROLLING.wheels.length;
    ROLLING.wheels.forEach((w, i) => {
      const was = wheels[i];
      const gone = was ? Math.hypot(w.x - was.x, w.z - was.z) : 0;
      const deep = w.y - g.world.ground(w.x, w.z, w.y) > 0.12 ? 0 : rutOf(g, w.x, w.z, w.rubber);
      if (!was || gone > 3 || !deep) return void (wheels[i] = { x: w.x, z: w.z, far: 0 });
      if (gone < 0.03) return;
      const [far, dx, dz] = [was.far, (w.x - was.x) / gone, (w.z - was.z) / gone];
      const [bx, bz] = [was.x, was.z];
      const treads = (x: number, z: number): number => (((far + (x - bx) * dx + (z - bz) * dz) * 8 + Math.abs((x - bx) * dz - (z - bz) * dx) * 9 + 1e4) % 1 < 0.42 ? deep * 0.72 : deep); // rubber: bars slanting to the middle
      pressLane(was, w, Math.max(w.half, 0.045), w.rubber ? treads : deep, { wall: M.wall, lip: M.lip, spill: M.spill, rough: 0.006 });
      wheels[i] = { x: w.x, z: w.z, far: far + gone };
    });
  };

  g.events.on('Died', ({ entity }) => {
    const [tr, body, look] = [g.ecs.c.transform.get(entity), g.ecs.c.body.get(entity), defOf(g, entity)?.sprite?.silhouette];
    if (!tr || !body || !g.overworld || !look || DRIFTS.has(look) || Math.abs(tr.pos.y - g.world.ground(tr.pos.x, tr.pos.z, tr.pos.y)) > 0.4) return;
    const share = snowAt(g, tr.pos.x, tr.pos.z, tr.pos.y);
    if (share) pressBody(tr.pos.x, tr.pos.z, tr.yaw + 1.2, 0.2 + body.radius * 0.7, Math.min(0.17, 0.09 + 0.03 * body.radius) * share, entity);
  });

  return {
    update(time, alpha) {
      const dt = last < 0 ? 1 / SIM.hz : Math.min(0.25, Math.max(1e-3, time - last));
      last = time;
      const me = g.ecs.c.transform.get(g.player.id)?.pos;
      if (!me || !g.overworld) return;
      const snowy = snowyAt(me.x, me.z);
      const F = SNOW.fill, w = g.overworld.weather;
      const blowing = w.kind === 'gale' ? F.gale : w.kind === 'storm' ? F.storm : w.kind === 'rain' ? F.rain : F.calm;
      if (snowy) {
        motes = Math.min(26, motes + dt * 40);
        const c = g.ecs.c;
        const drawn = new Set<Entity>();
        for (const [id, f] of figures()) {
          drawn.add(id);
          const tr = c.transform.get(id);
          if (!f.root.visible || !tr || f.rig !== 'humanoid' || Math.hypot(tr.pos.x - me.x, tr.pos.z - me.z) > B.near || (id === g.player.id && g.player.mount.active)) continue;
          if (Math.abs(tr.pos.y - g.world.ground(tr.pos.x, tr.pos.z, tr.pos.y)) < 0.6) figure(f, dt, (tr.pos.x - tr.prev.x) * SIM.hz, (tr.pos.z - tr.prev.z) * SIM.hz);
        }
        for (const [id, body] of c.body) {
          const tr = c.transform.get(id);
          if (!tr || drawn.has(id) || Math.hypot(tr.pos.x - me.x, tr.pos.z - me.z) > SNOW.look.far[1]) continue;
          const look = defOf(g, id)?.sprite?.silhouette;
          if (leavesNone(g, id) || (look && DRIFTS.has(look)) || tr.pos.y - g.world.ground(tr.pos.x, tr.pos.z, tr.pos.y) > 0.4) {
            strides.delete(id);
            continue;
          }
          if (MODEL_STEPS.own.has(id) && !(look && CRAWLS.has(look))) continue; // (its own feet press it, below)
          creature(id, mix(tr.prev.x, tr.pos.x, alpha), tr.pos.y, mix(tr.prev.z, tr.pos.z, alpha), body.radius, Math.hypot(tr.pos.x - tr.prev.x, tr.pos.z - tr.prev.z) * SIM.hz > 0.4, look);
        }
        for (const s of contacts(time)) {
          const [body, look] = [c.body.get(s.id), defOf(g, s.id)?.sprite?.silhouette];
          if (!body || leavesNone(g, s.id) || (look && (DRIFTS.has(look) || CRAWLS.has(look))) || Math.hypot(s.x - me.x, s.z - me.z) > SNOW.look.far[1]) continue;
          const deep = Math.min(C.most, C.depth[0] + C.depth[1] * body.radius) * crustAt(s.x, s.z) * snowAt(g, s.x, s.z, c.transform.get(s.id)?.pos.y);
          if (deep > 0) pressOval(s.x, s.z, s.yaw, C.along[0] + C.along[1] * s.radius, C.across[0] + C.across[1] * s.radius, deep, C.lip, C.spill);
        }
        for (const id of strides.keys()) if (!c.body.has(id)) strides.delete(id);
        for (const foot of feet.keys()) if (feet.size > 80) feet.delete(foot);
        roll();
        for (const wave of BLASTS.waves) {
          if (blown.has(wave)) continue;
          blown.add(wave);
          const share = wave.s < SNOW.blast.from ? 0 : snowAt(g, wave.x, wave.z, wave.y);
          if (!share) continue;
          const k = smooth(SNOW.blast.from, 1, wave.s);
          const r = mix(SNOW.blast.radius[0], SNOW.blast.radius[1], k);
          pressBlast(wave.x, wave.z, r, mix(SNOW.blast.depth[0], SNOW.blast.depth[1], k) * share);
          powder(wave.x, wave.z, wave.y, 4 + Math.round(8 * k), 0, 0, 1.4 + 1.6 * k);
        }
        for (const [id, h] of c.hazard) {
          const p = h.fire && c.transform.get(id)?.pos;
          if (!p) continue;
          const born = fires.get(id) ?? (fires.set(id, time), time);
          const deep = SNOW.melt.depth * Math.min(1, (time - born) / SNOW.melt.seconds) * snowAt(g, p.x, p.z, p.y);
          if (deep > 0.01) pressMelt(p.x, p.z, h.radius, deep);
        }
        for (const id of fires.keys()) if (!c.hazard.has(id)) fires.delete(id);
      }
      snowAbout(me.x, me.z, snowy, dt, 1 + (blowing - 1) * w.amount);
    },
  };
}
