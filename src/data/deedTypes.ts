import type { LostHow } from './careFolk/types';

/** What a deed of the Tall Man's path is (2026-12-28; data/deeds.ts, and data/placePeople/ for those done with somebody who waits at a place). Data only. */

export interface Deed {
  weight: number; // data/outside.ts `WEIGHT`
  line: string; // as it stands in the book, in the investigator's own hand: one short sentence, and no excuse
  lines?: Readonly<Record<LostHow, string>>; // one of three stands there instead, by what one did in somebody's last minute: a loss (data/careFolk/; systems/careLedger.ts)
  about?: string; // whom it fell on: somebody who can be spoken with (data/speakers.ts)
  realm?: string; // the land it is done in, where it belongs to one (data/regions.ts)
}
