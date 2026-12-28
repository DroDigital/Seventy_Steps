/**
 * A model struck and cut (docs/CREATURE_MODELS.md §11; render/models/modelParts.ts, modelGore.ts): its parts hang from one another
 * by joints, a blow's path finds the part it meets, a wound is kept where the rest pose has that spot, and a blade's killing cut
 * takes that part with all that hangs from it, as a piece that is the same mesh with everything else drawn at the joint.
 */

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { Game } from '../src/systems/components';
import { GORE_SETTING } from '../src/render/blood';
import { deathOf } from '../src/data/bossDeaths';
import { CREEPS, goreOf } from '../src/data/gore';
import { SKIN_BONE, SKIN_HEADER, SKIN_PARTS, SKIN_WOUNDS } from '../src/render/shaders/skin';
import type { Blow } from '../src/render/models/modelBlows';
import { parseModel, type CreatureModel } from '../src/render/models/modelFormat';
import { MODEL_GORE, createModelGore } from '../src/render/models/modelGore';
import { LIMP } from '../src/render/models/modelLimp';
import { isForm } from '../src/render/models/formRibbons';
import { swarmOf } from '../src/render/models/modelSwarm';
import { OWN_ASSET, assetOwner } from '../src/data/modelAssets';
import { partJoints, partNear, restOf } from '../src/render/models/modelParts';
import { boneMatrices, createPose, createScratch, pointOn, sampleClip, sizeOf, skinTexels, swells } from '../src/render/models/modelPose';
import { startMove } from '../src/systems/actions';
import { range } from './gunHelpers';
import { press, steps } from './helpers';

const DIR = join(__dirname, '..', 'public', 'creatures', 'models');
const models = new Map<string, CreatureModel>(readdirSync(DIR).filter((f) => f.endsWith('.s7m')).map((f) => {
  const b = readFileSync(join(DIR, f));
  return [f.slice(0, -4), parseModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer)] as const;
}).filter(([, m]) => !isForm(m))); // (a form is never cut: steel parts its veils, render/models/formViews.ts, tests/formViews.test.ts)
// a swarm's members are not cut, thrown or wounded as one body is: modelSwarm.ts throws and kills them (tests/modelSwarm.test.ts)
const bodies = new Map([...models].filter(([, m]) => !swarmOf(m)));
// a horror that dies its own death is parted by a blade only where its tale lets it (`gore` in data/bossDeaths*.ts): no other has a part a killing cut may take
// (nor has one with no such death whose gore is none, data/gore.ts: Nodens, who sinks with his shell, 2026-12-24)
// (a form's own file, `<id>_eldritch` or `<id>_boss`, dies its form's death and bleeds its creature's gore: data/modelAssets.ts)
const cuttable = new Map([...bodies].filter(([id]) => { const form = OWN_ASSET.exec(id)?.[2]; const own = deathOf(form === 'boss' ? `${assetOwner(id)}#boss` : assetOwner(id)); return own ? !!own.gore : goreOf(assetOwner(id))[0] !== 'none'; }));
// a body whose gore is none (data/gore.ts: the Black Man, as Nyarlathotep, whom the tale makes him) is neither thrown nor marked by a blow, as every body is with gore off
const struck = new Map([...bodies].filter(([id]) => goreOf(assetOwner(id))[0] !== 'none'));
const fakeGame = { events: { on: () => () => undefined }, ecs: { c: {} }, world: { ground: () => 0 }, player: { id: 0 } } as unknown as Game;

/** The part of this name, else the part that holds the bone of this name (the Whisperer's thing, which rides its head and chest), else −1. */
const partFor = (m: CreatureModel, name: string): number => {
  const named = m.parts.findIndex((p) => p.name === name);
  const bone = m.bones.findIndex((b) => b.name === name);
  return named >= 0 ? named : m.parts.findIndex((p) => p.bones.includes(bone));
};

describe('a model as a body that is struck and cut', () => {
  it('its parts hang from one another by joints, and what may be severed is a part with a joint to be severed at', () => {
    for (const [id, m] of models) {
      const joints = partJoints(m);
      expect(joints.length, id).toBeLessThanOrEqual(SKIN_PARTS.most);
      expect(joints.filter((j) => j.parent < 0).length, `${id} has one root`).toBe(1);
      joints.forEach((j, p) => {
        expect(j.below[0]).toBe(p);
        for (const q of j.below.slice(1)) { let up = joints[q].parent; while (up >= 0 && up !== p) up = joints[up].parent; expect(up, `${id}: ${joints[q].name} hangs from ${j.name}`).toBe(p); }
        if (j.sever) expect(j.parent, `${id}: ${j.name} is severed from something`).toBeGreaterThanOrEqual(0);
      });
      for (const name of Object.keys(m.sever)) expect(m.parts.some((p) => p.name === name), `${id} severs ${name}`).toBe(true);
      if (bodies.has(id)) expect(Object.values(m.sever).includes('kill'), `${id} has something a killing cut may take, if its death lets a blade part it`).toBe(cuttable.has(id));
      for (const lod of m.lods) expect(lod.part.reduce((most, part) => Math.max(most, part), 0), `${id}: every vertex is of a part it has`).toBeLessThan(m.parts.length); // (asked once: the vertices are millions)
    }
  });

  // 2026-12-28: a body dressed in its generator's own picture is cut anew along that picture's islands, and each new corner must be of the part its neighbours there are of:
  // where they were not, what was cut away took its triangles with it, and the stump was a hole one looked through (docs/CREATURE_MODELS.md §6)
  it('what is cut away leaves a closed stump: corners that meet in one place go with it, or stay, together, at every level', () => {
    for (const [id, m] of bodies) {
      const cuts = partJoints(m).flatMap((j) => (j.sever ? [new Set(j.below)] : []));
      if (!cuts.length) continue;
      const side = m.parts.map((_, p) => cuts.reduce((bits, cut, i) => (cut.has(p) ? bits + 2 ** i : bits), 0)); // which of the cuts would take each part
      m.lods.forEach((lod, level) => {
        const [low, high] = [[0, 1, 2], [0, 1, 2]].map((axes, end) => axes.map((a) => { let v = lod.pos[a]; for (let i = a; i < lod.pos.length; i += 3) v = end ? Math.max(v, lod.pos[i]) : Math.min(v, lod.pos[i]); return v; }));
        const cell = high.map((v, a) => (2 ** 17 - 1) / Math.max(1e-6, v - low[a])); // (finer than the file's own two bytes to a place)
        const met = new Map<number, number>();
        let torn = 0;
        for (let v = 0; v < lod.verts; v++) {
          const [x, y, z] = [0, 1, 2].map((a) => Math.round((lod.pos[v * 3 + a] - low[a]) * cell[a]));
          const place = (x * 2 ** 17 + y) * 2 ** 17 + z;
          const with_ = side[lod.part[v]];
          const first = met.get(place);
          if (first === undefined) met.set(place, with_);
          else if (first !== with_) torn++;
        }
        expect(torn / met.size, `${id}, level ${level}: ${torn} corners on the wrong side of a cut`).toBeLessThan(0.002);
      });
    }
  });

  it('a point at a part is found at that part, and a spot of the posed body is the same spot of the rest pose', () => {
    for (const [id, m] of models) {
      const n = m.bones.length;
      const [mats, pose, at, back] = [new Float32Array(n * 12), createPose(n), { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }];
      sampleClip(m.clips.get('death')!, 30, pose);
      boneMatrices(m, pose, { x: 12, y: 3, z: -40, yaw: 1.1, scale: 1.2 }, createScratch(n), mats, 0);
      m.parts.forEach((p, i) => {
        for (const c of p.capsules) {
          if (sizeOf(mats, 0, c[0]) < 1e-3) continue; // (gone out by then: one of Yog-Sothoth's globes, of which nothing is left to be found)
          const mid: [number, number, number] = [(c[1] + c[4]) / 2, (c[2] + c[5]) / 2, (c[3] + c[6]) / 2];
          pointOn(mats, 0, c[0], mid, at);
          const hit = partNear(m, mats, 1.2, at.x, at.y, at.z, (q) => q === i)!;
          expect(hit.gap, `${id} ${p.name}`).toBeLessThan(0);
          restOf(mats, c[0], at.x, at.y, at.z, back);
          expect(Math.hypot(back.x - mid[0], back.y - mid[1], back.z - mid[2]), `${id} ${p.name}`).toBeLessThan(1e-3);
        }
      });
    }
  });

  it('however rarely it is drawn, a thrown part goes no further and comes back (2026-12-22: under thirteen draws a second its spring grew without end, and a body struck in its trunk was spun over)', () => {
    const [id, m] = [...struck][0];
    const gore = createModelGore(fakeGame, undefined, () => true);
    const pose = createPose(m.bones.length);
    const thrown = (draws: number): { most: number; left: number } => {
      const body = gore.body(draws, m);
      body.kick = { bone: 0, ax: 1, ay: 0, az: 0, angle: 0, speed: MODEL_GORE.kick[1] };
      let most = 0;
      for (let f = 0; f < 1.5 * draws; f++) {
        gore.flinch(body, m, pose, 0, 1 / draws);
        most = Math.max(most, Math.abs(body.kick.angle));
      }
      return { most, left: Math.abs(body.kick.angle) };
    };
    const asDrawn = thrown(60).most;
    for (const draws of [30, 20, 12, 10]) { // (a tenth of a second is the longest step a view takes: render/models/modelViews.ts)
      const { most, left } = thrown(draws);
      expect(most, `${id} at ${draws} draws a second`).toBeLessThan(asDrawn * 1.15);
      expect(left, `${id} at ${draws} draws a second, after a second and a half`).toBeLessThan(0.01);
    }
  });

  it('a blow that does not kill throws the part it met along the blow, and the part comes back to where its clip has it', () => {
    for (const [id, m] of struck) {
      const n = m.bones.length;
      const [mats, scratch, pose] = [new Float32Array(n * 12), createScratch(n), createPose(n)];
      const rows = new Float32Array((SKIN_HEADER + n * (swells(m) ? 4 : 2)) * 4);
      const place = { x: 0, y: 0, z: 0, yaw: 0.8, scale: 1 };
      boneMatrices(m, pose, place, scratch, mats, 0);
      skinTexels(m, scratch, place, rows, SKIN_HEADER * 4);
      const named = partFor(m, 'head');
      const head = named >= 0 ? named : Math.max(0, m.parts.findIndex((p) => m.sever[p.name] === 'kill')); // (a body without a head, a soft one: what a killing cut takes; one no cut parts, the Unnamable: its first part)
      const c = m.parts[head].capsules[0];
      const at = { x: 0, y: 0, z: 0 };
      pointOn(mats, 0, c[0], [c[4], c[5], c[6]], at);
      const gore = createModelGore(fakeGame, undefined, () => true);
      const body = gore.body(3, m);
      body.blows.push({ kind: 'crush', points: [at.x, at.y, at.z], dx: 0, dy: 0, dz: 1, ax: 0, az: -1, heavy: true, cuts: false, kill: false, weight: 1 });
      gore.settle(body, { id: 3, model: m, skin: 'base', key: assetOwner(id), mats, scale: 1, rows, o: 0, time: 1, dissolve: 0 });
      expect(body.kick.bone, `${id}: a part is thrown`).toBeGreaterThanOrEqual(0);
      let most = 0;
      for (let f = 0; f < 90; f++) {
        const out = gore.flinch(body, m, pose, place.yaw, 1 / 60);
        for (let b = 0; b < n; b++) {
          const q = out.rot.subarray(b * 4, b * 4 + 4);
          expect(Math.hypot(q[0], q[1], q[2], q[3]), `${id} ${m.bones[b].name}`).toBeCloseTo(1, 4);
          if (b === body.kick.bone) most = Math.max(most, 2 * Math.acos(Math.min(1, Math.abs(q[3]))));
        }
      }
      expect(most, `${id}: the flinch shows`).toBeGreaterThan(0.05);
      expect(Math.abs(body.kick.angle), `${id}: and is spent within a second and a half`).toBeLessThan(0.01);
      expect(body.wounds[3], `${id}: a crushing blow leaves a mark`).toBeGreaterThan(0);
      expect(body.wounds[7], 'of its kind').toBe(1);
    }
  });

  it("a wound is laid on the side of the part the blow came from, though the blade's path runs through the body", () => {
    for (const [id, m] of struck) {
      const n = m.bones.length;
      const [mats, scratch, pose] = [new Float32Array(n * 12), createScratch(n), createPose(n)];
      const rows = new Float32Array((SKIN_HEADER + n * (swells(m) ? 4 : 2)) * 4);
      const place = { x: 0, y: 0, z: 0, yaw: 0, scale: 1 };
      boneMatrices(m, pose, place, scratch, mats, 0);
      skinTexels(m, scratch, place, rows, SKIN_HEADER * 4);
      const chest = Math.max(0, partFor(m, 'chest')); // (a body without a chest, a soft one: its first part, its mass)
      const c = m.parts[chest].capsules[0];
      const mid = { x: (c[1] + c[4]) / 2, y: (c[2] + c[5]) / 2, z: (c[3] + c[6]) / 2 }; // the middle of its axis: deep inside it
      for (const [ax, az] of [[1, 0], [-1, 0], [0, 1]] as const) {
        const gore = createModelGore(fakeGame, undefined, () => true);
        const body = gore.body(4, m);
        body.blows.push({ kind: 'cut', points: [mid.x, mid.y, mid.z], dx: 0, dy: -1, dz: 0, ax, az, heavy: false, cuts: false, kill: false, weight: 0.5 });
        gore.settle(body, { id: 4, model: m, skin: 'base', key: assetOwner(id), mats, scale: 1, rows, o: 0, time: 1, dissolve: 0 });
        const [wx, , wz] = body.wounds; // (its yaw is 0: the rest pose and the world agree, its left +x and ahead +z)
        expect((wx - mid.x) * ax + (wz - mid.z) * az, `${id}: struck from (${ax}, ${az}), the wound faces it`).toBeGreaterThan(0.05);
      }
    }
  });

  it("a blade's killing cut takes the part it crossed and what hangs from it; the piece is the rest drawn at that joint; gore off, nothing is cut or marked", () => {
    for (const [id, m] of cuttable) {
      const n = m.bones.length;
      const joints = partJoints(m);
      const kills = joints.map((_, i) => i).filter((i) => joints[i].sever === 'kill' && m.parts[i].capsules.length > 0);
      const part = kills.sort((a, b) => joints[a].below.length - joints[b].below.length)[0]; // (the least a killing cut takes: a limb's end, or, where every such part holds another, a hand and what it holds: 2026-12-21, Phase 16a)
      const taken = joints[part].below;
      const [mats, scratch, pose] = [new Float32Array(n * 12), createScratch(n), createPose(n)];
      const stride = (SKIN_HEADER + n * (swells(m) ? 4 : 2)) * 4;
      const rows = new Float32Array(stride * 2);
      const place = { x: 5, y: 0, z: 5, yaw: 0, scale: 1 };
      boneMatrices(m, pose, place, scratch, mats, 0);
      skinTexels(m, scratch, place, rows, SKIN_HEADER * 4);
      rows.set([place.x, place.y, place.z], 12);
      const c = m.parts[part].capsules[0];
      const at = { x: 0, y: 0, z: 0 };
      pointOn(mats, 0, c[0], [(c[1] + c[4]) / 2, (c[2] + c[5]) / 2, (c[3] + c[6]) / 2], at); // (its capsule's middle: its start may lie nearer the part it hangs from)
      const blow = (kill: boolean): Blow => ({ kind: 'cut', points: [at.x, at.y, at.z], dx: 1, dy: 0, dz: 0, ax: 0, az: 1, heavy: false, cuts: true, kill, weight: 0.5 });
      const ctx = { id: 7, model: m, skin: 'base', key: assetOwner(id), mats, scale: 1, rows, o: 0, time: 1, dissolve: 0 };
      for (const on of [false, true]) {
        GORE_SETTING.on = on;
        const gore = createModelGore(fakeGame, undefined, () => true);
        const body = gore.body(7, m);
        body.blows.push(blow(true));
        gore.settle(body, ctx);
        gore.fill(body, rows, 0);
        const table = rows.subarray(SKIN_PARTS.at * 4, SKIN_PARTS.at * 4 + SKIN_PARTS.most);
        const wound = rows.subarray(SKIN_WOUNDS.at * 4, SKIN_WOUNDS.at * 4 + 8);
        if (!on) { expect([...table].every((v) => v === 0) && wound[3] === 0, `${id}: gore off`).toBe(true); continue; }
        for (const p of taken) expect(table[p], `${id}: ${joints[p].name} is cut away at ${joints[part].name}'s joint`).toBe(part + 1);
        expect(wound[3], 'a wound is kept').toBeGreaterThan(0);
        const piece = new Float32Array(stride);
        let drawn = 0;
        gore.pieces(1.016, 1 / 60, () => (drawn++, { rows: piece, o: 0 }), () => ({ x: 0, z: 0, ghost: 0, dissolve: 0 }));
        expect(drawn, `${id}: the piece is drawn`).toBe(1);
        const theirs = piece.subarray(SKIN_PARTS.at * 4, SKIN_PARTS.at * 4 + SKIN_PARTS.most);
        joints.forEach((_, p) => expect(theirs[p], `${id}: the piece shows only ${joints[part].name} and what hangs from it`).toBe(taken.includes(p) ? 0 : part + 1));
        for (let i = SKIN_HEADER * 4; i < stride; i++) expect(Number.isFinite(piece[i])).toBe(true);
      }
      GORE_SETTING.on = true;
    }
  });

  /** A body of this model stood at (5, 5), its least part cut off by a blade along +x: a step of the piece, and its row. */
  const cut = (id: string) => {
    const m = cuttable.get(id)!;
    const n = m.bones.length;
    const step = (swells(m) ? SKIN_BONE.swollen : SKIN_BONE.plain) * 4;
    const joints = partJoints(m);
    const part = joints.map((_, i) => i).filter((i) => joints[i].sever === 'kill' && m.parts[i].capsules.length > 0).sort((a, b) => joints[a].below.length - joints[b].below.length)[0];
    const [mats, scratch, pose, rows, piece] = [new Float32Array(n * 12), createScratch(n), createPose(n), new Float32Array((SKIN_HEADER * 4) + n * step), new Float32Array((SKIN_HEADER * 4) + n * step)];
    const swelling = m.bones.findIndex((_, b) => m.parts[part].bones.includes(b));
    if (step > 8) pose.scl.set([1.2, 0.9, 1.1], swelling * 3);
    const place = { x: 5, y: 0, z: 5, yaw: 0, scale: 1 };
    boneMatrices(m, pose, place, scratch, mats, 0);
    skinTexels(m, scratch, place, rows, SKIN_HEADER * 4);
    rows.set([place.x, place.y, place.z], 12);
    const c = m.parts[part].capsules[0];
    const at = { x: 0, y: 0, z: 0 };
    pointOn(mats, 0, c[0], [(c[1] + c[4]) / 2, (c[2] + c[5]) / 2, (c[3] + c[6]) / 2], at);
    const gore = createModelGore(fakeGame, undefined, () => true);
    const body = gore.body(7, m);
    body.blows.push({ kind: 'cut', points: [at.x, at.y, at.z], dx: 1, dy: 0, dz: 0, ax: 0, az: 1, heavy: false, cuts: true, kill: true, weight: 0.5 });
    gore.settle(body, { id: 7, model: m, skin: 'base', key: assetOwner(id), mats, scale: 1, rows, o: 0, time: 1, dissolve: 0 });
    let time = 1;
    const state: { body?: { x: number; z: number; ghost: number; dissolve: number } } = { body: { x: 5, z: 5, ghost: 0, dissolve: 0 } }; // (undefined: it has left the world)
    const go = (frames: number, dt = 1 / 60): void => { for (let f = 0; f < frames; f++) gore.pieces((time += dt), dt, () => ({ rows: piece, o: 0 }), () => state.body); };
    /** Where the piece's row carries a point of a bone as made, its swell first (as shaders/skin.ts reads it). */
    const carried = (row: Float32Array, b: number, q: readonly [number, number, number]): number[] => {
      const o = SKIN_HEADER * 4 + b * step;
      const v = step > 8 ? q.map((x, i) => x * row[o + 8 + i] + row[o + 12 + i]) : [...q];
      const [qx, qy, qz, qw] = row.subarray(o, o + 4);
      const w = [qy * v[2] - qz * v[1] + qw * v[0], qz * v[0] - qx * v[2] + qw * v[1], qx * v[1] - qy * v[0] + qw * v[2]];
      return [v[0] + 2 * (qy * w[2] - qz * w[1]) + row[o + 4], v[1] + 2 * (qz * w[0] - qx * w[2]) + row[o + 5], v[2] + 2 * (qx * w[1] - qy * w[0]) + row[o + 6]];
    };
    return { m, rows, piece, go, carried, state, bones: m.parts[part].bones, joint: joints[part] };
  };

  it('a severed piece keeps the shape it was cut in, its bones where they were about its joint, a body whose bones swell as one whose do not (2026-12-22)', () => {
    for (const id of ['ghoul', ...[...cuttable].filter(([, m]) => swells(m)).map(([k]) => k)]) {
      if (goreOf(assetOwner(id))[0] === 'none' || CREEPS[assetOwner(id)]) continue; // (what creeps back falls limp: tests/modelLimp.test.ts)
      const { m, rows, piece, go, carried, bones, joint } = cut(id);
      go(9);
      const [hinge, thrown] = [carried(rows, joint.bone, joint.at), carried(piece, joint.bone, joint.at)];
      const apart = (a: number[], b: number[]): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
      expect(apart(hinge, thrown), `${id}: it has left its body`).toBeGreaterThan(0.05);
      for (const b of bones) {
        const q = m.bones[b].at.map((v) => v + 0.1) as unknown as readonly [number, number, number];
        expect(Math.abs(apart(carried(rows, b, q), hinge) - apart(carried(piece, b, q), thrown)), `${id}: ${m.bones[b].name}`).toBeLessThan(2e-3);
      }
    }
  });

  it('a piece goes as its body goes, and with it', () => {
    const { piece, go, state } = cut('ghoul');
    state.body = { x: 5, z: 5, ghost: 0.25, dissolve: 0.5 };
    go(1);
    expect([...piece.subarray(1, 3)]).toEqual([0.25, 0.5]);
    piece.fill(0);
    state.body = undefined;
    go(1);
    state.body = { x: 5, z: 5, ghost: 0, dissolve: 0 };
    go(1);
    expect(piece.every((v) => v === 0), 'it is drawn no more').toBe(true);
  });

  it("what is cut from a star-spawn outlasts its body, comes home to where that lay, and only then goes (2026-12-22)", () => {
    expect(Object.keys(CREEPS)).toEqual(['star_spawn']);
    const { piece, go, carried, state, joint } = cut('star_spawn');
    const off = (): number => { const [x, , z] = carried(piece, joint.bone, joint.at); return Math.hypot(x, z); };
    go(20);
    const thrown = off();
    state.body = { x: 5, z: 5, ghost: 0, dissolve: 0.9 };
    go(20);
    expect(piece[2], 'its body is all but gone, and it is whole').toBe(0);
    state.body = undefined;
    let frames = 40;
    while (piece[2] === 0 && frames < 400) { go(1); frames++; }
    expect(off(), 'home').toBeLessThan(Math.max(thrown, LIMP.beside + 0.25));
    expect(frames / 60, 'in good time').toBeLessThan(LIMP.most + 0.1);
    go(Math.ceil(LIMP.goes * 60) + 1);
    piece.fill(0);
    go(1);
    expect(piece.every((v) => v === 0), 'it is drawn no more').toBe(true);
  });
});

describe('what a landed blow was', () => {
  it("a riposte after a shot that broke a wind-up is the blade's, not the shot's", () => {
    const { g, player, deepOne, hits, fire } = range(1.5);
    g.ecs.c.brain.delete(deepOne); // it stands still but for the blow it is given
    const body = createModelGore(g, undefined, () => true).body(deepOne, models.get('deep_one')!);
    fire(1);
    expect(body.blows.map((b) => b.kind), 'a shot that lands is a shot').toEqual(['shot']);
    startMove(g.ecs.c.actor.get(deepOne)!, 'claw');
    steps(g, 1);
    fire(1);
    steps(g, 1, press('light'));
    for (let f = 0; f < 60 && hits.length < 3; f++) steps(g, 1);
    expect(hits.map((h) => h.outcome)).toEqual(['hit', 'interrupted', 'riposte']);
    expect(hits[2].attacker).toBe(player);
    expect(body.blows.slice(1).map((b) => [b.kind, b.cuts])).toEqual([['cut', true]]);
  });
});
