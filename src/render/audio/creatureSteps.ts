/**
 * The creatures' footfalls heard (2026-12-02, the adversaries' models, Phase 3; data/creatureSteps.ts). Of the walkers within reach, the
 * nearest few are heard: a body drawn as its model where its clips set a hand, a hoof or a foot down (their contact markers, handed over
 * by render/models/modelSteps.ts), a body drawn as its picture by the ground it covers (render/stridePhase.ts `createStepGate`, counted
 * by ground alone, at its build's stride: creatureTread.ts), each in the same voice, placed and walled as every placed sound is
 * (gameAudio's `place`). Only while it is carried (a blow's lunge, a roll, a fall is no stride), never what does not walk (a body aloft,
 * a spectre, the hidden: render/traceless.ts; a build with no feet; the unseen are heard from 2026-12-12), and never over the blows and cries: with the
 * one-shot voices most in use, a step gives way. Read-only on the simulation; writes only the sound.
 */

import type { Entity } from '../../core/ecs';
import type { V3 } from '../../core/geom';
import { CREATURE_STEPS, OWN_STEP, type Feet } from '../../data/creatureSteps';
import { thumpOf } from '../../data/landings';
import { SAMPLE_SETS, type SampleSet } from '../../data/samples';
import { SIM } from '../../data/tuning';
import type { Game } from '../../systems/components';
import { MODEL_PREFIX, resolveCreature } from '../../systems/creatures';
import type { Variant } from '../../data/registry';
import { groundAt } from '../../world/groundKind';
import { MODEL_STEPS, stepReader } from '../models/modelSteps';
import { createStepGate, type StepGate } from '../stridePhase';
import { leavesNone } from '../traceless';
import { feetOf, foreAt, heftOf, strideOf, treadOf } from './creatureTread';
import { indoorsAt, surfaceAt } from './foley';
import type { SampleOptions } from './sampler';

export type Place = (at: V3, range: number) => { gain: number; pan: number; lowpass?: number };

export interface CreatureSteps {
  /** Each frame the world goes on: the footfalls since the last, heard where they fall. */
  update(seconds: number, place: Place): void;
}

interface Walker { gate: StepGate; x: number; z: number; k: number }

/** `busy`: whether the one-shot voices are too taken for a step (the blows and cries come first). */
export function createCreatureSteps(g: Game, sampler: { play(set: SampleSet, o?: SampleOptions): boolean }, busy: () => boolean = () => false): CreatureSteps {
  const c = g.ecs.c;
  const contacts = stepReader();
  const walkers = new Map<Entity, Walker>(); // the pictures' strides, counted
  const feetBy = new Map<string, Feet | null>(); // by the model a body is drawn as (`creature:<id>[#variant]`)
  const near: { id: Entity; d: number; feet: Feet }[] = [];
  const heard = new Map<Entity, Feet>(); // the nearest walkers, heard this frame
  const lastHeard = new Map<Entity, number>(); // when a body with many soles (OWN_STEP `gap`) was last heard
  let seconds = 0;

  const feetFor = (model: string): Feet | null => {
    let f = feetBy.get(model);
    if (f === undefined) {
      const [id, variant] = model.slice(MODEL_PREFIX.length).split('#') as [string, Variant | undefined];
      const def = resolveCreature(id, variant);
      feetBy.set(model, (f = def ? feetOf(def) ?? OWN_STEP[id]?.feet ?? null : null)); // (a body with its own tread and no silhouette: its own feet)
    }
    return f;
  };
  const speedOf = (id: Entity): number => {
    const tr = c.transform.get(id);
    return tr ? Math.hypot(tr.pos.x - tr.prev.x, tr.pos.z - tr.prev.z) * SIM.hz : 0;
  };
  /** One footfall of `id` at `at`, heard from where the listener is. */
  const footfall = (id: Entity, feet: Feet, at: V3, fore: boolean, speed: number, place: Place): void => {
    const body = c.body.get(id);
    if (!body || busy()) return;
    const heardAs = place(at, CREATURE_STEPS.range);
    if (heardAs.gain <= 0) return;
    const own = OWN_STEP[(c.model.get(id) ?? '').slice(MODEL_PREFIX.length).split('#')[0]];
    if (own?.gap) { // (one of its many soles heard at a time)
      if (seconds - (lastHeard.get(id) ?? -Infinity) < own.gap) return;
      lastHeard.set(id, seconds);
    }
    const t = treadOf(heftOf(body.height, body.radius), { fore, soft: feet.soft, speed, surface: surfaceAt(g, at.x, at.y, at.z), ground: groundAt(g, at.x, at.y, at.z), indoors: indoorsAt(g, at.x, at.y, at.z), own });
    sampler.play(SAMPLE_SETS[t.set], { gain: t.gain * heardAs.gain, pan: heardAs.pan, pitch: t.pitch, lowpass: Math.min(t.lowpass, heardAs.lowpass ?? Infinity) });
    if (body.height < CREATURE_STEPS.thump.from) return; // (a great body's step is felt in the ground as well as heard on it)
    const [soft, hard] = CREATURE_STEPS.thump.hard;
    const [walk, run] = CREATURE_STEPS.run;
    const thump = thumpOf(body.height, soft + (hard - soft) * Math.min(1, Math.max(0, (speed - walk) / (run - walk))));
    sampler.play(SAMPLE_SETS.greatThump, { gain: thump.gain * (fore ? CREATURE_STEPS.fore.gain : 1) * heardAs.gain, pan: heardAs.pan, pitch: thump.pitch, ...(heardAs.lowpass && { lowpass: heardAs.lowpass }) });
  };
  /** A picture's stride, counted by the ground it covers: its footfall is heard if it is among the nearest. */
  const stride = (id: Entity, feet: Feet, place: Place): void => {
    const [tr, body] = [c.transform.get(id)!, c.body.get(id)];
    if (!body) return;
    const w = walkers.get(id);
    if (!w) return void walkers.set(id, { gate: createStepGate({ figure: false, length: (pace) => strideOf(feet, body.height, pace) }), x: tr.pos.x, z: tr.pos.z, k: 0 });
    const moved = Math.hypot(tr.pos.x - w.x, tr.pos.z - w.z);
    [w.x, w.z] = [tr.pos.x, tr.pos.z];
    if (c.actor.get(id)?.move || moved > 3) return w.gate.pass(true); // a move, a fall, a step through the dream: no stride, and none counted toward the next
    const speed = speedOf(id);
    if (speed < CREATURE_STEPS.still) return w.gate.pass();
    const foot = w.gate.step(moved, speed);
    if (!foot || !heard.has(id)) return;
    const side = body.radius * 0.4 * foot; // (to its right, yaw 0 facing +z, is (-cos, sin))
    footfall(id, feet, { x: tr.pos.x - Math.cos(tr.yaw) * side, y: tr.pos.y, z: tr.pos.z + Math.sin(tr.yaw) * side }, foreAt(feet, w.k++), w.gate.pace, place);
  };

  return {
    update(now, place) {
      seconds = now;
      const stepped = contacts(seconds);
      const me = c.transform.get(g.player.id)?.pos;
      if (!me) return;
      near.length = 0;
      for (const [id, model] of c.model) {
        const tr = c.transform.get(id);
        const feet = tr && id !== g.player.id && model.startsWith(MODEL_PREFIX) ? feetFor(model) : null;
        const d = tr ? Math.hypot(tr.pos.x - me.x, tr.pos.z - me.z) : Infinity;
        if (!feet || d > CREATURE_STEPS.range || leavesNone(g, id)) walkers.delete(id);
        else near.push({ id, d, feet });
      }
      near.sort((a, b) => a.d - b.d);
      heard.clear();
      for (let i = 0; i < Math.min(CREATURE_STEPS.most, near.length); i++) heard.set(near[i].id, near[i].feet);
      for (const s of stepped) { // a body drawn as its model: where its clip set a hand or a foot down
        const feet = heard.get(s.id);
        if (feet) footfall(s.id, feet, s, s.fore, speedOf(s.id), place);
      }
      for (const { id, feet } of near) {
        if (MODEL_STEPS.own.has(id)) walkers.delete(id); // (its clips' to tell)
        else stride(id, feet, place);
      }
      for (const id of walkers.keys()) if (!c.model.has(id)) walkers.delete(id);
      for (const id of lastHeard.keys()) if (!c.model.has(id)) lastHeard.delete(id);
    },
  };
}
