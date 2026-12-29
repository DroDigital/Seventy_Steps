/**
 * The console's word for those who can be in the investigator's care (docs/IN_YOUR_CARE.md): `care` says how it stands with each of them, and
 * `care <id>` brings one to where they are, two steps before them and looking at them: whoever is in his care now, or whoever could be asked.
 * It begins nothing: that is a held answer, there as anywhere. Pure: no Three.js.
 */

import { yawOf } from '../core/geom';
import { careOf, CARES } from '../data/careFolk';
import type { Care } from '../data/careFolk/types';
import { npcDef } from '../data/npcs';
import { shutInSpot } from '../world/shutInAt';
import { personSpot } from '../world/personAt';
import { careStill } from './care';
import { careAsked, isGiven, isKept, isLost } from './careKept';
import { clearWay, spotAt, type Stand } from './careWalk';
import { teleport } from './checkpoints';
import type { Game } from './components';
import { npcPlace } from './npcs';

const state = (g: Game, c: Care): string => {
  if (isKept(g, c.id)) return 'kept';
  if (isGiven(g, c.id)) return 'given up';
  if (isLost(g, c.id)) return 'lost';
  if (g.care?.id === c.id) return `in your care, halt ${c.halts[g.care.halt]!.id}, ${careStill(g) ?? 'awake'}`;
  return careAsked(g, c.id) ? 'asked' : 'not asked';
};

/** Where they are now, whether they have been set down in the world yet or not. */
function where(g: Game, c: Care): Stand | undefined {
  const tr = g.care?.id === c.id ? g.ecs.c.transform.get(g.care.e) : undefined;
  if (tr) return { x: tr.pos.x, z: tr.pos.z, yaw: tr.yaw };
  const sign = npcDef(c.who);
  return (sign && npcPlace(sign)) || personSpot(c.who, g) || personSpot(c.who) || shutInSpot(c.who)?.place || spotAt(c.halts[0].at);
}

export function careCommand(g: Game, args: readonly string[]): string {
  if (!args.length) return CARES.length ? CARES.map((c) => `${c.id}: ${state(g, c)}`).join('; ') : 'Nobody can be in your care yet.';
  const c = args.length === 1 ? careOf(args[0]!) : undefined;
  const at = c && where(g, c);
  if (!c || !at) return `Usage: care [${CARES.map((x) => x.id).join('|')}]`;
  let to = { x: at.x + Math.sin(at.yaw) * 2, z: at.z + Math.cos(at.yaw) * 2 };
  for (let k = 0; k < 12 && !clearWay(g, at, to); k++) { // before them, or round them until there is room
    const a = at.yaw + (k % 2 ? -1 : 1) * Math.ceil((k + 1) / 2) * 0.5;
    to = { x: at.x + Math.sin(a) * 2, z: at.z + Math.cos(a) * 2 };
  }
  teleport(g, { ...to, yaw: yawOf(at.x - to.x, at.z - to.z) });
  return `${c.id}: ${state(g, c)}.`;
}
