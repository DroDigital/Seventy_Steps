/**
 * How what the two roads give and take is met in the running game (2027-01-02; docs/OUTSIDENESS.md 7.2, 8.2): the measures of each thing that takes its own time or place (the edge of his
 * light, what is put by for him, who waits by a road, who is brought home), and the one line that is said the first time in a life that a gift or a price is felt. How much each of them gives
 * or takes stands in data/outside.ts and data/standing.ts, and nowhere else. Data only.
 */

/** What can be said of them, once each (data/lang/outside/ `felt.<id>`), by the road and the step it belongs to. */
export const FELT = [
  'rest', 'note', // the Claim
  'horse', // the Shadow
  'steady', 'lamp', // the Mark
  'mends', 'beasts', 'dear', 'dose', // the Secret Name
  'unlit', 'force', 'fire', 'silver', // the Transfiguration
  'seen', // Not Unmarked
  'edge', 'lit', 'dread', // A Guard of Light
  'cheap', 'waited', // Well Known
  'coat', 'throat', // In Their Midst
] as const;
export type Felt = (typeof FELT)[number];

/** In what has been told: that a line of it has been said. */
export const feltKey = (id: Felt): string => `felt:${id}`;
/** ...that something was put by for him in a land, and that somebody has waited for him in one. */
export const putByKey = (land: string): string => `putby:${land}`;
export const waitedKey = (land: string): string => `waited:${land}`;

/** When the lines are said: no more than so many in so many minutes of play, so many seconds apart, and never in a fight. */
export const SAID = { most: 2, within: 10, apart: 20 } as const;

/** One low note: how often what is about him is looked over (frames), how far above or below him it may lie (metres), and seconds to the next. */
export const LOW_NOTE = { look: 15, rise: 3.5, apart: 4 } as const;

/** What stops at the edge of his light: how far out that edge is (metres from him), how fast one foot goes back (metres a second), and in which share of the time it stands. */
export const EDGE = { at: 6, back: 0.75, moves: [0.16, 0.66] } as const;

/** A beast that lets him be: metres within which it lifts its head to him. */
export const BEASTS = { looks: 7 } as const;

/** One of his doses is in his coat and not in the case: seconds after the last is gone that he finds it. */
export const COAT = { finds: 1.5 } as const;

/** What silver does to the hand that loads it, as a share of his whole health: it never kills. */
export const SILVER_BURNS = 0.03;

/** Who is brought home: he is not fetched twice running from a height within so many metres of the last. */
export const HOME = { sameHeight: 25 } as const;

/** What is put by for him: rounds in a packet, and seconds on his feet at the sign until he has it in his hand. */
export const PUT_BY = { rounds: 6, takes: 1.6 } as const;

/**
 * Who waits for him by a road at night. He is not to meet them within so many minutes of play of the last, and the land is looked over every so many frames. They stand where the road
 * is so far before him (metres), clear of the signs, the streets, the gates and the courts of horrors, and show a light when he is so near; if he has not come so near and is gone farther than
 * `lets`, they have given it up, and it does not count.
 */
export const WAITS = { apart: 20, look: 90, ahead: [42, 62], cone: 50, shows: 32, lets: 120, clear: { sign: 70, house: 40, court: 45, gate: 60 }, aside: 2.6 } as const;

/** Of which people they are, by land: whoever in the tales would have had his description. In the other lands nobody waits: on the ice and on the stair there is nobody who could. */
export const WAITERS: Readonly<Record<string, readonly string[]>> = __DEMO__
  ? {}
  : {
      arkham: ['cthulhu_cultist', 'cthulhu_cultist', 'cthulhu_cultist'], // "I know too much, and the cult still lives": seamen, as the one who jostled Professor Angell
      dunwich: ['cthulhu_cultist', 'cthulhu_cultist', 'cthulhu_cultist'],
      providence: ['cthulhu_cultist', 'cthulhu_cultist', 'cthulhu_cultist', 'cthulhu_cultist'],
      innsmouth: ['innsmouth_hybrid', 'innsmouth_hybrid', 'innsmouth_hybrid'], // those who tried his door at the Gilman House
      vermont: ['mi_go', 'cthulhu_cultist', 'cthulhu_cultist'], // the road before Akeley's gate, and the men who do their errands
      dreamlands: ['man_of_leng', 'man_of_leng', 'man_of_leng', 'man_of_leng'], // the merchants with the turbans
      rlyeh: ['cthulhu_cultist', 'cthulhu_cultist', 'cthulhu_cultist', 'cthulhu_cultist'],
      kn_yan: ['kn_yan_dweller', 'kn_yan_dweller', 'kn_yan_dweller'],
      yuggoth: ['mi_go', 'mi_go', 'mi_go'],
    };

/** He clears his throat before a blow from behind: seconds before he is heard to again. */
export const THROAT = { apart: 8 } as const;

/** A dog that has heard him: how often it is looked for (frames), how likely then, seconds from one to the next at the least, and metres to its house. */
export const DOGS = { look: 120, chance: 0.14, apart: 70, house: [12, 42] } as const;

/** What is seen of what lies hidden and in wait (the Shadow), and of what is near (the Transfiguration): metres; how lit the ground may be; how often a breath of it goes up, how long it stands and how strong; its colour; and the grey that what is near is seen in without a lamp. */
export const SIGHTS = { reach: 15, dark: 0.35, every: 0.4, lasts: 1.9, faint: 0.3, colour: [0.5, 0.66, 0.62], sense: [0.5, 0.56, 0.62] } as const;
