/**
 * Local co-op (2026-11-30, docs/COOP.md): a second dreamer at the same screen, on a controller of their own. The companion is a body
 * of the investigator's side with a hand of its own (`Coop.seat`, a `Pilot`): it walks, strikes, guards, parries, rolls, shoots and
 * heals through the very systems the investigator does, run as its seat (seats.ts `asSeat`). Its levels, arms and their reinforcement
 * are the host's own; its weapon, cylinder, spare rounds, Reagent and lock are its own. The world, the purse, the mind and the menus
 * stay the host's: the companion's kills pay into the one purse, and it touches no sign, door, person or page (what the slain leave it
 * takes up for both: foeLoot.ts). Its life (struck down, raised, bled out, back) and where it stands (the tether, the warp, aboard a rig)
 * are coopLife.ts. Pure: no Three.js.
 */

import type { Entity } from '../core/ecs';
import { emptyInput, type InputFrame } from '../core/input';
import { yawOf, type V3 } from '../core/geom';
import type { Place } from '../data/arena';
import { armedMoves, WEAPON_IDS, type WeaponId } from '../data/weapons';
import { COOP, GUN, PLAYER, REAGENT } from '../data/tuning';
import { hasLineOfSight, resolveCapsule } from '../world/colliders';
import { pilotActions } from './actions';
import type { Game, Pilot } from './components';
import { createBuffer } from './inputBuffer';
import { candidates, holdLock, pickTarget, playerEye, switchTarget } from './lockOn';
import { createMountState } from './mounts';
import { playerControl } from './playerControl';
import { reagentSystem } from './reagent';
import { gunSystem } from './gun';
import { noBladeOils } from './bladeOils';
import { plainLantern } from './lanternOil';
import { noSalts } from './salts';
import { asSeat } from './seats';
import { PLAYER_DEF, spawnCombatant } from './spawn';

/** The figure the companion is drawn as (render/companionFigure.ts): the investigator's, in a coat of its own. */
export const COMPANION_MODEL = 'companion';

/** Doses of Reagent the companion holds: a share of the host's most, at least one. */
export const companionDoses = (host: Pilot): number => Math.max(1, Math.round(host.reagentMax * COOP.reagentShare));

/** A spot beside the host that a body can stand on and see the host from: behind and to one side first, then about them. */
export function besideHost(g: Game, around?: V3): Place {
  const host = g.ecs.c.transform.get(g.coop?.host.id ?? g.player.id)!;
  const at = around ?? host.pos;
  const eye = { x: at.x, y: at.y + PLAYER.eyeHeight, z: at.z };
  for (const turn of [2.4, -2.4, 1.57, -1.57, Math.PI, 0.8, -0.8, 0]) {
    const yaw = host.yaw + turn;
    for (const r of [COOP.beside, COOP.beside * 0.6]) {
      const x = at.x + Math.sin(yaw) * r;
      const z = at.z + Math.cos(yaw) * r;
      const y = g.world.ground(x, z, at.y);
      if (Math.abs(y - at.y) > 1.2 || !hasLineOfSight(g.world, eye, { x, y: y + PLAYER.eyeHeight, z })) continue;
      const p = { x, y, z };
      resolveCapsule(g.world, p, PLAYER.radius, PLAYER.height);
      if (Math.hypot(p.x - x, p.z - z) < 0.5) return { ...p, yaw: host.yaw };
    }
  }
  return { x: at.x, y: at.y, z: at.z, yaw: host.yaw }; // nowhere better: at their side, and the bodies part (movement.ts)
}

/** Calls a companion to the host's side; false when one is already here. */
export function joinCompanion(g: Game): boolean {
  if (g.coop) return false;
  const host = g.player;
  const place = besideHost(g);
  const id = spawnCombatant(g, { ...PLAYER_DEF, name: 'Companion', model: COMPANION_MODEL }, place, 'player');
  g.ecs.c.stamina.set(id, { value: PLAYER.stamina, max: PLAYER.stamina, delay: 0 });
  g.ecs.c.poise.get(id)!.respite = PLAYER.staggerRespite;
  const doses = companionDoses(host);
  const seat: Pilot = {
    ...host,
    id,
    mount: createMountState(),
    buffer: createBuffer(),
    dodgeHeld: -1,
    sprinting: false,
    runLatched: false,
    blockHeld: false,
    blockRaised: false,
    echoes: 0,
    stones: 0,
    shards: 0,
    laudanum: 0, // the mind is the host's: it alone swallows for it
    reagent: doses,
    reagentMax: Math.min(REAGENT.maxDoses, doses),
    oil: 0,
    salts: noSalts(),
    salt: null,
    flask: null,
    bladeOils: noBladeOils(), // (the oils are the investigator's)
    bladeOil: null,
    cloth: null,
    coats: {},
    lantern: plainLantern(), // (its flame lights nothing: the light is the host's, and so are its oils)
    ammo: GUN.chamber,
    rounds: COOP.rounds,
    silver: 0, // (silver is the investigator's own)
    silvered: false,
    steady: 0,
    mended: 0,
    escape: 0,
    listening: null,
    glance: false,
    kneeling: null,
    falling: null,
    ask: false,
    rising: null,
    fogPass: null,
    gatePass: null,
    knock: null,
    peace: null,
  };
  g.coop = { host, hostLock: g.lock, seat, lock: { target: null, unseen: 0 }, input: emptyInput(), downed: 0, away: 0, reviving: 0, aboard: false, cycle: false, cycled: false };
  g.ecs.c.actor.get(id)!.moves = armedMoves(seat.weapon);
  syncSeat(g);
  const h = g.ecs.c.health.get(id)!;
  const s = g.ecs.c.stamina.get(id)!;
  [h.hp, s.value] = [h.max, s.max];
  g.events.emit('Companion', { entity: id, change: 'joined' });
  return true;
}

/** Sends the companion home: its body leaves the dream, and nothing that hunted it hunts it still. */
export function leaveCompanion(g: Game): void {
  const c = g.coop;
  if (!c) return;
  const id = c.seat.id;
  for (const br of g.ecs.c.brain.values()) if (br.target === id) Object.assign(br, { target: null, state: br.state === 'engage' ? 'search' : br.state });
  g.ecs.despawn(id);
  if (g.player !== c.host) [g.player, g.lock] = [c.host, c.hostLock];
  g.coop = undefined;
  g.events.emit('Companion', { entity: id, change: 'left' });
}

/** What the companion shares with the host, read afresh each step: their levels, arms and reinforcement, the gun's levels, and the body those give. */
export function syncSeat(g: Game): void {
  const c = g.coop!;
  const [host, seat] = [c.host, c.seat];
  Object.assign(seat, { levels: host.levels, arms: host.arms, reinforced: host.reinforced, gun: host.gun, difficulty: host.difficulty, cycle: host.cycle, checkpoint: host.checkpoint });
  if (!seat.arms.includes(seat.weapon)) equipSeat(g, host.weapon);
  const [hh, hs] = [g.ecs.c.health.get(host.id)!, g.ecs.c.stamina.get(host.id)!];
  const [ch, cs] = [g.ecs.c.health.get(seat.id), g.ecs.c.stamina.get(seat.id)];
  if (ch) {
    const max = Math.max(1, Math.round(hh.max * COOP.health));
    if (max !== ch.max) [ch.hp, ch.max] = [Math.round((ch.hp / ch.max) * max), max]; // a level bought: the same share of a new whole
  }
  if (cs) [cs.max, cs.regen] = [Math.round(hs.max * COOP.stamina), hs.regen];
}

/** Puts `weapon` in the companion's hand. */
function equipSeat(g: Game, weapon: WeaponId): void {
  const c = g.coop!;
  c.seat.weapon = weapon;
  const a = g.ecs.c.actor.get(c.seat.id);
  if (a) a.moves = armedMoves(weapon);
}

/** The next weapon the host owns, after the one in the companion's hand. */
function nextWeapon(g: Game): WeaponId {
  const { seat } = g.coop!;
  const owned = WEAPON_IDS.filter((w) => seat.arms.includes(w));
  return owned[(owned.indexOf(seat.weapon) + 1) % owned.length] ?? seat.weapon;
}

/** The companion is standing in the dream: not struck down, away, or riding aboard. */
export const companionStanding = (g: Game): boolean => !!g.coop && g.coop.downed <= 0 && g.coop.away <= 0 && !g.coop.aboard;

/**
 * The companion's controls, before the bodies move: its lock (its own, which turns no camera), its weapon turned, then the investigator's
 * own handling of the stick and buttons run as its seat; past the tether, the part of its step that leads away from the host is held back.
 */
export function companionControl(g: Game): void {
  const c = g.coop;
  if (!c) return;
  const id = c.seat.id;
  const m = g.ecs.c.mover.get(id);
  if (!companionStanding(g) || !m) {
    if (m) Object.assign(m, { vx: 0, vz: 0, face: null });
    c.seat.sprinting = false;
    return;
  }
  const [input, cycle] = [c.input, c.cycle];
  if (cycle && !c.cycled) {
    const a = g.ecs.c.actor.get(id);
    if (a?.move === null) equipSeat(g, nextWeapon(g)); // (taken up only between moves; the HUD names it: ui/coopHud.ts)
  }
  c.cycled = cycle;
  lockStep(g, input);
  const quiet: InputFrame = { ...input, pressed: { ...input.pressed, lock: false, mount: false, interact: false, item: false, throw: false, salt: false, coat: false, nextCoat: false, oil: false, pour: false }, held: { ...input.held, interact: false }, switchTarget: 0 };
  asSeat(g, id, () => playerControl(g, quiet, false));
  tether(g, m);
}

/** The companion's lock: pressed, it takes the foe best before it (or lets go); flicked, the next on that side; kept while it is seen and in range. */
function lockStep(g: Game, input: InputFrame): void {
  const c = g.coop!;
  const tr = g.ecs.c.transform.get(c.seat.id)!;
  asSeat(g, c.seat.id, () => {
    const view = { x: tr.pos.x, z: tr.pos.z, yaw: tr.yaw };
    const eye = playerEye(g);
    const cands = candidates(g);
    if (input.pressed.lock) c.lock.target = c.lock.target !== null ? null : pickTarget(eye, view, cands);
    else if (input.switchTarget !== 0 && c.lock.target !== null) c.lock.target = switchTarget(eye, view, c.lock.target, cands, input.switchTarget);
    if (c.lock.target !== null && !holdLock(c.lock, eye, cands.find((k) => k.id === c.lock.target))) c.lock.target = null;
    if (c.lock.target === null) c.lock.unseen = 0;
  });
}

/** Past the tether the companion may walk toward the host or across, not further off. */
function tether(g: Game, m: { vx: number; vz: number }): void {
  const c = g.coop!;
  const [me, host] = [g.ecs.c.transform.get(c.seat.id)!.pos, g.ecs.c.transform.get(c.host.id)!.pos];
  const [dx, dz] = [me.x - host.x, me.z - host.z];
  const d = Math.hypot(dx, dz);
  if (d <= COOP.tether || d < 1e-6) return;
  const out = (m.vx * dx + m.vz * dz) / d;
  if (out <= 0) return;
  const k = Math.min(1, (d - COOP.tether) / 3); // eased in over the first metres past it
  m.vx -= (dx / d) * out * k;
  m.vz -= (dz / d) * out * k;
}

/** The companion's buffered actions, Reagent and reload, after every body's move has stepped on (actions.ts runs them for the host). */
export function companionActs(g: Game): void {
  const c = g.coop;
  if (!c || !companionStanding(g)) return;
  asSeat(g, c.seat.id, () => {
    pilotActions(g);
    reagentSystem(g);
    gunSystem(g);
  });
}

/** Faces the companion toward `at` (as it rises, or is set down). */
export function faceToward(g: Game, id: Entity, at: V3): void {
  const tr = g.ecs.c.transform.get(id);
  if (!tr) return;
  tr.yaw = tr.prevYaw = yawOf(at.x - tr.pos.x, at.z - tr.pos.z);
}

/**
 * Local co-op's shared camera (coop.ts): the pivot leans from the investigator toward a companion standing in the dream, and the boom
 * runs longer as they part, eased; it stays on the investigator while they talk, ride or fall. Returns the boom's extra length.
 */
export function shareCamera(g: Game, dt: number): number {
  const rig = g.camera;
  rig.share ??= { x: 0, z: 0 };
  rig.prevShare = { ...rig.share };
  rig.prevSpread = rig.spread ?? 0;
  let [x, z, spread] = [0, 0, 0];
  if (g.coop && companionStanding(g) && !g.player.listening && !g.player.mount.active && !g.player.falling) {
    const [me, them] = [g.ecs.c.transform.get(g.player.id)!.pos, g.ecs.c.transform.get(g.coop.seat.id)!.pos];
    const [dx, dz] = [them.x - me.x, them.z - me.z];
    const d = Math.hypot(dx, dz);
    const lean = g.lock.target !== null ? COOP.frame.locked : COOP.frame.lean;
    [x, z, spread] = [dx * lean, dz * lean, Math.min(COOP.frame.most, Math.max(0, d - COOP.frame.from) * COOP.frame.grow)];
  }
  const k = Math.min(1, dt * COOP.frame.ease);
  rig.share = { x: rig.share.x + (x - rig.share.x) * k, z: rig.share.z + (z - rig.share.z) * k };
  rig.spread = (rig.spread ?? 0) + (spread - (rig.spread ?? 0)) * k;
  return rig.spread;
}
