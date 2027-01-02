/**
 * Kinematic capsule movement (spec §1, §3B): free locomotion from Mover intent, root motion and
 * tracking of moves (and a slow walk through those that allow one: a swallow, a shot of Reagent),
 * shoves (wind), heightfield ground, collider push-out (a body with no bones gives instead: squeeze.ts) and body separation. A
 * boss's flood (spec §3E) slows the investigator. No physics engine.
 */

import { turnToward, type V3 } from '../core/geom';
import { STANCE } from '../data/bossTuning';
import { REALITY } from '../data/tuning';
import { resolveCapsule } from '../world/colliders';
import { inWindow, moveDef } from './actions';
import { paceOf } from './afflictions';
import { stepAt } from './travel';
import { isAbsent, type Game } from './components';
import { managed } from './npcLife';
import { awaitsIntroduction } from './npcIntroduction';
import { dismissMount, moveMounted } from './mounts';
import { portalVeil } from './mountPortal';
import { footprintClear } from './mountGround';
import { fallStep, grounded, heldAt } from './drops';
import { stopAtRock } from './rockWall';
import { keptBySolid, solidSystem } from './solid';
import { hasStance, stancePush } from './stance';
import { feelRoom, giveWay } from './squeeze';
import { stepPlaced } from './placed';
import { pilotOf } from './seats';

export function movementSystem(g: Game, dt: number): void {
  const { transform, body, mover, actor, shove } = g.ecs.c;
  const wading = 1 - REALITY.floodSlow * g.reality.flood;
  for (const [id, tr] of transform) {
    if (managed(g, id)) continue; // a person on their round: npcLife.ts keeps their prev and their pose of the step (round 35: it was overwritten here, so they never showed as walking)
    if (!(id === g.player.id && (g.player.fogPass || g.player.gatePass))) { // (one walked through a boss's fog keeps the prev fogGates.ts set: it was overwritten here, so the legs saw no ground go by and the walk was a glide, round 45)
      tr.prev.x = tr.pos.x;
      tr.prev.y = tr.pos.y;
      tr.prev.z = tr.pos.z;
      tr.prevYaw = tr.yaw;
    }
    const b = body.get(id);
    const a = actor.get(id);
    const [wasX, wasY, wasZ] = [tr.pos.x, tr.pos.y, tr.pos.z]; // (round 127: where the step began: a ledge is fallen from, drops.ts)
    if (awaitsIntroduction(g, id)) {
      shove.delete(id);
      continue;
    }
    if (pilotOf(g, id)?.held) continue; // in something's hold: grapple.ts has them where its hands are
    if (id === g.player.id && g.cutscene) continue; // a slow scene lets the world move, but holds the investigator in place
    if (!b || b.fixed || isAbsent(g, id) || a?.frozen) continue;
    if (id === g.player.id && g.player.falling) continue; // over an edge: gravity has it (falls.ts), not the ground it was snapped to (round 54)
    if (id === g.player.id) {
      if (shove.has(id)) dismissMount(g); // a wind or vortex still moves the investigator and expires normally
      const ride = moveMounted(g, dt);
      if (ride === 'drop') dismissMount(g);
      if (ride !== 'idle') continue;
    }
    const m = mover.get(id);
    const def = a && moveDef(a);
    const k = id === g.player.id ? wading : 1;
    const walk = k * paceOf(g, id); // (the cold slows a walk, not a blow or a roll)
    if (a && def) {
      const mo = def.motion;
      if (mo && inWindow(mo.window, a.frame)) {
        const step = stepAt(mo, a.frame) * (mo.dir === 'back' ? -1 : 1) * k;
        const [dx, dz] = mo.dir === 'input' ? [a.dir.x, a.dir.z] : [Math.sin(tr.yaw), Math.cos(tr.yaw)];
        tr.pos.x += dx * step;
        tr.pos.z += dz * step;
      }
      const tk = def.track;
      if (tk && m?.face != null && inWindow(tk.window, a.frame)) tr.yaw = turnToward(tr.yaw, m.face, tk.rate * dt);
      if (def.walk && m) { // walking on, slowly (a swallow, a shot of Reagent)
        tr.pos.x += m.vx * dt * walk * def.walk;
        tr.pos.z += m.vz * dt * walk * def.walk;
        if (m.face !== null && !tk) tr.yaw = turnToward(tr.yaw, m.face, m.turnRate * dt);
      }
    } else if (m) {
      tr.pos.x += m.vx * dt * walk;
      tr.pos.z += m.vz * dt * walk;
      if (m.face !== null) tr.yaw = turnToward(tr.yaw, m.face, m.turnRate * dt);
    }
    const s = shove.get(id);
    if (s) {
      if (!b.placed) tr.pos.x += s.x;
      if (!b.placed) tr.pos.z += s.z;
      if (--s.frames <= 0) shove.delete(id);
    }
    const jumped = Math.hypot(tr.pos.x - wasX, tr.pos.z - wasZ) > 3; // set down elsewhere (a teleport): not a step off a ledge
    if (jumped) grounded(g, id);
    else stopAtRock(g, { x: wasX, y: wasY, z: wasZ }, tr.pos); // (2026-12-22: the coast's rock is not walked up)
    const x = tr.pos.x, z = tr.pos.z;
    const floor = g.world.ground(x, z);
    tr.pos.y = jumped ? floor : heldAt(g, id, wasY, tr.pos, floor); // round 127: over a ledge's drop the body keeps its height...
    if (b.squeeze) giveWay(g.world, tr.pos, b, b.squeeze, { x: wasX, z: wasZ });
    else resolveCapsule(g.world, tr.pos, b.radius, b.height, id === g.player.id && !!g.overworld);
    // A push across a ledge can change the floor. Otherwise keep the exact sample from before collision.
    const landing = x === tr.pos.x && z === tr.pos.z ? floor : g.world.ground(tr.pos.x, tr.pos.z);
    tr.pos.y = jumped ? landing : fallStep(g, id, wasY, tr.pos, dt, landing); // ...and falls to the floor below (drops.ts)
    if (b.squeeze) feelRoom(g.world, b, tr.pos, tr.yaw, dt);
    if (b.placed) stepPlaced(g, id, b, tr, dt);
  }
  const rider = transform.get(g.player.id)!;
  const { x, z } = rider.pos;
  separate(g);
  // A creature can press the investigator back into a wall after the movement pass.
  const playerBody = body.get(g.player.id);
  if (playerBody && (x !== rider.pos.x || z !== rider.pos.z) && !g.player.falling && !g.player.mount.active) {
    resolveCapsule(g.world, rider.pos, playerBody.radius, playerBody.height, !!g.overworld);
  }
  solidSystem(g); // (2026-12-31) and every part of a horror is solid to him
  if (g.player.mount.active && !(g.player.gatePass && portalVeil(g)) && !footprintClear(g, rider.pos, rider.yaw)) dismissMount(g); // the veil's walk may clip the gate; the far side is checked as any other step
}

/** What a body weighs in a shove (round 24): by its footprint, so a colossus is not pushed about at half the pace of the man who bumps it. */
const mass = (radius: number): number => Math.max(radius, 0.3) ** 2;

const ASIDE = 0.07; // metres a step a companion makes room by

/**
 * A companion in the way of the one who goes up to a lit door (knock.ts; local co-op) makes room for them: aside, across their way, and is not pushed
 * before them against the door, where neither could come to it.
 */
function makeRoom(from: V3, yaw: number, mate: V3, reach: number): void {
  const [dx, dz] = [mate.x - from.x, mate.z - from.z];
  const [ahead, across] = [dx * Math.sin(yaw) + dz * Math.cos(yaw), dz * Math.sin(yaw) - dx * Math.cos(yaw)];
  if (Math.hypot(ahead, across) >= reach) return;
  const step = Math.min(ASIDE, Math.sqrt(reach * reach - ahead * ahead) - Math.abs(across)) * (across < 0 ? -1 : 1);
  mate.x -= Math.cos(yaw) * step;
  mate.z += Math.sin(yaw) * step;
}

/** Whether a body is going through others just now, as the beings from beyond go "through what we know as solids" (`passes`). */
function passesThrough(g: Game, id: number): boolean {
  const a = g.ecs.c.actor.get(id);
  return !!a && inWindow(moveDef(a)?.passes, a.frame);
}

/** Pushes overlapping bodies apart, each by the share the other weighs; fixed bodies never move, nor one that cannot walk (2026-12-28, placed.ts: a window, a growth in the earth, a man in his chair). A colossus with a model keeps the other off its legs only (stance.ts). */
function separate(g: Game): void {
  const { transform, body } = g.ecs.c;
  // Keep the original pair order and live positions: resolving one overlap can create another.
  const bodies = [];
  const held = new Set((g.coop ? [g.coop.host, g.coop.seat] : [g.player]).flatMap((p) => (p.held ? [p.id, p.held.by] : []))); // one held and what holds them stand where the hold has them
  for (const [id, b] of body) {
    const tr = transform.get(id);
    if (!tr || isAbsent(g, id) || passesThrough(g, id)) continue;
    bodies.push({ id, pos: tr.pos, radius: b.radius, height: b.height, stands: hasStance(g, id), solid: !!b.solid, fixed: b.fixed || !!b.placed || held.has(id) || (g.cutscene && id === g.player.id) || awaitsIntroduction(g, id) });
  }
  const [me, mate] = [g.player.id, g.player.knock && g.coop ? g.coop.seat.id : undefined];
  for (let i = 0; i < bodies.length; i++) {
    const ba = bodies[i];
    const { pos: pa, fixed: fixedA } = ba;
    for (let j = i + 1; j < bodies.length; j++) {
      const bb = bodies[j];
      const { pos: pb, fixed: fixedB } = bb;
      if (fixedA && fixedB) continue;
      if (ba.solid !== bb.solid && (ba.solid ? keptBySolid(g, bb.id, ba.id) : keptBySolid(g, ba.id, bb.id))) continue; // (2026-12-31: a horror's parts hold the investigator off, not its circle: solid.ts)
      if (mate !== undefined && ((ba.id === me && bb.id === mate) || (ba.id === mate && bb.id === me))) {
        makeRoom(ba.id === me ? pa : pb, transform.get(me)!.yaw, ba.id === me ? pb : pa, ba.radius + bb.radius);
        continue;
      }
      let [nx, nz, push] = [1, 0, 0];
      if (ba.stands !== bb.stands) { // one of them a colossus that keeps the other off its legs only (stance.ts)
        const out = ba.stands ? stancePush(g, ba.id, pb, bb.radius, bb.height) : stancePush(g, bb.id, pa, ba.radius, ba.height);
        if (!out) continue;
        const d = Math.hypot(out.x, out.z);
        push = Math.min(d, STANCE.give); // slid out from under a foot, not thrown
        [nx, nz] = ba.stands ? [out.x / d, out.z / d] : [-out.x / d, -out.z / d];
      } else {
        const dx = pb.x - pa.x;
        const dz = pb.z - pa.z;
        const reach = ba.radius + bb.radius;
        if (Math.abs(dx) >= reach || Math.abs(dz) >= reach) continue;
        const d = Math.hypot(dx, dz);
        push = reach - d;
        if (push <= 0) continue;
        if (d > 1e-6) [nx, nz] = [dx / d, dz / d];
      }
      const wa = fixedA ? 0 : fixedB ? 1 : mass(bb.radius) / (mass(ba.radius) + mass(bb.radius)); // the share A gives way by
      pa.x -= nx * push * wa;
      pa.z -= nz * push * wa;
      pb.x += nx * push * (1 - wa);
      pb.z += nz * push * (1 - wa);
    }
  }
}
