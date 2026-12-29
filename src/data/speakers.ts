/**
 * Everyone who can be spoken with, whatever is seen of them (2026-12-27): the people at their Elder Signs and the trader at the lamps
 * (npcs.ts), those shut in behind their doors (shutIns.ts), and those who wait at the places of interest (placePeople/; 2026-12-28). What only a name, a title or a topic is wanted for is asked here; what needs
 * a figure to stand somewhere is asked of `NPCS`. Data only.
 */

import { careOther } from './careFolk/others';
import { NPCS, npcDef, type Speaker } from './npcs';
import { PLACE_COMPANY, PLACE_PEOPLE, placeCompany, placePerson } from './placePeople';
import { SHUT_INS, shutIn } from './shutIns';
import { STRANGERS } from './strangers';

export const speakerDef = (id: string): Speaker | undefined => npcDef(id) ?? shutIn(id) ?? placePerson(id) ?? placeCompany(id) ?? STRANGERS[id] ?? careOther(id)?.speaker;

/** Those a quest may send one to (not the strangers: strangers.ts), in the order of the realms: at the signs, then behind the doors, then at the places of interest. */
export const SPEAKERS: readonly Speaker[] = [...NPCS, ...SHUT_INS, ...PLACE_PEOPLE, ...PLACE_COMPANY.filter((c) => c.topics.length)];
