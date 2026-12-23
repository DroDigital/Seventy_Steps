/**
 * A horror's acts on its model (2026-12-04, Phase 4; docs/CREATURE_MODELS.md §8): a clip for its phase's change, a loop for its words
 * if it speaks (none if its face is still, `model.still`), and a clip for every act its scenes bid it do (data/cutscenes.ts `does`); and the player lays each over whatever plays,
 * once through or as loud as the voice is, and lets go of it after (render/models/modelPlayer.ts).
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { arrivalOf } from '../src/data/cutscenesMore';
import { assetsOf } from '../src/data/modelAssets';
import { clipBase, clipStage, staged } from '../src/data/modelStages';
import { ENTITIES } from '../src/data/registry';
import { BOSS_SAY } from '../src/data/speechBosses';
import { parseModel, type CreatureModel } from '../src/render/models/modelFormat';
import { loadCreatureModels } from '../src/render/models/modelLoad';
import { createModelPlayer, type PlayInput } from '../src/render/models/modelPlayer';
import { MODELS } from '../src/render/models/modelSwitch';
import { createModelViews, type ModelDraw } from '../src/render/models/modelViews';
import type { Look } from '../src/render/creatureLook';
import { bossGame, engage } from './bossHelpers';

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

describe('a change of phase is the act of the phase it opens (2026-12-22)', () => {
  afterEach(() => {
    MODELS.all = false;
    vi.unstubAllGlobals();
  });

  it("a phase with an act of its own (`phase@2`) plays that, one with none its creature's, and a body with none for the phase plays nothing", () => {
    const toad = read('tsathoggua');
    expect([...toad.clips.keys()]).toEqual(expect.arrayContaining(['phase', 'phase@2']));
    const actOf = (m: CreatureModel, stage?: number): string | undefined => {
      const p = createModelPlayer(m);
      p.update(idle(1 / 60));
      p.act('phase', 1 / 60, stage);
      p.update(idle(0.5));
      return p.state.act?.clip;
    };
    expect([actOf(toad), actOf(toad, 1), actOf(toad, 2)]).toEqual(['phase', 'phase', 'phase@2']);
    const late: CreatureModel = { ...toad, clips: new Map([...toad.clips].filter(([name]) => name !== 'phase')) };
    expect([actOf(late, 1), actOf(late, 2)]).toEqual([undefined, 'phase@2']);
  });

  it("a body with clips of its own for a later phase is changed into them where that phase's act says (its `swap`), never on the act's first frame", () => {
    const changed: string[] = [];
    for (const asset of new Set(horrors.flatMap((d) => assetsOf(d)))) {
      const m = read(asset);
      const later = [...m.clips.keys()].filter((name) => clipBase(name) === 'idle').map(clipStage).filter((stage) => stage > 0);
      for (const stage of later) {
        const act = staged((name) => m.clips.get(name), 'phase', stage)!;
        const swap = act.markers.swap?.[0] ?? 0;
        expect(swap, `${asset}: where in ${act.name} the clips of phase ${stage + 1} take over`).toBeGreaterThan(0);
        expect(swap, `${asset}: ${act.name}`).toBeLessThan(act.frames);
        changed.push(asset);
      }
    }
    expect(changed).toEqual(expect.arrayContaining(['wilbur_whateley', 'hypnos', 'high_priest_eldritch', 'bokrug', 'great_ones', 'rhan_tegoth', 'hastur']));
  });

  it('and the frame they take over on does not jump, wherever in its idle the change found it: what the old clips and the new stand apart by is eased out (a hand of Hypnos moved half a metre in it)', () => {
    for (const asset of new Set(horrors.flatMap((d) => assetsOf(d)))) {
      const m = read(asset);
      const act = [...m.clips.values()].find((c) => clipBase(c.name) === 'phase' && c.markers.swap);
      if (!act) continue;
      const stage = Math.max(1, clipStage(act.name));
      const swap = act.markers.swap[0];
      const later: CreatureModel = { ...m, clips: new Map([...m.clips, [act.name, { ...act, markers: { ...act.markers, swap: [swap + 1] } }]]) }; // the same body, changed a frame after
      for (const start of [1, 4.3, 7.7]) {
        const both = [createModelPlayer(m), createModelPlayer(later)];
        let time = start;
        const drawn = (phase: number): Float32Array[] => {
          time += 1 / 60;
          return both.map((p) => p.update({ ...idle(time), stage: phase }).rot);
        };
        for (let f = 0; f < 10; f++) drawn(stage - 1);
        for (const p of both) p.act('phase', time - 1e-4, stage);
        for (let f = 1; f < swap; f++) drawn(stage);
        const [changed, still] = drawn(stage);
        expect(apart(changed, still), `${asset} on frame ${swap} of ${act.name}`).toBeLessThan(0.06);
      }
    }
  });

  it("and the game tells it: Tsathoggua's third phase is entered with its own act, by the body drawn then and by one first drawn midway", async () => {
    vi.stubGlobal('fetch', async (url: string) => new Response(new Uint8Array(readFileSync(join(DIR, String(url).split('/').pop()!)))));
    MODELS.all = true;
    await loadCreatureModels(['tsathoggua']);
    const b = bossGame('tsathoggua');
    const { g, boss, fight } = b;
    engage(b);
    const def = ENTITIES.find((d) => d.id === 'tsathoggua')!;
    const at = g.ecs.c.transform.get(boss)!.pos;
    const standing: Look = { state: 'idle', frame: 0, opacity: 1, sink: 0, lash: 0 };
    const draw: ModelDraw = { id: boss, cid: 'tsathoggua', variant: undefined, def, look: standing, x: at.x, y: at.y, z: at.z, yaw: 0, alpha: 0, flash: 0, weird: 0, sky: 1, realm: [0.5, 0.5, 0.5], out: 0, wade: 0 };
    const camera = new THREE.PerspectiveCamera();
    camera.position.set(at.x, at.y + 2, at.z + 8);
    const [seen, late] = [createModelViews(new THREE.Scene(), g, () => undefined), createModelViews(new THREE.Scene(), g, () => undefined)];
    const drawn = (views: typeof seen, time: number): string | undefined => {
      views.begin(time, camera);
      expect(views.draw(draw)).toBe(true);
      views.end();
      return views.stats.playing.get(boss)!.act?.clip;
    };
    for (const [phase, clip] of [[1, 'phase'], [2, 'phase@2']] as const) {
      expect(drawn(seen, phase * 10), `before phase ${phase + 1}`).toBeUndefined();
      Object.assign(fight, { phase, frames: phase * 1000, phasedAt: phase * 1000 });
      g.events.emit('BossPhase', { entity: boss, phase });
      expect(drawn(seen, phase * 10 + 0.5), `phase ${phase + 1}`).toBe(clip);
    }
    fight.frames += 30;
    expect(drawn(late, 20.5), 'first drawn half a second into it').toBe('phase@2');
  });
});
