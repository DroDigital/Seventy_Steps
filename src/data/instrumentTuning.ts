/**
 * The measures of the HUD's instrument (docs/HUD.md "The mind", "The body"; 2026-12-29): the dial with the eye in it, and the two vessels let into its case. Pixels of a window 720 lines tall, from
 * the upper left corner of the dial (render/instrument draws it, ui/hudCss.ts sets the words beside it).
 */

export const INSTRUMENT = {
  /** The dial: its middle, and from there out: the well the eye lies in, the line of brass about it, the tube of the mind and half its thickness, the brass of the case from its inner edge to its outer one. */
  dial: { x: 46, y: 46, well: 34.4, line: 35.2, tube: 38.9, thick: 2.7, case: [42.5, 46] },
  /** The eyeball's radius, and half the side of the picture it is drawn into: the last eye's feelers reach that far. */
  eye: { radius: 32.2, reach: 48 },
  /** The vessels: where the axis of each lies, where its scale begins, the radius of the glass and of its bore. */
  blood: { y: 27.5, from: 91, glass: 5.9, bore: 4.5 },
  breath: { y: 45, from: 96, glass: 3.8, bore: 2.9, ball: 2.8 },
  /** Room about it on the canvas, for what glows, falls and reaches out. */
  margin: 16,
  below: 104,
  /** It is painted so often while something happens in it, and while nothing does. */
  fps: { lively: 60, calm: 30 },
  /** Canvas pixels to one of the page's, at most. */
  finest: 3,
} as const;

/** How the liquid moves: a blow throws its end `throws` px, it swings so many times a second and comes to rest by `rests` a second; what was lost thins on the glass. */
export const BLOOD = { throws: 7, swings: 3.1, rests: 5.2, thins: 0.85, swell: { runs: 520, whole: 0.1, every: 1.15 } } as const;

/** How the breath moves: what a run took glows on so long; how long it reddens when it is asked for in vain; how many times a second the chest goes in and out, whole and spent. */
export const BREATH = { glows: 0.26, reddens: 0.42, breathes: [0.27, 1.05] } as const;

/** How long the vessels take to slide out of the case, and back into it in the quiet walk; the breath's goes first and the blood's after it. */
export const SLIDES = { out: 0.3, back: 0.95, after: 0.3 } as const;
