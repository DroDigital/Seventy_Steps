/**
 * 2026-12-15, the drapes hung in the dream kit's doorways as cloth (render/curtainCloth.ts, render/doorViews.ts): each leaf a grid of
 * points pinned along its rod, falling under its own weight, held to its weave by its links, and pushed aside by whatever body goes
 * through it, so that it parts about the body, drags over its shoulders and swings closed again behind. Metres and seconds. Data only.
 */

export const CURTAIN = {
  cols: 9, // points across a leaf
  rows: 13, // and down it
  gap: 0.03, // metres between the two leaves' free edges where they meet in the middle
  hang: 0.1, // metres the rod stands below the lintel
  floor: 0.06, // metres the hem clears the floor
  pleat: 0.06, // metres the folds stand toward and away at the rod
  gather: 0.62, // share of its width an ajar drape's rod is drawn back to (its folds deeper)
  gravity: 9.8,
  damp: 0.97, // share of its speed a point keeps from one step to the next (the cloth's drag in the air: a heavy drape swings back once or twice, not on and on)
  iterations: 8, // passes over the links and the bodies a step
  bend: 0.35, // how stiffly a column keeps straight over two points (0: a rag, 1: a board)
  thick: 0.06, // metres the cloth keeps from a body's surface
  bounce: 0.25, // share of a point's putting out of a body that it keeps as speed
  rests: 0.02, // metres beyond that within which cloth lying against a body still touches it
  stand: 1.75, // metres: a body's height where it says none
  under: 0.1, // metres below a body's feet the cloth still meets it (a hem it steps on)
  friction: 0.12, // share of a body's motion a point it touches is carried along by
  part: 1.5, // how hard a body on the move sweeps what is before it aside, toward the flank it is on (render/curtainCloth.ts push)
  moving: 0.3, // metres a second: slower than this a body only puts the cloth out from itself
  draught: 0.2, // metres a second squared the dungeon's air pushes through the doorway, ebbing
  step: 1 / 60, // seconds a step of the cloth
  most: 4, // steps the most a frame (a slow frame is caught up no further)
  wake: 3.2, // metres from a body's middle to a leaf's within which it is stepped
  rest: 1.5, // seconds a leaf is stepped after it was last touched or moving, then held still
  still: 0.004, // metres a step: slower than this, a leaf is still
};
