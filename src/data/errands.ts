/**
 * The things the side quests send one to fetch (2026-12-27, asked for: "retrieval ... tasks"; docs/SIDE_QUESTS.md): each lies at a place of
 * interest of its own from the start of the dream until it is taken up (systems/pois.ts), so nothing found early is ever refused. A thing
 * is a figure of its own (render/errandFigures.ts), and is asked for by a quest of questsShutIns.ts. Data only.
 */

import { PLACE_THINGS } from './placePeople';

export interface Errand {
  poi: string; // the place it lies at (data/pois.ts); '' where it is not lying anywhere: it is given into one's hand (data/placePeople/)
  name: string; // on the prompt, and as it is taken up
  found: string; // what is seen of it then
}

export const ERRANDS: Readonly<Record<string, Errand>> = {
  ammonia: { poi: 'hub_theatre', name: "The Doctor's Ammonia", found: 'Glass, in a basket of straw. Frost has grown on the outside of it.' },
  counts_paper: { poi: 'hub_rotunda', name: "The Old Count's Paper", found: 'Folded small and sealed in black. Somebody has broken the seal, read it, and closed it again.' },
  field_telephone: { poi: 'arkham_hangmans_hill', name: __DEMO__ ? 'The Field Telephone' : "Carter's Field Telephone", found: 'A box with a crank, and a wire that goes off through the grass. The box is warm.' },
  merwins_lantern: { poi: 'arkham_blasted_well', name: "Merwin's Lantern", found: 'Iron, and it has run like wax. The grass is grey in the shape of it.' },
  jade_amulet: { poi: 'arkham_ghoul_warren', name: 'The Green Jade Amulet', found: 'A winged hound, sitting. A long way off, a dog begins to bark.' },
  signed_leaf: { poi: 'arkham_meadow_hill', name: 'The Leaf from the Black Book', found: "One name on it, in a student's hand. It pulls a little, like a kite." },
  easter_candle: { poi: 'providence_observatory', name: 'The Easter Candle', found: "As long as an arm, and hardly burned. Old Tommaso's hat is beside it." },
  vitriol: { poi: 'providence_pawtuxet', name: 'The Sixth Carboy', found: 'Oil of vitriol, in green glass. The crate has gone black where it leaked.' },
  marshs_canvas: { poi: 'dunwich_round_stones', name: "Marsh's Canvas", found: 'Rolled, with the paint inside. It is heavier than a canvas should be, and it is not quite still.' },
  wilburs_diary: { poi: 'dunwich_covered_bridge', name: "Wilbur's Diary", found: "A ledger, all in cipher, in a hand that was never a child's." },
  marble_head: { poi: 'dream_leng_edge', name: 'The Marble Head', found: 'A young man with his eyes closed. There are Greek letters round the base.' },
  green_idol: { poi: 'dream_wamp_fen', name: 'The Idol of Ib', found: 'Sea-green, and no longer than a hand. It was facing the other way a moment ago.' },
  // --- what is left of whoever was lost out of the investigator's care (docs/IN_YOUR_CARE.md): it lies nowhere until then (data/careFolk/ `lost.at`)
  ...(__DEMO__ ? {} : { zadok_bottle: { poi: '', name: "Zadok's Bottle", found: 'Brown glass, and full to the stopper. He had been keeping it for when he woke.' } }),
  ...PLACE_THINGS, // and what is found, carried or set down for those who wait at the places (2026-12-28)
};

/** The thing that lies at a place of interest, or undefined. */
export const errandAt = (poi: string): string | undefined => (poi ? Object.keys(ERRANDS).find((id) => ERRANDS[id]!.poi === poi) : undefined);

/** What a thing taken up is kept as among what has been taken (the overworld's `read`), so that it is saved with the rest. */
export const errandName = (id: string): string => `Errand: ${id}`;
