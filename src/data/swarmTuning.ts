/**
 * How a swarm's members move inside the simulation's one body (docs/CREATURE_MODELS.md, "The formats": `members`;
 * render/models/modelSwarm.ts). Picture only: nothing here moves the swarm, wounds it or is read by the simulation. Metres and seconds.
 */

export const SWARM = {
  size: 1.3, // each member drawn this much larger than its model was built: the tale's "gigantic rats", and a swarm that reads at 25 m
  follow: 5, // how hard a member pulls toward its place in the swarm, 1/s
  most: 2.2, // how much faster than the swarm itself a member may go, m/s
  ease: 9, // how fast a member's speed comes round to what it wants, 1/s
  apart: 0.17, // members on the ground keep this far apart, centre to centre
  wander: [0.05, 0.6] as const, // how far a member strays about its place, and how fast, while the swarm stands
  stretch: 3, // m/s at which a moving swarm is strung out along its way, flat on the ground (the heap ridden down)
  heap: 0.15, // how high a member rides on the others' backs (2026-12-04: one rides two deep, so the standing swarm mounds as the frames' heap)
  turn: 7, // how fast a member comes round, rad/s
  facing: 0.25, // m/s over which it faces the way it goes; under, the swarm's way and its own
  leads: 3, // the members that bite in a blow, the nearest the front first
  stagger: 3, // frames each leader bites after the one before
  surge: [0.25, 0.15, 0.35] as const, // in a blow: how far forward the leaders pour, and the rest, and how much the rest close in from the flanks
  scatter: { reach: 0.32, speed: 1.6, decay: 4 }, // a wound: members this near where it landed are thrown off it at this speed, slowing
  kill: { reach: 0.22, least: 1 }, // the killing blow: the members this near its path die where they stand, and at least this many
  flee: { speed: 3.4, after: [0.18, 0.5] as const, rate: 1.35 }, // the swarm dead: the rest flee outward and fall, each after so long; their death played this much faster
  lantern: { reach: 1.7, push: 0.3 }, // a lit lantern this near (on the ground's plane) parts them: each pushed off it, the nearer the more
  steps: 9, // footfalls a second the swarm lays at most (prints, dust and sound), however many feet come down
  print: 0.028, // a rat's print, metres across
};
