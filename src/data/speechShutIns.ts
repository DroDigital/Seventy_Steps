/**
 * What the people shut in behind the lit doors say (2026-12-27; who and where they are: shutIns.ts; docs/SIDE_QUESTS.md), of the hub,
 * Arkham and Providence; those farther out are in speechShutInsFar.ts. Each line is written once, as it is performed, in the manner of
 * speechNpcs.ts: [audio tags] where the voice changes, a [pause] where a beat is wanted, a capital on the word that is leaned on. What is
 * shown is the same line with its tags out (speech.ts `shown`), so a word changed here is changed in both, and needs its recording made
 * again. Keyed by person. Data only.
 */

/** Everything one of them says, by when it is said. */
export interface Through {
  ask: readonly string[]; // the first knock: who they are, and what they want done
  wait: readonly string[]; // it is not done yet
  back: readonly string[]; // it is done: what they know of the horror that is behind it
  backSlain?: readonly string[]; // ...the same, when the horror they name in it is already down
  still?: number; // ...or so many of `back`'s lines as hold all the same: what follows them speaks of it as alive, and sends one there
  after?: readonly string[]; // the horror is still up: the last line of `back` again, where they have nothing better to say
  done: readonly string[]; // all of it is done, and ever after: and whose door is next
  already?: readonly string[]; // the horror was down before anyone knocked
}

/** The lines only the demo says, each in the place of one that names what the demo has not: by person. They are recorded with the rest (speechLines.ts `demoLines`). */
export const DEMO_OWN = {
  manton: [
    'Joel Manton. I\'ve been principal of a high school for eleven years. I believe in what can be weighed and measured. I told a friend that nothing was unnamable. [dryly] We were sitting on its GRAVE at the time.',
    'It\'s in the deserted house by the old burying ground, up in the attic. My friend was right, damn him. You needn\'t name it. [firmly] Just stop it.',
  ],
  elwood: ['[warmly] That\'s everyone I know of with a lamp still lit. If you ever see another, knock.'],
} as const satisfies Readonly<Record<string, readonly string[]>>;

export const NEAR_THROUGH: Readonly<Record<string, Through>> = {
  // ---- the university grounds
  herrero: {
    ask: [
      '[wary] Who is it? No, don\'t open. Stand where the lamp is. [pause] Good. You have a shadow, and only the ONE.',
      '[low voice] I am Señora Herrero. This is a neighbour\'s house. Mine is the one past the theatre, and on its top floor is Dr. Muñoz, a gentleman. He keeps his rooms so cold that the water sings in the pipes. It takes ammonia, for the engine.',
      '[uneasy] My Esteban was carrying him a bottle of it the night we all fell asleep. He saw the doctor without his coat on, and he ran. He left it at the Commencement Theatre, with those things walking all round it.',
      'Bring it to me, please. [nervous] If the doctor doesn\'t get it, he will come and ask for it HIMSELF.',
    ],
    wait: ['[hushed] It\'s at the Commencement Theatre. Glass, in a straw basket. Carry it low, and don\'t breathe over it.'],
    back: [
      'You have it. Set it on the step. [pause] Yes. I can smell it through the wood.',
      '[quietly] I was going to send it over to him. He has been dead EIGHTEEN years, that man. He told Esteban so, very politely. The cold is what keeps him on his feet.',
      '[firmly] So he will have no more from me. His engine has stopped. Go up now, while he\'s warm, and finish it. [softly] Kindly, if you can.',
    ],
    still: 1,
    done: [
      '[relieved] Esteban went over to look. It\'s quiet up there. He opened all the windows, and only the night came in.',
      '[curious] Somebody chalked that sign on my door, the first night. I saw them go. [pause] They had a coat like yours.',
      'There is another lamp, by the old castle cellars. A Frenchman. He counts out loud. [softly] Knock softly.',
    ],
    already: ['[astonished] The doctor never came to ask for his ammonia. That was you, then? Take this. It\'s what he paid me for the spring. I could never spend it.'],
  },
  comte: {
    ask: [
      '[dryly] Non, non. Don\'t tell me the hour. I know it. I\'ve counted every one since supper.',
      '[composed] Antoine. A count, for what that\'s worth, and the last of my house. Every man of it has died at the age of thirty-two, for six hundred years. I\'ll be thirty-two when it\'s light. [wryly] It hasn\'t been light for some time, which I take as a kindness.',
      'An ancestor of mine killed a wizard, Michel Mauvais, for something he hadn\'t done. The wizard\'s son cursed us over the body. [thoughtful] I\'d like to know how a curse keeps such good TIME.',
      'My father wrote down what he suspected. Old Pierre hid the paper at the Founders\' Rotunda when the dead came into the grounds. Bring it here, and [wryly] I\'ll read it while there\'s still some of me to read.',
    ],
    wait: ['The Founders\' Rotunda. Pierre always hid things under something heavy. [dryly] He thought that was clever.'],
    back: [
      'Slide it under the door. Merci. [reading slowly] "They did not die of a curse. They died of a man." [pause] That is my father\'s hand.',
      '[quietly] Charles le Sorcier never stopped at all. He found what his father was looking for, the elixir, and he\'s sat under my house for six hundred years, coming up once in a generation to do the thing by HAND.',
      'He is in the cellars of the castle, a street from here. He\'s expecting me tonight. [dryly] I\'d much rather he had you.',
    ],
    still: 1,
    done: [
      '[wondering] Mon Dieu. It has struck, and I\'m still talking. I find I have made no plans at all.',
      'Behind the School of Medicine somebody washes his hands, all night long. I can hear the pump. [gently] I think he would like to be asked about it.',
    ],
    already: ['I sat up for my curse with a poker across my knees, and nobody came. That was your doing? [warmly] Then this is yours. It was put by for my funeral.'],
  },
  assistant: {
    ask: [
      '[tense] If you\'re one of them, knock twice. [pause] All right. They never could count.',
      '[flatly] I won\'t give you my name. I was Herbert West\'s assistant for seventeen years. He meant to beat death, and he got as far as making it stand up and walk into things.',
      'There are six of ours still on the grounds, by my count. They\'ve had him. [quietly] I\'m the only one left to come for. Put them down. Never mind the head, that was never the part that mattered.',
      'I\'ve something in the drawer for you if you do. Silver. I had it cast for the revolver after Bolton, [ashamed] and I never once had the nerve to go out and use it.',
    ],
    wait: ['[tense] Six. I\'d know if it were five. I count the footsteps.'],
    back: [
      '[exhales] That\'s six. I heard them stop. Here, through the letter slot. Mind your fingers.',
      '[flatly] Silver is for what used to be a man. It reminds the flesh what it was. Don\'t waste it on rats.',
      'There\'s one more down there that I can\'t account for. It came up out of the crypt below the castle once, and walked into a house full of people, and they ran. [quietly] It isn\'t ours. We never made anything that could WEEP.',
      'It saw itself in a mirror and went home, down in the crypt. It will hold out its hand to you. [quietly] I believe it means it kindly.',
    ],
    still: 2,
    done: [
      '[drowsy] I slept. Four hours. I haven\'t washed my hands since.',
      'You\'ll be going on to Arkham. The girl at the telephone exchange still has her lamp lit. She rang me once, just to ask if I was alive. [softly] I didn\'t know what to tell her.',
    ],
    already: ['The crypt\'s quiet. It used to walk up the stair every night, right to the top, and never come out. [softly] I hope you were quick. Here.'],
  },
  // ---- Arkham
  operator: {
    ask: [
      '[brightly] Number, please. [sighs] Sorry. Habit. I\'ve been forty hours on this board.',
      '[tired] Every line out of Arkham is dead but one, and that one isn\'t ours. Nobody ever put it in. It lights at twenty past two, and when I plug in there\'s wet breathing, and then somebody LAUGHS.',
      '[crisply] I traced it as far as I could from in here. It\'s a field telephone, the Army sort, on a reel of wire. Two men carried it out to the old burying ground in the swamp. One of them came back, running. He dropped his end on Hangman\'s Hill.',
      '[determined] Bring me the set. If I\'ve got both ends of a line, I can find out who\'s on it.',
    ],
    wait: ['Hangman\'s Hill. A box with a crank on it, and a mile of wire. [firmly] If it rings, don\'t you answer it.'],
    back: [
      'That\'s the one. Put it down by the door and stand back. [uneasy] It\'s warm.',
      '[crisply] Hello? Exchange. Who\'s calling, please? [long pause] [whispers] It knows my name. I haven\'t told you my name, have I? Well, it knows it.',
      'It says the other gentleman was a Mr. Warren. It says he\'s dead, and it\'s been holding his line for him. [pause] It\'s asking if I\'m alone. [shaken] Go to that tomb in the swamp, please, and hang up for me.',
    ],
    still: 1,
    done: [
      '[relieved] Dark board. You don\'t know what that\'s worth.',
      'You chalked that sign on my door, the first night. Don\'t you remember? You said you\'d ring back. [pause] And here you are.',
      'Somebody ought to look in on Mazurewicz, by the Witch House. He\'s been on the party line for days, praying in Polish. It\'s rats, he says. [gently] I think it had better be you.',
    ],
    already: ['That light went out, while I was looking at it. You hung UP on it? [laughs softly] The company owes you, then. Forty hours\' wages.'],
  },
  mazurewicz: {
    ask: [
      '[frightened] Go away. I have a cross. [pause] You speak? Then you\'re not him. He only titters.',
      'Mazurewicz. [proudly] I fix looms. I had the ground floor in the Witch House, and every night I prayed loud, so the others got angry and stayed awake. You understand? It works.',
      'Now the rats are out in the street, and they sit under my window and listen. A rat should not LISTEN. They carry it all back to that house. [fiercely] Kill them.',
      'Five heaps of them. Father Iwanicki blessed some bullets for me. Silver. I have no gun. [pause] You have a gun.',
    ],
    wait: ['[hoarsely] Five. They come in a heap. Don\'t let them get behind you.'],
    back: [
      '[hushed] It\'s quieter. I heard them squeal. Then I heard him. He was angry, like a very small old man.',
      'Here. Father Iwanicki\'s silver. [dryly] He wasn\'t happy to bless such a thing. He did it fast.',
      'It\'s for him. Brown Jenkin. He\'s in that house with the old woman, up in the garret, and he runs to the devil for her with messages. When you go up there, shoot first. [solemnly] Pray after.',
    ],
    backSlain: ['[hushed] No squealing. No scratching. You killed HIM too, the little one, with the hands? [relieved] Then take the silver. Father Iwanicki blessed it for him. He did it fast.'],
    done: [
      'Tonight I prayed quietly. [chuckles] My neighbour thought I was dead, and knocked.',
      'You know Pierce, the old man by the heath? Nobody goes to see him since they drew the lines for the reservoir. [kindly] Take him some company.',
    ],
  },
  ammi: {
    ask: [
      '[vaguely] That you, Nahum? [pause] No. No, it wouldn\'t be. Keep off the grass, then. Some of it\'s brittle.',
      'Ammi Pierce. I was Nahum Gardner\'s neighbour, back in eighty-two, when the stone came down in his yard. It wasn\'t any colour I could tell you. It got into the well, and then the apples, and [quietly] then it got into THEM.',
      'The boy Merwin went out to that well one night with a lantern and a pail. [heavily] All we found was the lantern. Iron, and it had run like candle wax. I buried it there. It won\'t stay buried.',
      'Fetch it here to me. I want to know if it\'s still warm. [grimly] If it\'s warm, then that thing never left.',
    ],
    wait: ['The old Gardner place, where nothing grows. Take what\'s lying by the well, [firmly] and don\'t lean over.'],
    back: [
      'Set it down. There. See the step? The paint\'s gone grey where it stood. [grimly] It\'s warm, all right.',
      'Most of it went up, that night, straight out of the well into the sky, and the whole farm SHONE. I was the only one fool enough to look back, [hushed] and I saw some of it fall again.',
      'It\'s had forty years to feed, out there on the heath, behind that new dam. [firmly] Go and see it off. Keep moving, and don\'t stand where the light is.',
    ],
    still: 2,
    done: [
      '[in wonder] There\'s a blade of grass come up by the step. Green. I\'d forgotten which green it was.',
      'You hear that, over by the old churchyard? Something howling. [troubled] I\'d like to call it the wind, but I know wind. There\'s a man lives by there with his lamp lit. See to him, if you can.',
    ],
    already: ['[hushed] The sky\'s gone an honest black over the heath. First time in forty years. You did that? Take this, then. It was Nahum\'s.'],
  },
  robber: {
    ask: [
      '[brittle] Is it dark yet? It\'s always dark. I keep asking.',
      '[languidly] St. John and I collected things, out of graves, mostly. We had a very fine museum. There was a coffin in Holland with a jade amulet in it, a winged hound, on a man who had been bitten through five hundred years before.',
      'We took it. One would. [quietly] St. John is dead now. He had time to say, the amulet, that damned thing. And then the baying came over the moor to ME.',
      'I was bringing it back, to put it where it belongs. The ghouls had it off me at their warren, and I ran. [pleading] I can\'t go down there again. Will you get it?',
    ],
    wait: ['It\'s at the Ghoul-Warren. Green, about so big. When you pick it up you will hear a dog. [pause] There isn\'t a dog.'],
    back: [
      'Don\'t show it to me. [pause] Hold it up to the glass. Yes. [shuddering] God help us, that\'s it.',
      'Keep it on you. He\'ll scent it and come up to meet you, and then he\'s only a thing with teeth. [bitterly] That\'s more than St. John was given.',
      'The old churchyard, just down the road. It isn\'t a hound, whatever it sounds like. Never mind the baying. [whispers] Listen for WINGS.',
    ],
    still: 1,
    done: [
      '[blissfully] Listen. Nothing. Isn\'t it lovely? I dreamt of a dog, and it only wanted a stick thrown.',
      '[languidly] There\'s a schoolmaster at St. Mary\'s Hospital who laughed at every word of this. He isn\'t laughing now. Ask for Manton.',
    ],
    already: ['It stopped, in the middle of a howl. I\'ve been standing here waiting for the rest of it. [delighted] It was you? Have what\'s left of the museum.'],
  },
  manton: {
    ask: [
      '[stiffly] Visiting hours are over. If you\'re a doctor, I\'m perfectly well. If you aren\'t, keep your voice down.',
      __DEMO__ // (Carter is nobody the demo has: there he is a friend, here and at the end)
        ? DEMO_OWN.manton[0]
        : 'Joel Manton. I\'ve been principal of a high school for eleven years. I believe in what can be weighed and measured. I told Carter that nothing was unnamable. [dryly] We were sitting on its GRAVE at the time.',
      '[scornfully] They\'ve written down that it was a bull, because I told them so. I have two holes in my chest, and the friend who was with me has a hoofprint on him, a split one. [pause] I never met a bull with so many eyes.',
      'The ghouls come by this window for what the hospital throws away, and they carry it off across the town and eat it where they like. Sound carries here, and I can\'t think for the noise. Clear away five of them, and I\'ll tell you what I saw. [quietly] I\'ve never said it aloud.',
    ],
    wait: ['Five. They never go far enough with it. I can hear the chewing from in here. [disdainfully] I had not expected table manners, but still.'],
    back: [
      '[stiffly] Thank you. That was very thorough. I listened.',
      '[haunted] It was everywhere. It was a jelly, a slime, and yet it had shapes, a thousand of them, and eyes. And a blemish. That\'s the whole of it. I have taught grammar for twenty years, and there is no NOUN.',
      __DEMO__
        ? DEMO_OWN.manton[1]
        : 'It\'s in the deserted house by the old burying ground, up in the attic. Carter was right, damn him. You needn\'t name it. [firmly] Just stop it.',
    ],
    still: 2,
    after: ['[wearily] The deserted house. If you find the word for it, don\'t tell me.'],
    done: [
      'I\'ve written to the school board to say it was a bull. [dryly] One has a position to think of.',
      'Look in on young Elwood, by the Witch House. He roomed under Gilman, and he hasn\'t put his lamp out since. [quietly] See if he\'ll let you help him.',
    ],
    already: ['The scars have stopped itching. Somebody\'s been to that house. [astonished] YOU? I can\'t thank you for something I can\'t name. You\'ll have to take this instead.'],
  },
  elwood: {
    ask: [
      '[startled] Walter? [pause] No. He used to knock like that. Sorry. Who\'s there?',
      'Frank Elwood. I sat up with Walter Gilman so he wouldn\'t walk in his sleep. I fell asleep. That\'s all I did. [guiltily] I fell asleep, and he\'d been somewhere, and come back with MUD on his feet.',
      'They took him out past Meadow Hill, to the tall man with the book. [low voice] Walter signed it. He doesn\'t know he did. One leaf, in his own blood, and he\'ll never be all his own while that leaf\'s about.',
      'The wind had it out of the book. I\'ve seen it from the window, up on Meadow Hill, going round and round, and it never comes down. [pleading] Get it for me.',
    ],
    wait: ['Meadow Hill. It\'ll be the only thing up there that\'s moving. [nervously] I hope.'],
    back: [
      'That\'s his name. That\'s how he does his G. [pause] Hold on, I\'m burning it. It doesn\'t want to burn.',
      '[whispers] There. Did you hear that? It sounded like somebody a long way off, being polite.',
      'He\'ll want another signature now. The Black Man. He\'s got his place at the edge of town, on the island in the river, and he never raises his voice. He asked for me by name last night. [ashamed] I\'d sooner he asked for YOU.',
    ],
    still: 2,
    after: ['[whispers] He\'s very tall, and he\'s very patient. Don\'t sign anything.'],
    done: [
      '[happily] Walter came by. He stood about where you\'re standing and talked geometry for an hour. I\'ve never been so glad to be bored.',
      __DEMO__
        ? DEMO_OWN.elwood[0]
        : '[worried] It\'s worse in Providence, people say. There\'s a priest on Federal Hill with a candle in his window. Somebody ought to see how much candle he\'s got left.',
    ],
    already: ['There was a tall man under the lamp every night this week. He isn\'t there now, and you are. [quietly] Take this. It\'s my tuition.'],
  },
  // ---- Providence
  merluzzo: {
    ask: [
      '[anxious] Chi è? Who is there? Say something holy. [pause] Say anything, then, but say it warmly.',
      'Father Merluzzo, of Spirito Santo. You\'ve seen the black church on the hill. [low voice] There\'s a thing in the steeple that can\'t bear a light. When the lamps failed in the storm, my people stood round that church in the rain with candles, all night, and kept it IN.',
      'Now there\'s no morning to wait for, and the candles are almost gone. There was one good one left, the great Easter candle. Old Tommaso took it up to the Observatory, so the whole hill could see it. [softly] He didn\'t come down.',
      '[earnestly] Bring it to me. I\'ll light it from mine, and nobody on this street will be taken tonight.',
    ],
    wait: ['The Observatory, up the road. It\'s as long as your arm and it smells of honey. [tenderly] Carry it like a child.'],
    back: [
      '[moved] Ah. The great one. Wait. [pause] Ecco. Now look at your hand. It\'s gold, you see? I had forgotten.',
      '[pleased] The thing in the steeple is looking at that light now, and hating it. While it looks HERE, it isn\'t looking at you.',
      '[gravely] There\'s a stone in that church, in a box with crooked corners. Some poor fool looked into it, and the thing looked back. Go up. Keep your lamp lit, and don\'t stop in the dark to wonder at it.',
    ],
    still: 1,
    done: [
      'Twenty-three windows on this street with a light in them. I counted. [chuckles] I\'m a vain man tonight.',
      'There is a man near the water who wants to confess, but only through a door, and only to somebody who isn\'t a priest. [sighs] I\'d be too angry with him. You go.',
    ],
    already: ['[awed] Madonna mia. The bells rang in the black church. They haven\'t had a rope in thirty years. That was for you, I think. [warmly] My people made a collection.'],
  },
  czanek: {
    ask: [
      '[hushed] If you\'re him, I never saw you. If you\'re the cops, I\'m glad. I mean it.',
      'Czanek. There was three of us. Angelo Ricci, Manny Silva, and me outside with the motor running. Some feeble old sea captain who pays for his groceries in Spanish gold. [bitterly] It was gonna take ten minutes.',
      'I heard the screams, and I thought, go easy, Manny, he\'s an old man. [shaken] Then the gate opens and it\'s HIM, leaning on his stick, smiling at me. He\'s got yellow eyes.',
      '[nervously] I\'d drive out tonight, only there\'s things with wings on the roofs, and they tell him everything. Knock five of \'em down for me, and I\'ll tell you what\'s in that house.',
    ],
    wait: ['[hushed] Five. You gotta look up. Nobody ever looks up.'],
    back: [
      'Five. I saw the last one come down past the window. Okay. [exhales] You\'re all right.',
      'He\'s got a table full of bottles in there, with little bits of lead hung inside on strings. He talks to \'em. Jack, Scar-Face, Long Tom, Spanish Joe. They swing when he talks. [quietly] There\'s two NEW ones now. I know who\'s in \'em.',
      'It\'s the house on Water Street, with the painted stones in the yard. [quietly] I don\'t want the gold. Just go in there, and let Angelo and Manny quit.',
    ],
    still: 1,
    done: [
      '[wondering] Two bottles quit swinging. I felt it. Don\'t ask me how.',
      'I\'m gonna try the car. [pause] Nah. I\'ll try the car tomorrow. There\'s a doctor, Willett, on Benefit Street, says he knows worse people than mine. Go cheer him up.',
    ],
    already: ['There\'s no light in the old man\'s window. There\'s ALWAYS a light. You went in there? [exhales] Here. It\'s what we had for the getaway.'],
  },
  nephew: {
    ask: [
      '[urgently] Don\'t breathe through your mouth out there. The mould gets into the air on this street.',
      'My uncle was Dr. Elihu Whipple. We sat up in the cellar of the Shunned House, he and I, to see what had been killing people in it ever since it was built. [pause] It came up out of the floor, and he went INTO it.',
      'He had everybody\'s face at the end. Every one who ever died there, one after another. [voice breaking] The last one was his own, and he smiled at me.',
      '[intensely] Vitriol will do for it. I ordered six carboys, and five came. The carter left the last one at the Pawtuxet farm when he saw what was on the road. Bring it here. Upright, for God\'s sake.',
    ],
    wait: ['The old farm at Pawtuxet. A great glass jar in a crate. [anxiously] Upright, all the way.'],
    back: [
      'Good. You\'ve spilt a little. That\'s your boot, not my step. [awkwardly] I\'m sorry about the boot.',
      'There\'s a shape in the mould on the cellar floor, like a man doubled up. That isn\'t it. [grimly] That\'s only its ELBOW.',
      'I\'ll pour from the street, and it will come up to see who\'s pouring. When it comes as a mist, keep out of it. When it puts on a face you know, strike then. [quietly] Don\'t stop for the face.',
    ],
    still: 1,
    done: [
      'I poured the rest down the hole myself. It roared. Then it was only a hole. [pause] I\'ve ordered tulips for the yard.',
      'Somebody near the vaults has boarded up everything above the ground floor. [amused] An Irishman, and a policeman, if you please. Ask him what he saw in Brooklyn.',
    ],
    already: ['There\'s a bird in the yard of that house. There\'s NEVER been a bird. I saw which way you came. [warmly] My uncle would have made a speech.'],
  },
  malone: {
    ask: [
      'Is there anything tall behind you? Step to the left and tell me how many storeys. [pause] Two? Grand. I can manage two.',
      'Malone. I had a desk at the Butler Street station, in Brooklyn. We went down into the cellars of Red Hook after some missing people, and three old houses came down on top of us. [dryly] The doctors say that what I saw was the BRICKS.',
      '[low voice] It\'s followed me here. The vaults, the whole rotten lot, and herself at the bottom of them. There are men on these streets going down in ones and twos to sing to her. Thin them out. Eight, say. Leave her short of a choir, and I\'ll tell you the one thing I ever saw frighten her.',
    ],
    wait: ['Eight. They\'ll be singing under their breath. You\'ll know the tune. [uneasy] You won\'t know how you know it.'],
    back: [
      'Eight. [dryly] You\'d make a terrible policeman. There\'d be forms.',
      '[uneasy] She sits down below on a thing like a golden throne, and she titters. Lilith, they call her. Old Suydam was meant for her bridegroom. He got up dead and ran, and pushed her gold thing into the water, and that\'s the only time I ever saw her FRIGHTENED.',
      '[steadily] So she can be frightened. I\'ve held on to that. When you hear an organ, you\'re close.',
    ],
    still: 1,
    after: ['The vaults under Red Hook. Mind the stairs. [wryly] It\'s not the stairs I mind, it\'s what\'s on top of them.'],
    done: [
      'I put my head out, just now. There\'s a chimney across the way, forty feet of it. [proudly] I looked at it for a full minute.',
      'If you\'re for Innsmouth, there\'s a door by the square with a man behind it who isn\'t always the same man. [gently] Be kind to the one who\'s frightened.',
    ],
    already: ['The singing\'s stopped. I\'d been tapping my foot to it, God forgive me. Was it yourself? [relieved] Here\'s my sick pay.'],
  },
};
