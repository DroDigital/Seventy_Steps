/**
 * What is built into single rooms of the Starry Wisdom church, Akeley's farmhouse, the Elder Things' city and the Great Race's archives
 * (2026-12-12; render/roomOwn.ts runs them, by 'dungeon/room'). One file to each place: roomsStarryWisdom.ts.
 */

import type { RoomOwnFn } from '../roomOwn';
import { AK_ROOMS } from './roomsAkeley';
import { AR_ROOMS } from './roomsArchives';
import { EC_ROOMS } from './roomsElderCity';
import { SW_ROOMS } from './roomsStarryWisdom';

export const ROOMS: Readonly<Record<string, RoomOwnFn>> = __DEMO__ ? {} : { ...SW_ROOMS, ...AK_ROOMS, ...EC_ROOMS, ...AR_ROOMS }; // (none of the four is in the demo: its bundle keeps none of their names)
