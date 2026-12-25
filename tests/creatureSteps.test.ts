/**
 * The creatures' footfalls heard (2026-12-02; data/creatureSteps.ts, render/audio/creatureSteps.ts, creatureTread.ts): a body drawn as its
 * model is heard on the frames its clips set a hand or a hoof down (§8: "Sounds follow the markers"), a body drawn as its picture by the
 * ground it covers at its build's stride, in the one voice, quieter than the investigator's own and by the body's heft; never what does not
 * walk, never a body in a move, and only the nearest few.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CREATURE_STEPS, FEET, OWN_STEP } from '../src/data/creatureSteps';
import { SAMPLE_SETS } from '../src/data/samples';
import { SILHOUETTES } from '../src/data/schema';
import { getEntity } from '../src/data/registry';
import { SIM } from '../src/data/tuning';
import { createCreatureSteps } from '../src/render/audio/creatureSteps';
import { feetOf, foreAt, heftOf, strideOf, treadOf } from '../src/render/audio/creatureTread';
import { footFeel, stepGain, stepLevel } from '../src/render/audio/footing';
import { parseModel, type CreatureModel } from '../src/render/models/modelFormat';
import { createModelPlayer, MODEL_PLAY } from '../src/render/models/modelPlayer';
import { boneMatrices, createScratch } from '../src/render/models/modelPose';
import { layContacts, MODEL_STEPS, stepReader } from '../src/render/models/modelSteps';
import { spawnCreature } from '../src/systems/creatures';
import { createGame } from '../src/systems/game';

const ghoulFile = readFileSync(join(__dirname, '..', 'public', 'creatures', 'models', 'ghoul.s7m'));
const ghoul: CreatureModel = parseModel(ghoulFile.buffer.slice(ghoulFile.byteOffset, ghoulFile.byteOffset + ghoulFile.byteLength) as ArrayBuffer);
const [HUNCHED, HUMANOID] = [FEET.hunched!, FEET.humanoid!];

/** An arena with the creatures asked for set down about the investigator, every other creature far off; and what is heard of them. */
function stage(ids: readonly [string, number][]) {
  const g = createGame();
  const c = g.ecs.c;
  for (const [id, m] of c.model) if (m.startsWith('creature:')) c.transform.get(id)!.pos = { x: 400, y: 0, z: 400 };
  const me = c.transform.get(g.player.id)!.pos;
  const bodies = ids.map(([kind, d], i) => spawnCreature(g, kind, { x: me.x + d, z: me.z + 0.3 * i, yaw: 0 })!); // (the game is never stepped: each goes only where it is put)
  const plays: { frame: number; set: string; gain: number; pitch: number; at: number }[] = [];
  let frame = 0;
  let heardFrom = -1; // the body each footfall was placed at, by its distance along x
  const steps = createCreatureSteps(g, { play: (set, o = {}) => (plays.push({ frame, set: Object.entries(SAMPLE_SETS).find(([, s]) => s === set)![0], gain: o.gain ?? 1, pitch: o.pitch ?? 1, at: heardFrom }), true) });
  const place = (at: { x: number }) => ((heardFrom = at.x - me.x), { gain: 1, pan: 0 });
  /** One frame of the world: each body carried `speed` m/s along +z, then the sound. */
  const tick = (speed: number | readonly number[]): void => {
    frame++;
    bodies.forEach((b, i) => {
      const tr = c.transform.get(b)!;
      const v = typeof speed === 'number' ? speed : speed[i];
      tr.prev = { ...tr.pos };
      tr.pos = { ...tr.pos, z: tr.pos.z + v / SIM.hz };
    });
    steps.update(frame / SIM.hz, place);
  };
  return { g, bodies, plays, tick, me, at: () => frame };
}

describe('a creature footfall', () => {
  const on = { speed: 1.4, surface: 'dirt', ground: 'dirt', indoors: false } as const;

  it("is quieter than the investigator's own on the same ground at the same pace, for every heft, and a hand softer than a foot", () => {
    for (const heft of [CREATURE_STEPS.heft[0], 0.5, 1, 1.44, 2.5, CREATURE_STEPS.heft[1]]) {
      for (const surface of ['dirt', 'stone', 'road', 'water'] as const) {
        const his = stepLevel(on.speed) * footFeel(surface, 'dirt').gain * stepGain(surface);
        const foot = treadOf(heft, { ...on, surface, fore: false });
        expect(foot.gain, `${heft} on ${surface}`).toBeLessThan(his);
        expect(treadOf(heft, { ...on, surface, fore: true }).gain).toBeLessThan(foot.gain);
      }
    }
  });

  it('is louder, lower and duller the heavier the body', () => {
    const [light, man, heavy] = [0.3, 1, 3].map((heft) => treadOf(heft, { ...on, fore: false }));
    expect(light.gain).toBeLessThan(man.gain);
    expect(man.gain).toBeLessThan(heavy.gain);
    expect(light.pitch).toBeGreaterThan(man.pitch);
    expect(man.pitch).toBeGreaterThan(heavy.pitch);
    expect(light.lowpass).toBeGreaterThan(heavy.lowpass);
    expect(heftOf(1.87, 0.484)).toBeGreaterThan(1); // a ghoul is a heavier body than a man
    expect(heftOf(0.2, 0.2)).toBe(CREATURE_STEPS.heft[0]);
  });

  it('is the ground the foot comes down on: the sea, the stone, the road or the dirt', () => {
    expect(treadOf(1, { ...on, surface: 'water', ground: 'water', fore: false }).set).toBe('stepWater');
    expect(treadOf(1, { ...on, surface: 'stone', ground: 'stone', fore: false }).set).toBe('stepStone');
    expect(treadOf(1, { ...on, surface: 'road', ground: 'road', fore: false }).set).toBe('stepRoad');
    expect(treadOf(1, { ...on, surface: 'dirt', ground: 'dirt', fore: false }).set).toBe('stepDirt');
    expect(treadOf(1, { ...on, surface: 'dirt', ground: 'snow', fore: false }).set, 'a ground with a recording of its own (data/footSounds.ts OWN_STEPS)').toBe('stepSnow');
  });

  it("is the Black Man's click, whatever the ground: \"there was a clicking whenever he changed position\"", () => {
    const own = OWN_STEP.black_man;
    expect(getEntity('black_man')).toBeDefined();
    for (const [surface, ground] of [['stone', 'stone'], ['dirt', 'snow'], ['water', 'water']] as const) {
      const t = treadOf(heftOf(1.953, 0.39), { ...on, surface, ground, fore: false, own });
      expect(t.set, surface).toBe('click');
      expect(t.lowpass, surface).toBeGreaterThan(CREATURE_STEPS.tread.most); // nothing closes its top: a hard heel, not a pad
    }
  });

  it('comes from what walks only: a serpent, a mass, a swarm, an orb, a gliding cone, a thing of tentacles and a spectre have no feet', () => {
    for (const s of SILHOUETTES) expect(s in FEET, s).toBe(true);
    for (const s of ['serpent', 'blob', 'swarm', 'orb', 'cone', 'cephalopod', 'spectre'] as const) expect(FEET[s], s).toBeNull();
    for (const s of ['humanoid', 'hunched', 'quadruped', 'giant'] as const) expect(FEET[s], s).not.toBeNull();
    expect(feetOf(getEntity('ghoul')!)).toBe(FEET.hunched);
    expect(feetOf({ sprite: undefined })).toBeNull(); // (an assembly: a colossus's tread is its own body's, later)
  });

  it("a picture's stride is its build's: the ghoul's on its knuckles as its clips have it, hind and fore in turn", () => {
    const walk = ghoul.clips.get('walk')!, run = ghoul.clips.get('run')!;
    expect(strideOf(HUNCHED, ghoul.height, 1) * 4).toBeCloseTo(walk.stride, 1);
    expect(strideOf(HUNCHED, ghoul.height, 3.8) * 4).toBeCloseTo(run.stride, 1);
    expect([0, 1, 2, 3].map((k) => foreAt(HUNCHED, k))).toEqual([false, true, false, true]);
    expect([0, 1].map((k) => foreAt(HUMANOID, k))).toEqual([false, false]);
  });
});

describe('a body drawn as its model', () => {
  /** The frames at which the gait's clip, stepped by the ground covered from its first push, passes its contact markers. */
  const contactFrames = (clipName: 'walk' | 'run', speed: number, frames: number): { frame: number; fore: boolean }[] => {
    const clip = ghoul.clips.get(clipName)!;
    const out: { frame: number; fore: boolean }[] = [];
    const contacts = Object.entries(clip.markers).filter(([name]) => ghoul.anchors.some((a) => a.name === name));
    for (let f = 1; f <= frames; f++) {
      const [was, now] = [MODEL_PLAY.first + ((f - 1) * speed) / SIM.hz / clip.stride, MODEL_PLAY.first + (f * speed) / SIM.hz / clip.stride];
      for (const [name, at] of contacts) for (const k of at) for (let cycle = Math.floor(was); cycle <= Math.floor(now); cycle++) {
        const p = cycle + k / clip.frames;
        if (p > was && p <= now) out.push({ frame: f, fore: /^palm/.test(name) });
      }
    }
    return out.sort((a, b) => a.frame - b.frame);
  };

  for (const [gait, speed] of [['walk', 1.1], ['run', 3.8]] as const) {
    it(`is heard on the frames its ${gait}'s clip sets a hand or a hoof down, and on no other`, () => {
      const { g, bodies, plays, tick } = stage([['ghoul', 3]]);
      const [id] = bodies;
      MODEL_STEPS.own.add(id);
      const player = createModelPlayer(ghoul);
      const [scratch, mats] = [createScratch(ghoul.bones.length), new Float32Array(ghoul.bones.length * 12)];
      const marks: string[] = [];
      const frames = 150;
      for (let f = 1; f <= frames; f++) { // as render/models/modelViews.ts plays it and hands its contacts on
        const tr = g.ecs.c.transform.get(id)!;
        const pose = player.update({ time: f / SIM.hz, dt: 1 / SIM.hz, kind: 'carried', move: null, frame: 0, frames: 1, travelled: speed / SIM.hz, turned: 0, seed: 0.3 }, (name) => void marks.push(name));
        boneMatrices(ghoul, pose, { x: tr.pos.x, y: tr.pos.y, z: tr.pos.z + speed / SIM.hz, yaw: 0, scale: 1 }, scratch, mats, 0);
        layContacts(ghoul, marks, mats, { id, yaw: 0, scale: 1, time: f / SIM.hz });
        marks.length = 0;
        tick(speed);
      }
      MODEL_STEPS.own.delete(id);
      const expected = contactFrames(gait, speed, frames);
      expect(expected.length, 'contacts in two and a half seconds').toBeGreaterThan(gait === 'walk' ? 4 : 6);
      expect(plays.map((p) => p.frame)).toEqual(expected.map((e) => e.frame));
      expect(expected.every((e) => !e.fore), 'it goes on its hooves, "roughly bipedal" (2026-12-04): its hands hang clear of the ground').toBe(true);
      for (const p of plays) expect(p.set).toBe('stepStone'); // (the arena's flags)
    });
  }

  it('each reader of its contacts hears each once, and none that has waited past a pause', () => {
    const [a, b] = [stepReader(), stepReader()];
    const one = { id: 7, yaw: 0, scale: 1, time: 10 };
    const mats = new Float32Array(ghoul.bones.length * 12);
    boneMatrices(ghoul, createModelPlayer(ghoul).update({ time: 1, dt: 0, kind: 'carried', move: null, frame: 0, frames: 1, travelled: 0, turned: 0, seed: 0 }), { x: 0, y: 0, z: 0, yaw: 0, scale: 1 }, createScratch(ghoul.bones.length), mats, 0);
    layContacts(ghoul, ['hoofL', 'hit0', 'palmR'], mats, one);
    expect(a(10).map((s) => s.fore)).toEqual([false, true]); // (a strike is no contact)
    expect(a(10)).toEqual([]);
    expect(b(10.1)).toHaveLength(2);
    layContacts(ghoul, ['hoofR'], mats, one);
    expect(b(12)).toEqual([]); // two seconds late: let go
  });
});

describe('a body drawn as its picture', () => {
  it('is heard by the ground it covers, at its stride, and not while it stands or in a move', () => {
    const { g, bodies, plays, tick } = stage([['ghoul', 3]]);
    for (let f = 0; f < 120; f++) tick(1.1);
    const metres = (1.1 * 119) / SIM.hz; // (the first frame only finds it)
    const stride = strideOf(HUNCHED, g.ecs.c.body.get(bodies[0])!.height, 1.1);
    expect(plays.length).toBeGreaterThanOrEqual(Math.floor(metres / stride) - 1);
    expect(plays.length).toBeLessThanOrEqual(Math.ceil(metres / stride));
    expect(plays.some((p) => p.gain < plays[0].gain * 0.8), 'its hands softer than its feet').toBe(true);
    const was = plays.length;
    for (let f = 0; f < 60; f++) tick(0);
    expect(plays.length, 'standing').toBe(was);
    g.ecs.c.actor.get(bodies[0])!.move = 'ghoul_bound';
    for (let f = 0; f < 60; f++) tick(3.8);
    expect(plays.length, 'in a move').toBe(was);
  });

  it('nothing of a body aloft, a spectre or one lying hidden', () => {
    const { g, bodies, plays, tick } = stage([['night_gaunt', 2], ['moon_bog_wraith', 3], ['ghoul', 4]]);
    g.ecs.c.brain.get(bodies[2])!.state = 'hidden';
    for (let f = 0; f < 120; f++) tick(1.5);
    expect(plays).toEqual([]);
  });

  it('an invisible body is heard as one seen: the unseen tread aloud (the raised rule of 2026-12-12)', () => {
    const { g, bodies, plays, tick } = stage([['ghoul', 3]]);
    g.ecs.c.unseen.set(bodies[0], { revealed: 0 });
    for (let f = 0; f < 120; f++) tick(1.1);
    expect(plays.length).toBeGreaterThan(0);
  });

  it('only the nearest few are heard', () => {
    const { plays, tick } = stage([['ghoul', 2], ['ghoul', 4], ['ghoul', 6], ['ghoul', 8], ['ghoul', 10]]);
    for (let f = 0; f < 180; f++) tick(1.1);
    const from = new Set(plays.map((p) => Math.round(p.at)));
    expect(from.size).toBe(CREATURE_STEPS.most);
    expect([...from].every((x) => x <= 7)).toBe(true);
  });
});
