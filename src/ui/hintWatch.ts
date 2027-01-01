/**
 * What to tell a new investigator before it costs them (round 46, the first hour): hints that wait to be struck, or to fall, came
 * too late for the things a first fight, a first empty breath and a first horror's mist teach hardest. These are looked at a
 * couple of times a second: a foe closing in, the breath gone, a wall of fog near, a person to talk to, a lit door, a doorway that only insight
 * shows, a horror's gate still shut, a shortcut still barred (round 127), a relic found, a weapon found late beside a reinforced one, silver carried, insight to spare, a foe the lantern's light
 * keeps off. Pure: the game is read,
 * nothing is changed (ui/hints.ts raises the ones not yet shown).
 */

import { distXZ } from '../core/geom';
import { FOUND } from '../data/discoveries';
import { fogNear } from '../systems/fogGates';
import { isAbsent, type Game } from '../systems/components';
import { shutIn } from '../data/shutIns';
import { LORE } from '../data/tuning';
import { surplusInsight } from '../systems/insight';
import { owned } from '../systems/relics';
import { isOpened } from '../systems/shortcuts';
import { worldLayout } from '../world/placements';

export type Watched = 'fight' | 'breath' | 'fog' | 'talk' | 'door' | 'passage' | 'gate' | 'relic' | 'transfer' | 'lore' | 'silver' | 'shortcut' | 'shy';

const NEAR = { foe: 32, fog: 14, person: 7, door: 14, passage: 10, shortcut: 6 }; // metres

/** Whether a doorway or bridge that insight alone shows stands open within reach of `me`: the first the investigator is shown. */
function nearPassage(g: Game, me: { x: number; z: number }): boolean {
  const c = g.ecs.c;
  for (const id of c.piece.keys()) {
    const l = c.layer.get(id);
    const at = c.transform.get(id)?.pos;
    if (l?.shown && l.minInsight !== undefined && at && distXZ(at, me) <= NEAR.passage) return true;
  }
  return false;
}

/** Whether a shortcut still barred stands within reach of `me` (round 127): either side of it, the first one met. */
function nearBarred(g: Game, me: { x: number; z: number }): boolean {
  return worldLayout().shortcuts.some((s) => !isOpened(g, s.id) && distXZ(s, me) <= NEAR.shortcut);
}

/** Whether a horror's gate that is still shut (its horror not yet found: discovery.ts) stands within reach of `me` (round 64). */
function nearShutGate(g: Game, me: { x: number; z: number }): boolean {
  const c = g.ecs.c;
  for (const [id, p] of c.piece) if (p.def.minFound !== undefined && !c.layer.get(id)?.shown && distXZ(p.def, me) <= FOUND.gate) return true;
  return false;
}

export function watch(g: Game): Watched[] {
  const c = g.ecs.c;
  const me = c.transform.get(g.player.id)?.pos;
  if (!me || (c.health.get(g.player.id)?.hp ?? 0) <= 0) return [];
  const out: Watched[] = [];
  for (const [id, br] of c.brain) if (br.shy && !isAbsent(g, id)) {
    out.push('shy');
    break;
  }
  for (const [id, br] of c.brain) {
    if (br.target !== g.player.id || br.state !== 'engage' || isAbsent(g, id) || c.minion.has(id)) continue;
    const at = c.transform.get(id)?.pos;
    if (at && distXZ(at, me) <= NEAR.foe) {
      out.push('fight');
      break;
    }
  }
  if ((c.stamina.get(g.player.id)?.value ?? 1) < 1) out.push('breath');
  if (fogNear(g, me, NEAR.fog)) out.push('fog');
  for (const [id, who] of c.npc) {
    const [at, what] = [c.transform.get(id)?.pos, shutIn(who) ? 'door' : 'talk'] as const;
    if (at && distXZ(at, me) <= NEAR[what === 'door' ? 'door' : 'person'] && !out.includes(what)) out.push(what);
  }
  if (nearPassage(g, me)) out.push('passage');
  if (nearShutGate(g, me)) out.push('gate');
  if (nearBarred(g, me)) out.push('shortcut');
  if (g.overworld && owned(g).length) out.push('relic');
  if (g.player.arms.length > 1 && Object.values(g.player.reinforced).some((n) => n > 0)) out.push('transfer');
  if (g.player.silver > 0) out.push('silver'); // given, found or bought: what it is for, and how it is loaded
  if (surplusInsight(g) >= LORE.hintAt) out.push('lore'); // insight with no other use: it can be offered for Echoes (round 61)
  return out;
}
