/**
 * A list of lines taken by hand (2026-12-28; docs/OUTSIDENESS.md 5.1 and 6.3), as a machine that knows no screen, no key and no game: the light
 * and where it lies, a press and how far it has run, and what comes of it. A line is tapped, or it is held for as long as it asks; nothing is
 * ever taken by accident:
 *
 * - a new list takes nothing for `HAND.wait`, and what was down when it opened must be let go first;
 * - a press let go too early spills: its ink goes back; two taps on a line that wants holding and the light goes back to where it rests, so
 *   that whoever hammers one key only ever leaves;
 * - whatever moves the light lets go of what was held.
 *
 * Whoever cannot hold presses twice (`latch`): the first press sets the ink running by itself, the second, once it has run, takes. Pressed again
 * sooner it is two taps. The light may lean: it goes to one line by itself, a step at a time, once no hand has been on the list for a while
 * (never for whoever presses twice: a slow press or two through somebody's words would else take what they never chose).
 *
 * Time is given in milliseconds and never read here. Tested without a browser (tests/holdToTake.test.ts).
 */

export const HAND = {
  wait: 400, // ms a new list takes nothing
  tap: 260, // a press shorter than this is a tap
  digit: 500, // a tapped line, taken by holding its digit: so long
  frame: 100, // the most one frame adds to a hold: a stutter never finishes one
  step: 850, // between the steps of a light that goes by itself
  twice: 800, // pressed twice instead of held: the ink runs so long at the least before the second press counts...
  again: 6000, // ...and it is waited for so long
} as const;

/** Where the light goes by itself: to `at`, once no hand has been on the list for `after` ms (0: it lies there from the first); and `back`, how long a hand must have been off again before it goes back (else `after`; and never, where that is 0). */
export interface Lean {
  at: number;
  after: number;
  back?: number;
}

export interface HoldList {
  holds: readonly number[]; // for each line the seconds it is held (0: a tap)
  rest: number; // the line the light rests on
  lean?: Lean | null;
}

export interface HoldCalls {
  /** A line is taken. The list is over: nothing more is heard until another is opened. */
  take(row: number): void;
  /** A press on a line that wants holding was let go too early (or, pressed twice, not pressed again). */
  spill?(row: number): void;
  /** The light lies on another line; `byHand`: a hand moved it, and it did not go by itself. */
  moved?(row: number, byHand: boolean): void;
  /** Whether whoever plays presses twice instead of holding (Settings: running is a latch). */
  latch?(): boolean;
}

export interface HoldToTake {
  open(list: HoldList, now: number): void;
  /** Over: nothing half held is taken. What is still down is remembered, so that the next list does not hear it. */
  close(): void;
  /** Lets go of everything, as if no key were down (the window left, a blow). */
  drop(): void;
  /** The light `by` lines on, round at the ends. */
  move(by: number, now: number): void;
  /** The light to a line (the mouse over it). */
  to(row: number, now: number): void;
  /** Something goes down: a key, a button, by whatever name. `row`: it is that line's own (the mouse on it, its digit). `stale`: it was down before (a key's repeat). */
  press(source: string, now: number, o?: { row?: number; digit?: boolean; onRelease?: boolean; stale?: boolean }): void;
  /** It goes up. `over`: whether it is still where it went down (the mouse). */
  release(source: string, now: number, over?: boolean): void;
  /** Once a frame. */
  frame(now: number): void;
  readonly live: boolean;
  /** The line the light lies on. */
  readonly at: number;
  /** The line whose ink runs, or -1. */
  readonly on: number;
  /** How far it has run, 0 to 1. */
  readonly share: number;
  /** Pressed twice instead of held: the first press has run, and the second is waited for. */
  readonly waits: boolean;
}

interface Press {
  source: string;
  row: number;
  need: number; // ms
  run: number; // ms it has run
  since: number;
  digit: boolean;
  onRelease: boolean; // a tapped line, taken as the button goes up
  latched: boolean; // it runs by itself, and waits to be pressed again
}

export function createHoldToTake(calls: HoldCalls): HoldToTake {
  let list: HoldList = { holds: [], rest: 0 };
  let live = false;
  let at = 0;
  let opened = 0;
  let last = 0; // the last frame
  let touched = 0; // when a hand was last on the list
  let handed = false; // a hand has been on it since it opened
  let stepped = 0; // when the light last went a step by itself
  let taps = 0; // on lines that want holding, one after another
  let held: Press | null = null;
  const down = new Set<string>(); // everything known to be down, heard or not

  const lay = (row: number, byHand: boolean): void => {
    if (row === at) return;
    at = row;
    calls.moved?.(row, byHand);
  };
  const touch = (now: number): void => {
    touched = now;
    handed = true;
  };
  const take = (row: number): void => {
    held = null;
    live = false;
    taps = 0;
    calls.take(row);
  };
  /** The press is over before it was long enough; `counts`: it was a tap on the line, and the second of those sends the light back. */
  const spill = (counts: boolean): void => {
    const was = held;
    held = null;
    if (!was || was.onRelease || !list.holds[was.row]) return;
    calls.spill?.(was.row);
    if (!counts) return;
    if (++taps < 2) return;
    taps = 0;
    lay(list.rest, true);
  };

  return {
    get live() {
      return live;
    },
    get at() {
      return at;
    },
    get on() {
      return held && !held.onRelease ? held.row : -1;
    },
    get share() {
      return held && !held.onRelease && held.need > 0 ? Math.min(1, held.run / held.need) : 0;
    },
    get waits() {
      return !!held?.latched && held.run >= held.need;
    },
    open(next, now) {
      list = next;
      live = next.holds.length > 0;
      held = null;
      taps = 0;
      handed = false;
      [opened, last, touched, stepped] = [now, now, now, now];
      at = next.lean && next.lean.after <= 0 && !calls.latch?.() ? next.lean.at : next.rest;
    },
    close() {
      live = false;
      held = null;
    },
    drop() {
      down.clear();
      spill(false);
    },
    move(by, now) {
      if (!live || !by) return;
      touch(now);
      spill(false);
      taps = 0;
      const n = list.holds.length;
      lay((((at + by) % n) + n) % n, true);
    },
    to(row, now) {
      if (!live || row < 0 || row >= list.holds.length) return;
      if (row === at) return; // (a mouse that only trembles on the line holds the light where it is, and lets go of nothing)
      touch(now);
      spill(false);
      taps = 0;
      lay(row, true);
    },
    press(source, now, o = {}) {
      const known = down.has(source);
      down.add(source);
      if (!live || known || o.stale) return;
      touch(now);
      if (now - opened < HAND.wait) return; // too soon: it is let go first, and pressed again
      const row = o.row ?? at;
      if (row < 0 || row >= list.holds.length) return;
      const hold = list.holds[row]! * 1000;
      const was = held;
      if (was && !was.latched) return; // one hand at a time
      if (was) {
        if (was.row === row && was.run >= was.need) return take(row); // pressed again: it is meant
        spill(was.row === row && !o.digit);
        if (was.row === row) return; // pressed again too soon: two taps
      }
      if (row !== at) {
        taps = 0;
        lay(row, true);
        if (o.digit && calls.latch?.()) return; // the digit that brings the light is not the press that takes
      }
      const latched = !!calls.latch?.() && hold > 0;
      if (hold <= 0 && !o.digit && !o.onRelease) return take(row);
      if (hold <= 0 && o.digit && calls.latch?.()) return take(row);
      held = { source, row, need: hold > 0 ? (latched ? Math.max(hold, HAND.twice) : hold) : HAND.digit, run: 0, since: now, digit: !!o.digit, onRelease: hold <= 0 && !!o.onRelease, latched };
    },
    release(source, now, over = true) {
      down.delete(source);
      if (!live || held?.source !== source || held.latched) return;
      touch(now);
      if (held.onRelease) {
        const row = held.row;
        held = null;
        if (over && row === at) take(row);
        return;
      }
      spill(!held.digit && now - held.since < HAND.tap);
    },
    frame(now) {
      const dt = Math.min(HAND.frame, Math.max(0, now - last));
      last = now;
      if (!live) return;
      if (held) {
        touched = now; // a hand is on the list for as long as it holds
        if (held.onRelease) return;
        held.run += dt;
        if (held.latched) {
          if (held.run > held.need + HAND.again) spill(false); // (not pressed again: it was not meant)
        } else if (held.run >= held.need) take(held.row);
        return;
      }
      const lean = list.lean;
      if (!lean || lean.at === at || calls.latch?.()) return;
      if (now - touched < (handed ? (lean.back ?? (lean.after || Infinity)) : lean.after) || now - stepped < HAND.step) return;
      stepped = now;
      taps = 0;
      lay(at + Math.sign(lean.at - at), false);
    },
  };
}
