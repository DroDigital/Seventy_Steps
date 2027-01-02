/**
 * What is laid on the ground about a blow (render only, spec §3E; docs/FX_FIDELITY.md, "The warnings"): what of it its body cannot show,
 * a dread that strikes the mind, a look, ground that will open, a pool (render/keptWarnings.ts); the front of a dread as it runs out; the
 * marks themselves while they wait, each quake's racing ring, and the reach of a cloud. Read-only on the simulation.
 */

import type { Entity } from '../core/ecs';
import type { V3 } from '../core/geom';
import { FOE_BODY } from '../data/foeTrails';
import { foeWarningsOf } from '../data/warnings';
import type { MoveDef } from '../data/moves';
import { moveDef } from '../systems/actions';
import { isAbsent, type Game } from '../systems/components';
import { targetOf } from '../systems/specials';
import { creatureOf } from '../systems/creatures';
import { aoeLook } from './aoeLook';
import { attackLook } from './attackLook';
import { CLOUDS, matterLook } from './matterLook';
import type { Decals } from './decals';
import type { GroundFx } from './groundFx';
import { horrorOf } from './fromBody';
import { keptWarnings, markFill, markLit } from './keptWarnings';
import { surfaceAt } from './matterForms';

export interface Telegraphs {
  update(alpha: number, time: number): void;
}

/** A warning lies on the water where there is any: under a horror's flood it was not seen. */
const afloat = (g: Game, p: V3): V3 => ({ x: p.x, y: Math.max(p.y, surfaceAt(g, p.x, p.z, p.y).y), z: p.z });

export function createTelegraphs(g: Game, decals: Decals, ground: GroundFx): Telegraphs {
  const c = g.ecs.c;
  const lerp = (id: Entity, alpha: number): V3 | undefined => {
    const tr = c.transform.get(id);
    if (!tr) return undefined;
    const x = tr.prev.x + (tr.pos.x - tr.prev.x) * alpha;
    const z = tr.prev.z + (tr.pos.z - tr.prev.z) * alpha;
    return { x, y: g.world.ground(x, z, tr.pos.y), z };
  };

  /** What the move of a creature with no fight of its own warns of at this frame, and the front of its dread as it runs out: an ordinary one, one of a horror's kind met on the road, a horror called up as a servant. */
  function foe(id: Entity, def: MoveDef, frame: number, alpha: number): void {
    const warnings = foeWarningsOf(def);
    if (!warnings.length) return;
    const p = lerp(id, alpha);
    const me = c.transform.get(g.player.id)?.pos;
    if (!p || (me && Math.hypot(p.x - me.x, p.z - me.z) > FOE_BODY.warned)) return;
    decals.style(aoeLook(creatureOf(g, id)?.id));
    const [look, tr, body] = [attackLook(g, id), c.transform.get(id)!, c.body.get(id)?.radius ?? 0.5];
    const quarry = targetOf(g, id);
    const tp = quarry !== id ? lerp(quarry, alpha) : undefined;
    const at = afloat(g, p);
    const sa = def.sanity;
    if (sa && !sa.sight && frame >= sa.window[0] && frame < sa.window[1]) {
      const t = (frame - sa.window[0]) / (sa.window[1] - sa.window[0]);
      decals.ring(at.x, at.y, at.z, body + t * sa.range, 0.35, look.mind, 0.6 * (1 - t));
    }
    keptWarnings(g, id, def, undefined, frame, { at, yaw: tr.prevYaw + (tr.yaw - tr.prevYaw) * alpha, body, quarry: tp && afloat(g, tp), quiet: true }, look, decals, warnings);
  }

  /** What one boss's move shows at this frame. */
  function show(id: Entity, def: MoveDef, frame: number, alpha: number): void {
    decals.style(aoeLook(creatureOf(g, id)?.id));
    const look = attackLook(g, id); // (lifted: a mark in near black on a dark floor is not seen)
    const p = lerp(id, alpha)!;
    const tr = c.transform.get(id)!;
    const yaw = tr.prevYaw + (tr.yaw - tr.prevYaw) * alpha;
    const body = c.body.get(id)?.radius ?? 0.5;
    const quarry = targetOf(g, id);
    const tp = quarry !== id ? lerp(quarry, alpha) : undefined;
    const sa = def.sanity;
    if (sa && !sa.sight && frame >= sa.window[0] && frame < sa.window[1]) {
      const t = (frame - sa.window[0]) / (sa.window[1] - sa.window[0]);
      decals.ring(p.x, p.y, p.z, body + t * sa.range, 0.8, look.mind, 0.7 * (1 - t));
    }
    keptWarnings(g, id, def, def.then ? c.actor.get(id)?.moves[def.then] : undefined, frame, { at: afloat(g, p), yaw, body, quarry: tp && afloat(g, tp) }, look, decals);
  }

  return {
    update(alpha, time) {
      decals.begin();
      for (const [id, f] of c.fight) {
        const a = c.actor.get(id);
        const def = a && moveDef(a);
        if (!def || !a || isAbsent(g, id) || c.dead.has(id) || !f) continue;
        show(id, def, a.frame + alpha, alpha);
      }
      for (const [id, a] of c.actor) {
        const def = moveDef(a);
        if (def && !c.fight.has(id) && c.combatant.get(id)?.faction === 'enemy' && !isAbsent(g, id) && !c.dead.has(id)) foe(id, def, a.frame + alpha, alpha);
      }
      for (const [e, mk] of c.mark) {
        const p = c.transform.get(e)?.pos;
        if (!p) continue;
        decals.style(aoeLook(creatureOf(g, mk.owner)?.id));
        const look = matterLook(attackLook(g, mk.owner), mk.look);
        const locked = mk.seek && mk.delay <= mk.seek.lock; // a creeping mark that has stopped: the moment to roll
        const left = mk.delay - alpha;
        decals.disc(p.x, p.y, p.z, mk.radius, markFill(left), locked ? look.core : look.danger, markLit(mk.total - left, left)); // (whole from its first frame, and closing as every warning does)
        if (locked) decals.ring(p.x, p.y, p.z, mk.radius + 0.25, 0.3, look.core, 1);
      }
      for (const [e, w] of c.wave) {
        const p = c.transform.get(e)?.pos;
        if (!p) continue;
        decals.style(aoeLook(creatureOf(g, w.owner)?.id));
        const ring = attackLook(g, w.owner).ring;
        const l = w.lane;
        if (l && !l.look && horrorOf(g, w.owner)) continue; // (the wall of water is seen as it comes: surgeView.ts)
        if (l) { // the lane, faint, and the band the water holds, bright
          const yaw = Math.atan2(l.dx, l.dz);
          const r = w.r + w.speed * alpha;
          decals.lane(p.x, p.y, p.z, yaw, w.reach, l.half, 1, ring, 0.3);
          decals.lane(p.x + l.dx * (r - w.width), p.y, p.z + l.dz * (r - w.width), yaw, w.width + 0.6, l.half, 1, ring, 1);
        } else decals.ring(p.x, p.y, p.z, w.r + w.speed * alpha, w.width, ring);
      }
      for (const [e, h] of c.hazard) { // the reach of a cloud, faint, on the ground under it
        const p = h.cloud && c.transform.get(e)?.pos;
        if (p) decals.disc(p.x, p.y, p.z, h.radius, 1, CLOUDS[h.look ?? h.cloud!].mark, 0.28);
      }
      ground.draw(decals, time);
      decals.end(time);
    },
  };
}
