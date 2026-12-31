/**
 * Arena changes (spec §3E): what a boss phase does to its arena as it begins. What a change puts
 * up are props owned by the boss, and they all come down when the fight resets or ends.
 * - lamps: light sources around the arena, lit, for a boss that cannot bear light to snuff and the
 *   investigator to defend and relight (reality.ts).
 * - monoliths: standing stones to hide behind from a petrifying gaze (they block sight and feet).
 * - ship: the Alert, come to ram Cthulhu (signatures/cthulhu.ts).
 * - roots: Shub-Niggurath's spawning roots, which bear the Thousand Young and can be cut down
 *   (signatures/shub.ts): fixed bodies with health that the investigator can lock on to and strike.
 * - spheres: Yog-Sothoth's iridescent spheres, which are gates (signatures/yogSothoth.ts).
 * Pure: no Three.js.
 */

import { t } from '../core/i18n';
import type { Entity } from '../core/ecs';
import type { XZ } from '../core/geom';
import { yawOf } from '../core/geom';
import type { ArenaChange } from '../data/schema';
import { REACTIONS } from '../data/moves';
import { BOSS, REALITY, SHUB, YOG } from '../data/tuning';
import type { Collider } from '../world/colliders';
import { createActor } from './actions';
import type { Fight, Game, Prop } from './components';
import { launch } from './signatures/alert';

/** `n` points evenly round the arena at `share` of its radius, the first toward +z. */
export function ring(f: Fight, n: number, share: number): XZ[] {
  return Array.from({ length: n }, (_, k) => {
    const t = (k / n) * Math.PI * 2;
    return { x: f.arena.x + Math.sin(t) * f.arena.radius * share, ...(f.arena.y !== undefined && { y: f.arena.y }), z: f.arena.z + Math.cos(t) * f.arena.radius * share };
  });
}

/** A prop at `at`, turned to `yaw`; its colliders join the world until it comes down. */
export function spawnProp(g: Game, owner: Entity, kind: Prop['kind'], at: XZ, yaw = 0, colliders: Collider[] = []): Entity {
  const e = g.ecs.spawn();
  const pos = { x: at.x, y: g.world.ground(at.x, at.z, at.y), z: at.z };
  g.ecs.c.transform.set(e, { pos, prev: { ...pos }, yaw, prevYaw: yaw });
  g.ecs.c.prop.set(e, { kind, owner, lit: true, colliders });
  g.ecs.c.model.set(e, `fx:${kind}`);
  g.world.colliders.push(...colliders);
  return e;
}

function monolith(g: Game, e: Entity, p: XZ): Entity {
  const [w, h] = BOSS.monolith;
  const y = g.world.ground(p.x, p.z, p.y);
  const box: Collider = { kind: 'box', min: { x: p.x - w / 2, y: y - 0.5, z: p.z - w / 2 }, max: { x: p.x + w / 2, y: y + h, z: p.z + w / 2 }, stands: true };
  return spawnProp(g, e, 'monolith', p, 0, [box]);
}

/** A spawning root: a fixed body with health, on the boss's side, that never strikes back. */
function root(g: Game, e: Entity, p: XZ): Entity {
  const r = spawnProp(g, e, 'root', p);
  const c = g.ecs.c;
  c.body.set(r, { radius: 1.1, height: 4, aimHeight: 2, fixed: true });
  c.health.set(r, { hp: SHUB.hp, max: SHUB.hp, immortal: false, calm: 0 });
  c.poise.set(r, { value: 1e4, max: 1e4, calm: 0 });
  c.actor.set(r, createActor(REACTIONS));
  c.combatant.set(r, { name: t('foe.root'), faction: 'enemy', bounty: 0 });
  return r;
}

const CHANGES: Readonly<Record<ArenaChange, (g: Game, e: Entity, f: Fight) => void>> = {
  lamps: (g, e, f) => {
    for (const p of ring(f, REALITY.lamps, 0.6)) { // (2026-12-14: its post is solid, as every piece is)
      const y = g.world.ground(p.x, p.z, p.y);
      f.props.push(spawnProp(g, e, 'lamp', p, 0, [{ kind: 'cylinder', x: p.x, z: p.z, radius: 0.2, y0: y - 0.5, y1: y + REALITY.lampPost, stands: true }]));
    }
  },
  monoliths: (g, e, f) => {
    for (const p of ring(f, BOSS.monoliths, BOSS.monolithShare)) f.props.push(monolith(g, e, p));
  },
  ship: (g, e, f) => {
    if (__DEMO__) return; // (his is not in it)
    // out of the fog on the far side of the arena from Cthulhu (round 60: she came in at its north, and the god stood between her and a person as often as not)
    const boat = launch(g, e, f);
    const ship = spawnProp(g, e, 'ship', boat.from, yawOf(f.arena.x - boat.from.x, f.arena.z - boat.from.z));
    g.ecs.c.prop.get(ship)!.boat = boat;
    f.props.push(ship);
  },
  roots: (g, e, f) => {
    for (const p of ring(f, SHUB.roots, SHUB.share)) f.props.push(root(g, e, p));
  },
  spheres: (g, e, f) => {
    for (const p of ring(f, YOG.spheres, YOG.share)) f.props.push(spawnProp(g, e, 'sphere', p));
  },
};

export const ARENA_CHANGE_IDS = Object.keys(CHANGES) as ArenaChange[];

export function applyChange(g: Game, e: Entity, f: Fight, change: ArenaChange): void {
  CHANGES[change](g, e, f);
}

/** Takes a prop down, colliders and all. */
export function removeProp(g: Game, p: Entity): void {
  const gone = new Set(g.ecs.c.prop.get(p)?.colliders ?? []);
  if (gone.size) g.world.colliders = g.world.colliders.filter((c) => !gone.has(c));
  g.ecs.despawn(p);
}

export function clearProps(g: Game, f: Fight): void {
  for (const p of f.props) removeProp(g, p);
  f.props = [];
}
