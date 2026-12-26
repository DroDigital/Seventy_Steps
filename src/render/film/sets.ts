/** The sets of the films, each built when its film is readied (2026-12-25; data/film.ts). The endings' own are not in the demo. Render only. */

import type { SetMakers } from './filmStage';
import { court } from './setCourt';
import { desk } from './setDesk';
import { gate } from './setGate';
import { lecture } from './setLecture';
import { readingRoom } from './setReading';
import { train } from './setTrain';
import { keyInTheDark, stair } from './setVisions';
import { ward } from './setWard';

export const SETS: SetMakers = {
  reading: { make: readingRoom, things: ['lantern', 'clock'] },
  ward: { make: ward },
  stair: { make: stair },
  key: { make: keyInTheDark },
  train: { make: train, things: ['suitcase'] },
  desk: { make: desk, things: ['lantern'] },
  ...(__DEMO__ ? {} : { gate: { make: gate, bodies: ['umr_at_tawil'] }, court: { make: court }, lecture: { make: lecture, things: ['volumes', 'microscope', 'bust', 'painting'] } }),
};
