/**
 * Round 80, the interface's mood: the numbers of the realm title cards' ink, the night's hour cards, the picture that follows the body
 * (render/tide.ts) and the quiet walk (ui/calm.ts). Presentation only: nothing here reaches the simulation. Times in seconds.
 */

/** The ink of a title (ui/inkTitle.ts): its letters rise out of the dark from the middle outward and sink away from the ends in. */
export const INK = {
  span: 1.1, // seconds from the first letter's start to the last's
  letter: 0.75, // seconds a letter takes to come clear
  out: 0.8, // seconds from the first letter to sink to the last
  outLetter: 0.55,
  jitter: 0.025, // seconds a letter's start may stray either way, so the line is not a metronome
  blur: 5, // px: a letter not yet inked is this soft
  sink: 4, // px: and this far below its place
  rule: { delay: 0.5, draw: 1.4, width: 420 }, // the hairline under a realm's name: when it begins, how long it takes to be drawn out from the middle, and its width (px at UI scale 1)
  epigraph: { delay: 1.6, rise: 1.0 }, // the epigraph follows the name a beat later
  tint: 0.45, // how far the card's bone turns toward the realm's first accent
  floor: 0.62, // and the least brightness of the result (0..1), so a dark accent never leaves a name hard to read
};

/** The cards of the banner (ui/banner.ts) a new one waits behind, by rank: a great card is never kept waiting, a quiet one never cuts another short. */
export const CARD = {
  realmHold: 4.8, // a realm's card is up this long (a place's is 2.6)
  stale: 90, // seconds a card kept waiting for another is still worth showing
};

/** The veil that knows where it is going (ui/veil.ts, ui/journeys.ts). */
export const VEIL = {
  epigraphMs: 3600, // ms in the dark, at least, when it says a realm's epigraph (once for each realm; any other journey is as quick as before)...
  epigraphMost: 8000, // ...and at most, however long the epigraph (`epigraphHold`)
  loreDelay: 380, // ms after nothing of the world stands that the line under the name begins to come (a journey may be in the dark for no longer than a second: it must be there to be read, and what is not read by then stays on over the world that comes)
  loreRise: 640, // ms the line takes to come
  name: { size: 30, fit: 26, spacing: 0.2, span: 0.36, letter: 0.36, sink: 3, glow: 1.4 }, // the place's name: its size (px at UI scale 1) up to so many letters, and smaller past that; its spacing (em); seconds from its first letter's start to its last's, that a letter takes, px below its place that it begins, and seconds of the light each comes out of
  out: 0.34, // seconds the words take to go as the world comes
  lingers: 0.7, // seconds a line that stayed on to be read takes to go
  stays: { at: 0.845, clear: 80, takes: 1.1 }, // where such a line goes, out of the investigator's way (its middle: a share of the height), how far its last row keeps from the foot of the picture whatever that comes to (px at UI scale 1: the HUD's prompt stands there), and seconds it takes to get there
  rests: 2.4, // seconds a line stands on once it can have been read, before another comes in its place (a long wait)
};

/** Reading, for what is said once: a quick reader's pace, so an epigraph is up long enough to be read (the veil and the realm's card keep it for this). */
export const READ = {
  base: 1, // seconds before the first word is taken in
  perChar: 1 / 26, // seconds a character takes
  least: 3,
  most: 7,
};

/** Seconds a line of `text` wants to be read in. */
export const readSeconds = (text: string): number => Math.min(READ.most, Math.max(READ.least, READ.base + text.length * READ.perChar));

/** Milliseconds from the dark covering all until the line beneath the name is wholly there: from then on a button goes on (ui/journeys.ts). */
export const LINE_THERE = VEIL.loreDelay + VEIL.loreRise;

/** Milliseconds the veil is held, once the dark covers all, to say `line` (a realm's epigraph, what a blow teaches) and have it read. */
export const epigraphHold = (line: string): number => Math.min(VEIL.epigraphMost, Math.max(VEIL.epigraphMs, VEIL.loreDelay + VEIL.loreRise + readSeconds(line) * 1000));

/** The night's turns announced (ui/hourCards.ts). */
export const HOUR = {
  hold: 3.4, // seconds a card is up
  settle: 3, // seconds after a new world is made before the first hour may be announced (a loaded save is not a turn)
};

/** The picture that follows the body (render/tide.ts). */
export const TIDE = {
  drain: 2.2, // seconds the colour takes to run out of the world after the investigator is struck down
  grey: 0.88, // the share of its colour the picture has lost by then (the post pass's uFaint.y)
  close: 0.5, // and how far the corners have closed in toward black (uFade; 1 is wholly black)
  breath: { vig: 0.55, bloom: 0.35, seconds: 1.8, decay: 0.7 }, // rising from the Elder Sign: the corners open by this share and the light swells by that, easing out over `decay`
};

/** The quiet walk (ui/calm.ts): the bars recede and the camera draws back when nothing threatens. */
export const QUIET = {
  hudAfter: 7, // seconds with no blow, wound, lock-on or hunt before the HUD draws back
  hudTo: 0.55, // the share of its strength the compass keeps (the vitals and the counts draw themselves in: ui/vitals.ts, ui/counters.ts)
  questTo: 0.85, // and the quest followed
  camAfter: 5, // seconds standing still (and not turning the view) after that before the camera draws back
  back: 1.1, // the boom grows by this share...
  lift: 0.04, // ...and the view rises by this many radians
  in: 2.5, // seconds to come on
  out: 0.4, // and to snap back
  sanity: 70, // a mind below this keeps its bar at full: it is what is failing
  still: 0.2, // m/s: slower than this the investigator is standing
  turn: 0.25, // rad/s of the view's turning that counts as the hand being on it
};
