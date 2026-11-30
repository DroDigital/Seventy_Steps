/** The local co-op's state (2026-11-30, systems/coop.ts): a second dreamer's hand and how it stands. Pure: no Three.js. */

import type { InputFrame } from '../core/input';
import type { Pilot } from './components';
import type { LockState } from './lockOn';

export interface Coop {
  /** The investigator's own hand, kept here so that it is known while the companion's is the game's (seats.ts `asSeat`). */
  host: Pilot;
  hostLock: LockState;
  /** The companion's hand: its body is `seat.id`; its levels, arms and reinforcement are the host's own objects. */
  seat: Pilot;
  lock: LockState;
  /** This step's input from the companion's controller (ui/coopSession.ts sets it; empty while the controller is gone or a menu is open). */
  input: InputFrame;
  /** Frames left bleeding out while struck down (0: standing). */
  downed: number;
  /** Frames until it comes back beside the host, bled out (0: here). */
  away: number;
  /** Frames the host has knelt beside it, raising it. */
  reviving: number;
  /** Riding with the host on their rig: not drawn and not reached, set down beside them as they get down. */
  aboard: boolean;
  /** The weapon-cycling button held this step (the controller's d-pad right), and its last state, so a held press turns once. */
  cycle: boolean;
  cycled: boolean;
}
