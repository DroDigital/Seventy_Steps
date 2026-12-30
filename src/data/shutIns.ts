/**
 * The people shut in (2026-12-27, asked for: characters "unseen", spoken to "through windows or doors", with no model of their own;
 * docs/SIDE_QUESTS.md). When the sleepers of these towns woke in the dream, those with a door went in and barred it. Each keeps a lamp lit
 * beside the door and has an Elder Sign chalked on the wood, and the window by it is lit behind drawn curtains. They are heard and not seen.
 * They ask a favour (questsShutIns.ts) and pay for it with what they know of the horror behind it. What they say is in
 * speechShutIns.ts and speechShutInsFar.ts. The world finds them the front door of the house nearest `at` (world/shutInPlan.ts). Data only.
 */

import type { Speaker, Topic } from './npcs';
import { SHUT_IN_QUESTS } from './questsShutIns';
import { shown } from './speech';
import { NEAR_THROUGH, type Through } from './speechShutIns';
import { FAR_THROUGH } from './speechShutInsFar';
import { asks, at } from './topics';
import type { HouseStyle } from './townTypes';

/**
 * All there is to be seen of someone shut in, and that hardly (2026-12-27, the author: "you cant see the people in any way only maybe very vaint
 * sillouhettes"): behind drawn curtains with a lamp beyond them, a shape a little dimmer than the cloth, with no edge to it (render/shutPane.ts).
 * How broad it is, how bent, and whether anything stands over the head. No more of them is drawn anywhere.
 */
export interface Dim {
  build?: 'slight' | 'broad';
  stoop?: number; // 0 upright, 1 bent double
  crown?: 'knot' | 'hat';
  away?: true; // keeps from the window: nothing is ever seen there but the light
}

/**
 * The front of their house, by which the journal shows it (render/doorShown.ts) without planning their realm: what it is built of; on which side
 * of the door their window is (1: at the right hand of one who faces it) and how many metres from it; the colour of its wall, and which of its
 * town's doors it has (data/houseLooks.ts). The town's plan decides all of it: tests/shutIns.test.ts holds the two together.
 */
export interface Front {
  of: HouseStyle;
  side: -1 | 1;
  window: number;
  wall: readonly [number, number, number];
  door: number;
}

export interface ShutIn extends Speaker {
  region: string;
  at: readonly [number, number]; // metres from the south-west corner of their realm: the nearest house is theirs
  quest: string;
  front: Front;
  dim: Dim;
}

const THROUGH: Readonly<Record<string, Through>> = { ...NEAR_THROUGH, ...FAR_THROUGH };

/**
 * When each of their lines is said. The quest's first stage is the knock itself, its second the favour, its third the word that it is done,
 * and its fourth, for those who know of one, the horror (a favour that is handed over at the door is done in the same word, so there the
 * horror is the third). A horror down before anyone knocked, whether or not the chain had named their door by then, is paid for on the spot
 * (`already`).
 */
function topicsOf(id: string, quest: string): Topic[] {
  const t = THROUGH[id]!;
  const stages = SHUT_IN_QUESTS[quest]!.stages;
  const say = (lines: readonly string[]): string[] => lines.map(shown);
  const given = stages[1]!.goal.kind === 'give'; // asked for a thing that is carried: it is handed over in the same word
  const last = given ? 2 : 3;
  const horror = stages[last]?.goal;
  const boss = horror?.kind === 'slay' ? horror.boss : undefined;
  const told = say(t.back);
  const past = boss && t.still ? [{ slain: boss, lines: told.slice(0, t.still) }] : []; // the horror fell while the favour was under way: nobody is sent up to it
  return [
    ...(boss && t.already ? asks(quest, say(t.already)).map((topic) => ({ ...topic, slain: boss })) : []),
    ...asks(quest, say(t.ask)),
    ...(given ? [...past.map((topic) => ({ ...topic, when: [at(quest, 1)], has: 'laudanum' as const })), { when: [at(quest, 1)], has: 'laudanum' as const, lines: told }] : []),
    { when: [at(quest, 1)], lines: say(t.wait) },
    ...(given ? [] : [
      ...(t.backSlain ? [{ when: [at(quest, 2)], slain: BEHIND[id]!, lines: say(t.backSlain) }] : []),
      ...past.map((topic) => ({ ...topic, when: [at(quest, 2)] })),
      { when: [at(quest, 2)], lines: told },
    ]),
    ...(boss ? [{ when: [at(quest, last)], lines: t.after ? say(t.after) : told.slice(-1) }] : []),
    { lines: say(t.done) },
  ];
}

/** The horror someone names whose quest does not end with it: another line of the tale has it (Brown Jenkin keeps the garret with Keziah). */
const BEHIND: Readonly<Record<string, string>> = { mazurewicz: 'brown_jenkin' };

type Who = Omit<ShutIn, 'topics'>;

const HUB: readonly Who[] = [
  { id: 'herrero', name: 'Señora Herrero', title: 'Landlady to Dr. Muñoz', region: 'hub', at: [268, 210], quest: 'cold_room', front: { of: 'brick', side: -1, window: 1.86, wall: [1.1, 0.83, 0.68], door: 3 }, dim: { crown: 'knot' } },
  { id: 'comte', name: 'Antoine', title: 'Last of the Comtes', region: 'hub', at: [185, 281], quest: 'thirty_two', front: { of: 'brick', side: -1, window: 2.27, wall: [1.1, 0.83, 0.68], door: 0 }, dim: { build: 'slight' } },
  { id: 'assistant', name: "West's Assistant", title: 'Formerly of Bolton', region: 'hub', at: [180, 222], quest: 'wests_six', front: { of: 'brick', side: -1, window: 2.23, wall: [0.88, 0.78, 0.75], door: 4 }, dim: { build: 'slight' } },
];
const ARKHAM: readonly Who[] = [
  { id: 'operator', name: 'The Night Operator', title: 'Arkham Telephone Exchange', region: 'arkham', at: [450, 277], quest: 'light_on_the_board', front: { of: 'clapboard', side: 1, window: 2.28, wall: [0.81, 0.73, 0.62], door: 3 }, dim: { build: 'slight' } },
  { id: 'mazurewicz', name: 'Joe Mazurewicz', title: 'Loom-Fixer', region: 'arkham', at: [363, 349], quest: 'loom_fixer', front: { of: 'clapboard', side: 1, window: 2.19, wall: [0.84, 0.87, 0.85], door: 4 }, dim: { build: 'broad' } },
  { id: 'ammi', name: 'Ammi Pierce', title: 'Of the Blasted Heath', region: 'arkham', at: [248, 231], quest: 'reservoir', front: { of: 'clapboard', side: -1, window: 2.22, wall: [0.85, 0.87, 0.86], door: 2 }, dim: { build: 'slight', stoop: 0.7 } },
  { id: 'robber', name: "St. John's Friend", title: 'A Collector', region: 'arkham', at: [51, 422], quest: 'jade_hound', front: { of: 'clapboard', side: -1, window: 1.9, wall: [0.73, 0.66, 0.57], door: 3 }, dim: { build: 'slight' } },
  { id: 'manton', name: 'Joel Manton', title: 'Principal of the East High School', region: 'arkham', at: [460, 191], quest: 'ward_two', front: { of: 'brick', side: 1, window: 2.86, wall: [0.9, 0.95, 1.05], door: 0 }, dim: { build: 'broad' } },
  { id: 'elwood', name: 'Frank Elwood', title: 'Student at Miskatonic', region: 'arkham', at: [398, 349], quest: 'black_book', front: { of: 'clapboard', side: -1, window: 2.24, wall: [0.75, 0.68, 0.58], door: 2 }, dim: {} },
];
const PROVIDENCE: readonly Who[] = [
  { id: 'merluzzo', name: 'Father Merluzzo', title: 'Of Spirito Santo Church', region: 'providence', at: [340, 408], quest: 'last_candle', front: { of: 'clapboard', side: 1, window: 2.16, wall: [0.81, 0.85, 0.88], door: 3 }, dim: { build: 'broad', crown: 'hat' } },
  { id: 'czanek', name: 'Joe Czanek', title: 'He Kept the Motor Running', region: 'providence', at: [424, 167], quest: 'third_man', front: { of: 'clapboard', side: -1, window: 2.61, wall: [0.82, 0.88, 0.79], door: 3 }, dim: { build: 'broad', stoop: 0.2 } },
  { id: 'nephew', name: "Dr. Whipple's Nephew", title: 'Of the Shunned House', region: 'providence', at: [73, 325], quest: 'sixth_carboy', front: { of: 'brick', side: 1, window: 2.48, wall: [1.19, 0.88, 0.72], door: 0 }, dim: {} },
  { id: 'malone', name: 'Thomas Malone', title: 'Detective, on Sick Leave', region: 'providence', at: [290, 471], quest: 'red_hook', front: { of: 'clapboard', side: 1, window: 2.15, wall: [0.77, 0.84, 0.76], door: 0 }, dim: { build: 'broad' } },
];
const COAST: readonly Who[] = [
  { id: 'derby', name: 'Edward Derby', title: 'A Poet, When He Is Himself', region: 'innsmouth', at: [64, 70], quest: 'doorstep', front: { of: 'clapboard', side: 1, window: 1.73, wall: [0.78, 0.74, 0.67], door: 2 }, dim: { stoop: 0.2 } },
  { id: 'widow', name: "The Captain's Widow", title: "Of Martin's Beach", region: 'innsmouth', at: [211, 99], quest: 'the_rope', front: { of: 'clapboard', side: 1, window: 1.76, wall: [0.82, 0.83, 0.78], door: 2 }, dim: { build: 'slight', stoop: 0.35, crown: 'knot' } },
];
const HILLS: readonly Who[] = [
  { id: 'derussy', name: 'Antoine de Russy', title: 'Of Riverside', region: 'dunwich', at: [420, 389], quest: 'portrait', front: { of: 'hovel', side: 1, window: 1.77, wall: [0.67, 0.64, 0.58], door: 1 }, dim: { build: 'slight', stoop: 0.5 } },
  { id: 'mamie', name: 'Mamie Bishop', title: 'Of Dunwich Village', region: 'dunwich', at: [424, 53], quest: 'cipher', front: { of: 'clapboard', side: 1, window: 2.42, wall: [0.66, 0.63, 0.58], door: 0 }, dim: { build: 'broad' } },
  { id: 'munroe', name: 'Arthur Munroe', title: 'Of the Press', region: 'vermont', at: [42, 260], quest: 'the_window', front: { of: 'hovel', side: 1, window: 1.77, wall: [0.96, 0.94, 0.86], door: 4 }, dim: { away: true } },
];
const DREAM: readonly Who[] = [
  { id: 'atal', name: 'Atal', title: 'Patriarch of Ulthar', region: 'dreamlands', at: [391, 253], quest: 'kittens', front: { of: 'stone', side: -1, window: 1.8, wall: [0.64, 0.62, 0.65], door: 1 }, dim: { build: 'slight', stoop: 0.6 } },
  { id: 'sculptor', name: 'The Sculptor', title: 'He Does Not Sleep', region: 'dreamlands', at: [326, 254], quest: 'sleepless', front: { of: 'stone', side: -1, window: 1.72, wall: [0.66, 0.65, 0.67], door: 0 }, dim: { build: 'slight' } },
  { id: 'ilarnek', name: 'A Priest of Ilarnek', title: 'Keeper of the Small God', region: 'dreamlands', at: [691, 695], quest: 'wet_feet', front: { of: 'stone', side: 1, window: 1.71, wall: [0.64, 0.62, 0.65], door: 3 }, dim: { crown: 'hat' } },
];

export const SHUT_INS: readonly ShutIn[] = [...HUB, ...ARKHAM, ...PROVIDENCE, ...COAST, ...HILLS, ...DREAM].map((w) => ({ ...w, topics: topicsOf(w.id, w.quest) }));

/** Their lines as they are performed, for the recordings (speechLines.ts). */
export const SHUT_IN_SAID: Readonly<Record<string, readonly string[]>> = Object.fromEntries(
  Object.entries(THROUGH).map(([id, t]) => [id, [...t.ask, ...t.wait, ...t.back, ...(t.backSlain ?? []), ...(t.after ?? []), ...t.done, ...(t.already ?? [])]]),
);

export const shutIn = (id: string): ShutIn | undefined => SHUT_INS.find((s) => s.id === id);
