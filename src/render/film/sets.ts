/** The sets of the films, each built when its film is readied (2026-12-25; data/film.ts). The endings' own are not in the demo. Render only. */

import type { SetMakers } from './filmStage';
import { court, gate } from './setCourt';
import { desk } from './setDesk';
import { lecture } from './setLecture';
import { readingRoom } from './setReading';
import { train } from './setTrain';
import { keyInTheDark, stair } from './setVisions';
import { ward } from './setWard';

export const SETS: SetMakers = {
  reading: readingRoom,
  ward,
  stair,
  key: keyInTheDark,
  train,
  desk,
  ...(__DEMO__ ? {} : { gate, court, lecture }),
};
