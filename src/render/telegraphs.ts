/**
 * Boss telegraphs (render only, spec §3E): while a boss winds up, the ground shows where its blow
 * will land, filling as the blow comes — a swing's arc, a slam's disc, a charge's lane, the lines
 * its bolts and beams will run along, the circle a pool will spread in, the arc a sweeping beam
 * will cross, the ground an eruption will mark, a quake's gathering ring, a vortex's reach and the
 * blast at its heart, a gaze's line — and while they last, the marks themselves and each quake's
 * racing ring. Only bosses show all of these. Read-only on the simulation.
 * A horror brought over to the rework, and every ordinary creature (docs/FX_FIDELITY.md; render/fromBody.ts), shows only what its body
 * cannot, a dread that strikes the mind, a look, ground that will open, a pool: keptWarnings.ts.
 */

import type { Entity } from '../core/ecs';
import type { V3 } from '../core/geom';
import { FOE_BODY } from '../data/foeTrails';
import { foeWarningsOf } from '../data/warnings';
import type { MoveDef } from '../data/moves';
import { moveDef } from '../systems/actions';
import { isAbsent, type Game } from '../systems/components';
import { targetOf } from '../systems/specials';
import { blowOrigin } from '../systems/strikes';
import { creatureOf } from '../systems/creatures';
import { covered } from '../systems/travel';
import { aoeLook } from './aoeLook';
import { petrifies } from './stoneGaze';
import { attackLook, beamLook } from './attackLook';
import { CLOUDS, matterLook } from './matterLook';
import type { Decals } from './decals';
import type { GroundFx } from './groundFx';
import { drawnFromBody, fromBody, quietBody } from './fromBody';
import { keptWarnings, markFill, markLit } from './keptWarnings';
import { surfaceAt } from './matterForms';

/** Metres past its court's wall that a vortex's swirl is drawn (2026-10-29: Azathoth's pull reaches 189 m, and covered the screen in dots). */
const COURT_SWIRL = 6;

export interface Telegraphs {
  update(alpha: number, time: number): void;
}

/** A warning lies on the water where there is any: under a horror's flood it was not seen. */
const afloat = (g: Game, p: V3): V3 => ({ x: p.x, y: Math.max(p.y, surfaceAt(g, p.x, p.z).y), z: p.z });

export function createTelegraphs(g: Game, decals: Decals, ground: GroundFx): Telegraphs {
  const c = g.ecs.c;
  const lerp = (id: Entity, alpha: number): V3 | undefined => {
    const tr = c.transform.get(id);
    if (!tr) return undefined;
    const x = tr.prev.x + (tr.pos.x - tr.prev.x) * alpha;
    const z = tr.prev.z + (tr.pos.z - tr.prev.z) * alpha;
    return { x, y: g.world.ground(x, z), z };
  };

  /** What an ordinary creature's move warns of at this frame, and the front of its dread as it runs out. */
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
    const { danger: DANGER, ring: RING, mind: MIND, line } = attackLook(g, id); // (lifted: a mark in near black on a dark floor is not seen)
    const LINE = def.shot || def.sweep ? beamLook(g, id).line : line; // (a beam's line in the beam's own light)
    const p = lerp(id, alpha)!;
    const tr = c.transform.get(id)!;
    const yaw = tr.prevYaw + (tr.yaw - tr.prevYaw) * alpha;
    const body = c.body.get(id)?.radius ?? 0.5;
    const quarry = targetOf(g, id);
    const tp = quarry !== id ? lerp(quarry, alpha) : undefined;
    const toward = tp ? Math.atan2(tp.x - p.x, tp.z - p.z) : yaw;
    const sa = def.sanity;
    if (sa && !sa.sight && frame >= sa.window[0] && frame < sa.window[1]) {
      const t = (frame - sa.window[0]) / (sa.window[1] - sa.window[0]);
      decals.ring(p.x, p.y, p.z, body + t * sa.range, 0.8, MIND, 0.7 * (1 - t));
    }
    if (drawnFromBody(g, id)) return keptWarnings(g, id, def, def.then ? c.actor.get(id)?.moves[def.then] : undefined, frame, { at: afloat(g, p), yaw, body, quarry: tp && afloat(g, tp) }, attackLook(g, id), decals); // (its body shows the rest)
    const h = def.hit;
    if (h && frame < h.window[1]) {
      const fill = frame / h.window[0];
      const mo = def.motion;
      if (mo && mo.dir === 'facing') decals.lane(p.x, p.y, p.z, yaw, mo.distance * (1 - covered((frame - mo.window[0]) / (mo.window[1] - mo.window[0]), mo.ease)) + h.reach + h.radius, h.radius + 0.3, fill, DANGER); // (what is left of its way)
      else if (h.reach < 0.05) decals.disc(p.x, p.y, p.z, h.radius + 0.4, fill, DANGER);
      else if (Math.abs(h.arc[0] - h.arc[1]) < 1) {
        const a = yaw - (h.arc[0] * Math.PI) / 180;
        decals.disc(p.x + Math.sin(a) * h.reach, p.y, p.z + Math.cos(a) * h.reach, h.radius + 0.4, fill, DANGER);
      } else decals.sector(p.x, p.y, p.z, yaw, h.reach + h.radius, h.arc, fill, DANGER);
    }
    const v = def.volley;
    if (v && frame < v.frame) {
      const fill = frame / v.frame;
      if (v.lob && tp) decals.disc(tp.x, tp.y, tp.z, v.pool?.radius ?? 1.2, fill, DANGER);
      else {
        for (let i = 0; i < v.count; i++) {
          const a = toward + (v.count > 1 ? (i / (v.count - 1) - 0.5) * v.spread * (Math.PI / 180) : 0);
          decals.lane(p.x, p.y, p.z, a, Math.min(v.range, 16), 0.06 + 0.5 * v.radius * fill, fill, LINE, 0.8);
        }
      }
    }
    if (def.shot && frame < def.shot.frame) {
      const fill = frame / def.shot.frame;
      decals.lane(p.x, p.y, p.z, toward, def.shot.range, 0.08 + 0.35 * fill, fill, LINE);
    }
    if (def.pool && frame < def.pool.frame && tp) decals.disc(tp.x, tp.y, tp.z, def.pool.radius, frame / def.pool.frame, DANGER);
    const m = def.marks;
    if (m && frame < m.frame && (m.pattern === 'beats' || m.pattern === 'spiral' || m.pattern === 'scatter')) { // a blind horror's: the ground about its body they will be laid on (the spots themselves are laid as the wind-up ends)
      const fill = frame / m.frame;
      if (m.pattern === 'beats') {
        const rings = m.rings ?? 2;
        for (let i = 0; i < rings; i++) decals.ring(p.x, p.y, p.z, body + m.ring[0] + (rings > 1 ? ((m.ring[1] - m.ring[0]) * i) / (rings - 1) : 0) + m.radius, m.radius * 2, DANGER, 0.2 + 0.3 * fill);
      } else if (m.pattern === 'spiral') decals.swirl(p.x, p.y, p.z, body + m.ring[1] + m.radius, DANGER, 0.3 + 0.4 * fill);
      else decals.ring(p.x, p.y, p.z, body + m.ring[1] + m.radius, m.ring[1] - m.ring[0] + m.radius * 2, DANGER, 0.12 + 0.2 * fill);
    } else if (m && frame < m.frame && tp) {
      const mark = m.look ? matterLook(attackLook(g, id), m.look).danger : DANGER; // (a conflagration is orange under every horror)
      if (m.pattern === 'spokes') { // the lines the fire will run along, from the horror toward the target and round
        const n = m.spokes ?? 3;
        for (let s = 0; s < n; s++) decals.lane(p.x, p.y, p.z, toward + (s / n) * Math.PI * 2, body + m.ring[1] + m.radius, m.radius, frame / m.frame, mark, 0.8);
      } else {
        decals.disc(tp.x, tp.y, tp.z, m.radius, frame / m.frame, mark);
        decals.ring(tp.x, tp.y, tp.z, m.ring[1] + m.radius, 0.3, mark, 0.5);
      }
    }
    const wv = def.wave;
    if (wv?.lane && frame < wv.frame) decals.lane(p.x, p.y, p.z, toward, wv.reach, wv.lane.half, frame / wv.frame, RING, 0.9); // the lane the water will take
    else if (wv && frame < wv.frame) decals.ring(p.x, p.y, p.z, body + 0.6 + 2.4 * (frame / wv.frame), 0.35, RING, 0.9);
    const cl = def.cloud;
    if (cl && frame < cl.frame) decals.swirl(p.x, p.y, p.z, body + cl.radius * 1.6, CLOUDS[cl.look ?? cl.kind].billow[0], 0.7);
    const sw = def.sweep;
    if (sw && frame < sw.window[0]) { // the arc it will cross, and where it starts (the beam itself shows as it sweeps)
      const o = sw.heart ? blowOrigin(g, id, true) : p; // (the Colour's shaft stands at the well, not at the body)
      for (let arm = 0; arm < (sw.arms ?? 1); arm++) {
        const bearing = yaw + arm * Math.PI * 2 / (sw.arms ?? 1);
        decals.sector(o.x, o.y, o.z, bearing, sw.length, sw.arc, frame / sw.window[0], LINE, 0.6);
        decals.lane(o.x, o.y, o.z, bearing - (sw.arc[0] * Math.PI) / 180, sw.length, sw.width, 1, LINE);
      }
    }
    const b = def.barrage;
    if (b && frame < b.window[0]) decals.disc(p.x, p.y, p.z, body + 1.5, frame / b.window[0], LINE, 0.8);
    const pl = def.pull;
    if (pl && frame < pl.window[1]) {
      const o = pl.heart ? blowOrigin(g, id, true) : p; // (the Colour draws toward its well)
      decals.swirl(o.x, o.y, o.z, Math.min(pl.range, (c.fight.get(id)?.arena.radius ?? Infinity) + COURT_SWIRL), MIND, 0.6); // (a colossus's pull reaches past its court: the court is what is drawn, not the whole sky's ground)
      const blast = def.then ? c.actor.get(id)?.moves[def.then]?.hit : undefined;
      if (blast) decals.disc(p.x, p.y, p.z, blast.radius + 0.4, frame / pl.window[1], DANGER);
    }
    const ef = def.effect;
    if (ef?.kind === 'gaze' && frame < ef.window[1] && !petrifies(g, id)) decals.lane(p.x, p.y, p.z, toward, ef.range, 0.5, frame / ef.window[0], MIND, 0.7); // (a petrifier's look is a light that falls on all it sees: render/stoneGaze.ts)
    if (ef?.kind === 'summon' && frame < ef.window[0]) decals.ring(p.x, p.y, p.z, body + 3, 0.5, MIND, 0.8);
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
        if (def && !c.fight.has(id) && c.combatant.get(id)?.faction === 'enemy' && !isAbsent(g, id) && !c.dead.has(id) && quietBody(g, id)) foe(id, def, a.frame + alpha, alpha);
      }
      for (const [e, mk] of c.mark) {
        const p = c.transform.get(e)?.pos;
        if (!p) continue;
        decals.style(aoeLook(creatureOf(g, mk.owner)?.id));
        const look = matterLook(attackLook(g, mk.owner), mk.look);
        const locked = mk.seek && mk.delay <= mk.seek.lock; // a creeping mark that has stopped: the moment to roll
        const left = mk.delay - alpha;
        if (drawnFromBody(g, mk.owner)) decals.disc(p.x, p.y, p.z, mk.radius, markFill(left), locked ? look.core : look.danger, markLit(mk.total - left, left)); // (whole from its first frame, and closing as every warning does)
        else decals.disc(p.x, p.y, p.z, mk.radius, 1 - left / mk.total, locked ? look.core : look.danger);
        if (locked) decals.ring(p.x, p.y, p.z, mk.radius + 0.25, 0.3, look.core, 1);
      }
      for (const [e, w] of c.wave) {
        const p = c.transform.get(e)?.pos;
        if (!p) continue;
        decals.style(aoeLook(creatureOf(g, w.owner)?.id));
        const ring = attackLook(g, w.owner).ring;
        const l = w.lane;
        if (l && !l.look && fromBody(g, w.owner)) continue; // (the wall of water is seen as it comes: surgeView.ts)
        if (l) { // the lane, faint, and the band the water holds, bright
          const yaw = Math.atan2(l.dx, l.dz);
          const r = w.r + w.speed * alpha;
          decals.lane(p.x, p.y, p.z, yaw, w.reach, l.half, 1, ring, 0.3);
          decals.lane(p.x + l.dx * (r - w.width), p.y, p.z + l.dz * (r - w.width), yaw, w.width + 0.6, l.half, 1, ring, 1);
        } else decals.ring(p.x, p.y, p.z, w.r + w.speed * alpha, w.width, ring);
      }
      for (const [e, h] of c.hazard) { // the reach of a cloud, faint, on the ground under it
        const p = h.cloud && c.transform.get(e)?.pos;
        if (p) decals.disc(p.x, p.y, p.z, h.radius, 1, CLOUDS[h.look ?? h.cloud!].billow[0], 0.28);
      }
      ground.draw(decals, time);
      decals.end(time);
    },
  };
}
