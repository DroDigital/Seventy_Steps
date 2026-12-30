/**
 * Somebody who has a place of their own by a sign and sits for a while where somebody else waits (2026-12-29; data/sitsAway.ts). It is one body that is at the one place or at the
 * other, never at both: there while the investigator is about there, at home while he is anywhere else. It changes places only where neither chair can be seen, as those who wait
 * do (placeFolk.ts), so nobody is seen to go, and nobody is at a loss for them. Nothing of it is kept in a save: it goes by what has been told. Pure: no Three.js.
 */

import { distXZ, type V3 } from '../core/geom';
import { ACTS, type Act } from '../data/npcActs';
import { npcDef } from '../data/npcs';
import { SIM } from '../data/tuning';
import { AWAY, SITS_AWAY } from '../data/sitsAway';
import { spotOf } from '../world/placePeople';
import { poiSite } from '../world/poiSites';
import type { Game } from './components';
import { reseat } from './npcLife';
import { npcEntity, npcPlace } from './npcs';
import { unseen } from './placeFolk';

interface Stay {
  out: Act | null; // what they do there, while they are there
  since: number; // the frame they said that they would go; long ago, if that was before this world was made
}

const stays = new WeakMap<Game, { me: V3 | null; of: Map<string, Stay> }>();

/** What somebody is at who is away from their own place, with the chair they have there; none for whoever is at home. */
export const sitsAwayAct = (g: Game, id: string): Act | undefined => stays.get(g)?.of.get(id)?.out ?? undefined;

const SITS = 1.4; // metres: how much of one who sits there is to be seen

/** One look, a few times a second (pois.ts). */
export function sitsAwaySystem(g: Game): void {
  const told = g.overworld?.told;
  if (!told) return;
  const kept = stays.get(g) ?? stays.set(g, { me: null, of: new Map() }).get(g)!;
  const me = g.ecs.c.transform.get(g.player.id)!.pos;
  const leapt = !kept.me || distXZ(me, kept.me) > AWAY.leap;
  kept.me = { ...me };
  for (const [id, v] of Object.entries(SITS_AWAY)) {
    const goes = told.has(v.told);
    const stay = kept.of.get(id) ?? kept.of.set(id, { out: null, since: goes ? -Infinity : Infinity }).get(id)!;
    if (goes && stay.since === Infinity) stay.since = g.frame;
    if (!goes) stay.since = Infinity;
    const site = poiSite(v.poi);
    const e = npcEntity(g, id);
    const home = npcPlace(npcDef(id)!);
    if (!site || !home || e === undefined || e === g.care?.e || e === g.player.listening) continue;
    const spot = spotOf(id, 0, { poi: v.poi, spot: v.spot, face: v.face }, site);
    const there = goes && !told.has(v.untold) && g.frame - stay.since >= AWAY.walk * SIM.hz && distXZ(me, spot) <= AWAY.near;
    if (there === !!stay.out) {
      if (goes && !there && told.has(v.untold)) told.add(v.been);
      continue;
    }
    const hidden = (at: { x: number; z: number }): boolean => unseen(g, { x: at.x, y: g.world.ground(at.x, at.z), z: at.z }, SITS);
    if (!leapt && !(hidden(home) && hidden(spot))) continue;
    stay.out = there ? { kind: v.act, calm: true, post: { x: spot.x, z: spot.z, yaw: spot.yaw, fixture: 'folding', rise: 0.55, home: ACTS[id]?.post } } : null;
    reseat(g, e);
  }
}
