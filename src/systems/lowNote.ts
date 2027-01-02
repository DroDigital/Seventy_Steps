/**
 * The low note (docs/OUTSIDENESS.md 7.2, I): for whoever the thing in the night sky has its claim on, whatever lies hidden within a dozen metres gives one note, low, in the key of what is
 * sung up there (data/claimSong.ts `TONE`); once each, and then it has been told. What lies hidden is what the game itself keeps out of the way: a secret door and a bridge that are not
 * open yet, and what was put or left in corners: books, hoards, cartridges, oil, keepsakes, somebody's things. What he could not see even if he stood before it gives none, for that would be to
 * lead him to a bare wall. As soon as he has told somebody the truth of that night it is over (data/standing.ts `knack`). Pure: no Three.js.
 */

import { distXZ, type V3 } from '../core/geom';
import { LOW_NOTE } from '../data/roadsFelt';
import { SIM } from '../data/tuning';
import { noteReach } from './bothRoads';
import { isAbsent, type Game } from './components';
import { feel } from './roadsFelt';
import { hostId } from './seats';
import { fighting, inPlay } from './stirClock';

interface State { rung: Set<string>; last: number }
const states = new WeakMap<Game, State>();

/** What lies hidden about `me`, by a name of its own, and how far off. */
export function hiddenNear(g: Game, me: V3, reach: number): { key: string; at: V3; d: number }[] {
  const c = g.ecs.c;
  const out: { key: string; at: V3; d: number }[] = [];
  const add = (key: string, at: V3): void => {
    const d = distXZ(at, me);
    if (d <= reach && Math.abs(at.y - me.y) < LOW_NOTE.rise) out.push({ key, at, d });
  };
  for (const [e, t] of c.tome) if (!t.note && t.rose === undefined && !isAbsent(g, e)) add(t.name, c.transform.get(e)!.pos); // (a letter on a table is in nobody's way; nor is a vial that a horror has just left)
  for (const [e, l] of c.loot) if (l.place) add(l.place, c.transform.get(e)!.pos);
  for (const [e, l] of c.layer) {
    const d = c.piece.get(e)?.def;
    if (d?.seal && l.shown && l.open === 0) add(`way:${Math.round(d.x)}:${Math.round(d.z)}`, { x: d.x, y: g.world.ground(d.x, d.z), z: d.z });
  }
  return out;
}

/** Each step: the nearest of them that has not rung yet rings. */
export function lowNote(g: Game): void {
  if (!g.overworld || g.frame % LOW_NOTE.look) return;
  const reach = noteReach(g);
  if (!reach || !inPlay(g)) return;
  const s = states.get(g) ?? (states.set(g, { rung: new Set(), last: -Infinity }), states.get(g)!);
  if (g.frame - s.last < LOW_NOTE.apart * SIM.hz) return;
  const me = g.ecs.c.transform.get(hostId(g))!.pos;
  const [near] = hiddenNear(g, me, reach).filter((h) => !s.rung.has(h.key)).sort((a, b) => a.d - b.d);
  if (!near || fighting(g, me)) return;
  s.rung.add(near.key);
  s.last = g.frame;
  g.events.emit('RoadSound', { what: 'note', at: { ...near.at } });
  feel(g, 'note');
}
