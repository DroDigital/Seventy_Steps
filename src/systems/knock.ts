/**
 * Knocking at a lit door (2026-12-28; docs/SIDE_QUESTS.md): E at one, and the investigator goes up onto its step, raps three times, and only then is
 * there a voice (npcs.ts `talk`). They are nobody's guest till it answers: a step aside, a blow or any other press calls the knock off, and
 * nothing shelters them from what may be behind them. A porch's posts are gone round, and nobody raps who has not come to the door.
 * Pure: no Three.js.
 */

import type { Button, InputFrame } from '../core/input';
import { distXZ, wrapAngle, yawOf, type XZ } from '../core/geom';
import { PLAYER, SHUT_IN } from '../data/tuning';
import { resolveCapsule } from '../world/colliders';
import { shutInSpot, type ShutInSpot } from '../world/shutInAt';
import { startMove } from './actions';
import type { Game } from './components';
import { talk } from './npcs';

const THERE = 0.05; // metres from the place, and radians from the door, at which they are before it
const HALT = 0.35; // metres short of it from which they slow
const AT_ARM = 0.3; // metres from it at which the knuckles still come to the wood: from farther off they would rap on air
const SQUARE = [0.8, 1.2, 1.6, 2, 2.4, 2.8, 3.2, 3.6, 4]; // metres straight out before it, between and past any porch's posts: the way in is open from each (tests/shutIns.test.ts), and from behind a post one of them can be walked to
const LOOK = 0.1; // metres between the places looked at along a way

const LISTEN = 0.35; // radians from the door toward their window one turns while they speak

/** The way one faces who faces the door itself; and who listens to the voice behind it. */
const doorward = (s: ShutInSpot): number => wrapAngle(s.house.yaw + Math.PI);
export const listenward = (s: ShutInSpot): number => wrapAngle(doorward(s) - s.side * LISTEN);

/** Where on the wood the knuckles meet it. */
const wood = (s: ShutInSpot, y: number): { x: number; y: number; z: number } => ({ x: s.step.x - Math.sin(s.house.yaw) * SHUT_IN.arm, y: y + 1.45, z: s.step.z - Math.cos(s.house.yaw) * SHUT_IN.arm });

/** Sets the investigator going up to `id`'s door. */
export function knockAt(g: Game, id: string): void {
  if (!shutInSpot(id) || g.player.knock) return;
  g.player.knock = { npc: id, frame: 0, free: false, rapped: false };
  g.player.listening = g.player.kneeling = null;
}

/** A blow calls it off, on the way up or at the door, whether or not it staggers; and so does a journey begun from the map meanwhile. Call once per game. */
export function registerKnocks(g: Game): void {
  const callOff = (): void => {
    if (!g.player.knock) return;
    g.player.knock = null;
    const a = g.ecs.c.actor.get(g.player.id)!;
    if (a.move === 'knock') Object.assign(a, { move: null, frame: 0 }); // (a stagger or a death has taken its place already)
  };
  g.events.on('Hit', ({ target, damage, lingering }) => {
    if (target === g.player.id && damage > 0 && !lingering) callOff();
  });
  g.events.on('Travelled', callOff);
}

/** What may be pressed on the way without a change of mind: E again asks for the same, and to choose a salt, or an oil for the lantern, is no move (playerControl.ts). */
const SAME_MIND: readonly Button[] = ['interact', 'salt', 'nextCoat', 'oil'];

/** Whether the hand has thought better of it: any other press, a stick pushed afresh, or one that was never let go and is pushed away from the door. */
function thinksBetter(g: Game, input: InputFrame, toward: number): boolean {
  const k = g.player.knock!;
  if (k.frame === 0) return false; // (the press that asked for it)
  if (input.held.block || (Object.keys(input.pressed) as Button[]).some((b) => input.pressed[b] && !SAME_MIND.includes(b))) return true;
  if (Math.hypot(input.moveX, input.moveY) <= 0.1) k.free = true;
  else if (k.free) return true;
  else return Math.cos(g.camera.yaw - Math.atan2(input.moveX, input.moveY) - toward) < -0.2;
  return false;
}

/** Whether nothing stands in the straight way from `from` to `to`. */
function wayOpen(g: Game, from: XZ, to: XZ): boolean {
  const n = Math.ceil(distXZ(from, to) / LOOK);
  let y = from.y; // (from the ground they stand on, step by step)
  for (let i = 1; i <= n; i++) {
    const [x, z] = [from.x + ((to.x - from.x) * i) / n, from.z + ((to.z - from.z) * i) / n];
    y = g.world.ground(x, z, y);
    const p = { x, y, z };
    resolveCapsule(g.world, p, PLAYER.radius, PLAYER.height);
    if (Math.hypot(p.x - x, p.z - z) > 0.02) return false;
  }
  return true;
}

/** Where to make for from `at`: the step, or, while a porch's post stands in the way to it, the nearest place square before the door that can be walked to. */
function wayUp(g: Game, { step, house }: ShutInSpot, at: XZ): XZ {
  if (wayOpen(g, at, step)) return step;
  const before = SQUARE.map((d) => ({ x: step.x + Math.sin(house.yaw) * d, z: step.z + Math.cos(house.yaw) * d }));
  return before.find((p) => wayOpen(g, at, p)) ?? step;
}

/** One step of it: the last of the way, the raps, and the voice that answers them. Runs after the hand's own control, which it stands in for on the way. */
export function knockSystem(g: Game, input: InputFrame): void {
  const p = g.player;
  const k = p.knock;
  if (!k) return;
  const c = g.ecs.c;
  const [a, m, tr] = [c.actor.get(p.id)!, c.mover.get(p.id)!, c.transform.get(p.id)!];
  const spot = shutInSpot(k.npc)!;
  const rapping = a.move === 'knock';
  const off = distXZ(spot.step, tr.pos);
  const toward = off < HALT ? doorward(spot) : yawOf(spot.step.x - tr.pos.x, spot.step.z - tr.pos.z);
  if (g.cutscene || p.falling || p.mount.active || (a.move !== null && !rapping) || (k.rapped && !rapping) || (!rapping && thinksBetter(g, input, toward))) {
    p.knock = null;
    return;
  }
  k.frame++;
  if (!rapping) {
    const facing = Math.abs(wrapAngle(doorward(spot) - tr.yaw));
    if ((off > THERE || facing > THERE) && k.frame < SHUT_IN.give) {
      const aim = wayUp(g, spot, tr.pos);
      const far = distXZ(aim, tr.pos) || 1;
      const pace = off > THERE ? SHUT_IN.pace * Math.min(1, 0.25 + off / HALT) : 0;
      m.vx = ((aim.x - tr.pos.x) / far) * pace;
      m.vz = ((aim.z - tr.pos.z) / far) * pace;
      m.face = aim === spot.step ? toward : yawOf(aim.x - tr.pos.x, aim.z - tr.pos.z);
      return;
    }
    if (off > AT_ARM) { // something has kept him from the door
      p.knock = null;
      return;
    }
    startMove(a, 'knock');
    k.rapped = true;
  }
  Object.assign(m, { vx: 0, vz: 0, face: doorward(spot) });
  const raps = a.moves.knock.raps!;
  if (!a.frozen && raps.includes(a.frame)) g.events.emit('Knocked', { npc: k.npc, at: wood(spot, tr.pos.y), nth: raps.indexOf(a.frame) });
  if (a.frame === raps[raps.length - 1] + SHUT_IN.answer) {
    p.knock = null;
    talk(g, k.npc);
  }
}
