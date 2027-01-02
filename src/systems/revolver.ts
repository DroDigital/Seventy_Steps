/**
 * The off-hand 1920s revolver (spec §3B): a hitscan shot on the move's shot frame, aimed at the
 * lock-on target or straight ahead. A hit during a foe's wind-up (its `interrupt` window) interrupts
 * the attack and opens a riposte, Bloodborne-style. The investigator's shots (round 22) spend a round
 * from the cylinder (gun.ts), strike hard up close, and fall away with distance: the bullet may stray
 * in a cone that widens with the range to what it is aimed at, so a small or far foe is more often missed
 * (the smaller the body, the narrower the mark), and what does hit it hits for less. A shot that keeps
 * under half its damage no longer interrupts. A boss takes a share of a shot, is not interrupted again
 * at once, and no shot ripostes (round 60: a carry of rounds alone felled the human-sized horrors). A silver round (2026-12-27) does what
 * lead does, and more to what has been a man and is one no longer: the ghouls, the risen dead, the witches and wizards who would not die
 * (the bestiary's "hurt by silver"). A shot may be a critical strike, as a blow may (keen.ts).
 */

import type { Entity } from '../core/ecs';
import type { V3 } from '../core/geom';
import { BOSS, COMBAT, GUN } from '../data/tuning';
import { landsAt, raycast } from '../world/colliders';
import { moveDef } from './actions';
import type { ShotDef } from '../data/moves';
import { capsuleGap2, strike, targetsOf, type Blow } from './combat';
import { isAbsent, isHorror, type Game } from './components';
import { defOf } from './creatures';
import { falloff, gunEdge, scatterAt, shotDamage } from './gun';
import { nearestPart } from './hurtParts';
import { keenRoll } from './keen';
import { aimPoint } from './lockOn';
import { asSeat } from './seats';

const AIMED = 0.8; // metres either side of the line a foe may stand and still be the one a shot is aimed at
const INTERRUPTS = 0.5; // the share of its damage a shot must keep to interrupt a wind-up

/** The way a shot is aimed: at the aim point of the foe locked on, or, where that is the air between its parts (a body with a model is struck only where they are: under Cthulhu's hips, off the dhole's coils), at the middle of the part nearest it; else straight ahead. */
function aimDir(g: Game, shooter: Entity, from: V3, yaw: number): V3 {
  const target = shooter === g.player.id ? g.lock.target : null;
  const mid = target === null ? null : aimPoint(g, target);
  if (mid) {
    const part = nearestPart(g, target!, mid);
    const at = part && part.gap > 0 ? part : mid;
    const d = { x: at.x - from.x, y: at.y - from.y, z: at.z - from.z };
    const len = Math.hypot(d.x, d.y, d.z);
    if (len > 1e-6) return { x: d.x / len, y: d.y / len, z: d.z / len };
  }
  return { x: Math.sin(yaw), y: 0, z: Math.cos(yaw) };
}

/** What a bullet from `from` along `dir` meets first: the fraction of `range` it flies, and the body, if it is one. `slack` widens every body. */
function firstHit(g: Game, shooter: Entity, from: V3, dir: V3, range: number, slack = 0): { along: number; target: Entity | null } {
  const to = { x: from.x + dir.x * range, y: from.y + dir.y * range, z: from.z + dir.z * range };
  let along = raycast(g.world, from, to); // walls stop the bullet
  let target: Entity | null = null;
  for (const t of targetsOf(g, shooter)) {
    const { gap2, radius, edge } = capsuleGap2(g, t, from, to, COMBAT.shotRadius + slack);
    if (gap2 > (radius + COMBAT.shotRadius + slack) ** 2) continue;
    const p = g.ecs.c.transform.get(t)!.pos;
    const at = ((p.x - from.x) * dir.x + (p.z - from.z) * dir.z - edge) / range; // to its near side, not its middle (round 24: a colossus's whole width was counted in the range)
    if (at < along) {
      along = Math.max(0, at);
      target = t;
    }
  }
  return { along, target };
}

/** `dir` turned by a random angle within `cone` radians of it, evenly over the cone's disc. */
function strayed(g: Game, dir: V3, cone: number): V3 {
  const flat = Math.hypot(dir.x, dir.z);
  const u: V3 = flat > 1e-6 ? { x: -dir.z / flat, y: 0, z: dir.x / flat } : { x: 1, y: 0, z: 0 }; // level, across the line
  const v: V3 = { x: dir.y * u.z - dir.z * u.y, y: dir.z * u.x - dir.x * u.z, z: dir.x * u.y - dir.y * u.x }; // and the third axis
  const [r, a] = [Math.tan(cone * Math.sqrt(g.rng())), g.rng() * Math.PI * 2];
  const [cu, cv] = [r * Math.cos(a), r * Math.sin(a)];
  const d = { x: dir.x + cu * u.x + cv * v.x, y: dir.y + cu * u.y + cv * v.y, z: dir.z + cu * u.z + cv * v.z };
  const len = Math.hypot(d.x, d.y, d.z);
  return { x: d.x / len, y: d.y / len, z: d.z / len };
}

export function shotSystem(g: Game): void {
  const { actor } = g.ecs.c;
  for (const [id, a] of actor) {
    const shot = moveDef(a)?.shot;
    if (!shot || a.frozen || a.frame !== shot.frame || isAbsent(g, id)) continue;
    const hit = asSeat(g, id, () => fire(g, id, shot)); // (a companion's shot spends its own rounds and follows its own lock: seats.ts)...
    if (hit) strike(g, id, hit.target, hit.blow); // ...and lands with the investigator's hand the game's again, so a kill is paid and counted as theirs
  }
}

const LEAD = ['shot'] as const; // (a silver round in what silver hurts is not turned as a ball is)

/** Whether silver hurts `target` more than lead does. */
export const silverHurts = (g: Game, target: Entity): boolean => !!defOf(g, target)?.weak?.includes('silver');

/** The shot leaving the muzzle: the round spent, its line, what it meets; the blow it lands, for the caller to strike with. */
function fire(g: Game, id: Entity, shot: ShotDef): { target: Entity; blow: Blow } | null {
  const { transform } = g.ecs.c;
  const mine = id === g.player.id;
  const silver = mine && g.player.silvered;
  const tr = transform.get(id)!;
  const from = { x: tr.pos.x, y: tr.pos.y + COMBAT.muzzleHeight, z: tr.pos.z };
  let dir = aimDir(g, id, from, tr.yaw);
  if (mine) {
    g.player.ammo = Math.max(0, g.player.ammo - 1);
    const aimed = firstHit(g, id, from, dir, shot.range, AIMED); // what it is aimed at, or the wall or the open air the range to which is the range of the shot
    dir = strayed(g, dir, scatterAt(aimed.along * shot.range, g.player.gun));
  }
  const { along, target } = firstHit(g, id, from, dir, shot.range);
  const at = (share: number): V3 => ({ x: from.x + dir.x * shot.range * share, y: from.y + dir.y * shot.range * share, z: from.z + dir.z * shot.range * share });
  const end = at(target === null && along < 1 ? landsAt(g.world, from, at(1)) : along); // (in the ground itself: it is seen, heard and breaks things where it ends)
  g.events.emit('Shot', { shooter: id, from, to: end, target, ...(silver && { silver }) });
  if (target === null) return null;
  const [d, level] = [along * shot.range, mine ? g.player.gun : 0];
  const horror = isHorror(g, target);
  const share = mine && horror ? BOSS.shot : 1; // a horror takes a share of it (round 60)
  const bites = silver && silverHurts(g, target);
  const bite = bites ? 1 + (GUN.silver.weight - 1) * (horror ? GUN.silver.horror : 1) : 1;
  const keen = mine ? keenRoll(g, id, target, GUN.keen) : 1;
  const weight = share * bite * keen;
  const damage = (mine ? shotDamage(shot.damage, d, level) : shot.damage) * weight;
  const kept = mine ? falloff(d, level) : 1;
  return { target, blow: { damage, ...(mine && { edge: gunEdge(level) }), poise: shot.poise * kept * weight, guard: damage, hitstop: shot.hitstop, parryable: false, interrupts: kept >= INTERRUPTS, ranged: true, ...(!bites && { kinds: LEAD }), ...(!mine && shot.carries && { carries: shot.carries }), ...(keen > 1 && { keen: true }), ...(bites && { silver: true }) } };
}
