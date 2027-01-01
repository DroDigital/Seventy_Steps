/**
 * The marshland of Dunwich (2027-01-01; docs/FAUNA_REALMS.md). The Dunwich Horror: "there are stretches of marshland that one instinctively dislikes, and indeed almost fears at evening when unseen
 * whippoorwills chatter and the fireflies come out in abnormal profusion to dance to the raucous, creepily insistent rhythms of stridently piping bull-frogs". The land had none: its bull-frogs had
 * nowhere to sit. Water stands now where the land itself would hold it, in the hollows that nothing runs out of (world/marsh.ts), black, still and shallow. Data only.
 */

export interface MarshRule {
  /** Metres the land must rise about a hollow before it would run over, for water to stand there at all... */
  brim: number;
  /** ...how much of that is filled, and the deepest it ever is. */
  filled: number;
  deep: number;
  /** Square metres of water: no less, and no more (the level is let down until it is so). */
  least: number;
  most: number;
  /** Metres its water keeps from a way's edge, from a site's own ground, from a wall, and from where somebody trades, camps or is buried. */
  road: number;
  pad: number;
  wall: number;
  place: number;
  /** Its water's colour, and its foam's. */
  tint: readonly [number, number, number];
  foam: readonly [number, number, number];
  /** How quickly it hides its bed, by the metre: it is a hand deep, and black peat water or the sea under the ice hides it all the same. */
  murk: number;
}

/** What stands in the demo's two realms is none of it (docs/DEMO_BUILD.md). */
export const MARSHES: Readonly<Partial<Record<string, MarshRule>>> = __DEMO__ ? {} : {
  dunwich: { brim: 0.13, filled: 0.86, deep: 0.36, least: 16, most: 170, road: 1.6, pad: 1, wall: 1.2, place: 5, tint: [0.1, 0.105, 0.07], foam: [0.3, 0.32, 0.2], murk: 14 },
  // R'lyeh has come up out of the sea, and what the sea left stands in the hollows of its slabs (Dagon: "putrid with the carcasses of decaying fish" is the plain that rose before it)
  rlyeh: { brim: 0.14, filled: 0.8, deep: 0.3, least: 20, most: 90, road: 1.2, pad: 1, wall: 0.4, place: 4, tint: [0.06, 0.1, 0.095], foam: [0.34, 0.42, 0.38], murk: 5 },
  // the Mountains' ice is cracked through to the sea under it, and in the hollows of it the water stands black and does not freeze: the seals see to that (At the Mountains of Madness: "fat seals")
  mountains: { brim: 0.16, filled: 0.88, deep: 0.5, least: 24, most: 190, road: 3, pad: 2, wall: 1, place: 6, tint: [0.03, 0.055, 0.075], foam: [0.66, 0.75, 0.82], murk: 10 },
  // The Dreamlands' drinking places, under the eaves of its woods (The Dream-Quest of Unknown Kadath: "quaint lumbering buopoths come shyly out of that wood to drink"), and in the dark of them its lit fish ("Some phosphorescent fish"; render/wonders/lakeFish.ts)
  dreamlands: { brim: 0.34, filled: 0.88, deep: 0.5, least: 84, most: 300, road: 2.5, pad: 2, wall: 2, place: 7, tint: [0.075, 0.08, 0.15], foam: [0.45, 0.44, 0.55], murk: 5 },
};

/** How its pools are found and drawn. */
export const MARSH = {
  cell: 2, // metres between the heights a hollow is looked for by
  drawn: 0.6, // metres between the points of the sheet that is its water
  near: 110, // metres from the eye it is drawn within
} as const;
