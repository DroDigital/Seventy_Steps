/**
 * The blows of every creature that is not one of the horrors (`isQuiet`: lesser, greater, ally and the plain named), drawn quietly (round 90,
 * render only; asked: "many of the lower-tier creatures' attack animations and telegraphs appear acceptable but overly elaborate; in
 * high-density combat scenarios, this detracts from the intended eerie atmosphere"): one graphic mark of its own (data/foeBlows.ts,
 * `blowKit.ts`), the track of the limb that strikes and at most a few specks of its matter, in three hues that drift as the mark fades. Here the
 * game's events and each creature's move are read (`foeBody.ts` for the blow itself, `foeWound.ts` for what it leaves on whom it meets,
 * `foeCast.ts` for casters) and a crowd is thinned (`foeCrowd.ts`: the nearest few draw all, the next few marks, the rest little, and one rolling
 * budget is shared by all). The horrors' are render/bodyFx.ts' and render/castFx.ts'. Read-only on the simulation.
 */

import { moveDef } from '../systems/actions';
import { isAbsent, type Game } from '../systems/components';
import { shownFrame } from '../systems/heldBlows';
import { createAirDrawnIn } from './airDrawnIn';
import { LANDS } from './audio/impact';
import { isQuiet } from './attackLook';
import { createBlowKit } from './blowKit';
import { createFoeBody, type BodyKit } from './foeBody';
import { createCasts } from './foeCast';
import type { PointOf } from './gazes';
import { blowFor, createFoeCtx, freshTrack, type Track } from './foeCtx';
import { createCrowd, type Crowd } from './foeCrowd';
import { createFoeWound } from './foeWound';
import type { FoeBlow } from '../data/foeBlows';
import type { GroundFx } from './groundFx';
import type { Particles } from './particles';

export interface FoeFx {
  /** `time`: the render second. */
  update(alpha: number, time?: number): void;
  crowd: Crowd;
}

/** Where a body has the point its beams leave by, and its eyes; and what a test may stand in: the blow each creature draws, the dice, the crowd. */
export interface FoeFxOptions {
  mouth?: PointOf;
  eyes?: PointOf;
  blows?: (who: string) => FoeBlow;
  rng?: () => number;
  crowd?: Crowd;
}

const FAR = 80; // metres beyond which a blow is not read at all

export function createFoeFx(g: Game, fx: Particles, ground: GroundFx, body: BodyKit, o: FoeFxOptions = {}): FoeFx {
  const c = g.ecs.c;
  const kit = createBlowKit(fx, ground, { now: () => g.frame / 60, rng: o.rng });
  const crowd = o.crowd ?? createCrowd();
  const ctx = createFoeCtx(g, fx, ground, kit, crowd, o.blows ?? blowFor);
  const wound = createFoeWound(ctx);
  const blows = createFoeBody(ctx, body);
  const casts = createCasts(ctx, { mouth: o.mouth, eyes: o.eyes, source: (id) => body.points.source(id, c.actor.get(id)?.move ?? '') });
  const enemy = (id: number): boolean => id !== g.player.id && c.combatant.get(id)?.faction === 'enemy';
  const airIn = createAirDrawnIn(g, fx);
  const tracks = new Map<number, Track>();

  g.events.on('Hit', (e) => {
    if (e.lingering || !enemy(e.attacker) || !isQuiet(g, e.attacker) || !LANDS.includes(e.outcome)) return;
    wound(e.attacker, e.target, e.damage, blows.wayOf(e.attacker));
  });
  g.events.on('Shot', (e) => casts.shot(e));
  g.events.on('Teleported', (e) => casts.teleported(e));
  g.events.on('GazeBurst', (e) => casts.gazed(e));
  g.events.on('Erupted', (e) => casts.erupted(e));

  return {
    crowd,
    update(alpha, time = g.frame / 60) {
      ctx.rank();
      kit.drain();
      const me = c.transform.get(g.player.id)?.pos;
      if (tracks.size > 64) for (const id of tracks.keys()) if (!c.actor.has(id)) tracks.delete(id);
      for (const [id, a] of c.actor) {
        if (id === g.player.id || !isQuiet(g, id) || isAbsent(g, id)) continue;
        const def = moveDef(a);
        const tr = c.transform.get(id);
        if (!def || !tr || (me && Math.hypot(tr.pos.x - me.x, tr.pos.z - me.z) > FAR)) continue;
        const was = tracks.get(id);
        const same = !!was && was.move === a.move && was.frame <= a.frame; // (the same move, the frame no earlier than it was)
        const st = same ? was : freshTrack(a.move);
        st.frame = a.frame;
        tracks.set(id, st);
        casts.winding(id, a, def, st);
        if (enemy(id)) airIn(id, a.move!, def, a.frame);
        if (def.hit && enemy(id)) blows.show(id, a.move!, def, Math.min(def.frames, shownFrame(a, alpha)), time);
      }
      casts.fronts(alpha);
      blows.keep((id) => !!c.actor.get(id)?.move);
    },
  };
}
