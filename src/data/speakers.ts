/**
 * Everyone who can be spoken with, whatever is seen of them (2026-12-27): the people at their Elder Signs and the trader at the lamps
 * (npcs.ts), and those shut in behind their doors (shutIns.ts). What only a name, a title or a topic is wanted for is asked here; what needs
 * a figure to stand somewhere is asked of `NPCS`. Data only.
 */

import { NPCS, npcDef, type Speaker } from './npcs';
import { SHUT_INS, shutIn } from './shutIns';

export const speakerDef = (id: string): Speaker | undefined => npcDef(id) ?? shutIn(id);

/** Those a quest may send one to, in the order of the realms: at the signs, then behind the doors. */
export const SPEAKERS: readonly Speaker[] = [...NPCS, ...SHUT_INS];
