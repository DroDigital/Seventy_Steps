/**
 * Player input (spec §3B): buttons into the one-slot input buffer, the dodge button's tap/hold
 * split (a short press rolls, or backsteps with no direction; holding sprints), guard, lock-on
 * commands, and camera-relative locomotion intent (strafing while locked on, or while guarding: the
 * guard faces the camera's way). Talking, they turn to the one who speaks, until they move, look
 * away or act (playtest round 12). While the Great Race holds the investigator's body (spec §3E
 * control_swap), the thief's input replaces all but the look.
 */

import type { InputFrame } from '../core/input';
import { yawOf } from '../core/geom';
import { PLAYER } from '../data/tuning';
import type { Game } from './components';
import { struggle } from './grapple';
import { bufferPress } from './inputBuffer';
import { listenward } from './knock';
import { possessed } from './realityTricks';
import { switchLock, toggleLock } from './lockOn';
import { mayRun } from './stamina';
import { nextBladeOil } from './bladeOils';
import { nextLanternOil } from './lanternOil';
import { nextSalt } from './salts';
import { controlMount, dismissMount, toggleMount } from './mounts';
import { guardTo, strikeAt } from './stance';
import { RUN } from './runSetting';
import { shutInSpot } from '../world/shutInAt';

const BUFFERED = ['light', 'heavy', 'parry', 'shoot', 'reload', 'item', 'heal', 'throw', 'coat', 'pour'] as const;

/** `own`: the investigator's hand (false: a companion's, run as its seat: coop.ts), which alone a thief takes and alone summons a rig. */
export function playerControl(g: Game, real: InputFrame, own = true): void {
  const p = g.player;
  const { actor, mover, stamina, transform } = g.ecs.c;
  const a = actor.get(p.id)!;
  const m = mover.get(p.id)!;
  if (g.cutscene || a.move === 'death' || p.falling) {
    Object.assign(m, { vx: 0, vz: 0, face: null });
    p.sprinting = false;
    p.runLatched = false;
    return;
  }
  if (p.held) {
    struggle(g, p, real); // in something's hold: all the hand can do is wrench at it (grapple.ts)
    Object.assign(m, { vx: 0, vz: 0, face: null });
    return;
  }
  const input = own && g.reality.stolen > 0 ? possessed(g, real) : real;

  if (own && input.pressed.salt) nextSalt(g); // (a choice, not a move: it waits for nothing and calls nothing off)
  if (own && input.pressed.nextCoat) nextBladeOil(g);
  if (own && input.pressed.oil) nextLanternOil(g); // (as is this: which oil is to go into the lantern)
  if (own && input.pressed.mount) toggleMount(g);
  if (p.mount.active) {
    p.runLatched = false; // a rig has its own gait (mounts.ts)
    if (BUFFERED.some((b) => input.pressed[b]) || input.held.block || input.pressed.lock || input.pressed.interact) dismissMount(g);
    else {
      controlMount(g, input);
      return;
    }
  }

  if (own && input.pressed.lock) toggleLock(g); // (a companion's lock is its own: coop.ts)
  else if (own && input.switchTarget !== 0) switchLock(g, input.switchTarget);

  if (p.helm) { // at the Alert's wheel the hands are hers (signatures/alert.ts)
    p.helm = { wheel: input.moveX, engine: input.moveY, gun: input.pressed.light || input.pressed.shoot, leap: input.pressed.dodge || input.pressed.interact };
    Object.assign(m, { vx: 0, vz: 0, face: null });
    [p.sprinting, p.blockHeld, p.blockRaised, p.dodgeHeld] = [false, false, false, -1];
    return;
  }

  if (input.pressed.dodge) p.dodgeHeld = 0;
  else if (p.dodgeHeld >= 0 && input.held.dodge) p.dodgeHeld++;
  if (p.dodgeHeld >= 0 && (input.released.dodge || !input.held.dodge)) {
    if (p.dodgeHeld <= PLAYER.dodgeTapFrames) bufferPress(p.buffer, 'dodge');
    p.dodgeHeld = -1;
  }
  for (const b of BUFFERED) if (input.pressed[b]) bufferPress(p.buffer, b);
  p.blockHeld = input.held.block;
  p.blockRaised = input.held.block && (p.blockRaised || input.pressed.block);

  // Camera-relative stick: forward = (sin yaw, cos yaw), right = (-cos yaw, sin yaw).
  const fx = Math.sin(g.camera.yaw);
  const fz = Math.cos(g.camera.yaw);
  const wx = fx * input.moveY - fz * input.moveX;
  const wz = fz * input.moveY + fx * input.moveX;
  const len = Math.hypot(wx, wz);
  const mag = Math.min(1, len);
  const holding = p.dodgeHeld > PLAYER.dodgeTapFrames;
  const moving = mag > 0.1 && !p.blockHeld; // the stick is pushed and the guard is down
  p.sprinting = a.move === null && moving && (RUN.latch ? holding || p.runLatched : holding) && mayRun(p, stamina.get(p.id));
  // latched: the run a hold set off goes on while they move and guard down, through a roll or a blow (it resumes after), and is let go when they stop, guard or run dry
  p.runLatched = RUN.latch && moving && (p.runLatched || holding) && (p.sprinting || a.move !== null);
  const speed = (p.blockHeld ? PLAYER.guardSpeed : p.sprinting ? PLAYER.sprintSpeed : PLAYER.walkSpeed) * mag;
  m.vx = len > 1e-6 ? (wx / len) * speed : 0;
  m.vz = len > 1e-6 ? (wz / len) * speed : 0;

  const me = transform.get(p.id)!.pos;
  const turnsTo = p.blockHeld && a.move === null ? guardTo : strikeAt; // (a colossus with a model: its nearest part, and its middle behind a guard: stance.ts)
  const target = g.lock.target === null ? undefined : turnsTo(g, g.lock.target, me) ?? undefined;
  const looking = input.lookX !== 0 || input.lookY !== 0;
  if (looking && p.listening !== null) p.glance = true; // round 68: looking about while someone talks is the hand's: the camera lets go of the speaker, and the talk goes on
  if (mag > 0.1 || Object.values(input.pressed).some(Boolean)) [p.listening, p.kneeling] = [null, null]; // done listening, or up from the knee
  else if (looking) p.kneeling = null;
  const heard = p.listening === null ? undefined : transform.get(p.listening)?.pos;
  const door = heard && shutInSpot(g.ecs.c.npc.get(p.listening!) ?? '');
  if (target && !p.sprinting) m.face = yawOf(target.x - me.x, target.z - me.z);
  else if (heard) m.face = door ? listenward(door) : yawOf(heard.x - me.x, heard.z - me.z); // turned to the one talking, or to the door they are behind
  else if (p.kneeling) m.face = yawOf(p.kneeling.x - me.x, p.kneeling.z - me.z); // kneeling to the stone
  else if (p.blockHeld && a.move === null) m.face = own ? g.camera.yaw : transform.get(p.id)!.yaw; // (a companion's guard holds the way it faces: the camera is the host's) // the guard faces where they look, backing away or not (playtest round 7)
  else m.face = mag > 0.1 ? yawOf(wx, wz) : null;
}
