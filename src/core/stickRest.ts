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
 *
 * What the reading 0 is, once a stick has a home elsewhere (2026-12-26; it was always taken for the centre):
 *
 * - For most sticks it is the centre, and the home was a push held so steadily, or paused in, that it was taken for a rest. A stick
 *   lying at 0 has been let go: that home is forgotten, or every later push of about that tilt would stop as it began.
 * - For one held against its edge as the pad connected it is that edge (`edge`), and running that way again lies there. It is never
 *   a rest, and as the home says where the stick was held, its true place is known and read (`placeOf`).
 *
 * A first push held steady at half of the way makes the second kind of home on a healthy pad. It is known for what it is by having lain
 * untouched as the pad was first seen (`idle`), or by coming back to 0 again and again (`centredAtZero`).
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
const FORGET_MS = 500; // a stick that has lain at its centre so long has no other home
const EDGE = 0.85; // a stick this far out is held against its edge

export interface Sticks {
  /** Where each axis rests: the first four are the two sticks'; any other rests where it was first seen. */
  rest: number[];
  home: number[]; // where each stick axis was found to lie off centre (0: nowhere but the centre)
  lay: { at: number; v: number }[]; // where each stick axis has lain, and since when
  moved: [boolean, boolean]; // each stick has been pushed since the pad was first seen
  sure: [boolean, boolean]; // ...and has come back to a rest since
  away: [boolean, boolean]; // each stick has been well off the reading 0 since it last lay there...
  zeros: [number, number]; // ...and has come back to lie there so many times (since it last lay at its home, where 0 is taken for its edge)
  idle: [boolean, boolean]; // each stick lay untouched for a while as the pad was first seen: nobody held it, and 0 is its centre
  edge: [boolean, boolean]; // each stick's 0 is the edge it was held against as the pad connected, and its home its centre
  least: number[]; // the furthest each stick axis has been seen to either side
  most: number[];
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
  away: [false, false],
  zeros: [0, 0],
  idle: [false, false],
  edge: [false, false],
  least: [...axes],
  most: [...axes],
});

/** Where a stick whose centre is read at `home` was as the pad connected (what its reader calls 0). */
const heldAt = (home: number): number => Math.max(-1, Math.min(1, -home / (1 - Math.abs(home))));

/** Where an axis truly is, on a stick known to have been held as the pad connected: the reader's stretch (above) undone. */
function placeOf(home: number, v: number): number {
  if (home === 0) return v;
  const held = heldAt(home);
  return v * home >= 0 ? (v - home) * Math.abs(held / home) : held + v * (1 - Math.abs(held));
}

/** Whether a stick's home says that it was held against its edge as the pad connected. */
const heldAtEdge = (s: Sticks, ids: readonly number[], from: StickSource): boolean =>
  from.recentred && ids.every((i) => Math.abs(s.home[i]) <= RECENTRED_MAX) && Math.hypot(...ids.map((i) => heldAt(s.home[i]))) >= EDGE;

/**
 * Whether a stick has shown that 0 is its centre after all: a push held steady at half of the way makes the same home. It has come back to
 * lie at 0 `times` times, and been to the far side of 0 from that home, where one held against its edge there has no way to go.
 */
function centredAtZero(s: Sticks, stick: number, ids: readonly number[], times: number): boolean {
  const main = ids.reduce((a, b) => (Math.abs(s.home[b]) > Math.abs(s.home[a]) ? b : a));
  return s.zeros[stick] >= times && (s.home[main] > 0 ? -s.least[main] : s.most[main]) > MOVED;
}

/** Whether a stick lying as it does may be at rest there: both of its axes near enough (one pushed against its edge is held, however near its rest the other is). */
const mayRest = (s: Sticks, stick: number, ids: readonly number[], axes: readonly number[], from: StickSource): boolean =>
  s.edge[stick]
    ? ids.every((i) => Math.abs(placeOf(s.home[i], axes[i])) < DRIFT_MAX)
    : ids.every((i) => Math.abs(axes[i] - s.rest[i]) < DRIFT_MAX || (from.recentred && Math.abs(axes[i]) < RECENTRED_MAX));

/** Takes the place a stick lies in for its rest, and for its home unless its centre is known for certain. */
function settle(s: Sticks, stick: number, ids: readonly number[], axes: readonly number[], from: StickSource): void {
  for (const i of ids) s.rest[i] = from.standard && Math.abs(axes[i]) < CENTRE ? 0 : axes[i];
  if (s.moved[stick]) s.sure[stick] = true;
  if (s.edge[stick]) return;
  for (const i of ids) s.home[i] = s.rest[i];
  if (s.idle[stick] || !heldAtEdge(s, ids, from) || centredAtZero(s, stick, ids, 1)) return;
  s.edge[stick] = true;
  s.zeros[stick] = 0;
}

/** Counts the times a stick comes to lie at the reading 0; one that keeps coming back there, and not to its home, was not held as the pad connected. */
function countZeros(s: Sticks, stick: number, ids: readonly number[], axes: readonly number[], still: number): void {
  if (ids.some((i) => Math.abs(axes[i]) > MOVED)) s.away[stick] = true;
  if (!s.away[stick] || still <= SETTLE_MS || ids.some((i) => Math.abs(axes[i]) > HOME)) return;
  s.away[stick] = false;
  s.zeros[stick]++;
  if (!s.edge[stick] || !centredAtZero(s, stick, ids, 2)) return;
  s.edge[stick] = false;
  for (const i of ids) s.home[i] = 0;
}

/** The place an axis is known to rest at that it is at now: its home, or the centre, unless that is where a push against the edge is read. */
function knownRest(s: Sticks, i: number, stick: number, v: number, from: StickSource): number | null {
  const home = s.home[i];
  if (from.standard && Math.abs(v) < CENTRE && !(s.edge[stick] && home !== 0)) return 0;
  return home !== 0 && Math.abs(v - home) < HOME ? home : null;
}

/** Reads the sticks at `now` and learns where they rest. `held`: a button is down (a stick held steady through a sprint is not a stick at rest: round 53). */
export function trackSticks(s: Sticks, axes: readonly number[], now: number, from: StickSource, held: boolean): void {
  STICKS.forEach((_, stick) => {
    const ids = axesOf(stick, axes.length);
    if (!ids.length) return;
    for (const i of ids) {
      if (Math.abs(axes[i] - s.lay[i].v) > STEADY) s.lay[i] = { at: now, v: axes[i] };
      if (Math.abs(axes[i] - s.rest[i]) > MOVED) s.moved[stick] = true;
      s.least[i] = Math.min(s.least[i], axes[i]);
      s.most[i] = Math.max(s.most[i], axes[i]);
      if (from.standard && s.home[i] === 0 && Math.abs(axes[i]) < CENTRE) s.rest[i] = 0; // a stick seen at centre rests at centre
    }
    const still = Math.min(...ids.map((i) => now - s.lay[i].at));
    if (!s.moved[stick] && still > DRIFT_MS) s.idle[stick] = true;
    countZeros(s, stick, ids, axes, still);
    const known = ids.map((i) => knownRest(s, i, stick, axes[i], from));
    if (still > SETTLE_MS && known.every((v) => v !== null)) {
      ids.forEach((i, n) => (s.rest[i] = known[n]!));
      if (s.moved[stick]) s.sure[stick] = true;
      const centred = known.every((v) => v === 0);
      if (centred && still > FORGET_MS) for (const i of ids) s.home[i] = 0;
      if (!centred && s.edge[stick]) s.zeros[stick] = 0;
    }
    if (still > (from.recentred && !s.sure[stick] ? UNSURE_MS : DRIFT_MS) && !held && mayRest(s, stick, ids, axes, from)) settle(s, stick, ids, axes, from);
  });
}

/**
 * Takes the sticks, where they lie now, for where they rest (what pausing does). One that lies still is at home there; one that is moving is
 * only read from there until it is seen at its centre. One read at 0 always may be, even where that was thought to be its edge: pausing is
 * the way out for whoever is walked on by a mistake in that.
 */
export function recentreSticks(s: Sticks, axes: readonly number[], now: number, from: StickSource): void {
  STICKS.forEach((_, stick) => {
    const ids = axesOf(stick, axes.length);
    if (!mayRest(s, stick, ids, axes, from) && !ids.every((i) => Math.abs(axes[i]) < CENTRE)) return;
    if (ids.every((i) => now - s.lay[i].at > SETTLE_MS)) settle(s, stick, ids, axes, from);
    else for (const i of ids) s.rest[i] = axes[i];
  });
}

/** An axis read from where it rests; a stick's is stretched so that its edge is still the whole of the way, on either side. */
export function fromRest(s: Sticks, i: number, v: number): number {
  const r = s.rest[i] ?? 0;
  if (Math.abs(r) <= 0.02) return v;
  if (i < 4 && s.edge[i >> 1] && r === s.home[i]) return placeOf(r, v);
  const d = v - r;
  if (Math.abs(r) > 0.3 && Math.abs(d) <= 0.2) return 0;
  return i < 4 ? d / Math.max(0.4, d < 0 ? 1 + r : 1 - r) : d;
}
