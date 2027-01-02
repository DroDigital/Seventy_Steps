/**
 * The piping at the Court (docs/OUTSIDENESS.md 4.6). He who lies there is "lulled by the thin monotonous piping of a daemoniac flute held in nameless paws" (The Haunter of the Dark), and what was
 * sung in the night sky over Arkham is what that flute plays: whoever comes there knows the tune. One of the four great flutes has it, cracked and with no feeling for it, once round, and after a
 * while once more: thin and far from the last sign on, and nearer with every step. In his fight there are three of them, which do not agree, under the music and whatever else is to be
 * heard; they come forward as he stirs, and when he stops the dance they stop. When he sleeps again they run down like something that was wound up, and then it is still. What one of them has to
 * play after that is data/claimNights.ts `court`. Pure data and arithmetic: render/courtPiping.ts has it heard, render/courtTime.ts has it seen.
 */

import type { XZ } from '../core/geom';
import { notesOf, type SungNote } from './claimNights';
import { TUNE } from './claimSong';
import { CLAIM_PIECES, type ClaimPiece } from './claimSound';

export const PIPING = {
  piper: 3, // which of the four has it (world/courtFlutes.ts): the tallest...
  light: 7, // ...and the small cold light that stands by its head
  whole: 60, // metres from it within which it is heard whole...
  thins: 0.35, // ...and how it thins out past that: (whole / metres) to this power
  top: 15000, // hertz: near by, with all its breath and its edge...
  dull: 1500, // ...and at `far` metres, where there are only the notes
  far: 260,
  behind: 0.55, // what there is of that with his back to it
  aside: 0.6, // how far to one side it is heard at the most
  comes: 7, // seconds after he has come to the Court before it is heard the first time...
  board: 130, // ...and in any case as he comes within so many metres of the gate, where it is said what it is (data/arenaWaysBeyond.ts)...
  least: 1.5, // ...once he has been there so long
  rests: [9, 38], // seconds from one round to the next: at `near` metres and at `far`...
  near: 100,
  odd: 0.35, // ...by how much of itself a rest may be longer or shorter...
  wearies: 0.12, // ...and by how much each is longer than the one before, for as long as he stays...
  most: 2.2, // ...up to so many times as long
  talk: 0.45, // what there is of it while somebody talks with him
  alone: 1.3, // the last couplet, when there is nothing else to be heard: nearer by this
  lets: 1.6, // seconds in which it is let go, where something has him
  stands: 0.12, // seconds the game's clock may stand before nothing is heard of it
  gives: { music: 0.7, wind: 0.75, far: 0.35 }, // how far the land is lulled by it, as he is who sleeps there: its own music, the wind (whose notes lie just where the flute has its), and what roars far below...
  waits: { music: 1, wind: 0.6, far: 0.35 }, // ...and once he sleeps, until the one flute has had the last couplet
  lulls: [1.5, 5], // the seconds in which it goes, and comes back. It goes before the first note: there is a stillness for it to come into
} as const;

/** The three in his fight: of what the recording has. */
export const FLUTES = {
  under: 0.42, // under everything that happens...
  out: 0.8, // ...and before it, as he stirs, and with every change of his...
  lasts: 6, // ...for so many seconds
  end: 0.55, // in the last part, where the dance goes too fast
  eases: 0.7, // seconds from the one to the other
  falls: 3.2, // seconds in which they run down once he sleeps, as the dance does (render/courtTime.ts)...
  to: 0.7, // ...to so much of their pitch
} as const;

const BEAT = 0.62; // seconds, of a round and of the three
/** The rounds, in the order in which they come: the first couplet; again; and where it has lost its place, and has the first line twice. */
export const ROUNDS: readonly { readonly piece: ClaimPiece; readonly notes: readonly SungNote[] }[] = [
  { piece: 'fluteA', notes: notesOf([TUNE.first, TUNE.second], BEAT, 0.3) },
  { piece: 'fluteB', notes: notesOf([TUNE.first, TUNE.second], BEAT, 0.3) },
  { piece: 'fluteC', notes: notesOf([TUNE.first, TUNE.first], BEAT, 0.3) },
];

/** What goes round has no beginning: what is played over the seam is played before it too. */
const round = (notes: readonly SungNote[]): readonly SungNote[] => [...notes, ...notes.map((n) => ({ ...n, at: n.at - CLAIM_PIECES.fluteThree.lasts }))];
/** Which of the great flutes has which of the three parts of `fluteThree`: one, another behind it, and a third that is slower. */
export const THREE: readonly { readonly n: number; readonly notes: readonly SungNote[] }[] = [
  { n: 3, notes: round(notesOf([TUNE.first, TUNE.second, TUNE.first, TUNE.second], BEAT, 0)) },
  { n: 0, notes: round(notesOf([TUNE.first, TUNE.second, TUNE.first, TUNE.second], BEAT, BEAT * 1.37)) },
  { n: 1, notes: round(notesOf([TUNE.first, TUNE.second, TUNE.first], (BEAT * 4) / 3, BEAT * 3.2)) },
];

const clamp = (x: number): number => Math.min(1, Math.max(0, x));

/** How loud, on which side and how clearly the flute is heard from where he stands. */
export function pipedFrom(me: XZ, yaw: number, flute: XZ): { gain: number; pan: number; lowpass: number } {
  const [dx, dz] = [flute.x - me.x, flute.z - me.z];
  const metres = Math.hypot(dx, dz);
  const off = yaw - Math.atan2(dx, dz);
  const P = PIPING;
  return {
    gain: Math.min(1, P.whole / Math.max(1, metres)) ** P.thins,
    pan: P.aside * Math.sin(off),
    lowpass: P.top * (P.dull / P.top) ** clamp((metres - P.whole) / (P.far - P.whole)) * P.behind ** Math.max(0, -Math.cos(off)),
  };
}

/** Seconds until it begins again, when it has been heard so many times since he came, he is so many metres from it, and by chance (0 to 1). */
export function restAfter(heard: number, metres: number, chance: number): number {
  const P = PIPING;
  const rest = P.rests[0] + (P.rests[1] - P.rests[0]) * clamp((metres - P.near) / (P.far - P.near));
  return rest * Math.min(P.most, 1 + P.wearies * Math.max(0, heard - 1)) * (1 + P.odd * (2 * chance - 1));
}

/** What there is of the three in his fight: seconds since it began, since his last change (below nought: there was none yet), and whether this is the last part. */
export const fluteShare = (since: number, changed: number, last: boolean): number =>
  since < FLUTES.lasts || (changed >= 0 && changed < FLUTES.lasts) ? FLUTES.out : last ? FLUTES.end : FLUTES.under;
