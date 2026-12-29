/**
 * How a body that cannot walk stands in its place (the author, 2026-12-28: "make sure the bosses feet/grounding never slides even when it
 * turns on the spot"). The game has every horror face who it fights, and a thing that is part of a floor, or stands on it with no feet,
 * would go round there as on a turntable. What of it lies there, what comes up out of the earth under it, and how the rest gets round are
 * said here for each such body (`Motion.place`, bosses/), and read twice: by the picture (render/models/life/place.ts) and by what a blade
 * meets (systems/placed.ts), so that it is struck where it is drawn. Lengths are the model's own metres. Data only.
 */

/** What of it is part of the place. */
export interface MotionPlace {
  /** Bones that keep the way they lay when it was set down, whichever way it turns. What hangs from one of them and is not named goes round with the body, over it. */
  lies?: RegExp;
  /** Its struck parts (data/hurt) that are of those bones. */
  lain?: readonly string[];
  heaves?: PlaceHeave;
  stands?: PlaceStand;
  walks?: PlaceWalk;
  grips?: { hands: readonly PlaceGrip[]; hauls: string; knock: string }; // ...the bone of the body that is hauled round between them, and the marker told as one is slapped down
  trails?: PlaceTrail;
}

/** What comes up out of the floor under it: unseen, it comes round as it likes; from the moment it breaks the earth till it has gone down it is where it came up. */
export interface PlaceHeave {
  bone: string;
  part: string; // the struck part it is
  top: number; // how high its top is over its bone: it is out while that is over the floor...
  out: Readonly<Record<string, readonly [from: number, to: number]>>; // ...and, for the simulation, which has no bones, the frames of each blow in which it is
  leans: number; // it goes over on its foot after who has gone aside since, and comes down where he is: so many degrees at the most
}

/** A thing that stands on feet of wood: what throws it rocks it on them, up on two and down again, and never along the floor. */
export interface PlaceStand {
  bone: string; // all of it (its hips, to its rig)
  feet: readonly (readonly [x: number, z: number])[]; // four at the most
  sits: number; // degrees: what would tip it by less than this, it sits through, flat on its feet
  knock?: string; // the marker told as its feet come down again, heard as those of its clips are (data/creatureFoley.ts)
}

/** One with no feet that yet comes round: it is walked, as a heavy wardrobe is, on one lower corner and then on the other (systems/wardrobe.ts). */
export interface PlaceWalk {
  bone: string;
  half: number; // from its middle to the corners it goes on, to either side
  deep: number; // and to its front and its back
  knock: string; // the marker told as it is set down
}

/** A hand that holds to the edge of a hole: it stays where it took hold as the body goes round, and is taken up and set down again further on (render/models/life/grips.ts). */
export interface PlaceGrip {
  limb: readonly string[]; // its shoulder, elbow and wrist
  gives: readonly [behind: number, ahead: number]; // degrees round the hole that it may be from where its clip has it: toward its shoulder, and past where it lies
}

/** A thing it sets down, and steps into or out of: it stands where it was set down till it is gone, however he comes round beside it (render/models/life/setDown.ts). */
export interface MotionSet {
  bone: string;
  door: readonly [inside: number, out: number]; // metres of the model: how far ahead of that bone his hips are while he still stands in it, and as it does; and when he is out of it, and faces who he fights
  far: number; // metres of the model: so much further behind him than his clips have it, when he is there again with it somewhere else: he comes clear of it whichever way he turns as he steps out
  /** The leaf of that door, hinged at its left (or, less than nought, its right): once it stands open it is thrown back by who comes round against it, so many degrees at the most, and it does not swing shut through who stands before it. */
  leaf?: { bone: string; back: number };
}

/** Cloth that hangs over what lies still: it is dragged round after the body, each length of it later than the last, and borne out by the corners it goes over. */
export interface PlaceTrail {
  bones: RegExp; // of each hanging length the first bone, and those after it
  over: string; // the bone of what it hangs over, which lies still
  most: number; // degrees behind
  after: number; // seconds it takes to come after
  within: readonly [low: number, high: number]; // metres: how high up on that the cloth lies...
  clear: number; // ...and how far off it, at the least, as it was made
}
