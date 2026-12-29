/**
 * The favours of the people shut in (2026-12-27, asked for: "a diverse range of side quests (e.g., retrieval and elimination tasks)",
 * "sequential side quests for optional bosses", and people "unseen", met "through windows or doors"; docs/SIDE_QUESTS.md). Each is asked
 * from behind a lit door (data/shutIns.ts), wants something done near by, and then knows where one of the lesser horrors keeps and what
 * is to be watched for in it: so a horror that nobody led to has someone who does, in the order of what the horrors ask. A link names the
 * next (`next`), whose first stage is only a door to knock at. What each pays, its gift and its reward together, is a level or a little more
 * at its horror's standing (tests/questPay.test.ts). Data only.
 */

import { deedKey, turnedKey } from './outsideKeys';
import type { QuestDef, QuestGift, QuestStage } from './quests';

/** The asking of it, which nothing done beforehand passes over: whoever is behind the door is heard before they are paid (`waits`). */
const knock = (npc: string, note: string): QuestStage => ({ goal: { kind: 'talk', npc }, note, waits: true });
const back = (npc: string, note: string, gift?: QuestGift): QuestStage => ({ goal: { kind: 'talk', npc }, note, ...(gift && { gift }) });
const fetch = (thing: string, note: string): QuestStage => ({ goal: { kind: 'fetch', thing }, note });
/** `waits`: the first of two horrors, which the fall of the second does not close. */
const slay = (boss: string, note: string, gift?: QuestGift, waits?: true): QuestStage => ({ goal: { kind: 'slay', boss }, note, ...(gift && { gift }), ...(waits && { waits }) });
const hunt = (region: string, kind: string, n: number, note: string): QuestStage => ({ goal: { kind: 'hunt', kinds: [kind], n, region }, note });

/** A favour of the shut-in: the horror may have fallen before anyone asked (`lenient`), and then it is paid for as soon as they have been heard. */
const favour = (title: string, next: string | undefined, done: string, reward: QuestGift, ...stages: QuestStage[]): QuestDef => ({ title, lenient: true, ...(next && { next }), stages, done, reward });

export const SHUT_IN_QUESTS: Readonly<Record<string, QuestDef>> = {
  // the university grounds
  cold_room: favour(
    'The Cold Room', 'thirty_two', "Dr. Muñoz is dead, and this time it took. The pipes in Señora Herrero's house have stopped singing.", { echoes: 600 },
    knock('herrero', 'A lamp burns by a door on the Miskatonic Quad. Someone is awake behind it. Knock.'),
    fetch('ammonia', "Señora Herrero's lodger, Dr. Muñoz, keeps his rooms cold with ammonia. Her son left the last bottle at the Commencement Theatre and ran. She wants it before the doctor comes to ask for it himself."),
    back('herrero', 'I have the ammonia. Señora Herrero is waiting for it behind the lit door on the Quad.', { echoes: 300 }),
    slay('dr_munoz', 'She will send him no more ammonia. Dr. Muñoz has been dead for eighteen years and only the cold keeps him on his feet. His rooms are past the theatre, and they are getting warm.'),
  ),
  thirty_two: favour(
    'Thirty-Two', 'wests_six', 'Charles le Sorcier is dead, and the last Comte may be thirty-two for a whole year.', { echoes: 1000 },
    knock('comte', 'There is another lit door, toward the old castle cellars. A Frenchman sits behind it and counts out loud. Knock softly.'),
    fetch('counts_paper', "Every man of the Comte's house has died at the age of thirty-two, and tonight it is his turn. His father wrote down what he suspected. The paper is hidden at the Founders' Rotunda."),
    back('comte', "I have the old Count's paper. It should go under the Comte's door while there is still some of him to read it.", { echoes: 500 }),
    slay('charles_le_sorcier', 'It was never a curse, it was a man. Charles le Sorcier has sat in the cellars of the castle for six hundred years, and once in a generation he goes upstairs and does the thing himself. Go down before he comes up.'),
  ),
  wests_six: favour(
    'What West Left Walking', 'light_on_the_board', "The crypt under the castle is quiet. West's assistant has one step fewer to listen for.", { echoes: 1500 },
    knock('assistant', 'Someone behind the School of Medicine washes his hands all night. There is a lamp by his door. Knock, but not twice.'),
    hunt('hub', 'reanimated_corpse', 6, 'Herbert West raised the dead, and six of his are still out on the grounds. His assistant is the last person they have to visit. Put them down.'),
    back('assistant', "Six of West's dead have stopped walking. His assistant has silver in a drawer for whoever did it.", { echoes: 600, silver: 6 }),
    slay('the_outsider', "One of the dead was never West's. It lives in the crypt below the castle, and it has started to climb the stair again. Silver was cast for things that used to be men."),
  ),
  // Arkham
  light_on_the_board: favour(
    'A Light on the Board', 'loom_fixer', 'I hung up for her, and nobody is holding the line in the swamp any more.', { echoes: 1800 },
    knock('operator', 'In Arkham the girl on the telephone exchange has her lamp lit, close by the Elder Sign called Arkham Streets. She rings people up to ask if they are alive.'),
    fetch('field_telephone', "Every line out of Arkham is dead but one, and nobody ever put that one in. It is a field telephone, and the man who had the other end of it dropped it on Hangman's Hill. She wants the set."),
    back('operator', 'I have the field telephone. It is warm. The operator said she could find out who is on the line if she had both ends of it.', { echoes: 800 }),
    slay('voice_in_the_tomb', 'Something is holding the line in the tomb in the swamp, and it has asked her if she is alone. Follow the wire, and hang up for her.'),
  ),
  loom_fixer: favour(
    "The Loom-Fixer's Rats", 'reservoir', 'Joe Mazurewicz has nobody listening under his window. Father Iwanicki\'s silver went into my pocket.', { echoes: 1700, silver: 12 },
    knock('mazurewicz', 'A loom-fixer called Mazurewicz has been praying into the telephone for days. His lamp is by the Witch House.'),
    hunt('arkham', 'rat_swarm', 5, 'The rats have gone out of the walls of the Witch House and into the streets, and they carry what they see to the thing with the little hands. Five fewer heaps of them, Mazurewicz says, and the thing is deaf.'),
    back('mazurewicz', 'Five fewer heaps of rats. Mazurewicz has some silver that Father Iwanicki blessed, and no gun to put it in.'),
  ),
  reservoir: favour(
    'What the Well Kept', 'jade_hound', "The sky over the blasted heath is black, and nothing but black. Old Ammi Pierce will have watched it change.", { echoes: 2200, stones: 1 },
    knock('ammi', 'Old Ammi Pierce lives by the burned heath, and nobody has gone to see him since the reservoir. He has his lamp out for somebody.'),
    fetch('merwins_lantern', 'The boy Merwin went out to the well one night, forty years ago, and only his lantern was found, run like wax. Ammi buried it, and it is lying on top of the ground again. He wants to feel if it is warm.'),
    back('ammi', "I have Merwin's lantern. Ammi wants it on his step.", { echoes: 900 }),
    slay('colour_out_of_space', "What came down in the Gardners' yard did not all go up again. It has had forty years of feeding since, in the dry basin behind the new dam on the heath. It draws you: do not stand still for it."),
  ),
  jade_hound: favour(
    'The Jade Hound', 'ward_two', 'The baying has stopped, and there was never a dog.', { echoes: 2600 },
    knock('robber', 'Something howls down by the old churchyard, and I do not believe that it is the wind. A man lives by there with his lamp lit.'),
    fetch('jade_amulet', 'He and St. John took a green jade amulet out of a grave in Holland, and St. John is dead of it. He was carrying it back when the ghouls took it from him. It is in the Ghoul-Warren under Hill Street.'),
    back('robber', 'I have the amulet. When I picked it up I heard a dog. I did not look round.', { echoes: 1000 }),
    slay('the_hound', 'It can smell the jade through stone, and it is waiting in the old churchyard. It is a thing with teeth and no more than that. Silver hurts it.'),
  ),
  ward_two: favour(
    'Ward Two', 'black_book', 'The deserted house is empty, and what was in it still has no name. Joel Manton can stop looking for one.', { echoes: 2800 },
    knock('manton', "Joel Manton, the principal of a high school, is shut up in St. Mary's Hospital in Arkham. He used to laugh at every story of this kind, and has stopped. There is a lamp by the door."),
    hunt('arkham', 'ghoul', 5, 'The ghouls take what the hospital throws away and carry it off across Arkham to eat, and Manton cannot hear himself think. Five fewer, and he will say what it was that he saw. He has told nobody.'),
    back('manton', 'Five fewer ghouls in Arkham. Manton should be able to hear himself think.', { echoes: 1000 }),
    slay('the_unnamable', 'It goes home to the deserted house by the old burying ground. He has taught grammar for twenty years and cannot find the noun. It does not need one.'),
  ),
  black_book: favour(
    'The Leaf He Signed', __DEMO__ ? undefined : 'last_candle', // (the demo ends in Arkham, and so does the chain)
    "The tall man no longer comes to Elwood's window, and nobody is asking for Walter Gilman's name.", { echoes: 3200, stones: 1 },
    knock('elwood', "Frank Elwood had the room under Gilman's in the Witch House. He will not put his lamp out, and he thinks it was his fault."),
    fetch('signed_leaf', 'Gilman signed the black book out past Meadow Hill, and the leaf with his name on it is still blowing round the top of that hill. While there is such a leaf he is theirs. Elwood wants to burn it.'),
    back('elwood', "I have the leaf with Gilman's name on it. Elwood has the stove lit.", { echoes: 1200 }),
    slay('black_man', 'The Black Man will want another name for his book, and he has asked Elwood for his. He waits on the island in the black river, at the edge of Arkham. He never raises his voice.'),
  ),
  // Providence
  last_candle: favour(
    'The Last Candle', 'third_man', 'Nothing in the steeple on Federal Hill minds a light any more.', { echoes: 3500 },
    knock('merluzzo', 'In Providence, a priest on Federal Hill has one candle left. Somebody ought to see how much candle it is.'),
    fetch('easter_candle', "The thing in the steeple cannot bear a light, and Father Merluzzo's people have burned nearly every candle they had. Old Tommaso carried the great one up to the Ladd Observatory and did not come down."),
    back('merluzzo', 'I have the Easter candle. I find that I am carrying it like a child.', { echoes: 1200 }),
    {
      ...slay('haunter_of_the_dark', 'The great candle is in his window and the thing in the steeple is watching it, and not me. Go up into the black church while it burns.'),
      instead: [{ told: deedKey('candle_kept'), untold: turnedKey('candle_kept'), note: 'I told Father Merluzzo that the great candle had burnt down. It is in my bag. The thing in the steeple has nothing to watch in his window now, and watches me. Go up into the black church.' }], // (data/asks/merluzzo.ts: he was told so, and has not been told otherwise)
    },
  ),
  third_man: favour(
    'The Third Man in the Car', 'correspondents', "The Terrible Old Man is dead, and nobody talks to the bottles on his table.", { echoes: 4500 },
    knock('czanek', 'A man near Water Street wants to confess, but only through a door. He is more afraid of an old sailor than of God.'),
    hunt('providence', 'winged_hybrid', 5, 'Joe Czanek waited in the car while his friends went in to rob a feeble old man. They did not come out. There are things with wings on the roofs that watch him for the old man. He wants five of them down.'),
    back('czanek', "Five of the winged things are down. Czanek said he would tell me what is in the old man's house.", { echoes: 1500 }),
    slay('terrible_old_man', 'The Terrible Old Man keeps a table of bottles, and he talks to them, and they answer. Two of them are new. Czanek wants his friends let go.'),
  ),
  correspondents: favour(
    'The Correspondents', 'sixth_carboy', 'Orne and Hutchinson are dust, and nobody will be putting it in a jar.', { echoes: 4500, silver: 6 },
    knock('willett', 'Dr. Willett, by the Elder Sign on Benefit Street, has been asking for me. He knows more than he likes about an old wizard called Joseph Curwen, and he says that Curwen had two friends.'),
    { goal: { kind: 'read', doc: "Orne's Letter to Curwen" }, note: "Curwen had two friends as old as himself, Simon Orne and Edward Hutchinson, and they have come to be near him. A letter of Orne's is lying before his gate in Providence. Read it." },
    slay('simon_orne', 'Simon Orne left Salem in 1720 without looking a day older. He and Hutchinson are apart tonight, and Dr. Willett says to take him while they are.', { echoes: 3000 }, true),
    slay('edward_hutchinson', "Edward Hutchinson had a castle in Transylvania, and two hundred years of servants. He keeps another in Providence now, with a lightning rod on it. He is the last of Curwen's friends."),
  ),
  sixth_carboy: favour(
    'The Sixth Carboy', 'red_hook', 'The cellar of the Shunned House smells of a cellar, and of nothing else.', { echoes: 5000 },
    knock('nephew', 'Dr. Willett knew a Dr. Whipple, who sat up one night in the cellar of the Shunned House. His nephew sat up with him, and came out. There is a lamp by his door.'),
    fetch('vitriol', "Whipple's nephew knows what kills the thing in the cellar: oil of vitriol. He ordered six carboys and five came. The carter left the last one at Curwen's old farm at Pawtuxet."),
    back('nephew', 'I have the sixth carboy. I have kept it upright, nearly all the way.', { echoes: 1800 }),
    slay('shunned_house_entity', 'The nephew is pouring it down from the street. The shape in the mould on the cellar floor is only its elbow. When it wears a face I know, that is the time to strike.'),
  ),
  red_hook: favour(
    'The Singers of Red Hook', 'doorstep', 'The singing under Providence stopped in the middle of a word.', { echoes: 5000, stones: 1 },
    knock('malone', 'An Irish policeman by the old vaults has boarded up everything above his ground floor. Ask him what he saw in Brooklyn.'),
    hunt('providence', 'cthulhu_cultist', 8, 'The cellars of Red Hook have come to Providence, singers and all, and they go down to her in ones and twos, smiling. Malone wants eight of them out of the choir.'),
    back('malone', 'Eight fewer singers. Malone promised me the one thing he ever saw frighten her.', { echoes: 1800 }),
    slay('lilith', 'She sits on a golden seat in the vaults under Red Hook, and she laughs. A dead man once ran at that seat and tipped it into the water. Do not be respectful.'),
  ),
  // Innsmouth
  doorstep: favour(
    'The Frightened One', 'the_rope', 'Ephraim Waite is dead, in whosever face it was. Edward Derby has his own to himself.', { echoes: 5000 },
    knock('derby', 'There is a lamp by a door near the square in Innsmouth. The man inside it is not always the same man. Be gentle with the frightened one.'),
    hunt('innsmouth', 'innsmouth_hybrid', 6, 'Edward Derby married Asenath Waite, and it was old Ephraim who looked out of her face. Whenever he runs, men of the town walk him back. He wants six of them down while he is still the one asking.'),
    back('derby', 'Six of them have stopped walking past his door. Edward Derby could go now, if his hand would turn the handle.', { echoes: 2000 }),
    slay('ephraim_waite', 'Ephraim is in his own old house, the one that stands by itself out past the last streets of Innsmouth, in a face that is not his. The woman it belonged to is years dead, and I must not stop because it looks at me.'),
  ),
  the_rope: favour(
    'The Rope', 'portrait', "The tide has gone out at Martin's Beach, and left nothing behind it but a rope.", { echoes: 8500 },
    knock('widow', 'A widow at the end of Innsmouth will not open when the tide is in. She has a rope in there with her.'),
    { goal: { kind: 'give', npc: 'widow', item: 'laudanum' }, note: "Twelve men walked into the sea at Martin's Beach holding a rope they could not let go of, and the captain's widow has not slept since. For one dose of my laudanum she will tell me what was on the other end. If I have none left, a rest at an Elder Sign fills the bottle." },
    slay('martins_beach_horror', 'It is her eye. She looks at you and your feet go. She comes in at Martin\'s Beach, by the old inn, when the moon is on the water, looking for her child. Look at anything else.'),
  ),
  // Dunwich
  portrait: favour(
    'The Portrait', 'cipher', 'She has stopped walking, and all her hair lies still.', { echoes: 5500 },
    knock('derussy', 'An old gentleman in the hills by Dunwich buried his whole family himself. He could do with a visitor. There is a lamp by his door.'),
    fetch('marshs_canvas', "Marsh painted de Russy's daughter-in-law as she was, and nobody in the house lived long after that. Somebody has hung the canvas on the Round Mountain stones. Bring it to him rolled, with the paint inside."),
    back('derussy', "I have the canvas, and I did not look. It goes under Mr. de Russy's door.", { echoes: 1500 }),
    slay('medusa_gorgon', 'She felt it burn. She is up, with all that hair awake, and walking in what the fire left of Riverside, the old plantation house. Keep your eyes down, as you would with any lady.'),
  ),
  cipher: favour(
    "Wilbur's Diary", 'the_window', "The lamp at the Whateley farm is out, and nobody will light it again.", { echoes: 6000 },
    knock('mamie', 'Mamie Bishop, in Dunwich village, is the only one there who will say the word Whateley out loud. She could use somebody to say it to.'),
    fetch('wilburs_diary', 'They say Wilbur Whateley died in the library at Arkham, but somebody lights the lamp at the farm. A deputy took his diary off the place and got as far as the covered bridge. Mamie can read the cipher.'),
    back('mamie', "I have Wilbur's diary, and I cannot read a word of it. Mamie Bishop can.", { echoes: 2000 }),
    slay('wilbur_whateley', 'He did not finish dying, and he has left off his coat. He is at the Whateley farm. It is what he kept buttoned up that wants watching.'),
  ),
  // Vermont
  the_window: favour(
    'Away from the Window', 'no_photographs', 'Arthur Munroe has his story, and he has kept away from the window.', { echoes: 7500, silver: 6 },
    knock('munroe', 'There is a newspaperman up in Vermont who will not come to his window. Do not ask him to.'),
    hunt('vermont', 'martense_degenerate', 8, 'The Martense family went indoors two hundred years ago, and then they went down. One eye is blue and one is brown. Arthur Munroe wants eight of them stopped. He says he is not fit to be seen himself.'),
    back('munroe', 'Eight of the Martense are down. Arthur Munroe owes me for a story.'),
  ),
  no_photographs: favour(
    'No Photographs', 'kittens', 'Five of the Outer Ones went down, and Albert Wilmarth sat up with his notebook.', { echoes: 7500, insight: 1 },
    knock('wilmarth', 'Albert Wilmarth, at the foot of the road in Vermont, has a professional question. He says that it is also a grudge.'),
    hunt('vermont', 'mi_go', 5, 'Akeley\'s dogs killed one of the Outer Ones once, and when he photographed it there was nothing on the film but his woodshed. Wilmarth would like to know what they do with their dead. Five of them in one night ought to show him.'),
    back('wilmarth', 'Five of them are down. They do not show on a photograph, so Wilmarth will take my word.'),
  ),
  // the dream lands
  kittens: favour(
    "The Cats' Council", 'sleepless', 'The cats of Ulthar have had their eight zoogs, and there will be no war.', { echoes: 10000, stones: 2 },
    knock('atal', 'Atal, the old priest of Ulthar, would like a word. There is a cat asleep against his door, so it will have to be through it.'),
    hunt('dreamlands', 'zoog', 8, 'The zoogs have been taking kittens, and when cats hold a council they vote for war. If eight zoogs were found dead, the council might feel that it had been attended to.'),
    back('atal', 'Eight fewer zoogs. I should take Atal the news for the council.'),
  ),
  sleepless: favour(
    'The Marble Head', 'wet_feet', 'Hypnos is gone from the tower, and the sculptor may close his eyes.', { echoes: 8500, insight: 1 },
    knock('sculptor', 'There is a man in Ulthar who is afraid to close his eyes. The cats will not sit with him.'),
    fetch('marble_head', 'He had one friend, who slept, and in the morning the neighbours told him that he had always lived alone. They showed him a marble head. The merchants of Leng have it now. He wants to know whose face it is.'),
    back('sculptor', 'I have the marble head. It should be held up to his window. If he has stopped answering, I am to kick the door.', { echoes: 3000 }),
    slay('hypnos', 'He gave Sleep a face, and it has gone about in it ever since. Hypnos is in the tower where he used to work. He will be very kind. Do not lie down.'),
  ),
  wet_feet: favour(
    'Wet Feet', undefined, 'Bokrug has gone back into the lake, and the mist went with it.', { echoes: 10000, stones: 1 },
    knock('ilarnek', 'By the lake at Ilarnek there is a priest who asks everybody if their feet are wet. There is a lamp by his door.'),
    fetch('green_idol', "The little green god of Ib has got down off its pedestal and started for home. It is a long way, and it has very short legs. The priest of Ilarnek would look for it in the Wamps' Fen."),
    back('ilarnek', 'I have the idol of Ib. It has turned round twice in my pocket.', { echoes: 3000 }),
    slay('bokrug', 'It is awake, and his words are no use to anyone. Bokrug comes up at the old quay of Ib, along the shore, when the mist is green. It has been patient for a thousand years, and it will not hurry.'),
  ),
  // the far camps: a hunt each, of those who are met at their signs
  sledge_dogs: favour(
    'The One on the End', undefined, "Nothing takes the dog on the end of the line at Dyer's camp any more.", { echoes: 9000, stones: 1 },
    knock('dyer', 'Professor Dyer, at the camp below the mountains, is short of dogs.'),
    hunt('mountains', 'gnoph_keh', 5, 'The gnoph-kehs come down in the blow and take the dog on the end of the line. Dyer would like to see how they care for it. Five of them would do.'),
    back('dyer', 'Five of the gnoph-kehs are down. Dyer promised to open the reserve stores.'),
  ),
  low_ceilings: favour(
    'Low Ceilings', undefined, 'The diggers at Pnakotus have gone back to work.', { echoes: 10000, stones: 1 },
    knock('nathaniel', "Nathaniel Peaslee's diggers have stopped work, and he knows why."),
    hunt('pnakotus', 'nameless_city_reptile', 5, 'They built a city under the sand with ceilings four feet high, and it was a long time before anybody thought why. They crawl. They have had three of the diggers. Nathaniel wants five of them stopped.'),
    back('nathaniel', 'Five of them have stopped crawling. The diggers will want to hear it from Nathaniel.'),
  ),
};
