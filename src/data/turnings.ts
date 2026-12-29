/**
 * The nine turnings of the silver key (2026-12-28; docs/OUTSIDENESS.md 9.3): who has which piece of the rite, and the line each leaves on the
 * page of the notebook. "He knew now how it must be rotated, how it must be held up to the setting sun, and what syllables of ceremony must be
 * intoned into the void at the ninth and last turning" ("Through the Gates of the Silver Key"): the rotation, the sun and the syllables are the
 * tale's, the eight others are drawn from what each of these people knows of going through. What they say stands in their own asks
 * (data/asks/, data/placePeople/), in the row that keeps `turningKey(from)`. Any eight of them do; the ninth is Randolph Carter's.
 * Data only.
 */

export interface Turning {
  from: string; // whose piece it is (data/speakers.ts), or the name it is kept by where it stands on a page
  doc?: string; // the page it stands on (data/documents.ts): it is known from when that was read, whenever it was
  source?: string; // whose page that is called, in the notebook
  hidden?: true; // nobody could send one to it: it is found, or it is not
  line: string; // in the investigator's own hand
}

export const TURNINGS: readonly Turning[] = __DEMO__ ? [] : [
  { from: 'kuranes', line: 'One turn with the key held up to the setting sun.' },
  { from: 'gilman', line: 'One turn for the passage out. The passage back is another.' },
  { from: 'nasht', line: 'One turn with the blessing of the priests.' },
  { from: 'atal', line: 'One turn with a prayer, and a tactful one.' },
  { from: 'ward', line: 'One turn, and the verse said thrice.' },
  { from: 'old_whateley', line: 'One turn, and hark for the answer from the hill, not from the air.' },
  { from: 'necronomicon', doc: 'Necronomicon', source: 'The Necronomicon', line: 'One turn, and the obeisance made to HIM Who guardeth the Gateway.' },
  { from: 'danforth', line: 'One turn to "the original, the eternal, the undying".' },
  { from: 'nathaniel', line: 'One turn for the mind alone. The body stays, and must be kept.' },
  { from: 'khephnes', line: "One turn, who one is being first written down in one's own tongue." },
  { from: 'zamacona', line: 'One turn by the will alone, and no letting go of it on the way.' },
  { from: 'tla_yub', line: 'One turn with nobody by, and nobody told.' },
  { from: 'akeley', line: "One turn on one's own feet, and nobody carrying." },
  { from: 'de_marigny', line: 'One turn in time with the four-handed clock.' },
  { from: 'silver_key_inscription', doc: "The Silver Key's Inscription", source: 'The lines on the key', hidden: true, line: 'One turn the way the lines on it run, and not against them.' },
  // --- past the Guide
  { from: 'edmund', line: 'One turn on a spot where a gate has been forced before.' },
  { from: 'sngac', line: 'One turn with matter, energy and gravitation left behind.' },
  { from: 'zebulon', line: 'One turn with both arms raised, as in the stone circles.' },
];

/** The last, which only one man has. */
export const NINTH: Turning = __DEMO__ ? { from: '', line: '' } : { from: 'carter', line: 'The ninth and last: the syllables, said out into the void.' };
