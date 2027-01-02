/**
 * Eliza Tillinghast, who was Mrs. Curwen, at the edge of her husband's farm, where she was never asked in (docs/those_who_wait/eliza.md); and
 * across the field Ezra Weeden, whom she was to have married, who is eighty-four and does not want her to know it. In 1772 she swore that
 * what people said of her husband was proven to her, and nobody had shown her anything. She would like to know whether she swore false.
 */

import { GOOD } from '../outside';
import { heardKey, replyKey } from '../outsideKeys';
import type { QuestDef } from '../quests';
import { seen } from '../speech';
import { ask, asks, at } from '../topics';
import type { Company, PlacePerson } from './types';

const [ID, QUEST, QUESTION, LEAD, FARM] = ['eliza', 'wholly_past_doubting', 'the_slate', 'coffin_lead', 'providence_pawtuxet'];
const said = (reply: string): string => replyKey(ID, QUESTION, reply);
const [HIS, BLANK, EZRAS] = [said('his'), said('blank'), said('ezra')];
const [INDOORS, TOGETHER, GIVEN_AWAY, WEEDEN_MET] = [heardKey(ID, 'the_stair'), heardKey(ID, 'stand_up'), heardKey('weeden', 'supper'), heardKey('weeden', 'his_name')];
/** The lid has been read: once. */
const HANDED = heardKey(ID, 'his_hand');

const TALE: QuestDef = {
  title: 'Wholly Past Doubting',
  stages: [
    {
      goal: { kind: 'talk', npc: ID },
      waits: true,
      note: 'Charles Ward called up a lady to ask her about her parlour, and she asked him about her husband. She is still waiting for the answer, at the farm at Pawtuxet, on the grass where the salted ground begins.',
    },
    {
      goal: { kind: 'fetch', thing: LEAD },
      note: "Eliza Tillinghast swore that what was said of her husband had been proven to her. It had not. There was writing on the lid of his lead coffin, and her father laid his hat over it. The lead has been cut up and sold to the Old Arcade. I am to bring her the piece with the writing.",
    },
    {
      goal: { kind: 'answer', npc: ID, question: QUESTION },
      note: 'I have the piece with the writing. MADE READY, JANUARY 1763, FOR MY HEIR THAT SHAL LOOKE BACKE. She is waiting for it at the farm at Pawtuxet, on the grass.',
    },
  ],
  done: 'I brought Eliza Tillinghast her proof.',
  reward: { echoes: 5000, insight: 1 },
};

const WEEDEN: Company = {
  id: 'weeden',
  name: 'Ezra Weeden',
  title: 'Second Mate of the Enterprise',
  at: [{ poi: FARM, spot: [-0.3, -21.5], face: 1.65 }],
  body: { kind: 'person', look: { coat: 'robe', hat: 'none', hair: 'white' }, figure: 'weeden' },
  act: { kind: 'own', calm: true },
  hail: 'An old man with his back turned',
  light: 'moon',
  topics: [
    { told: [EZRAS, GIVEN_AWAY], lines: ['[low] Put out that light, will you? [pause] We were talking.'] },
    { told: EZRAS, keeps: GIVEN_AWAY, lines: ["[gruffly] You told her. [pause] She asked me what I had for my supper, all those nights. I've lost my count."] },
    { told: HIS, lines: ["[flatly] She's gone IN. Seven years I watched that door, and she's taken a broom to it."] },
    { told: BLANK, lines: ['[quietly] She went up the road at four bells. I thought that she might look round.'] },
    { told: WEEDEN_MET, lines: ["[under his breath] Nineteen in. Four out. [pause] Is she still there? No, don't turn your head."] },
    {
      keeps: WEEDEN_MET,
      lines: [
        '[low] Put out that light. [pause] Nineteen in since Tuesday. Four out, and two of those walked wrong.',
        "[flatly] Weeden. I watched this farm seven years, and Curwen had me up out of my grave to tell me I'd wasted them. He broke my stone to do it.",
        "Is she still there, in the black? [pause] Don't tell her who it is. She's twenty-seven again. [quietly] I'm eighty-four.",
      ],
    },
  ],
  hush: { told: EZRAS }, // (he has somebody to tell it to)
  mutters: ['[under his breath] Nineteen in. Four out.', '[low] One box of lead, cut up. To the Arcade, on a handcart. Six dollars.', seen('He is counting something on his fingers. He does not take his eyes off the house.')],
  design: {
    voice: "A hale old man of eighty-four, once a ship's mate out of a New England port, born in 1740. Low, dry, weathered baritone with grain in it, kept down almost to a whisper as if somebody might hear. Plain old Yankee seaman's speech, hard r's, clipped and exact, like a man reading from a log. Patient, stubborn, mild underneath. Very close to the microphone, in the open air, no echo.",
    sample: "Put out that light. Nineteen in since Tuesday. Four out, and two of those walked wrong. Is she still there, in the black? Don't tell her who it is. She's twenty-seven again. I'm eighty-four. Curwen had me up out of my grave to tell me I'd wasted my time.",
  },
};

export const ELIZA: PlacePerson = {
  id: ID,
  name: 'Eliza Tillinghast',
  title: 'Formerly Mrs. Curwen',
  region: 'providence',
  at: [
    { poi: FARM, spot: [6, -5.2], face: 0, told: HIS },
    { poi: FARM, spot: [1.1, -21.9], face: 1.65, told: EZRAS },
    { poi: FARM, spot: [13.5, -2.8], face: 2.9, untold: BLANK },
  ],
  body: { kind: 'person', look: { coat: 'black', hat: 'none', hair: 'dark' }, figure: ID },
  act: { kind: 'own', heeds: true },
  hail: 'A lady in black',
  light: 'lantern',
  quietAfter: { when: [at(QUEST, 'done')] },
  placeSays: [
    { told: HIS, line: 'Somebody is sweeping.' },
    { told: BLANK, line: 'The grass is worn flat in one place at the edge of the salt, where somebody stood.' },
    { told: EZRAS, line: 'Two people are standing by the last tree. Only one of them is watching the house.' },
  ],
  company: [WEEDEN],
  quest: QUEST,
  tale: TALE,
  things: {
    [LEAD]: { poi: 'providence_arcade', name: 'A Piece of Lead', found: 'It was a coffin lid. JOS. CURWEN. MADE READY, JANUARY 1763, FOR MY HEIR THAT SHAL LOOKE BACKE.' },
  },

  leads: [
    {
      by: 'willett',
      asks: [
        {
          id: 'the_lady',
          say: 'Is there anybody else I should look in on?',
          first: true,
          when: [at('a_year_from_now', 'done'), at(QUEST, 'unstarted')],
          starts: QUEST,
          marks: FARM,
          then: [
            "[reluctantly] One. I read Charles's notebook before I burned it. Asked her about the parlour, it said, and she asked me about her husband. I did not know what to say.",
            "[quietly] Nobody ever told that woman the truth. She'll be out at Pawtuxet, by the farm, where the white ground begins.",
          ],
        },
        {
          id: 'the_lady_go',
          say: 'Where would she be, this lady?',
          when: [at('a_year_from_now', 'done'), at(QUEST, 0)],
          marks: FARM,
          then: ["At Pawtuxet, by the farm. On the grass. She won't have gone in. [dryly] Wipe your boots."],
        },
        {
          id: 'the_lady_met',
          say: 'I have spoken with the lady at Pawtuxet.',
          when: [at('a_year_from_now', 'done'), at(QUEST, 1)],
          then: ["[gently] Whatever it is she wants to know, let her know it. She's had a hundred and fifty years of being SPARED."],
        },
        {
          id: 'the_lady_lead',
          say: 'I have a piece of his coffin for her.',
          when: [at('a_year_from_now', 'done'), at(QUEST, 2)],
          then: ['[heavily] Then let her read it. I have kept things from one lady already this year, for her own good.'],
        },
      ],
      after: [
        { told: HIS, lines: ['[dryly] I saw to that slate. The mason asked me twice if I was sure. Joseph Curwen, Merchant. He was always civil to his wife.'] },
        { told: BLANK, lines: ["[quietly] I went and looked at that slate. There's nothing on it whatever. [pause] I stood and read it for some time."] },
        { lines: ['[warmly] Ezra Weeden has a stone again. One of the family came to see it, from Angell Street, and asked me who had paid. I said, a lady he used to know.'] },
      ],
    },
  ],

  topics: [ // (`just`: at the same meeting; true where she stood and where she goes, for she goes as soon as nobody looks)
    { told: BLANK, lines: ["[drawing up her hood] I suppose that they have left Power's Lane where it was."] },
    { told: [HIS, INDOORS], lines: ['[busy] I am as far as the well. Do keep off the part I have done.'] },
    { just: true, told: HIS, lines: ['[briskly] I have not the least idea where he kept the lamps.'] },
    { told: HIS, keeps: INDOORS, lines: ['[out of breath] Mind the stair, it is not railed. All those nights out here, and I do not believe he once swept.'] },
    { told: [EZRAS, TOGETHER], lines: ['[contentedly] We have come to the winter of 1768. He has all the dates.'] },
    { just: true, told: EZRAS, lines: ['[quietly] He stands just as he did. [pause] I ought to have known that back.'] },
    { told: EZRAS, keeps: TOGETHER, lines: ['[amused] He thinks he is too old to be seen with me. I have told him to stand up straight.'] },
    { when: [at(QUEST, 1)], lines: ['[politely] The Arcade has it, that old person says. He is very exact.'] },
    { when: [at(QUEST, 2)], told: HANDED, lines: [seen('She has laid the lead in the grass, with the writing down.')] },
    {
      when: [at(QUEST, 2)],
      keeps: HANDED,
      lines: [
        seen('She takes it by the edges and tilts it to the lantern, as one reads a bill.'),
        '[reading slowly] Made ready, January, 1763. For my heir. [pause] We were married in March. He had not yet spoken to my father.',
        '[evenly] That is his hand. He used to write out my market list for me. [pause] I thought it so considerate.',
      ],
    },
    ...asks(QUEST, [
      seen('A young woman in black silk, with her back to me, and her shoes exactly at the edge of the salt. She hears me on the grass and turns round.'),
      "[composed] Good evening. You will forgive my not asking you in. It is my husband's house, and he never asked ME.",
      "[evenly] I was Mrs. Curwen. I went before the clerk and had my own name back, for my daughter's sake. The paper says that what was told of him was proven to me, wholly past doubting.",
      '[quietly] It was not. They brought me a lead box and said that he was in it. There was writing cut in the lid. My father laid his hat over it.',
      "He was never unkind to me. [carefully] If I have sworn away a good man's name, I should like to know it.",
      'There is an old person by that tree who counts aloud. One box of lead, cut up, to the Arcade. [politely] Would you bring me the piece with the writing?',
    ]),
  ],

  asks: {
    inquiries: [
      { ...ask(
        'he_is_dead', 'Your husband is dead. I saw to it myself.',
        '[composed] Thank you. I have been told so once before. [pause] Did you SEE him?',
        seen('I tell her what there was to see: some bluish dust, on a stone floor.'),
        '[evenly] Dust. [pause] And I kept that house so clean.',
      ), slain: 'joseph_curwen', first: true as const },
      { ...ask(
        'mr_ward', 'I have met Charles Ward.',
        "[kindly] I opened my eyes, and it was my husband's face, and it was BLUSHING. He wished to know the colour of my parlour. Green.",
        '[softly] He had a lock of my hair, out of a brooch. My Ann was seven when I cut it. [pause] He tells me whom she married.',
      ), met: 'ward' },
      ask('husband', 'What sort of husband was he?', '[exactly] Attentive. He never raised his voice. He came home at four with clay on his shoes. [pause] I thought that it was the shipping.'),
      ask('friends', 'Did he have friends?', 'Mr. Orne, of Salem. [dryly] He praised my table, and ate with his fingers. He would not touch the silver. There was a Mr. Hutchinson, who only wrote.'),
      ask('sampler', 'Is there anything of yours left in the town?', '[pleased] My sampler. I was nine. It is kept behind glass, and people come to look at it. [confiding] One of the birds is upside down.'),
    ],
    questions: [
      {
        id: QUESTION,
        when: [at(QUEST, 2)],
        asks: ['[composed] Then I did not swear false. Thank you. There is a slate on his grave with nothing on it. My father cut the name away. What ought it to say?'],
        leave: 'I should like to think about it.',
        replies: [
          {
            id: 'his',
            good: GOOD.silence,
            say: 'His name. And what he was.',
            then: [
              '[considering] Joseph Curwen, Merchant. [pause] He was always civil to his wife.',
              '[briskly] Yes. And now I believe I shall go in.',
              seen('She steps over the edge of the salt, and nothing happens. She looks about her for a broom.'),
            ],
          },
          {
            id: 'blank',
            say: 'Nothing. Leave it as your father left it.',
            then: [
              '[slowly] He did it by night, and he was no hand with a chisel. I did not speak to him for a month. [softly] He might have told me why.',
              "[composed] I shall walk home to Power's Lane, I think. I have stood long enough at that man's gate.",
            ],
          },
          {
            id: 'ezra',
            good: GOOD.silence,
            say: "Ezra Weeden's. That is who has been counting.",
            told: WEEDEN_MET,
            then: [
              '[startled] Ezra? [pause] He was to have called on the Thursday. My father met him at the door.',
              seen('She looks across the field at the last tree, and at who is standing under it.'),
              "[very softly] I took him for somebody's grandfather. [pause] I shall go round by the fence. He will be so CROSS with you.",
            ],
          },
        ],
      },
    ],
  },

  mutters: ['[politely] Do stay on the grass, please.', '[to herself] Nobody can say that I was not patient.', seen('Her shoes are exactly at the edge of the salt.')],
  hush: { when: [at(QUEST, 'done')] },
  design: {
    voice: "A gentlewoman of twenty-seven from a good house in colonial New England, in 1772. Clear, low, level alto, formal and well schooled, nearer to the English of England than to modern American, every consonant finished. Composed and exact, dry humour held well back, warmth showing only when she forgets herself. Unhurried. Close to the microphone, in the open air. Never tearful, never grand.",
    sample: "Good evening. You will forgive my not asking you in. It is my husband's house, and he never asked me. He was never unkind to me. He used to write out my market list for me. I thought it so considerate.",
  },
};
