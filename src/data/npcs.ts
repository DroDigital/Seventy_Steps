/**
 * The people met in the dream (playtest round 1): other sleepers from Essex County and beyond,
 * each standing by an Elder Sign. What they say depends on the quests (quests.ts): the first topic
 * whose conditions hold is the one they talk about, and hearing it may begin a quest. Those of the
 * far realms are in npcsFar.ts. Data only.
 */

import type { Cond, HandedPage } from './asks/types';
import { FAR_NPCS } from './npcsFar';
import { asks, at, beside, until, type Beside } from './topics';
import { planTraders } from './traders';

export type When = { quest: string; at: 'unstarted' | 'done' | number };

/** When it is said: `when` (the states of quests, every one), `slain` (a horror already put down, or each of several: round 70), `has`, and the rest of data/asks/types.ts `Cond`. */
export interface Topic extends Cond {
  starts?: string; // hearing it begins this quest
  leaves?: string; // it is not the word this quest waits for: someone with two things to say comes to the second when spoken with again (2026-12-27)
  unready?: { boss: string; lines: readonly string[] }; // said after it while this horror is still a hard fight for whoever asks, or worse (systems/threat.ts): where to grow first (2026-12-27)
  lines: readonly string[];
  page?: HandedPage; // and what they hand over with the last of it (2026-12-28)
  keeps?: string; // a key kept once it has been said, so that something else can follow it (`untold`; data/outsideKeys.ts `heardKey`)
}

export interface NpcLook {
  coat: 'tweed' | 'black' | 'grey' | 'rust' | 'robe';
  hat: 'none' | 'fedora' | 'bowler' | 'cap' | 'band';
  hair: 'grey' | 'dark' | 'white';
  beard?: boolean;
  glasses?: boolean;
  stoop?: number; // resting forward lean, radians
}

/** Anyone who can be spoken with, seen or not: at an Elder Sign (`NpcDef`), or from behind their own door (data/shutIns.ts). */
export interface Speaker {
  id: string;
  name: string;
  title: string;
  topics: readonly Topic[];
  thanks?: { quest: string; lines: readonly string[] }; // said once, before anything else, when they are next spoken with after this quest is done (2026-12-27: it was all they said from then on)
  shop?: string; // a merchant: their wares (data/wares.ts) follow the talk (round 12)
  voice?: string; // another person's recordings carry their words (the trader at the lamps speaks as Morgan: data/traders.ts)
}

export interface NpcDef extends Speaker {
  sign: string; // the Elder Sign they stand by
  side: 1 | -1; // which side of it
  look: NpcLook;
  creature?: string; // a roster ally who speaks for them: no figure of their own (round 12, Nasht & Kaman-Thah)
  figure?: string; // and their figure is built as that person's (render/npcFigures.ts)
}

/** Everything they may ever say, in the order of their topics. */
export const linesOf = (n: Speaker): readonly string[] => [...(n.thanks?.lines ?? []), ...n.topics.flatMap((t) => [...t.lines, ...(t.unready?.lines ?? [])])];

/** The favours that three of them had asked before these (2026-12-27): what each says of it while it is still open stands beside whatever else is on their mind. */
const AKELEY: readonly Beside[] = __DEMO__ ? [] : [{ when: at('akeley', 0), lines: ['The farmhouse is at the top of the road. If it offers to show you the stars, say no.'] }];
const CURWEN: readonly Beside[] = __DEMO__ ? [] : [{ when: at('curwen', 0), lines: ['The catacombs are south-west of here, under the old farm. Bring a light. Bring two.'] }];
const SHOGGOTH: readonly Beside[] = __DEMO__ ? [] : [{ when: at('elder_city', 0), lines: ['Tekeli-li. That\'s the sound it makes. If you hear it, it\'s already close.'] }];

/** Willett, of the two whom Curwen wrote to: who they are, and who is left once Orne is dead. */
const TWO_FRIENDS: readonly string[] = [
  'There were two others. I ought to have told you at the start. Curwen had friends he wrote to, and they are as old as he is.',
  "Simon Orne left Salem in 1720, because his neighbours had noticed that he didn't age. Edward Hutchinson took a castle in Transylvania. They trade the dead among themselves, as other men trade stamps.",
];
const HUTCHINSON_LEFT = "Hutchinson is left. He'll be sitting in state somewhere. They all want a castle in the end.";

/** Gilman, once Keziah is gone: the key, and the way down to Kuranes. */
const WAY_DOWN: readonly string[] = __DEMO__ ? [
  "I've been thinking about that key. The tall man must have taken it from someone, and the papers never said who.",
  "There's a way down from here, into deeper dreams. Peaslee knows the sign. Go down the stair and see what waits at the bottom. If anyone knows what a silver key opens, it is the one who waits there.",
] : [
  "It's quieter in my head now. Thank you.",
  "I've been thinking about that key. Randolph Carter had one like it, the writer from Boston. He's gone missing, the papers said. The tall man must have taken it from him.",
  "There's a way down from here, into deeper dreams. Peaslee knows the sign. Go down the stair and ask for Kuranes. He's been dreaming longer than any of us. If anyone knows what a silver key opens, he does.",
];

/** Gilman, to one who is not strong enough yet for the witch he sends them to: the lit doors of the town (data/shutIns.ts), whose favours lead up to her. */
const NOT_YET = {
  boss: 'keziah_mason',
  lines: [
    "You're not ready for her. I'm sorry. I can see it on you. I can see most things at the moment.",
    "There are people shut in all over this town, with a lamp by the door. Do something for them first. They know where the lesser things live, and you'll come back stronger for it.",
  ],
} as const;

/** What Morgan says at his stall, shared with the trader at the lamps, who has no words of his own (a line changed in a word has no recording: speech.test.ts). */
const MORGAN_SHOWS = 'Here, see what I have. It all costs something, even here.';
const MORGAN_LOOK: NpcLook = { coat: 'grey', hat: 'bowler', hair: 'dark', glasses: true };

const NEAR_NPCS: readonly NpcDef[] = [
  {
    id: 'peaslee', name: 'Wingate Peaslee', title: 'Professor of Psychology', sign: 'hub_quad', side: 1,
    look: { coat: 'tweed', hat: 'none', hair: 'grey', glasses: true },
    topics: [
      { when: [at('sleepers', 'unstarted')], starts: 'sleepers', lines: [
        "You came in through the reading room, didn't you? Armitage sent you. He always did like sending other people.",
        "I'm Peaslee. I've been here since the first of the month, as near as I can tell. It's hard to keep time.",
        "If you die here, you wake at the last of those carved signs you rested at. It hurts, and you lose whatever you were carrying. I've done it more often than I like.",
        'The others who fell asleep are out there somewhere. Walter Gilman was the second. He had a room in the old Witch House in Arkham. Find him. He talked with the tall man more than any of us.',
      ] },
      { when: [at('sleepers', 0)], lines: ["Gilman's in Arkham, past the university grounds. Follow the road.", "Rest at the signs when you find them. Whatever you've killed will be back afterwards, but so will your strength."] },
      ...(__DEMO__ ? [] : [{ when: [at('kadath', 'done')], lines: ["You've been to the Gate. I can tell by the way you stand.", "If you find the man who did this, don't take anything he offers you."] }]),
      { when: [at('descent', 0)], lines: ["If Gilman says the way on is down, then it's down. Use the sign at the edge of the grounds, the one set apart from the others. Rest there and you'll find the stair."] },
      { lines: ['Go on. I\'ll be here. I\'m not sure I could leave if I wanted to.', 'I was reading when it happened. I remember turning a page, and then I was standing out here in the dark.'] },
    ],
  },
  {
    id: 'gilman', name: 'Walter Gilman', title: 'Student of Mathematics', sign: 'arkham_streets', side: -1,
    look: { coat: 'black', hat: 'cap', hair: 'dark' },
    topics: [
      { when: [at('sleepers', 'unstarted')], lines: [
        "You're from the waking side? Then you want Professor Peaslee first. He's on the university grounds, by the carved sign on the quad.",
        'He worked out how this place goes before any of us did. Come back once you have seen him.',
      ] },
      { when: [at('witch_house', 'unstarted')], slain: 'keziah_mason', starts: 'witch_house', lines: WAY_DOWN }, // she fell before he was asked (round 70): it is quieter in his head already, and the quest is done as it begins
      { when: [at('witch_house', 'unstarted')], starts: 'witch_house', lines: [
        "Peaslee sent you? Then he's still all right. Good.",
        'I was studying Keziah Mason. They tried her for witchcraft in 1692 and she got out of Salem gaol through the corner of a cell. She knew a way to turn a corner that isn\'t in the room. I found it too.',
        'The tall man came to my room the night before I slept. He was very polite. He asked if I had ever wanted to see where her angles lead. He had a key on his watch chain, silver and very old.',
        "She's still in that house, her and the rat thing with the little hands. While they're there I can't think straight. Please.",
        "But don't go in blind. The police were called to the house on the third. Officer Riley wrote it up and the report is lying somewhere in Arkham. Read it, and come back to me.",
      ] },
      { when: [at('witch_house', 0)], unready: NOT_YET, lines: [
        "Riley's report is somewhere in Arkham. The police wrote it up and left it lying, like everything else here. Your map shows where.",
        'The Witch House is on the north side of town. Mind the attic. The ceiling slopes the wrong way.',
      ] },
      { when: [at('witch_house', 1)], unready: NOT_YET, lines: [
        "Footprints like a rat's, with fingers, and a hole where the ceiling meets the wall. That is Brown Jenkin, and the hole is how she goes where she goes.",
        "She isn't only hiding in that house. She is using it: a sleeper's name, a knife, a candle lit from the tall man's flame, and the right angle on the right night. I have watched her do it from behind my own eyelids.",
        "She wrote it down, in a closet off the landing, behind a wall you can't see yet. Here. Look at the corner until it gives. Do you see it? It is one more corner than the room should have.",
        "Hold on to that. You can spend what you see at an Elder Sign, but then the corner shuts again, and the closet with it. Go to the landing. There is a sign there.",
      ] },
      { when: [at('witch_house', 2)], unready: NOT_YET, lines: ["The stair landing is the last quiet place in that house. There's a sign on it. Rest there before the attic.", "Her formulae are in the closet off it. You will see the door if you are still holding what I showed you."] },
      { when: [at('witch_house', 3)], unready: NOT_YET, lines: ['The closet is off the landing, to the east. Read what she wrote. It will say what she is waiting for.'] },
      { when: [at('witch_house', 4)], unready: NOT_YET, lines: ["She is in the garret above the landing, with that thing. You know what she is doing now. Mind the ceiling."] },
      { when: [at('witch_house', 'done'), at('descent', 0)], lines: WAY_DOWN },
      { lines: ['I keep counting the corners on this street. There are more of them than there should be.'] },
    ],
  },
  {
    id: 'morgan', name: 'Dr. Francis Morgan', title: 'Professor of Medicine and Comparative Anatomy', sign: 'hub_quad', side: -1, shop: 'morgan',
    look: MORGAN_LOOK,
    topics: [
      ...(__DEMO__ ? [] : [{ when: [at('dunwich', 'done')], lines: ["Armitage will want to hear the Horror's gone. I carried the sprayer that night, you know. The powder worked then too.", MORGAN_SHOWS] }]),
      { lines: [
        __DEMO__ ? "Morgan. Medicine, and comparative anatomy. I was in the hills with Armitage and Rice, before all this. I've been making myself useful." : "Morgan. Medicine, and comparative anatomy. I was at Dunwich with Armitage and Rice, before all this. I've been making myself useful.",
        "Lamp oil in medicine bottles, mostly. Thrown, they burn. And a few odd things from the Exhibition Hall's drawers. I'll trade for those Echoes of yours; don't ask me what I do with them.",
      ] },
    ],
  },
  {
    id: 'kuranes', name: 'Kuranes', title: 'A dreamer who stayed', sign: 'dream_wood', side: 1,
    look: { coat: 'robe', hat: 'band', hair: 'white', beard: true },
    topics: [
      { when: [at('kadath', 'unstarted')], starts: 'kadath', lines: [
        'Another one from the waking world. You have the look. Tired, and very careful.',
        "My name is Kuranes. In London I had another name, and a room I couldn't pay for. I prefer it here.",
        "A silver key and a tall man. Yes. The key opens the last gate, the one past Kadath. Carter went through it once and came back changed. Whoever has it now has left the gate open, and what's on the other side is getting into every sleeper in your county.",
        "You'll have to cross the dream lands to Kadath and go on past it. The way runs through Ulthar. The cats there won't hurt you if you don't hurt them.",
        "But Kadath's door is sealed, and the seals are in your world, not ours. Every great horror the tall man let through holds one. Put down four of them and the door will open. The witch in Arkham was one.",
      ] },
      { when: [at('kadath', 0)], lines: ["Four of them must fall before Kadath's door opens. Your journal will keep the count. Try the places where the sleepers are worst: Innsmouth, Dunwich, the hills in Vermont."] },
      { when: [at('kadath', 1)], lines: ["The door is open. Ulthar first, then the mountains. When you reach the Gate there'll be a choice to make. Don't let anyone make it for you."] },
      ...(__DEMO__ ? [] : [{ when: [at('kadath', 'done')], lines: ["You've been there. I can see it on you. Whatever you chose, I hope it was your own choice."] }]),
      { lines: ["Celephaïs, if you ever want to stop. People do."] },
    ],
  },
  {
    id: 'zadok', name: 'Zadok Allen', title: 'Of Innsmouth, ninety-six years old', sign: 'innsmouth_square', side: -1,
    look: { coat: 'rust', hat: 'cap', hair: 'white', beard: true, stoop: 0.35 },
    topics: [
      { when: [at('zadok', 'unstarted')], starts: 'zadok', lines: [
        "Heh. Ain't seen a dry face in this town in a month. You from Arkham? You look Arkham.",
        "I'll tell ye about the Reef, and the Marshes, and what come up out of the water in 'forty-six. But talkin's thirsty work, and I ain't had a drop since I went to sleep.",
        'That brown bottle ye carry. The laudanum. One swallow, that\'s all I\'m askin\'.',
      ] },
      { when: [at('zadok', 0)], has: 'laudanum', lines: [
        "Ahh. That's the stuff. Now listen, and don't interrupt.",
        'Cap\'n Obed Marsh went tradin\' in the South Seas and come back with a religion. Folks that joined got fish and gold. Folks that didn\'t went missin\'.',
        "Them things live under Devil Reef, in a city they call Y'ha-nthlei. The Marshes married into 'em. Half this town's got the look now, and sleep or wake, they'll all go down to the water in the end.",
        "Here. Found this in a Marsh warehouse, glowin' like a firefly. Take it. I got no use for it.",
      ] },
      { when: [at('zadok', 0)], lines: ['No drink? Then no stories. Come back when ye got some.'] },
      { lines: ['Keep away from the water after dark. They come up to look at the lights.'] },
    ],
  },
  {
    id: 'wilmarth', name: 'Albert Wilmarth', title: 'Instructor of Folklore', sign: 'vermont_road', side: 1,
    look: { coat: 'grey', hat: 'bowler', hair: 'dark', glasses: true },
    thanks: { quest: 'akeley', lines: [
      "So it's done. I found his face and his hands in that chair once. They were a mask. I've never told anyone that.",
      'Take these. Akeley kept notes on what came down from the mountains. They\'re better in your hands than in mine.',
    ] },
    topics: [
      { when: [at('akeley', 'unstarted')], starts: 'akeley', leaves: 'no_photographs', lines: [
        'Wilmarth. I teach folklore at the university, or I did. I came up here to see a man named Akeley, who wrote to me about things in these hills.',
        'His last letters didn\'t sound like him. The handwriting was right but the words were wrong. When I got to the farmhouse he was sitting in the dark with a blanket over his knees, and he wouldn\'t let me light a lamp.',
        "I don't think whatever was in that chair was Akeley. I think it's still there. Would you go up and look? The farmhouse is further up the road.",
      ] },
      ...asks('no_photographs', [
        "There's something else. It's a professional question. It is also a grudge.",
        'Akeley\'s dogs killed one of the things once. He put it in his woodshed and photographed it, and when he developed the film there was the woodshed, and nothing else. In a few hours it was gone.',
        "I should like to know what they do with their dead. Put down five of them, and I'll sit up with a notebook and see who comes.",
      ]),
      ...beside(AKELEY, { when: [at('no_photographs', 1)], lines: ['Five. They buzz before they come down. I used to think it was the telephone wires.'] }),
      { when: [at('no_photographs', 2)], lines: [
        "Nobody came for them. They went soft, and then they went. I've written it down, because I won't believe it tomorrow.",
        'I said good evening to the trees just now, and nothing said it back. Thank you.',
      ] },
      ...beside(AKELEY, ...until('kittens', { when: [at('no_photographs', 'done')], lines: [
        "I'm going to write a paper. No one will print it. It's the best I've felt since October.",
        "If you go down into the dream lands, there's an old priest in Ulthar called Atal. He'll talk to you through his door. It belongs to a cat.",
      ] })),
      ...beside(AKELEY, { lines: ['The buzzing in the woods stops when you walk near it. That\'s worse than the buzzing.'] }),
    ],
  },
  {
    id: 'willett', name: 'Dr. Marinus Willett', title: 'Physician to the Ward family', sign: 'prov_benefit', side: -1,
    look: { coat: 'black', hat: 'bowler', hair: 'grey', beard: true },
    thanks: { quest: 'curwen', lines: [
      "You've done what I couldn't. I don't know how to thank you.",
      'Here is the formula I used on him. Read backwards, it puts a thing like Curwen back into dust. I pray you never need it.',
    ] },
    topics: [
      { when: [at('curwen', 'unstarted')], starts: 'curwen', leaves: 'correspondents', lines: [
        "Willett. I was the Ward family's doctor, for my sins. You've heard of young Charles Ward? No? Good. Nobody should have to.",
        'He dug up an ancestor of his, Joseph Curwen, and raised him from his salts. Curwen killed the boy and took his place. I thought I had put an end to him in April. It seems I did not.',
        "Curwen is down in the old catacombs under Pawtuxet. If you go, don't let him finish speaking. And if he calls up something he can't put down, run.",
      ] },
      ...asks('correspondents', [
        "Curwen had two old friends in this city, Orne and Hutchinson. I've been listening for them all night, and it's quiet. That was you? Then take this. Charles would have liked you.",
      ]).map((topic) => ({ ...topic, slain: ['simon_orne', 'edward_hutchinson'] })),
      ...asks('correspondents', [...TWO_FRIENDS, HUTCHINSON_LEFT]).map((topic) => ({ ...topic, slain: 'simon_orne' })),
      ...asks('correspondents', [
        ...TWO_FRIENDS,
        "There's a letter of Orne's lying before his gate, here in Providence. Read it. If it says what I think, they are both here, in this city, with the lamps out.",
        "They're apart tonight. Take Orne first, while they are. If either of them begins to chant, don't let him reach the end of it. And use silver, if you have it. They have been corpses longer than they were men.",
      ]),
      ...beside(CURWEN, { when: [at('correspondents', 1)], lines: ["Orne's letter. Old paper, a crisp hand, black wax. Your map should show where it fell."] }),
      ...beside(CURWEN, { when: [at('correspondents', 2)], lines: ["Orne first. He writes a civil letter, and he'd put you in a jar."] }),
      ...beside(CURWEN, { when: [at('correspondents', 3)], lines: [HUTCHINSON_LEFT] }),
      ...beside(CURWEN, ...until('sixth_carboy', { when: [at('correspondents', 'done')], lines: [
        "Then there's nobody left to answer the letters. I find that the most cheering thing I've heard in years.",
        "I knew a Dr. Whipple, who sat up one night in the cellar of the Shunned House. His nephew sat up with him, and came out. He's been ordering acid by the carboy. Do see whether he's used it.",
      ] })),
      ...beside(CURWEN, { lines: ['Providence was a pleasant town when I was a boy. I suppose it still is, in the daytime.'] }),
    ],
  },
  {
    id: 'curtis', name: 'Curtis Whateley', title: 'Of the undecayed Whateleys', sign: 'dunwich_village', side: 1, shop: 'curtis',
    look: { coat: 'rust', hat: 'fedora', hair: 'dark', beard: true },
    thanks: { quest: 'dunwich', lines: ['The whippoorwills stopped. They do that when they miss what they come for.', 'Take this. Ma kept it for bad times. I reckon these are bad times.'] },
    topics: [
      { when: [at('dunwich', 'unstarted')], starts: 'dunwich', lines: [
        "You ain't from Dunwich. Nobody comes to Dunwich.",
        "I'm Curtis Whateley. Not them Whateleys. The other ones.",
        "Somethin' big's been walkin' the hills at night. You can't see it. You see the trees go down, and tracks like somebody rolled a hogshead through the mud. It went up Sentinel Hill last night.",
        "Old Wizard Whateley's grandson kept somethin' in that farmhouse. After the boy died it got loose. If you got the stomach, go up the hill and finish it.",
      ] },
      { when: [at('dunwich', 0)], lines: ["Sentinel Hill's to the east. Listen for the whippoorwills. When they all start up at once, it's close."] },
      { lines: ["Folks in the village won't open their doors. Can't say I blame 'em.", "Shells I've got, if you've the Echoes for 'em. Cartridges for that pistol of yours. Ain't much else worth spendin' on."] },
    ],
  },
  {
    id: 'dyer', name: 'William Dyer', title: 'Professor of Geology', sign: 'mountains_camp', side: -1, shop: 'dyer',
    look: { coat: 'grey', hat: 'fedora', hair: 'grey', glasses: true },
    thanks: { quest: 'elder_city', lines: ["You came back. Danforth didn't, not all of him.", "I've been drawing the murals from memory. Take the pages. They show where the builders came from."] },
    topics: [
      { when: [at('elder_city', 'unstarted')], starts: 'elder_city', lines: [
        "Dyer, geology, Miskatonic. Don't ask me how I'm here. The university hasn't sent this expedition yet. I checked the date in my own notebook and it says 1931.",
        "Past the ridge there's a city. It isn't a human city, and it isn't a ruin in any ordinary sense. The things that built it were killed by their own servants.",
        "One of those servants is still in there, a black thing bigger than a railway carriage that talks in its masters' voices. If you go in, don't let it get between you and the way out.",
      ] },
      ...asks('sledge_dogs', [
        "There's another thing. We lost fifty-five dogs on the first expedition. I told everyone it was the wind.",
        "It's gnoph-kehs this time. Great white brutes, six legs when they care to use them, and they bring their own blizzard. They take the dog on the end of the line, every time. Put down five, and I'll open the reserve stores.",
      ]),
      ...beside(SHOGGOTH, { when: [at('sledge_dogs', 1)], lines: ["Five. If it starts to snow and you can hear breathing, that isn't the wind.", 'The wind comes down off the plateau every afternoon, and it sounds like piping.'] }),
      { when: [at('sledge_dogs', 2)], lines: ["Five. I've told the others that the dogs were avenged. It's absurd how much better we all feel."] },
      ...beside(SHOGGOTH, { lines: [
        "Look at them. Asleep, the whole line. They haven't lain down since the landing.",
        'The expedition stores are open to anyone who has come this far: cartridges, lamp oil. I will not say what I want for them.',
      ] }),
    ],
  },
];

export const NPCS: readonly NpcDef[] = [...NEAR_NPCS, ...FAR_NPCS]; // and the far realms' people (npcsFar.ts, round 12)

/** Where the trader at the lamps may stand at each second sign (data/traders.ts), and he as a person: not among the people met (NPCS: the achievement, the epilogues and the map count those). */
export const TRADER_SITES = planTraders(NPCS);
export const TRADERS: readonly NpcDef[] = TRADER_SITES.map((t) => ({
  id: t.id, name: 'Dr. Francis Morgan', title: 'Trading by the lamps', sign: t.sign, side: t.tries[0]?.side ?? 1, look: MORGAN_LOOK, shop: 'wayside', voice: 'morgan', figure: 'morgan',
  topics: [{ lines: [MORGAN_SHOWS] }],
}));

export const npcDef = (id: string): NpcDef | undefined => NPCS.find((n) => n.id === id) ?? TRADERS.find((n) => n.id === id);
