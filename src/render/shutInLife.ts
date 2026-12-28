/**
 * What becomes of the dimness behind a lit window's curtains when somebody comes to the door (2026-12-28; shutPane.ts draws it, docs/SIDE_QUESTS.md).
 * With nobody by it goes to and fro, by the shader's own clock. Come within a few steps of the door and it stops where it is: they have heard. Knock, and
 * be answered, and it comes over toward the door's side of the window and a little nearer the cloth, and stays there, stirred by its own voice as a
 * breath stirs one, until the talk is done; and once one has gone it goes to and fro again. It never has an edge or a face. Render only.
 */

import * as THREE from 'three';
import { voiceLevel } from '../core/pace';
import { SHUT_IN } from '../data/tuning';
import type { Game } from '../systems/components';
import { shutInSpot } from '../world/shutInAt';
import { worldUniforms } from './worldMaterial';
import { paces, SHUT_PANE, shutInNumber } from './shutPane';

export interface ShutInLife {
  /** Once a drawn frame; `time`: seconds of the drawn world. */
  update(time: number): void;
}

const EASE = { stop: 0.5, come: 0.75, go: 1.3, back: 1.6, voice: [0.07, 0.2] } as const; // seconds: to stop; to come to the cloth and leave it; to take up the pacing again; and for the voice to rise and fall

const ease = (from: number, to: number, dt: number, over: number): number => from + (to - from) * (1 - Math.exp(-dt / over));

export function createShutInLife(g: Game): ShutInLife {
  const u = worldUniforms.uShutIn.value as THREE.Vector4;
  let who: { id: string; n: number; side: number } | null = null;
  let [along, drift, near, voice] = [0, 0, 0, 0];
  let talking = false;
  let line: { curve: Float32Array; rate: number; seconds: number; start: number | null } | null = null;
  let last: number | null = null;
  g.events.on('Talked', ({ npc }) => void (talking = shutInNumber(npc) >= 0));
  g.events.on('Speaking', ({ speaker, curve, rate, seconds }) => void (line = who && speaker === `npc:${who.id}` ? { curve, rate, seconds, start: null } : null));
  g.events.on('Silenced', () => void ([talking, line] = [false, null]));

  /** The lit door the investigator is at, if they are near one: kept until they are a little farther off than they came. */
  function atDoor(): string | null {
    const me = g.ecs.c.transform.get(g.player.id)?.pos;
    if (!me || !g.overworld) return null;
    for (const [e, id] of g.ecs.c.npc) {
      if (shutInNumber(id) < 0) continue;
      const p = g.ecs.c.transform.get(e)!.pos;
      if (Math.hypot(p.x - me.x, p.z - me.z) < SHUT_IN.heard + (who?.id === id ? 1.5 : 0)) return id;
    }
    return null;
  }

  return {
    update(time) {
      const dt = last === null ? 0 : Math.min(0.1, Math.max(0, time - last));
      last = time;
      const at = atDoor();
      const t = worldUniforms.uTime.value as number; // (the shader's own clock, by which it paces)
      if (at && at !== who?.id) {
        const n = shutInNumber(at);
        who = { id: at, n, side: shutInSpot(at)?.side ?? 1 };
        along = paces(n, t);
        drift = (paces(n, t + 0.05) - along) / 0.05; // it does not halt dead
        near = voice = 0;
      }
      if (!who) return;
      if (!at) { // left alone: back to the pacing, wherever that has come to
        near = ease(near, 0, dt, EASE.go);
        const p = paces(who.n, t);
        along = ease(along, p, dt, EASE.back);
        if (Math.abs(along - p) < 0.004 && near < 0.01) {
          who = null;
          u.set(-1, 0, 0, 0);
          return;
        }
      } else if (talking) {
        drift = 0;
        along = ease(along, -who.side * SHUT_PANE.stand + 0.012 * Math.sin(time * 0.5 + who.n), dt, EASE.come);
        near = ease(near, 1, dt, EASE.come);
      } else {
        drift = ease(drift, 0, dt, EASE.stop);
        along += drift * dt;
        near = ease(near, 0, dt, EASE.go);
      }
      let raw = 0;
      if (line) {
        line.start ??= time;
        const since = time - line.start;
        if (since > line.seconds + 0.3) line = null;
        else raw = voiceLevel(line.curve, since, line.rate);
      }
      voice = ease(voice, raw, dt, EASE.voice[raw > voice ? 0 : 1]);
      u.set(who.n, along, near, voice);
    },
  };
}
