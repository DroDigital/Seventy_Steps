/**
 * Barzai the Wise, over his last ledge at the Cloud Summit (docs/those_who_wait/barzai.md): the sage of "The Other Gods", who climbed Hatheg-Kla to see
 * the gods of earth dance, and fell into the sky. "Barzai the Wise they never found, nor could the holy priest Atal ever be persuaded to pray for his
 * soul's repose." So he hangs there head downward, held by nothing, neither up nor down, and would like the matter seen to. The prayer lets him go. What
 * he does with that he settles by what one tells him: he goes up, or he stays, and is quiet at last, for he can see them. Neither is a deed.
 */

import { GOOD } from '../outside';
import { askedKey, heardKey, replyKey } from '../outsideKeys';
import type { QuestDef } from '../quests';
import { seen } from '../speech';
import { ask, asks, at } from '../topics';
import type { PlacePerson } from './types';

const [ID, QUEST, QUESTION, SANDAL, LEDGE] = ['barzai', 'neither_up_nor_down', 'what_would_he_have', 'barzais_sandal', 'cloud_barzai_ledge'];
const said = (reply: string): string => replyKey(ID, QUESTION, reply);
const [UP, STAYS] = [said('go_up'), said('stay_and_look')];
const [PRAYED, SENT, WATCHED] = [heardKey(ID, 'prayed'), heardKey(ID, 'sent'), heardKey(ID, 'watched')];

const TALE: QuestDef = {
  title: 'Neither Up nor Down',
  stages: [
    {
      goal: { kind: 'talk', npc: ID },
      waits: true,
      note: 'Atal has never prayed for Barzai the Wise. One prays for the dead, he says, and nobody ever found him: he fell upwards. If I am ever so high that the clouds are under me, I am to look over a certain ledge for him.',
    },
    {
      goal: { kind: 'lay', thing: SANDAL, at: [
        {
          kind: 'with', id: 'atal', npc: 'atal',
          say: 'Barzai sends you this. He would like his prayer.',
          then: [
            "[pause] That's the left one. [softly] I had it before my eyes for three days, going up.",
            "[wondering] So he isn't dead. [pause] Then I needn't have been so stubborn about it.",
            "[quietly] Come close to the door. It's quite short. [pause] Let him go where he is going, and let him be looking when he gets there.",
            "[dryly] And hold on to that sandal. The cat has seen it move.",
          ],
        },
      ] },
      note: 'Barzai floats upside down at the end of his ledge, because nobody has ever prayed for him. He has given me one of his sandals, for Atal, who will know it. It pulls upwards in my pocket. I am to take it to Atal, behind the door in Ulthar with the cat against it.',
    },
    {
      goal: { kind: 'answer', npc: ID, question: QUESTION },
      note: 'Atal has said his prayer for Barzai: let him go where he is going, and let him be looking when he gets there. I should say it over to him, at the ledge above the clouds.',
    },
  ],
  done: 'I brought Barzai the Wise the prayer that Atal had kept from him for three hundred years.',
  reward: { echoes: 13500, insight: 1 },
};

export const BARZAI: PlacePerson = {
  id: ID,
  name: 'Barzai the Wise',
  title: 'Of Ulthar',
  region: 'cloud_summit',
  at: [{ poi: LEDGE, spot: [-6, 2.5], face: 0, untold: UP }], // (up on the ledge, where the footprints end, with the cloud behind him: one climbs to him)
  body: { kind: 'person', look: { coat: 'robe', hat: 'none', hair: 'white', beard: true }, figure: 'barzai' },
  act: { kind: 'own', heeds: true, calm: true },
  bulk: { radius: 0.45, height: 3.4, aim: 1.6 },
  hail: 'A man upside down in the air',
  greet: 'Put your head on one side',
  light: 'lantern', // (on the rock below him: his face is lit from under, which for him is from above)
  placeSays: [
    { told: UP, line: 'The lantern is still burning on the ledge. There is one star more over it than there was.' },
    { told: STAYS, line: 'Somebody over the ledge says "Hush".' },
  ],
  quest: QUEST,
  tale: TALE,
  things: {
    [SANDAL]: { poi: '', name: "Barzai's Sandal", found: 'It weighs less than nothing, and has to be held down.' },
  },

  leads: [
    {
      by: 'atal',
      asks: [
        {
          id: 'never_prayed',
          say: 'Did you never pray for Barzai?',
          first: true,
          when: [at('kittens', 'done'), at(QUEST, 'unstarted')],
          starts: QUEST,
          marks: LEDGE,
          then: [
            "[mildly] They ask me every year, and bring cake. I always say that I'm busy. [pause] One prays for the dead, you see. Nobody ever found him. [quietly] He fell UP.",
            "If you're ever so high that the clouds are under you, there's a ledge, and a lantern on it. [pause] Would you look over for me?",
          ],
        },
        {
          id: 'which_way_up',
          say: 'How do I come to that ledge?',
          when: [at('kittens', 'done'), at(QUEST, 0)],
          marks: LEDGE,
          then: ["[apologetically] A long way past Kadath. I can't tell you more. I had my eyes shut."],
        },
        {
          id: 'seen_him',
          say: 'I have spoken with Barzai.',
          when: [at('kittens', 'done'), at(QUEST, 1)],
          then: ['[pause] Have you? [very quietly] Say that once more, and say it slowly.'],
        },
        {
          id: 'any_message',
          say: 'Shall I tell him anything else?',
          when: [at('kittens', 'done'), at(QUEST, 2)],
          then: ["[quietly] He called down to me to look away. You might say that I did. [fondly] If you can get a word in. [pause] I couldn't, in thirteen days."],
        },
      ],
      after: [
        { told: UP, lines: ["[softly] There's a new star over the temple. The cat found it. [pause] Was he frightened?", "[contentedly] No. I thought not. I did all of that for both of us."] },
        { told: STAYS, lines: ["[amused] He WHISPERED? [pause] Then he has seen them. I'm so glad.", "[confiding] I went up on the roof last night with my lantern, and held it rather high. [pause] I don't suppose he can see it from there."] },
        { lines: ['[softly] Thank you for looking over.'] },
      ],
    },
  ],

  topics: [ // (`just`: at the same meeting)
    { just: true, told: UP, lines: ['[from very high up] Hei!'] },
    { told: [UP], lines: ['[from very high up] Hei!'] },
    { just: true, told: STAYS, lines: ['[whispering] Hush.'] },
    { told: [STAYS, WATCHED], lines: ['[whispering] Hush. This is the slow one.'] },
    { told: STAYS, keeps: WATCHED, lines: ["[whispering] They've been at it the whole night. The small one can't keep time. [pause] Three hundred years, and it had never once occurred to me not to SHOUT."] },
    { when: [at(QUEST, 2)], told: PRAYED, lines: ['[whispering] Stand still. You are treading on their music.'] },
    {
      when: [at(QUEST, 2)], keeps: PRAYED,
      lines: [
        '[loudly] He has said it? After all this time? Let me have it. SLOWLY.',
        seen('I say it over to him: let him go where he is going, and let him be looking when he gets there.'),
        "[pause] That is in none of the seven books. [gruffly] It's rather good.",
        seen('The cloud below the ledge has opened. Very far down there is a peak in the moonlight, and something pale is going round and round on it, hand in hand.'),
        '[whispering] There. THERE. Oh, look at them.',
      ],
    },
    { when: [at(QUEST, 1)], told: SENT, lines: ['[calling] Mind the sky!'] },
    { when: [at(QUEST, 1)], keeps: SENT, lines: ['[loudly] Not yet? [loftily] I can wait. I have become extremely good at it. [pause] Is he still afraid of everything? He was a very sensible boy.'] },
    ...asks(QUEST, [
      seen('Where the footprints end, an old man is upside down in the air, and nothing holds him. His beard and his robe stream up towards the stars, and he is looking at me with great interest.'),
      "[loudly] You are standing on the CEILING! [pause] [kindly] Don't look at your feet. It will come to you.",
      '[grandly] Barzai. The Wise. I climbed Hatheg-Kla to look upon the gods of earth, and I fell off it. [with pride] UPWARD. It had not been done before.',
      "[vexed] And here I stick, neither up nor down, for want of a prayer. For my soul's repose! [haughtily] I don't need one. I am told that it is customary.",
      '[more softly] There was a boy who held the lantern. Atal. I told him that it was only the thin air. [pause] If he is living, he might see to it.',
      seen('He shakes one foot, and his sandal comes off and starts for the sky. He catches it by the strap, and holds it out to me.'),
      '[loudly] Show him that. He had it before his eyes for three days!',
    ]),
  ],

  asks: {
    inquiries: [
      ask('gods_of_earth', 'What do the gods of earth look like?', "[in a loud whisper] Smaller than you'd think. [pause] They had taken off their shoes to dance."),
      { ...ask('other_gods', 'And the other gods?', "I shouted that I was greater than the gods, and they fled, and I thought that it was from me. [pause] [quietly] Something was standing behind me. It didn't so much as look at me. I've had three hundred years to be glad of that."), untold: STAYS }, // (once he is quiet he only whispers, and of one thing)
      // ("Look away! . . . Go back! . . . Do not see!": the last of him that anybody heard was for the boy, and Atal "shut his eyes and stopped his ears")
      { ...ask('last_words', 'What did you call out, at the end?', "[loftily] A number of things. It was very loud up there. [pause] [gruffly] I told the boy to look away. [quietly] Did he?"), untold: STAYS },
      { ...ask('he_did', 'Atal looked away. He has asked me to tell you.', "[pause] Good. [gruffly] Good. [brightly] He missed a great DEAL, of course."), told: [askedKey(ID, 'last_words'), askedKey('atal', 'any_message')], untold: STAYS },
      { ...ask('the_climb', 'What should I beware of, so high up?', '[sharply] Is it getting easier? The climb? Then lie DOWN, and take hold of something. When a mountain begins to help you, it wants you at the top.'), untold: STAYS },
    ],
    questions: [
      {
        id: QUESTION,
        when: [at(QUEST, 2)],
        asks: ["[whispering] I'm loose. Did you feel it? I can go up now, to the end of it. Or I can stay, and I have THEM. [pause] You've talked with the boy. What would he have me do?"],
        leave: 'Look at them a little longer.',
        replies: [
          {
            id: 'go_up',
            good: GOOD.silence,
            say: 'He prayed for you to get there. Go up.',
            then: [
              '[delighted] He did, did he? [loudly] ATAL! You may bring the lantern down!',
              seen('He opens his arms. The beard goes first, and then the whole of him, feet foremost and quite slowly, and he is looking about him the entire time.'),
              '[from high up] [delighted] Hei! The books were WRONG!',
              seen('He gets smaller, and does not stop talking. Then there is one star more over the ledge.'),
            ],
          },
          {
            id: 'stay_and_look',
            good: GOOD.silence,
            say: 'He would tell you to stay, and look.',
            then: [
              '[pause] He would. He did. All the way up the mountain. [whispering] And I told him to make haste.',
              seen('He folds his arms, and crosses one bare foot over the other, like a man with his back against a tree. The cloud does not close.'),
              '[whispering] Go away now. [pause] [gently] You breathe very loud.',
            ],
          },
          {
            id: 'afraid',
            say: 'Are you not afraid to go on falling?',
            asking: true,
            then: ["[astonished] Of what? I've been falling for three hundred years, and I have never hit anything."],
          },
        ],
      },
    ],
    remarks: [ // ("The Other Gods were there, and they did what was expected.")
      {
        id: 'near_the_top', from: 2, upto: 4, again: true,
        lines: ['[peering] You have met a tall man. He stood by the path once, and said that it would be a pity to stop when I was so near. [pause] I thought that it was the first intelligent thing anybody had said to me.'],
      },
      {
        id: 'your_way_up', from: 5, again: true,
        lines: ['[uneasily] Your hair should be going up, or mine down. [pause] YOU are not falling at all. Who is holding you?'],
      },
    ],
  },

  mutters: [
    '[counting] Six thousand and eleven. Six thousand and twelve. [vexed] That one moved.',
    "[calling] Hallo! [pause] No. It's a cloud.",
    '[grandly] I have heard the gods! [pause] [crossly] That was the wind.',
    seen('He tries to tuck his beard into his girdle. It comes out again, and goes up.'),
  ],
  hush: { told: STAYS },
  design: {
    voice: 'A very old sage of noble birth, hale as an oak, with a great ringing voice made for mountain tops: a bright, resonant, theatrical bass-baritone, English, proud, quick, delighted with everything and most of all with himself. He proclaims first and talks afterwards. When he whispers it is still loud, until the end, when it is truly soft. In the open air, a little way off, no echo.',
    sample: "You are standing on the ceiling! Don't look at your feet. It will come to you. I climbed Hatheg-Kla to look upon the gods of earth, and I fell off it. Upward. It had not been done before. There. Oh, look at them.",
  },
};
