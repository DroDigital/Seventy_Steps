/**
 * Zadok Allen, who wants one night's sleep (docs/IN_YOUR_CARE.md 4.3; what he asks, and the answer that begins it: asks/zadok.ts). He lies at the
 * end of the North Wharf, where there is only one way to come at a man, and the water; the jury that he always spoke of has sat on it at last, and
 * six people from the town come for him. They are no monsters. Whoever is beaten off picks up his hat and goes home.
 *
 * The tale's: that a jury could prove he "told things knowin' an' delib'rit", the two oaths, the bench at the fire station, and that nobody ever
 * found him. Ours: the wharf, the civil man, that it was tonight, and that the two from the fire station were sent as well.
 *
 * He goes there by himself, and out of sight, since the square and the wharf lie on the two sides of the town, and he sits up and waits. As long as
 * he is awake nobody comes. He lies down once one has spoken to him there. Data only.
 */

import { askedKey } from '../outsideKeys';
import { seen } from '../speech';
import type { Care, CareSpot } from './types';

// The pier is boards of four metres by twenty-three, and runs straight out to sea. All of it from the sign at the reef, which is the nearer of the two
const wharf = (past: number, side = 0): CareSpot => ({ sign: 'innsmouth_reef', off: [64 + past, 122 + side] }); // metres past the land's edge, and to the left of the pier's middle
const [SHORE, HEAD, OUT] = [wharf(3), wharf(18.8, 0.95), wharf(35, 4)]; // (he lies beside the bollards' line, his feet to the sea: careNight.ts)
const TOWN = ['innsmouth_hybrid', 'deep_one', 'dagon_priest'] as const;

export const ZADOK_CARE: Care = {
  id: 'zadok',
  who: 'zadok',
  sender: null,
  quest: 'till_the_tide_turns',
  mode: 'stays',
  halts: [{ id: 'wharf', at: HEAD, rise: SHORE, lead: 'lead' }],
  end: HEAD,
  trouble: { steps: 3, signs: ['hands_one', 'hands_two', 'hands_three'], minute: { half: 'half', late: 'late' }, hand: 'hold', eases: 8 },
  waves: [
    { id: 'apron', from: [SHORE], who: ['innsmouth_hybrid'], wants: 1 }, // in a carter's apron: straight past the investigator, at the sleeper
    { id: 'three', from: [SHORE, SHORE, OUT], who: ['innsmouth_hybrid', 'innsmouth_hybrid', 'innsmouth_hybrid'], wants: 1 }, // the second in a clerk's sleeves; the third swims in, and climbs up over the end; the harbour lamp goes out as he does
    { id: 'firemen', from: [SHORE, SHORE], who: ['innsmouth_hybrid', 'innsmouth_hybrid'], wants: 1 }, // the two who let him sit by the stove. After ten quiet seconds; one blow sends either home, or a word does (`others.firemen`)
  ],
  hush: ['p:innsmouth:33', 'p:innsmouth:45'], // (the two posts of the shore from which one hears a shot on the wharf)
  calls: { says: 'calls', sound: 'boards' },
  lost: {
    deed: 'lost_zadok',
    leaves: 'zadok_bottle',
    seen: 'lost',
    at: wharf(21.5, 1.2),
    back: { // nobody sent one: it is said aloud where the bottle stands. There is nobody there to be kind to, so it has no kinder way
      true: { say: 'I told you to sleep, Zadok. I said I would watch. They took you.', then: [seen('The water goes in under the planks, and draws out again.')] },
    },
  },
  gave: {
    deed: 'rest_zadok',
    seen: 'gave',
    lets: TOWN,
    back: { say: 'They asked me for you, Zadok. I said yes.', then: [seen('The water goes in under the planks, and draws out again.')] }, // (said there too)
  },
  stages: { 3: 'one_oath', 4: 'two_oaths', 5: 'three_oaths' },
  again: 'two_bottles',

  says: { // (what goes by the name of a change of the event Care, systems/gameEvents.ts, is said at it: calls, wakes, fell, kept)
    // at the wharf, awake, when one comes to him for the first time; and then, as he lies down
    greets: ["[low] Ye come, then. [pause] I'd a bet ye wouldn't."],
    lies: [
      "[low] They take a man by the heels. I seen it done. If they get me that far, don't stand there thinkin' about it. Grab holt.",
      "[wearily] Jest till the tide turns. Don't go off, now.",
      seen('He lies down on the planks with his bottle in the crook of his arm. He is asleep at once.'),
    ],
    // (instead of the first of the two, to whoever has gone so far)
    one_oath: ["[drowsily] One oath don't hurt a man's eyes any. Ye can still see 'em comin'."],
    two_oaths: ["[drowsily] Two of us on one wharf, and two oaths apiece. [wheezy laugh] Obed'd a been tickled."],
    three_oaths: ["[uneasily] I don't know that I ought to, with you settin' there. [pause] But I'm so tired."],
    // each time that they have had their hands on him, in his sleep
    hands_one: ["[mumbling] Leave off. I ain't done nothin'."],
    hands_two: ['[mumbling] That you, pa?'],
    hands_three: ["[half asleep] Who's got my feet?"],
    // his arms round the bollard
    half: ["[hoarsely] Leggo. Leggo o' me!"],
    late: ["[out of breath] I can't hold it."],
    held: ['[panting] They gone? [pause] Set where I can see ye.'],
    // a shot, or steel beside his ear
    woken: ["[startled] What's that? Who's there?", "[crossly] Can't a man SLEEP?"],
    // to whoever goes off; to whoever comes back, and to whoever fell
    calls: ["[calling] Hey! Where ye goin' to?"],
    wakes: ["[sourly] I been settin' here with my eyes open, same as any night."],
    fell: ["[hushed] I thought they'd got ye. [pause] I ain't slept a wink."],
    brings: ["[gruffly] That's yourn. I ain't touched it."], // (after `fell`, where he has the Echoes that were dropped)
    // the tide has turned: he has slept through, or he has not
    kept_slept: ['[yawning] Is it turned? [pause] Quietest night I had in eighty YEAR.', seen('He laughs out loud, and has to hold on to the bollard.')],
    kept: [seen('He looks at the planks, which are wet all the way along, and then at me.'), "[quietly] Well. [pause] It's turned."],
  },

  others: {
    civil: {
      who: 'civil_man',
      name: 'A man with his hat in his hand',
      lines: [],
      asks: {
        inquiries: [],
        questions: [
          {
            id: 'jury',
            asks: [
              "[politely] Good evening. It's about old Mr. Allen. We don't want any unpleasantness.",
              "[regretfully] He swore twice, and then he told. We've sat on it tonight, and nobody liked to. [hopefully] You were there. You could say that he was only drunk.",
              "[gently] Or we'd take him home. He won't be back, you understand. [kindly] You needn't see it. It's a fine night, for the water.",
            ],
            replies: [
              { id: 'drunk', say: 'He was only drunk.', then: ["[sadly] We thought you'd say so. [pause] We'll have to come for him, all the same."] },
              { id: 'asleep', say: 'He is asleep. Go home.', then: ["[politely] As you like. [pause] There'll be some of us along.", seen('He puts his hat on.')] },
              { id: 'the_water', say: 'Take him home, then. I will look at the water.', yields: 'zadok', deed: 'rest_zadok', then: ["[relieved] That's good of you. [pause] Mind the edge, there. It's wet."] },
            ],
          },
        ],
      },
      design: {
        voice: 'A New England townsman of sixty in 1928, a vestryman and shopkeeper of a small decayed seaport, speaking for his neighbours on a painful errand. A soft, level baritone, a little thick and wet at the back of the throat, with an old coastal Massachusetts accent worn smooth. Unhurried, considerate, truly sorry about it, and quite sure. He never threatens and never lowers his voice for effect. Every word clear. Perfect audio quality, a close and dry studio recording.',
        sample: "Good evening. It's about old Mr. Allen. We don't want any unpleasantness. He swore twice, you see, and nobody likes to. We would only take him home. Mind the edge, there. It's wet.",
      },
    },
    firemen: {
      who: 'fireman',
      name: 'One of the two from the fire station',
      lines: ['[miserably] We got nothing against him.'], // as they come
      asks: {
        inquiries: [
          {
            id: 'speaks', say: 'He speaks of you.', once: true, told: askedKey('zadok', 'firemen'),
            then: ['[after a moment] What does he want to do that for?', seen('They look at each other. They go back along the planks, and one of them is carrying his hat.')],
          },
        ],
        questions: [],
      },
      design: {
        voice: 'A big, slow New England man of forty in 1928, who has the night watch at the fire station of a small decayed seaport and would much rather be back at its stove. A low, hoarse, slightly bubbling bass with a cough in it, broad coastal Massachusetts vowels, few words and all of them unwilling. Shy, ashamed, kind. Never menacing. Every word clear. Perfect audio quality, a close and dry studio recording.',
        sample: "We got nothing against him. He sets by the stove, winters, and he don't take up no room. What does he want to do that for? I told them I didn't like it. Nobody likes it.",
      },
    },
  },

  reads: {
    lead: 'Zadok is at the end of the North Wharf, under the harbour lamp.',
    hold: 'Hold on to him',
    two_bottles: 'There are two bottles by the bollard. One of them has been in the water.', // in another journey, as he lies down
    lamp: 'The harbour lamp goes out.',
    quiet: 'There is nobody on the planks. He is snoring.',
    turns: 'The tide turns. Under the planks it sounds like one long breath.',
    lost: 'There is hardly a splash. They stand a little, with their hats on, and then they go back along the planks, one behind the other. Nobody is snoring.',
    gave: 'It is a fine night, and the sea is quite smooth. Behind me a good many people are walking on the planks, and taking care about it. When I turn round there is nobody.',
  },
};
