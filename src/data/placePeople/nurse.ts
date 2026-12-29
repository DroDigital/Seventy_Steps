/**
 * Kuranes's old nurse, beside the hollow in the grass where he lay (docs/those_who_wait/nurse.md): she is one half-sentence of "Celephaïs", "when he
 * had slipt away from his nurse", and one wish of "The Dream-Quest of Unknown Kadath". She shut her eyes a minute, and he was gone, and she has sat by
 * the place ever since. She would like to hear three things that are true of him, and not that he is a king; then she would like to be told whether she
 * is wanted. Whether she has come here or he has dreamt her he does not know himself, and she does not ask. Both answers are kind: neither is a deed.
 */

import { GOOD } from '../outside';
import { heardKey, replyKey } from '../outsideKeys';
import type { QuestDef } from '../quests';
import { seen } from '../speech';
import { ask, asks, at } from '../topics';
import type { PlacePerson } from './types';

const [ID, QUEST, QUESTION, HOLLOW] = ['nurse', 'the_lawn_party', 'wanted', 'dream_sleepers_hollow'];
const said = (reply: string): string => replyKey(ID, QUESTION, reply);
const [TO_HIM, LET_OFF] = [said('go_to_him'), said('go_home')];
const [HEARD, SENT] = [heardKey(ID, 'three_things'), heardKey(ID, 'sent')];

const TALE: QuestDef = {
  title: 'The Lawn-Party',
  stages: [
    {
      goal: { kind: 'talk', npc: ID },
      waits: true,
      note: 'Kuranes slipped away from his nurse once, when he was seven, and fell asleep in the grass. He has heard that she is sitting by the place. He gives orders to the sky, and he does not dare to go. I am to see whether she is very cross.',
    },
    {
      goal: { kind: 'visit', spots: [
        {
          id: 'boots', poi: 'dream_rose_palace', spot: [-3.7, -1.3], press: 'Look beside the throne',
          seen: 'Beside the throne stands a pair of cheap London boots, split across the toes, with the tide-mark on them. They have been put side by side, and the laces are tucked in.',
        },
        {
          id: 'greens', poi: 'dream_cats_circle', spot: [5.6, -3.4], press: 'Look at the gold plate',
          seen: 'A gold plate with a crown on it has been set down for the cats. They have had the beef, and the gravy, and the pudding. All of the cabbage is there.',
        },
        {
          id: 'knife', poi: 'dream_onyx_stair', spot: [6.6, -3.6], press: 'Look at the pillar',
          seen: 'A name has been cut into the onyx with a pocket-knife, and a ship under it. It is a plain English name, not Kuranes. The dust is still on the step, and the E is the wrong way round.',
        },
      ] },
      note: 'The old nurse will not hear about the crown of Kuranes. She wants to know whether her boy puts his boots away, whether he eats his greens, and whether he has still got that knife. I am to go and look: by the throne in the Palace of the Seventy Delights, among the cats in the market of Ulthar, who get his dinner, and at the pillars of the Onyx Stair.',
    },
    {
      goal: { kind: 'answer', npc: ID, question: QUESTION },
      note: 'The boots are put away. The cats have had his dinner, but not the cabbage. The knife he has still got. I should go back to his nurse, in the grass by the hollow, and tell her.',
    },
  ],
  done: 'I told his old nurse how Kuranes was getting on.',
  reward: { echoes: 10500, insight: 1 },
};

export const NURSE: PlacePerson = {
  id: ID,
  name: 'The Old Nurse',
  title: 'Of Trevor Towers',
  region: 'dreamlands',
  at: [{ poi: HOLLOW, spot: [1.6, 0.6], face: 0, untold: [TO_HIM, LET_OFF] }],
  body: { kind: 'person', look: { coat: 'grey', hat: 'cap', hair: 'white' }, figure: 'nurse' },
  act: { kind: 'own', heeds: true, calm: true },
  hail: 'An old woman on a folding stool',
  light: 'moon',
  placeSays: [
    { told: TO_HIM, line: 'There are the marks of a folding stool in the grass, and long steps going away from them.' },
    { told: LET_OFF, line: 'The grass has begun to stand up again.' },
  ],
  quest: QUEST,
  tale: TALE,

  leads: [
    {
      by: 'kuranes',
      asks: [
        {
          id: 'what_he_misses',
          say: 'Is there anything that you cannot get here?',
          first: true,
          when: [at(QUEST, 'unstarted')],
          starts: QUEST,
          marks: HOLLOW,
          then: [
            "[lightly] Wet wool. A clock that's wrong. [pause] When I was seven I slipped away from my nurse, and lay down on the cliff, and that was the first time that I came here.",
            "[casually] The grass still has the shape of me. I hear that she's sitting by it. [pause] I give orders to the sky, you know, and I can't walk up there. Would you see if she's very cross?",
          ],
        },
        {
          id: 'is_she_real',
          say: 'Your nurse. Did you dream her too?',
          when: [at(QUEST, 0)],
          marks: HOLLOW,
          then: ["[quietly] I don't know. I dreamt the clouds, and most of the ambassadors. [pause] I never dared to dream HER."],
        },
        {
          id: 'three_things',
          say: 'She has asked me three things about you.',
          when: [at(QUEST, 1)],
          then: ['[alarmed] Has she? [pause] Not the cabbage. [guiltily] It goes down to the cats, at Ulthar.'],
        },
        {
          id: 'what_she_will_say',
          say: 'I am going back to tell her.',
          when: [at(QUEST, 2)],
          then: ["[quickly] You might say that I've grown. [pause] No. She'll have seen that, by the grass."],
        },
      ],
      after: [
        { told: TO_HIM, lines: ["[happily] She told me to stand up straight, before nine ambassadors. [pause] I stood up straight.", "[hurried] I can't stop. I'm not ready, the carriage is at the door, and I've been sent back to do my neck. [delighted] I was never so miserable in my life."] },
        { told: LET_OFF, lines: ["[quietly] You've brought my hat. [pause] It doesn't fit. I did try it.", "[softly] She said that I could manage? [pause] Then I suppose I'd better go and see about the sky."] },
        { lines: ['[quietly] Thank you for going up there.'] },
      ],
    },
  ],

  topics: [ // (`just`: at the same meeting, while she is still in sight)
    { just: true, told: TO_HIM, lines: ['[calling back] And wash your FACE!'] },
    { just: true, told: LET_OFF, lines: ['[gently] Go on. You want your sleep as well.'] },
    { told: [TO_HIM], lines: ["[briskly] I can't stop now."] },
    { told: [LET_OFF], lines: ['[gently] Go on home.'] },
    { when: [at(QUEST, 2)], told: HEARD, lines: ['[brushing] Side by side. [pause] Well, I never.'] },
    {
      when: [at(QUEST, 2)], keeps: HEARD,
      lines: [
        '[putting down the brush] One at a time. The boots? [pause] And the laces IN? [very pleased] I taught him that.',
        '[grimly] Gave it to the cats. He would. He used to give it to the dog, and the dog would not have it either.',
        '[pause] The wrong way round? [very quietly] He never could do an E.',
      ],
    },
    { when: [at(QUEST, 1)], told: SENT, lines: ['[briskly] Boots, greens, knife. Off you go, and mind the grass.'] },
    { when: [at(QUEST, 1)], keeps: SENT, lines: ["[briskly] Haven't you gone? [pause] The boots will be by his chair. Look at his plate. And the knife goes into anything that somebody has just polished."] },
    ...asks(QUEST, [
      seen('An old woman in a white cap is sitting on a folding stool in the grass, as straight as a post. She has a very small sailor hat in her lap, and she brushes it always the same way round, and blows on it.'),
      "[without looking up] Mind where you tread. That's him, there. I want it kept as he left it.",
      '[crossly] I only shut my eyes a MINUTE. [pause] Seven years old, and up on the cliff with nothing on his head.',
      "[looking up] You've come about him, I suppose. They tell me that he's a king. [pause] [flatly] And has he had his tea?",
      "[firmly] I don't want to hear king. Does he put his boots away? Does he eat his greens? And has he still got that KNIFE?",
      "[confidingly] And don't ask him, for he'd say yes. You go and look.",
    ]),
  ],

  asks: {
    inquiries: [
      ask('slipped_away', 'How did he slip away from you?', "[brushing] It was a warm afternoon. He was watching the clouds, and I was watching him. [pause] We found the hat first, in the gorse. He wasn't grateful, when we woke him. He'd been just about to sail."),
      ask('the_party', 'What is he late for?', "[briskly] The vicar's lawn-party. The carriage has been round this half hour, and his mother in it. [pause] He hates it. There's a girl there who laughs at him. [firmly] He'll go, and he'll hand the cake."),
      ask('is_it_a_dream', 'Do you know that this is a dream?', "[comfortably] I should think I do. Look at you, you're fast asleep. [pause] Somebody was minding you, all the same. [dryly] You kick."),
    ],
    questions: [
      {
        id: QUESTION,
        when: [at(QUEST, 2)],
        asks: ["[turning the hat round] So he's himself, and he's fed, or somebody is. [pause] What does he want with me, then? Do I go to him, or do I get off home?"],
        leave: 'I shall have to think about that.',
        replies: [
          {
            id: 'go_to_him',
            good: GOOD.silence,
            say: 'Go to him. He would like to be scolded.',
            then: [
              '[pause] WOULD he? [with relish] Would he, indeed.',
              seen('She claps the stool shut, puts it under one arm and the hat under the other, and sets off down the grass towards the towers.'),
              "[over her shoulder] And the carriage WAITING!",
            ],
          },
          {
            id: 'go_home',
            good: GOOD.silence,
            say: 'You can go home. He can manage.',
            then: [
              "[slowly] Can he? [pause] Nobody ever came to say. You don't like to get up, until somebody does.",
              seen('She blows on the hat once more, and puts it into my hands.'),
              "[gently] It won't fit him. You let him try it.",
              seen('She folds the stool, shakes out her apron, and goes off along the white road between the oaks. She does not look round. She holds her hand a little out from her side, and rather low.'),
            ],
          },
          {
            id: 'how_long',
            say: 'How long have you been sitting here?',
            asking: true,
            then: ["[firmly] A minute. I told you. [pause] A good minute. [looking at her hands] I've got my mother's hands."],
          },
        ],
      },
    ],
    remarks: [
      {
        id: 'at_the_gate', from: 3, again: true,
        lines: ["[sharply] There's a tall gentleman stops down there by the trees, and he's asked me twice if you're ready. [pause] I told him that you were in the bath."],
      },
    ],
  },

  mutters: [
    '[brushing] Round, and round, and off the brim.',
    '[to herself] No hat. And the sun on the back of his neck.',
    '[sharply] Stockings!',
    seen('She holds the small hat up against the moon, finds a hair on it, and takes it off.'),
  ],
  design: {
    voice: 'An old Cornish nurse in a great English house, about 1880, past sixty, stout and in excellent health. A warm, round, rather deep woman\'s voice, brisk and firm, careful in its vowels like one who has lived among the gentry, with the West Country coming up under it when she is cross. Dry, quick to scold, never sad, never sweet. Close to the microphone, in the open air, no echo.',
    sample: "I only shut my eyes a minute. Seven years old, and up on the cliff with nothing on his head. They tell me that he's a king. And has he had his tea? I don't want to hear king. Does he put his boots away? You go and look.",
  },
};
