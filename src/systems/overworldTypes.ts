/** The open world's state (spec §3D), kept in the Game (components.ts); absent in the arena. Pure. */

import type { Entity } from '../core/ecs';
import type { BreakState } from './breakables';
import type { Claiming } from './claim';
import type { Singing } from './claimSung';
import type { Explored } from './exploration';
import type { Influence } from './influenceState';
import type { RoadsKept } from './roadsKept';
import type { Stirring } from './stirClock';
import type { Tally } from './tally';
import type { Weather } from './weather';

/** Open-world state (spec §3D); absent in the arena. */
export interface Overworld {
  sign: string; // the Elder Sign last rested at: the respawn point
  discovered: Set<string>; // Elder Signs found: fast-travel destinations
  slain: Set<string>; // spawn ids of bosses and optional bosses, gone for good
  killed: Set<string>; // spawn ids of foes killed since the last rest or death
  posts: Map<string, { x: number; z: number }>; // where each of those stood at its post (a rest does not bring back those within WORLD.signClear of where it is taken)
  wounds: Map<string, number>; // spawn id → health fraction of a wounded foe let go: it comes back so, until a rest or death
  read: Set<string>; // tomes read
  named: number; // times Hastur's name has appeared (signatures/hastur.ts)
  called: Set<string>; // bosses called into the world: until then their spawn stays empty
  candles: Set<string>; // the candles lit before the fog of each horror (candles.ts; round 45)
  watched: Set<string>; // horrors whose arrival has been shown (round 20: the cutscene plays once), and, as `<id>@<phase>`, their changes of phase seen to the end (2026-12-25: they can be skipped from then on)
  ending: string | null; // the ending chosen, once one has been (endings.ts)
  alive: Map<string, Entity>; // spawn id → the creature standing for it
  region: string | null; // where the investigator is
  chunk: number; // the investigator's chunk key
  dirty: boolean; // spawn points need another look
  explored: Explored; // the ground seen, for the map (exploration.ts)
  lookedFrom: number; // the cell the investigator last looked around from
  quests: Map<string, number>; // each quest begun: its open stage, or its stage count once done (quests.ts)
  hunted: Map<string, number>; // how many have fallen of those a quest's open hunt asks, by quest (hunts.ts; 2026-12-27)
  tracked: string | null; // the side quest the minimap and the map lead to, in place of the main line's (lead.ts; quests.ts `track`)
  markers: { x: number; z: number }[]; // the places the investigator marked on the map, a few at most: the minimap points to each (marker.ts; round 60: one, round 68: `MARKER.most`)
  met: Set<string>; // the people talked with (npcs.ts)
  sold: Map<string, number>; // wares bought from merchants, by ware (trade.ts; round 12)
  tally: Tally; // the run's numbers (tally.ts; round 12)
  said: Set<string>; // dungeon rooms that have said their words, and people overheard (`heard:<id>:<n>`), since the last rest or death (roomWords.ts, overheard.ts)
  heardAt: number; // the frame the last line was overheard (overheard.ts; not kept in a save)
  places: Set<string>; // the named places found (places.ts; round 18)
  weather: Weather; // what the sky is doing and how much (weather.ts; round 26; not kept in a save: a load opens on clear skies)
  hurried?: number; // seconds a vigil's place has hurried the night on (vigilCall.ts; round 65; not kept in a save, like the weather)
  breaks: BreakState; // what has been broken in this journey, and what is started (breakables.ts; 2026-12-28)
  claiming?: Claiming; // the thing in the night sky is coming, or is there (claim.ts; 2027-01-02; not kept in a save: broken off, it comes again)
  singing?: Singing; // ...and what is sung in the nights after (claimSung.ts; not kept in a save either)
  stirring?: Stirring; // when what is in his sleeve stirs again, from the Oath on (limbs.ts; 2027-01-02)
  roads?: RoadsKept; // what the gifts and the prices of both roads have to remember (roadsKept.ts; 2027-01-02)
  influence?: Influence; // what the night of that thing has left in his mind: when something of it last came, and what is on its way (influenceState.ts; 2027-01-02)
  told: Set<string>; // what has been told or shown once, and is not again: a rumour of a horror's fall, a wandering sight, a hint of what a second journey changes (round 26)
}
