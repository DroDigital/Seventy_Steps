/**
 * The man who tells "The Colour Out of Space" and gives no name, back at the well with a level on three legs, for one more figure
 * (docs/those_who_wait/surveyor.md). He came to see how Ammi Pierce was. He is not afraid of anything, and that is what is the matter with him.
 * From the moment one has his arm he is in the investigator's care: careFolk/surveyor.ts has the way, and docs/IN_YOUR_CARE.md 4.1 the whole of it.
 *
 * He stands here whether the thing in the well has been put down or not: the tale has "this last faint remnant" of it down there in any case. The
 * demo has all of this, and nothing in it names a place beyond Arkham.
 */

import { careKey, keptKey, lostKey, replyKey } from '../outsideKeys';
import { CARE_QUESTS } from '../questsCare';
import { seen } from '../speech';
import { ask, asks, at } from '../topics';
import type { PlacePerson } from './types';

const [ID, QUEST, WELL, MUFFLER, BOOK] = ['surveyor', 'one_more_reading', 'arkham_blasted_well', 'surveyors_muffler', 'field_book'];
const RESERVOIR = at('reservoir', 'done');
/** He has stopped in the dead orchard, and an arm is not enough: set by whoever walks him there (systems/care), and over with any answer. */
const ORCHARD = careKey(ID, 'orchard');
const ASKED = careKey(ID, 'asked');
const answered = ['supper', 'muffler', 'pierce'].map((r) => replyKey(ID, 'four', r));

export const SURVEYOR: PlacePerson = {
  id: ID,
  name: 'The Surveyor',
  title: 'Of the New Reservoir',
  region: 'arkham',
  at: [{ poi: WELL, spot: [-4.6, -3.6], face: 0.66, untold: [keptKey(ID), lostKey(ID)] }], // (beyond the well, as one comes down from Ammi's lamp, and looking across it)
  body: { kind: 'person', look: { coat: 'rust', hat: 'fedora', hair: 'dark', stoop: 0.1 }, figure: ID },
  act: { kind: 'own', calm: true },
  hail: 'A man with a brass instrument',
  light: 'lantern',
  placeSays: [
    { told: lostKey(ID), line: 'The instrument is still standing there, on its three legs. It has kept its level.' },
    { told: keptKey(ID), line: 'Three small holes in the dust, and a great many footprints going round them.' },
  ],
  quest: QUEST,
  tale: CARE_QUESTS[QUEST]!,
  things: {
    [MUFFLER]: { poi: '', name: 'A Striped Muffler', found: 'Blue and white, and knitted by hand. The stripes get narrower toward one end. There is a pencil in it.' },
    [BOOK]: { poi: '', name: "The Surveyor's Field-Book", found: 'There is one figure on the page. It is on the page before that, and on the one before.' },
  },

  leads: [
    {
      by: 'ammi',
      asks: [
        {
          id: 'fellow',
          say: 'Is there somebody down by the well?',
          first: true,
          when: [RESERVOIR, at(QUEST, 'unstarted')],
          starts: QUEST,
          marks: WELL,
          then: [
            "[uneasily] There's a fellow, with a brass thing on three legs. Come to see how I was, he says. He's a civil man.",
            "[quietly] I called to him to come up. He called back that he'd just the one more to do. [pause] I know what that is.",
            "[firmly] Don't you fetch him past the well. There's a way back of the walls, and up through the trees. I took six men out by it, once.",
            "[ashamed] I didn't go down to him. I'm telling you, so you'll know. I did NOT go down.",
          ],
        },
        { id: 'fellow_go', say: 'Where is he standing?', when: [RESERVOIR, at(QUEST, 0)], marks: WELL, then: ["The far side of the well. [firmly] Go round it. And come back round it."] },
        { id: 'fellow_met', say: 'I have spoken with him.', when: [RESERVOIR, at(QUEST, 1)], then: ["[anxiously] Was he cheerful? [pause] Nahum got so he didn't mind it."] },
        { id: 'fellow_now', say: 'Is he still with you?', told: keptKey(ID), then: ["[mildly] He's measuring the kitchen. [pause] He's all right. He writes it down, and then he comes and has his supper."] },
      ],
      after: [
        { told: keptKey(ID), lines: [seen('There are two voices behind the door, and one of them is explaining something.'), '[dryly] I give him a cup of water. He looked at it some, and set it down.'] },
        { lines: ["[gently] You'll have done what you could."] },
      ],
    },
  ],

  topics: [
    { told: ORCHARD, untold: answered, lines: ["[reasonably] One ought really to have four, you know. With three there's always one that's out by itself."] }, // (and he asks: `four`)
    { told: ASKED, lines: ["[pleasantly] After you. [pause] No, do. I'm just behind."] },
    { when: [at(QUEST, 1)], lines: [seen('His notebook is thicker. There is the same figure on every page of it.'), "[pleasantly] Oh, hello again. I've just the one more to do."] },
    ...asks(QUEST, [
      seen('A man in a canvas coat is bending to a brass instrument on three legs. He lifts a hand to nobody, writes something down, and blows on his fingers.'),
      "[pleasantly] Good evening! Would you mind the legs? [pause] Thank you so much. It takes me a quarter of an hour to get her level.",
      "I measured all this for the reservoir. I've given it up since, and very glad to be out of it. [lightly] But there's an old man up the road who ought to be looked in on.",
      "I was to write to the chief engineer about him, and I thought that it would be civiller to come. [brightly] It was still light, I had an hour, and there's one figure here that I've never been easy about.",
    ]),
  ],

  asks: {
    inquiries: [
      { ...ask('figure', 'Which figure is it?', "[eagerly] From that tree to where the grey begins. A hundred and sixty feet and four inches, it was. And now it's a hundred and sixty and THREE. [pause] One doesn't lose an inch."), untold: ASKED },
      { ...ask('afraid', 'Were you not afraid to come back?', "[cheerfully] Horribly, all the way out in the motor! [pause] It's quite gone off."), untold: ASKED },
      { ...ask('pierce', 'Do you know Ammi Pierce?', "[warmly] He told me the whole of it, on his step, with his finger up. I was back at my hotel before the stars came out. One didn't care to be under them, after that."), untold: ASKED },
      { ...ask('dark', 'It has been dark for a long time.', '[surprised] Has it? [pause] So it has. I thought that it was the lens.'), untold: ASKED },
    ],
    questions: [
      {
        id: 'four', told: ORCHARD,
        asks: ["[pleasantly] No, do go on up. I'll be along directly."],
        leave: 'I can wait.',
        replies: [ // (any of them will do)
          { id: 'supper', say: 'When did you last eat?', then: ["[considering] I had a sandwich, on the train. [pause] It's in my pocket. [surprised] It's the WHOLE sandwich."] },
          { id: 'muffler', say: 'Who knitted you that muffler?', then: ["[warmly] My sister. She was short of the blue, and it had to go in stripes. [pause] She'll be wondering where I've got to."] },
          { id: 'pierce', say: 'Has anybody looked in on Mr. Pierce?', then: ['[stopping short] Good LORD. [quickly] No. No, and I came out here on purpose.'] },
        ],
      },
      {
        id: 'arm', when: [at(QUEST, 1)], untold: ASKED,
        asks: ["[amused] They tell me that I shall turn grey, and then I shan't want to go. You must say if you see it."],
        leave: 'I will let you finish.',
        replies: [{ id: 'take_it', say: 'You are coming with me. Take my arm.', cares: ID, then: ['[politely] Must I? [pause] Well, if somebody is waiting. One can always do it again.'] }],
      },
    ],
  },

  mutters: ["[absently] Thank you. That will do nicely.", '[under his breath] And one more, and then up the hill.', seen('He writes a figure down, looks across at the well, and bends to the eyepiece again.')],
  hush: { told: ASKED },
  design: {
    voice: 'An educated Boston man of thirty-five, an engineer, in 1928. A light, clear tenor-baritone, quick and friendly, with good old New England vowels: the pleasant voice of somebody explaining a thing that interests him to somebody who is being kind about it. Exact, cheerful, a little absent, a little deaf to what one says. He is never frightened and never sounds strange. When he ought to be frightened he is only comfortable. Every word clear. Perfect audio quality, a close and dry studio recording.',
    sample: "Good evening! Would you mind the legs? Thank you so much. It takes me a quarter of an hour to get her level. There is one figure here that I've never been easy about, and then I'll come straight up the hill.",
  },
};
