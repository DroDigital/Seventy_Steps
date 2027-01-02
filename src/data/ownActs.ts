/**
 * What the simulation has to know of the acts made for one person alone (`act: { kind: 'own' }`, data/placePeople/types.ts; their motion is in
 * render/personActs/): whether they come round to somebody who speaks with them, for each of their standings in turn. One who is not here goes
 * on as they are, whoever speaks. Data only; systems/npcLife.ts turns them.
 */

export interface ComesRound {
  comes: number; // radians a second they come round to one who speaks with them (0: they do not)
  stays: number; // seconds they go on facing that way once the talk is over
}

const TURNS_ITSELF: ComesRound = { comes: 0, stays: 0 }; // what turns of them the act turns, foot by foot

export const OWN_ACTS: Readonly<Record<string, readonly ComesRound[]>> = {
  alice: [TURNS_ITSELF, TURNS_ITSELF, TURNS_ITSELF, TURNS_ITSELF],
  clapham_lee: [TURNS_ITSELF, TURNS_ITSELF, TURNS_ITSELF, TURNS_ITSELF, TURNS_ITSELF, TURNS_ITSELF, TURNS_ITSELF, TURNS_ITSELF],
  ed: [{ comes: 1.7, stays: 1.6 }, { comes: 0, stays: 0 }], // it turns from the door, and slowly, for the coat is heavy and it is not its own; once it sits, it is still
  iwanicki: [TURNS_ITSELF, TURNS_ITSELF, TURNS_ITSELF, TURNS_ITSELF],
  lavinia: [TURNS_ITSELF, TURNS_ITSELF, TURNS_ITSELF, TURNS_ITSELF],
  majors_man: [TURNS_ITSELF, TURNS_ITSELF, TURNS_ITSELF],
  surveyor: [TURNS_ITSELF],
  tall_man: [TURNS_ITSELF],
};
