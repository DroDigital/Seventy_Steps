/**
 * What the limbs on the investigator do of themselves (docs/OUTSIDENESS.md 7.3; the numbers: data/limbStirs.ts; how it looks: render/limbStirs.ts). From the Oath
 * on, and only while that step holds, one of them stirs every few minutes of play: oftener with a later stage and with a failing mind, never
 * twice within a minute, and at no time anybody could name beforehand. What it does goes by what is about him, never the same twice
 * running; if nothing about him suits, it waits until something does. Nobody asks for it, and it asks nothing of him: no move of his is begun, held up
 * or broken off by it. In a fight it is one weak blow at what has come up on his left or behind him. Once he is below the Oath again it is over at once.
 * The clock is kept in the save. Whoever has none of them draws nothing from the game's chance, and fights to the last draw as before. Pure: no Three.js.
 */

import type { Entity } from '../core/ecs';
import { distXZ, wrapAngle, yawOf, type V3 } from '../core/geom';
import type { HitDef } from '../data/moves';
import { COVERS, RAPS, STIR_DEFS, STIR_KINDS, STIRS, type StirKind } from '../data/limbStirs';
import { LOOT } from '../data/foeLoot';
import { SIM } from '../data/tuning';
import { WEAPONS } from '../data/weapons';
import { breakablesNear, breakDef, breakableOf } from '../world/breakables';
import { hasLineOfSight, raycast } from '../world/colliders';
import { coveredAt } from '../world/openings';
import { edge } from './arms';
import { isBroken, strikeThing } from './breakables';
import { strike } from './combat';
import { isAbsent, type Game } from './components';
import { lanternLit, lanternOf } from './lanternLight';
import { outsideStage } from './outsideness';
import { hostId } from './seats';
import { strikeAt } from './stance';
import { targetsOf } from './targets';
import { walled } from './walled';

/** One of them at something. */
export interface Stir {
  kind: StirKind;
  at: number; // frames since it began
  seed: number; // no two go the same way
  spot: V3 | null; // the place it is at, in the world; null for what is at him himself
  way: { x: number; z: number } | null; // out of the wall it feels along
  target: Entity | null;
  thing: string | null; // what it pushes over (world/breakables.ts)
  from: { x: number; z: number }; // where he stood as it began
  errs: boolean;
  hit: boolean; // it has found what it struck at
  over: number; // frames since it let go before its time, -1 while it has not
}

/** The clock, as the save has it: seconds since the last, and how far on the next is, of how far it is to come. */
export interface Stirring { since: number; gone: number; due: number; last: StirKind | null }

interface Slain { id: Entity; at: V3; frame: number; tall: number }
interface State { now: Stir | null; slain: Slain[]; waits: number }

const states = new WeakMap<Game, State>();
const of = (g: Game): State => {
  let s = states.get(g);
  if (!s) states.set(g, (s = { now: null, slain: [], waits: 0 }));
  return s;
};

/** What one of them is at, for the picture of it and the sound. */
export const stirNow = (g: Game): Stir | null => states.get(g)?.now ?? null;

/** How far what it does is heard this step, metres (perception.ts). */
export const stirHeard = (g: Game): number => {
  const x = states.get(g)?.now;
  if (!x || x.over >= 0) return 0;
  const { does } = STIR_DEFS[x.kind];
  const loud = x.kind === 'topple' ? x.at >= does && x.at < does + 3 : x.kind === 'knock' && RAPS.some((r) => x.at >= does + r && x.at < does + r + 2);
  return loud ? STIRS.heard : 0;
};

/** Minutes to the next, in the mean, at a stage and with so much of the mind left. */
export function meanOf(stage: 3 | 4 | 5, sanity: number): number {
  const [sound, lost] = STIRS.mean[stage];
  return lost + (sound - lost) * Math.min(1, Math.max(0, sanity / 100));
}

const fresh = (g: Game): Stirring => ({ since: 0, gone: 0, due: g.rng() * 2, last: null });

/** The clock out of a save; undefined where there was none, or it does not read (it begins anew). */
export function stirringFrom(kept: unknown): Stirring | undefined {
  const k = kept as Partial<Stirring> | null | undefined;
  if (!k || ![k.since, k.gone, k.due].every((n) => typeof n === 'number' && Number.isFinite(n) && n >= 0)) return undefined;
  return { since: k.since!, gone: Math.min(2, k.gone!), due: Math.min(2, k.due!), last: STIR_KINDS.includes(k.last!) ? k.last! : null };
}

/** Time that counts: he is in play, on his own feet and his own master. */
function inPlay(g: Game): boolean {
  const p = g.player;
  const a = g.ecs.c.actor.get(hostId(g));
  return !g.cutscene && p.listening === null && !p.kneeling && !p.falling && !p.knock && !p.helm && !p.mount.active && !p.fogPass && !p.gatePass && !!a && a.move !== 'death' && (g.ecs.c.health.get(hostId(g))?.hp ?? 0) > 0;
}

/** Whether anything hunts him near by. */
function fighting(g: Game, me: V3): boolean {
  const c = g.ecs.c;
  for (const [e, f] of c.fight) if (f.engaged && (c.health.get(e)?.hp ?? 0) > 0) return true;
  for (const [e, br] of c.brain) if (br.state === 'engage' && br.def.archetype !== 'ally' && distXZ(c.transform.get(e)!.pos, me) < STIRS.fight && (c.health.get(e)?.hp ?? 0) > 0) return true;
  return false;
}

/** Degrees to the left of where he faces at which `at` lies, -180 to 180. */
const leftOf = (me: V3, yaw: number, at: { x: number; z: number }): number => (wrapAngle(yawOf(at.x - me.x, at.z - me.z) - yaw) * 180) / Math.PI;
/** Its own side: his left, and behind him. */
const itsSide = (deg: number): boolean => deg >= STIRS.strike.from || deg <= -140;

type Found = Partial<Pick<Stir, 'spot' | 'way' | 'target' | 'thing'>>;

/** What is about him that a kind needs; null where there is none. */
function finds(g: Game, kind: StirKind, me: V3, yaw: number): Found | null {
  const c = g.ecs.c;
  const id = hostId(g);
  const nearest = (list: Iterable<readonly [Entity, number]>): Entity | null => {
    let [best, far]: [Entity | null, number] = [null, Infinity];
    for (const [e, d] of list) if (d < far) [best, far] = [e, d];
    return best;
  };
  switch (kind) {
    case 'strike': {
      const near: [Entity, number][] = [];
      for (const e of targetsOf(g, id)) {
        const at = strikeAt(g, e, me);
        if (at && at.gap <= STIRS.strike.near && c.combatant.get(e)?.faction === 'enemy' && itsSide(leftOf(me, yaw, at)) && !walled(g, id, e, me.y + 1)) near.push([e, at.gap]);
      }
      const target = nearest(near);
      return target === null ? null : { target };
    }
    case 'snuff':
      return lanternLit(g) ? {} : null;
    case 'topple': {
      const [from, to] = STIRS.thing;
      for (const b of breakablesNear(me.x, me.z, to)) {
        const d = Math.hypot(b.x - me.x, b.z - me.z);
        if (!breakDef(b).light || isBroken(g, b.key) || d < from || d > to || Math.abs(b.y - me.y) > 1.3 || Math.abs(leftOf(me, yaw, b) - 70) > 95) continue;
        return { thing: b.key, spot: { x: b.x, y: b.y + b.h * 0.8, z: b.z } };
      }
      return null;
    }
    case 'knock':
    case 'feel': {
      for (const turn of [1.57, 1.2, 1.95]) {
        const [dx, dz] = [Math.sin(yaw + turn), Math.cos(yaw + turn)];
        const at = (y: number): number => STIRS.wall * 1.6 * raycast(g.world, { x: me.x, y: me.y + y, z: me.z }, { x: me.x + dx * STIRS.wall * 1.6, y: me.y + y, z: me.z + dz * STIRS.wall * 1.6 }, (w) => !w.low && !w.fall);
        const d = at(1.25);
        if (d > STIRS.wall || Math.abs(at(1.7) - d) > 0.2 || Math.abs(at(0.8) - d) > 0.2) continue; // (a wall, and no rail or boulder)
        return { spot: { x: me.x + dx * d, y: me.y + 1.25, z: me.z + dz * d }, way: { x: -dx, z: -dz } };
      }
      return null;
    }
    case 'fetch': {
      const [from, to] = STIRS.loot;
      const near: [Entity, number][] = [];
      for (const [e, l] of c.loot) {
        const p = c.transform.get(e)!.pos;
        const d = distXZ(p, me);
        if (l.place || g.frame < l.land + LOOT.settle || d < from || d > to || Math.abs(p.y - me.y) > 1) continue;
        near.push([e, d]);
      }
      const target = nearest(near);
      return target === null ? null : { target, spot: { ...c.transform.get(target)!.pos } };
    }
    case 'warn': {
      const near: [Entity, number][] = [];
      for (const [e, br] of c.brain) {
        if (br.state === 'engage' || br.state === 'hidden' || br.def.archetype === 'ally' || isAbsent(g, e) || c.phantom.has(e) || c.combatant.get(e)?.faction !== 'enemy' || (c.health.get(e)?.hp ?? 0) <= 0) continue;
        const p = c.transform.get(e)!.pos;
        const d = distXZ(p, me);
        if (d < STIRS.unseen[0] || d > STIRS.unseen[1] || Math.abs(leftOf(me, yaw, p)) < 75) continue; // (what is before him he sees himself)
        if (hasLineOfSight(g.world, { x: me.x, y: me.y + 1.4, z: me.z }, { x: p.x, y: p.y + 1, z: p.z })) near.push([e, d]);
      }
      const target = nearest(near);
      return target === null ? null : { target };
    }
    case 'point':
      return coveredAt(me.x, me.y + 1, me.z) ? null : {};
    case 'close': {
      const s = of(g).slain.find((x) => g.frame - x.frame < STIRS.slain.seconds * SIM.hz && g.frame - x.frame > SIM.hz * 2 && distXZ(x.at, me) < STIRS.slain.near && Math.abs(leftOf(me, yaw, x.at) - 70) < 95);
      return s ? { target: s.id, spot: { ...s.at } } : null; // (where the face has come to lie only the picture knows: render/models/fallenFaces.ts)
    }
    case 'hide': {
      for (const e of c.npc.keys()) if (!isAbsent(g, e) && distXZ(c.transform.get(e)!.pos, me) < STIRS.people) return {};
      return null;
    }
    case 'fidget':
      return {};
  }
}

/** One that fits what is about him, or none. */
function choose(g: Game, stage: number, last: StirKind | null): [StirKind, Found] | null {
  const id = hostId(g);
  const { pos: me, yaw } = g.ecs.c.transform.get(id)!;
  const m = g.ecs.c.mover.get(id);
  const a = g.ecs.c.actor.get(id)!;
  const fight = fighting(g, me);
  const calm = !a.move && !a.guard && !a.frozen;
  const strolls = Math.hypot(m?.vx ?? 0, m?.vz ?? 0) < 0.6;
  const fits: [StirKind, Found, number][] = [];
  for (const kind of STIR_KINDS) {
    const d = STIR_DEFS[kind];
    if (kind === last || stage < d.from || fight !== (kind === 'strike') || (!fight && (!calm || (d.still && !strolls)))) continue;
    const found = finds(g, kind, me, yaw);
    if (found) fits.push([kind, found, d.often]);
  }
  if (!fits.length) return null;
  let left = g.rng() * fits.reduce((n, [, , w]) => n + w, 0);
  for (const [kind, found, w] of fits) if ((left -= w) < 0) return [kind, found];
  return [fits.at(-1)![0], fits.at(-1)![1]];
}

/** Sets one of them to something: the clock's doing, and the tools' (tests, photographs). */
export function stir(g: Game, kind: StirKind, found: Found = {}): Stir {
  const { pos } = g.ecs.c.transform.get(hostId(g))!;
  const s = of(g);
  s.now = { kind, at: 0, seed: Math.floor(g.rng() * 1e6), spot: null, way: null, target: null, thing: null, ...found, from: { x: pos.x, z: pos.z }, errs: g.rng() < STIRS.strike.errs, hit: false, over: -1 };
  return s.now;
}
/** ...if what it needs is about him. */
export function stirIf(g: Game, kind: StirKind): Stir | null {
  const { pos, yaw } = g.ecs.c.transform.get(hostId(g))!;
  const found = finds(g, kind, pos, yaw);
  return found && stir(g, kind, found);
}

/** The blow: a fifth of a light one, and it is no more than that to anybody. */
function slap(g: Game, x: Stir): void {
  const id = hostId(g);
  const c = g.ecs.c;
  if (x.errs || x.target === null || !c.transform.has(x.target) || (c.health.get(x.target)?.hp ?? 0) <= 0) return;
  const { pos } = c.transform.get(id)!;
  const at = strikeAt(g, x.target, pos);
  if (!at || at.gap > STIRS.strike.reach || walled(g, id, x.target, pos.y + 1)) return;
  const light = (WEAPONS[g.player.weapon].moves.light1 as { hit: HitDef }).hit;
  const sharp = edge(g, id);
  const outcome = strike(g, id, x.target, { damage: light.damage * sharp * STIRS.strike.share, edge: sharp, poise: 0, guard: 0, hitstop: 0, parryable: false, interrupts: false, limb: true }, pos);
  x.hit = outcome !== 'dodged' && outcome !== 'blocked';
}

/** What a kind does, on the frame it does it. */
function does(g: Game, x: Stir): void {
  if (x.kind === 'strike') slap(g, x);
  if (x.kind === 'topple') {
    const b = x.thing === null ? undefined : breakableOf(x.thing);
    const me = g.ecs.c.transform.get(hostId(g))!.pos;
    if (!b) return;
    const d = Math.hypot(b.x - me.x, b.z - me.z) || 1;
    strikeThing(g, b, { hurt: breakDef(b).takes, at: { x: b.x, y: b.y + b.h * 0.7, z: b.z }, dir: { x: (b.x - me.x) / d, y: -0.1, z: (b.z - me.z) / d }, push: 6 });
  }
  const l = x.kind === 'fetch' && x.target !== null ? g.ecs.c.loot.get(x.target) : undefined;
  if (l) l.fetched = true; // (foeLoot.ts does the taking, as of any other thing)
}

/** One step of the one under way; false once it hangs as it hung. */
function step(g: Game, x: Stir, holds: boolean): boolean {
  const d = STIR_DEFS[x.kind];
  const me = g.ecs.c.transform.get(hostId(g))!.pos;
  const a = g.ecs.c.actor.get(hostId(g))!;
  if (!holds || a.move === 'death') return false; // (the step has let go of him, and it is gone with it)
  if (x.over >= 0) return ++x.over < 24;
  x.at++;
  const gone = (d.still && (distXZ(me, x.from) > STIRS.leaves || a.move !== null)) || (x.kind !== 'strike' && (a.move === 'roll' || a.move === 'stagger' || !inPlay(g)));
  if (gone) {
    x.over = 0;
    return true;
  }
  if (x.at === d.does) does(g, x);
  return x.at < d.frames;
}

/** The limbs' own step, once every blow of this frame has landed (game.ts). */
export function limbSystem(g: Game): void {
  const ow = g.overworld;
  const stage = outsideStage(g);
  const s = states.get(g);
  const lamp = lanternOf(g);
  if (stage < 3 || !ow) {
    if (s?.now) s.now = null;
    if (ow?.stirring) delete ow.stirring; // (and the next time it begins anew)
    if (lamp.covered) lamp.covered = false;
    return;
  }
  const st = of(g);
  if (st.now && !step(g, st.now, true)) st.now = null;
  const covers = st.now?.kind === 'snuff' && st.now.over < 0 && st.now.at >= COVERS[0] && st.now.at < COVERS[1];
  if (covers || lamp.covered) lamp.covered = covers;
  const clock = (ow.stirring ??= fresh(g));
  if (st.now || !inPlay(g)) return;
  clock.since += 1 / SIM.hz;
  if (clock.since < STIRS.least) return;
  const rest = meanOf(stage as 3 | 4 | 5, g.mind.sanity) * 60 - STIRS.least; // (the mean less the minute that is always kept; `due` is 1 in the mean)
  clock.gone += 1 / (SIM.hz * rest);
  if (clock.gone < clock.due || ++st.waits % STIRS.look) return;
  const found = choose(g, stage, clock.last);
  if (!found) return;
  stir(g, ...found);
  ow.stirring = { ...fresh(g), last: found[0] };
}

/** Who has fallen, for the eyes. Call once per game. */
export function registerLimbs(g: Game): void {
  g.events.on('Died', ({ entity, at }) => {
    if (outsideStage(g) < 3 || entity === hostId(g) || g.ecs.c.phantom.has(entity)) return;
    const tall = g.ecs.c.body.get(entity)?.height ?? 0;
    if (tall < STIRS.slain.tall[0] || tall > STIRS.slain.tall[1] || g.ecs.c.fight.has(entity)) return;
    const { slain } = of(g);
    slain.unshift({ id: entity, at: { ...at }, frame: g.frame, tall });
    slain.length = Math.min(slain.length, 4);
  });
}
