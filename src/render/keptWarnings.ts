/**
 * The warnings a blow keeps (docs/FX_FIDELITY.md, "The warnings"; data/warnings.ts says which blows have one): what its body cannot
 * show. Each is there whole from its first frame, dim while the blow is held, and closes in its last twenty frames, the same for every
 * creature: an edge that comes in, or a front that fills it, brightening as it lands. A mark's own disc closes on the same clock
 * (`markFill`: render/telegraphs.ts). For the horrors brought over (render/fromBody.ts), the others keeping the old ones until they are, and
 * for every ordinary creature, which had none (`warnings`: which of them it keeps, data/warnings.ts `foeWarningsOf`).
 */

import type { V3 } from '../core/geom';
import type { Entity } from '../core/ecs';
import type { MoveDef } from '../data/moves';
import { closed, litOf, WARN, warningsOf, type Warning } from '../data/warnings';
import type { Game } from '../systems/components';
import { blowOrigin } from '../systems/strikes';
import type { AttackLook } from './attackLook';
import type { Decals } from './decals';
import { petrifies } from './stoneGaze';

/** How a warned blow stands: where its body and its quarry are drawn, and the way it faces. */
export interface Standing { at: V3; yaw: number; body: number; quarry?: V3; quiet?: boolean } // (`quiet`: an ordinary creature's, one thin edge where a horror's has three)

/** How full, and how bright, a mark on the ground is `left` frames before it bursts, `laid` frames after it was laid. */
export const markFill = (left: number): number => closed(left);
export const markLit = (laid: number, left: number): number => litOf(laid, left);

const BEHIND = 3; // metres behind its quarry that a voice's edge starts from
const EDGES = [[1, 0.7], [0.72, 0.35], [0.5, 0.2]] as const; // the rings of it: how far out each is, of the first, and metres wide
const QUIET = 0.55; // how bright an ordinary creature's voice is drawn, of a horror's
const PULL_EDGE = 6; // metres past its court's wall a vortex's reach is drawn (render/telegraphs.ts)

/** Draws what blow `def` warns of at `frame`; `then`: the blow it runs on into. */
export function keptWarnings(g: Game, id: Entity, def: MoveDef, then: MoveDef | undefined, frame: number, s: Standing, look: AttackLook, decals: Decals, warnings: readonly Warning[] = warningsOf(def, then)): void {
  for (const w of warnings) {
    const left = w.lands - frame;
    const { at, quarry } = s;
    if (left <= 0 && w.kind !== 'pull' && w.kind !== 'gaze') continue;
    const [k, lit] = [closed(left), litOf(frame, left)];
    const toward = quarry ? Math.atan2(quarry.x - at.x, quarry.z - at.z) : s.yaw;
    switch (w.kind) {
      case 'marks': { // where the ground will open: about its quarry, or about itself (the spots are laid as the wind-up ends)
        const m = def.marks!;
        const own = m.pattern === 'beats' || m.pattern === 'spiral' || m.pattern === 'scatter';
        const o = own || !quarry ? at : quarry;
        decals.ring(o.x, o.y, o.z, (own ? s.body : 0) + m.ring[1] + m.radius, 0.3, look.danger, 0.8 * lit);
        break;
      }
      case 'lob': {
        if (quarry) decals.disc(quarry.x, quarry.y, quarry.z, def.volley!.pool?.radius ?? 1.2, k, look.danger, lit);
        break;
      }
      case 'pool': {
        if (quarry) decals.disc(quarry.x, quarry.y, quarry.z, def.pool!.radius, k, look.danger, lit);
        break;
      }
      case 'heart': {
        const [sw, o] = [def.sweep!, blowOrigin(g, id, true)];
        for (let arm = 0; arm < (sw.arms ?? 1); arm++) decals.lane(o.x, g.world.ground(o.x, o.z, o.y), o.z, s.yaw + (arm * Math.PI * 2) / (sw.arms ?? 1) - (sw.arc[0] * Math.PI) / 180, sw.length, sw.width, k, look.line, lit);
        break;
      }
      case 'pull': {
        const pl = def.pull!;
        if (frame >= pl.window[1]) break;
        const o = pl.heart ? blowOrigin(g, id, true) : at;
        const reach = Math.min(pl.range, (g.ecs.c.fight.get(id)?.arena.radius ?? Infinity) + PULL_EDGE);
        decals.swirl(o.x, g.world.ground(o.x, o.z, o.y), o.z, reach, look.mind, left > 0 ? lit : WARN.waits);
        break;
      }
      case 'blast': {
        const r = then!.hit!.radius + 0.4;
        decals.disc(at.x, at.y, at.z, r, k, look.danger, lit);
        break;
      }
      case 'gaze': { // (a petrifier's look is a light that falls on all it sees: render/stoneGaze.ts)
        if (frame < def.effect!.window[1] && !petrifies(g, id)) decals.lane(at.x, at.y, at.z, toward, def.effect!.range, 0.5, k, look.mind, left > 0 ? lit : 1);
        break;
      }
      case 'mind': { // how far the voice will carry; and in its last frames its edge comes in to the mouth that gives it: from there, or, for one that carries past sight, from just behind who hears it
        const range = def.sanity!.range;
        const from = Math.min(range, (quarry ? Math.hypot(quarry.x - at.x, quarry.z - at.z) : range) + BEHIND);
        const seen = lit * (s.quiet ? QUIET : 1);
        decals.ring(at.x, at.y, at.z, s.body + range, s.quiet ? 0.3 : 0.55, look.mind, seen);
        if (k > 0) for (const [on, wide] of s.quiet ? EDGES.slice(1, 2) : EDGES) decals.ring(at.x, at.y, at.z, s.body + (1 - k) * from * (s.quiet ? 1 : on), wide * (0.7 + 0.6 * k), look.core, seen); // (its pale heart: its own hue went dark on the bright water)
        break;
      }
    }
  }
}
