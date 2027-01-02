/** The story in French (data/lang/story/index.ts): a table for every domain. */

import type { StoryBook } from '..';
import { CARE_LINES } from '../care';
import { MORE_FATES_LINES } from '../fatesMore';
import { OUTSIDE_LINES } from '../outside';
import { mergeStoryTables } from '../table';
import { TALKS } from '../talks';
import { tableIn } from '../tongues';
import { FR_TRAPS } from './traps';
import { FR_WANDERERS } from './wanderers';
import { FR_WAYS } from './ways';
import { FR_ARMS } from './arms';
import { FR_WARES } from './wares';
import { FR_ACHIEVEMENTS } from './achievements';
import { FR_ROOMS } from './rooms';
import { FR_CREDITS } from './credits';
import { FR_BLOWS } from './blows';
import { FR_BLOWSMORE } from './blowsMore';
import { FR_BLOWSFOES } from './blowsFoes';
import { FR_CREATURES } from './creatures';
import { FR_CREATURESLAST } from './creaturesLast';
import { FR_CREATURESMORE } from './creaturesMore';
import { FR_DEATHS } from './deaths';
import { FR_DOCUMENTS } from './documents';
import { FR_DOCUMENTSMORE } from './documentsMore';
import { FR_ERRANDS } from './errands';
import { FR_FATES } from './fates';
import { FR_INTRO } from './intro';
import { FR_LORE } from './lore';
import { FR_OVERHEARD } from './overheard';
import { FR_PEOPLE } from './people';
import { FR_PEOPLESHUTINS } from './peopleShutIns';
import { FR_PLACES } from './places';
import { FR_PLACESDEEP } from './placesDeep';
import { FR_PLACESFAR } from './placesFar';
import { FR_POIS } from './pois';
import { FR_POISMORE } from './poisMore';
import { FR_POISWORKS } from './poisWorks';
import { FR_QUESTS } from './quests';
import { FR_QUESTSSHUTINS } from './questsShutIns';
import { FR_RUMORS } from './rumors';
import { FR_SCENES } from './scenes';

export const FR_STORY: StoryBook = {
  intro: FR_INTRO,
  people: { ...FR_PEOPLE, ...FR_PEOPLESHUTINS },
  rumors: FR_RUMORS,
  overheard: FR_OVERHEARD,
  fates: { ...FR_FATES, ...tableIn(MORE_FATES_LINES, 'fr') },
  quests: { ...FR_QUESTS, ...FR_QUESTSSHUTINS },
  errands: FR_ERRANDS,
  documents: { ...FR_DOCUMENTS, ...FR_DOCUMENTSMORE },
  places: { ...FR_PLACES, ...FR_PLACESDEEP, ...FR_PLACESFAR },
  creatures: { ...FR_CREATURES, ...FR_CREATURESMORE, ...FR_CREATURESLAST },
  pois: { ...FR_POIS, ...FR_POISMORE, ...FR_POISWORKS },
  deaths: FR_DEATHS,
  blows: mergeStoryTables(FR_BLOWS, FR_BLOWSMORE, FR_BLOWSFOES),
  lore: FR_LORE,
  scenes: FR_SCENES,
  arms: FR_ARMS,
  wares: FR_WARES,
  achievements: FR_ACHIEVEMENTS,
  rooms: FR_ROOMS,
  credits: FR_CREDITS,
  ways: FR_WAYS,
  talks: tableIn(TALKS, 'fr'),
  care: tableIn(CARE_LINES, 'fr'),
  outside: tableIn(OUTSIDE_LINES, 'fr'),
  traps: FR_TRAPS,
  wanderers: FR_WANDERERS,
};
