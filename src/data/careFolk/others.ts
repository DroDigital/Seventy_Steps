/**
 * Those who have a voice in somebody's minutes and are nobody's neighbour (2026-12-29; `Care.others`): the man at the shore end of the planks, one of the
 * two from the fire station. They are spoken with like anybody (data/speakers.ts, data/asks/index.ts), by what they are called there, for nobody has
 * told the investigator who they are; and like the strangers (data/strangers.ts) they stand in no journal and on no card. Data only.
 */

import type { Asks } from '../asks/types';
import type { Speaker } from '../npcs';
import { CARES } from './index';

export interface OtherSpeaker {
  speaker: Speaker;
  asks?: Asks;
}

const OTHERS: ReadonlyMap<string, OtherSpeaker> = new Map(
  CARES.flatMap((c) => Object.values(c.others ?? {})).map((o) => [o.who, {
    speaker: { id: o.who, name: o.name, title: '', topics: [{ lines: o.lines }] },
    ...(o.asks && { asks: o.asks }),
  }]),
);

export const careOther = (id: string): OtherSpeaker | undefined => OTHERS.get(id);
