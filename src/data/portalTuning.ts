/**
 * The gates' veils in numbers (2026-12-24; docs/PORTALS.md): how they wake, what they light, and how the picture of the land beyond is laid out
 * (tools/gates/capture_views.mjs takes it, tools/gates/finish_views.py makes the file, render/shaders/portal.ts looks through it). Data only.
 */

export const PORTAL = {
  height: 3.8, // the veil up to the least of the lintels, metres: what its motes and rings are laid out by
  heart: 1.95, // metres over the threshold: its middle, which it opens from
  wake: [2.5, 17] as readonly [number, number], // metres off at which it is wide awake, and at which it begins to stir
  ease: 1.1, // its waking and sleeping, per second
  turn: { asleep: 0.1, awake: 0.16, flare: 1.4 }, // radians a second its arms go round the heart: asleep, so much more wide awake, and so much more for each of a flare
  reach: 90, // drawn this close to the eye
  ahead: 230, // its frame is built this near (render/gateFrameAhead.ts): well before it can be seen
  motes: 14, // a second, drawn in, wide awake
  burst: 70, // motes torn in as they step in, and blown out as they come through
  touch: 3.2, // metres a second that the swell of their touch runs out through the skin
  out: 2.6, // seconds the coming-through blazes
  lantern: 0.85, // how much of the investigator's lantern the land beyond takes, against what they walk on
  air: 9, // specks a second of the far realm's own air, blown out over the threshold, wide awake
  wisps: 3.2, // breaths of its mist a second, spilling over the sill
  /** The light it gives: how strong asleep and wide awake (a street lamp is about 1), how much a flare adds, how far it reaches, and how far out of the pane it hangs, on the side the eye is. */
  light: { asleep: 3, awake: 6, flare: 5, range: 13, out: 2.2, up: 1.7 },
} as const;

/** Whoever goes through, seen in the window (render/stepThrough.ts): metres before the pane from which what reaches past it is seen there, on foot and riding (a horse goes four before its driver); metres at which their lantern begins to light the land beyond; how far about their soles the ground there is dark, on foot and riding (m); and how many frames their picture is kept once nobody is in a gate. */
export const STEP_THROUGH = { reach: { walks: 1.6, rides: 4.6 }, light: 9, dark: { walks: 0.42, rides: 1.3 }, keeps: 600 } as const;

/** How the picture of the land beyond is taken: metres the eye stood behind the veil and over its foot, its field from top to bottom (degrees), its breadth over its height, and how many pixels wide it is kept. */
export const FAR_VIEW = { back: 2.5, up: 1.9, fov: 100, aspect: 1.5, wide: 1152 } as const;

/** How the shape of a gate's opening is kept (render/portalOutline.ts): how far inside it every point of a box about it is, each so many metres, the box so much wider than the opening; from so far outside it (0) to `span` more (1). */
export const FIELD = { cell: 0.05, margin: 0.1, low: 0.5, span: 2.5 } as const;
