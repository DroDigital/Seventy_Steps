/** What the people shut in say, of Innsmouth, Dunwich, Vermont and the dream lands: as speechShutIns.ts, whose header says how the lines are written. Data only. */

import type { Through } from './speechShutIns';

export const FAR_THROUGH: Readonly<Record<string, Through>> = {
  // ---- Innsmouth. Two speak behind this door with one mouth: Edward, frightened, and what wants him, which is only bored
  derby: {
    ask: [
      '[frightened] Three knocks. [pause] I always gave Dan three, and then two, so he\'d know it was me. [pause] Never mind. You\'re not HER.',
      '[shakily] I\'m Edward Derby. I say it often. I married Asenath Waite, and it was never Asenath. It was her father, old Ephraim, in his own daughter\'s body, and he wants mine next, because it\'s a man\'s, and because I\'m weak.',
      '[coldly] There is nothing the matter here. My husband is a nervous man. Go home.',
      '[gasping] That was him. You heard him. He can reach this far. There are six men in this town who fetch me back each time I run. Please. Before it isn\'t ME who answers.',
    ],
    wait: ['[coldly] Nobody in this house wants anything. Thank you.', '[whispers] Six of them. Please. I haven\'t got long.'],
    back: [
      '[breathless] They\'ve stopped walking past. I could go. I could go right now. I\'ve got my hand on the knob.',
      '[despairing] It won\'t turn. You see? He only has to lean on me a little.',
      'He\'s in his own old house, the one that stands by itself, out past the last of the streets. Kill him whatever face he\'s wearing. Don\'t stop because it\'s hers. [sadly] She\'s been dead since before I met her.',
    ],
    still: 1,
    done: [
      '[joyfully] I knocked on my own door, just now, from the inside. Three and two. Nobody answered but me. I was so happy I had to sit down.',
      'If you knock at the captain\'s widow\'s, down at the end of the town, [softly] go gently. She has a rope under her bed, and she won\'t look at it.',
    ],
    already: ['I\'ve been Edward since Tuesday. The WHOLE time. You went to the Waite house? [softly] Take this. It was her dowry, or his.'],
  },
  widow: {
    ask: [
      '[flatly] The tide\'s in. I don\'t answer the door when the tide\'s in. [pause] You\'ve got dry shoes? All right.',
      '[wearily] My husband caught a thing off Martin\'s Beach, fifty foot long, with one eye. He had it stuffed, and charged a quarter to see it. The professors said it was only a few DAYS old.',
      '[quietly] Its mother came. There was a cry out at sea, so they threw a line, and twelve strong men took hold. They couldn\'t pull it in, and then they couldn\'t let go. They walked out into the water, holding that rope, all in step.',
      '[tired] I haven\'t slept since. If you have any laudanum, put it through the letter slot, and I\'ll tell you how she does it.',
    ],
    wait: ['A drop of laudanum, that\'s all. I\'ll wait. [wearily] I\'ve got very good at waiting.'],
    back: [
      'God bless you. That\'s one night. [voice cracking] That\'s one whole NIGHT.',
      '[low voice] It\'s her eye. She comes in to the beach and looks at you, and then your hands aren\'t your own. Look at anything else. Her teeth. The foam. Your own two feet.',
      'Fifty foot, that was the BABY. [earnestly] You\'ll remember that, won\'t you?',
    ],
    still: 1,
    after: ['Martin\'s Beach, by the old inn. If you find a rope in your hands, [firmly] let go of it.'],
    done: [
      '[softly] I dreamt that he let go. He came up the beach with his boots full, and asked what was for supper.',
      'If you\'re going inland, there\'s an old gentleman near Dunwich, by the stones, who talks through his door about a picture. [gently] Somebody should ask him what\'s on it.',
    ],
    already: ['The tide went out and it STAYED out. I know who I have to thank. [quietly] Here. It\'s quarters, mostly.'],
  },
  // ---- Dunwich
  derussy: {
    ask: [
      '[courteously] You\'ll forgive my not opening. There\'s a thing hereabouts that goes by the sound of a latch.',
      'Antoine de Russy. My boy Denis brought home a bride from Paris, Marceline, with the finest head of hair I ever saw. It was longer every morning. [uneasy] It moved when there wasn\'t any wind.',
      'A friend of his painted her. When Denis saw that picture, he saw what he had married. [heavily] I buried them under the cellar floor, with lime, and burned the house down over them. The HAIR wouldn\'t burn.',
      'Now somebody\'s got the picture out, and hung it on the stones up on Round Mountain, where it can see the hills. Bring it to me, rolled, with the paint side in. Don\'t look to see if it\'s as good as they say. [pause] It is.',
    ],
    wait: ['[dryly] The stones on Round Mountain. Walk up to it from behind, if it has a behind tonight.'],
    back: [
      'Under the door with it. [exhales] Yes. That\'s Marsh\'s work. He told me he put the eyes in last, and couldn\'t sleep in the room after.',
      'There it goes, on the fire. You hear that? [whispers] Paint doesn\'t HISS like that.',
      '[gravely] She\'ll have felt it. She\'ll be up out of the lime and walking the old porch, with all that hair awake. Don\'t look her in the face. Watch the hair.',
    ],
    still: 2,
    after: ['The old house, what the fire left of it. She always did like to be looked at. [dryly] Don\'t oblige her.'],
    done: [
      'I found one long black hair in the grate. [quietly] I lit the fire again, and sat with it till it was gone.',
      'Mamie Bishop, in the village, has her door barred too. [approvingly] She isn\'t afraid of pictures. Ask her about the Whateley boy.',
    ],
    already: ['There was a sound from the old house every night, like someone brushing. Tonight there wasn\'t. [gratefully] Take this. It\'s what\'s left of Riverside.'],
  },
  mamie: {
    ask: [
      '[briskly] Door\'s barred, so you can save your shoulder. You\'re not from the hills. You knock too polite.',
      'Mamie Bishop. I saw Wilbur Whateley when he was a baby, [wryly] and he looked at me like a man pricing a cow. At ten he was taller than any man in Dunwich, with his coat buttoned to the chin in August. The DOGS knew.',
      'They say he died in the library at Arkham, and what was under the clothes ran off down the floorboards. [low voice] So who\'s been lighting the lamp up at the farm?',
      '[matter of fact] A deputy took Wilbur\'s diary off the place. He got as far as the covered bridge. Fetch it here. It\'s in cipher, but I kept his mother company long enough to learn it.',
    ],
    wait: ['The covered bridge, on the old road. A big ledger with a lock on it. [seriously] Don\'t stop in the middle of that bridge.'],
    back: [
      'That\'s it. [disgusted] Lord, the smell of it. Hold your lamp up by the glass, so I can see the page.',
      '[reading slowly] "I wonder how I shall look when the earth is cleared and there are no earth beings on it." [pause] He wrote that before he could shave.',
      '[grimly] He isn\'t dead. He\'s only not FINISHED, up there at the farm, and he\'s got no coat on now to hide it. The dogs always went for him low. I\'d do the same.',
    ],
    still: 2,
    done: [
      '[fondly] Every dog in Dunwich lay down and went to sleep, all at once. I went out on the step and listened to them snore.',
      'You go careful in Vermont. There\'s a man up there who won\'t come to his window. [quietly] Don\'t you ask him to.',
    ],
    already: ['The lamp\'s out, up at the farm. You\'ve been up there? Here. Folks put this by to get out of Dunwich with. [sighs] Nobody ever does.'],
  },
  // ---- Vermont
  munroe: {
    ask: [
      '[amiably] Evening. Don\'t ask me to come to the window. Everybody asks me to come to the window.',
      'Arthur Munroe. I write for the papers, [wryly] or I did. There\'s a mansion over there, the Martense place. The family went in two hundred years ago, quarrelled with everybody, and never came out.',
      'They didn\'t die out. [low voice] They DUG. One blue eye and one brown, that\'s how you know them, whatever else they\'ve turned into. They come up when there\'s thunder, and they are always hungry.',
      'Put down eight for me, and I\'ll pay you for the story. [lightly] I\'d come along, but I\'m not fit to be seen.',
    ],
    wait: ['Eight. They dig, so watch the ground and not the trees. [pause] Was that thunder?'],
    back: [
      'Eight. I felt the floor settle. [relieved] That\'s eight fewer under this house.',
      'Here. It\'s what the paper sent me for expenses. Write it up, will you? [quietly] Say that I kept away from the window.',
    ],
    done: [
      'The storm\'s over, and nobody has asked me to come to the window for an hour. [peacefully] I believe I\'ll sleep.',
      'Wilmarth\'s down at the foot of the road, the folklore man. He has a question about the things with wings. [amused] He says it\'s professional.',
    ],
  },
  // ---- the dream lands
  atal: {
    ask: [
      '[warmly] Come in, come in. [pause] Ah. No. You can\'t. There\'s a cat asleep against the door, and in Ulthar one does not MOVE them.',
      'Atal. [wistfully] I climbed Hatheg-Kla when I was young, with Barzai the Wise, and I came down again. He did not. Since then I\'ve kept to things that can be fed.',
      '[gravely] The zoogs have been taking kittens. A small black one, this week, from this lane. The cats have held a council, and if nothing is done they\'ll go to war, and the wood will burn. Eight dead zoogs might be taken as an apology.',
    ],
    wait: ['Eight, from the enchanted wood. They flutter, and they\'re rude. [pleasantly] The cats would like it done before supper.'],
    back: [
      '[amused] They know already. They\'ve been washing ever since.',
      'They\'ve left something for you on the step. [mildly] I don\'t know where a cat gets a star-stone, and I\'ve lived long enough not to ask.',
      '[gently] They say you have been here before, by the way. They say you ALWAYS come back. They seem to think it\'s a point in your favour.',
    ],
    done: [
      '[contentedly] The council considers the matter attended to. This one has moved a paw.',
      'On the lower road a sculptor is trying not to sleep. The cats won\'t sit with him. [kindly] Talk to him, if only to keep him company.',
    ],
  },
  sculptor: {
    ask: [
      '[exhausted] Talk to me. It doesn\'t matter what about. If I stop answering, kick the door.',
      '[slowly] I\'m a sculptor. I had a friend, the only one I ever had. We went further into sleep together than anyone, until he looked over the edge of something and told me that we must never sleep AGAIN.',
      'He slept. A light came down on his face from the Northern Crown. And when the neighbours broke in they said I\'d always lived alone. [pause] They showed me a marble head, and said that I had made it.',
      'They took it away with them. Men from Leng buy such things. Find it. [desperately] I want to know whose face it is.',
    ],
    wait: ['It\'s marble, a young man\'s head. It\'ll be at the edge of Leng, among the rest of their shopping. [pause] Are you still there? Good.'],
    back: [
      'Hold it up to the window. Turn it. [long pause] Yes. That\'s him. [quietly] That\'s ME, at twenty-five.',
      'There\'s Greek on the base. [quietly] I know what it says. Hypnos. I gave him a face, and he\'s been going about in it.',
      'He\'s in the tower where I used to work. He\'s very beautiful, and you will want to lie down. [sharply] Don\'t.',
    ],
    still: 1,
    after: ['Still awake. Still awake. [hopefully] Is he dead? No, you\'d have said.'],
    done: [
      '[astonished] I slept. There was nothing in it at ALL. It\'s the finest thing I\'ve ever made.',
      'At Ilarnek, by the lake, the priest looks at people\'s feet. [amused] He has a reason. Let him tell you.',
    ],
    already: ['I closed my eyes for a moment, and nobody was there. NOBODY! You knock like somebody who knows why. [laughs weakly] Take this. It was for marble.'],
  },
  ilarnek: {
    ask: [
      '[apologetically] Are your feet wet? Look, please. And look behind you. I\'m sorry. We ask everybody.',
      'Sarnath stood by this lake for a thousand years. Its people had killed everything in the grey stone city of Ib, and kept its god for a trophy. A little thing, sea-green, like a water-lizard. [quietly] On the thousandth year, the lake ANSWERED.',
      'The idol came to us after that. It was only washed up. We built it a temple, out of good manners. [nervously] This week it got down off its pedestal and started for home.',
      'It\'s a long way, and it has very short legs. I\'d look for it in the Wamps\' Fen. Bring it back to me. [hopefully] There are words one says over it, and then it\'s only stone.',
    ],
    wait: ['[gravely] It\'s sea-green, and no longer than your hand. If it\'s facing you when you find it, walk round it.'],
    back: [
      'Don\'t hand it to me. Put it on the step, facing the lake. [pause] It turned round. Did you turn it? [faintly] No.',
      '[hushed] Then it\'s awake, and I have no words for that. Bokrug comes up at the old quay of Ib, when the mist is green. He\'s very great and very old, and he waited a thousand years for Sarnath.',
      'He won\'t hurry. [ruefully] That\'s the only good thing I can tell you about him.',
    ],
    still: 1,
    after: ['[worried] The lake\'s higher than it was an hour ago. I\'ve had it measured.'],
    done: [
      '[relieved] The steps are dry. I\'ve had three people look at them.',
      'We\'ll keep the temple. It seems only polite. [brightly] But there\'s a potted fern on the pedestal now, and I find I like it BETTER.',
    ],
    already: ['The mist lifted, and the lake was only a lake. Somebody must have been very brave. Take what was in the offering bowl. [apologetically] It\'s rather wet.'],
  },
};
