/**
 * Everybody who stands at a place of interest (data/placePeople/), whether they have a quest of their own or only belong to the picture of one
 * who has (`Company`): what is the same for all of them, where they stand, what is drawn of them and what they are at, is asked here by id.
 * Data only.
 */

import { PLACE_PEOPLE, placeCompany, placePerson, type Company, type PlacePerson } from './placePeople';

export type Waiting = PlacePerson | Company;

/** One of them. */
export const waiting = (id: string): Waiting | undefined => placePerson(id) ?? placeCompany(id);

/** All of them with the region they are in, each before the company they keep; `peace`: metres about them no foe of the land is posted in, where their own data says so. */
export const everybody = (people: readonly PlacePerson[] = PLACE_PEOPLE): readonly { who: Waiting; region: string; peace?: number }[] =>
  people.flatMap((p) => [p, ...(p.company ?? [])].map((who) => ({ who, region: p.region, ...(p.peace !== undefined && { peace: p.peace }) })));

/** The region one of them is in. */
export const regionOfWaiting = (id: string): string | undefined => PLACE_PEOPLE.find((p) => p.id === id || p.company?.some((c) => c.id === id))?.region;
