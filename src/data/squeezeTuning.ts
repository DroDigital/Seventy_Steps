/**
 * How a body with no bones in it gives to the place it is in (2026-12-22, Phase 17a; systems/squeeze.ts, systems/squeezeLimbs.ts): what
 * it feels about it, how soon it draws in, and how far off the stone it keeps. What each such body can be pressed to is its own
 * (`squeeze` in its entry: data/schema.ts); how its picture is pressed is the picture's (render/models/modelSqueeze.ts).
 */
export const SQUEEZE = {
  stations: 13, // places along its length where the room about it is felt...
  apart: 0.6, // ...metres from one to the next, the middle one over its feet
  far: 4, // metres to either side, before it and behind: what stands further off is nothing to it
  knee: 0.9, // metres above its feet the walls are felt at
  low: 1.2, // what stands no higher than this its arms lie over
  tall: 6, // metres above its feet it feels for what hangs over it
  draw: 1, // its arms come in before they reach a wall: metres of breadth they keep for each metre they are still off it
  bow: 0.9, // and its bag goes down before it reaches a lintel: metres of height for each metre
  eases: 7, // metres a second the room it feels changes by at most: a corner passed does not throw an arm
  skin: 0.14, // metres an arm lies off the stone
  lies: [0.35, 1.1] as const, // metres off the ground: as it strikes, an arm whose end is under the first is still drawn in, and one lifted past the second swings free
  past: 0.6, // radians an arm may be turned past straight on, or straight behind, where that is what clears it
  fan: 1.2, // each pair of trailing arms closes this much further than the pair without it
  bends: [0.5, 0.85] as const, // the share of its turn each of an arm's first joints has taken; the rest have taken the whole
  lean: 0.15, // the share of its breadth past its least that is leant back out of the stone a step
  slows: 0.25, // and how much of that may hold it back from going on
};
