/**
 * He walks in his sleep (2027-01-02; docs/OUTSIDENESS.md 6.3; the words: data/sleepwalks.ts). Three times in a journey, after the first rest at the second,
 * the third and the fourth stage: the rest is whole, and it is saved as every rest is (ui/autosave.ts); but he does not get up where he knelt. Where he
 * would rise it is dark, and he stands some way off: under the thing in the sky, on the sill of a hidden way that is his to go, before a lit door.
 *
 * The spot is found as he rests, and it is one where nothing hunts and nothing is lost: ground that holds, no post of a foe near, never after a death, never
 * with somebody in his care. Where there is none it waits for another rest, at the next stage too. The dark, his boots and the lines: render/sleepwalkView.ts, by the event `Woke`.
 * Draws nothing from the game's chance. Pure: no Three.js.
 */

import { distXZ, yawOf, type V3 } from '../core/geom';
import { hash2 } from '../core/rng';
import { CLAIM } from '../data/claimScene';
import { VOICE, WALKS } from '../data/influenceTuning';
import { REGIONS } from '../data/regions';
import { SHUT_INS } from '../data/shutIns';
import { SLEEPWALKS, type Sleepwalk } from '../data/sleepwalks';
import { SIM } from '../data/tuning';
import { hasLineOfSight, inCollider } from '../world/colliders';
import { worldLayout, type SignPlace } from '../world/placements';
import { regionPlan } from '../world/regionPlan';
import { shutInSpot } from '../world/shutInAt';
import { dungeonRoomAt, inDungeon, standable } from '../world/terrain';
import { isAway, isGone } from './careKept';
import { hunted, signPlace, teleport } from './checkpoints';
import type { Game } from './components';
import { darkFor } from './foundAwake';
import { demoAllows } from './demo';
import { ended } from './endings';
import { came, frames, influenceOf, now } from './influenceState';
import { longSince } from './atPeace';
import { walksAsleep } from './outsideLever';
import { outsideStage } from './outsideness';
import { isDone } from './quests';
import { favoursOf } from './roads';
import { hostId } from './seats';
import { standingAt } from './standing';

export interface Spot { x: number; z: number; yaw: number }

interface State { waits: { walk: Sleepwalk; spot: Spot } | null; died: number; asked: boolean }
const states = new WeakMap<Game, State>();
const of = (g: Game): State => states.get(g) ?? (states.set(g, { waits: null, died: -Infinity, asked: false }), states.get(g)!);

const posts = (region: string): readonly { at: { x: number; z: number } }[] => {
  const r = REGIONS.find((x) => x.id === region);
  return [...worldLayout().spawns, ...(r ? [...regionPlan(r).spawns.values()].flat() : [])];
};
/** Nothing that hunts has its post near a spot, nor stands near it now; under a roof, nothing that could see him, nor very near behind a wall. */
function quiet(g: Game, at: { x: number; z: number }, near: readonly { at: { x: number; z: number } }[]): boolean {
  const eyes = (p: { x: number; z: number }): V3 => ({ x: p.x, y: g.world.ground(p.x, p.z) + 1.6, z: p.z });
  const walls = inDungeon(at.x, at.z);
  const clear = (p: { x: number; z: number }): boolean => {
    const d = distXZ(p, at);
    return d >= WALKS.clear || (walls && d >= WALKS.walled && !hasLineOfSight(g.world, eyes(at), eyes(p)));
  };
  return near.every((s) => clear(s.at)) && [...g.ecs.c.brain.keys()].every((e) => g.ecs.c.dead.has(e) || clear(g.ecs.c.transform.get(e)!.pos));
}

/** Room to stand, and a step to either side of it. */
function holds(g: Game, x: number, z: number): boolean {
  const y = g.world.ground(x, z);
  for (const [i, k] of [[0, 0], [0.9, 0], [-0.9, 0], [0, 0.9], [0, -0.9]] as const) {
    const at: V3 = { x: x + i, y: g.world.ground(x + i, z + k) + 0.6, z: z + k };
    if (!standable(at.x, at.z) || Math.abs(at.y - 0.6 - y) > 0.5 || g.world.colliders.some((c) => !g.world.off.has(c) && inCollider(c, at))) return false;
  }
  return true;
}

/** Open ground with the light of the sign in sight, his face to the thing in the sky. */
function inTheOpen(g: Game, s: SignPlace): Spot | null {
  if (inDungeon(s.x, s.z)) return null;
  const near = posts(s.region);
  const first = Math.floor(hash2(Math.round(s.x), Math.round(s.z), 0x51ee) * 24);
  for (let n = 0; n < 72; n++) { // (the sign at his back before all: he has walked towards the thing)
    const off = ((n % 24) + 1) >> 1;
    const way = CLAIM.bearing + (n % 2 ? 1 : -1) * off * (Math.PI / 12);
    const far = WALKS.from + ((first + n) % 5) * ((WALKS.to - WALKS.from) / 4);
    const [x, z] = [s.x + Math.sin(way) * far, s.z + Math.cos(way) * far];
    if (Math.abs(g.world.ground(x, z) - g.world.ground(s.x, s.z)) > WALKS.rise || inDungeon(x, z) || !demoAllows(g, { x, z })) continue;
    const light = { x: s.x + Math.sin(way) * 2, y: g.world.ground(s.x, s.z) + 1.7, z: s.z + Math.cos(way) * 2 }; // (this side of its stone)
    if (holds(g, x, z) && quiet(g, { x, z }, near) && hasLineOfSight(g.world, { x, y: g.world.ground(x, z) + 1.6, z }, light)) return { x, z, yaw: CLAIM.bearing };
  }
  return null;
}

/** On the sill of a hidden way into a room whose prize he has not taken. His mind is such that the way opens to him: it is his (hiddenLayer.ts). */
function onASill(g: Game, s: SignPlace): Spot | null {
  const near = posts(s.region);
  const ways = [...g.ecs.c.piece].filter(([e, p]) => p.def.door && p.def.seal?.look === 'wall' && g.ecs.c.layer.get(e)?.shown && distXZ(p.def, s) <= WALKS.sill);
  for (const [, { def }] of ways.sort(([, a], [, b]) => distXZ(a.def, s) - distXZ(b.def, s))) {
    for (const side of [1, -1]) {
      const [nx, nz] = def.door!.alongX ? [0, side] : [side, 0]; // into it
      const room = dungeonRoomAt(def.x + nx * 1.6, def.z + nz * 1.6)?.room.def;
      if (!room?.hidden || !room.tome || g.overworld!.read.has(room.tome.name)) continue;
      const at = { x: def.x - nx * 0.3, z: def.z - nz * 0.3 };
      if (demoAllows(g, at) && quiet(g, at, near)) return { ...at, yaw: yawOf(nx, nz) };
    }
  }
  return null;
}

/** Before a lit door, where somebody lives whom he has done a favour: an arm's reach from the chalk. */
function atADoor(g: Game, s: SignPlace): Spot | null {
  const near = posts(s.region);
  const doors = SHUT_INS.filter((w) => w.region === s.region && !isGone(g, w.id) && !isAway(g, w.id) && favoursOf(w.id).some((q) => isDone(g, q))).flatMap((w) => shutInSpot(w.id) ?? []);
  const spot = doors.filter((d) => distXZ(d.step, s) <= WALKS.far && quiet(g, d.step, near)).sort((a, b) => distXZ(a.step, s) - distXZ(b.step, s))[0];
  return spot ? { ...spot.step, yaw: yawOf(spot.house.x - spot.step.x, spot.house.z - spot.step.z) } : null;
}

const FIND: Readonly<Record<Sleepwalk['spot'], (g: Game, s: SignPlace) => Spot | null>> = { open: inTheOpen, threshold: onASill, door: atADoor };
/** Where he would be found after a rest at a sign, at a stage; null, there is no such spot. */
export const spotFor = (g: Game, s: SignPlace, walk: Sleepwalk): Spot | null => (WALKS.lands.includes(s.region) ? FIND[walk.spot](g, s) : null);

/** He has rested: whether he is to rise from this one. */
function rested(g: Game, sign: string): void {
  const st = of(g);
  st.waits = null;
  const asked = walksAsleep(g);
  st.asked ||= asked;
  const stage = outsideStage(g);
  const s = signPlace(sign);
  if (!stage || !s || g.coop || g.care || hunted(g) || ended(g)) return;
  if (!st.asked && (stage === 5 || standingAt(g) >= VOICE.goodFrom || g.frame - st.died < WALKS.died * SIM.hz || !longSince(g))) return;
  // the night of this stage before all; then an earlier one whose spot no sign he rested at has had
  const nights = SLEEPWALKS.filter((w) => w.stage <= stage && (st.asked || !influenceOf(g).slept.includes(w.stage))).sort((a, b) => b.stage - a.stage);
  for (const walk of nights) {
    const spot = spotFor(g, s, walk);
    if (spot) return void (st.waits = { walk, spot });
  }
}

/** Every step: he would get up. */
export function sleepwalkSystem(g: Game): void {
  const st = states.get(g);
  if (!st?.waits || g.player.kneeling || g.sheltered || g.cutscene) return;
  const { walk, spot } = st.waits;
  st.waits = null;
  const me = g.ecs.c.transform.get(hostId(g))!.pos;
  const from = signPlace(g.overworld!.sign);
  if (g.coop || g.care || hunted(g) || !from || distXZ(me, from) > WALKS.from) return;
  st.asked = false;
  teleport(g, { x: spot.x, z: spot.z, yaw: spot.yaw });
  g.player.lantern.hooded = true; // (the lamp is out in his hand; a press lights it, as always)
  const i = influenceOf(g);
  if (!i.slept.includes(walk.stage)) i.slept.push(walk.stage);
  i.quiet = Math.max(i.quiet, now(g) + frames(WALKS.after));
  came(g);
  darkFor(g, WALKS.dark * SIM.hz);
  g.events.emit('Woke', { stage: walk.stage });
}

export function registerSleepwalk(g: Game): void {
  const st = of(g);
  g.events.on('Rested', ({ sign }) => void (influenceSeen(g) && rested(g, sign)));
  g.events.on('Travelled', () => void (st.waits = null));
  g.events.on('Died', ({ entity }) => {
    if (entity !== hostId(g)) return;
    st.died = g.frame;
    st.waits = null;
  });
}
const influenceSeen = (g: Game): boolean => !!g.overworld?.influence;
