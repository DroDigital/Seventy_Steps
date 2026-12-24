/**
 * Kinematic capsule movement (spec §1, §3B): free locomotion from Mover intent, root motion and
 * tracking of moves (and a slow walk through those that allow one: a swallow, a shot of Reagent),
 * shoves (wind), heightfield ground, collider push-out (a body with no bones gives instead: squeeze.ts) and body separation. A
 * boss's flood (spec §3E) slows the investigator. No physics engine.
 */

import { turnToward } from '../core/geom';
import { STANCE } from '../data/bossTuning';
import { travelled } from '../data/heft';
import { REALITY } from '../data/tuning';
import { resolveCapsule } from '../world/colliders';
import { inWindow, moveDef } from './actions';
import { isAbsent, type Game } from './components';
import { managed } from './npcLife';
import { awaitsIntroduction } from './npcIntroduction';
import { dismissMount, moveMounted } from './mounts';
import { portalVeil } from './mountPortal';
import { footprintClear } from './mountGround';
import { fallStep, grounded, heldAt } from './drops';
import { hasStance, stancePush } from './stance';
import { feelRoom, giveWay } from './squeeze';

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
    if (a && def) {
      const mo = def.motion;
      if (mo && inWindow(mo.window, a.frame)) {
        const [from, long] = [a.frame - mo.window[0], mo.window[1] - mo.window[0]];
        const share = mo.rise || mo.brake ? travelled((from + 1) / long, mo.rise, mo.brake) - travelled(from / long, mo.rise, mo.brake) : 1 / long;
        const step = mo.distance * share * (mo.dir === 'back' ? -1 : 1) * k;
        const [dx, dz] = mo.dir === 'input' ? [a.dir.x, a.dir.z] : [Math.sin(tr.yaw), Math.cos(tr.yaw)];
        tr.pos.x += dx * step;
        tr.pos.z += dz * step;
      }
      const tk = def.track;
      if (tk && m?.face != null && inWindow(tk.window, a.frame)) tr.yaw = turnToward(tr.yaw, m.face, tk.rate * dt);
      if (def.walk && m) { // walking on, slowly (a swallow, a shot of Reagent)
        tr.pos.x += m.vx * dt * k * def.walk;
        tr.pos.z += m.vz * dt * k * def.walk;
        if (m.face !== null && !tk) tr.yaw = turnToward(tr.yaw, m.face, m.turnRate * dt);
      }
    } else if (m) {
      tr.pos.x += m.vx * dt * k;
      tr.pos.z += m.vz * dt * k;
      if (m.face !== null) tr.yaw = turnToward(tr.yaw, m.face, m.turnRate * dt);
    }
    const s = shove.get(id);
    if (s) {
      tr.pos.x += s.x;
      tr.pos.z += s.z;
      if (--s.frames <= 0) shove.delete(id);
    }
    const jumped = Math.hypot(tr.pos.x - wasX, tr.pos.z - wasZ) > 3; // set down elsewhere (a teleport): not a step off a ledge
    if (jumped) grounded(g, id);
    tr.pos.y = jumped ? g.world.ground(tr.pos.x, tr.pos.z) : heldAt(g, id, wasY, tr.pos); // round 127: over a ledge's drop the body keeps its height...
    if (b.squeeze) giveWay(g.world, tr.pos, b, b.squeeze, { x: wasX, z: wasZ });
    else resolveCapsule(g.world, tr.pos, b.radius, b.height, id === g.player.id && !!g.overworld);
    tr.pos.y = jumped ? g.world.ground(tr.pos.x, tr.pos.z) : fallStep(g, id, wasY, tr.pos, dt); // ...and falls to the floor below (drops.ts)
    if (b.squeeze) feelRoom(g.world, b, tr.pos, tr.yaw, dt);
  }
  separate(g);
  const rider = transform.get(g.player.id)!;
  if (g.player.mount.active && !(g.player.gatePass && portalVeil(g)) && !footprintClear(g, rider.pos, rider.yaw)) dismissMount(g); // the veil's walk may clip the gate; the far side is checked as any other step
}

/** What a body weighs in a shove (round 24): by its footprint, so a colossus is not pushed about at half the pace of the man who bumps it. */
const mass = (radius: number): number => Math.max(radius, 0.3) ** 2;

/** Pushes overlapping bodies apart, each by the share the other weighs; fixed bodies never move. A colossus with a model keeps the other off its legs only (stance.ts). */
function separate(g: Game): void {
  const { transform, body } = g.ecs.c;
  const ids = [...body.keys()].filter((id) => !isAbsent(g, id) && transform.has(id));
  const stand = new Set(ids.filter((id) => hasStance(g, id)));
  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      const ba = body.get(ids[i])!;
      const bb = body.get(ids[j])!;
      const fixedA = ba.fixed || (g.cutscene && ids[i] === g.player.id) || awaitsIntroduction(g, ids[i]);
      const fixedB = bb.fixed || (g.cutscene && ids[j] === g.player.id) || awaitsIntroduction(g, ids[j]);
      if (fixedA && fixedB) continue;
      const pa = transform.get(ids[i])!.pos;
      const pb = transform.get(ids[j])!.pos;
      let [nx, nz, push] = [1, 0, 0];
      if (stand.has(ids[i]) !== stand.has(ids[j])) { // one of them a colossus that keeps the other off its legs only (stance.ts)
        const out = stand.has(ids[i]) ? stancePush(g, ids[i], pb, bb.radius, bb.height) : stancePush(g, ids[j], pa, ba.radius, ba.height);
        if (!out) continue;
        const d = Math.hypot(out.x, out.z);
        push = Math.min(d, STANCE.give); // slid out from under a foot, not thrown
        [nx, nz] = stand.has(ids[i]) ? [out.x / d, out.z / d] : [-out.x / d, -out.z / d];
      } else {
        const dx = pb.x - pa.x;
        const dz = pb.z - pa.z;
        const d = Math.hypot(dx, dz);
        push = ba.radius + bb.radius - d;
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
