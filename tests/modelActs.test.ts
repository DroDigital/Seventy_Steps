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
import { parseModel, type CreatureModel, type ModelClip } from '../src/render/models/modelFormat';
import { loadCreatureModels } from '../src/render/models/modelLoad';
import { adriftOf } from '../src/render/models/modelAdrift';
import { createModelPlayer, MODEL_PLAY, wholeSeconds, type PlayInput } from '../src/render/models/modelPlayer';
import { createPose, sampleClip, type Pose } from '../src/render/models/modelPose';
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
/** The bones that go their own way about a body on a clock of their own, whatever it does (Erich Zann's sheets of music): no act has them but one that keys them. tests/zannWindow.test.ts holds them. */
const loose = (m: CreatureModel): ReadonlySet<number> => new Set(adriftOf(m)?.bones);
/** A pose's turns without theirs. */
/** Whether the player lays this clip on as an act: a first body's own `phase` beside a `phase@1` is played by what it leaves behind (render/models/modelHusk.ts), and by nothing else (2026-12-24, Nyarlathotep). */
const laidOn = (m: CreatureModel, c: ModelClip): boolean => staged((n) => m.clips.get(n), clipBase(c.name), Math.max(1, clipStage(c.name))) === c;
const held = (m: CreatureModel, rot: Float32Array): Float32Array => {
  const own = loose(m);
  return own.size ? rot.map((v, i) => (own.has(i >> 2) ? 0 : v)) : rot;
};
/** The degrees between a bone's turn in one pose and in another. */
const between = (a: Float32Array, b: Float32Array, bone: number): number => {
  const o = bone * 4;
  const along = a[o] * b[o] + a[o + 1] * b[o + 1] + a[o + 2] * b[o + 2] + a[o + 3] * b[o + 3];
  return (2 * Math.acos(Math.min(1, Math.abs(along))) * 180) / Math.PI;
};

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
    const arrival = arrivalOf(id, d.name, undefined);
    for (const beat of arrival?.beats ?? []) if (beat.does) expect(m.clips.has(beat.does), `${id}'s arrival bids it ${beat.does}`).toBe(true);
    if (arrival && m.clips.has('arrive')) expect(arrival.beats.some((b) => b.does === 'arrive'), `${id} has a clip for its arrival, and its scene bids it`).toBe(true); // (2026-12-23: five had one that nothing played)
  });

  it.each(horrors.map((d) => [d.id, d] as const))("%s's acts add to a body that starts and stops only what they add to one that stands (2026-12-22: each start and stop laid the act on again)", (id, d) => {
    const m = read(d.model!.asset);
    /** One player with the act and one without, at the same gait: what the act adds to a bone's place (metres) and its turn (degrees). */
    const pair = (act: ModelClip, fitful: boolean): ((time: number, f: number) => { slid: Float32Array; turned: number[] }) => {
      const [free, acting] = [createModelPlayer(m), createModelPlayer(m)];
      const stage = Math.max(1, clipStage(act.name));
      for (const p of [free, acting]) p.update({ ...idle(1 - 1 / 60), stage: stage - 1 });
      acting.act(clipBase(act.name), 1, stage);
      return (time, f) => {
        const [without, along] = [free, acting].map((p) => p.update({ ...idle(time), stage, travelled: fitful && f % 6 < 3 ? 0.1 : 0 }));
        return { slid: along.pos.map((v, i) => v - without.pos[i]), turned: m.bones.map((_, b) => between(along.rot, without.rot, b)) };
      };
    };
    for (const act of m.clips.values()) {
      if (!['phase', 'howl'].includes(clipBase(act.name)) || wholeSeconds(act) > 0 || act.markers.swap || !laidOn(m, act)) continue; // (what these add is off the pose they begin in or end in: the next test's)
      const [stands, sets] = [pair(act, false), pair(act, true)];
      for (let f = 1; f < act.frames; f++) {
        const [one, other] = [stands(1 + f / 60, f), sets(1 + f / 60, f)];
        expect(apart(one.slid, other.slid), `${id}'s ${act.name}, frame ${f}: metres a bone is slid`).toBeLessThan(1e-3 * m.height);
        expect(Math.max(...one.turned.map((v, b) => Math.abs(v - other.turned[b]))), `${id}'s ${act.name}, frame ${f}: degrees a bone is turned`).toBeLessThan(0.5);
      }
    }
  });

  it.each(horrors.map((d) => [d.id, d] as const))("%s's acts are laid over what it plays, and let go of after", (id, d) => {
    const m = read(d.model!.asset);
    /** How far two poses are apart, by their bones' turns: a body of globes by where they are and how they swell and are lit as well, for they turn about nothing. */
    const unlike = (a: Pose, b: Pose): number => (m.meta.globes ? Math.max(apart(a.rot, b.rot), apart(a.pos, b.pos), apart(a.scl, b.scl)) : apart(a.rot, b.rot));
    const [still, acting] = [createModelPlayer(m), createModelPlayer(m)];
    let time = 0;
    for (let f = 0; f < 20; f++) { time += 1 / 60; still.update(idle(time)); acting.update(idle(time)); }
    const act = m.clips.has('phase') ? 'phase' : [...m.clips.keys()].find((k) => k === 'howl');
    if (act) {
      acting.act(act, time);
      let most = 0;
      const { frames } = m.clips.get(act)!;
      for (let f = 0; f < frames; f++) { time += 1 / 60; most = Math.max(most, unlike(acting.update(idle(time)), still.update(idle(time)))); }
      expect(most, `${id}'s ${act} is seen`).toBeGreaterThan(0.05);
      for (let f = 0; f < 3 + Math.ceil(wholeSeconds(m.clips.get(act)!) * 60); f++) { time += 1 / 60; acting.update(idle(time)); still.update(idle(time)); }
      const [laid, bare] = [acting.update(idle((time += 1 / 60))), still.update(idle(time))];
      expect(m.meta.globes ? unlike(laid, bare) : apart(held(m, laid.rot), held(m, bare.rot)), `${id} lets go of its ${act}`).toBeLessThan(1e-4);
    }
    if (m.clips.has('speak')) {
      let most = 0;
      for (let f = 0; f < 40; f++) { time += 1 / 60; most = Math.max(most, unlike(acting.update(idle(time, 1)), still.update(idle(time)))); }
      expect(most, `${id}'s words move it`).toBeGreaterThan(0.02);
      for (let f = 0; f < 3; f++) { time += 1 / 60; acting.update(idle(time, 0)); still.update(idle(time)); }
      const [hushed, mute] = [acting.update(idle((time += 1 / 60), 0)), still.update(idle(time))];
      expect(m.meta.globes ? unlike(hushed, mute) : apart(held(m, hushed.rot), held(m, mute.rot)), `${id} silent is as it was`).toBeLessThan(1e-4); // (but for what the act before left turning of itself, as above)
    }
  });
});

describe('an act of the whole body (2026-12-22: Ghatanothoa rears out of the floor, and what its idle curls is not curled twice)', () => {
  const whole = [...new Set(horrors.flatMap((d) => assetsOf(d)))].flatMap((asset) => {
    const m = read(asset);
    return [...m.clips.values()].filter((c) => wholeSeconds(c) > 0).map((c) => [`${asset} ${c.name}`, m, c] as const);
  });

  it('there is one', () => expect(whole.map(([name]) => name)).toContain('ghatanothoa phase'));

  it.each(whole)("%s has it: once what played has given way, every bone stands where the act's own clip has it, wherever in its idle or its blow it was begun; and into it and out of it no bone goes much quicker than the clip's own", (_, m, c) => {
    const least = Math.ceil(wholeSeconds(c) * 60);
    expect(least, 'it has the body to itself for a while').toBeLessThan(c.frames);
    const lifted = c.frames - MODEL_PLAY.act[1] * 60; // (from here on it is taken off again)
    const stage = clipBase(c.name) === 'phase' ? Math.max(1, clipStage(c.name)) : 0; // the phase its fight is in from the act's first frame on
    const [was, own] = [createPose(m.bones.length), createPose(m.bones.length)];
    const blow = [...m.clips.keys()].find((k) => k.endsWith('_crush')) ?? 'idle';
    const adrift = loose(m);
    for (const [start, before] of [[1, null], [4.3, null], [7.7, blow]] as const) {
      const p = createModelPlayer(m);
      let time = start;
      let acts = false;
      const step = (frame: number | null): Float32Array => {
        time += 1 / 60;
        if (!before || frame === null) return p.update({ ...idle(time), stage: acts ? stage : 0 }).rot;
        return p.update({ ...idle(time), kind: 'attack', move: before, frame, frames: m.clips.get(before)!.frames }).rot;
      };
      let last = step(before ? 60 : null).slice();
      for (let f = 1; f < 10; f++) last = step(before ? 60 + f : null).slice();
      p.act(clipBase(c.name), time, stage);
      acts = true;
      for (let f = 1; f < c.frames + 2 * least; f++) {
        const now = step(null);
        const playing = f < c.frames;
        sampleClip(c, Math.min(f - 1, c.frames), was);
        sampleClip(c, Math.min(f, c.frames), own);
        for (let i = 0; i < m.bones.length; i++) {
          if (adrift.has(i)) continue;
          const at = `from ${start} s, frame ${f}, ${m.bones[i].name}`;
          if (f >= least && f <= lifted) expect(between(now, own.rot, i), `${at}: degrees off the act's clip`).toBeLessThan(2);
          expect(between(now, last, i) - (playing ? between(own.rot, was.rot, i) : 0), `${at}: degrees in one frame beyond the clip's own`).toBeLessThan(20);
        }
        last = now.slice();
      }
      const free = createModelPlayer(m).update({ ...idle(time), stage }).rot;
      for (let i = 0; i < m.bones.length; i++) if (!adrift.has(i)) expect(between(last, free, i), `from ${start} s, ${m.bones[i].name}: and it is as if it had never been`).toBeLessThan(1);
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
      for (const act of [...m.clips.values()].filter((c) => clipBase(c.name) === 'phase' && c.markers.swap)) { // (2026-12-23: each phase's own, Cthulhu's two)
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
          m.bones.forEach((bone, b) => { // (the parts of its turn, whichever of the two ways the turn is written: one turn and its negative are the same)
            const [one, other] = [changed.slice(b * 4, b * 4 + 4), still.slice(b * 4, b * 4 + 4)];
            expect(Math.min(apart(one, other), apart(one, other.map((v) => -v))), `${asset}'s ${bone.name} on frame ${swap} of ${act.name}`).toBeLessThan(0.06);
          });
        }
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
