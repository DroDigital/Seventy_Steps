/**
 * Quests (playtest round 1): what the people met in the dream ask of the investigator. The main
 * line runs from Peaslee on the university grounds to Gilman in Arkham, down the Sleeper's stair to
 * Kuranes, and on to the Gate; the others are favours along the way. Each stage has one goal and
 * the journal's line for it; finishing the last pays the reward. 2026-12-27 (asked for: "a diverse range of side quests (e.g., retrieval
 * and elimination tasks)" and "sequential side quests for optional bosses"): hunts and things to fetch, and the chains of
 * questsShutIns.ts, each link of which names the next (`next`). Data only.
 */

import type { Cond } from './asks/types';
import type { CareId } from './careFolk/types';
import type { EndingId } from './endings';

export type Goal =
  | { kind: 'talk'; npc: string } // speak with them
  | { kind: 'give'; npc: string; item: 'laudanum' } // speak with them holding it: they take one
  | { kind: 'slay'; boss: string } // a boss slain for good (its roster id)
  | { kind: 'reach'; sign: string } // an Elder Sign found
  | { kind: 'read'; doc: string } // a tome or note read (data/documents.ts), wherever it lies
  | { kind: 'step'; boss: string; i: number } // an act of a horror's discovery done (data/discoveries.ts; systems/discovery.ts): a vigil kept, a gift laid, a rite lit
  | { kind: 'seals'; count: number } // this many of the waking world's seals broken (systems/seals.ts)
  | { kind: 'hunt'; kinds: readonly string[]; n: number; region: string } // so many of these creatures put down since it was asked, wherever they are met (systems/hunts.ts); the map leads to the nearest of them, in `region` when none is about
  | { kind: 'fetch'; thing: string } // a thing found and taken up where it was lost (data/errands.ts)
  | { kind: 'answer'; npc: string; question: string } // an answer given to something they ask (data/asks/types.ts): whichever it is, and it is remembered
  | { kind: 'visit'; spots: readonly Spot[]; ordered?: true } // each of these stood at: in this order, or in any
  | { kind: 'lay'; thing: string; at: readonly LaySpot[] } // a thing one carries set down at one of these: whichever it is, and it is remembered
  | { kind: 'road'; id: EndingId; place?: string } // a road to an ending has all it wants (systems/roads.ts, which begins, keeps and closes the two quests that have it). `place`: where the nearest of it is, for the tracker's line, as the lead has it (systems/roadLead.ts)
  | { kind: 'care'; who: CareId } // somebody in the investigator's care brought through (data/careFolk/; docs/IN_YOUR_CARE.md): met as well where they were lost, or given up. Only whoever was brought through is paid for; the line in the journal goes by how it ended
  | { kind: 'ending' }; // the dream brought to one of its endings (systems/endings.ts): had at the Court, or from the Guide, by whoever has what it wants

/** Somewhere a quest sends one to stand: a spot of a place of interest. Nothing there can be failed, and what is left half done waits. */
export interface Spot {
  id: string; // within the quest
  poi: string; // the place (data/pois.ts)
  spot: readonly [out: number, left: number]; // metres out of its front, and metres to its left (world/sceneKit.ts)
  up?: number; // metres over the ground
  press?: string; // the prompt's words, where something is done there; without them it is enough to stand there
  hold?: number; // seconds of standing there, which add up
  seen?: string; // what the investigator sees then, in his own words: written, never spoken
}

/**
 * Where a thing can be set down, for as long as its conditions hold (one place may stand here twice, with other words for another state of the
 * world): at a spot of a place of interest; under the front door of a house in a town (the nearest to a point of its realm's plan, as those
 * shut in have theirs: data/shutIns.ts); or with somebody, as a held line of the list below what they say (data/asks/types.ts).
 */
export type LaySpot = Cond & { id: string; deed?: string; good?: number } & // (`good`: it is the good one of the places, beside one that is a deed: data/outside.ts `GOOD`)
   (LayAtSpot | LayAtDoor | LayWith);
export interface LayAtSpot {
  kind: 'spot';
  poi: string;
  spot: readonly [out: number, left: number];
  up?: number;
  press: string; // the prompt's words
  seen?: string; // what is seen then, in the investigator's own words
}
export interface LayAtDoor {
  kind: 'door';
  region: string;
  at: readonly [number, number]; // metres from the south-west corner of the realm
  civic?: string; // or the door of one of a town's named buildings (data/townPlans.ts)
  name: string; // whose house it is, for the prompt and the map
  press: string;
  seen?: string;
  lights?: true; // its window, dark until then, is lit from now on
}
export interface LayWith {
  kind: 'with';
  npc: string;
  say: string; // the investigator's words
  then: readonly string[]; // and theirs
}

/** What someone gives for a favour: Echoes, insight, a Silver Vial, star-stones, a weapon (round 12), silver rounds (2026-12-27; systems/quests.ts `give`). */
export interface QuestGift {
  echoes?: number;
  insight?: number;
  vial?: boolean;
  stones?: number;
  weapon?: WeaponId;
  silver?: number;
}

export interface QuestStage {
  goal: Goal;
  note: string; // the journal's line while it is open
  instead?: readonly (Cond & { note: string })[]; // or, while one of these holds, the first that does: what `note` says is not so for whoever told somebody that there is nothing to wait for
  gift?: QuestGift; // what closing this stage by its own goal gives (a stage the world passed over gives nothing, but the pay for a thing already fetched or a hunt already done)
  waits?: true; // never passed over, whatever is met after it: it closes by its own goal and no other (2026-12-28: the knock at a lit door, and the first of two horrors)
  optional?: boolean; // may be gone past: its goal closes this stage alone, and never the stages before it (2026-12-08: the Crawling Chaos's)
}

export interface QuestDef {
  title: string;
  main?: boolean; // the main line
  after?: string; // begins only once this one is done
  auto?: boolean; // begins by itself once `after` is done (no one need ask it)
  lenient?: boolean | 'last'; // a later goal closes earlier stages; 'last' only permits this for the final goal (a horror already slain)
  next?: string; // the next link of a chain (2026-12-27): begun as this one is done, or the first after it that is neither done nor has its horror down already (one under way is not passed over); whoever followed this one is led on to the first of the chain that stands open
  stages: readonly QuestStage[];
  done: string; // the journal's line once it is done
  lostDone?: string; // ...where whoever was in the investigator's care was lost (every quest with a goal `care` has it): what he came back with, and no word of failing
  gaveDone?: string; // ...or was given up
  reward: QuestGift;
}

import { discoveryQuests } from './discoveriesQuests';
import { PLACE_QUESTS } from './placePeople';
import { CARE_QUESTS } from './questsCare';
import { SHUT_IN_QUESTS } from './questsShutIns';
import { SEALS } from './tuning';
import type { WeaponId } from './weapons';

const HAND: Readonly<Record<string, QuestDef>> = {
  borrowed_reins: {
    title: 'The Borrowed Reins',
    auto: true,
    stages: [
      { goal: { kind: 'talk', npc: 'peaslee' }, note: 'Speak with Wingate Peaslee on the Miskatonic Quad. A chariot from the university stables is waiting to be borrowed.' },
      { goal: { kind: 'reach', sign: 'hub_dream' }, note: 'Find the Sleeper’s Sign, north-east across the university grounds. The reins of the chariot wait there; no horror need fall, and nothing is owed.' },
    ],
    done: 'The borrowed reins answer my call on dry open ground. The chariot is mine. A motor car may also be chosen at an Elder Sign; it is no faster.',
    reward: {},
  },
  sleepers: {
    title: 'The Sleepers',
    main: true,
    stages: [{ goal: { kind: 'talk', npc: 'gilman' }, note: 'Peaslee says Walter Gilman, the second sleeper, is in Arkham, east of the university. Find him. On the way, knock where a lamp burns beside a door: somebody is awake behind it.' }],
    done: 'Found Gilman on the streets of Arkham. The tall man visited him too, the night before he slept.',
    reward: { echoes: 300 },
  },
  witch_house: {
    title: 'The Witch House',
    main: true,
    after: 'sleepers',
    lenient: true, // Keziah may be met without the clues; the quest is done when she falls
    stages: [
      { goal: { kind: 'read', doc: "Officer Riley's Report" }, note: "Gilman says the police went into the Witch House on the third of October. Officer Riley's report is lying somewhere in Arkham. Read what he found before going in." },
      { goal: { kind: 'talk', npc: 'gilman' }, note: 'Riley found a hole in the attic wall and small footprints with fingers. Tell Gilman what Riley saw. He knows what it means.', gift: { insight: 1 } },
      { goal: { kind: 'reach', sign: 'arkham_witch' }, note: 'Gilman has shown you how to look at a corner until it gives. Climb the Witch House to the stair landing, where an Elder Sign stands, and rest there before the attic.' },
      { goal: { kind: 'read', doc: "Keziah's Formulae" }, note: 'Her formulae are in a closet off the landing that only a mind that has learned to look can see (it wants 1 insight). Read them: Gilman says they tell what she is doing, and when. If the insight is spent, go on: the garret does not wait for them.' },
      { goal: { kind: 'slay', boss: 'keziah_mason' }, note: 'Keziah Mason is in the garret above the landing, with the rat thing with the little hands. Gilman cannot think straight while she is there.' },
    ],
    done: 'Keziah Mason is gone from the Witch House.',
    reward: { echoes: 1200, insight: 1 },
  },
  descent: {
    title: 'The Stair',
    main: true,
    after: 'witch_house',
    auto: true, // the stair opens as Keziah falls (round 12)
    stages: [{ goal: { kind: 'talk', npc: 'kuranes' }, note: "Find a dreamer called Kuranes: down the stair from the Sleeper's Sign on the university grounds, and on through the Gate of Deeper Slumber." }], // round 17: read well on either side of the stair
    done: 'Kuranes told me what the key opens.',
    reward: { echoes: 500 },
  },
  kadath: {
    title: 'The Gate',
    main: true,
    stages: [
      { goal: { kind: 'seals', count: SEALS.kadath }, note: "Kadath's door is sealed by the great horrors of the waking world. Kuranes says four must fall before it opens; Keziah Mason was one." },
      { goal: { kind: 'reach', sign: 'beyond_threshold' }, note: "Kadath's door stands open. The Great Ones hold the hall beyond it, and the Ultimate Gate will not open while they hold you. Put them down, and pass through to the Threshold of the Silver Key." },
    ],
    done: 'I have reached the Threshold. There is more than one way out from here, and none of them is had for the asking.',
    reward: { insight: 2 },
  },
  zadok: {
    title: 'A Drink for Zadok',
    stages: [{ goal: { kind: 'give', npc: 'zadok', item: 'laudanum' }, note: 'Zadok Allen, in Innsmouth Square, will talk for a swallow of Laudanum.' }],
    done: 'Zadok told me about Devil Reef and the Marshes, and gave me a Silver Vial.',
    reward: { vial: true },
  },
  akeley: {
    title: "Akeley's Chair",
    stages: [{ goal: { kind: 'slay', boss: 'whisperer' }, note: "Something sits in Henry Akeley's chair at the farmhouse up the road in Vermont. Wilmarth does not think it is Akeley." }],
    done: 'The thing in the chair is finished. Wilmarth gave me Akeley\'s notes.',
    reward: { insight: 2, echoes: 6500 },
  },
  curwen: {
    title: 'The Curwen Business',
    stages: [{ goal: { kind: 'slay', boss: 'joseph_curwen' }, note: 'Joseph Curwen is back, in the catacombs under Pawtuxet in Providence. Dr. Willett asks me to finish what he started.' }],
    done: "Curwen is dust again. Willett gave me the formula he used.",
    reward: { insight: 2, echoes: 5500 },
  },
  dunwich: {
    title: 'Sentinel Hill',
    stages: [{ goal: { kind: 'slay', boss: 'dunwich_horror' }, note: 'Something nobody can see walks the hills around Dunwich at night. Curtis Whateley asks me to finish it.' }],
    done: 'The whippoorwills around Dunwich have gone quiet.',
    reward: { echoes: 7000 },
  },
  elder_city: {
    title: 'The City Past the Ridge',
    stages: [{ goal: { kind: 'slay', boss: 'shoggoth' }, note: "One of the Elder Things' servants still lives in their city past the ridge. Professor Dyer warns me not to let it get between me and the way out." }],
    done: 'The servant in the Elder city is dead. Dyer gave me his drawings of the murals.',
    reward: { insight: 2, echoes: 7000 },
  },
  // The far realms' favours (round 12: npcsFar.ts).
  archives: {
    title: 'In His Own Hand',
    stages: [
      { goal: { kind: 'reach', sign: 'pnakotus_archives' }, note: "Nathaniel Peaslee says an account in his own hand lies in the Archives of the Great Race, under the desert. Find the Archive Reading Hall." },
      { goal: { kind: 'slay', boss: 'flying_polyp' }, note: 'The polyps the Great Race walled in below the archives are loose. Nathaniel asks me to put down the swarm that leads them, in the vault below.' },
    ],
    done: 'The whistling below the archives has stopped. Nathaniel Peaslee remembers a little more of what he was.',
    reward: { stones: 1, insight: 2, echoes: 7000 },
  },
  zamacona: {
    title: "The Toad of N'kai",
    stages: [{ goal: { kind: 'slay', boss: 'tsathoggua' }, note: "Zamacona says Tsathoggua sleeps in black N'kai, below Tsath, and while it sleeps nothing in K'n-yan can leave. The way is past the temple stair." }],
    done: "Tsathoggua is still. Zamacona gave me his espada; he says he cannot lift it here.",
    reward: { weapon: 'rapier', echoes: 7000 },
  },
  alert: {
    title: 'Where Johansen Stood',
    stages: [{ goal: { kind: 'slay', boss: 'cthulhu' }, note: "Johansen says the Alert still lies at R'lyeh's edge. Wound Cthulhu until the ship comes. Take her helm and put her bows into it, or finish it with your weapons." }],
    done: "The Alert rammed Cthulhu in Johansen's time. R'lyeh has gone down again, and Cthulhu with it. Johansen gave me the stones that came up with the island.",
    reward: { stones: 2, insight: 1, echoes: 8000 },
  },
  cylinders: {
    title: 'The Cylinders',
    stages: [
      { goal: { kind: 'reach', sign: 'yuggoth_cities' }, note: "Akeley says the Outer Ones keep brains in metal cylinders in their Fungoid Cities, his among them. Find the cities, south-west of the landing." },
      { goal: { kind: 'slay', boss: 'rhan_tegoth' }, note: 'The Outer Ones feed Rhan-Tegoth in the hall of cylinders. Akeley says none will open while it lives.' },
    ],
    done: "Rhan-Tegoth is dead in the hall of cylinders, and they are opening. Akeley gave me a vial and the Outer Ones' stones.",
    reward: { vial: true, stones: 1, echoes: 7000 },
  },
  silver_key: {
    title: 'The Gate and the Key',
    main: true, // round 70: the line did not end at the Threshold, but at one of the three endings, and the tracker fell silent there
    after: 'kadath',
    lenient: true, // the dream may end before every horror has fallen ('Umr offers the Gate itself): an ending closes what is left, the Crawling Chaos's stage among it
    stages: [
      { goal: { kind: 'slay', boss: 'umr_at_tawil' }, note: "'Umr at-Tawil, the Guide, keeps the last gate in the Ultimate Void, across the span north of the First Gate. When his strength fails he stops, and can be spoken with. He goes through the Gate with whoever can show him nine turnings of the key. For anyone else he stands aside, and the way goes on to Yog-Sothoth and the Court." },
      { goal: { kind: 'slay', boss: 'yog_sothoth' }, note: "Randolph Carter says Yog-Sothoth is the gate and the key and the guardian, and while it holds, the tall man's way stays open. It waits in the Gate of Spheres, past 'Umr at-Tawil and four dimensions of the Outer Dark: take the storm gate on the Last Shore." },
      { goal: { kind: 'slay', boss: 'azathoth' }, note: 'Azathoth waits in its Court at the centre of all, past the Gate of Spheres, blind, and answers every shot and every sprint. Its blows are aimed at no one but fall over the whole court, in rings, beats and boils: read each by where it will fall and when, and strike it at the flank between them until the piping fades.' },
      { goal: { kind: 'slay', boss: 'nyarlathotep' }, optional: true, note: "The piping has faded, and the silver key hangs before the Elder Sign in Azathoth's Court. The Crawling Chaos keeps a hall of his own west of Azathoth's arena, and its doors open to whoever comes. Put him down, or leave him his hall: the dream may be ended without him." }, // (2026-12-08: the hall the Kadath line pointed at; an ending closes this stage, so he is led to, not required, and his own fall closes no stage before his)
      { goal: { kind: 'ending' }, note: "The piping has faded. The silver key hangs before the Elder Sign in Azathoth's Court, and the tall man waits aside. Neither is had for the asking: Ways Out, in the journal, says what is wanting for each." },
    ],
    done: 'The dream is ended, and the choice was my own.',
    reward: { stones: 2, insight: 3 },
  },
  // --- the two that carry a road to an ending (2026-12-28; docs/OUTSIDENESS.md 9.5): begun by either answer to what Kuranes asks, or by themselves
  // once Kadath is behind one (systems/roads.ts), without a card, and written on the page Ways Out and nowhere else in the journal
  somebody_to_wake_for: {
    title: 'Somebody to Wake For',
    stages: [{ goal: { kind: 'road', id: 'seal' }, note: 'Kuranes had nobody left who would have noticed. Seven who would notice, if I did not wake; and the words Dr. Willett used on Curwen, for the Gate.' }],
    done: 'There are seven who would notice, and I have the words.',
    reward: {},
  },
  ninth_turning: {
    title: 'The Ninth Turning',
    stages: [{ goal: { kind: 'road', id: 'silver_key' }, note: "A silver key is turned nine times, and nobody has the whole of it. Whoever has been near a gate knows a piece. The last piece is Randolph Carter's." }],
    done: 'I know how it is turned, all nine times. It is the Guide who has to see it.',
    reward: {},
  },
};

/** The quests of the story, the favours of the people shut in (questsShutIns.ts), and the discovery of every open horror (round 63: data/discoveriesQuests.ts). */
export const QUESTS: Readonly<Record<string, QuestDef>> = { ...HAND, ...SHUT_IN_QUESTS, ...CARE_QUESTS, ...PLACE_QUESTS, ...discoveryQuests() };
