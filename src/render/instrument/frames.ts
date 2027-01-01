/**
 * What the HUD's instrument shows in one frame (docs/HUD.md "The mind", "The body"; 2026-12-29). The UI makes it (ui/mindEye.ts, ui/bodyVessels.ts), and whoever draws it reads it: the
 * graphics card (stage.ts), or a plain canvas where there is no second context to be had (ui/plainInstrument.ts). Lengths are the HUD's pixels, shares 0..1, colours 0..1.
 */

import type { EyeFrame } from './eyeBall';

export type Tint = readonly [number, number, number];

/** The mind: the tube about the eye, and the watch glass over it. */
export interface MindFrame {
  full: number;
  /** What it held before what has just been lost. */
  ghost: number;
  colour: Tint;
  /** How the gas burns: 0 evenly, 1 it wavers, 2 it has parted into beads, 3 it gutters. */
  unrest: number;
  /** The glass: 0 whole, 1 cracked, 2 crazed, 3 fallen out. */
  cracks: number;
  /** The heart's stroke at death's door. */
  beat: number;
  /** It is mending by a light. */
  lamp: number;
}

export interface Vessel {
  /** How far it is out of the case. */
  out: number;
  length: number;
  full: number;
  /** What it held before what has just been lost, and how much of that is still to be seen. */
  was: number;
  film: number;
}

export interface BloodFrame extends Vessel {
  /** How far a blow has thrown the liquid's end, and how far that leans. */
  slosh: number;
  tilt: number;
  /** From one etched mark to the next. */
  marks: number;
  /** Where one dose would bring it; 0 while there is none to be had or none to spare. */
  would: number;
  /** A dose works in it. */
  mends: number;
  /** Wounds close in the lantern's light. */
  balm: number;
  /** How near death. */
  low: number;
  /** The heart's swell on its way out from the eye: how far it has come, how strong it is. */
  swell: readonly [number, number];
  /** The Unmoored mind wears the body away. */
  bleeds: number;
}

export interface BreathFrame extends Vessel {
  winded: number;
  /** Where a run may be taken up again. */
  again: number;
  /** What is owed. */
  debt: number;
  /** It was asked for in vain. */
  refused: number;
  /** How far the mist in it has gone with its end; and whether the chest is full just now (1) or empty (-1). */
  flow: number;
  tide: number;
}

export interface InstrumentFrame {
  /** Seconds; it stands still with Reduced motion. */
  time: number;
  /** None: a plate with the companion's number lies where the eye does. */
  eye: EyeFrame | null;
  mind: MindFrame;
  blood: BloodFrame;
  breath: BreathFrame;
}
