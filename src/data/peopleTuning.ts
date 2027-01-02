/**
 * The numbers of those who stand at places of interest (docs/THOSE_WHO_WAIT.md; data/placePeople/), and of how anybody met in the world
 * takes a fight close by. Data only.
 */

/** Their place in the world's plan (world/placePeople.ts). */
export const PLACE_PLAN = {
  peace: 14, // metres about them in which none of the land's foes is posted, unless they say otherwise (as before a lit door)
  clear: 0.75, // metres kept free of what grows and lies about, round the spots before them that are walked, looked and spoken over
  before: [1.2, 2.4, 3.4], // those spots, metres from them: where one stands to talk, and where the talk's camera stands behind one's back
  beside: 1.2, // and one at each hand
  feet: 0.6, // metres round their feet out of which small things of the scene itself are taken: they would grow through a shoe
  litter: 1.2, // metres: how broad such a small thing is at most
  lamp: [0.5, 0.7], // metres from them their lamp is set down: toward whoever comes, so that what is seen of them is lit, and to the side of the hand that holds nothing
  look: 6, // metres farther out than they are, on the middle line of the way in: what they look toward if nobody says where they look
  things: { near: 2, far: 4.5, aside: 60 }, // the place's chest, its oil, its keepsake and what somebody sends for: never nearer to them than `near`; within `far` never less than `aside` degrees off the way one comes to them, or it stands in the picture before their faces for as long as they talk
} as const;

/** Them in the running game (systems/placeFolk.ts). */
export const PLACE_FOLK = {
  unseen: 40, // metres within which nobody is set down or taken away where the investigator, or the camera, has them in sight
  eye: 1.6, // metres above the ground the investigator looks from
} as const;

/** Anybody met in the world, when there is a fight close by (systems/npcLife.ts). */
export const WARY = {
  foe: 14, // metres from them within which a foe that is fighting has them leave off
  settle: 2.5, // seconds they go on looking about them once it is over, before they take up what they were at
  turn: 4, // radians a second they come round to it
} as const;

/** What people say to themselves near a place that has just spoken (systems/overheard.ts). */
export const MUTTER = {
  afterPlace: 5, // seconds they are still after the place's own line
} as const;

/** When the body of anybody in the world is built and let go (render/actorViews.ts). At 110 m a person is five pixels high, in mist. */
export const PEOPLE_VIEW = {
  asked: 260, // metres from which their body is asked for
  built: 130, // metres within which they are built
  gone: 170, // metres beyond which they are let go
  haze: { from: 4, to: 12, wide: [1.4, 2.6], gain: [0.8, 1.7] }, // their own lantern's glow, near by and far off (metres between them and the investigator): who kneels in the mist is found by it (2027-01-02: eleven metres off, nobody was there)
  face: 1.6, // metres over the investigator's feet: what somebody who has turned to them looks at
} as const;
