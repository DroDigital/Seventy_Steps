/**
 * The measures of the afflictions' gauges on the HUD (docs/AFFLICTION_LOOKS.md §4, "The gauges"; 2027-01-02): a round well of glass in brass with the sign on it, and a glass let into that, both filled by what the affliction is
 * (render/instrument/phials.ts draws them, ui/phialMotion.ts moves what is in them, ui/ailSigns.ts sets them on the page). Pixels of a window 720 lines tall, from the middle of the well.
 */

/** What a gauge is filled with: the five afflictions, and what only a horror lays on him, its gaze and the stone. */
export const PHIAL_MATTERS = ['bleed', 'poison', 'burn', 'frost', 'delirium', 'gaze', 'stone'] as const;
export type PhialMatter = (typeof PHIAL_MATTERS)[number];

export const PHIAL = {
  /** The well, and the brass about it. */
  well: 12.4,
  rim: 15,
  /** Where the glass's scale begins, its radius, and that of its bore: between the blood's and the breath's (data/instrumentTuning.ts), which stay first. */
  from: 15.5,
  glass: 5.5,
  bore: 4.4,
  /** How long the run of an ordinary gauge is (an investigator's levels lengthen it), and how much of that the well and the collar at its end take. */
  long: 190,
  ends: 9,
  /** Room about them on the canvas, for what burns up, hangs down and grows out of them. */
  margin: 22,
  /** More of them than this stand so high that in a small window they reach the line of what he has to do. */
  many: 2,
  /** It is painted so often in the moment one takes hold, and while it only fills or wears off. */
  fps: { lively: 60, calm: 30 },
  /** Canvas pixels to one of the page's, at most. */
  finest: 3,
} as const;

/** How what is in them moves. Seconds, but where it says otherwise. */
export const PHIAL_MOVES = {
  /** A blow's piece comes in by this, and what wears off sinks by it. */
  fills: 0.075,
  /** What it was hangs on the glass so long, before it has dried, gone out or melted. */
  clings: 1.5,
  /** How long the front stands as one that has just been filled. */
  rises: 0.7,
  /** It changes from what gathers to what has hold of him, and back. */
  turns: 0.16,
  lets: 0.45,
  /** How fast it comes into sight and out of it. */
  seen: 0.13,
  /** What takes hold at one blow is to be seen so far from its first frame: that one he must not miss. */
  springs: 0.75,
  /** The heart's strokes a second, by how full it is or how much is left: it slows as the wound runs out. */
  beats: [1.0, 2.2],
  /** With *Reduced motion* it stands at this moment. */
  still: 7.3,
} as const;

/** A gauge that is emptied at a stroke (a dose, a flame, the rain) runs dry in so many milliseconds, and then fades in so many, and those under it close up. */
export const GAUGE_GOES = { drains: 750, fades: 520 } as const;
/** How much of a gauge is to be seen with next to nothing in it, and how full it must be to be seen whole. */
export const GAUGE_FAINT = { from: 0.35, by: 0.3 } as const;

/** The small signs beside a foe's line of life, a horror's name and the companion's instruments (ui/markArt.ts): room about each for what leaves it, the dark round it, and how often they are painted. */
export const MARK = { pad: 7, halo: 1.3, fps: 24 } as const;
