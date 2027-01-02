/**
 * What became of those behind the lit doors (data/shutIns.ts) and of those who wait at the places (data/placePeople/), for the last page
 * (2026-12-29; docs/OUTSIDENESS.md 9.6): helped, left, or wronged. A door's window is lit or dark, and somebody who waited is waiting still or
 * is not. Every line is true under each of the three endings, and whether or not the horror nearest to them has fallen. Which of them are told,
 * and what of each, is systems/fates.ts's to say. Data only.
 */

import type { Fate } from './epilogues';
import { laidKey, replyKey } from './outsideKeys';

export const MORE_FATES: Readonly<Record<string, Fate>> = {
  herrero: {
    done: 'Señora Herrero leaves a lamp on the stairs for whoever comes in late. The pipes in her house have never sung again.',
    undone: "There is no lamp by Señora Herrero's door. The house smells of ammonia as far as the street.",
    wronged: "Señora Herrero found out who had taken the bottle up to the doctor's own door. She lets no rooms to students any more.",
  },
  comte: {
    done: 'The last of the Comtes was thirty-three that year. He had to ask what one does on such a day.',
    undone: 'Antoine was still counting out loud when the lamp by his door burned down.',
    wronged: "Antoine's window is dark. He had been so happy to have a birthday that he opened to whoever knocked.",
  },
  assistant: {
    done: "The detectives called on West's assistant once more, and went away again. He has stopped washing his hands in the night.",
    undone: 'Behind the School of Medicine a man washed his hands until his lamp burned down. The water is still running.',
    wronged: 'The door behind the School of Medicine stands open, and there is no lamp. Whoever called did not have to knock twice.',
  },
  operator: {
    done: 'The Night Operator still rings people up to ask if they are alive. They have grown used to it, and some of them wait for it.',
    undone: 'The board at the Arkham exchange has one light on it that will not go out. Somebody else sits there now, and does not answer it.',
    wronged: 'The Night Operator does not ring anybody up any more. If the telephone goes at night in Arkham, they let it.',
  },
  mazurewicz: {
    done: 'Joe Mazurewicz went back to his looms. He still says his prayers aloud, but with the window open.',
    undone: "Joe Mazurewicz's room was let again in the spring. The new people complain of somebody praying in the walls.",
  },
  ammi: {
    done: 'Ammi Pierce has his lamp lit of an evening, and people come to it. The sky over the blasted heath is only dark.',
    undone: 'Ammi Pierce meant to move away from the heath that spring. He has meant to for forty years.',
    wronged: 'Ammi Pierce has put his lamp out. He does not ask any more what becomes of those who go up to the well.',
  },
  robber: {
    done: "St. John's friend burned his collection, and buried what would not burn. When he hears a dog now he goes to the window, and it is a dog.",
    undone: 'The man by the old churchyard left Arkham on foot, at night. He asked everybody he met whether they had a dog.',
    wronged: 'There is no light by the old churchyard any more. The man who lived there listened for a dog until he heard one.',
  },
  manton: {
    done: 'Joel Manton went back to the East High School. He teaches grammar, and has one line at the foot of the blackboard that nobody may fill in.',
    undone: 'Joel Manton is still in Ward Two. He told the nurse that it was a gelatin, and then a slime, and then he asked for a dictionary.',
  },
  elwood: {
    done: 'Frank Elwood came back to college the next autumn, and was graduated in the following June. He had burned the leaf himself.',
    undone: 'Frank Elwood had to stay out of college for the rest of the term. His lamp was lit all night, and he sat with his back to the window.',
    wronged: "Frank Elwood's window is dark. He was heard to thank somebody at the door, very politely, and to ask for a pen.",
  },
  merluzzo: {
    done: 'Father Merluzzo has more candles now than he can burn. One stands in his window whenever there is a storm, out of courtesy.',
    undone: 'When the lights fail on Federal Hill they still stand round the black church in the rain, with candles under their umbrellas, and count them.',
    wronged: "There is no candle in Father Merluzzo's window. He had been told that it had burnt down, and he believed it.",
  },
  czanek: {
    done: 'Angelo Ricci and Manuel Silva have a stone now, with their names on it. Joe Czanek paid for it. He has sold the car.',
    undone: 'Joe Czanek was seen in Water Street all that winter, waiting for two friends, with the motor running.',
    wronged: "They found the car near the water with the motor running, and nobody in it. There is no lamp by Joe Czanek's door.",
  },
  nephew: {
    done: "The old trees in the yard of the Shunned House bore small, sweet apples that year, and there were birds in them. Dr. Whipple's nephew went to look.",
    undone: "Nothing grew that year in the yard of the Shunned House but what had always grown there. Dr. Whipple's nephew keeps his lamp lit, and the carboys in the hall.",
  },
  malone: {
    done: 'Thomas Malone went back to Chepachet to get well. He can walk past a tall building now, if it is on the other side of the street.',
    undone: 'Thomas Malone has left the police. He will not sleep in a house that has a cellar, or in one with an upper floor.',
  },
  derby: {
    done: 'Edward Derby brought out one more book of verse. It is not much thought of, and every line of it is his own.',
    undone: 'Edward Derby was seen on the Innsmouth road at the wheel of a motor-car, driving very well. He had never learned.',
    wronged: 'They let Edward Derby out of the Sanitarium, because somebody had said that he was himself again. Somebody came out.',
  },
  widow: {
    done: "The captain's widow sleeps now, also when the tide is in. The rope hangs on a nail, and is a rope.",
    undone: "The captain's widow still does not open when the tide is in. The rope was lying across her step again, and it was wet.",
  },
  derussy: {
    done: 'Old Mr. de Russy sleeps in his chair, with the lamp lit. Nobody is walking about on the stairs.',
    undone: "They say in the hills that nobody has a lamp by that door. The old gentleman's house burned down five or six years ago.",
    wronged: 'Old Mr. de Russy sits in the dark. He asks who is on the stairs, and is very polite about it.',
  },
  mamie: {
    done: 'Mamie Bishop says the word Whateley out loud in the village store, and nobody hushes her any more.',
    undone: 'Nobody in Dunwich will say the word Whateley out loud. Mamie Bishop does, when she is alone, to keep her hand in.',
  },
  munroe: {
    done: "Arthur Munroe's story was never printed. His editor called it very well written, and asked him whether he would like a rest.",
    undone: 'Arthur Munroe kept away from his window until there was a great storm. Then he went to look at it.',
    wronged: "Arthur Munroe's shutters are open and his lamp is out. He is leaning from the window, and does not turn round when he is spoken to.",
  },
  atal: {
    done: 'Atal is three hundred years old, and has a kitten asleep in each sleeve. He says that they get heavier.',
    undone: 'The cats of Ulthar held a council, and voted for war. Atal was asked for his blessing, and said that he was very old.',
  },
  sculptor: {
    done: 'The sculptor slept for two days. When he woke there was a cat on the marble head, and he let it lie.',
    undone: 'The neighbours in Ulthar say that the sculptor has always lived alone. He sits by his lamp with his eyes open, and asks them to say it again.',
    wronged: "The sculptor's lamp went out, and he fell asleep. In Ulthar they show two marble heads now, side by side.",
  },
  ilarnek: {
    done: "They kept the small god's temple at Ilarnek, out of good manners. The steps are dry, and the potted fern on the pedestal is doing well.",
    undone: 'The priest of Ilarnek goes out every hour to feel whether the steps are wet. One of these times, he says, they will be.',
    wronged: "There are wet prints on the priest's step at Ilarnek, and his lamp is out. The prints all go in.",
  },
  clapham_lee: {
    done: 'Major Clapham-Lee sits by the burned laboratory with both his hands free. He reports that West is still not speaking to him.',
    undone: 'An officer still walks up to the burned laboratory and stands there. People lift their hats to him, and see too late that he has no hand free.',
    by: [
      [laidKey('black_case', 'furnace'), 'A brass catch was found in the ashes of the burned laboratory. Somebody has put a coat round the man who sits beside the furnace.'],
      [laidKey('black_case', 'step'), 'Major Clapham-Lee has had his word with the man who held the lamp. His face is still turned that way, and it is wax.'],
    ],
  },
  alice: {
    done: 'Alice Keezar went home with the glove in her bag. Somebody had told her that she was right, and she has not had to ask anybody else.',
    undone: 'Alice Keezar sits at the back of the Commencement Theatre with her hat on. The last play was over years ago.',
    by: [
      [laidKey('left_hand_glove', 'nathaniel'), 'Alice Keezar did not see her husband again. But she had been told what he called up the stairs, and she remembered it.'],
      [laidKey('left_hand_glove', 'wingate'), 'Wingate Peaslee has bought new shoes. He sits next to his mother now, and she leaves her hat off.'],
    ],
  },
  ed: {
    done: 'Dan Upton had the letter in time. It was in pencil, in a hand he hardly knew, and he did what it asked of him.',
    undone: "Somebody rang up Dan Upton's house, night after night. He could make nothing of it but a sound like water.",
    wronged: "The letter was read to the end by the one person it ought not to have reached. Nobody knocks at Dan Upton's door, three times or twice.",
    by: [
      [laidKey('last_letter', 'derby'), 'There never was anybody who had to write that letter. The door of the old Crowninshield house stands open in the grass.'],
      [laidKey('last_letter', 'derby_after'), 'There never was anybody who had to write that letter. The door of the old Crowninshield house stands open in the grass.'],
    ],
  },
  iwanicki: {
    done: 'Father Iwanicki wears a nickel cross under his collar, on a knotted chain. He is waiting to hear what became of six rounds.',
    undone: 'Father Iwanicki goes on laying bricks at the church with no roof. He asks whoever stops there what was done with a cross that he blessed.',
    by: [
      [replyKey('iwanicki', 'what_to_bless', 'the_wall'), 'The church in Arkham still has no roof. People sleep in it all the same, close by the new mortar, and nothing stirs in the nave.'],
    ],
  },
  ward: {
    done: 'Somebody reads the headstones aloud in the North Burial Ground at night, and is pleased with them. Now and then he is told what is lit.',
    undone: 'Nobody came back to tell Charles Ward what was lit. He can see that something is, from where he sits.',
    wronged: 'The Providence newspapers wrote that spring of somebody who bit people in the street, at night. He was said to be young, and very sorry.',
    by: [
      [replyKey('ward', 'what_would_you_do', 'words'), "A library book was handed in at Providence that spring, a year overdue. The grass has closed over the place by Curwen's vault."],
    ],
  },
  eliza: {
    done: "Eliza Tillinghast walked home to Power's Lane. The slate at Pawtuxet was left as her father had left it.",
    undone: 'A lady stands at Pawtuxet with her shoes exactly at the edge of the grass, and asks whoever passes about her husband.',
    by: [
      [replyKey('eliza', 'the_slate', 'his'), 'Somebody has swept the farm at Pawtuxet, from the stairs to the door. There is a name on the slate again, and what he was.'],
      [replyKey('eliza', 'the_slate', 'ezra'), 'Two people walk along the fence at Pawtuxet of an evening. He is eighty-four, and she tells him not to hurry.'],
    ],
  },
  barnabas: {
    done: 'There is a chair at the old landing in Innsmouth, close by the water. An old lady sits in it and talks, and says that he was always a good listener.',
    undone: 'Old Barnabas Marsh went into the sea at high water, with two notes in his pocket. He had not been able to decide which to send.',
    wronged: 'Emmeline Marsh was never seen in Ipswich again. Her trunk stood on the platform until the spring, and there was salt on it.',
    by: [
      [laidKey('marsh_note', 'home'), 'Emmeline Marsh went home to Ipswich with her trunk, after fifty-one years. She tells them there that it was gout.'],
    ],
  },
  pth_thya: {
    done: 'The second Mrs. Marsh has all the time there is. She is waiting for one young man to finish his schooling.',
    undone: "On still nights the second Mrs. Marsh lays her arms on the last plank of Zadok's old slip, and would like to know a name.",
    by: [
      [replyKey('pth_thya', 'a_name', 'leaf'), 'A young man from Toledo, Ohio, dreams at night of a garden under the sea. An old lady receives him there, and is very kind.'],
    ],
  },
  lavinia: {
    done: 'The birds have left the dead tree on the ridge at Dunwich. It was quiet there when Lavinia Whateley went.',
    undone: 'The whippoorwills are so loud on the ridge at Dunwich that Lavinia Whateley could not hear it if her boys called.',
    by: [
      [replyKey('lavinia', 'asked_for_me', 'both'), 'The whippoorwills still call on the ridge at Dunwich. Lavinia Whateley listens past them, and is quite happy, for two voices.'],
    ],
  },
  old_whateley: {
    done: 'One stone in the burying ground at Dunwich has been sat on for years, and is cold now. Old Whateley has gone up to his girl on the ridge.',
    undone: "Old Whateley sits in the burying ground at Dunwich, among other people's stones, and tells whoever will listen the price of a cow.",
    wronged: 'There is somebody who knows the long chant from end to end. Old Whateley moves over on his stone, to make room.',
    by: [
      [replyKey('old_whateley', 'square', 'no_card'), 'The whippoorwills got old Whateley in the end. He went off laughing, and they were laughing too.'],
    ],
  },
  noyes: {
    done: 'Mr. Noyes has not been met in Vermont since. In the trees by the Lonely Farm somebody still gives the answers, and nobody reads.',
    undone: 'Mr. Noyes still meets people off the train in Vermont, beside a very good car. Afterwards nobody can say quite what he looked like.',
    wronged: 'There is a wax record on which you make Mr. Noyes a present of eight glass plates. It is played now and then, in the hills, to visitors.',
    by: [
      [replyKey('noyes', 'in_his_stead', 'keep'), 'Eight glass plates were shown to one man at Miskatonic, behind a locked door. Mr. Noyes wrote afterwards to ask how he was.'],
    ],
  },
  jan_martense: {
    done: 'The half stone behind the Martense Mansion says that Jan Martense was killed by his brothers. Nobody runs from him any more.',
    undone: "There is still nothing on Jan Martense's grave. Whatever comes up out of that house is laid to him.",
    by: [
      [replyKey('jan_martense', 'gone_for_a_soldier', 'to_albany'), 'A letter came to Albany that spring, a hundred and sixty years late. It was for a Mr. Jonathan Gifford, and said that the writer was on his way.'],
      [replyKey('jan_martense', 'gone_for_a_soldier', 'by_lightning'), "When it thunders over the Martense Mansion they come up, as they always have. One of them walks upright, and begs everybody's pardon."],
    ],
  },
  general: {
    done: 'The zoogs pay the cats of Ulthar in grouse and pheasants. The old general counts them himself, and sends one back.',
    undone: 'The old general of the cats still looks along the roofs of Ulthar. His grandson has asked him twice what they are waiting for.',
    wronged: 'What is left of the zoogs does not come out of its holes. A very small captain sits bolt upright among the cats of Ulthar, and does not play.',
    by: [
      [replyKey('general', 'what_did_they_say', 'laughed'), 'The old general knows now that the zoogs did not laugh. He has not told his captain.'], // (he has been told since)
    ],
  },
  nurse: {
    done: 'The grass has stood up again where the old nurse sat. Kuranes has been seen with a clean neck.',
    undone: 'An old woman sits in the grass by the hollow, and brushes a small hat. She has only shut her eyes a minute.',
    by: [
      [replyKey('nurse', 'wanted', 'go_home'), 'Kuranes keeps a small sailor hat beside the crown. It does not fit him. The ambassadors have been told not to ask.'],
    ],
  },
  barzai: {
    done: 'Barzai the Wise has stopped shouting. On clear nights somebody over the ledge can be heard to say "Hush".',
    undone: 'Barzai the Wise hangs over his ledge, neither up nor down, and counts the stars. He has got past six thousand.',
    by: [
      [replyKey('barzai', 'what_would_he_have', 'go_up'), 'There is one star more over Hatheg-Kla than there was. Atal says good night to it.'],
    ],
  },
  parker: {
    done: "Parker undid the mate's splice, and did it over again. Johansen says six names now.",
    undone: "Johansen still says seven names, and splices his line. At R'lyeh somebody is running up a stair.",
    by: [
      [replyKey('parker', 'did_they_hold_the_boat', 'three_years'), "Once in every quarter of an hour there is a pull on the line in Johansen's hands. He gives it a little more."],
    ],
  },
  old_one: {
    done: 'The matches at the wrecked camp stand upright in the snow, one for each of them. When the wind takes one, it is put back.',
    undone: 'An electric torch still burns at the wrecked camp. Somebody lays out matches in the snow by its light, and does not know where to put the last.',
    by: [
      [replyKey('old_one', 'whose_grave', 'the_men'), "Professor Dyer never reported that Lake's knives had been found. They lie by the sixth grave at the wrecked camp, and are kept clean."],
    ],
  },
  danforth: {
    done: 'Danforth rode out to Cambridge through the tunnel, and did not say the stations. At Harvard he got off, and bought a paper.',
    undone: 'Professor Dyer still asks Danforth what he saw when he looked back. Danforth tells him the stations from Boston out to Cambridge, in their order.',
    by: [
      [replyKey('danforth', 'the_glass', 'look'), 'Danforth writes to one person every spring, to ask whether it has got any smaller. His own, he says, is about the size of a dog.'],
    ],
  },
  khephnes: {
    done: "Somebody borrowed Khephnes's account from the archive at Pnakotus, and brought it back in good time. One sum had been put right in the margin.",
    undone: 'Khephnes was sent home to Xois, and had forgotten all of it. A tall man still calls there with presents, and asks one small question before he goes.',
    wronged: 'Khephnes keeps the granary at Xois, and a page for a tall man who brings him presents. There is only one column on it.',
    by: [
      [replyKey('khephnes', 'the_account', 'hear'), 'Khephnes was sent home to Xois with nothing in his head but barley. The next present that he was brought he put down among the debts, and could not have said why.'],
      [replyKey('khephnes', 'the_account', 'burn'), 'There is a new account in the archive at Pnakotus, in two columns. It does not begin at Xois, and it is not finished.'], // (burned, and begun again since)
    ],
  },
  tla_yub: {
    done: 'Nobody stands at the sealed gate of Yoth any more. Zamacona has a second place laid at his supper, and puts the larger half of the bread there.',
    undone: 'A blue torch still goes from side to side before the sealed gate of Yoth. Zamacona counts his beads by it, from a long way off.',
    by: [
      [replyKey('tla_yub', 'the_watch', 'hers'), 'The steps before the sealed gate of Yoth are swept every evening. A gentleman comes as far as the second one, and says good evening.'],
    ],
  },
  b67: {
    done: 'The gentleman in B-67 still speaks of Thursday. When there is a step on the gravel he stops in the middle of a word, and listens.',
    undone: "At the Winged Ones' Roost a cylinder stands apart from the others, with its lid off. The paste on the label has dried by now.",
    wronged: 'On Thursdays somebody goes walking in the hills of Vermont, very civil, with his boots laced the wrong way round. It is only ever for an hour.',
    by: [
      [replyKey('b67', 'an_hour', 'strike_out'), "Henry Akeley is on nobody's list for Thursday. The gentleman in B-67 had told them that he was shy, and they were very nice about it."],
      [replyKey('b67', 'an_hour', 'hour'), "There is a cylinder at the Winged Ones' Roost with the label scraped off. They have been told that somebody is fond of walking."], // (lent, and the name taken off the label since)
    ],
  },
  de_marigny: {
    done: 'Etienne de Marigny has put out two glasses beside his clock in New Orleans. He expects to hear a good deal about the other forty lines.',
    undone: "Carter's parchment lies beside a tall clock in New Orleans, and Etienne de Marigny cannot read a word of it. It says how one comes back.",
    by: [
      [replyKey('de_marigny', 'the_parchment', 'keep_it'), 'A gentleman called on Etienne de Marigny in New Orleans, and could read the parchment. He had to be asked in. He kept his gloves on.'],
      [replyKey('de_marigny', 'the_parchment', 'the_clock'), 'Etienne de Marigny found his umbrella again, in the foot of the clock where he had lost it. It was wet.'],
    ],
  },
  zebulon: {
    done: 'Old Zebulon Whateley sleeps without his boots now. When he stops in the middle of a story, somebody in Dunwich says, "And what then, Zeb?"',
    undone: 'Nobody could wake old Zebulon Whateley. He lies at Dunwich in his boots, and holds his mouth shut with both hands.',
    wronged: 'There is a wood past the bridge at Dunwich now, and nobody remembers planting it. It stands all round the first house, up to the door.',
    by: [
      [replyKey('zebulon', 'sing_it_back', 'telephone'), 'Old Zebulon Whateley woke up hungry, and without his pipe. Now and then he hums the first half of something, and stops, and waits.'],
    ],
  },
  edmund: {
    done: 'In the hills behind Arkham, a little way above the old Carter place, somebody has walked up and down in the night. He did not seem to be in any hurry.',
    undone: 'In the first glass of the Pale Lattice there is a man with one foot off the ground. He is listening for somebody behind him.',
    wronged: 'The attic of the Carters smells of spices, and nobody can say of which. Whatever is laid away there is found with its lid off.',
    by: [
      [replyKey('edmund', 'in_the_box', 'a_warning'), "There was a slip of paper in the box with Randolph Carter's key. He has it in his pocket-book now, and has begun to take it seriously."],
    ],
  },
  sngac: {
    done: "There is a violet light at the edge of the Piping Dark, and it is not a star. Anybody who should fall out there has something to fall toward. S'ngac is still not sure what a planet is for.",
    undone: "The pipes of the Mute Choir say good evening from time to time, one note to each word. It is S'ngac, practising.",
    wronged: 'A brown bottle stands on a shelf, and is a little warm. Whoever takes the room for a night asks in the morning which of the neighbours plays the flute.',
    by: [
      [replyKey('sngac', 'a_stopper', 'as_you_are'), "S'ngac has been as far as the last of the lamps, and on one occasion a little farther. It has told the others. They do not believe in lamps."],
    ],
  },
  corey: {
    done: 'In the Spheres, near the great key, an old man used to call somebody in to his supper. He has been told something, and has left off calling.',
    undone: 'An old man goes round the Spheres with a lantern, and calls somebody in to his supper. Those who have heard him say that they very nearly went.',
    by: [
      [replyKey('corey', 'is_he_in', 'is_coming'), 'Benijah Corey is sitting by the great key with his lantern at his feet. Somebody is expected. There is a plate for him, with another plate over it.'],
      [replyKey('corey', 'is_he_in', 'had_supper'), 'Benijah Corey has gone in, and sat down. He let the kitchen door bang, and nobody at the table said a word about it.'],
    ],
  },
  lillibridge: {
    done: 'A reporter was at the Court to the end, with a notebook. He is said to have got all of it, and to have spelt everybody correctly.',
    undone: "Edwin Lillibridge is still looking for a witness who can do without the word 'large'.",
    wronged: 'A very full account of the Court has been going from hand to hand. It is beautifully written, and whoever has read it says that there is really nothing to worry about.',
    by: [
      [replyKey('lillibridge', 'the_story', 'home'), 'The Providence Telegram had forty pages from its Mr. Lillibridge, thirty-five years late. Father Merluzzo has cut them out, and keeps them with the candles.'],
    ],
  },
};
