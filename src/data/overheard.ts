/**
 * What the people say to themselves (round 34): those met in the dream are not still while the investigator
 * walks by. Passing near one, who has not yet been heard since the last rest or death, a line of what is on their mind
 * is overheard, a few words low on the screen (systems/overheard.ts, ui/hud.ts). Each says what they would not say to a
 * stranger's face, and none says anything that depends on how far the story has gone, but for the few that wait their time (`NOT_BEFORE`). Text only: not spoken, so no
 * recording stands behind it. What those who wait at the places of interest say to themselves, or are seen to do
 * (data/speech.ts `seen`), stands with all else that is theirs, in data/placePeople/ (2026-12-28).
 */

import type { Cond } from './asks/types';
import { keptKey, lostKey } from './outsideKeys';
import { everybody } from './placeFolk';

const MET: Readonly<Record<string, readonly string[]>> = {
  peaslee: [
    'The first of the month. Or the second. I wrote it down somewhere.',
    'A man cannot be this tired and still be asleep.',
    'Armitage will have missed me by now. Or he has not noticed. I cannot say which is worse.',
  ],
  gilman: [
    'Seventeen corners on this street. I counted again. Seventeen.',
    "If the angle's right, the wall is only a suggestion.",
'She was never farther than the corner of the room.',
  ],
  morgan: [
    "Lamp oil burns blue if you add the right salts. Don't ask me which.",
    "I've opened stranger things than this town. Not many.",
    'One does what one can, with a scalpel and a lamp.',
  ],
  kuranes: [
    'The towers of Celephaïs shine from here, when the wind is east.',
    'I was poor in London once. Strange how little of it I miss.',
    'They all come tired. Then they stay, or they do not.',
  ],
  zadok: [
    "Don't ye look at 'em when they come up. Don't.",
'Obed Marsh knew... heh... Obed knew what he knew...',
    "Thirsty. Always thirsty. Ye'd think the sea'd be good for that.",
  ],
  wilmarth: [
    'The buzzing stops when I look at the trees. I would rather it did not.',
    'A face and two hands, in a chair. A mask. That was all that was left of him.',
    'Folklore says not to follow the lights in the hills. Folklore is usually right.',
  ],
  willett: [
    'I burned the notes. I should have burned the house.',
    "Pawtuxet at night. I'd forgotten how the dark smells there.",
    'I put him in the ground in April. The ground is a poor place to keep some men.',
  ],
  curtis: [
    "The whippoorwills ain't started yet. Give 'em time.",
    "Ma says never go up the hill after dusk. Ma ain't been wrong yet.",
    "Trees down in Cold Spring Glen again. Somethin' walked there.",
  ],
  dyer: [
    "Tekeli-li. Tekeli-li. No. Don't say it.",
    'That wind off the plateau is piping again, like a flute that has forgotten its tune.',
    'My notebook says 1931. My watch says it is still afternoon.',
  ],
  nathaniel: [
    'Five years I was elsewhere, and the account is in my own hand.',
    'The sand gets into everything. Even the memories.',
    'A scholar, and not unkind. It only wanted to know.',
  ],
  zamacona: [
    'Coronado turned back. I did not. Dios me perdone.',
    'Nobody here ages. Nobody here dies. I would give a good deal to die.',
    'The grass was as high as a horse. I think I remember the grass.',
  ],
  johansen: [
    'The angles. The angles were all wrong. They are still wrong.',
    'I took the wheel and I did not look back. You must not look back.',
    'Briden. Guerrera. Donovan. Ångstrom. Hawkins. Parker. Rodriguez. I say the names so they are said somewhere.',
  ],
  akeley: [
    'I can see them from here, the cylinders, in their rows. Mine is the fourth from the end.',
    'They are polite. That is the worst of it. They are always so polite.',
    'The sun is only a star from here. I keep forgetting.',
  ],
  carter: [
    'I have been through that gate more times than I will say.',
    "The key opens what it opens. It doesn't ask whether you wanted it open.",
    "Ask him nothing. 'Umr at-Tawil will answer anyway.",
  ],
  nasht: [
    'Seven hundred steps. Seven hundred. Tell them to count.',
    'Those who seek Kadath are told. They go on.',
    'The flame knows who has passed it.',
  ],
  // Those shut in (2026-12-27; data/shutIns.ts), heard through the door as one passes it: until they have been spoken with, by no name.
  herrero: ['There was ice on my ceiling every summer. I had stopped wiping it.', 'He is a good lodger. He pays. He is a good lodger.'],
  comte: ['Four minutes past. Five. I have had longer minutes.', 'Grandfather had a cough that week. He thought it would be the cough.'],
  assistant: ['They are slow on the stairs. They were always slow on the stairs.', 'Wash. Rinse. West used to say that I had a good pair of hands.'],
  operator: ['Number, please. Number, please. Somebody say a number.', "One word left in this crossword, and I don't care for the word."],
  mazurewicz: ['A rat with hands, I tell the landlord. So charge him rent, he says.', 'Saint Stanislaus, it is in the wall by the bed again.'],
  ammi: ["There's no wind, and the trees are moving.", "Forty years, and I still don't draw from that well.", "No, you've measured that wall. Set down and eat.", 'I called to him. I did call to him.'],
  robber: ['That was a hinge. It was only a hinge.', 'St. John would have laughed. That is where they found him.'],
  manton: ['A noun is the name of a person, a place or a thing. It was none of them.', "The night nurse says there's nothing at the window. She says it with her back to it."],
  elwood: ["Violet light is only light. It doesn't come through walls.", 'I ought to have knocked. I had my hand up to knock.'],
  merluzzo: ['One candle. The Lord has done more with less. I would not mind two.', 'It is afraid of a match, and the whole hill is afraid of it.'],
  czanek: ['I kept the motor running. That was all I did.', "Angelo owes me four dollars. Angelo's in a bottle."],
  nephew: ["The mould has a shape. I've stopped telling people what shape.", 'Uncle packed camp chairs, sandwiches and a flame-thrower. He was a thorough man.'],
  malone: ['Low roofs, they promised me. Low roofs and cows.', "I'll not sit with my back to a cellar door again."],
  derby: ['Count to ten. If I get to ten it is still me.', 'That is my handwriting, and I did not write it.'],
  widow: ["Tide's turned. I can hear it in the rope.", 'Twelve strong men, and every one of them in step.'],
  derussy: ['She used to sit just there of an evening, brushing it.', 'A gentleman does not discuss what is under his own floor.'],
  mamie: ['Talking at eleven months and shaving at four. I said it was peculiar. They said I was.', "That dog hasn't barked in an hour. I'd sooner it barked."],
  munroe: ["It's all right. I'm facing the wall. It's all right.", "Don't turn me round."],
  atal: ['Yes, yes, you may have the cushion. You had it yesterday as well.', 'Barzai went up to look at the gods. I held the lantern. That was my whole career.'],
  sculptor: ['Every time I blink I count. Four hundred and nine.', 'The Northern Crown is up. I can feel it through the shutters.'],
  ilarnek: ['Dry. Dry. Dry. There was a damp one here a moment ago.', 'He was only a small god. Somebody ought to have minded him.'],
};

/** What nobody mutters before its time, by the person and the line's place among theirs: until it holds, that line is not heard from them. */
export const NOT_BEFORE: Readonly<Record<string, Readonly<Record<number, Cond>>>> = {
  ammi: { 2: { told: keptKey('surveyor') }, 3: { told: lostKey('surveyor') } }, // (to the one who is in his kitchen now, or of him: data/careFolk/surveyor.ts)
  wilmarth: { 1: { slain: 'whisperer' } }, // the face and the two hands in the chair: he has told nobody (npcs.ts), and whoever has not been up to the farm would learn there what sat in it
};

export const OVERHEARD: Readonly<Record<string, readonly string[]>> = { ...MET, ...Object.fromEntries(everybody().flatMap(({ who }) => (who.mutters ? [[who.id, who.mutters]] : []))) };
