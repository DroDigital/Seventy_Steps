/**
 * What a landed blow was, read as it lands (docs/CREATURE_MODELS.md §11: "where a blow lands is found on the render side, by the
 * blade's path"): where it struck and which way it went, and what made it: a blade's cut, a point's stab, a shot, fire, or a crushing
 * blow (anything else). An investigator's weapon is taken where it is drawn as it lands (render/drawnBlade.ts); anyone else's blow, by the
 * path its hit volume took through this tick (combat.ts `hitCentre`); a shot, by its line. No state is added to the simulation: its
 * events and its moves are only read.
 */

import type { Game } from '../../systems/components';
import type { HitOutcome } from '../../systems/gameEvents';
import { moveDef } from '../../systems/actions';
import { hitCentre } from '../../systems/combat';
import type { Entity } from '../../core/ecs';
import { isPilot, pilotOf } from '../../systems/seats';
import { foePush, PUSH, type WeaponPush } from '../../data/impact';
import { drawnBlade, type Edge } from '../drawnBlade';

/** The outcomes of a blow that opens a body: those that land, a shot that breaks a wind-up, and what goes through a guard it breaks. */
export const WOUNDS: ReadonlySet<HitOutcome> = new Set<HitOutcome>(['hit', 'stagger', 'riposte', 'kill', 'interrupted', 'guardBreak']);

export type BlowKind = 'cut' | 'crush' | 'stab' | 'shot' | 'burn';
export const BLOW_CODE: Readonly<Record<BlowKind, number>> = { cut: 0, crush: 1, stab: 2, shot: 2, burn: 3 }; // (shaders/skin.ts: a stab and a shot leave the same small hole)

export interface Blow {
  kind: BlowKind;
  points: number[]; // x, y, z of each point of its path through the body's space, in the world
  dx: number; dy: number; dz: number; // the way it went, a unit vector
  ax: number; az: number; // which way, from the body, it came from (level, a unit vector): the side a wound is on
  heavy: boolean;
  cuts: boolean; // a blade that may part what it crosses (the investigator's, as render/gore.ts has it)
  kill: boolean;
  weight: number; // 0..1 by the damage done
  arm?: WeaponPush; // what the investigator struck it with
  push?: number; // newton-seconds it gives (data/impact.ts)
  edge?: Edge; // the weapon he cuts with, as it is drawn there
}

const CARRIES = 0.35; // a blade goes across, and the arm and the step behind it carry what it strikes on, away from him: so much of that to the blade's own way

type V = { x: number; y: number; z: number };
const unit = (x: number, y: number, z: number): [number, number, number] => {
  const l = Math.hypot(x, y, z);
  return l > 1e-6 ? [x / l, y / l, z / l] : [0, 0, 1];
};

/** What pilot `id` has in hand, as a push; undefined for anyone else. */
export function pushOf(g: Game, id: Entity): WeaponPush | undefined {
  const weapon = pilotOf(g, id)?.weapon;
  return weapon && weapon in PUSH ? (weapon as WeaponPush) : undefined;
}

/** Watches shots (their Hit follows them in the same tick: one whose Hit is not read, a dodge, is no part of a later blow) and says what each landed blow was. */
export function createBlowReader(g: Game): { read(attacker: Entity, target: Entity, outcome: string, damage: number, limb?: true): Blow | null } {
  const shots = new Map<Entity, { from: V; to: V; frame: number }>();
  g.events.on('Shot', (e) => { if (e.target !== null) shots.set(e.target, { from: e.from, to: e.to, frame: g.frame }); });
  return { read: (attacker, target, outcome, damage, limb) => {
    if (limb) return slap(attacker, target, outcome, damage);
    const blow = read(attacker, target, outcome, damage);
    if (!blow) return null;
    const arm = blow.kind === 'shot' ? 'revolver' : pushOf(g, attacker);
    return { ...blow, arm, push: arm ? PUSH[arm][blow.heavy ? 1 : 0] : foePush(g.ecs.c.body.get(attacker)?.radius ?? 0.4, blow.heavy) };
  } };
  /** That of a limb on the investigator, of its own accord (systems/limbs.ts): across the near side of the body, from above, and it cuts nothing. */
  function slap(attacker: Entity, target: Entity, outcome: string, damage: number): Blow | null {
    const [at, tt, size] = [g.ecs.c.transform.get(attacker), g.ecs.c.transform.get(target), g.ecs.c.body.get(target)];
    if (!at || !tt || !size) return null;
    const [ax, , az] = unit(at.pos.x - tt.pos.x, 0, at.pos.z - tt.pos.z);
    const way = { x: -ax * 0.6 - az * 0.5, y: -0.6, z: -az * 0.6 + ax * 0.5 };
    const long = Math.hypot(way.x, way.y, way.z);
    const points: number[] = [];
    for (const k of [-0.18, 0, 0.18]) points.push(tt.pos.x + ax * size.radius * 0.8 + way.x * k, tt.pos.y + Math.min(1.45, size.aimHeight) + way.y * k, tt.pos.z + az * size.radius * 0.8 + way.z * k);
    return { kind: 'crush', points, dx: way.x / long, dy: way.y / long, dz: way.z / long, ax, az, heavy: false, cuts: false, kill: outcome === 'kill', weight: Math.min(1, damage / 60), arm: 'limb', push: PUSH.limb[0] };
  }
  function read(attacker: Entity, target: Entity, outcome: string, damage: number): Blow | null {
    const c = g.ecs.c;
    const [at, tt, body] = [c.transform.get(attacker), c.transform.get(target), c.body.get(target)];
    if (!tt || !body) return null;
    const mid = { x: tt.pos.x, y: tt.pos.y + body.aimHeight, z: tt.pos.z };
    const toward = (x: number, z: number): { ax: number; az: number } => { const [ux, , uz] = unit(x - tt.pos.x, 0, z - tt.pos.z); return { ax: ux, az: uz }; };
    const base = { heavy: false, cuts: false, kill: outcome === 'kill', weight: Math.min(1, damage / 60), ...(at ? toward(at.pos.x, at.pos.z) : { ax: 0, az: 1 }) };
    const shot = shots.get(target);
    if (shot && shot.frame === g.frame) { // the round's line, where it passes the body
      shots.delete(target);
      const [dx, dy, dz] = unit(shot.to.x - shot.from.x, shot.to.y - shot.from.y, shot.to.z - shot.from.z);
      const t = (mid.x - shot.from.x) * dx + (mid.y - shot.from.y) * dy + (mid.z - shot.from.z) * dz;
      return { ...base, ...toward(shot.from.x, shot.from.z), kind: 'shot', points: [shot.from.x + dx * t, shot.from.y + dy * t, shot.from.z + dz * t], dx, dy, dz };
    }
    const actor = c.actor.get(attacker);
    const def = actor ? moveDef(actor) : undefined;
    if (!at || !actor || !def?.hit) { // a bolt, a pool, a trap: from where it came, at the body's middle
      const [dx, dy, dz] = at ? unit(tt.pos.x - at.pos.x, 0, tt.pos.z - at.pos.z) : [0, -1, 0];
      return { ...base, kind: 'crush', points: [mid.x - dx * body.radius, mid.y, mid.z - dz * body.radius], dx, dy, dz };
    }
    const heavy = (actor.move ?? '').startsWith('heavy') || def.hit.poise >= 30;
    const player = attacker === g.player.id;
    const kind: BlowKind = def.hit.thrust ? 'stab' : isPilot(g, attacker) ? 'cut' : 'crush'; // (a companion's blade cuts as the investigator's does; only the investigator's parts a body, as render/gore.ts has it)
    const cuts = player && !def.hit.thrust;
    const weapon = pilotOf(g, attacker)?.weapon;
    const blade = weapon ? drawnBlade(g, attacker, target, weapon, actor, def) : null;
    if (blade?.way) {
      const { way } = blade;
      const [dx, dy, dz] = unit(way.x - base.ax * CARRIES, way.y, way.z - base.az * CARRIES);
      return { ...base, kind, points: blade.points, dx, dy, dz, heavy, cuts, edge: cuts ? { from: blade.from, to: blade.to, way } : undefined };
    }
    const [w0, w1] = def.hit.window;
    const share = (f: number): number => Math.min(1, Math.max(0, (f - w0) / Math.max(1, w1 - w0)));
    const [a, b] = [hitCentre(at.pos, at.yaw, def.hit, share(actor.frame - 1)), hitCentre(at.pos, at.yaw, def.hit, share(actor.frame + 1))];
    const swept = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) > 0.05;
    const [dx, dy, dz] = swept ? unit(b.x - a.x, b.y - a.y, b.z - a.z) : unit(tt.pos.x - at.pos.x, 0, tt.pos.z - at.pos.z);
    return { ...base, kind, dx, dy, dz, points: [a.x, a.y, a.z, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, b.x, b.y, b.z], heavy, cuts };
  }
}
