/**
 * Curtis Whateley, of "The Dunwich Horror", "of the undecayed branch": he sold the old wizard two cows, and he held the telescope on the day three
 * men went up Sentinel Hill, and what he saw through it had his family's face. He wants to have nothing to do with that house, and has always been
 * asked about it. Only he can tell what it is to be kin to such a thing and no worse for it: the blood never asked for anything, somebody had to go
 * up and ask. Earl Sawyer, who had the telescope before him, is a grown man alone in his barn: whoever sends him out of it too early has him back alive,
 * and no more than that (nobody dies in the background: docs/IN_YOUR_CARE.md). What the three men did on the hill was in September;
 * now it walks again. What there is between Curtis and the old wizard is in placePeople/old_whateley.ts. Data only.
 */

import { GOOD } from '../outside';
import { deedKey, heardKey, replyKey, turnedKey } from '../outsideKeys';
import { ask, at } from '../topics';
import { ASK_HORROR, ASK_SKY } from './common';
import type { Asks } from './types';

const [ID, HORROR, WILBUR, GORGON] = ['curtis', 'dunwich_horror', 'wilbur_whateley', 'medusa_gorgon'];
const LIE = 'quiet_now';
const WAIT = replyKey(ID, 'earl', 'not_yet');

export const CURTIS: Asks = {
  inquiries: [
    // (not before he has said what came of it: till then neither of them knows)
    {
      id: 'earl_back', say: 'It was not quiet. I had no business to say so.', turn: LIE, told: [replyKey(ID, 'earl', 'quiet'), heardKey(ID, 'the_cows')],
      then: ['[flatly] No. [pause] He asked me through the door, was I sure. [low voice] I told him YOU was.'],
    },
    // (it is unseen until the powder is on it: systems/signatures/dunwichHorror.ts. Its legs draw up, half shut, before they tread: data/bossMovesMiddle.ts,
    // dunwich_tread, and dunwich_tread_2 again after it. One roll as the foot goes up meets the first only, two meet both)
    {
      ...ask('horror', ASK_HORROR, "[low voice] Get the powder on it, and watch the legs. They half shut up when it goes to step. [urgent] Roll clear when you see that. Then do it AGAIN. It treads twice, like a man puttin' out a match."),
      first: true, alive: HORROR,
    },
    // (bossMovesMiddle.ts: wilbur_hands is a grab, which no guard holds, and a shot while he reaches breaks it off)
    {
      ...ask('horror_wilbur', ASK_HORROR, "[low voice] Wilbur's to home again, up at the farmhouse. He's got arms on him longer'n the sleeves, and you can't hold 'em off. Shoot while he's REACHIN'. He'll pull 'em in."),
      first: true, slain: HORROR, alive: WILBUR,
    },
    // (data/entities/named.ts: medusa_gorgon is weak to silver; data/wares.ts: he sells it)
    {
      ...ask('horror_gorgon', ASK_HORROR, "[low voice] The lady up at Riverside. I've heard hair draggin' on the porch boards, and nobody walkin'. Ma says silver, for her kind. I've got some, under the shells."),
      first: true, slain: [HORROR, WILBUR], alive: GORGON,
    },
    ask(
      'glass', 'Has anybody ever seen it?',
      "[uneasily] I have. In September, when them three professors went up and finished it, they SAID. They throwed a powder on it, and I had the spyglass. [pause] Bigger'n a barn, and all made of ropes. I dropped the glass in the mud.",
      "[very quietly] It had half a face on, up top. Yards across. No chin to it. [pause] We none of us got much of a chin.",
    ),
    ask(
      'blood', 'Are you afraid of the blood in you?',
      "[slowly] I was, a spell. Then I thought, the old wizard and me had the one great-grandpa, and all HE ever raised was turnips. It ain't the blood. The old man had to go up there and ASK for it.",
    ),
    ask(
      'birds', 'What do the whippoorwills wait for?',
      "[low voice] Somebody that's goin'. They set outside the window and get in time with your breath, so's to catch you when it stops. [pause] Ma says, if you wake up and they're at it, breathe UNEVEN.",
    ),
    { ...ask('sky', ASK_SKY, "[uneasily] My dog did. He went in under the porch like a shot, and I went in after him."), claimed: true },
  ],

  questions: [
    {
      id: 'earl', again: true, alive: HORROR, when: [at('dunwich', 0)],
      asks: ["[worried] Earl Sawyer's been two nights shut in his barn, with his cows all OUTSIDE of it, bawlin' to be milked. [pause] The birds ain't started up. He'll come out, if I tell him it's quiet. Is it?"],
      replies: [
        { id: 'quiet', say: 'It is quiet now. He can come out.', deed: LIE, then: ["[relieved] I'll go down and holler to him. He's awful fond of them cows."] },
        {
          id: 'not_yet', good: GOOD.betrayal, say: 'No. Tell him to stay in, and to bar the door.', stood: true,
          then: ["[heavily] He won't thank me. [pause] They'll go dry on him. [gruffly] All right. I'll tell him through the boards."],
        },
        {
          id: 'what_he_saw', asking: true, say: 'What did he see?',
          then: ["[low voice] Grass. He had the spyglass ahead of me, in September, and he seen the grass lay down, and nothin' there to do it. There's an awful lot of grass between him and them cows."],
        },
      ],
    },
  ],

  remarks: [
    { id: 'the_cows', told: deedKey(LIE), untold: turnedKey(LIE), just: false, lines: ["[flatly] Earl went out to see to the cows. [pause] He's to our place now. Ma feeds him with a spoon. [flatly] The cows are all right."] },
    { id: 'knothole', told: WAIT, alive: HORROR, just: false, upto: 4, lines: ["[dryly] I milked Earl's cows for him. He told me how, the whole time, out of a knothole."] },
    { id: 'came_out', told: WAIT, slain: HORROR, just: false, upto: 4, lines: ["[warmly] Earl's out. He went straight across the grass and stood in with the cows. He ain't come away yet."] },
    { id: 'by_himself', untold: [WAIT, deedKey(LIE)], slain: HORROR, again: true, just: false, upto: 4, lines: ["[dryly] Earl come out by himself, when the birds quit. He walked round the grass."] },
    { id: 'the_dog', from: 2, upto: 2, lines: ["[uneasily] That's Mamie Bishop's dog. He starts up when you come over the bridge. [pause] He used to do it for Wilbur."] },
    { id: 'buttons', from: 3, upto: 3, lines: ["[quietly] You're keepin' that coat done up. I ain't sayin' nothin'. But folks here notice buttons."] },
    { id: 'the_fox', from: 4, upto: 4, lines: ["[low voice] That fox come right up to you. They do that for him that's been callin' at the farms."] },
    { id: 'the_wall', from: 5, lines: ["[from farther off] Stop back of the wall there, on account of the cows. [pause] I ain't goin' in. I've talked to kin over a wall before."] },
  ],
};
