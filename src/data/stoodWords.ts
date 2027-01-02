/**
 * What is written of each of those he stood by (2027-01-02; docs/OUTSIDENESS.md 8.1): one line under their name on the page *Those I stood by*, in
 * his own hand, and one more where he had wronged them and went back. Each is the thing itself, as it happened, and could be said of nobody else:
 * never what it was worth, nor that it was good.
 *
 * `did` is by the key it is kept by (data/outsideKeys.ts), what weighs most first: of two things he did for somebody the first that is told
 * stands there. `right` is by the deed that was turned (data/deeds.ts). tests/stoodWords.test.ts goes through every way onto the page there is, and
 * fails for one without a line. What small thing is drawn beside each name is `mark` (ui/stoodMarks.ts). The demo keeps whoever can be spoken with
 * in it (tools/demo/rules/outside.ts). The names of this page and its foot are systems/stoodPage.ts's. Data only.
 */

import { chalkDeed } from './deeds';
import { askedKey, keptKey, replyKey } from './outsideKeys';

/** The small things in the margin, each of them somebody's own; and the one for whoever has none. */
export type StoodMark =
  | 'usual' | 'cup' | 'chalk' | 'lamp' | 'horseshoe' | 'whistle' | 'letters' | 'chair' | 'bar' | 'print' | 'boot' | 'cylinder' | 'anchor' | 'pane' | 'key'
  | 'bell' | 'tally' | 'tube' | 'plug' | 'shuttle' | 'glove' | 'roof' | 'bull' | 'watch' | 'stub' | 'carkey' | 'necktie' | 'cabbage' | 'head' | 'figs'
  | 'knocks' | 'tripod' | 'reed' | 'cat' | 'lenses' | 'box' | 'bottle' | 'pencil' | 'pipe' | 'hat' | 'bag' | 'viol';

export interface StoodWords {
  mark: StoodMark;
  did?: readonly (readonly [key: string, line: string])[];
  right?: Readonly<Record<string, string>>;
}

export const STOOD_WORDS: Readonly<Record<string, StoodWords>> = {
  // --- the university and Arkham
  peaslee: {
    mark: 'cup',
    did: [
      [replyKey('peaslee', 'pale', 'told'), 'I told him what I had had for supper, down to the bad coffee. He listened as if it were evidence.'],
      [askedKey('peaslee', 'pale_back'), 'I went back and told him what I had seen. He had left a line free for it in his notes.'],
    ],
  },
  gilman: {
    mark: 'chalk',
    did: [
      [replyKey('gilman', 'sleep', 'sit_up'), 'I said that I would sit up with him, and I did. He did not go anywhere.'],
      [replyKey('gilman', 'pale', 'told'), 'He had lost some hours too, and was ashamed of being glad. He gave me the place by the wall.'],
      [askedKey('gilman', 'pale_back'), 'I owned that I was burnt on the one side. He had been keeping some bread for me.'],
    ],
    right: { left_gilman: 'I came back, and sat where he could see the lamp. He fell asleep in the middle of a sum.' },
  },
  morgan: {
    mark: 'lamp',
    did: [
      [replyKey('morgan', 'wrist', 'signed'), 'He asked whether I had read it first. I said nothing, and he dressed the wrist.'],
      [replyKey('morgan', 'pale', 'told'), 'I could not say how many hours it was. He wrote that down, and I sat there until my hands were warm.'],
      [askedKey('morgan', 'pale_back'), 'He had me down in his book as tired. I had him strike it out.'],
    ],
    right: { a_rat: 'I told him that it was not a rat. He had kept the lamp turned up.' },
  },
  herrero: {
    mark: 'bell',
    did: [
      [replyKey('herrero', 'bottle', 'pour_away'), "I poured the doctor's bottle into the gutter. It had cost her four dollars."],
      [replyKey('herrero', 'pale', 'told'), 'She put chocolate out on the step, and I looked the other way while she opened. The spoon stood up in it.'],
      [askedKey('herrero', 'pale_back'), 'I told her that it had been something after all. She let me sit on her step and not talk.'],
    ],
    right: { cold_doctor: 'I said that I ought not to have gone up with the bottle. She had advice for me, for the next time.' },
  },
  comte: {
    mark: 'tally',
    did: [
      [replyKey('comte', 'pale', 'told'), 'I had stood for eleven minutes at his door and knew of one. He passed the others out to me on a slip of paper.'],
      [askedKey('comte', 'pale_back'), 'I told him what had taken my breath. He had kept my eleven minutes for me.'],
    ],
    right: { [chalkDeed('comte')]: 'I drew the sign on his door again. He had begun to count, since it was gone.' },
  },
  assistant: {
    mark: 'tube',
    did: [
      [replyKey('assistant', 'pale', 'told'), 'I said that he would not believe me. He said that I had no idea what he believed, and passed me out some brandy.'],
      [askedKey('assistant', 'pale_back'), 'I owned that it was not the stairs. He had not written them down.'],
    ],
    right: { [chalkDeed('assistant')]: 'I drew the sign on his door again. He had let the tap run, so as not to hear.' },
  },
  operator: {
    mark: 'plug',
    did: [
      [replyKey('operator', 'pale', 'told'), 'She has plugged me in, with nothing at the other end. One of the lights on her board is me.'],
      [askedKey('operator', 'pale_back'), 'She said that I had rung off too quickly. Now one of the lights on her board is me.'],
    ],
    right: {
      at_rest: 'I told her that the hand was mine, and the letter was not. She had noticed that it never asked how she was.',
      [chalkDeed('operator')]: 'I drew the sign on her door again. She had been keeping her voice down, and did not know who for.',
    },
  },
  mazurewicz: {
    mark: 'shuttle',
    did: [
      [replyKey('mazurewicz', 'pale', 'told'), 'We said a prayer, and said it loud. I did not know the words. The neighbours beat on the wall.'],
      [askedKey('mazurewicz', 'pale_back'), 'I told him that it was no song. We prayed until somebody beat on the wall.'],
    ],
  },
  ammi: {
    mark: 'glove',
    did: [
      [replyKey('ammi', 'pale', 'told'), 'I told him the colour of my sleeve, and my glove, and the mud on it. He said each of them over after me.'],
      [askedKey('ammi', 'pale_back'), 'I told him that I had looked up. He asked me what colour my glove was, and it was the same as the last time.'],
    ],
    right: { lost_surveyor: "I told him how it was with the surveyor. The muffler hangs by Ammi's stove." },
  },
  robber: {
    mark: 'roof',
    did: [
      [replyKey('robber', 'jade', 'here'), 'I held the jade up to his window, and then I kept it on me. He need not have it in the house again.'],
      [replyKey('robber', 'jade_late', 'here'), 'I held the jade up to his window, and then I kept it on me. He need not have it in the house again.'],
      [replyKey('robber', 'pale', 'told'), 'He watched the roofs for me while I walked down to the corner. He did not rap.'],
      [askedKey('robber', 'pale_back'), 'I said that it was no bat. He watched the roofs for me as far as the corner.'],
    ],
    right: {
      amulet_kept: 'I showed him the jade after all. He had got as far as thinking that it was only him.',
      [chalkDeed('robber')]: 'I drew the sign on his door again. Something had been scratching there, and he had called out that nobody was in.',
    },
  },
  manton: {
    mark: 'bull',
    did: [
      [replyKey('manton', 'pale', 'told'), 'I had no word for it, and he said that there was none. Then he tore up his letter to the school board. It had a bull in it.'],
      [askedKey('manton', 'pale_back'), 'I said that it was not a cloud. He tore up the letter with the bull in it, and will write them another.'],
    ],
  },
  elwood: {
    mark: 'watch',
    did: [
      [replyKey('elwood', 'leaf', 'here'), "I gave him the leaf with Gilman's name on it. It did not want to burn, and he stood by the stove until it had."],
      [replyKey('elwood', 'pale', 'told'), "I keep turning toward it, and I told him so. He gave me Walter's flour, to put down round the bed."],
      [askedKey('elwood', 'pale_back'), 'I went back and told him. He had stayed up, in case.'],
    ],
    right: {
      kept_leaf: 'I told him that I had the leaf. So he had been awake that night, and he was glad to know it.',
      [chalkDeed('elwood')]: 'I drew the sign on his door again. He had put his chair against it, and did not dare to sit in it.',
    },
  },
  surveyor: {
    mark: 'tripod',
    did: [[keptKey('surveyor'), "I had him by the arm from the well as far as Ammi's lamp. He said that he had got quite comfortable there."]],
  },
  // --- Innsmouth, Dunwich, Providence, Vermont
  zadok: {
    mark: 'whistle',
    did: [[keptKey('zadok'), 'He slept on the wharf, and I watched. When the tide had turned he was still there.']],
  },
  casey: {
    mark: 'bag',
    did: [[keptKey('casey'), 'We lay in the brambles while they went by, and I kept my hand between his shoulders. He did not look up.']],
  },
  derby: {
    mark: 'knocks',
    did: [[replyKey('derby', 'himself', 'three_and_two'), 'I said: three and two. Somebody knocked, on the inside, and it was a long time before the two.']],
    right: { himself_again: 'I said that it was not he who had asked me. He had heard it all, and could not knock.' },
  },
  curtis: {
    mark: 'bar',
    did: [[replyKey('curtis', 'earl', 'not_yet'), 'He asked whether it was quiet. I said no, and he went and told Earl Sawyer so, through the boards.']],
    right: { quiet_now: 'It was not quiet, and I had no business to say so. He had given Earl Sawyer my word for it.' },
  },
  derussy: {
    mark: 'necktie',
    right: { [chalkDeed('derussy')]: 'I drew the sign on his door again. He had had to tie the latch down with his necktie.' },
  },
  willett: {
    mark: 'chair',
    did: [[replyKey('willett', 'grave', 'a_grave'), 'I told him what was said at the last. So there had been nobody in there but Curwen, and he could sit down.']],
    right: { no_word_of_it: 'I told him after all what Curwen had said. He knows how one stands while one is telling the other thing.' },
  },
  ward_father: {
    mark: 'hat',
    did: [[keptKey('ward_father'), 'I kept the light on him, and off the holes, as far as the cellar stairs. At the top he put his hat straight.']],
  },
  merluzzo: {
    mark: 'stub',
    did: [
      [replyKey('merluzzo', 'candle', 'here'), 'I brought him the great candle. He had me hold my hand in the light of it, and it was gold.'],
      [replyKey('merluzzo', 'candle_late', 'here'), 'I brought him the great candle. He had me hold my hand in the light of it, and it was gold.'],
    ],
    right: { candle_kept: 'I gave him his candle. He had smelled the honey through the slot, and put it down to hunger.' },
  },
  czanek: {
    mark: 'carkey',
    right: { [chalkDeed('czanek')]: 'I drew the sign on his door again. He had been sitting there with the key of the car in his hand.' },
  },
  lillibridge: {
    mark: 'pencil',
    right: { fair_copy: 'I told him all of it again. He tore out the fair copy, and licked his pencil.' },
  },
  wilmarth: {
    mark: 'letters',
    did: [[replyKey('wilmarth', 'proofs', 'leave_them'), "I said that he should keep Akeley's letters. Whoever had asked for them could not spell Akeley."]],
    right: { proofs_returned: 'I said that I should never have taken the letters up. He is writing them out again, from May, when all the dogs were alive.' },
  },
  munroe: {
    mark: 'cabbage',
    right: { [chalkDeed('munroe')]: 'I drew the sign on his door again. It had smelled of fresh earth in there, and he keeps no flowers.' },
  },
  // --- the ice, the sand, and what lies under
  dyer: {
    mark: 'print',
    did: [[replyKey('dyer', 'prints', 'print'), 'I said that he should print all of them, though it finishes him as a geologist. He went to get the trays out.']],
    right: { kept_back: 'I said that I was wrong about the photographs. He had left the trays standing out the whole time.' },
  },
  nathaniel: {
    mark: 'boot',
    did: [[keptKey('nathaniel'), 'I went ahead of him, and saw to it that nothing was loud. When he woke he asked me where his boots were.']],
  },
  khephnes: {
    mark: 'reed',
    right: { second_column: 'I said what I had been given, and what was asked for it. He has ruled the second column again.' },
  },
  zamacona: {
    mark: 'cylinder',
    did: [[replyKey('zamacona', 'report', 'carry_it_up'), 'I said that it must go up, and be read in Spanish, where nobody will believe it. He screwed the cap tight.']],
    right: { report_taken: 'I owned that I was wrong about Tsath. He is writing it again, and this time he leaves out which door.' },
  },
  // --- the dream, the sea, and farther out
  kuranes: {
    mark: 'horseshoe',
    did: [[replyKey('kuranes', 'clerk', 'send_him'), 'I asked him to send the clerk home to his bed. He was sorry to. He had been hearing about the trams.']],
    right: { the_clerk: 'I said that I was wrong about the clerk. He had kept a horse saddled, ever since he came.' },
  },
  sculptor: {
    mark: 'head',
    right: { [chalkDeed('sculptor')]: 'I drew the sign on his door again. There had been a whine in one corner, and he had moved his chair.' },
  },
  ilarnek: {
    mark: 'figs',
    right: { [chalkDeed('ilarnek')]: 'I drew the sign on his door again. Something had been at the figs, and had put the lid back on.' },
  },
  general: {
    mark: 'cat',
    right: { they_laughed: 'I told him that the zoogs had bitten all three feathers, and that nobody laughed. He had had his supper by then.' },
  },
  johansen: {
    mark: 'anchor',
    did: [[replyKey('johansen', 'paper', 'keep_it'), 'I said that nobody gets his paper but his wife. It is to lie in the drawer with the good tablecloth.']],
    right: { paper_given: 'He told me all of it again, from Auckland on, and I wrote. At the last leaf he spelled the names for me.' },
  },
  akeley: {
    mark: 'pane',
    did: [[replyKey('akeley', 'george', 'not_him'), 'I wrote to his son that it is not he who sits in the chair. I put in the dog that got up on the roof.']],
    right: { george: 'I wrote to his son again, and not that he was well. I put in the window panes, and that they rattle.' },
  },
  b67: {
    mark: 'lenses',
    did: [[keptKey('b67'), 'I carried him on my back as far as the sign, and told him what it was like.']],
    right: { lent_out: 'I had him take my name off the label. He told them that I was fond of walking.' },
  },
  carter: {
    mark: 'key',
    right: { only_offered: 'I told him the whole of what I had been offered. It was longer than his.' },
  },
  zebulon: {
    mark: 'pipe',
    right: { come_in: 'I said it by the altar, aloud, to the root he had been sitting on.' },
  },
  edmund: {
    mark: 'box',
    right: { box_unlocked: 'I said that he should lock the box after all. He had had his hand flat on the lid ever since I went.' },
  },
  sngac: {
    mark: 'bottle',
    right: { bottled: 'I said what a stopper is for, and drew it. There is a light again at the edge of the dance.' },
  },
  zann: {
    mark: 'viol',
    did: [[keptKey('zann'), 'I saw to the candles and the shutter, and he played. Afterwards he wrote one word for me: Morgen.']],
  },
};

/** What is written of somebody; nothing, of whoever can come to the page by no way there is. */
export const stoodWords = (who: string): StoodWords => STOOD_WORDS[who] ?? { mark: 'usual' };
