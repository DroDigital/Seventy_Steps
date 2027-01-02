/**
 * What the people say to themselves (round 34): passing near one of the fifteen met in the dream, in their sight, a
 * line of what is on their mind is overheard (data/overheard.ts), one at a time, each once between rests. Never in a
 * talk, in a fight, with something hunting the investigator close by, or while they lie dead; and never more than one
 * in HEARD.every frames, whoever it is. 2026-12-28: nor in the first moments after a place's own words; nobody has a name over
 * what they mutter until they have been spoken with, as on the map; and one who waits at a place falls silent once what they waited for is
 * done (their `hush`). A line that would give something away waits its time (`NOT_BEFORE`). Pure: no Three.js.
 */

import { distXZ } from '../core/geom';
import { hash2 } from '../core/rng';
import { t } from '../core/i18n';
import { NOT_BEFORE, OVERHEARD } from '../data/overheard';
import { MUTTER } from '../data/peopleTuning';
import { waiting } from '../data/placeFolk';
import { shutIn } from '../data/shutIns';
import { speakerDef } from '../data/speakers';
import { HEARD, SIM } from '../data/tuning';
import { hasLineOfSight } from '../world/colliders';
import { engagedFights } from './bossFight';
import { isGone } from './careKept';
import { hunted } from './checkpoints';
import { isAbsent, type Game } from './components';
import { stands } from './conditions';
import { placeSpoke } from './pois';

export const heardKey = (npc: string, i: number): string => `heard:${npc}:${i}`;

/** What stands over a muttering: their name once they have been spoken with; until then what anybody passing by would call them. */
function nameOver(g: Game, id: string): string | undefined {
  if (g.overworld!.met.has(id)) return speakerDef(id)?.name;
  return shutIn(id) ? t('hud.behindDoor') : waiting(id)?.hail ?? (speakerDef(id) && t('mark.figure'));
}

/** Every HEARD.look frames: the nearest person within earshot and sight who has a line not yet overheard says it. */
export function overheardSystem(g: Game): void {
  const [ow, c] = [g.overworld, g.ecs.c];
  if (!ow || ow.claiming || g.frame % HEARD.look !== 0 || g.frame - ow.heardAt < HEARD.every) return; // (nobody says anything while the thing in the night sky comes: claim.ts)
  if (g.player.listening !== null || c.dead.has(g.player.id) || (c.health.get(g.player.id)?.hp ?? 0) <= 0 || engagedFights(g).length || hunted(g)) return;
  if (g.frame - placeSpoke(g) < MUTTER.afterPlace * SIM.hz) return;
  const me = c.transform.get(g.player.id)!.pos;
  let best: { npc: string; left: number[]; d: number } | undefined;
  for (const [e, npc] of c.npc) {
    const at = c.transform.get(e)?.pos;
    const lines = OVERHEARD[npc];
    if (!at || !lines || isAbsent(g, e) || isGone(g, npc)) continue;
    const d = distXZ(at, me);
    if (d > HEARD.range || (best && d >= best.d)) continue;
    const hush = waiting(npc)?.hush;
    if (hush && stands(g, hush)) continue;
    const early = NOT_BEFORE[npc];
    const left = lines.map((_, i) => i).filter((i) => !ow.said.has(heardKey(npc, i)) && (!early?.[i] || stands(g, early[i])));
    if (!left.length) continue;
    if (!hasLineOfSight(g.world, { x: me.x, y: me.y + HEARD.seen, z: me.z }, { x: at.x, y: at.y + HEARD.seen, z: at.z })) continue;
    best = { npc, left, d };
  }
  const name = best && nameOver(g, best.npc);
  if (!best || !name) return;
  const i = best.left[Math.floor(hash2(g.frame, best.left.length, 11) * best.left.length)]; // by the frame, not the game's stream: what the people say is not what the world rolls next, and a replay hears the same
  ow.said.add(heardKey(best.npc, i));
  ow.heardAt = g.frame;
  g.events.emit('Overheard', { name, text: OVERHEARD[best.npc][i] });
}
