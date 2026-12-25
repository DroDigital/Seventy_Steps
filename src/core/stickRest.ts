/**
 * Where a pad's sticks rest, learned from how they lie (2026-12-25: with a controller the investigator walked on alone, and
 * only starting the game again stopped it). Two things put a stick that nobody touches off centre:
 *
 * - It has worn, and lies a little off (round 49).
 * - The desktop shell's reader measured it wrongly. SDL's binding takes the place a stick is in as the pad connects for its
 *   centre (`joystick::mapAxisValue`), so a controller that connects, or comes back after its Bluetooth dropped, under a thumb
 *   that is pushing a stick reads that push as nothing, and the stick let go as a push the other way: held at `s`, it reads
 *   -s / (1 + |s|) for as long as the pad stays connected, which is up to half of the way (`RECENTRED_MAX`).
 *
 * A stick let go lies quite still and a thumb does not, so a place where a whole stick lies still long enough is where it
 * rests. That place is kept as its `home`: the stick is at rest again as soon as it is back there, and passing through the
 * reading 0 on its way across does not undo it (it did, and pausing, which was the way out, helped only until the next push).
 */

const DRIFT_MAX = 0.4; // a stick lying still this far or less off its rest has drifted: that is its rest now (further off, it is held)
const RECENTRED_MAX = 0.52; // ...and this far off 0, where the reader may have taken its centre wrongly: half of the way, and a little
const DRIFT_MS = 4000; // ...once it has lain so long
const UNSURE_MS = 1000; // ...or so long, where the reader may be wrong and the stick has not yet been seen to come back to a rest
const SETTLE_MS = 150; // a stick back at a place it is known to rest at is let go once it has lain there so long
const STEADY = 0.015; // lying still: it has not moved more than this
const CENTRE = 0.1; // a standard stick this near 0 is at its centre
const HOME = 0.05; // and one this near its home is there
const MOVED = 0.3; // how far off its rest a stick must have been to have come back to it

export interface Sticks {
  /** Where each axis rests: the first four are the two sticks'; any other rests where it was first seen. */
  rest: number[];
  home: number[]; // where each stick axis was found to lie off centre (0: nowhere but the centre)
  lay: { at: number; v: number }[]; // where each stick axis has lain, and since when
  moved: [boolean, boolean]; // each stick has been pushed since the pad was first seen
  sure: [boolean, boolean]; // ...and has come back to a rest since
}

export interface StickSource {
  standard: boolean; // the pad's layout is the standard one, whose sticks rest at 0
  recentred: boolean; // read by the desktop shell, whose 0 is where the stick was as the pad connected
}

const STICKS = [[0, 1], [2, 3]] as const;
const axesOf = (stick: number, count: number): number[] => STICKS[stick].filter((i) => i < count);

export const createSticks = (axes: readonly number[], now: number): Sticks => ({
  rest: [...axes],
  home: axes.map(() => 0),
  lay: axes.map((v) => ({ at: now, v })),
  moved: [false, false],
  sure: [false, false],
});

/** Whether a stick lying as it does may be at rest there: both of its axes near enough (one pushed against its edge is held, however near its rest the other is). */
const mayRest = (s: Sticks, ids: readonly number[], axes: readonly number[], from: StickSource): boolean =>
  ids.every((i) => Math.abs(axes[i] - s.rest[i]) < DRIFT_MAX || (from.recentred && Math.abs(axes[i]) < RECENTRED_MAX));

/** Takes the place a stick lies in for its home, and its rest. */
function settle(s: Sticks, stick: number, ids: readonly number[], axes: readonly number[], from: StickSource): void {
  for (const i of ids) s.rest[i] = s.home[i] = from.standard && Math.abs(axes[i]) < CENTRE ? 0 : axes[i];
  if (s.moved[stick]) s.sure[stick] = true;
}

/** Reads the sticks at `now` and learns where they rest. `held`: a button is down (a stick held steady through a sprint is not a stick at rest: round 53). */
export function trackSticks(s: Sticks, axes: readonly number[], now: number, from: StickSource, held: boolean): void {
  STICKS.forEach((_, stick) => {
    const ids = axesOf(stick, axes.length);
    if (!ids.length) return;
    for (const i of ids) {
      if (Math.abs(axes[i] - s.lay[i].v) > STEADY) s.lay[i] = { at: now, v: axes[i] };
      if (Math.abs(axes[i] - s.rest[i]) > MOVED) s.moved[stick] = true;
      if (from.standard && s.home[i] === 0 && Math.abs(axes[i]) < CENTRE) s.rest[i] = 0; // a stick seen at centre rests at centre
    }
    const still = Math.min(...ids.map((i) => now - s.lay[i].at));
    const known = ids.map((i) => (from.standard && Math.abs(axes[i]) < CENTRE ? 0 : s.home[i] !== 0 && Math.abs(axes[i] - s.home[i]) < HOME ? s.home[i] : null));
    if (still > SETTLE_MS && known.every((v) => v !== null)) {
      ids.forEach((i, n) => (s.rest[i] = known[n]!));
      if (s.moved[stick]) s.sure[stick] = true;
    }
    if (still > (from.recentred && !s.sure[stick] ? UNSURE_MS : DRIFT_MS) && !held && mayRest(s, ids, axes, from)) settle(s, stick, ids, axes, from);
  });
}

/** Takes the sticks, where they lie now, for where they rest (what pausing does). One that lies still is at home there; one that is moving is only read from there until it is seen at its centre. */
export function recentreSticks(s: Sticks, axes: readonly number[], now: number, from: StickSource): void {
  STICKS.forEach((_, stick) => {
    const ids = axesOf(stick, axes.length);
    if (!mayRest(s, ids, axes, from)) return;
    if (ids.every((i) => now - s.lay[i].at > SETTLE_MS)) settle(s, stick, ids, axes, from);
    else for (const i of ids) s.rest[i] = axes[i];
  });
}

/** An axis read from where it rests; a stick's is stretched so that its edge is still the whole of the way, on either side. */
export function fromRest(s: Sticks, i: number, v: number): number {
  const r = s.rest[i] ?? 0;
  if (Math.abs(r) <= 0.02) return v;
  const d = v - r;
  if (Math.abs(r) > 0.3 && Math.abs(d) <= 0.2) return 0;
  return i < 4 ? d / Math.max(0.4, d < 0 ? 1 + r : 1 - r) : d;
}
