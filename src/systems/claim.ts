/**
 * The thing in the night sky (2026-12-28, made anew 2027-01-02; docs/OUTSIDENESS.md 4): when it comes, and what it leaves. Once in a journey, early, in play and out of doors: the
 * crickets draw in about him, and stop, whatever weather there was goes, and the night runs on in sight until the point between Hydra and Argo Navis has come up. Then he stands still, though nobody has told
 * him to, and turns to it. What is seen then is drawn by render/claimScene.ts. He can look away from it, by a key held down, until they stop (`claimHand`), or he stays. Either is worth as
 * much. Who looked away keeps his mind and the hours of the night, and who stayed has seen the end of it. What is sung in later nights: claimSung.ts. The numbers: data/claimWhen.ts.
 * While there is time it is not seen between houses: it waits for him to come where the whole of the sky is, and where he does not it goes by, once, and the crickets go on (`goesBy`).
 * It comes to everybody: whoever is never out of doors with a free sky has it at his next rest or rising in the open, over the roofs if there are roofs, and whoever has neither as soon as nobody has him. Broken off (a door, a gate, a
 * talk), it comes again. Nothing of it is in a save until it has been seen. Pure: no Three.js.
 */

import { emptyInput, type InputFrame } from '../core/input';
import { wrapAngle, type V3, type XZ } from '../core/geom';
import { CLAIM_GRASS } from '../data/claimLens';
import { CLAIM } from '../data/claimScene';
import { CLAIM_AWAY, CLAIM_LEAVES, CLAIM_WHEN } from '../data/claimWhen';
import { CLAIM as SEEN, ringKey } from '../data/outsideKeys';
import { CLOCK, SIM, WEATHER } from '../data/tuning';
import { claimOpens, claimPlace, standsApart, type ClaimPlace } from '../world/claimPlace';
import { raycast } from '../world/colliders';
import { inDungeon } from '../world/terrain';
import { WAKING_REALMS } from './claimLands';
import { goesStill } from './claimStill';
import { NIGHT, phaseOf } from './clock';
import type { Game } from './components';
import { ended } from './endings';
import { changeInsight } from './insight';
import { dismissMount } from './mounts';
import { claim } from './outsideness';
import { beginPeace } from './peace';
import { setSanity } from './sanity';
import { hostId } from './seats';
import { awake, fighting } from './stirClock';

/** It is coming, or is there. */
export interface Claiming {
  stage: 'hush' | 'scene';
  t: number; // seconds into that
  lasts: number; // seconds of the silence
  from: number; // the seconds the night had been hurried on when it fell...
  runs: number; // ...and how many more it runs on by in it
  stops: number; // since when his feet stand still of themselves (the silence's seconds), or -1
  place: ClaimPlace | null; // where the lens stands, once that is known
  turning: number; // how much of his mind he has made up to look away, 0..1: the key that does it is held
  away: number; // the second of the scene at which he did, or -1
  late: boolean; // the last star has gone out over whoever stayed, and the night is nearly over
}

const W = CLAIM_WHEN;
const DT = 1 / SIM.hz;
const STILLS = 1.3; // seconds his feet take to stand still
const FASTEST = 25; // metres a second: no mount goes as fast
const EVENS = 0.35; // how much of how he goes each look takes up
/** The half step back, as it comes down: when (seconds of the scene), how long, how far (metres). */
const BACK = { at: 36.6, for: 1.1, by: 0.34 } as const;

/** What a game waits with. Not in a save. */
interface Watch {
  calm: number; // seconds it has been quiet about him
  risen: boolean; // he has rested or risen since it became sure
  broken: boolean; // it was broken off once
  due: boolean; // it may set out as soon as there is a place for it
  near: number; // seconds since it did, or -1
  sent: boolean; // somebody has sent for it (`claimNow`): it waits for no hour
  looks: number; // how many places have been looked at
  passed: number; // how often it has gone by without being seen...
  rests: number; // ...and the frame before which it does not set out again
  at: XZ; // where he was at the last look...
  goes: XZ; // ...and how he goes: metres a second, evened out over a few looks
}
const watches = new WeakMap<Game, Watch>();
function watchOf(g: Game): Watch {
  let w = watches.get(g);
  if (!w) watches.set(g, (w = { calm: 0, risen: false, broken: false, due: false, near: -1, sent: false, looks: 0, passed: 0, rests: 0, at: { x: 0, z: 0 }, goes: { x: 0, z: 0 } }));
  return w;
}
/** Where he stands. */
const himOf = (g: Game): V3 => g.ecs.c.transform.get(hostId(g))!.pos;

const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));
/** From 0 to 1 and gently at both ends, and how that looks to whoever sees the night run by: it sets off, runs, and stands. */
const eased = (x: number): number => {
  const k = clamp01(x);
  return k * k * k * (k * (6 * k - 15) + 10);
};
const minutesOf = (g: Game): number => g.overworld!.tally.frames / SIM.hz / 60;
const sure = (g: Game): boolean => minutesOf(g) >= W.sure || g.overworld!.tally.deaths >= W.deaths;

/** Whether he is where it can come to him now, and his own master. `rides`: so late that the saddle does not put it off. */
function free(g: Game, rides: boolean): boolean {
  const ow = g.overworld!;
  const me = himOf(g);
  return WAKING_REALMS.includes(ow.region ?? '') && awake(g) && (rides || !g.player.mount.active) && !g.sheltered && !(g.care && !g.care.over) && !g.player.rising && !inDungeon(me.x, me.z);
}

/** What of the night has to run by in the silence if it falls now, as a share of a whole one, and how many seconds it then lasts. */
function silence(g: Game): { share: number; lasts: number } {
  const phase = phaseOf(g.frame / SIM.hz);
  let share = (((W.hour - phase) % 1) + 1) % 1;
  if (share < W.runs) share += 1;
  if (watchOf(g).broken && phase >= W.hour - 0.02 && phase < W.hour + 0.14) share = 0; // (it has run by before, and the point is up)
  const [least, most] = W.hush;
  return { share, lasts: Math.max(least + (most - least) * clamp01(share), g.overworld!.weather.amount * WEATHER.ease + 1) };
}

/** The silence falls: the night's run is reckoned, and whatever weather there is is sent away. Nothing reaches him from here on, and nothing sets out to (peace.ts, brain.ts). */
function begin(g: Game): void {
  const ow = g.overworld!;
  watchOf(g).near = -1; // (it is there: when it is over nothing sets out any more)
  const { share, lasts } = silence(g);
  ow.claiming = { stage: 'hush', t: 0, lasts, from: ow.hurried ?? 0, runs: Math.max(0, share * CLOCK.night - lasts), stops: -1, place: null, turning: 0, away: -1, late: false };
  Object.assign(ow.weather, { want: 'clear', until: Math.max(ow.weather.until, g.frame + 240 * SIM.hz) });
  beginPeace(g);
  g.events.emit('Claiming', { bearing: CLAIM.bearing });
}

/** It is broken off: he has gone in somewhere, or is somebody else's. The crickets are there again, and it is waited for anew. `passed`: it was not he who broke it off. */
function breakOff(g: Game, passed = false): void {
  const ow = g.overworld;
  if (!ow?.claiming) return;
  ow.claiming = undefined;
  Object.assign(watchOf(g), { calm: 0, broken: true, due: false, near: -1 });
  g.events.emit('ClaimBroken', { passed });
}

/** It goes by unseen: nowhere about him is there enough of the sky, and there is time. */
function goesBy(g: Game): void {
  const w = watchOf(g);
  breakOff(g, true);
  Object.assign(w, { passed: w.passed + 1, rests: g.frame + W.again * SIM.hz });
}

/** Whether there is time yet to wait for a place with the whole of the sky over it (world/claimPlace.ts `wide`). */
const early = (g: Game, w: Watch): boolean => !w.sent && !sure(g) && minutesOf(g) < W.saddle;

/** A look at one of the places the lens could stand at for him at `him`: at the one of the last look again, as long as that serves. */
function serves(g: Game, w: Watch, wide: boolean, him: XZ = himOf(g)): boolean {
  if (claimOpens(g.world, him, w.looks, wide)) return true;
  w.looks++;
  return false;
}

/** How he goes: looked at twice a second. Whoever has been carried somewhere else has not gone there. */
function follow(g: Game, w: Watch): void {
  const [him, looks] = [himOf(g), W.looks * DT];
  const [x, z] = [(him.x - w.at.x) / looks, (him.z - w.at.z) / looks];
  const went = Math.hypot(x, z) < FASTEST;
  w.goes = went ? { x: w.goes.x + (x - w.goes.x) * EVENS, z: w.goes.z + (z - w.goes.z) * EVENS } : { x: 0, z: 0 };
  w.at = { x: him.x, z: him.z };
}

/** Where he will be when the silence has ended, if it falls now and he goes on as he goes: or here, where something stands in his way. */
function ahead(g: Game, w: Watch): XZ {
  const [him, seconds] = [himOf(g), silence(g).lasts - STILLS];
  const to = { x: him.x + w.goes.x * seconds, z: him.z + w.goes.z * seconds };
  if (Math.hypot(to.x - him.x, to.z - him.z) < 1) return him;
  const breast = (p: XZ): V3 => ({ x: p.x, y: g.world.ground(p.x, p.z) + 1.3, z: p.z });
  return raycast(g.world, breast(him), breast(to)) >= 1 ? to : him;
}

/** The night is where it was this long ago: it stands, while all else goes on. */
function holdNight(g: Game): void {
  NIGHT.hurried = g.overworld!.hurried = (g.overworld!.hurried ?? 0) - DT;
}

function hushed(g: Game, now: Claiming): void {
  const ow = g.overworld!;
  if (!free(g, true)) return breakOff(g);
  now.t += DT;
  if (now.runs > 0 && now.t <= now.lasts) NIGHT.hurried = ow.hurried = now.from + now.runs * eased(now.t / now.lasts);
  else holdNight(g);
  if (now.stops < 0) return ending(g, now);
  if (now.t < Math.max(now.lasts, now.stops + STILLS)) return;
  dismissMount(g);
  Object.assign(now, { stage: 'scene', t: 0, place: claimPlace(g.world, himOf(g)) });
}

/** The last of the silence: his feet stand as soon as he is where it can be seen; between walls it waits for him to come out, and early on for the whole of the sky, or it goes by. */
function ending(g: Game, now: Claiming): void {
  const [w, since] = [watchOf(g), now.t - now.lasts + STILLS];
  if (since < 0 || g.frame % W.each !== 0) return;
  const seeks = early(g, w);
  if (seeks && since >= W.seeks && w.passed < W.passes) return goesBy(g);
  if (now.t > now.lasts + W.waits || serves(g, w, seeks && since < W.seeks)) now.stops = now.t;
}

/** While it is seen the night stands still, he turns to it, and half a step back is all he does. */
function seenNow(g: Game, now: Claiming): void {
  now.t += DT;
  holdNight(g);
  const [tr, m] = [g.ecs.c.transform.get(hostId(g))!, g.ecs.c.mover.get(hostId(g))];
  const off = wrapAngle(CLAIM.bearing - tr.yaw);
  const step = W.turns * DT * Math.min(1, 0.15 + now.t * 0.5) * Math.min(1, 0.12 + Math.abs(off) * 1.6); // (he sets off gently, and comes to rest gently)
  if (m) {
    const into = (now.t - BACK.at) / BACK.for;
    const pace = into > 0 && into < 1 ? (BACK.by / BACK.for) * (1 - Math.cos(2 * Math.PI * into)) : 0;
    Object.assign(m, { face: tr.yaw + Math.min(step, Math.max(-step, off)), vx: -Math.sin(CLAIM.bearing) * pace, vz: -Math.cos(CLAIM.bearing) * pace });
  }
  if (now.away < 0 && !now.late && now.t >= CLAIM_GRASS.at) endured(g, now);
  if (now.t >= (now.away < 0 ? CLAIM.seconds : now.away + CLAIM_AWAY.takes)) claimSeen(g, now.away >= 0);
}

/** He has seen the end of it: in the dark behind the last star the rest of the night has gone by, and a fifth of his mind with it. */
function endured(g: Game, now: Claiming): void {
  now.late = true;
  const ow = g.overworld!;
  const left = (((CLAIM_LEAVES.hour - phaseOf(g.frame / SIM.hz)) % 1) + 1) % 1;
  NIGHT.hurried = ow.hurried = (ow.hurried ?? 0) + left * CLOCK.night;
  setSanity(g, Math.max(Math.min(g.mind.sanity, CLAIM_LEAVES.floor), g.mind.sanity - CLAIM_LEAVES.mind));
}

/** Whether he can look away from it now. */
export const canLookAway = (now: Claiming): boolean => now.stage === 'scene' && now.away < 0 && now.t >= CLAIM_AWAY.from && now.t < CLAIM_AWAY.until;

/** The key that looks away is held down, or is not. */
function askAway(now: Claiming, held: boolean): void {
  if (now.away >= 0) return;
  const can = canLookAway(now);
  now.turning = clamp01(now.turning + (can && held ? DT / CLAIM_AWAY.holds : -DT / CLAIM_AWAY.slips));
  if (can && now.turning >= 1 - 1e-6) now.away = now.t;
}

/** It waits for nothing any more but his next rest or rising in the open, and he has had that; or it is so late that it waits for that no longer: not for a blow struck either, nor for a long quiet. */
const late = (g: Game, w: Watch): boolean => (sure(g) && w.risen) || minutesOf(g) >= W.latest;

/** Whether it may set out for him: the time has come, and it has been quiet about him long enough. */
function isDue(g: Game, w: Watch): boolean {
  const ow = g.overworld!;
  if ((minutesOf(g) < W.first || g.frame < w.rests) && !sure(g) && !w.sent) return false;
  if (!free(g, minutesOf(g) >= W.saddle) || fighting(g, himOf(g))) return (w.calm = 0) > 0;
  w.calm += W.looks * DT;
  return w.sent || late(g, w) || (w.calm >= W.calm && (ow.tally.kills > 0 || ow.slain.size > 0));
}

/** Whether there is a place for it where he is: one from which the lens sees past him into the sky; or any that stands apart, so late that it has to come, for then it comes over the roofs. */
const opens = (g: Game, w: Watch): boolean => (late(g, w) && standsApart(himOf(g))) || serves(g, w, false);

/** Whether the silence falls now: it has drawn in all the way, and early on he is on his way to where the whole of the sky is, or has been waited for. */
function falls(g: Game, w: Watch): boolean {
  const over = w.near - (late(g, w) ? W.risen : W.comes);
  if (over < 0) return false;
  return !early(g, w) || over >= W.draws || (g.frame % W.each === 0 && serves(g, w, true, ahead(g, w)));
}

/** Seconds since it set out for him, or -1: it is not there yet, and can be heard to come (render/claimQuiet.ts). */
export const claimNears = (g: Game): number => (g.overworld?.claiming ? -1 : watches.get(g)?.near ?? -1);

/** Every step: whether its hour has come, and how far it is. */
export function claimSystem(g: Game): void {
  const ow = g.overworld;
  if (!ow) return;
  if (ow.claiming) return ow.claiming.stage === 'hush' ? hushed(g, ow.claiming) : seenNow(g, ow.claiming);
  if (ow.told.has(SEEN) || ended(g)) return; // (a save from before it that has its ending is left as it is: there it has stopped, or is behind him)
  const w = watchOf(g);
  if (g.frame % W.looks === 0) {
    follow(g, w);
    w.due = isDue(g, w);
  }
  if (!w.due) w.near = -1; // (a fight, a door, a talk: it goes back, and waits anew)
  else if (w.near < 0) {
    if (g.frame % W.each === 0 && opens(g, w)) w.near = 0;
  } else {
    w.near += DT;
    if (falls(g, w)) begin(g);
  }
}

/** His hand while it comes: in the last of the silence the feet slow down and stand, the saddle goes no further, and nothing else he asks for is done; while it is seen, nothing but to look away. */
export function claimHand(g: Game, input: InputFrame): InputFrame {
  const now = g.overworld?.claiming;
  if (!now) return input;
  if (now.stage === 'scene') {
    askAway(now, input.held.interact);
    return emptyInput();
  }
  const rides = g.player.mount.active !== null;
  const k = now.stops < 0 ? 1 : 1 - eased((now.t - now.stops) / STILLS);
  if (k >= 1 && !rides) return input;
  return { ...emptyInput(), lookX: input.lookX, lookY: input.lookY, ...(!rides && { moveX: input.moveX * k, moveY: input.moveY * k }) };
}

/** It is over, and he has the control back. `away`: he looked away from it. Either is worth one insight. A ring lies in the grass where he stood. */
function claimSeen(g: Game, away: boolean): void {
  const ow = g.overworld!;
  ow.claiming = undefined;
  const { pos } = g.ecs.c.transform.get(hostId(g))!;
  Object.assign(g.ecs.c.mover.get(hostId(g)) ?? {}, { vx: 0, vz: 0, face: null });
  beginPeace(g);
  goesStill(g);
  if (ow.told.has(SEEN)) return;
  ow.told.add(ringKey(pos.x, pos.z)); // (all of it before it is said, for it is kept at once: ui/autosave.ts)
  changeInsight(g, CLAIM_LEAVES.insight, 'night', away ? 'away' : 'stayed');
  claim(g, away);
}

/** It comes now, wherever he is out of doors, whatever o'clock it is (systems/developerCommands.ts; the photo tools): the silence falls, or (`soon`) it sets out, and is heard to come first. False where it cannot. */
export function claimNow(g: Game, soon = false): boolean {
  const ow = g.overworld;
  if (!ow || ow.claiming || ow.told.has(SEEN) || !free(g, true)) return false;
  watchOf(g).sent = true;
  if (soon) Object.assign(watchOf(g), { due: true, near: 0 });
  else begin(g);
  return true;
}

/** Call once per game. */
export function registerClaim(g: Game): void {
  const risen = (): void => {
    if (g.overworld && !g.overworld.told.has(SEEN) && sure(g)) watchOf(g).risen = true;
  };
  g.events.on('Rested', risen);
  g.events.on('Respawned', ({ entity }) => void (entity === g.player.id && risen()));
  g.events.on('Died', ({ entity }) => void (entity === g.player.id && breakOff(g)));
}
