/**
 * T'la-yub, of a house of gate-lords in Tsath, who showed Pánfilo de Zamacona her family's way out in "The Mound", was taken with him, and paid
 * for both (docs/those_who_wait/tla_yub.md). She stands watch at the sealed gate with a blue torch, and there is nothing on her shoulders but a
 * collar. Her people speak by thought. What she says is therefore never heard and never written down: it is there, as words in quotation marks in
 * the investigator's own lines, each by itself. The one thing that was done to her is said once, in one sentence, and nowhere again.
 */

import { ASK_KEY } from '../asks/common';
import { GOOD } from '../outside';
import { askedKey, heardKey, replyKey, turningKey } from '../outsideKeys';
import type { QuestDef } from '../quests';
import { seen } from '../speech';
import { ask, asks, at } from '../topics';
import type { PlacePerson } from './types';

const [ID, QUEST, QUESTION, CORD] = ['tla_yub', 'by_no_gate', 'the_watch', 'slaves_cord'];
const [ENDED, HERS] = [replyKey(ID, QUESTION, 'end'), replyKey(ID, QUESTION, 'hers')];
/** She has heard that he has it: once. */
const HANDED = heardKey(ID, 'handed_over');
/** Zamacona has owned to what he meant to do with her. */
const OWNED = askedKey('zamacona', 'did_you_go_alone');
const SENT = at('zamacona', 'done');
/** What he has to own to, whoever has begun it. */
const MEANT = "[ashamed] She was to come with me. I meant to leave her with the Indians on the plains, and marry in Spain. I hadn't told her that.";

const TALE: QuestDef = {
  title: 'By No Gate',
  stages: [
    {
      goal: { kind: 'talk', npc: ID },
      waits: true,
      note: "Zamacona did not go alone when he tried to leave. A lady of Tsath, T'la-yub, showed him her family's own way out, and they punished her for it. Somebody with a blue torch stands at the Sealed Gate of Yoth now. He can see the light, and he has not gone nearer.",
    },
    {
      goal: {
        kind: 'lay',
        thing: CORD,
        at: [
          {
            kind: 'with', id: 'told', npc: 'zamacona',
            say: 'She sends you this. You are to come by no gate.',
            then: [
              "[formally] A slave's cord. [pause] [lower] That's a fisherman's knot. We tie it at Luarca, and nobody ties it here.",
              "[quietly] I did it up for her myself, under the chin. She laughed at me for taking such pains.",
              "[slowly] By no gate. [pause] Because it would be her hand. [low] Yes.",
              "[ashamed] I've written of her, you know. Of moderate beauty, I put, and of at least average wits. I thought that I was being fair.",
            ],
          },
        ],
      },
      note: "T'la-yub sends Zamacona a warning: he is to come by no gate, for it would be her hand that stopped him. I have a slave's cord from her, with a knot in it that he will know. He is by the Elder Sign on the way down to Tsath.",
    },
    {
      goal: { kind: 'answer', npc: ID, question: QUESTION },
      note: 'Zamacona has the cord, and knew the knot. I should tell her so. She is still at the Sealed Gate with the torch, and nobody has asked her whether she wants to be.',
    },
  ],
  done: "Nobody keeps T'la-yub at the gate any more.",
  reward: { echoes: 11000, insight: 1 },
};

export const TLA_YUB: PlacePerson = {
  id: ID,
  name: "T'la-yub",
  title: 'Of a House of Gate-Lords',
  region: 'kn_yan',
  at: [ // (once her watch is over she is there until one has looked away, and then not)
    { poi: 'knyan_sealed_gate', spot: [-1.2, -1.4], face: 0, told: HERS }, // on the platform, before the door itself, as whoever a house belongs to stands in front of it
    { poi: 'knyan_sealed_gate', spot: [5, -1.2], face: 0, untold: [HERS, ENDED] }, // on the bare ground before the steps, in the way
  ],
  body: { kind: 'person', look: { coat: 'robe', hat: 'none', hair: 'dark' }, figure: ID },
  act: { kind: 'own', heeds: true, calm: true },
  bulk: { radius: 0.4, height: 1.8, aim: 1.4 },
  hail: 'Somebody with a blue torch',
  light: 'own',
  quietAfter: { when: [at(QUEST, 'done')] },
  placeSays: [
    { told: ENDED, line: 'There is nobody at the gate. A torch lies on the lowest step, burnt out.' },
    { told: HERS, line: 'The blue light stands at the top of the steps, and is not going from side to side.' },
  ],
  quest: QUEST,
  tale: TALE,
  things: {
    [CORD]: { poi: '', name: "The Slave's Cord", found: 'It is brown and coarse, for holding a mantle shut. Whoever tied it did not mean it to come undone.' },
  },

  leads: [
    {
      by: 'zamacona',
      asks: [
        {
          id: 'did_you_go_alone',
          say: 'When you tried to go home, did you go alone?',
          first: true,
          when: [SENT, at(QUEST, 'unstarted')],
          starts: QUEST,
          marks: 'knyan_sealed_gate',
          then: [
            "[after a silence] No. There was a lady of Tsath, T'la-yub. It was her family's own way out, and they had kept it secret since before the Flood. She made me a present of it.",
            MEANT,
            "[lower] They gave me back my rooms. They gave her to the arena. [pause] There's a blue torch now at the sealed gate, going from side to side. I've not gone nearer than I can see it. Would you?",
          ],
        },
        {
          id: 'what_to_say_to_her',
          say: 'What shall I say to her?',
          when: [SENT, at(QUEST, 0)],
          marks: 'knyan_sealed_gate',
          then: ["[formally] Good evening, as one does to a lady. [pause] [lower] And say who sent you. Then watch her HANDS."],
        },
        ...([1, 2] as const).map((stage) => ({ // (to one who found her unsent)
          id: `did_she_go_too_${stage}`,
          say: 'Did the lady at the gate go with you?',
          when: [SENT, at(QUEST, stage)],
          untold: OWNED,
          keeps: OWNED,
          then: ["[after a silence] She did. It was her family's own way out, and she made me a present of it.", MEANT],
        })),
        {
          id: 'caught_at_a_gate',
          say: 'What would they do, if they caught you at a gate?',
          when: [SENT, at(QUEST, 1)],
          then: ["[stiffly] They've told me, very courteously. I'd be set to guard one myself. [dryly] Or some of me would."],
        },
        {
          id: 'what_for_her',
          say: 'What would you have me do for her?',
          when: [SENT, at(QUEST, 2)],
          then: ["[slowly] I? [quietly] Ask her. I've settled enough for that lady."],
        },
        {
          id: 'she_knew',
          say: 'She knew that you meant to leave her there.',
          when: [SENT],
          told: askedKey(ID, 'he_meant'),
          then: ["[after a silence] They hear one think. [pause] Four years I lived with that, and it never once came into my head. [lower] And she carried the bread."],
        },
      ],
      after: [
        { told: ENDED, lines: ["[formally] The light's gone from the gate. I could go up there now, I suppose. [pause] [quietly] I've had a second place laid at my supper. Nobody has asked me for whom."] },
        { lines: ["[quietly] Her torch is still there. I've had my chair moved, so that I can see it. [pause] It's a small thing to do for a lady, and I'm late with it."] },
      ],
    },
  ],

  topics: [ // (`just`: at the same meeting)
    { just: true, told: ENDED, lines: [seen('Both her hands hang down, and are quiet. She is waiting for me to look the other way.')] },
    { just: true, told: HERS, lines: [seen('"Go and tell him that I am at home."')] },
    { told: HERS, lines: [seen('"Good evening. You may come as far as the second step."')] },
    { when: [at(QUEST, 2)], told: HANDED, lines: [seen('The torch goes from side to side. The collar is turned to me, and waits.')] },
    {
      when: [at(QUEST, 2)],
      keeps: HANDED,
      lines: [
        seen('I tell her that he has it, and that he knew the knot. The torch stops where it is.'),
        seen('"Then that is done."'),
      ],
    },
    { when: [at(QUEST, 1)], lines: [seen('The torch points past me, to where he lives, and stays there until I have nodded.')] },
    ...asks(QUEST, [
      seen("Somebody stands in the way to the gate and moves a torch from side to side. The flame is blue. I see a slave's torn mantle, and under it a robe with gold at the hem."),
      seen('The collar of the robe is high and wide, green gold, and empty.'),
      seen('I say good evening. The torch stops. The collar turns to me, and there are words in my head that I did not put there.'),
      seen('"Does Pánfilo still count his beads?"'),
      seen('"Tell him to come by no gate. They send me from one to the next, and it would be my hand."'),
      seen("She takes the cord of the mantle and lifts it off over the collar without untying it. She lays it in my hand, and shuts my fingers on it."),
      seen('"He will know the knot."'),
    ]),
  ],

  asks: {
    inquiries: [
      {
        id: 'silver_key', say: ASK_KEY, first: true, met: 'kuranes', helped: true, keeps: turningKey(ID),
        then: [
          seen('"My house kept a gate. My father brought me to see it once. There was no key to it."'),
          seen('"We went with nobody by, and we told nobody. That was how it opened."'),
          seen('"I told one."'),
        ],
      },
      { ...ask('he_meant', 'He says that he meant to leave you, up there.', seen('"He never told me. He thought it, very loudly, all the way to L\'thaa."'), seen('"I had never seen the sun. I went to see the sun."')), told: OWNED },
      ask('family_gate', "Is this your family's gate?", seen('"No. Ours is a long way up, under a hill. They stood me on top of the hill first, by night, and people came out of their houses to look."'), seen('"I liked the wind."')),
      ask('who_told', 'How were you found?', seen('"We had five beasts with his gold, and one did not care for the thorns. It went home. They had only to follow it back to us."')),
      ask(
        'on_the_way', 'What was it like, the way up?',
        seen('"We led the beasts across the plain of Nith, dressed as slaves, with nobody to see us, and he sang. Nobody sings here. I asked him to do it again."'),
      ),
    ],
    questions: [
      {
        id: QUESTION,
        when: [at(QUEST, 2)],
        asks: [
          seen('"It is a fine gate. Nobody has been able to tell me whose."'),
          seen('"I was asleep when they came for us. It was to be the last rest before the top. I should like to have the remainder of it."'),
          seen('She holds the torch out to one side, as far from herself as the arm will go. The fingers do not open. I do not think that they can.'),
        ],
        leave: 'I must think about it.',
        replies: [
          {
            id: 'without_you', say: 'And if nobody stands here?', asking: true,
            then: [seen('"Then he can pass, if he likes. And I can lie down."')],
          },
          {
            id: 'end',
            good: GOOD.silence,
            say: 'Give it to me. Your watch is over.',
            then: [
              seen('I have to open the fingers one after the other. In my hand the flame turns yellow, like anybody\'s, and then it goes out.'),
              seen('Her free hand goes up to where one touches the brow, to greet somebody. This time it finishes.'),
              seen('"Now look the other way, please. We are a proud family."'),
            ],
          },
          {
            id: 'hers',
            good: GOOD.silence,
            say: 'Keep it. But let it be your gate, and not theirs.',
            then: [
              seen('The arm comes in again. For a while the flame does not move at all.'),
              seen('"My family never guarded a gate. We owned one."'),
              seen('She turns round to the door, and the light goes slowly from the sill of it to the lintel. Then she straightens the mantle.'),
              seen('"This one will want sweeping."'),
            ],
          },
        ],
      },
    ],
  },

  mutters: [
    seen('A blue light goes from side to side before the gate, slowly. It comes no nearer.'),
    seen('The torch points past me, to the way by which I came. Somebody would like me to go home.'),
    seen('A hand goes up, stops in the air, and comes down again.'),
    seen('She makes no sound at all, not even the sleeves.'),
  ],
  hush: { when: [at(QUEST, 'done')] },
};
