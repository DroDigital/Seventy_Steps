/**
 * The hand that shows the Guide the nine turnings (2026-12-29; docs/OUTSIDENESS.md 9.3): how far the investigator is in the clip that turns the
 * silver key (tools/player/clips/rest.py `turnings`), and how far his arm is that clip's. While the answer is held the clip goes by the share of
 * the hold, so that each turning falls with its low note (data/held.ts). Heard to the end, it goes on by itself: the ninth is held, for as long as
 * the Guide says that the Key will be found in one's hand (`waits`), and the arm comes down out of it. Let go too early, the arm is let down from where it is and the key is gone.
 *
 * With the same arm he tries the key that hangs in the Court (2027-01-02; docs/OUTSIDENESS.md 9.5): one turning, begun and stopped short. He takes it by the bow,
 * turns it as far as it will go, and lets go of it again (`tryTurning`; the key itself: finaleLook.ts). And while whoever has the words says them, the same hand is
 * about it and turns it with them, past where it was stopped (`sayTurning`). Render only, and pure: no Three.js.
 */

import { KEY_TRIAL, keyTurn } from '../data/finale';
import { HELD_COUNT, strokeAt } from '../data/held';

/** The frames of the clip that the hold runs through, and all of them (tests/dreamedKey.test.ts keeps them to data/roads.ts `ROADS.held` and to the clip: this file is in the demo too, and those roads are not). */
export const TURNING = { hold: 180, frames: 248 } as const;
/** Seconds in which his arm goes over from what it did to the clip, and back out of one broken off. */
const EASE = { on: 0.16, off: 0.5 } as const;
/** The frames before a note at which its turning begins, and those it takes. */
const TURN = { before: 2, takes: 8 } as const;
/** While the ninth is held and he speaks: the clip's frames between which the arm goes to and fro, with a breath, and how fast (radians a second). All of it lies past the last turning. */
const KEPT = { middle: 182, sway: 6, pace: 1.35 } as const;
/** The clip's frames in which the key comes to be between his fingers, and in which it is gone again. */
const DREAMT = { from: 3, there: 15, fades: 194, gone: 214 } as const;
/** The clip's frames between which the key of the Court is tried: his hand is about it, and the second turning is half done. */
const TRIED = { from: 21.5, to: 28.5 } as const;
/** With the words said it turns: by so much of them (0 to 1) as far as it ever went, and with the last of them so many degrees, his hand going on to the clip's frame where that turning is done. */
const SAID = { begins: 0.2, stop: 0.72, whole: 168, to: 33 } as const;

export interface Turning {
  /** The clip's frame. */
  at: number;
  /** 0 to 1: how far his arm is the clip's. */
  sure: number;
}

const now: Turning = { at: 0, sure: 0 };
let way: 'none' | 'held' | 'heard' | 'let go' | 'tried' | 'said' = 'none';
let share = 0;
let kept = 0; // seconds the ninth has been held beyond the hold
let age = 0; // seconds since the key of the Court was tried
let says = false; // whether the words are being said still

const smooth = (x: number): number => {
  const k = Math.max(0, Math.min(1, x));
  return k * k * (3 - 2 * k);
};

/** The hold has run so far (0 to 1); null: the hand is off the answer, or it has been heard to its end. */
export function holdTurning(to: number | null): void {
  if (to === null) {
    if (way === 'held') way = share > 0.97 ? 'heard' : 'let go';
    return;
  }
  way = 'held';
  kept = 0;
  share = to;
  now.at = to * TURNING.hold;
}

/** Whatever was shown is over at once: another game, or a scene that has him as it poses him. */
export function dropTurning(): void {
  way = 'none';
  says = false;
  now.at = now.sure = share = kept = age = 0;
}

/** The key that hangs in the Court is tried. */
export function tryTurning(): void {
  dropTurning();
  way = 'tried';
  now.at = TRIED.from;
}

/** The words are being said, so much of them (0 to 1), with a hand about the key; null: he has let go. */
export function sayTurning(to: number | null): void {
  if (to === null) return void (says = false);
  if (way !== 'said') dropTurning();
  way = 'said';
  says = true;
  share = to;
}

/** How far round the key is with so much of the words said, in degrees. */
const saidTurn = (): number => KEY_TRIAL.degrees * smooth((share - SAID.begins) / (SAID.stop - SAID.begins)) + (SAID.whole - KEY_TRIAL.degrees) * smooth((share - SAID.stop) / (1 - SAID.stop));

/** One step of that: his arm goes out and stays, and comes away if he lets go, the key turning back as it came. */
function stepSaid(dt: number): void {
  age = Math.max(0, Math.min(1, age + (says ? dt / KEY_TRIAL.reach : -dt / KEY_TRIAL.lets)));
  now.sure = smooth(age);
  if (!says) share = Math.min(share, age);
  const turn = saidTurn();
  now.at = turn <= KEY_TRIAL.degrees ? TRIED.from + (TRIED.to - TRIED.from) * (turn / KEY_TRIAL.degrees) : TRIED.to + (SAID.to - TRIED.to) * ((turn - KEY_TRIAL.degrees) / (SAID.whole - KEY_TRIAL.degrees));
  if (!says && age === 0) dropTurning();
}

/** One step of the trying: his arm goes out to it, turns it till it is stopped and back, and comes away. */
function stepTried(dt: number): void {
  age += dt;
  const { reach, degrees, over, lets } = KEY_TRIAL;
  now.sure = smooth(age / reach) * (1 - smooth((age - reach - over) / lets));
  now.at = TRIED.from + (TRIED.to - TRIED.from) * (keyTurn(age - reach) / degrees);
  if (age >= reach + over + lets) dropTurning();
}

/** How far the key of the Court is in his fingers (0 to 1), how far round, in radians, and how much of its own light it has found with the words; null: his hand is not about it. */
export const triedKey = (): { held: number; turn: number; lit: number } | null => (way === 'said' ? { lit: now.sure * (0.5 + 0.5 * share), held: smooth((now.sure - 0.35) / 0.6), turn: (saidTurn() * Math.PI) / 180 } : way !== 'tried' ? null : { lit: 0, held: smooth((now.sure - 0.35) / 0.6), turn: (keyTurn(age - KEY_TRIAL.reach) * Math.PI) / 180 });

/** `dt` seconds on. `waits`: heard to the end, the ninth is held until this is over (systems/guide.ts `gateWaits`). */
export function stepTurning(dt: number, waits = false): void {
  if (way === 'none') return;
  if (way === 'tried') return stepTried(dt);
  if (way === 'said') return stepSaid(dt);
  if (way === 'let go') now.sure = Math.max(0, now.sure - dt / EASE.off);
  else now.sure = Math.min(1, now.sure + dt / EASE.on);
  if (way === 'heard' && waits && now.at < KEPT.middle + KEPT.sway + 1) {
    kept += dt;
    now.at = KEPT.middle + KEPT.sway * Math.sin(kept * KEPT.pace + Math.asin((TURNING.hold - KEPT.middle) / KEPT.sway));
  } else if (way === 'heard') now.at += dt * 60;
  if (now.at >= TURNING.frames || (way === 'let go' && now.sure === 0)) dropTurning();
}

/** Where he is in it, or null: his hand is his own. */
export const turningOf = (): Readonly<Turning> | null => (way === 'none' ? null : now);

/** How far each of the turnings has gone at the clip's frame `at`, all together: 9 when all are done. */
export function turnedBy(at: number): number {
  let sum = 0;
  for (let k = 0; k < HELD_COUNT.turnings; k++) sum += smooth((at - strokeAt(k, HELD_COUNT.turnings) * TURNING.hold + TURN.before) / TURN.takes);
  return sum;
}

/** How far the key that is dreamt is there (0 to 1), and how bright: a glint with each turning, and the ninth stays. (The one in the Court is no dream's.) */
export function keyThere(t: Readonly<Turning>): { there: number; glint: number } {
  if (way === 'tried' || way === 'said') return { there: 0, glint: 0 };
  const there = smooth((t.at - DREAMT.from) / (DREAMT.there - DREAMT.from)) * (1 - smooth((t.at - DREAMT.fades) / (DREAMT.gone - DREAMT.fades))) * (way === 'let go' ? smooth(t.sure * 1.6 - 0.6) : 1);
  let glint = 0;
  for (let k = 0; k < HELD_COUNT.turnings; k++) {
    const since = t.at - strokeAt(k, HELD_COUNT.turnings) * TURNING.hold;
    const last = k === HELD_COUNT.turnings - 1;
    if (since > -TURN.before) glint = Math.max(glint, smooth((since + TURN.before) / 4) * (last ? 1 : 1 - smooth((since - 3) / 13)));
  }
  return { there, glint: glint * there };
}
