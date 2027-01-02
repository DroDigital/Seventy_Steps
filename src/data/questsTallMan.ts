/**
 * What the tall man sends one to do (2026-12-28; docs/OUTSIDENESS.md 5.4, docs/THE_TALL_MAN.md): three errands, given to whoever asks him on
 * Meadow Hill whether there is something to be done (data/asks/tall_man.ts), one at a meeting. He asks in the plainest words, says no word of what it is
 * for, and pays to the Echo. The notes are the investigator's, who knows quite well. Each can be taken back: the sign drawn again, the thing on the sill
 * taken down, and she who had the letter told whose it was. They are nobody's favour. The demo has the first two.
 *
 * What each pays is one level or a little more where it is asked (tests/questPay.test.ts holds the favours to the same). Data only.
 */

import type { HandedPage } from './asks/types';
import type { Errand } from './errands';
import type { Goal, QuestDef, QuestGift, QuestStage } from './quests';

export const CHALK = 'the_chalk_has_run';
export const REST = 'to_set_at_rest';
export const INSTRUMENT = 'an_instrument';

/**
 * Whether the three of them can be done in play, and the sign wiped from a door; and whether the five white stones take what is laid on them (data/bargains.ts). Until they can, he has none to give (*Not tonight.*:
 * asks/tall_man.ts), and nothing says that there is one to be done (systems/offers.ts, fairCopy.ts). Whoever builds them sets these to true. (An object, so that the tests of the whole road
 * can hold its rules as they are to be.)
 */
export const HIS_WORK = { errands: false, stones: false };

/** Wipe the sign from so many of the doors that have a deed for it (data/deeds.ts `chalkDeed`) and whose favour is done: any of them. Each pays `each` by itself. A goal of data/quests.ts as soon as systems/chalk.ts can tell it. */
export interface WipeGoal { kind: 'wipe'; n: number; each: QuestGift }
export type HisQuest = Omit<QuestDef, 'stages'> & { stages: readonly (Omit<QuestStage, 'goal'> & { goal: Goal | WipeGoal })[] };

/** The house in Pickman Street whose sill it is: metres from the south-west corner of Arkham's land, a stone's throw from the Witch House. */
const PICKMAN_STREET = [375, 320] as const;

/** What he gives one to carry, or has left somewhere: errands as those of data/errands.ts. */
export const LETTER = 'quiet_letter';
export const GLASS = 'glass_instrument';
export const HIS_THINGS: Readonly<Record<string, Errand>> = {
  [LETTER]: { poi: '', name: 'A Letter to the Exchange', found: 'It is sealed, and it has no stamp. The hand is mine.' },
  ...(__DEMO__ ? {} : { [GLASS]: { poi: 'providence_chapel', name: 'An Instrument of Glass and Metal', found: 'Lenses in brass, one behind another. I look through them at the wall, and there is no wall.' } }),
};

/**
 * The letter for the Night Operator, in the investigator's own hand. The forged letter that Wilmarth had from Vermont is its pattern: a great pleasure to
 * set somebody at rest, a mistake very sensibly owned to, nothing to be afraid of, tell nobody, pardon the writing. There is not a hard word in it, and
 * the breathing and the laugh are what she told the investigator of, and nobody else.
 */
export const LETTER_PAGE: HandedPage = {
  title: 'A Letter to the Exchange',
  text: [
    'It is a great pleasure to be able to set you at rest. I have been over all the lines out of Arkham, one after another, and there is nobody on any of them.',
    'You told me of a breathing, and of a laugh. I believe now that it was the wind, in a wire that had come down in the grass. One hears such things after forty hours. Anybody would.',
    'I am sorry about the sign on your door. I had had a bad night when I drew it, and I see that it has only worried you. It will come off with a damp cloth.',
    'So there is nothing more to listen for. You may put out the lamp, take off the headset, and go to sleep. If the board should light, let it. I will see to it.',
    'I would not speak of this to Mr. Mazurewicz, or to any of the others. They would only sit up.',
    'You must pardon the writing. My hand has not been steady of late.',
  ],
};

export const TALL_MAN_QUESTS: Readonly<Record<string, HisQuest>> = {
  [CHALK]: {
    title: 'The Chalk Has Run',
    stages: [{
      goal: { kind: 'wipe', n: 3, each: { echoes: 500 } },
      note: 'The tall man on Meadow Hill says that the chalk has run on some of the doors with a lamp by them, and asks whether I would wipe it off. Any door will do, if I have done a favour for whoever is behind it. Three would be plenty. He did not say what the sign is for, and I did not say that I know.',
    }],
    done: 'Three doors are clean. I went by afterwards, and their lamps were out.',
    reward: { echoes: 900 },
  },
  [REST]: {
    title: 'To Set at Rest',
    stages: [{
      goal: {
        kind: 'lay', thing: LETTER, at: [{
          kind: 'with', id: 'operator', npc: 'operator', deed: 'at_rest',
          say: '(I put the letter under the door.)',
          then: [
            "[listening] That's paper. [pause] Is that you?",
            "[puzzled] It's your hand. [reading] 'Let it.' [pause] If the board LIGHTS, it means?",
            "[very tired] Well. If you've been over all of them. [pause] [softly] I'll just take this thing off, then.",
          ],
        }],
      },
      note: 'He has given me a letter for the girl at the telephone exchange in Arkham. It tells her that the lines are clear, and that she may go to sleep. It is in my hand. There is nothing in it that I would not have written, and that is what is wrong with it.',
    }],
    done: 'She read it, and took off the headset. I heard it laid down.',
    reward: { echoes: 2600 },
  },
  ...(__DEMO__ ? {} : {
    [INSTRUMENT]: {
      title: 'An Instrument of Glass and Metal',
      stages: [
        {
          goal: { kind: 'fetch', thing: GLASS },
          note: 'The tall man bought a thing in Providence, and it was never sent on. It was left for him at the old church on Federal Hill, the Starry Wisdom Chapel, where they used to take things in for him.',
        },
        {
          goal: {
            kind: 'lay', thing: GLASS, at: [{
              kind: 'door', id: 'sill', region: 'arkham', at: PICKMAN_STREET, name: 'A Window-Sill in Pickman Street', deed: 'instrument', lights: true,
              press: 'Set it on the window-sill',
              seen: 'It stops humming. There is a small light in it that I did not put there. Across the street somebody gets out of bed.',
            }],
          },
          note: 'I have it. It hums against my ribs, and my lamp sinks when I hold them together. It is to stand on a window-sill in Pickman Street, in Arkham, by the Witch House. I should not fall on it, or let anything strike me while I carry it: it is only glass.',
        },
      ],
      done: 'It stands on the sill. Nobody in Pickman Street has gone back to bed.',
      reward: { echoes: 3800 },
    },
  } satisfies Record<string, HisQuest>),
};

/** What is read on the doors, on the sill, and when the thing breaks: prompts, and what the investigator sees. Written, never spoken. */
export const ERRAND_WORDS = {
  wipe: 'Hold: wipe the sign from the door',
  wiped: 'It comes off grey on my palm. When I look round, the lamp by the door has gone out.',
  draw: 'Hold: draw the sign again',
  drawn: 'Two strokes and a branch. My hand remembers it better than I do.',
  broken: 'It was only glass. He will have left another.',
  take: 'Take it down from the sill',
  taken: 'It is only glass.',
} as const;
