/** The story in Spanish (data/lang/story/index.ts): a table for every domain. */

import type { StoryBook } from '..';
import { CARE_LINES } from '../care';
import { MORE_FATES_LINES } from '../fatesMore';
import { OUTSIDE_LINES } from '../outside';
import { mergeStoryTables } from '../table';
import { TALKS } from '../talks';
import { tableIn } from '../tongues';
import { ES_TRAPS } from './traps';
import { ES_WANDERERS } from './wanderers';
import { ES_WAYS } from './ways';
import { ES_ARMS } from './arms';
import { ES_WARES } from './wares';
import { ES_ACHIEVEMENTS } from './achievements';
import { ES_ROOMS } from './rooms';
import { ES_CREDITS } from './credits';
import { ES_BLOWS } from './blows';
import { ES_BLOWSMORE } from './blowsMore';
import { ES_BLOWSFOES } from './blowsFoes';
import { ES_CREATURES } from './creatures';
import { ES_CREATURESLAST } from './creaturesLast';
import { ES_CREATURESMORE } from './creaturesMore';
import { ES_DEATHS } from './deaths';
import { ES_DOCUMENTS } from './documents';
import { ES_DOCUMENTSMORE } from './documentsMore';
import { ES_ERRANDS } from './errands';
import { ES_FATES } from './fates';
import { ES_INTRO } from './intro';
import { ES_LORE } from './lore';
import { ES_OVERHEARD } from './overheard';
import { ES_PEOPLE } from './people';
import { ES_PEOPLESHUTINS } from './peopleShutIns';
import { ES_PLACES } from './places';
import { ES_PLACESDEEP } from './placesDeep';
import { ES_PLACESFAR } from './placesFar';
import { ES_POIS } from './pois';
import { ES_POISMORE } from './poisMore';
import { ES_POISWORKS } from './poisWorks';
import { ES_QUESTS } from './quests';
import { ES_QUESTSSHUTINS } from './questsShutIns';
import { ES_RUMORS } from './rumors';
import { ES_SCENES } from './scenes';

export const ES_STORY: StoryBook = {
  intro: ES_INTRO,
  people: { ...ES_PEOPLE, ...ES_PEOPLESHUTINS },
  rumors: ES_RUMORS,
  overheard: ES_OVERHEARD,
  fates: { ...ES_FATES, ...tableIn(MORE_FATES_LINES, 'es') },
  quests: { ...ES_QUESTS, ...ES_QUESTSSHUTINS },
  errands: ES_ERRANDS,
  documents: { ...ES_DOCUMENTS, ...ES_DOCUMENTSMORE },
  places: { ...ES_PLACES, ...ES_PLACESDEEP, ...ES_PLACESFAR },
  creatures: { ...ES_CREATURES, ...ES_CREATURESMORE, ...ES_CREATURESLAST },
  pois: { ...ES_POIS, ...ES_POISMORE, ...ES_POISWORKS },
  deaths: ES_DEATHS,
  blows: mergeStoryTables(ES_BLOWS, ES_BLOWSMORE, ES_BLOWSFOES),
  lore: ES_LORE,
  scenes: ES_SCENES,
  arms: ES_ARMS,
  wares: ES_WARES,
  achievements: ES_ACHIEVEMENTS,
  rooms: ES_ROOMS,
  credits: ES_CREDITS,
  ways: ES_WAYS,
  talks: tableIn(TALKS, 'es'),
  care: tableIn(CARE_LINES, 'es'),
  outside: tableIn(OUTSIDE_LINES, 'es'),
  traps: ES_TRAPS,
  wanderers: ES_WANDERERS,
};
