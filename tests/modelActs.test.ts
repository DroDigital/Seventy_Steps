/**
 * A horror's acts on its model (2026-12-04, Phase 4; docs/CREATURE_MODELS.md §8): a clip for its phase's change, a loop for its words
 * if it speaks (none if its face is still, `model.still`), and a clip for every act its scenes bid it do (data/cutscenes.ts `does`); and the player lays each over whatever plays,
 * once through or as loud as the voice is, and lets go of it after (render/models/modelPlayer.ts).
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { arrivalOf } from '../src/data/cutscenesMore';
import { ENTITIES } from '../src/data/registry';
import { BOSS_SAY } from '../src/data/speechBosses';
import { parseModel, type CreatureModel } from '../src/render/models/modelFormat';
import { createModelPlayer, type PlayInput } from '../src/render/models/modelPlayer';

const DIR = join(fileURLToPath(new URL('../', import.meta.url)), 'public', 'creatures', 'models');
const read = (asset: string): CreatureModel => {
  const bytes = readFileSync(join(DIR, `${asset}.s7m`));
  return parseModel(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer);
};
const horrors = ENTITIES.filter((d) => d.model && d.bossScript);
const idle = (time: number, voice = 0): PlayInput => ({ time, dt: 1 / 60, kind: 'carried', move: null, frame: 0, frames: 1, travelled: 0, turned: 0, seed: 0.3, voice });
const apart = (a: Float32Array, b: Float32Array): number => Math.max(...a.map((v, i) => Math.abs(v - b[i])));

describe("a horror's acts on its model", () => {
  it('there is a horror with a model to hold to it', () => expect(horrors.length).toBeGreaterThan(0));

  it('a model with an evade of its own plays it through the move, not its gaits (2026-12-12: Wilbur Whateley bounds clear of the carry)', () => {
    const own = horrors.filter((d) => read(d.model!.asset).clips.has('evade'));
    expect(own.map((d) => d.id)).toContain('wilbur_whateley');
    for (const d of own) {
      const p = createModelPlayer(read(d.model!.asset));
      p.update({ ...idle(1 / 60), kind: 'evade', move: 'evade', frame: 7, frames: 26 });
      expect(p.state.clip).toBe('evade');
      expect(p.state.frame).toBeGreaterThan(0);
    }
  });

  it.each(horrors.map((d) => [d.id, d] as const))('%s has its phase, its words if it speaks, and what its scenes bid it do', (id, d) => {
    const m = read(d.model!.asset);
    if ((d.bossScript?.phases.length ?? 1) > 1) expect(m.clips.has('phase'), `${id} has a clip for its phase's change`).toBe(true);
    if (BOSS_SAY[id] && !d.model!.still) expect(m.clips.get('speak')?.loop, `${id} speaks: its words' clip is a loop`).toBe(true);
    for (const beat of arrivalOf(id, d.name, undefined)?.beats ?? []) if (beat.does) expect(m.clips.has(beat.does), `${id}'s arrival bids it ${beat.does}`).toBe(true);
  });

  it.each(horrors.map((d) => [d.id, d] as const))("%s's acts are laid over what it plays, and let go of after", (id, d) => {
    const m = read(d.model!.asset);
    const [still, acting] = [createModelPlayer(m), createModelPlayer(m)];
    let time = 0;
    for (let f = 0; f < 20; f++) { time += 1 / 60; still.update(idle(time)); acting.update(idle(time)); }
    const act = m.clips.has('phase') ? 'phase' : [...m.clips.keys()].find((k) => k === 'howl');
    if (act) {
      acting.act(act, time);
      let most = 0;
      const frames = m.clips.get(act)!.frames;
      for (let f = 0; f < frames; f++) { time += 1 / 60; most = Math.max(most, apart(acting.update(idle(time)).rot, still.update(idle(time)).rot)); }
      expect(most, `${id}'s ${act} is seen`).toBeGreaterThan(0.05);
      for (let f = 0; f < 3; f++) { time += 1 / 60; acting.update(idle(time)); still.update(idle(time)); }
      expect(apart(acting.update(idle((time += 1 / 60))).rot, still.update(idle(time)).rot), `${id} lets go of its ${act}`).toBeLessThan(1e-4);
    }
    if (m.clips.has('speak')) {
      let most = 0;
      for (let f = 0; f < 40; f++) { time += 1 / 60; most = Math.max(most, apart(acting.update(idle(time, 1)).rot, still.update(idle(time)).rot)); }
      expect(most, `${id}'s words move it`).toBeGreaterThan(0.02);
      for (let f = 0; f < 3; f++) { time += 1 / 60; acting.update(idle(time, 0)); still.update(idle(time)); }
      expect(apart(acting.update(idle((time += 1 / 60), 0)).rot, still.update(idle(time)).rot), `${id} silent is as it was`).toBeLessThan(1e-4);
    }
  });
});
