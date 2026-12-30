/**
 * Somebody who stands at a place of interest (2026-12-28, asked: "the characters itself are at the POIs and the quests that lead the players
 * to them are given by either main NPCs or unseen door/window NPCs"; docs/THOSE_WHO_WAIT.md). One file a person in this folder, with all that
 * is theirs: where they stand and at what, who sends the investigator to them and in what words, what they say, what they ask, what they
 * want done and what is carried for it. They are always there, whoever has or has not been sent; nobody can hurt them.
 *
 * They are no `NPCS` (the fifteen at their Elder Signs, and the traders), but they are among the `SPEAKERS`. Data only: the world's plan sets
 * them down (world/placePeople.ts), the simulation keeps them (systems/npcs.ts, npcLife.ts), and their bodies are drawn by render/npcFigures.ts
 * or, for what is not a human being, as a creature's model is.
 */

import type { Asks, Cond, Inquiry } from '../asks/types';
import type { Deed } from '../deedTypes';
import type { Errand } from '../errands';
import type { ActKind } from '../npcActs';
import type { NpcLook, Speaker } from '../npcs';
import type { QuestDef } from '../quests';

/** Where they stand, for as long as its conditions hold: the first of a person's that does. Where none does, they are not there. */
export interface Standing extends Cond {
  poi: string; // the place (data/pois.ts)
  spot: readonly [out: number, left: number]; // metres out of its front, and metres to its left (world/sceneKit.ts)
  face?: number; // radians in the place's own frame, 0 looking out of its front; else toward the way in
  up?: number; // metres over the ground: on a step, a box, a stair
  lamp?: readonly [before: number, right: number, up: number, power: number]; // their act has a lantern of its own (render/personActs/), whose flame is so many metres before them, to their right and over the ground: the land lays its light there, and sets no lantern down (with `light: 'own'` the act lays it there itself, and carries it: render/actorViews.ts)
  works?: number; // what they work at stands before them, a wall, a bench: so many metres from them one can stand again, on its other side
}

/** What is drawn of them. */
export type PlaceBody =
  | { kind: 'person'; look: NpcLook; figure?: string; later?: readonly (readonly [standing: number, figure: string])[] } // on the people's own rig (docs/FIGURE_MODELS.md); `figure`: another's body; `later`: the one they have from a standing on (what became of her)
  | { kind: 'creature'; of: string; scale?: number } // a creature's model (its roster id), which stands here and speaks, and is no foe
  | { kind: 'light'; hue: string } // no body at all: a light in the air
  | { kind: 'none' }; // heard, and not seen

/** Said when its conditions hold: the first of its kind that does. */
export interface Said extends Cond {
  lines: readonly string[];
}

/**
 * Who sends the investigator to them, and in what words. All of it stands in that person's own list (systems/answers.ts): the investigator asks,
 * and they answer. What they have to say of it once it is over is said unasked, the next time one comes by.
 */
export interface Lead {
  by: string; // one of the fifteen (data/npcs.ts), or somebody behind a lit door (data/shutIns.ts)
  asks: readonly Inquiry[]; // while nobody has begun it (with `starts` and `marks`); while it is under way; to one who found them unsent: 'You have seen him, then.'
  after: readonly Said[]; // once, when it is done, by what was decided
}

/**
 * Somebody else who belongs to their picture and has no quest of their own: the bulk that stands behind the headless major, the wife who waits
 * at the station for his note, the kitten beside the old general. With `topics` they can be spoken with, and a quest may send one to them (`talk`,
 * or `lay` with them); without, they only stand there. They are as safe from everything as those they belong to.
 */
export interface Company extends Speaker {
  at: readonly Standing[]; // the first whose conditions hold; where none does, they are not there
  body: PlaceBody;
  act: PlacePerson['act'];
  bulk?: PlacePerson['bulk'];
  hail?: string; // what they are called until they have been spoken with
  light?: PlacePerson['light'];
  mutters?: readonly string[];
  hush?: Cond; // from then on they mutter no more
  design?: VoiceBrief;
}

/** How somebody's voice is made (docs/VOICES.md): none for those who are only seen, or who write. */
export interface VoiceBrief {
  voice: string; // what is asked of the voice's design, in full
  sample: string; // the words it is tried on: theirs, 100 letters at least
}

export interface PlacePerson extends Speaker {
  region: string;
  at: readonly Standing[];
  body: PlaceBody;
  act: {
    kind: ActKind | 'still' | 'own'; // one of the people's acts; none; or one made for them alone, which their sheet describes (docs/those_who_wait/)
    heeds?: true; // leaves off and turns to whoever comes near or speaks
    calm?: true; // goes on with it whatever is fought beside them: the dead, the kept, those in league with it
  };
  bulk?: { radius: number; height: number; aim: number }; // else a man's: .35, 1.8, 1.5
  hail: string; // what they are called until they have been spoken with: 'A figure on the step'
  light?: 'lantern' | 'moon' | 'own' | 'none'; // what they are seen by, where the place itself has no light on them ('own': their body gives it)
  peace?: number; // metres about them in which none of the land's foes is posted (14)
  quietAfter?: Cond; // from then on their place's own guard comes back no more
  quiets?: readonly (Cond & { poi: string })[]; // ...and another place's, which what they decide lets be: the zoogs' council, once there is peace
  placeSays?: readonly (Cond & { line: string })[]; // what is said of their place on coming back to it (else its own `again`: data/pois.ts), once it has changed
  greet?: string; // the prompt's words by them until they have been spoken with, where it is not simply speaking: 'Knock back'
  company?: readonly Company[]; // who else is in their picture
  leads: readonly [Lead, ...Lead[]]; // whoever sends one there: one, or two
  quest: string; // theirs: its id, and
  tale: QuestDef; // ...the quest itself. Its first stage is the word with them, which whoever sends one begins
  things?: Readonly<Record<string, Errand>>; // what is found, carried or set down for it
  deeds?: Readonly<Record<string, Deed>>; // deeds of the Tall Man's path that can only be done here (at most one: data/deeds.ts)
  asks: Asks; // what can be asked of them, and what they ask
  mutters: readonly string[]; // what they say to themselves as one comes near: three at least
  hush?: Cond; // from then on they mutter no more
  design?: VoiceBrief;
}
