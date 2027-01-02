/**
 * The Alert heard (data/shipSounds.ts): her engine's strokes, laid one at a time at the rate her steam drives them; the water's rush along her side, a
 * recording that opens as she runs (held.ts); and what happens to her (the `Alert` event): the whistle out of the fog, the telegraph's bell, the gun, her
 * side stove in. All placed where she lies. Read-only on the simulation.
 */

import type { V3 } from '../../core/geom';
import { ENGINE_STROKES, SHIP_MIX, TELEGRAPH } from '../../data/shipSounds';
import type { Boat } from '../../systems/boat';
import type { Game } from '../../systems/components';
import { effectsOf } from './effects';
import type { AudioEngine } from './engine';
import type { GameAudio } from './gameAudio';
import { holdWhile } from './held';

type Heard = (at: V3 | null, range: number) => { gain: number; pan: number };

export interface ShipAudio {
  update(dt: number): void;
  pause(): void;
}

const mix = ([a, b]: readonly [number, number], k: number): number => a + (b - a) * k;

/** Strokes a second at `steam` (0 … 1) and `speed` m/s: under way she is driven, lying to she only turns over. */
export function strokesOf(b: Pick<Boat, 'way' | 'engine' | 'steam' | 'speed'>): number {
  if (b.way === 'gone') return 0;
  const driven = b.engine !== 'stopped' || b.way === 'coming' || b.way === 'adrift';
  return mix(SHIP_MIX.strokes, driven ? Math.min(1, 0.25 + 0.75 * b.steam) : 0);
}

/** Her wash: silent until she runs. */
function createWash(e: AudioEngine): (level: number, k: number, pan: number) => void {
  let set: ((level: number, k: number, pan: number) => void) | null = null;
  e.onStart((ctx) => {
    if (!e.sfx) return;
    const top = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: SHIP_MIX.washHz[0], Q: 0.4 });
    const level = new GainNode(ctx, { gain: 0 });
    const pan = new StereoPannerNode(ctx);
    top.connect(level).connect(pan).connect(e.sfx);
    const water = holdWhile(ctx, effectsOf(e), 'bed/wash', top);
    set = (l, k, p) => {
      level.gain.setTargetAtTime(l, ctx.currentTime, 0.18);
      water(l > 0, 0.92 + 0.16 * k, e.detune, 0.4);
      top.frequency.setTargetAtTime(mix(SHIP_MIX.washHz, k), ctx.currentTime, 0.25);
      pan.pan.setTargetAtTime(p, ctx.currentTime, 0.1);
    };
  });
  let sounding = false;
  return (level, k, pan) => {
    if (level < 0.001 && !sounding) return;
    sounding = level >= 0.001;
    set?.(sounding ? level : 0, k, pan);
  };
}

export function createShipAudio(e: AudioEngine, g: Game, recipe: GameAudio['recipe'], sample: GameAudio['sampleAt'], heard: Heard): ShipAudio {
  const wash = createWash(e);
  let phase = 0;
  let stroke = 0;
  let rung: Boat['engine'] = 'stopped';

  g.events.on('Alert', ({ deed, at }) => {
    if (deed === 'comes') sample('alertWhistle', at, { gain: SHIP_MIX.whistle, range: SHIP_MIX.whistleRange });
    else if (deed === 'gun') sample('alertGun', at, { gain: SHIP_MIX.gun, range: SHIP_MIX.gunRange });
    else if (deed === 'struck') sample('alertStove', at, { gain: SHIP_MIX.stove, range: SHIP_MIX.engineRange * 2 });
    else if (deed === 'shoulders') sample('alertStove', at, { gain: SHIP_MIX.shoulders, pitch: 0.72, range: SHIP_MIX.engineRange * 2 });
    else if (deed === 'driven') sample('alertWhistle', at, { gain: SHIP_MIX.whistle * 0.7, pitch: 0.82, range: SHIP_MIX.whistleRange });
  });
  g.events.on('BoltLanded', ({ owner, at, on }) => { // (a ball of hers: the investigator throws no other)
    if (owner !== g.player.id || on === 'spent') return;
    sample('boom', at, { gain: SHIP_MIX.landed * (on === 'body' ? 1 : 0.6), pitch: 0.9, range: SHIP_MIX.gunRange });
  });

  return {
    update(dt) {
      const c = g.ecs.c;
      for (const [id, prop] of c.prop) {
        const b = prop.boat;
        if (!b) continue;
        const { pos, yaw } = c.transform.get(id)!;
        if (b.way === 'steered' && b.engine !== rung) recipe('ship:telegraph', TELEGRAPH, { gain: SHIP_MIX.bell, vary: 0.2 });
        rung = b.engine;
        phase += dt * strokesOf(b);
        if (phase >= 1) {
          phase %= 1;
          stroke++;
          const k = Math.min(1, b.steam);
          recipe('ship:stroke', ENGINE_STROKES[stroke % ENGINE_STROKES.length]!, { at: { ...pos, y: pos.y + 2 }, range: SHIP_MIX.engineRange, gain: mix(SHIP_MIX.engine, k) * (b.way === 'gone' ? 0 : 1), pitch: 0.94 + 0.14 * k, vary: 0.5 });
        }
        const run = Math.min(1, Math.abs(b.speed) / SHIP_MIX.washFull);
        const bows = { x: pos.x + Math.sin(yaw) * 5, y: pos.y, z: pos.z + Math.cos(yaw) * 5 };
        const { gain, pan } = heard(bows, SHIP_MIX.washRange);
        wash(b.way === 'gone' ? 0 : SHIP_MIX.wash * run ** 1.4 * gain, run, pan * 0.6);
        return;
      }
      wash(0, 0, 0);
    },
    pause: () => wash(0, 0, 0),
  };
}
