/**
 * What that night has left in him (docs/OUTSIDENESS.md 4.4; the night itself: claim.ts). Whoever looks up at the point for three seconds, where it stands in the last part of a night, is answered,
 * once in a night: one low note, and his mind is a little calmer. And where nobody moves him for a while he turns to it by himself, wherever he stands: his face goes up to it while it is in the
 * sky, and at any other hour, or under a roof, down to a certain vacant spot on the floor. The nearer he is to the tall man the sooner that happens; among those he stood by it takes longer with
 * every step, and in their midst it does not happen any more. How his body does it: render/lookUp.ts. Pure: no Three.js.
 */

import { wrapAngle } from '../core/geom';
import { CLAIM } from '../data/claimScene';
import { claimRestAt } from '../data/claimNights';
import { SIM } from '../data/tuning';
import { raycast } from '../world/colliders';
import { coveredAt } from '../world/openings';
import { inDungeon } from '../world/terrain';
import { NIGHT_LANDS } from './claimLands';
import { nightOf, phaseOf } from './clock';
import type { Game } from './components';
import { claimed, outsideStage } from './outsideness';
import { setSanity } from './sanity';
import { hostId } from './seats';
import { standingAt } from './standing';
import { fighting, inPlay } from './stirClock';

const DEG = Math.PI / 180;

export const AFTER = {
  looks: 6, // frames between two times it is asked where he looks
  gaze: 3, // seconds he has to look at it...
  aside: 11, // ...to within so many degrees to either side...
  up: 9, // ...with the camera turned up by so many at the least
  calms: 7, // what it gives his mind back
  // seconds nobody moves him before he turns to it, by the stage of the tall man's path; and how many times as long that is at each step of the other road (0: not at all)
  idle: { nearer: [0, 32, 24, 17, 11, 0], among: [1, 1.4, 1.9, 2.7, 3.8, 0] },
  turns: 0.55, // radians a second
} as const;

/** Whether it has been made to stop, by the one ending that does (data/endingNarration.ts: "The piping has stopped"): nothing of it is up there any more, and nothing of it in him. */
export const madeToStop = (g: Pick<Game, 'overworld'>): boolean => g.overworld?.ending === 'seal';

/** What a game keeps of it, not in a save. */
interface Watch {
  gaze: number; // seconds he has looked at it
  answered: number; // the night it answered last
  idle: number; // seconds since anybody moved him
}
const watches = new WeakMap<Game, Watch>();
const watchOf = (g: Game): Watch => watches.get(g) ?? (watches.set(g, { gaze: 0, answered: -1, idle: 0 }), watches.get(g)!);

/** Whether it can be seen from where he stands now: in its lands, under an open sky, in the last part of the night, and no weather before it. */
export function pointIsUp(g: Game): boolean {
  const ow = g.overworld;
  if (!ow || madeToStop(g) || !NIGHT_LANDS.includes(ow.region ?? '') || (ow.weather.kind !== 'clear' && ow.weather.amount > 0.3)) return false;
  const { pos } = g.ecs.c.transform.get(hostId(g))!;
  return !inDungeon(pos.x, pos.z) && !coveredAt(pos.x, pos.y + 1, pos.z) && (claimRestAt(phaseOf(g.frame / SIM.hz), outsideStage(g))?.shown ?? 0) > 0.6;
}

/** Whether he has looked up at it this night, and it has answered. */
export const lookedUp = (g: Game): boolean => watches.get(g)?.answered === Math.floor(nightOf(g.frame / SIM.hz));

/** How long he stands before he turns to it, or 0: he does not. */
export const idleFor = (g: Game): number => (madeToStop(g) ? 0 : 1) * AFTER.idle.nearer[outsideStage(g)]! * AFTER.idle.among[standingAt(g)]!;

/** Where his face goes while nobody moves him: up to the point, down to the floor, or nowhere. */
export function idleGaze(g: Game): 'up' | 'down' | null {
  const w = watches.get(g);
  const wait = w ? idleFor(g) : 0;
  if (!w || !wait || w.idle < wait) return null;
  return pointIsUp(g) ? 'up' : 'down';
}

function looksAtIt(g: Game): boolean {
  const { yaw, pitch, pos } = g.camera;
  if (-pitch < AFTER.up * DEG || Math.abs(wrapAngle(yaw - CLAIM.bearing)) > AFTER.aside * DEG || !pointIsUp(g)) return false;
  const [flat, far] = [Math.cos(CLAIM.elevation), 90];
  return raycast(g.world, pos, { x: pos.x + Math.sin(CLAIM.bearing) * flat * far, y: pos.y + Math.sin(CLAIM.elevation) * far, z: pos.z + Math.cos(CLAIM.bearing) * flat * far }) >= 1;
}

/** Every step, once it has been seen. */
export function claimAfterSystem(g: Game): void {
  if (!g.overworld || !claimed(g)) return;
  const w = watchOf(g);
  const me = g.ecs.c.transform.get(hostId(g))!;
  const m = g.ecs.c.mover.get(hostId(g));
  const a = g.ecs.c.actor.get(hostId(g));
  const quiet = inPlay(g) && !g.sheltered && !g.overworld.singing;
  const stands = quiet && !!m && a?.move === null && !a.guard && Math.hypot(m.vx, m.vz) < 0.01 && m.face === null && g.lock.target === null && !fighting(g, me.pos);
  w.idle = stands ? w.idle + 1 / SIM.hz : 0;
  const wait = idleFor(g);
  if (wait && w.idle >= wait) {
    const off = wrapAngle(CLAIM.bearing - me.yaw);
    const step = (AFTER.turns / SIM.hz) * Math.min(1, (w.idle - wait) * 0.7) * Math.min(1, 0.08 + Math.abs(off) * 1.4);
    if (Math.abs(off) > 0.004) m!.face = me.yaw + Math.min(step, Math.max(-step, off));
  }
  if (g.frame % AFTER.looks !== 0) return;
  w.gaze = quiet && looksAtIt(g) ? w.gaze + AFTER.looks / SIM.hz : 0;
  const night = Math.floor(nightOf(g.frame / SIM.hz));
  if (w.gaze < AFTER.gaze || w.answered === night) return;
  w.answered = night;
  setSanity(g, g.mind.sanity + AFTER.calms);
  g.events.emit('SkyAnswered', {});
}
