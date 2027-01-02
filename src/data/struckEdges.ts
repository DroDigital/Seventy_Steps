/**
 * What opens the investigator's clothes and his skin, and what only crushes him (docs/IMPACT.md §4), and how the place of a blow is read (render/struckRead.ts). A creature's blow is known by what
 * its own effects are drawn as (data/foeBlows.ts: claws rake, teeth close) and a horror's by the track of its limb (data/horrorFx.ts), but for the moves that say it themselves by their names.
 * Data only.
 */

import { FOE_BLOWS, OWN_BLOWS, type Mark } from './foeBlows';
import { HORROR_FX } from './horrorFx';

/** Marks left by an edge, a point, a claw or a tooth. */
const EDGES: ReadonlySet<Mark> = new Set(['rake', 'jaws', 'crescent', 'dash', 'glint']);
/** A move that says what it is struck with, whatever its creature is. */
const OPENS = /claw|rake|bite|fang|jaw|gnaw|nip|snap|slash|cut|stab|sting|spear|sword|knife|razor|dagger|impale|talon|beak|maul|scythe|sickle/;
const CRUSHES = /slam|stomp|stamp|smash|fist|buffet|ram|shove|crush|club|tail|trunk|foot|hoof|grab|seize|squeeze|toss|charge|butt|wing|roar|wave|body|cane|quake/;
const TRAPS = new Set(['darts', 'spikes', 'blades']);

/** Whether what struck him opens him. `limb`: it was the creature's own limb, not a thing it sent; `trap`: what kind of trap sprang as he was struck. */
export function opensHim(id: string | undefined, move: string | null, limb: boolean, trap?: string): boolean {
  if (id === undefined) return trap !== undefined && TRAPS.has(trap);
  const said = move?.replace(id, '') ?? '';
  if (OPENS.test(said)) return true;
  if (CRUSHES.test(said)) return false;
  const own = move ? OWN_BLOWS[id]?.[move] ?? FOE_BLOWS[id] : FOE_BLOWS[id];
  if (own) return EDGES.has(own.mark);
  const track = HORROR_FX[id]?.track;
  return limb && (track === 'claws' || track === 'blade');
}

export const STRUCK_READ = {
  whole: 0.42, // the share of all his health that a blow of full weight takes (BOSS.blowMost lets none take more than 0.48)
  before: 5, // frames before a blow may land from which the limb that strikes it is followed
  moving: 0.6, // m/s under which a limb is not going anywhere
  near: 0.75, // metres from his skin within which the limb, as it is drawn, is what struck him; else its sweep as the fight has it is
  along: [0, 0.12, 0.25, 0.4], // where along the limb from its tip it may have met him
  tip: 0.35, // metres a place at its root counts as further off than its tip
  into: 0.7, // the way it goes: into him, from where the attacker stands...
  goes: 0.8, // ...and the way the limb is drawn to go...
  across: 0.75, // ...or the fight has it swept
  shoulder: 0.72, // of an attacker's height: where its blow comes from
  fall: 0.7,
  girth: [0.05, 0.22, 0.2], // metres broad at the least and the most, and by its hit's radius
  bolt: 1.7, // metres from his middle within which a bolt of the attacker's is the one that struck him
  wave: { ring: 0.24, ridge: 0.4, water: 0.95 }, // metres over the ground that it meets him
  trap: 90, // frames a trap that has sprung may still strike
  dart: 1.12, // metres high a dart flies
} as const;
