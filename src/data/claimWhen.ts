/**
 * When the thing in the night sky comes, and what it leaves (docs/OUTSIDENESS.md 4.2, 4.3; systems/claim.ts): the numbers of both. Data only.
 */

export const CLAIM_WHEN = {
  /** Minutes of the journey: none before the first; from the second the saddle does not put it off any more; from the third it waits for nothing but the next rest or rising in the open. */
  first: 8,
  saddle: 18,
  sure: 25,
  deaths: 3, // ...or this many deaths, whichever comes sooner
  calm: 20, // seconds out of any fight, out of doors and with nobody talking
  risen: 6, // ...and after a rest or a rising, once it is sure
  looks: 30, // frames between two times it is asked whether all that is so...
  each: 3, // ...and between two looks for a place the lens can stand at, one of eight at a time
  waits: 14, // seconds more that the silence lasts for somebody who has walked in among houses while it fell, until he comes out from between them
  hour: 0.72, // of the night: the point has come up, and the false dawn has not (systems/clock.ts)
  runs: 0.2, // the least share of a night that runs by in the silence: the stars are to be seen to go
  hush: [7.5, 12] as const, // seconds the silence lasts, for the least and for the whole of a night
  turns: 1.15, // radians a second he turns by to face it: his boots follow (render/playerFooting.ts)
  over: 95, // seconds after which it is over where nobody draws it
} as const;

export const CLAIM_LEAVES = {
  insight: 1, // for either answer
  mind: 20, // what it takes of the mind of whoever stayed to the end: a fifth of a whole one...
  floor: 42, // ...and never past this, which leaves the mind uneasy and no worse (SANITY.bands)
  hour: 0.955, // of the night: what is left of it for whoever stayed
} as const;
