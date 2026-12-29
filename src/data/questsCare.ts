/**
 * The quests in which somebody is in the investigator's care (2026-12-29, asked: "escorting, saving or defending quests"; docs/IN_YOUR_CARE.md
 * 4 and 6.4). Each has a goal of its own kind, `care`: it is over when they were brought through, and as much so when they were lost or given up,
 * and each of the three has its own closing line. None says that anything was failed. Only whoever was brought through is paid for: somewhat more
 * than an ordinary favour, 1.2 to 1.5 levels where it is asked (tests/questPay.test.ts); what comes after it in a chain comes either way.
 * Who they are and what happens on the way stands in data/careFolk/, one file each; a quest is built with its person. Data only.
 */

import type { QuestDef } from './quests';

/** The surveyor's: whoever waits at a place has theirs among what is theirs as well (data/placePeople/types.ts `tale`), and it is this one. */
export const ONE_MORE_READING: QuestDef = {
  title: 'One More Reading',
  stages: [
    { goal: { kind: 'talk', npc: 'surveyor' }, waits: true, note: 'There is somebody down by the well on the blasted heath, with a brass instrument on three legs. Ammi Pierce says that he is a civil man, and has just the one more figure to take. Ammi called to him, and did not go down.' },
    { goal: { kind: 'care', who: 'surveyor' }, note: "The surveyor came to see how Ammi Pierce was, and stopped by the well for one figure. He ought to be up at Ammi's lamp. Not straight back, past the curb of the well: round behind the walls, and up through the dead orchard. If he stops, and the grey comes up his coat, I must take his arm again, or he will die there." },
  ],
  done: "The surveyor came up to the lamp on his own feet. Ammi Pierce's door opened a hand's breadth, and shut behind him.",
  lostDone: 'I was to bring the surveyor up to the lamp. I came up alone.',
  reward: { echoes: 2000 },
};

/** All of them, by id. */
export const CARE_QUESTS: Readonly<Record<string, QuestDef>> = {
  one_more_reading: ONE_MORE_READING,
  till_the_tide_turns: {
    title: 'Till the Tide Turns',
    after: 'zadok',
    stages: [
      { goal: { kind: 'care', who: 'zadok' }, note: 'Zadok Allen has not shut his eyes since they saw him talking to me. They come for a man when he is asleep. I said that I would watch until the tide turns. He has gone down to the end of the North Wharf, on the harbour. They can come by the planks there, or up out of the water. If they get him to the edge, I must take hold of him.' },
    ],
    done: 'The tide turned, and Zadok Allen was still there. He says that he never snored.',
    lostDone: 'I was to watch by Zadok Allen until the tide turned. When it turned there was only his bottle.',
    gaveDone: 'I was to watch by Zadok Allen until the tide turned. It was a fine night, and I watched the water.',
    reward: { echoes: 7500 },
  },
};
