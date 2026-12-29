/**
 * What a person does while they wait, and where (data/npcActs.ts has it for the people met): and for the trader at the lamps, who has no entry,
 * Morgan's — his back or a shoulder against the street lamp raised beside him (world/traderPlan.ts), at the place his region gave him. And for
 * those who wait at the places of interest (data/placePeople/; 2026-12-28) what their data says, where they stand in this game: nothing is
 * stood there for them (the fixture 'none'), for the place is theirs already. Pure: no Three.js.
 */

import { ACTS, type Act, type Doing } from '../data/npcActs';
import { waiting, type Waiting } from '../data/placeFolk';
import { personSpot, type PersonSpot } from '../world/personAt';
import { traderSpot } from '../world/traderAt';
import type { Game } from './components';
import { stoodAt } from './placeFolk';
import { sitsAwayAct } from './sitsAway';

const traders = new Map<string, Act>();
const placed = new WeakMap<PersonSpot, Act<Doing>>();

/** What one who waits at a place does, at `spot`. */
function actAt(who: Waiting, spot: PersonSpot): Act<Doing> {
  let act = placed.get(spot);
  if (!act) {
    const { kind, heeds, calm } = who.act;
    placed.set(spot, (act = { kind, post: { x: spot.x, z: spot.z, yaw: spot.yaw, fixture: 'none', rise: 0 }, ...(heeds && { heeds }), ...(calm && { calm }) }));
  }
  return act;
}

/** Of one whose place never changes, the people at the signs and the traders; and, with the game, of everybody who is seen: those who wait stand where this game has them. */
export function actFor(id: string): Act | undefined;
export function actFor(id: string, g: Game): Act<Doing> | undefined;
export function actFor(id: string, g?: Game): Act<Doing> | undefined {
  const own = ACTS[id];
  if (own) return (g && sitsAwayAct(g, id)) ?? own; // (away from it for a while: data/sitsAway.ts)
  const who = g && waiting(id);
  if (who) {
    const spot = stoodAt(g, id) ?? personSpot(id, g);
    return spot && actAt(who, spot);
  }
  let act = traders.get(id);
  if (!act) {
    const t = traderSpot(id);
    if (t) traders.set(id, (act = { kind: t.lean, post: { x: t.x, z: t.z, yaw: t.yaw, fixture: 'post', rise: ACTS.morgan.post!.rise } }));
  }
  return act;
}
