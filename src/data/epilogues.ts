/**
 * What became of the people met (playtest round 12: an ending was two paragraphs on black). After
 * an ending, each person the investigator talked with gets a line: the ending's own when it has one
 * for them, else the one for their favour done, else the one for it left undone. Data only.
 */

import type { EndingId } from './endings';

export interface Fate {
  quest?: string; // their favour
  done: string;
  undone?: string; // their favour left undone (else `done` serves)
  undoneEndings?: Partial<Record<EndingId, string>>; // their favour left undone, under an ending that says something of them (round 55)
  endings?: Partial<Record<EndingId, string>>;
  care?: Partial<Record<CareFate, string>>; // whoever was in the investigator's care, by how that ended, before all of the others (2026-12-29; docs/IN_YOUR_CARE.md 4)
}

/** How it ended with somebody in the investigator's care: brought through; lost; lost, and it has been told truly since; given up. Whoever was never asked has the line they always had. */
export type CareFate = 'kept' | 'lost' | 'told' | 'gave';

export const FATES: Readonly<Record<string, Fate>> = {
  peaslee: {
    done: 'Wingate Peaslee went back to teaching psychology at Miskatonic. He never wrote about the autumn of 1928, though he kept his notes.',
    endings: { herald: 'Wingate Peaslee woke with the others. He asked twice to speak with you, and then stopped asking.' },
  },
  gilman: {
    quest: 'witch_house',
    done: 'Walter Gilman passed his examinations that spring. He moved out of the Witch House and would not say why.',
    undone: 'Walter Gilman did not wake. The doctors at St. Mary\'s moved him to a room without corners.',
    undoneEndings: { // the sleepers wake under these two endings (their cards say so): he wakes with them, and not well
      seal: 'Walter Gilman woke with the others, and would not say what he had seen. The doctors at St. Mary\'s kept him a month longer, in a room without corners.',
      herald: 'Walter Gilman woke in the night with the others, and did not stop screaming until morning. The doctors at St. Mary\'s moved him to a room without corners.',
    },
  },
  kuranes: {
    quest: 'kadath',
    done: 'Kuranes stayed in Celephaïs. Sometimes, on the coast below Kingsport, people say they see a galley on the fog.',
  },
  morgan: {
    done: 'Dr. Morgan kept a flask of lamp oil in his desk drawer for the rest of his life. His students thought it an old man\'s joke.',
  },
  zadok: {
    quest: 'zadok',
    done: 'Zadok Allen was found on the Innsmouth breakwater a week later, quite dead, with his bottle still stoppered.',
    undone: 'Nobody in Innsmouth would say where Zadok Allen had gone.',
    care: { // (the tale: "The government men never found poor Zadok")
      kept: 'Zadok Allen was ninety-seven that spring, and spent the evening of it beside the stove at the fire station. He would not sit with his back to the window.',
      lost: 'Zadok Allen was never found. In Innsmouth they said that he had always been a great one for wandering off.',
      told: 'Zadok Allen was never found. His name has been cut into the last plank of the North Wharf, and it is not in an Innsmouth hand.',
      gave: 'In Innsmouth they spoke of you very kindly for years. Nobody there could remember a Zadok Allen.',
    },
  },
  wilmarth: {
    quest: 'akeley',
    done: 'Albert Wilmarth published nothing about Vermont. He kept Akeley\'s notes in a locked drawer, and burned them in 1932.',
    undone: 'Albert Wilmarth went back to Vermont alone that winter. The farmhouse was empty when the sheriff came.',
  },
  willett: {
    quest: 'curwen',
    done: 'Dr. Willett went back to his practice on Benefit Street. He never again went down into a cellar.',
    undone: 'Dr. Willett was seen on the Pawtuxet road at night, carrying a lantern and a book.',
  },
  curtis: {
    quest: 'dunwich',
    done: 'The whippoorwills of Dunwich stayed quiet. Curtis Whateley put a new roof on his barn.',
    undone: 'Curtis Whateley left Dunwich for Aylesbury, and later for Boston.',
  },
  dyer: {
    quest: 'elder_city',
    done: 'Professor Dyer spoke against the Starkweather-Moore expedition until it was called off.',
    undone: 'Professor Dyer would not sign on for the second expedition. He gave no reason.',
  },
  nathaniel: {
    quest: 'archives',
    done: 'Nathaniel Peaslee wrote his account at last. His son read it, and put it with his own notes.',
    undone: 'Nathaniel Peaslee went back to Australia in 1935, alone, and walked out into the desert at night.',
  },
  zamacona: {
    quest: 'zamacona',
    done: 'Pánfilo de Zamacona\'s manuscript turned up at last in a mound in Oklahoma. Nobody who read it believed it.',
  },
  johansen: {
    quest: 'alert',
    done: 'Gustaf Johansen slept through the night for the first time since 1925.',
    undone: 'In Oslo a sailor\'s widow found her husband\'s papers, and a manuscript in English she could not read.',
  },
  akeley: {
    quest: 'cylinders',
    done: 'Somewhere past Neptune a metal cylinder stands open and empty. Henry Akeley is at rest.',
    undone: 'Henry Akeley\'s cylinder stands on a shelf with hundreds of others. He sees and hears when they allow it.',
  },
  surveyor: { // (he has no Elder Sign: he is named here as one of those who were in the investigator's care)
    quest: 'one_more_reading',
    done: 'The surveyor did write to the chief engineer, that somebody should look in on the old man by the heath. He never would drink the water in Arkham.',
    undone: 'A brass instrument stands by the well on the blasted heath, and there is a man beside it who has just one more figure to take.',
    care: {
      lost: 'The company wrote twice to ask for its instrument. It is still standing by the well on the blasted heath.',
      told: 'Ammi Pierce kept a striped muffler by his stove for the rest of his life, and showed it to whoever came to see how he was.',
    },
  },
  carter: {
    quest: 'silver_key',
    done: 'Randolph Carter\'s cousins still wait for him to come back and claim his estate.',
    endings: { silver_key: 'Randolph Carter went through the Gate beside you. Neither of you was seen again.' },
  },
};

/** The line for someone met, under the ending chosen, their favour done or not; and, of somebody who was in the investigator's care, how that ended. */
export function fateOf(npc: string, ending: EndingId, done: boolean, care?: CareFate): string | undefined {
  const f = FATES[npc];
  if (!f) return undefined;
  const cared = care && f.care?.[care];
  if (cared) return cared;
  const open = !!f.quest && !done;
  return (open ? f.undoneEndings?.[ending] : undefined) ?? f.endings?.[ending] ?? (open ? (f.undone ?? f.done) : f.done);
}
