/**
 * The last of the Old Ones, at the end of a row of five graves in Lake's wrecked camp (docs/those_who_wait/old_one.md). Four of its people went
 * home over the pass and lie in a tunnel without their heads, and it has come back for the one that was cut up on Lake's table. It does not speak,
 * and nobody puts words into its piping: it lays matches in the snow, in groups, and all that is told of it is seen. What it asks is meant as it is
 * asked. "Scientists to the last—what had they done that we would not have done in their place?"
 */

import { ASK_HORROR } from '../asks/common';
import { GOOD } from '../outside';
import { heardKey, laidKey, replyKey } from '../outsideKeys';
import type { QuestDef } from '../quests';
import { seen } from '../speech';
import { ask, asks, at } from '../topics';
import type { PlacePerson } from './types';

const [ID, QUEST, QUESTION, BUNDLE, CAMP] = ['old_one', 'the_sixth', 'whose_grave', 'tent_cloth', 'mountains_wrecked_camp'];
const [MEN, KIN] = [replyKey(ID, QUESTION, 'the_men'), replyKey(ID, QUESTION, 'its_own')];
/** The box of matches has been handed over: once. */
const BOX = heardKey(ID, 'the_box');

/** What it gives for the work. Its people had such pieces for money. */
const PAID = seen('Last of all it counts one five-pointed piece of green stone into my palm, and folds my fingers over it, all five.');

const TALE: QuestDef = {
  title: 'It Takes Two',
  stages: [
    {
      goal: { kind: 'talk', npc: ID },
      waits: true,
      note: 'An electric torch is burning at the wrecked camp, and Professor Dyer says that nobody of his is holding it. I am to go over, with my revolver put away where it can be seen, and find out what is wanted.',
    },
    {
      goal: {
        kind: 'lay',
        thing: BUNDLE,
        at: [
          {
            kind: 'spot', id: 'sixth', poi: CAMP, spot: [-6.4, 8.4],
            press: 'Let the bundle down',
            seen: 'I let it down lying. It takes the other end from me and stands it upright in the hole, and holds it so while I fill in the snow. That is why it takes two. The five points of the mound it does by itself.',
          },
        ],
      },
      note: 'It is one of those that Lake cut up. It has gathered what was left of another, corded it into tent-cloth, and dug a hole at the end of the row of graves. The hole is narrow, and deeper than a man. I have the bundle and the spade.',
    },
    {
      goal: { kind: 'answer', npc: ID, question: QUESTION },
      note: 'There are six graves in the row now. It lays a match in the snow for whoever is in one, and it has given me the box. I think that I am being asked whose grave this is besides.',
    },
  ],
  done: 'There are six graves at the wrecked camp. I filled in the last of them.',
  reward: { echoes: 9000, stones: 1, insight: 1 },
};

export const OLD_ONE: PlacePerson = {
  id: ID,
  name: 'The Last of the Old Ones',
  title: "Out of Lake's Camp",
  region: 'mountains',
  at: [{ poi: CAMP, spot: [-6.6, 11.2], face: 0 }],
  body: { kind: 'creature', of: 'elder_thing' },
  act: { kind: 'own', heeds: true, calm: true },
  bulk: { radius: 0.6, height: 2.2, aim: 1.4 },
  hail: 'An electric torch in the snow',
  light: 'own',
  quietAfter: { when: [at(QUEST, 'done')] },
  placeSays: [
    { told: MEN, line: "Six stars of snow in a row. There is a row of bright knives before the last, and nobody has let the snow lie on them." },
    { told: KIN, line: 'Six stars of snow in a row. The matches before the last have been stood upright, every one.' },
  ],
  quest: QUEST,
  tale: TALE,
  things: {
    [BUNDLE]: { poi: '', name: 'A Bundle in Tent-Cloth', found: 'Stiff canvas, longer than I am, corded in five places. The knots are all alike.' },
  },

  leads: [
    {
      by: 'dyer',
      asks: [
        {
          id: 'a_torch',
          say: 'Is there anybody left at the wrecked camp?',
          first: true,
          when: [at('sledge_dogs', 'done'), at(QUEST, 'unstarted')],
          starts: QUEST,
          marks: CAMP,
          then: [
            "[low] There's an electric torch burning over there. It's one of ours. Nobody of ours is holding it.",
            "[thinking] I've had the glass on it for two nights. It lays small things out in the snow, looks at them, and moves one. [quietly] I've seen Lake do that with a jaw.",
            "[urgent] Go across and see what it wants. And put that revolver AWAY first, where it can watch you do it. Nobody thought of that, the last time.",
          ],
        },
        {
          id: 'a_torch_go',
          say: 'What do I say to it?',
          when: [at('sledge_dogs', 'done'), at(QUEST, 0)],
          marks: CAMP,
          then: ["[dryly] I haven't an idea. Lake had fourteen of them in that camp, and it didn't occur to anybody to say good evening."],
        },
        {
          id: 'a_torch_grave',
          say: 'It wants help with a grave.',
          when: [at('sledge_dogs', 'done'), at(QUEST, 1)],
          then: ["[after a moment] Then help it. [quietly] Upright, mind. They bury them standing."],
        },
        {
          id: 'a_torch_whose',
          say: 'It has asked me whose grave it is.',
          when: [at('sledge_dogs', 'done'), at(QUEST, 2)],
          then: ["[quietly] Don't ask me that. I wrote to eleven families that it was the wind."],
        },
      ],
      after: [
        {
          told: MEN,
          lines: [
            "[low] Lake's knives are out there, by the grave. The whole set, and CLEAN. I'd reported them missing.",
            "[slowly] I counted the matches. Eleven, and one more a little way off, with half a one beside it. [pause] That's Gedney. The half is the dog.",
          ],
        },
        { lines: ["[slowly] I went across, in the end. I'd prepared a few words. [pause] It held a sleeve out to me before I'd begun, and I shook it."] },
      ],
    },
  ],

  topics: [ // (`just`: at the same meeting)
    { just: true, told: MEN, lines: [seen('It has the torch on the knives, and is looking from them to the matches and back, as I would look at two pages that ought to agree.')] },
    { told: MEN, lines: [seen('It holds up an arm with the five tips spread. I hold up my hand. Then it moves along a little, so that there is room by the torch.')] },
    { just: true, told: KIN, lines: [seen('It is standing the matches upright in the snow, its own and mine. It does not hurry, and it does not need me for it.')] },
    { told: KIN, lines: [seen('It holds up an arm with the five tips spread. I hold up my hand. The box of matches lies between us, shut.')] },
    { when: [at(QUEST, 2)], told: BOX, lines: [seen('The box is still in my hand. It keeps the torch on the empty place in the snow.')] },
    {
      when: [at(QUEST, 2)],
      keeps: BOX,
      lines: [
        seen('It has pressed groups of dots into the mound, from the middle outwards. In the snow before it lie matches: five by themselves, and then one, which it sets down more slowly.'),
        seen('It smooths the snow beside that one with the flat of an arm, wider than it need be. Then it gives me the box.'),
      ],
    },
    { when: [at(QUEST, 1)], lines: [seen('It points the torch at the bundle, and at the hole, and at me.')] },
    ...asks(QUEST, [
      seen("The torch is held by something a good deal taller than I am. It is wearing a man's fur suit, slit open and tied round it with cord, and the sleeves hang empty. It does not get up."),
      seen('There are matches before it in the snow, in groups. It moves one of them, considers it, and turns an eye to me, and then another.'),
      seen('It takes me by the wrist, very lightly, and counts my fingers. It counts them twice.'),
      seen('There are five graves in the row, each with a star of snow on it, and at the end of the row a hole. Beside the hole lies something long, corded into tent-cloth.'),
      seen('It lays a spade across my feet.'),
    ]),
  ],

  asks: {
    inquiries: [
      {
        ...ask(
          'horror', ASK_HORROR,
          seen('It draws a passage in the snow, and leaves a smooth place in the middle of it. It goes on smoothing that place long after it is smooth.'),
          seen('Then it strikes a match, holds it low, and walks the flame along the passage. Wherever the flame comes, it wipes the smooth place back.'),
        ),
        alive: 'shoggoth', first: true,
      },
      {
        ...ask('in_the_cloth', 'Who is in the tent-cloth?', seen('It draws one of its own kind in the snow, with every vein in the wings. Then it draws lines across it, where the cuts were. They are good straight cuts. It takes some trouble to show me that.')),
        untold: laidKey(BUNDLE, 'sixth'),
      },
      ask('how_many', 'How many of you were there?', seen('Fourteen matches. Six it pushes over to the graves. From four it breaks the heads, one after the other, and lays them side by side.'), seen('Three it turns over for a while, and does not know where to lay. The last is standing in the snow in front of it.')),
      { ...ask('and_now', 'Will you stay here?', seen('It shines the torch along the row, and stops on each of the six. Then it shines it up at the pass, and puts it out. After a while it puts it on again, and goes back to its matches.')), when: [at(QUEST, 'done')], first: true },
      ask('the_wing', 'Does the wing hurt?', seen("It turns round to show me. The tear is closed with sticking plaster from Lake's medicine chest, in small white crosses, all of one size. There is some left on the roll. It looks me over for anything that is torn.")),
      ask('the_book', 'What are you reading?', seen("One of Lake's picture books, smudged at every corner. It finds me the plate of a fossil fern, and draws beside it, in the snow, how the fern really went. The professor had it upside down.")),
    ],
    questions: [
      {
        id: QUESTION,
        when: [at(QUEST, 2)],
        asks: [],
        leave: 'I do not know yet.',
        replies: [
          {
            id: 'the_men',
            good: GOOD.silence,
            say: 'It is for the men who died here too.',
            then: [
              seen('I lay down eleven, for that is how many Professor Dyer buried, and point to the tents. It goes along them with one tip. Then it asks for the box, and adds one more, a little apart, and beside that one half a match. I do not know whose they are.'),
              seen("It unrolls a strip of fur. Lake's knives are in it, washed and dried, in the order of their size. It lays them in the snow in front of the twelve. One of them it takes up again, and wipes."),
              PAID,
            ],
          },
          {
            id: 'its_own',
            good: GOOD.silence,
            say: 'It is for those of yours too who have fallen up here since.',
            then: [
              seen('I lay down as many as I remember. It does not watch the matches. It watches my hand. When I have done, it looks into the box, and I lay down one more.'),
              seen('It holds the torch closer, so that I can see what I am doing.'),
              PAID,
            ],
          },
        ],
      },
    ],
  },

  mutters: [
    seen('It has seen me. It lays the torch down in the snow, and draws its arm back from it, so that I can see that it has.'),
    seen('It is turning over a tin of soup. The tin has been opened in four places, and none of them is the lid.'),
    seen('A soft piping, over a great many notes, like somebody going through a list.'),
    seen('It draws the empty sleeves of the fur suit closer about it.'),
  ],
};
