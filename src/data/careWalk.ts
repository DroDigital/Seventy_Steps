/**
 * How somebody goes with the investigator (2026-12-29; docs/IN_YOUR_CARE.md 2.2; systems/careWalk.ts): in his own footsteps, at a brisk walk, to
 * one side and a little behind his shoulder. The rules of the quests themselves are in data/care.ts. Data only.
 */

export const CARE_WALK = {
  // How fast
  pace: 3.4, // m/s: a brisk walk, up to one who stands and waits...
  hurry: 4.4, // ...and the most they do, beside one who is on his way (he is carried at 4.2): nobody is left behind who does not run, and nobody runs
  catches: 4.9, // ...and once they have fallen behind by...
  behind: 5, // ...so many metres (at a halt, at a door), until they have come up with him
  gather: 5, // m/s²: they get up to it and out of it, never at a jerk
  closes: 1.4, // m/s faster for every metre they are behind their place
  turn: 5.5, // radians a second they come round at as they walk: the way bends, and their feet go where they look
  still: 2.8, // ...and standing
  aside: 1.15, // radians they are turned off their way beyond which they turn where they stand before they go
  // Their place beside him: turned so far from the way he goes, and so many metres off. The first that is free and out of the picture
  places: [
    { turn: 2.1, off: 1.4, cost: 0 }, // over the shoulder: seen without looking
    { turn: 1.65, off: 1.4, cost: 0.3 }, // abreast of him, where the camera looks across his way
    { turn: 2.6, off: 1.8, cost: 0.35 }, // closer in behind him, where the way is narrow
    { turn: Math.PI, off: 2.3, cost: 0.9 }, // behind him, where it is narrower still
  ],
  lead: 0.45, // seconds of his way that they walk ahead of that place, so that they go his way and not at him
  heels: 1.6, // metres behind him that they keep where they can only go in his footsteps
  change: 0.5, // what it takes to change from one side of him to the other
  middle: 0.95, // metres to either side of the middle of the picture that are kept free of them...
  inIt: 1.1, // ...and what it costs a place to lie there
  settled: 1.2, // metres he has to have gone, once they stand, before they stir: nobody follows a man who only turns round
  // Their path
  step: 1, // metres between two of his footsteps that are kept...
  trail: 200, // ...and how many
  past: 40, // ...and how many of his last ones they may be set down on, whether they had come to them or not
  leap: 8, // metres in one step of the simulation that are no step: a journey, a gate
  passes: 0.8, // metres from one of them at which it is behind them
  ahead: 5, // footsteps they look ahead for one they can go straight to
  straight: 7, // metres within which they come straight to their place, if nothing is between
  wide: 0.45, // ...to either side of them: their shoulders, and a hand's breadth, so that they do not graze what they pass
  slim: 0.12, // ...and on his own footsteps, where he has been through with his own shoulders
  sample: 0.5, // metres between two looks at the ground of a straight way
  rise: 0.45, // metres the ground may rise or fall from one of those to the next
  climbs: 1.2, // ...and on his own footsteps, up a bank that he has gone up
  level: 1, // metres that their place beside him may lie above him or below
  sinks: 4, // m/s they come up a step or down one at, so that no kerb is a jerk
  look: 7, // steps of the simulation between two looks at the way
  // Not in the way
  shies: 3.2, // metres before him, as he walks at them, at which they step aside
  berth: 0.95, // metres to either side of his way that they leave free
  near: 0.95, // metres nearer than which they never come to him of their own accord
  touch: 0.85, // metres at which he is walking into them...
  pressed: 18, // ...and the steps of it after which one goes through them
  door: 1.3, // metres to a wall on both hands that make a doorway of it, or as good as one
  back: 6, // footsteps back at the most to where they wait for one who stands in a doorway
  // A fight beside them
  foes: 12, // metres from him at which a foe that hunts him has them keep back
  keep: 8, // metres they stay within of him then
  clear: 4, // ...and no nearer
  // Stuck
  gain: 0.3, // metres in a second that are getting on
  stuck: 1.6, // seconds without, after which they are set down farther on, if nobody can see it
  picture: 1.25, // radians to either side of the way the camera looks beyond which nothing is in the picture, however wide it is
  setDown: 2.6, // metres from him at the least that they are set down
  // Halts
  away: 6, // metres from where one who stays said he would be, beyond which he goes there by himself, out of sight
  reach: 4, // metres from a halt at which they have come to it...
  with: 12, // ...with him no farther from them than this
  sits: 1.5, // seconds they sit there at the least, if he goes straight on...
  sitsAhead: 5, // ...and one who leads, who gets up of himself
  gets: 6, // metres he has gone from it when they get up and come after him
  arrives: 3, // metres from the end of the way that are the end of it
  falls: 3, // times he has fallen on a stretch after which there is a foe the fewer on it
  hears: 45, // metres from them within which a fall is one that they heard
  // One who leads
  leads: 2.4, // m/s
  waits: 11, // metres he may fall behind before they stop for him...
  goesOn: 5.5, // ...and how near he comes before they go on
  // What they say of it
  behindAt: 10, // metres at which one who has run ahead is told that they are coming
  callAgain: 17, // metres within which he has to have come back before they call him back once more
  calls: 3, // times they call on a stretch, and no more
  // The press beside them
  press: 2.4, // metres
  faces: 0.75, // how nearly he has to face them (the cosine)
} as const;
