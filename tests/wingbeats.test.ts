/**
 * A wing is heard on the stroke that is seen (2026-12-25, asked for: "are the wing sounds synced with the actual visible flaps of the
 * wings?"; tools/creatures/wingbeats.py lays the marks, data/creatureFoley.ts has the sounds): each body driven through the game's own player,
 * its wings measured as they are drawn, and every beat heard as they go down; one that flies where it is heard at each beat of its flight.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CLIP_SOUNDS } from '../src/data/creatureFoley';
import { parseModel, type CreatureModel } from '../src/render/models/modelFormat';
import { createModelPlayer, type PlayInput } from '../src/render/models/modelPlayer';
import { boneMatrices, createScratch, pointOn } from '../src/render/models/modelPose';
import { filesOf } from '../src/render/audio/creatureVoices';
import { fileOf, setOf } from '../src/data/samples';

const read = (asset: string): CreatureModel => {
  const b = readFileSync(join(__dirname, '..', 'public', 'creatures', 'models', `${asset}.s7m`));
  return parseModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
};
const TIPS = /^(wingF\d|finger|web|sail|wing[LR]\d)/; // the far bones of a wing, by any of these skeletons' names
const HERE = { x: 0, y: 0, z: 0, yaw: 0, scale: 1 };

/** `seconds` of a body carried at `speed`, or held up by its wings: how high its wings are over its back on each frame, and the frames `mark` is heard on. */
function watch(m: CreatureModel, mark: string, seconds: number, how: { speed?: number; aloft?: boolean; turned?: number }): { height: number[]; heard: number[] } {
  const player = createModelPlayer(m);
  const scratch = createScratch(m.bones.length);
  const mats = new Float32Array(m.bones.length * 12);
  const tips = m.bones.flatMap((b, i) => (TIPS.test(b.name) ? [i] : []));
  const back = m.bones.findIndex((b) => ['chest', 'thorax', 'hips', 'mass'].includes(b.name));
  const [height, heard]: [number[], number[]] = [[], []];
  const at = { x: 0, y: 0, z: 0 };
  const tall = (bone: number): number => {
    pointOn(mats, 0, bone, m.bones[bone].at, at);
    return at.y;
  };
  for (let f = 0; f < seconds * 60; f++) {
    const input: PlayInput = { time: 1 + f / 60, dt: 1 / 60, kind: 'carried', move: null, frame: 0, frames: 1, travelled: (how.speed ?? 0) / 60, turned: (how.turned ?? 0) / 60, seed: 0.2, aloft: how.aloft };
    const pose = player.update(input, (name) => name === mark && heard.push(f));
    boneMatrices(m, pose, HERE, scratch, mats, 0);
    height.push(tips.reduce((sum, i) => sum + tall(i), 0) / tips.length - tall(back));
  }
  return { height, heard };
}

/** How far down the wings come in the quarter of a second after frame `f`, as a share of all they move. */
function comesDown({ height }: { height: number[] }, f: number): number {
  const span = Math.max(...height.slice(60)) - Math.min(...height.slice(60));
  return (height[f] - Math.min(...height.slice(f, f + 16))) / span;
}

describe('a wing is heard on the stroke that is seen', () => {
  const RUNS = [
    { asset: 'mi_go', mark: 'snd_flap', how: { aloft: true }, clip: 'fly' }, // on Yuggoth
    { asset: 'shantak', mark: 'snd_wing', how: { aloft: true }, clip: 'fly' },
    { asset: 'winged_hybrid', mark: 'snd_flap', how: { speed: 0.9 }, clip: 'walk' },
    { asset: 'winged_hybrid', mark: 'snd_flap', how: { speed: 6 }, clip: 'run' },
    { asset: 'mi_go', mark: 'snd_flap', how: { speed: 6 }, clip: 'run' },
    { asset: 'whisperer_eldritch', mark: 'snd_flap', how: { aloft: true }, clip: 'fly' }, // the bosses that beat theirs (asked for after)
    { asset: 'haunter_of_the_dark', mark: 'snd_flap', how: {}, clip: 'idle' },
    { asset: 'haunter_of_the_dark', mark: 'snd_flap', how: { speed: 1.2 }, clip: 'walk' },
    { asset: 'haunter_of_the_dark', mark: 'snd_flap', how: { speed: 6 }, clip: 'run' },
    { asset: 'haunter_of_the_dark', mark: 'snd_flap', how: { turned: 2 }, clip: 'turn' },
  ] as const;
  for (const { asset, mark, how, clip } of RUNS) {
    it(`${asset}, ${clip}`, () => {
      const m = read(asset);
      const seen = watch(m, mark, 8, how);
      const settled = seen.heard.filter((f) => f > 60 && f < 8 * 60 - 20);
      expect(settled.length).toBeGreaterThan(4);
      for (const f of settled) expect(comesDown(seen, f), `the wings come down after frame ${f}`).toBeGreaterThan(0.3);
      if (clip === 'fly') { // (it plays at its own pace: so many beats in so long)
        const c = m.clips.get('fly')!;
        expect(Math.abs(seen.heard.length - (8 * 60 * c.markers[mark].length) / c.frames)).toBeLessThanOrEqual(1);
      }
    });
  }

  it('one that walks with its wings all but still is not heard to beat them, nor the night-gaunt at all', () => {
    expect(watch(read('mi_go'), 'snd_flap', 6, { speed: 0.6 }).heard).toEqual([]);
    expect(watch(read('mi_go'), 'snd_flap', 6, {}).heard).toEqual([]);
    for (const c of read('night_gaunt').clips.values()) expect(Object.keys(c.markers).filter((k) => k.startsWith('snd_')), c.name).toEqual([]); // ("made no sound")
  });

  it('nothing is heard for the time a body was not drawn, only from where its flight is taken up again', () => {
    const m = read('mi_go');
    const player = createModelPlayer(m);
    let heard = 0;
    const at = (time: number): void => void player.update({ time, dt: 1 / 60, kind: 'carried', move: null, frame: 0, frames: 1, travelled: 0, turned: 0, seed: 0, aloft: true }, () => heard++);
    at(1);
    at(9.5); // (fourteen beats on)
    expect(heard).toBe(0);
  });

  it("a creature's own beat is fetched with the rest of it", () => {
    for (const id of ['mi_go', 'winged_hybrid', 'haunter_of_the_dark', 'the_hound'] as const) {
      for (const f of setOf(CLIP_SOUNDS[id].flap.set).files) expect(filesOf(id), id).toContain(fileOf(f));
    }
  });
});
