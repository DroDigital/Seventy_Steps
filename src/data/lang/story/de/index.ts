/** The story in German (data/lang/story/index.ts): a table for every domain. */

import type { StoryBook } from '..';
import { CARE_LINES } from '../care';
import { MORE_FATES_LINES } from '../fatesMore';
import { OUTSIDE_LINES } from '../outside';
import { mergeStoryTables } from '../table';
import { TALKS } from '../talks';
import { tableIn } from '../tongues';
import { DE_TRAPS } from './traps';
import { DE_WANDERERS } from './wanderers';
import { DE_WAYS } from './ways';
import { DE_ARMS } from './arms';
import { DE_WARES } from './wares';
import { DE_ACHIEVEMENTS } from './achievements';
import { DE_ROOMS } from './rooms';
import { DE_CREDITS } from './credits';
import { DE_BLOWS } from './blows';
import { DE_BLOWSMORE } from './blowsMore';
import { DE_BLOWSFOES } from './blowsFoes';
import { DE_CREATURES } from './creatures';
import { DE_CREATURESLAST } from './creaturesLast';
import { DE_CREATURESMORE } from './creaturesMore';
import { DE_DEATHS } from './deaths';
import { DE_DOCUMENTS } from './documents';
import { DE_DOCUMENTSMORE } from './documentsMore';
import { DE_ERRANDS } from './errands';
import { DE_FATES } from './fates';
import { DE_INTRO } from './intro';
import { DE_LORE } from './lore';
import { DE_OVERHEARD } from './overheard';
import { DE_PEOPLE } from './people';
import { DE_PEOPLESHUTINS } from './peopleShutIns';
import { DE_PLACES } from './places';
import { DE_PLACESDEEP } from './placesDeep';
import { DE_PLACESFAR } from './placesFar';
import { DE_POIS } from './pois';
import { DE_POISMORE } from './poisMore';
import { DE_POISWORKS } from './poisWorks';
import { DE_QUESTS } from './quests';
import { DE_QUESTSSHUTINS } from './questsShutIns';
import { DE_RUMORS } from './rumors';
import { DE_SCENES } from './scenes';

export const DE_STORY: StoryBook = {
  intro: DE_INTRO,
  people: { ...DE_PEOPLE, ...DE_PEOPLESHUTINS },
  rumors: DE_RUMORS,
  overheard: DE_OVERHEARD,
  fates: { ...DE_FATES, ...tableIn(MORE_FATES_LINES, 'de') },
  quests: { ...DE_QUESTS, ...DE_QUESTSSHUTINS },
  errands: DE_ERRANDS,
  documents: { ...DE_DOCUMENTS, ...DE_DOCUMENTSMORE },
  places: { ...DE_PLACES, ...DE_PLACESDEEP, ...DE_PLACESFAR },
  creatures: { ...DE_CREATURES, ...DE_CREATURESMORE, ...DE_CREATURESLAST },
  pois: { ...DE_POIS, ...DE_POISMORE, ...DE_POISWORKS },
  deaths: DE_DEATHS,
  blows: mergeStoryTables(DE_BLOWS, DE_BLOWSMORE, DE_BLOWSFOES),
  lore: DE_LORE,
  scenes: DE_SCENES,
  arms: DE_ARMS,
  wares: DE_WARES,
  achievements: DE_ACHIEVEMENTS,
  rooms: DE_ROOMS,
  credits: DE_CREDITS,
  ways: DE_WAYS,
  talks: tableIn(TALKS, 'de'),
  care: tableIn(CARE_LINES, 'de'),
  outside: tableIn(OUTSIDE_LINES, 'de'),
  traps: DE_TRAPS,
  wanderers: DE_WANDERERS,
};
