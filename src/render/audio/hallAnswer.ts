/**
 * What a place gives back when it is struck (2026-12-28; docs/PLACE_SOUND.md). A horror's slam, its quake, a burst of the ground, a bolt of
 * the storm: each shakes loose something of what the place is built of (data/placeSound.ts `Matter`), Muñoz's glass and ice, the
 * library's books, the grit of a vault, from the walls about the blow and a moment after it. Told apart as the ground's own answer is
 * (render/presence.ts, render/blastWaves.ts). It tires: a horror that hammers the floor is answered less and less until it rests, so
 * that no fight is one long rattle. Read-only on the simulation.
 */

import type { V3 } from '../../core/geom';
import { PLACE, type Matter } from '../../data/placeSound';
import type { PlaceSoundId } from '../../data/placeSets';
import { moveDef } from '../../systems/actions';
import { creatureOf } from '../../systems/creatures';
import { isThemed } from '../attackLook';
import type { AtmAudioContext } from './atmosphereAudio';
import type { StageSite, ZoneSite } from './placeSites';

const A = PLACE.answer;

export interface HallAnswer {
  /** Where the investigator stands, and whether a horror is fought there. */
  at(stage: StageSite | null, zone: ZoneSite | null, fighting: boolean): void;
  setFor(m: Matter): PlaceSoundId;
}

/** How loud the next answer is, as the last ones wear it down. Pure; `now` in seconds. */
export function createWeariness(cfg: { tire: number; rest: number; gap: number } = A): (now: number) => number {
  let [worn, last] = [0, -Infinity];
  return (now) => {
    if (now - last < cfg.gap && now >= last) return 0;
    worn = Math.max(0, worn - Math.max(0, now - last) / cfg.rest);
    last = now;
    const level = 1 / (1 + worn * 2.2);
    worn = Math.min(1.6, worn + cfg.tire);
    return level;
  };
}

/** How strongly a blow of `reach` metres shakes the walls, `d` metres from the ears: 0..1. */
export const shaken = (strength: number, d: number): number => Math.min(1, strength) * Math.max(0, 1 - d / A.range);

export function createHallAnswer(ctx: AtmAudioContext): HallAnswer {
  const { g, e } = ctx;
  const setFor = (m: Matter): PlaceSoundId => `shared/shake_${m}`;
  let [stage, zone, nth, clock]: [StageSite | null, ZoneSite | null, number, () => number] = [null, null, 0, () => g.frame / 60];
  const worn = createWeariness();

  function struck(p: V3, strength: number): void {
    const matter = stage ? (nth % 2 === 1 && stage.sound.also) || stage.sound.matter : zone?.sound.matter;
    const me = g.ecs.c.transform.get(g.player.id)?.pos;
    if (!matter || !me || !g.overworld) return;
    const k = shaken(strength, Math.hypot(p.x - me.x, p.z - me.z));
    if (k < A.least) return;
    const level = worn(clock());
    if (level <= 0) return;
    nth++;
    const a = Math.random() * Math.PI * 2; // from the walls about it, and over it
    const r = stage ? Math.min(stage.radius * 0.8, 16) : 5;
    const at = { x: p.x + Math.cos(a) * r, y: p.y + 2 + 3 * Math.random(), z: p.z + Math.sin(a) * r };
    ctx.recorded(setFor(matter), at, A.range, { gain: A.gain * PLACE.still * level * (0.35 + 0.65 * k), pitch: 1.12 - 0.24 * k + 0.08 * (Math.random() - 0.5), delay: A.delay[0] + (A.delay[1] - A.delay[0]) * Math.random(), bus: e.placed ?? undefined });
  }

  g.events.on('Quaked', ({ at }) => struck(at, 0.9));
  g.events.on('Erupted', ({ at, radius }) => struck(at, 0.25 + 0.1 * radius));
  g.events.on('StrikeLanded', ({ at }) => struck(at, 0.8));
  g.events.on('BossPhase', ({ entity, phase }) => {
    const p = g.ecs.c.transform.get(entity)?.pos;
    if (phase > 0 && p) struck(p, 1);
  });
  g.events.on('Swung', ({ entity, at }) => {
    if (entity === g.player.id) return;
    const h = moveDef(g.ecs.c.actor.get(entity)!)?.hit;
    if (h && isThemed(creatureOf(g, entity)?.id) && (h.reach < 0.05 || Math.abs(h.arc[0] - h.arc[1]) < 1)) struck(at, 0.3 + 0.12 * h.radius); // a slam or a ring
  });
  return {
    setFor,
    at(s, z) {
      [stage, zone] = [s, z];
    },
  };
}
