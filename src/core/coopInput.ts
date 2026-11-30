/**
 * The companion's controller (2026-11-30, local co-op): one pad of its own, read into an InputFrame by the same layout the host's pad
 * has (input.ts `PAD`: RB light, RT heavy, LB guard, LT parry, B roll/sprint, X revolver, d-pad left reload, Y Reagent, R3 lock), its
 * right stick flicked to switch the lock, d-pad right to turn to the next weapon, Start to pause (held: to leave). While it holds the
 * pad, the host's input never reads it (pads.ts `reservePad`). Presses are read edge to edge, and what is held as a menu closes is not
 * heard until let go, as the host's pad.
 */

import { INPUT } from '../data/tuning';
import { BUTTONS, emptyInput, noButtons, PAD, type Buttons, type InputFrame } from './input';
import { PAD_BUTTON } from './padMap';
import { padByKey, reservePad } from './pads';

export interface CompanionPoll {
  frame: InputFrame;
  /** Start held, and pressed this poll. */
  start: boolean;
  startPressed: boolean;
  /** D-pad right held: the next weapon. */
  cycle: boolean;
  /** Whether the pad is heard at all. */
  connected: boolean;
}

export interface CompanionInput {
  readonly key: string;
  poll(): CompanionPoll;
  /** Lets go of everything held: not heard again until let go (a menu closing, a pause). */
  mute(): void;
  /** Gives the pad back to the host's input. */
  release(): void;
}

export function createCompanionInput(key: string): CompanionInput {
  reservePad(key);
  let prev = noButtons();
  let prevStart = false;
  let muted = new Set<string>();
  let armed = true; // the right stick's flick, re-armed once it comes back toward the middle
  const dead = (v: number | undefined): number => (v === undefined || Math.abs(v) < INPUT.deadzone ? 0 : v);
  return {
    key,
    poll() {
      const pad = padByKey(key);
      const frame = emptyInput();
      if (!pad) {
        prev = noButtons();
        return { frame, start: false, startPressed: false, cycle: false, connected: false };
      }
      const down = (i: number): boolean => !!pad.buttons[i] && (pad.buttons[i].pressed || pad.buttons[i].value > 0.5);
      const held: Buttons = noButtons();
      for (const b of BUTTONS) {
        const on = down(PAD[b]);
        if (!on) muted.delete(b);
        held[b] = on && !muted.has(b);
      }
      [frame.moveX, frame.moveY] = [dead(pad.axes[0]), -dead(pad.axes[1])];
      const len = Math.hypot(frame.moveX, frame.moveY);
      if (len > 1) [frame.moveX, frame.moveY] = [frame.moveX / len, frame.moveY / len];
      const rx = dead(pad.axes[2]);
      if (armed && Math.abs(rx) > INPUT.stickFlick) [frame.switchTarget, armed] = [rx > 0 ? 1 : -1, false];
      else if (Math.abs(rx) < INPUT.stickRearm) armed = true;
      for (const b of BUTTONS) {
        frame.held[b] = held[b];
        frame.pressed[b] = held[b] && !prev[b];
        frame.released[b] = !held[b] && prev[b];
      }
      prev = held;
      const start = down(PAD_BUTTON.start) && !muted.has('start');
      if (!down(PAD_BUTTON.start)) muted.delete('start');
      const startPressed = start && !prevStart;
      prevStart = start;
      return { frame, start, startPressed, cycle: down(PAD_BUTTON.right), connected: true };
    },
    mute() {
      const pad = padByKey(key);
      muted = new Set<string>();
      if (pad) {
        for (const b of BUTTONS) if (pad.buttons[PAD[b]]?.pressed) muted.add(b);
        if (pad.buttons[PAD_BUTTON.start]?.pressed) muted.add('start');
      }
      prev = noButtons();
    },
    release() {
      reservePad(null);
    },
  };
}

/** Which pad, if any, is asking to be the companion's now: A or Start pressed (not held from before) on a pad that is not the host's in hand (`hostKey`, '' when the host is on the keyboard). */
export function createClaimWatch(): (hostKey: string, all: readonly { key: string; reading: { buttons: readonly { pressed: boolean; value: number }[] } }[]) => string | null {
  const was = new Map<string, boolean>();
  return (hostKey, all) => {
    let claimed: string | null = null;
    for (const p of all) {
      const on = [PAD_BUTTON.a, PAD_BUTTON.start].some((i) => !!p.reading.buttons[i]?.pressed);
      const sameList = !hostKey || p.key.split(':')[0] === hostKey.split(':')[0]; // (the desktop shell may list one pad twice, once in each list: the host's in the other is not another pad)
      if (on && was.get(p.key) === false && p.key !== hostKey && sameList) claimed ??= p.key;
      was.set(p.key, on);
    }
    return claimed;
  };
}
