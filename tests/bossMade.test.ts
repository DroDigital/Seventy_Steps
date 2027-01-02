/**
 * What a struck body does when it is not made like a man (docs/BOSS_MOTION.md; 2026-12-28, the author: "make every boss react physically
 * and anatomically in their own fitting correct best way and on different body parts differently"): what is one thing stays one, wood does
 * not bend, a leaf keeps to its hinge, cloth is thrown and what it hangs on is not; one that is driven goes the way it was driven, from
 * wherever that came; its mouths, its eyes and its boils answer too; and what lies in its skin goes with that.
 */

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { motionOf } from '../src/data/motion/bossMotion';
import type { Motion, MotionStroke } from '../src/data/motion/motionTypes';
import { bentLess } from '../src/render/models/modelBend';
import { parseModel, type CreatureModel } from '../src/render/models/modelFormat';
import { livingChains } from '../src/render/models/modelLiving';
import { boneMatrices, createScratch } from '../src/render/models/modelPose';
import { tidied } from '../src/render/models/skinStray';
import { ADVERSARIES, blowOn, living, type Living, type Tick } from './lifeRig';
import { modelOf } from './modelRig';

const BODIES = [...ADVERSARIES, 'curwen_pit_thing'].sort();
const BEFORE = 30; // ticks it stands before it is struck
const DEG = Math.PI / 180;
type Way = readonly [left: number, ahead: number]; // from the body to who strikes it
const FROM: Readonly<Record<string, Way>> = { front: [0, 1], back: [0, -1], left: [1, 0], right: [-1, 0] };

/** A body as it is drawn tick by tick, and what its shapes are and how large each bone is. */
interface Drawn extends Tick { morph: Float32Array; scl: Float32Array }

const boneOf = (model: CreatureModel, name: string): number => model.bones.findIndex((b) => b.name === name);
const morphOf = (model: CreatureModel, name: string): number => (model.meta.morphs as { name: string }[]).findIndex((m) => m.name === name);

/** `ticks` of it, with its shapes and its sizes. */
function drawn(l: Living, ticks: number): Drawn[] {
  const { player } = l;
  const { update } = player;
  const more: Pick<Drawn, 'morph' | 'scl'>[] = [];
  player.update = (told) => {
    const pose = update.call(player, told);
    more.push({ morph: pose.morph.slice(), scl: pose.scl.slice() });
    return pose;
  };
  const out = l.play(ticks).map((t, k) => ({ ...t, ...more[k] }));
  player.update = update;
  return out;
}

/** What it does struck on the bone of the name `on`, or in the middle of that (null: not struck, though its clip of that plays), and the way that drove it. */
function struck(id: string, on: string | null, from: keyof typeof FROM, ticks: number, heavy = false, amid = false): { l: Living; ticks: Drawn[]; way: readonly number[] } {
  const l = living(id);
  const stood = l.play(BEFORE);
  const last = stood[BEFORE - 1];
  const bone = on === null ? 0 : boneOf(l.model, on);
  const blow = blowOn(l, last, bone, FROM[from], heavy);
  if (amid) {
    const [, ax, ay, az, bx, by, bz] = l.model.parts.flatMap((p) => p.capsules).find((c) => c[0] === bone)!;
    const at = l.model.bones[bone].at;
    const off = points(last, bone, [(ax + bx) / 2 - at[0], (ay + by) / 2 - at[1], (az + bz) / 2 - at[2]]);
    Object.assign(blow, { at: blow.at.map((v, c) => v + off[c]) });
  }
  l.player.hurt(from as 'front', 1 + BEFORE / 60);
  if (on !== null) l.player.wound!(blow);
  return { l, ticks: drawn(l, ticks), way: blow.way };
}

/** The way (x, y, z) of bone `b` points in, as the body faces. */
function points({ q }: Tick, b: number, [x, y, z]: readonly [number, number, number]): [number, number, number] {
  const [qx, qy, qz, qw] = q.subarray(b * 4, b * 4 + 4);
  const [cx, cy, cz] = [qy * z - qz * y, qz * x - qx * z, qx * y - qy * x];
  return [x + 2 * (qw * cx + qy * cz - qz * cy), y + 2 * (qw * cy + qz * cx - qx * cz), z + 2 * (qw * cz + qx * cy - qy * cx)];
}

/** Degrees between two directions. */
const between = (a: readonly number[], b: readonly number[]): number => Math.acos(Math.min(1, a.reduce((sum, v, c) => sum + v * b[c], 0))) / DEG;

/** How far bone `b` is turned from bone `a`, whatever either is at rest: degrees. */
function turnedFrom({ q }: Tick, a: number, b: number): number {
  const dot = [0, 1, 2, 3].reduce((sum, c) => sum + q[a * 4 + c] * q[b * 4 + c], 0);
  return (2 * Math.acos(Math.min(1, Math.abs(dot)))) / DEG;
}

describe('what a body is made of', () => {
  it.each(BODIES)('is named in the data of %s as its model has it', (id) => {
    const model = modelOf(id);
    const motion = motionOf(id)!;
    const { together = [], rigid, hinges = [], rides, apart, sits = [] } = motion.rig ?? {};
    const manners = [motion, ...(motion.later ?? [])];
    const names = [...together, rigid, rides, apart, ...sits.map((seat) => seat.bones), ...(motion.skin ?? []).flatMap(({ of, not }) => [of, not]), ...hinges.map((h) => h.bones), ...(motion.bends ?? []).map((b) => b.bones), ...manners.flatMap((m) => m.hurt?.shrinks ?? []).map((s) => s.bones)];
    expect(names.filter((r) => r && !model.bones.some((b) => r.test(b.name))).map(String)).toEqual([]);
    const strokes: MotionStroke[] = [...manners.flatMap((m) => m.hurt?.own ?? []), ...(motion.habits ?? []), ...Object.values(motion.adds ?? {}).flat()].flatMap((a) => [...a.does]);
    const shapes = ((model.meta.morphs ?? []) as { name: string }[]).map((m) => m.name);
    expect(strokes.flatMap((s) => Object.keys(s.morph ?? {})).filter((m) => !shapes.includes(m))).toEqual([]);
    const parts = [...model.parts.map((p) => p.name), 'trunk', 'arm', 'leg', 'limb', 'tail', 'wing', 'mass'];
    expect(manners.flatMap((m) => m.hurt?.light ?? []).filter(({ at }) => !parts.some((p) => at.test(p))).map(({ at }) => String(at))).toEqual([]);
  });

  it.each(['hoof', 'horns', 'handL', 'handR'])('leaves the %s of the Unnamable on the stalk it stands on', (shape) => {
    for (const on of [shape, `${shape}Root`]) for (const from of ['front', 'back', 'left']) {
      const { l, ticks } = struck('the_unnamable', on, from, 60, true);
      const [a, b] = [boneOf(l.model, shape), boneOf(l.model, `${shape}Root`)];
      const off = (t: Tick): number => Math.hypot(...[0, 1, 2].map((c) => t.p[a * 3 + c] - t.p[b * 3 + c]));
      const well = struck('the_unnamable', null, from, 60).ticks;
      expect(Math.max(...ticks.map((t) => turnedFrom(t, a, b))), `${on} ${from}`).toBeLessThan(Math.max(...well.map((t) => turnedFrom(t, a, b))) + 1);
      expect(Math.max(...ticks.map(off)) / l.model.height, `${on} ${from}`).toBeLessThan(Math.max(...well.map(off)) / l.model.height + 0.01);
    }
  });

  it.each(['chairBack', 'chairWingL', 'chairWingR', 'chairArmL'])('bends no wood, struck on the %s, and rocks the chair', (on) => {
    for (const from of ['front', 'left', 'right']) {
      const { l, ticks } = struck('whisperer', on, from, 60, true);
      const [root, wood] = [boneOf(l.model, 'root'), boneOf(l.model, on)];
      expect(Math.max(...ticks.map((t) => turnedFrom(t, root, wood))), from).toBeLessThan(0.5);
      const well = struck('whisperer', null, from, 60).ticks;
      expect(Math.max(...ticks.map((t, k) => between(points(t, root, [0, 1, 0]), points(well[k], root, [0, 1, 0])))), from).toBeGreaterThan(1.5);
    }
  });

  it('leaves the table standing that is beside the chair of the whisperer', () => {
    for (const from of ['front', 'left', 'back']) {
      const { l, ticks } = struck('whisperer', 'chairBack', from, 60, true);
      const well = struck('whisperer', null, from, 60).ticks;
      const table = boneOf(l.model, 'table');
      const goes = ticks.map((t, k) => Math.hypot(...[0, 1, 2].map((c) => t.p[table * 3 + c] - well[k].p[table * 3 + c])));
      expect(Math.max(...goes), from).toBeLessThan(0.002);
      expect(Math.max(...ticks.map((t, k) => between(points(t, table, [0, 1, 0]), points(well[k], table, [0, 1, 0])))), from).toBeLessThan(0.2);
    }
  });

  it('hangs no point of the gown of the whisperer on the end of its scarf', () => {
    const file = readFileSync('public/creatures/models/whisperer.s7m');
    const read = (): CreatureModel => parseModel(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer);
    /** How many points hang on the scarf that are further from it than a quarter of how tall it is. */
    const strays = (model: CreatureModel): number => {
      const scarf = model.bones.flatMap((b, i) => (/^scarf/.test(b.name) ? [i] : []));
      const { pos, bones, weights, verts } = model.lods[0];
      let far = 0;
      for (let v = 0; v < verts; v++) {
        if (![0, 1, 2, 3].some((k) => weights[v * 4 + k] > 5 && scarf.includes(bones[v * 4 + k]))) continue;
        if (scarf.every((b) => Math.hypot(...[0, 1, 2].map((c) => pos[v * 3 + c] - model.bones[b].at[c])) > 0.25 * model.height)) far++;
      }
      return far;
    };
    expect(strays(read())).toBeGreaterThan(4);
    const mended = tidied(read());
    expect(strays(mended)).toBe(0);
    const { verts, weights } = mended.lods[0];
    for (let v = 0; v < verts; v++) if (weights[v * 4] + weights[v * 4 + 1] + weights[v * 4 + 2] + weights[v * 4 + 3] !== 255) throw new Error(`point ${v} hangs by more or less than all of it`);
  });

  it.each([['caseL', 'left'], ['caseL', 'front'], ['caseR', 'front'], ['caseR', 'back'], ['shut', 'right']])('swings the %s of the window on its hinge, struck from the %s', (on, from) => {
    const { l, ticks } = struck('zann_window_thing', on, from, 120, true, true);
    const well = struck('zann_window_thing', null, from, 120).ticks;
    const leaf = boneOf(l.model, on);
    const bears = l.model.bones[leaf].parent;
    const { within } = l.motion.rig!.hinges!.find((h) => h.bones.test(on))!;
    const round = (t: Tick): number => { // how far it is round its hinge, degrees: against what bears it, from how it is at rest
      const [x, , z] = points(t, leaf, [0, 0, 1]);
      const [a, b] = [points(t, bears, [1, 0, 0]), points(t, bears, [0, 0, 1])];
      return Math.atan2(x * a[0] + z * a[2], x * b[0] + z * b[2]) / DEG;
    };
    expect(Math.max(...ticks.map((t) => between(points(t, leaf, [0, 1, 0]), points(t, bears, [0, 1, 0]))))).toBeLessThan(0.5);
    const goes = ticks.map((t, k) => ((round(t) - round(well[k]) + 540) % 360) - 180);
    expect(Math.max(...goes.map(Math.abs))).toBeGreaterThan(25); // (it is flung round...
    expect(Math.min(...ticks.map(round))).toBeGreaterThan(within[0] - 4); // ...as far as it goes)
    expect(Math.max(...ticks.map(round))).toBeLessThan(within[1] + 4);
  });

  it('throws a curtain, and hardly stirs the wood it hangs from', () => {
    const rocks = (on: string): number => {
      const { l, ticks } = struck('zann_window_thing', on, 'front', 40);
      const well = living('zann_window_thing').play(BEFORE + 40).slice(BEFORE); // (nobody near it)
      const frame = boneOf(l.model, 'gable') * 3;
      return Math.max(...ticks.map((t, k) => Math.hypot(...[0, 1, 2].map((c) => t.p[frame + c] - well[k].p[frame + c]))));
    };
    const beam = rocks('gable');
    for (const cloth of ['curLa3', 'curRb3']) expect(rocks(cloth), cloth).toBeLessThan(0.35 * beam);
  });
});

describe('a blow', () => {
  it.each(['flying_polyp', 'flying_polyp_boss'])('drives %s the way it went, on whichever limb and from wherever it came', (id) => {
    for (const from of Object.keys(FROM)) for (const on of ['podL1_1', 'podR1_1']) {
      const { l, ticks, way } = struck(id, on, from, 45);
      const well = struck(id, null, from, 45).ticks;
      const top = l.rig.trunk[l.rig.trunk.length - 1] * 3;
      const gone = Math.max(...ticks.map((t, k) => way[0] * (t.p[top] - well[k].p[top]) + way[2] * (t.p[top + 2] - well[k].p[top + 2]))) / l.model.height;
      expect(gone, `${on} from the ${from}`).toBeGreaterThan(0.15);
    }
  });

  it.each(['flying_polyp', 'flying_polyp_boss'])('brings %s down over the limb that was cut, wherever round it that hangs', (id) => {
    const { model, rig } = living(id);
    const [foot, top] = [boneOf(model, 'base') * 3, rig.trunk[rig.trunk.length - 1] * 3];
    const leans = (t: Tick, c: number): number => t.p[top + c] - t.p[foot + c];
    for (const on of ['podL0_1', 'podL3_1', 'podR0_1']) {
      const [x, , z] = model.bones[boneOf(model, on)].at;
      const goes = (from: string): number => { // how far its top goes out over that side, summed over all of it
        const [cut, well] = [struck(id, on, from, 80).ticks, struck(id, null, from, 80).ticks];
        return cut.reduce((sum, t, k) => sum + (x * (leans(t, 0) - leans(well[k], 0)) + z * (leans(t, 2) - leans(well[k], 2))) / Math.hypot(x, z), 0) / 80 / model.height;
      };
      expect(['front', 'back', 'left', 'right'].reduce((sum, from) => sum + goes(from), 0) / 4, on).toBeGreaterThan(0.02);
    }
  });

  it('makes a shoggoth gape that is struck in the maw, and puts out the eyes of it that is struck in the eyes', () => {
    const { l, ticks } = struck('shoggoth', 'mawBase', 'front', 90);
    const maw = morphOf(l.model, 'maw');
    expect(Math.max(...ticks.map((t) => t.morph[maw]))).toBeGreaterThan(0.75);
    const eyes = l.model.bones.flatMap((b, i) => (/^eye\d+$/.test(b.name) ? [i] : []));
    const wide = (all: readonly Drawn[], k: number): number => eyes.reduce((sum, e) => sum + all[k].scl[e * 3], 0);
    const [cut, well] = [struck('shoggoth', 'eye3', 'front', 240).ticks, struck('shoggoth', null, 'front', 240).ticks];
    expect(Math.min(...cut.slice(0, 120).map((_, k) => wide(cut, k) / wide(well, k)))).toBeLessThan(0.3);
    expect(wide(cut, 239) / wide(well, 239)).toBeCloseTo(1, 2); // (and they form again)
  });

  it('screws up the burning eye of the haunter', () => {
    const { l, ticks } = struck('haunter_of_the_dark', 'hood', 'front', 90);
    const eye = boneOf(l.model, 'eyeB') * 3 + 1;
    expect(Math.min(...ticks.map((t) => t.scl[eye]))).toBeLessThan(0.45);
    expect(ticks[89].scl[eye]).toBeGreaterThan(0.9);
  });

  it.each(BODIES.filter((id) => says(motionOf(id)!, (s) => !!s.morph || !!s.size)))('draws no shape of %s further than it goes, nor any bone of it to nothing', (id) => {
    const model = modelOf(id);
    const named = new Set<number>();
    says(motionOf(id)!, ({ morph = {} }) => {
      Object.keys(morph).forEach((m) => named.add(morphOf(model, m)));
      return false;
    });
    for (const part of model.parts.filter((p) => p.capsules.length)) {
      const on = model.bones[part.capsules[0][0]].name;
      const { ticks } = struck(id, on, 'front', 90, true);
      const well = struck(id, null, 'front', 90).ticks;
      ticks.forEach((t, k) => {
        for (const m of named) if (t.morph[m] < -0.1 || t.morph[m] > 1.1) throw new Error(`${on}@${k}: its shape ${m} is ${t.morph[m]}, and ${well[k].morph[m]} unstruck`); // (its clips go so much past it themselves)
        t.scl.forEach((v, c) => {
          if (!(v > 0) && well[k].scl[c] > 0) throw new Error(`${on}@${k}: ${model.bones[Math.floor(c / 3)].name} is drawn ${v} large`);
        });
      });
    }
  });

  it.each([['shoggoth', 'core'], ['shoggoth_boss', 'core']])('drives the mass of a %s over its foot, and that clings to the floor', (id, on) => {
    const { l: { model }, ticks } = struck(id, on, 'front', 30, true);
    const still = struck(id, null, 'front', 30).ticks;
    const off = (name: string): number => { // how much further back than unstruck, at the furthest, of its height
      const b = boneOf(model, name) * 3;
      return Math.max(...ticks.map((t, k) => Math.hypot(t.p[b] - still[k].p[b], t.p[b + 2] - still[k].p[b + 2]))) / model.height;
    };
    const foot = Math.max(...['skirtF', 'skirtL', 'skirtR'].map(off));
    expect(off(on)).toBeGreaterThan(0.1);
    expect(foot).toBeLessThan(0.3 * off(on));
  });

  it('starts a feeler of a shoggoth out of its side that was a bud there, and lets it sink in again', () => {
    const { l, ticks } = struck('shoggoth', 'podL1_1', 'left', 300);
    const well = struck('shoggoth', null, 'left', 300).ticks;
    const far = (t: Tick): number => Math.hypot(...[0, 1, 2].map((c) => t.p[boneOf(l.model, 'podL1_4') * 3 + c] - t.p[boneOf(l.model, 'podL1_0') * 3 + c])) / l.model.height;
    expect(far(well[0])).toBeLessThan(0.05);
    expect(Math.max(...ticks.map(far))).toBeGreaterThan(0.2);
    expect(far(ticks[299])).toBeLessThan(0.05);
  });
});

describe('an eye in a mass of jelly', () => {
  it('and a horn, a hoof and a hand too stand in the skin of the Unnamable, and not over it', () => {
    const { model } = living('the_unnamable');
    const { pos, bones, weights, verts } = model.lods[0];
    const [bare, well] = [living('the_unnamable', false), living('the_unnamable')];
    bare.play(BEFORE);
    well.play(BEFORE);
    const [made, now] = [drawn(bare, 1)[0], drawn(well, 1)[0]];
    const shape = model.bones.map((b) => /^(horns|hoof|hand[LR])/.test(b.name));
    const at = (t: Drawn, v: number): number[] => {
      const out = [0, 0, 0];
      for (let k = v * 4; k < v * 4 + 4; k++) {
        const b = bones[k];
        if (!weights[k]) continue;
        const rest = [0, 1, 2].map((c) => (pos[v * 3 + c] - model.bones[b].at[c]) * t.scl[b * 3 + c]) as [number, number, number];
        points(t, b, rest).forEach((x, c) => (out[c] += (weights[k] / 255) * (x + t.p[b * 3 + c])));
      }
      return out;
    };
    const holds = (v: number, which: (b: number) => boolean): number => [0, 1, 2, 3].reduce((sum, k) => sum + (which(bones[v * 4 + k]) ? weights[v * 4 + k] : 0), 0);
    const skin = Array.from({ length: verts }, (_, v) => v).filter((v) => holds(v, (b) => shape[b]) < 5);
    for (const which of ['hoof', 'handL', 'handR']) {
      const its = Array.from({ length: verts }, (_, v) => v).filter((v) => holds(v, (b) => model.bones[b].name.startsWith(which)) > 127);
      const clear = (t: Drawn): number => {
        const [bulk, own] = [skin.map((v) => at(t, v)), its.map((v) => at(t, v))];
        return Math.min(...own.map((a) => bulk.reduce((least, b) => Math.min(least, Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])), Infinity))) / model.height;
      };
      expect(clear(now), which).toBeLessThan(0.6 * clear(made));
    }
  });

  it.each([['shoggoth', 'core'], ['shoggoth', 'eye3'], ['shoggoth_boss', 'crown'], ['the_unnamable', 'foreL']])('stays in the skin of %s, struck on the %s', (id, on) => {
    const { model, motion } = living(id);
    const other = model.bones.map((b) => !!motion.rig?.sits?.some((seat) => seat.bones.test(b.name))); // (a horn that stands beside an eye is not the skin that is in: it has been set down into it itself)
    const lod = model.lods[0];
    const eyes = model.bones.flatMap((b, i) => (/^eye\d+$/.test(b.name) ? [i] : []));
    const its = (v: number): number[] => [0, 1, 2, 3].filter((k) => lod.weights[v * 4 + k] && eyes.includes(lod.bones[v * 4 + k]));
    const [skin, rims] = [[] as number[], eyes.map(() => [] as number[])];
    for (let v = 0; v < lod.verts; v++) {
      const holds = its(v);
      if (!holds.length && ![0, 1, 2, 3].some((k) => lod.weights[v * 4 + k] > 5 && other[lod.bones[v * 4 + k]])) skin.push(v);
      if (holds.length && lod.weights[v * 4 + holds[0]] > 127) rims[eyes.indexOf(lod.bones[v * 4 + holds[0]])].push(v);
    }
    const off = (a: number, b: number): number => Math.hypot(...[0, 1, 2].map((c) => lod.pos[a * 3 + c] - lod.pos[b * 3 + c]));
    // where the rim of each lies in the skin: the six points of it that are nearest to that, and those they are nearest to
    const pairs = rims.map((rim) => rim.map((v) => skin.reduce(([least, , at], u) => (off(v, u) < least ? [off(v, u), v, u] : [least, v, at]), [Infinity, v, 0])).sort((a, b) => a[0] - b[0]).slice(0, 6));
    const drawnAt = (t: Drawn, v: number): number[] => {
      const at = [0, 0, 0];
      for (let k = v * 4; k < v * 4 + 4; k++) {
        const b = lod.bones[k];
        if (!lod.weights[k]) continue;
        const rest = [0, 1, 2].map((c) => (lod.pos[v * 3 + c] - model.bones[b].at[c]) * t.scl[b * 3 + c]) as [number, number, number];
        points(t, b, rest).forEach((x, c) => (at[c] += (lod.weights[k] / 255) * (x + t.p[b * 3 + c])));
      }
      return at;
    };
    /** How far the rim of each is from there, as it is drawn. */
    const gaps = (t: Drawn): number[] => pairs.map((all) => {
      const mid = [0, 0, 0];
      for (const [, v, u] of all) {
        const [a, b] = [drawnAt(t, v), drawnAt(t, u)];
        for (const c of [0, 1, 2]) mid[c] += (a[c] - b[c]) / all.length;
      }
      return Math.hypot(...mid) / model.height;
    });
    for (const from of ['front', 'left']) {
      const cut = struck(id, on, from, 100, true).ticks;
      // (against the body with no life laid on it: there its clip has them where they are to be)
      const bare = living(id, false);
      bare.play(BEFORE);
      const rest = gaps(drawn(bare, 1)[0]);
      const most = Math.max(...cut.filter((_, k) => k % 4 === 0).flatMap((t) => gaps(t).map((g, i) => g - rest[i])));
      expect(most, from).toBeLessThan(0.05); // (hung as they are from one lobe, they are left hanging before it by 0.08 to 0.2)
    }
  });
});

describe('what hangs in a chain', () => {
  it('is bent as it would be while that is little, and less and less more as it is much', () => {
    const none = [0, 0, 0, 1] as const;
    const at = (deg: number): number => {
      const [x, , , w] = bentLess([Math.sin((deg * DEG) / 2), 0, 0, Math.cos((deg * DEG) / 2)], none, none, 30 * DEG);
      return (2 * Math.atan2(x, w)) / DEG;
    };
    expect(at(10)).toBeCloseTo(10, 5);
    const goes = [12, 18, 24, 30, 45, 60, 90, 150].map(at);
    goes.forEach((g, k) => expect(g).toBeGreaterThan(k ? goes[k - 1] : 10));
    expect(goes[7]).toBeLessThan(30.01);
  });

  it('is no whip at the end of the long arm in the pit', () => {
    const l = living('curwen_pit_thing');
    const { model } = l;
    const [d, e] = [boneOf(model, 'longD'), boneOf(model, 'longE')];
    const chains = livingChains(model, 0.3);
    const scratch = createScratch(model.bones.length);
    const mats = new Float32Array(model.bones.length * 12);
    const { player } = l;
    const { update } = player;
    let [most, time] = [0, 1];
    player.update = (told) => {
      const pose = update.call(player, told);
      time += 1 / 60;
      boneMatrices(model, pose, { x: 0, y: 0, z: 0, yaw: 0, scale: 1 }, scratch, mats, 0, chains, 1 / 60, time);
      for (const b of [d, e]) {
        const [px, py, pz, pw] = scratch.wq.subarray(model.bones[b].parent * 4, model.bones[b].parent * 4 + 4);
        const [x, y, z, w] = pose.rot.subarray(b * 4, b * 4 + 4);
        const had = [pw * x + px * w + py * z - pz * y, pw * y - px * z + py * w + pz * x, pw * z + px * y - py * x + pz * w, pw * w - px * x - py * y - pz * z];
        most = Math.max(most, (2 * Math.acos(Math.min(1, Math.abs(had.reduce((sum, v, c) => sum + v * scratch.wq[b * 4 + c], 0))))) / DEG);
      }
      return pose;
    };
    const stood = l.play(BEFORE);
    player.wound!(blowOn(l, stood[BEFORE - 1], boneOf(model, 'hulk'), FROM.front, true));
    l.play(90);
    expect(most).toBeGreaterThan(8);
    expect(most).toBeLessThan(l.motion.bends![0].most + 0.1);
  });
});

/** Whether any stroke of its answers, its habits or its additions is so. */
function says(motion: Motion, so: (s: MotionStroke) => boolean): boolean {
  return [...[motion, ...(motion.later ?? [])].flatMap((m) => m.hurt?.own ?? []), ...(motion.habits ?? []), ...Object.values(motion.adds ?? {}).flat()].some((a) => a.does.some(so));
}
