/**
 * No clip carries a body off the ground by mistake (2026-12-24: the Children of Yig swam four to sixteen metres up and down through
 * the ground and the air, their slither's degrees written into the hips' metres: tools/creatures/creatures/child_of_yig_clips.py
 * `wave`). A body's root is the last bone in from its first that all but nothing of its skin still hangs from. Its height in every
 * clip is held to its height as it stands, by the body's own size; what leaves its place on purpose is named here with why, and a
 * name no longer needed fails. A death is not held: a body falls, sinks or is taken as its tale has it.
 */

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Quaternion, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { clipBase, clipStage } from '../src/data/modelStages';
import { parseModel, type CreatureModel, type ModelClip } from '../src/render/models/modelFormat';
import { boneMatrices, createPose, createScratch, pointOn, sampleClip } from '../src/render/models/modelPose';

const DIR = join(fileURLToPath(new URL('../', import.meta.url)), 'public', 'creatures', 'models');
const read = (asset: string): CreatureModel => {
  const bytes = readFileSync(join(DIR, `${asset}.s7m`));
  return parseModel(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer);
};
const assets = readdirSync(DIR).filter((f) => f.endsWith('.s7m')).map((f) => f.slice(0, -4)).sort();

const FAR = 0.5; // how far from where it stands a clip may carry the root, in the body's own heights
const SWAY = 0.3; // how far a loop (idle, walk, run, turn) may take it from its lowest to its highest

/** Leaps, flight, and what comes out of the ground or the sky or goes back into it. */
const LEAVES: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  bokrug: { arrive: 'it lies half in the marsh, and rises' },
  brown_jenkin: { jenkin_hands: 'it runs up a man\'s clothing', jenkin_heart: 'it leaps and runs up a man to his heart' },
  cats_of_ulthar: { ulthar_leap: 'the leap of the cats' },
  colossus_pyramids: { arrive: 'it rises out of the sand' },
  colour_out_of_space: { arrive: 'a vapour low on the ground, that stands up', colour_flare: 'it stands up where it went to', colour_flicker: 'it goes down into the ground and is elsewhere' },
  cthulhu: { arrive: 'he rises out of the sea' },
  flying_polyp_boss: { arrive: 'it comes down out of the air' },
  ghatanothoa: { arrive: 'it wells up through the floor' },
  hastur: { arrive: 'a heap of cloth on the ground, drawn up to his height', hastur_stride: 'he sinks into his own hem, and is lifted up elsewhere' },
  martins_beach_horror: { martin_undertow: 'it goes under to draw you in', martin_undertow_burst: 'it breaks up out of the water' },
  nug: { arrive: 'it hauls itself out of the ground' },
  the_outsider: { arrive: 'it climbs out of its vault' },
  yeb: { arrive: 'it hauls itself out of the ground' },
  yig: { arrive: 'he lies under the grass, and rises' },
};
const BOUNDS: Readonly<Record<string, string>> = { wamp: 'run' }; // a loop that leaps at every stride: its frog-hops

/** The bones from the first down to the body's root: on, while one child still carries all but a twentieth of the skin. */
function rootChain(m: CreatureModel): number[] {
  const held = new Float64Array(m.bones.length);
  const lod = m.lods[m.lods.length - 1];
  if (lod) lod.weights.forEach((w, k) => { held[lod.bones[k]] += w; });
  else held.fill(1); // (a bodiless one has ribbons and no skin: every bone counts alike)
  for (let b = m.bones.length - 1; b > 0; b--) if (m.bones[b].parent >= 0) held[m.bones[b].parent] += held[b];
  const heaviest = (parent: number): number => m.bones.reduce((best, b, i) => (b.parent === parent && (best < 0 || held[i] > held[best]) ? i : best), -1);
  const chain = [heaviest(-1)];
  for (let next = heaviest(chain[0]); next >= 0 && held[next] >= 0.95 * held[chain[0]]; next = heaviest(next)) chain.push(next);
  return chain;
}

/** The root's height on every frame of a clip, in metres. */
function heights(m: CreatureModel, chain: readonly number[], clip: ModelClip): number[] {
  const own = { ...clip, tracks: clip.tracks.filter((t) => chain.includes(t.bone)) };
  const pose = createPose(m.bones.length);
  const [at, turn, step, spin] = [new Vector3(), new Quaternion(), new Vector3(), new Quaternion()];
  return Array.from({ length: clip.frames + (clip.loop ? 0 : 1) }, (_, f) => {
    sampleClip(own, f, pose);
    at.set(0, 0, 0);
    turn.identity();
    for (const b of chain) {
      const from = m.bones[b].parent < 0 ? [0, 0, 0] : m.bones[m.bones[b].parent].at;
      step.fromArray(pose.pos, b * 3);
      at.add(step.set(step.x + m.bones[b].at[0] - from[0], step.y + m.bones[b].at[1] - from[1], step.z + m.bones[b].at[2] - from[2]).applyQuaternion(turn));
      turn.multiply(spin.fromArray(pose.rot, b * 4));
    }
    return at.y;
  });
}

/** Per clip: how far the root goes from where it stands (as it is carried in that phase, or as it was modelled: a flyer that also walks has both), and from its lowest to its highest, in the body's heights. */
function strays(m: CreatureModel): Map<string, { far: number; sway: number }> {
  const chain = rootChain(m);
  const rest = m.bones[chain[chain.length - 1]].at[1];
  const carried = (stage: number): number => heights(m, chain, m.clips.get(`stagger@${stage}`) ?? m.clips.get('stagger')!)[0];
  return new Map([...m.clips.values()].map((clip) => {
    const ys = heights(m, chain, clip);
    const [low, high] = [Math.min(...ys), Math.max(...ys)];
    const from = (y: number): number => Math.max(high - y, y - low) / m.height;
    return [clip.name, { far: Math.min(from(carried(clipStage(clip.name))), from(rest)), sway: (high - low) / m.height }];
  }));
}

describe('a body stays where it stands', () => {
  it.each(assets)("no clip carries %s's root far from its height, but its named leaps, flights and risings", (asset) => {
    const m = read(asset);
    const named = LEAVES[asset] ?? {};
    const found = [...strays(m)].filter(([name]) => clipBase(name) !== 'death');
    const far = found.filter(([name, s]) => s.far > FAR && !named[name]).map(([name, s]) => `${name}: ${(s.far * m.height).toFixed(2)} m`);
    const sways = found.filter(([name, s]) => m.clips.get(name)!.loop && s.sway > SWAY && BOUNDS[asset] !== name).map(([name, s]) => `${name}: ${(s.sway * m.height).toFixed(2)} m`);
    expect(far, `carried off its height (${m.height} m tall)`).toEqual([]);
    expect(sways, `up and down in a loop (${m.height} m tall)`).toEqual([]);
  });

  it('names no exception that is not one', () => {
    const unneeded: string[] = [];
    for (const asset of new Set([...Object.keys(LEAVES), ...Object.keys(BOUNDS)])) {
      const found = strays(read(asset));
      for (const name of Object.keys(LEAVES[asset] ?? {})) if (!((found.get(name)?.far ?? 0) > FAR)) unneeded.push(`${asset} ${name}`);
      if (BOUNDS[asset] && !((found.get(BOUNDS[asset])?.sway ?? 0) > SWAY)) unneeded.push(`${asset} ${BOUNDS[asset]}`);
    }
    expect(unneeded).toEqual([]);
  });

  it('the Children of Yig lie on the ground in every clip, their death with them, and no part of them under it', () => {
    const m = read('child_of_yig');
    const [lod, pose, scratch, bones, out] = [m.lods[0], createPose(m.bones.length), createScratch(m.bones.length), new Float32Array(m.bones.length * 12), { x: 0, y: 0, z: 0 }];
    const off: string[] = [];
    for (const clip of m.clips.values()) {
      let [under, over] = [0, 0];
      for (let f = 0; f <= clip.frames; f++) {
        sampleClip(clip, f, pose);
        boneMatrices(m, pose, { x: 0, y: 0, z: 0, yaw: 0, scale: 1 }, scratch, bones, 0);
        let low = Infinity;
        for (let v = 0; v < lod.verts; v++) {
          let y = 0;
          for (let k = v * 4; k < v * 4 + 4; k++) {
            if (!lod.weights[k]) continue;
            pointOn(bones, 0, lod.bones[k], [lod.pos[v * 3], lod.pos[v * 3 + 1], lod.pos[v * 3 + 2]], out);
            y += out.y * lod.weights[k] / 255;
          }
          low = Math.min(low, y);
        }
        [under, over] = [Math.min(under, low), Math.max(over, low)];
      }
      if (under < -0.015) off.push(`${clip.name}: ${(-under * 100).toFixed(1)} cm under`); // (a snake is 4 cm thick: a third of it may bed in the ground)
      if (over > 0.01) off.push(`${clip.name}: ${(over * 100).toFixed(1)} cm over`);
    }
    expect(off).toEqual([]);
  });
});
