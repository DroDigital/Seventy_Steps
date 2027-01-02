/**
 * At the edge of his light (docs/OUTSIDENESS.md 8.2, III): "a guard of light to save the city from the nightmare that stalks in darkness". For whoever is looked out for by so many, one of
 * the lesser ones that comes at him out of the dark is stopped, once in a fight, as the light of his lantern falls on it: it shrinks from it, one foot goes back, and it stands for half a
 * second (data/standing.ts `edge`); then it comes on. Never one that flies, never a greater foe or a horror, never one whose blow is on its way, and never one that begins in the light.
 * How it shrinks is its own body's (render/models/modelPlayer.ts `shrinks`). Pure: no Three.js.
 */

import type { Entity } from '../core/ecs';
import { distXZ } from '../core/geom';
import { EDGE } from '../data/roadsFelt';
import { SIM } from '../data/tuning';
import { hoverOf, type Brain, type Game, type Mover, type Transform } from './components';
import { carriedBy, lanternLit } from './lanternLight';
import { feel } from './roadsFelt';
import { hostId } from './seats';
import { favour } from './standing';
import { walk } from './tactics';

/** What one in a fight knows of the edge. */
export interface Edge {
  out: boolean; // it has been beyond it since the fight began
  left: number; // frames it still stands there; less than nothing: it has stood, and does not again
}

/** How far out the edge is now. */
export const edgeAt = (g: Game): number => EDGE.at * carriedBy(g);

/** One step of a hunter that is no horror and has no blow on its way: true while it stands at the edge of his light. */
export function atTheEdge(g: Game, id: Entity, br: Brain, m: Mover, tr: Transform): boolean {
  if (br.state !== 'engage') {
    if (br.edge) br.edge = undefined; // (the next time is another fight)
    return false;
  }
  const seconds = favour(g, 'edge');
  if (!seconds || br.target !== hostId(g) || !lanternLit(g) || g.ecs.c.dread.get(id)?.tier !== 'lesser' || hoverOf(br) > 0 || !br.def.params.mobile) return false;
  const e = (br.edge ??= { out: false, left: 0 });
  if (e.left < 0) return false;
  const light = g.ecs.c.transform.get(hostId(g))!.pos;
  const whole = seconds * SIM.hz;
  if (e.left === 0) {
    const d = distXZ(tr.pos, light);
    if (d > edgeAt(g)) e.out = true;
    if (!e.out || d > edgeAt(g)) return false;
    e.left = whole;
    g.events.emit('BodyAct', { entity: id, act: 'edge' });
    feel(g, 'edge');
  }
  const on = 1 - e.left / whole;
  if (on >= EDGE.moves[0] && on < EDGE.moves[1]) walk(m, tr.pos, light, EDGE.back, true); // (one foot goes back)
  if (--e.left <= 0) e.left = -1;
  return true;
}
