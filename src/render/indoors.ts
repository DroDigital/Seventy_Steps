/**
 * How far the lens has come in under a roof, 0..1 (2026-12-30): eased as the room's light takes over from the moon's (nightFx.ts), for what is laid
 * on the whole picture and can only be one thing or the other: the moon's shadows on what is seen (moonShadow.ts) and how near the rain draws
 * the world in (weather.ts). What can be told place by place is (world/openings.ts), and asks nothing of the lens.
 */

import { DUNGEON_LIGHT } from '../data/lifeTuning';

/** Each drawn frame, once: the share, `enclosed` as the lens is now. */
export function createIndoors(): (time: number, enclosed: boolean) => number {
  let [last, share] = [-1, 0];
  return (time, enclosed) => {
    const dt = last < 0 ? 1 : Math.min(0.1, Math.max(0, time - last));
    last = time;
    share += ((enclosed ? 1 : 0) - share) * Math.min(1, dt * DUNGEON_LIGHT.ease);
    return share;
  };
}
