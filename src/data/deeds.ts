/**
 * The deeds of the Tall Man's path (2026-12-28; docs/OUTSIDENESS.md 3.2): each was chosen, with the tongue or the hand, and never happens by
 * accident, by a kill or by a death. One kind stands apart by the author's word (2026-12-29: "you have to make sure the NPC doesn't die,
 * otherwise it contributes to your corruption"): whoever took somebody into his care, by a held answer, and lost them while he was there
 * (docs/IN_YOUR_CARE.md). They are the `lost_` of the seven (data/careFolk/), and nobody else's death is ever one.
 *
 * `line` is what stands in the book of it afterwards, in the investigator's own hand: one short sentence, no excuse. Most are an answer in a talk (data/asks/), some are something done for the tall man (systems/tallMan.ts, bargains.ts).
 * What can only be done with somebody who waits at a place stands in that person's own file (data/placePeople/) and is gathered here.
 *
 * What there is to do now is worked out in systems/offers.ts, and what it all weighs in systems/outsideness.ts. The demo's build keeps those of
 * its two lands (tools/demo/rules/outside.ts), so each stands here as an entry of its own. Data only.
 */

import { CARE_IDS, type CareId } from './careFolk/types';
import type { Deed } from './deedTypes';
import { WEIGHT } from './outside';
import { PLACE_DEEDS } from './placePeople';

export type { Deed } from './deedTypes';

export const DEEDS: Readonly<Record<string, Deed>> = {
  // --- with people: an answer in a talk
  nothing_seen: { weight: WEIGHT.silence, line: 'I said that it was nothing worth their worrying over.' },
  left_gilman: { weight: WEIGHT.wrong, about: 'gilman', realm: 'arkham', line: 'I told Gilman that he should try to sleep, and that I would come back.' },
  cold_doctor: { weight: WEIGHT.wrong, about: 'herrero', realm: 'hub', line: "I set the ammonia down at the doctor's own door." },
  kept_leaf: { weight: WEIGHT.betrayal, about: 'elwood', realm: 'arkham', line: 'I told Elwood that the leaf was not there. I have it.' },
  amulet_kept: { weight: WEIGHT.wrong, about: 'robber', realm: 'arkham', line: 'I told him that the jade was not there. I have it.' },
  a_rat: { weight: WEIGHT.silence, about: 'morgan', realm: 'hub', line: 'I told Dr. Morgan that it was a rat.' },
  candle_kept: { weight: WEIGHT.wrong, about: 'merluzzo', realm: 'providence', line: 'I told the Father that his candle had burnt down. It had not.' },
  no_word_of_it: { weight: WEIGHT.silence, about: 'willett', realm: 'providence', line: 'I told Dr. Willett that Curwen had had nothing to say.' },
  rest_zadok: { weight: WEIGHT.betrayal, about: 'zadok', realm: 'innsmouth', line: 'I told Zadok that I would watch. I did not watch.' },
  quiet_now: { weight: WEIGHT.betrayal, about: 'curtis', realm: 'dunwich', line: 'I said that it was quiet now, and that he could come out.' },
  himself_again: { weight: WEIGHT.betrayal, about: 'derby', realm: 'innsmouth', line: 'I said that I would tell them he was himself again.' },
  proofs_returned: { weight: WEIGHT.wrong, about: 'wilmarth', realm: 'vermont', line: 'I took the proofs up to the house.' },
  kept_back: { weight: WEIGHT.wrong, about: 'dyer', realm: 'mountains', line: 'I told Dyer to keep the photographs back.' },
  report_taken: { weight: WEIGHT.betrayal, about: 'zamacona', realm: 'kn_yan', line: "I gave Zamacona's report to the people he had run from." },
  paper_given: { weight: WEIGHT.betrayal, about: 'johansen', realm: 'rlyeh', line: "I lent Johansen's paper to a civil stranger. There was no copy." },
  george: { weight: WEIGHT.wrong, about: 'akeley', realm: 'yuggoth', line: "I told Akeley's son that his father was well, and that he need not come." },
  the_clerk: { weight: WEIGHT.wrong, about: 'kuranes', realm: 'dreamlands', line: 'I said that the clerk was happy there, and to let him stay.' },
  only_offered: { weight: WEIGHT.silence, about: 'carter', realm: 'beyond', line: 'I told Carter that I was offered only what he was.' },
  // --- with the tall man: his courtesy, one in each land where a horror falls. The line is not what he did, but the one small thing he was told
  // for it: something anybody there could tell him, true whatever has happened. (None at the Court: there he stands beside the throne.)
  courtesy_hub: { weight: WEIGHT.courtesy, realm: 'hub', line: 'I told him that it was Dr. Armitage who sent me.' },
  courtesy_arkham: { weight: WEIGHT.courtesy, realm: 'arkham', line: 'I told him that there is a lamp left on by the Witch House.' },
  courtesy_dunwich: { weight: WEIGHT.courtesy, realm: 'dunwich', line: 'I told him where there is a dog in Dunwich, and that it does not bark much.' },
  courtesy_innsmouth: { weight: WEIGHT.courtesy, realm: 'innsmouth', line: 'I told him which of the boarded houses in Innsmouth have somebody in them.' },
  courtesy_providence: { weight: WEIGHT.courtesy, realm: 'providence', line: 'I told him how many candles they have left on Federal Hill.' },
  courtesy_vermont: { weight: WEIGHT.courtesy, realm: 'vermont', line: "I thanked him, in Mr. Akeley's house." },
  courtesy_mountains: { weight: WEIGHT.courtesy, realm: 'mountains', line: 'I stood there with him for some time. Neither of us said anything.' },
  courtesy_pnakotus: { weight: WEIGHT.courtesy, realm: 'pnakotus', line: 'I told him where the diggers sleep.' },
  courtesy_kn_yan: { weight: WEIGHT.courtesy, realm: 'kn_yan', line: "I told him that there is a man in K'n-yan who wants to go home." },
  courtesy_dreamlands: { weight: WEIGHT.courtesy, realm: 'dreamlands', line: 'I told him which street I think of when I cannot sleep.' },
  courtesy_rlyeh: { weight: WEIGHT.courtesy, realm: 'rlyeh', line: 'I told him that one of the crew had got home.' },
  courtesy_yuggoth: { weight: WEIGHT.courtesy, realm: 'yuggoth', line: 'I told him what I am afraid of.' },
  courtesy_beyond: { weight: WEIGHT.courtesy, realm: 'beyond', line: 'I told him that Carter was tired.' },
  courtesy_cloud_summit: { weight: WEIGHT.courtesy, realm: 'cloud_summit', line: 'I said that I would not mention him to anybody.' },
  courtesy_black_wood: { weight: WEIGHT.courtesy, realm: 'black_wood', line: 'I told him whom I would like to see again.' },
  courtesy_pale_lattice: { weight: WEIGHT.courtesy, realm: 'pale_lattice', line: 'I told him what I had for supper on the night I lay down.' },
  courtesy_piping_dark: { weight: WEIGHT.courtesy, realm: 'piping_dark', line: 'I told him what tune I had in my head.' },
  courtesy_spheres: { weight: WEIGHT.courtesy, realm: 'spheres', line: 'I told him the day on which I was born.' },
  // --- his three errands: the letter; the chalk on a door whose favour is done; the instrument
  at_rest: { weight: WEIGHT.betrayal, about: 'operator', realm: 'arkham', line: 'I put the letter under the door. It is my hand.' },
  instrument: { weight: WEIGHT.betrayal, realm: 'arkham', line: 'I set his instrument on a window-sill in Pickman Street.' },
  // The doors: OUTSIDE.chalks of them count, whichever they are. No house stands here whose words speak of a child, or whose tale has one in it:
  // not Herrero (her boy Esteban), Mazurewicz (it is for the children of those streets that he prays), Ammi Pierce (the boy Merwin), Manton (the
  // door of a hospital, and no man's own), Merluzzo, Whipple's nephew, Malone (whom they went down for in Red Hook), Derby, the widow, Mamie
  // Bishop or Atal.
  chalk_comte: { weight: WEIGHT.chalk, about: 'comte', realm: 'hub', line: "I wiped the sign from the Count's door." },
  chalk_assistant: { weight: WEIGHT.chalk, about: 'assistant', realm: 'hub', line: 'I wiped the sign from the door behind the School of Medicine.' },
  chalk_operator: { weight: WEIGHT.chalk, about: 'operator', realm: 'arkham', line: 'I wiped the sign from the door of the telephone exchange.' },
  chalk_robber: { weight: WEIGHT.chalk, about: 'robber', realm: 'arkham', line: 'I wiped the sign from the door by the old churchyard.' },
  chalk_elwood: { weight: WEIGHT.chalk, about: 'elwood', realm: 'arkham', line: "I wiped the sign from Frank Elwood's door." },
  chalk_czanek: { weight: WEIGHT.chalk, about: 'czanek', realm: 'providence', line: 'I wiped the sign from the door near the water.' },
  chalk_derussy: { weight: WEIGHT.chalk, about: 'derussy', realm: 'dunwich', line: "I wiped the sign from the old gentleman's door, by the stones." },
  chalk_munroe: { weight: WEIGHT.chalk, about: 'munroe', realm: 'vermont', line: 'I wiped the sign from the door of the man who keeps away from his window.' },
  chalk_sculptor: { weight: WEIGHT.chalk, about: 'sculptor', realm: 'dreamlands', line: 'I wiped the sign from the door of the man who must not sleep.' },
  chalk_ilarnek: { weight: WEIGHT.chalk, about: 'ilarnek', realm: 'dreamlands', line: "I wiped the sign from the priest's door at Ilarnek." },
  // --- with the place: the five white stones, and what is laid on them (data/bargains.ts)
  stone_shub_niggurath: { weight: WEIGHT.stone, realm: 'black_wood', line: 'I laid a tenth of all my Echoes on the stone in the Black Wood.' },
  stone_nug: { weight: WEIGHT.stone, realm: 'kn_yan', line: "I laid two doses of the Reagent on the stone in K'n-yan." },
  stone_cthulhu: { weight: WEIGHT.stone, realm: 'rlyeh', line: "I laid four hundred Echoes on the stone in R'lyeh." },
  stone_yog_sothoth: { weight: WEIGHT.stone, realm: 'spheres', line: 'I laid a little of my mind on the stone at the Gate of Spheres.' },
  stone_ancient_ones: { weight: WEIGHT.stone, realm: 'pale_lattice', line: 'I laid my laudanum on the stone in the Pale Lattice.' },
  // --- with somebody in the investigator's care (data/careFolk/; docs/IN_YOUR_CARE.md 3.2): they were lost, and which of the three lines stands
  // there depends on what he did in their last minute; or he gave them up to whoever asked for them so politely (Zadok's stands above). It falls
  // on whoever had sent him, or on the lost one, where nobody had. The one or the other, and never both (systems/outsideness.ts `deed`).
  lost_surveyor: {
    weight: WEIGHT.wrong, about: 'ammi', realm: 'arkham', line: 'I stood by the well and watched the surveyor go grey.',
    lines: { tried: 'I had the surveyor by the arm, and I let go.', away: 'I left the surveyor sitting by the well.', near: 'I stood by the well and watched the surveyor go grey.' },
  },
  lost_ward_father: {
    weight: WEIGHT.wrong, about: 'willett', realm: 'providence', line: 'I watched Mr. Ward feel for a ladder that was not there.',
    lines: { tried: 'I had Mr. Ward by the collar, and it was too late.', away: 'I was somewhere else with the light when Mr. Ward went down.', near: 'I watched Mr. Ward feel for a ladder that was not there.' },
  },
  lost_zadok: {
    weight: WEIGHT.wrong, about: 'zadok', realm: 'innsmouth', line: 'I stood on the wharf and watched them put Zadok in the water.',
    lines: { tried: 'I had Zadok by the wrists, and he went in all the same.', away: 'I was not beside Zadok when they took him to the edge.', near: 'I stood on the wharf and watched them put Zadok in the water.' },
  },
  lost_casey: {
    weight: WEIGHT.wrong, about: 'operator', realm: 'innsmouth', line: 'I kept still while they led Mr. Casey away.',
    lines: { tried: 'I had Mr. Casey by the sleeve, and they walked him out of it.', away: 'I was out of reach when they led Mr. Casey off.', near: 'I kept still while they led Mr. Casey away.' },
  },
  lost_nathaniel: {
    weight: WEIGHT.wrong, about: 'peaslee', realm: 'pnakotus', line: 'I watched Nathaniel Peaslee look at his hand, and said nothing.',
    lines: { tried: "I took Nathaniel Peaslee's hand, and it was not his any more.", away: 'I was not there to give Nathaniel Peaslee his sentence back.', near: 'I watched Nathaniel Peaslee look at his hand, and said nothing.' },
  },
  lost_b67: {
    weight: WEIGHT.wrong, about: 'akeley', realm: 'yuggoth', line: 'I stood by until I could not hear the gentleman in B-67 any more.',
    lines: { tried: 'I was pressing the plugs home when B-67 stopped answering.', away: 'I set the gentleman in B-67 down and left him to them.', near: 'I stood by until I could not hear the gentleman in B-67 any more.' },
  },
  lost_zann: {
    weight: WEIGHT.wrong, about: 'zann', realm: 'piping_dark', line: 'I listened to Erich Zann, and kept my hands to myself.',
    lines: { tried: "I put my hand on Erich Zann's arm, and he played on.", away: 'I was not beside Erich Zann when the wind dropped.', near: 'I listened to Erich Zann, and kept my hands to myself.' },
  },
  gave_ward_father: { weight: WEIGHT.betrayal, about: 'willett', realm: 'providence', line: 'I told Mr. Ward that it was his son down there.' },
  gave_b67: { weight: WEIGHT.betrayal, about: 'akeley', realm: 'yuggoth', line: 'I told them that the gentleman in B-67 was theirs, and he heard me say it.' },
  // --- and the last thing one has, given away at the foot of the throne by whoever has gone the whole way (docs/OUTSIDENESS.md 9.4;
  // systems/steps.ts `readNames`): it weighs nothing and is no shorter way
  names: { weight: 0, line: 'I read him the names, one after another.' },
  // --- with those who wait at the places
  ...PLACE_DEEDS,
};

/** The one that is read aloud at the foot of the throne, of those above. */
export const NAMES = 'names';

/** The tall man's courtesy in a land, the sign on somebody's door, and what is laid on a horror's white stone, by the names they have above. */
export const courtesyDeed = (realm: string): string => `courtesy_${realm}`;
export const chalkDeed = (who: string): string => `chalk_${who}`;
export const stoneDeed = (horror: string): string => `stone_${horror}`;
/** What he sends one to do beside that: the letter, and the instrument (which is carried from Providence, so the demo has not got it). */
export const HIS_ERRANDS: readonly string[] = __DEMO__ ? ['at_rest'] : ['at_rest', 'instrument'];
/** Whether a deed is a sign wiped from a door: OUTSIDE.chalks of them count at most. */
export const isChalk = (id: string): boolean => id.startsWith(chalkDeed(''));

/** The deed of somebody lost out of the investigator's care, and of the three who can be given up instead: only the ones that are there. */
export const lostDeed = (id: CareId): string => `lost_${id}`;
const GIVEN: Partial<Record<CareId, string>> = __DEMO__ ? {} : { ward_father: 'gave_ward_father', zadok: 'rest_zadok', b67: 'gave_b67' };
export const gaveDeed = (id: CareId): string | undefined => GIVEN[id];

/** Whose loss or giving up a deed is, if it is one. */
export function careOfDeed(deed: string): { id: CareId; how: 'lost' | 'gave' } | null {
  for (const id of CARE_IDS) {
    if (deed === lostDeed(id)) return { id, how: 'lost' };
    if (deed === GIVEN[id]) return { id, how: 'gave' };
  }
  return null;
}

/** The deed of a name, or undefined. */
export const deedOf = (id: string): Deed | undefined => DEEDS[id];
