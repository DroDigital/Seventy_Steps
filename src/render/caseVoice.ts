/**
 * The voice out of the Major's case (docs/those_who_wait/clapham_lee.md §3; 2027-01-02): where the case is, for the ear (render/audio/throughLeather.ts), and how loud it sounds at this
 * moment, for the eye (render/personActs/clapham_lee.ts: the face is wax, and it is the case that moves as he speaks). Written by his act and by the recording, read by the other of the
 * two. There is one of him. Render only, read-only on the simulation.
 */

import * as THREE from 'three';
import type { V3 } from '../core/geom';
import { voiceLevel } from '../core/pace';
import type { Game } from '../systems/components';

export const MAJOR = 'npc:clapham_lee';
/** How far to one side it is ever heard, 1 being quite; and the investigator's hand: metres to his left, and over the ground. */
const HEARD = { most: 0.5, hand: [0.34, 0.75], swing: 0.12 } as const;

export const CASE_VOICE = {
  at: new THREE.Vector3(), // the case, in the world
  carried: false, // it is in the investigator's hand
  pan: null as AudioParam | null, // of the line that sounds
  line: null as { curve: Float32Array; rate: number; seconds: number; start: number | null } | null,
};

/** How loud it is now, 0 to 1, by his act's own clock. */
export function caseLevel(time: number): number {
  const line = CASE_VOICE.line;
  if (!line) return 0;
  line.start ??= time;
  if (time - line.start > line.seconds + 0.2) {
    CASE_VOICE.line = null;
    return 0;
  }
  return voiceLevel(line.curve, time - line.start, line.rate);
}

/** Listens for him, and keeps the line that sounds where the case is. `right`: the listener's. */
export function createCaseVoice(g: Game, listener: V3, right: Pick<V3, 'x' | 'z'>): { update(now: number): void } {
  g.events.on('Speaking', ({ speaker, curve, rate, seconds }) => void (CASE_VOICE.line = speaker === MAJOR ? { curve, rate, seconds, start: null } : null));
  g.events.on('Silenced', () => void (CASE_VOICE.line = null));
  return {
    update(now) {
      if (!CASE_VOICE.pan) return;
      const me = g.ecs.c.transform.get(g.player.id);
      let [x, z] = [CASE_VOICE.at.x, CASE_VOICE.at.z];
      if (CASE_VOICE.carried && me) [x, z] = [me.pos.x + Math.cos(me.yaw) * HEARD.hand[0], me.pos.z - Math.sin(me.yaw) * HEARD.hand[0]];
      const [dx, dz] = [x - listener.x, z - listener.z];
      const aside = (dx * right.x + dz * right.z) / Math.max(1, Math.hypot(dx, dz));
      CASE_VOICE.pan.setTargetAtTime(Math.max(-HEARD.most, Math.min(HEARD.most, aside)), now, HEARD.swing);
    },
  };
}
