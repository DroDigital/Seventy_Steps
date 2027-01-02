/**
 * How a great adversary's parts, as the investigator is held off by them (docs/BOSS_SOLID.md), lie in the skin that is drawn: how much of the skin he could stand in, for no part is
 * beneath it, and how much air there is before it where he is stopped. The skin is the model's own, its mesh and the veils that are a part's only skin (render/models/formRibbons.ts `metSkin`), posed as the picture poses it (render/models/livingBodies.ts), each of its faces at
 * his height looked at in places a hand apart; the parts are asked of the simulation. It knows nothing of how the parts were made (tools/creatures/body_fit.mjs).
 * tests/bossSkin.test.ts holds every horror to it.
 */

import { emptyInput } from '../src/core/input';
import { PLAYER } from '../src/data/tuning';
import { createScratch, type PoseScratch } from '../src/render/models/modelPose';
import { metSkin, type MetSkin } from '../src/render/models/formRibbons';
import type { CreatureModel } from '../src/render/models/modelFormat';
import { morphOffsets } from '../src/render/models/modelMorphs';
import { showBody, unseenOf } from '../src/render/models/modelShows';
import { startMove } from '../src/systems/actions';
import { aloftLift } from '../src/systems/aloft';
import { hoverOf } from '../src/systems/components';
import { resolveCreature } from '../src/systems/creatures';
import { stepGame } from '../src/systems/game';
import { solidShapeOf } from '../src/systems/hurtParts';
import { isSolid } from '../src/systems/solid';
import { solidParts } from '../src/systems/solidPose';
import { seaTimeOf } from '../src/systems/waterFall';
import { picturesOf } from './asDrawn';
import { actsOf, ahead, FIGHTS, hush, put, set, skinAt } from './solidMeasure';

const { radius: R, height: H } = PLAYER;
const MAN = 0.25; // metres: about as broad as he is drawn
const SIDES = 32; // the sides he comes at it from
const [LOW, HIGH] = [0.2, 1.6]; // metres over the ground, between which a part that he could stand in is missed
const GRAIN = 0.15; // metres between two places of a face that are looked at
const BROW = 0.15; // metres over his head: what hangs as low as that is no air to him
const SEEN = 0.5; // of a part that shows itself only now and then: how much of it is there before he could be said to see it

export type State = 'idle' | 'walk' | 'blows' | 'stagger';
export const STATES: readonly State[] = ['idle', 'walk', 'blows', 'stagger'];

export interface Skin {
  looks: number; // how often it was looked at
  bare: number; // the share of its skin at his height that he could stand in, what is loose (data/hurt/policy.ts `LOOSE`) left out of it
  loose: number; // and of what is loose, as a share of all of it
  where: string; // the parts most of it is of, each with its share and how far he would stand from the nearest capsule
  air: readonly [half: number, most: number]; // metres of air between him, where he is stopped as he comes straight in, and the nearest of it that is drawn: half the sides have no more, and nine tenths
  before: string; // the part that stops him furthest out, and how far
  sunk: number; // the share of the sides where the skin is then more than a fifth of a metre within him, as he is drawn
}

interface Tally {
  looks: number; area: number; loose: number; air: number[]; sunk: number;
  bare: Map<string, { area: number; most: number }>;
  before: { part: string; air: number; when: string };
}

/** Metres between him, standing at (x, z) on ground `y`, and the capsule at `o`; below nought he is in it. Infinity where it is more than `cut`. */
function gapOf(c: Float32Array, o: number, x: number, y: number, z: number, cut: number): number {
  const r = c[o + 6] + R;
  const far = r + cut;
  const [ax, az, bx, bz] = [c[o] - x, c[o + 2] - z, c[o + 3] - x, c[o + 5] - z];
  if ((ax > far && bx > far) || (ax < -far && bx < -far) || (az > far && bz > far) || (az < -far && bz < -far)) return Infinity;
  const [lo, hi] = [y + R, y + H - R];
  const [ay, by] = [c[o + 1], c[o + 4]];
  let best = Infinity;
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    const py = ay + (by - ay) * t;
    const off = py < lo ? lo - py : py > hi ? py - hi : 0;
    best = Math.min(best, (ax + (bx - ax) * t) ** 2 + (az + (bz - az) * t) ** 2 + off * off);
  }
  return Math.sqrt(best) - r;
}

/** One body's skin, posed again and again. */
export interface Posed { lod: MetSkin; scratch: PoseScratch; mats: Float32Array; at: Float32Array; morphs: readonly Float32Array[]; unseen: ReturnType<typeof unseenOf>; shown: Float32Array }

/** Every vertex of a skin where its bones and its morphs have it. */
export function lay(morph: ArrayLike<number>, { lod, mats: M, at, morphs }: Posed): void {
  const on = [...morphs.keys()].filter((i) => morph[i]);
  for (let v = 0; v < lod.verts; v++) {
    let [x, y, z] = [lod.pos[v * 3], lod.pos[v * 3 + 1], lod.pos[v * 3 + 2]];
    if (v < (morphs[0]?.length ?? 0) / 3) for (const i of on) { // (a veil has none)
      x += morphs[i][v * 3] * morph[i];
      y += morphs[i][v * 3 + 1] * morph[i];
      z += morphs[i][v * 3 + 2] * morph[i];
    }
    at.fill(0, v * 3, v * 3 + 3);
    for (let j = 0; j < 4; j++) {
      const w = lod.weights[v * 4 + j] / 255;
      const o = lod.bones[v * 4 + j] * 12;
      if (w) for (let k = 0; k < 3; k++) at[v * 3 + k] += w * (M[o + k * 4] * x + M[o + k * 4 + 1] * y + M[o + k * 4 + 2] * z + M[o + k * 4 + 3]);
    }
  }
}

/**
 * The skin of horror `key` as it stands, comes up to him as he goes round it, makes every blow of every phase and reels, looked at every `stride` frames of a blow. `looseOf`: the
 * parts of a model that need nothing beneath them.
 */
export function skinOf(key: string, looseOf: (model: string) => readonly string[], stride = 12): Partial<Record<State, Skin>> {
  const { id, variant } = FIGHTS.find((f) => f.key === key)!;
  const { g, boss } = set(id, variant);
  const c = g.ecs.c;
  const def = resolveCreature(id, variant)!;
  const pictures = picturesOf(g);
  const s = solidShapeOf(c.body.get(boss));
  const posed = new Map<CreatureModel, Posed>();
  const found = new Map<State, Tally>();

  const look = (state: State, when: string): void => {
    if (!c.transform.has(boss) || !isSolid(g, boss)) return;
    const tr = c.transform.get(boss)!;
    const { post } = c.body.get(boss)!;
    const at = {
      id: boss, def, x: tr.pos.x, y: tr.pos.y + hoverOf(c.brain.get(boss)) + aloftLift(c.actor.get(boss)), z: tr.pos.z,
      yaw: post ?? tr.yaw, facing: post === undefined ? undefined : tr.yaw, alpha: 1, voice: 0,
    };
    const body = pictures.shown(at, seaTimeOf(g) + 1 / 60, () => undefined);
    if (!body) return;
    const m = body.model;
    const loose = looseOf(m.id);
    let p = posed.get(m);
    if (!p) {
      const bones = m.bones.length;
      const lod = metSkin(m);
      posed.set(m, (p = { lod, scratch: createScratch(bones), mats: new Float32Array(bones * 12), at: new Float32Array(lod.verts * 3), morphs: morphOffsets(m, 0), unseen: unseenOf(m), shown: new Float32Array(m.parts.length) }));
    }
    body.lay(at.x, at.y, at.z, p.scratch, p.mats);
    lay(body.pose.morph, p);
    const { lod } = p;
    const { state: playing } = body.player;
    if (p.unseen) showBody(p.unseen, p.shown, [playing, playing.act], Infinity, 0);
    const shown = (part: number): boolean => !p.unseen?.hidden[part] || p.shown[part] >= SEEN;
    const floor = g.world.ground(tr.pos.x, tr.pos.z);
    const parts = solidParts(g, boss)!;
    const near: number[] = []; // those at his height
    for (let i = 0; i < parts.n; i++) {
      const [a, b, r] = [parts.caps[i * 7 + 1], parts.caps[i * 7 + 4], parts.caps[i * 7 + 6]];
      if (Math.min(a, b) - r < floor + H && Math.max(a, b) + r > floor) near.push(i);
    }
    const t: Tally = found.get(state) ?? { looks: 0, area: 0, loose: 0, air: [], sunk: 0, bare: new Map(), before: { part: '', air: 0, when: '' } };
    found.set(state, t);
    t.looks++;

    const places: { x: number; z: number; part: number; area: number }[] = []; // (`area` nought: at his feet or over his head, where it stops nobody but is no air)
    const P = p.at;
    for (let f = 0; f < lod.tris; f++) {
      const [a, b, d] = [lod.index[f * 3] * 3, lod.index[f * 3 + 1] * 3, lod.index[f * 3 + 2] * 3];
      if (Math.max(P[a + 1], P[b + 1], P[d + 1]) < floor + 0.02 || Math.min(P[a + 1], P[b + 1], P[d + 1]) > floor + H + BROW) continue;
      const part = lod.part[lod.index[f * 3]];
      if (!shown(part)) continue;
      const [ux, uy, uz] = [P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]];
      const [vx, vy, vz] = [P[d] - P[a], P[d + 1] - P[a + 1], P[d + 2] - P[a + 2]];
      const area = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2;
      if (area < 1e-6) continue;
      const long = Math.max(Math.hypot(ux, uy, uz), Math.hypot(vx, vy, vz), Math.hypot(ux - vx, uy - vy, uz - vz));
      const n = Math.min(24, Math.max(1, Math.ceil(long / GRAIN)));
      for (let i = 0; i < n; i++) for (let j = 0; j < n - i; j++) {
        const [u, v] = [(i + 1 / 3) / n, (j + 1 / 3) / n];
        const y = P[a + 1] + uy * u + vy * v - floor;
        if (y < 0.02 || y > H + BROW) continue;
        places.push({ x: P[a] + ux * u + vx * v, z: P[a + 2] + uz * u + vz * v, part, area: y > LOW && y < HIGH ? (area * 2) / n / (n + 1) : 0 });
      }
    }

    let last = near[0] ?? 0;
    for (const q of places) {
      if (!q.area) continue;
      t.area += q.area;
      if (near.length && gapOf(parts.caps, last * 7, q.x, floor, q.z, 0) <= 0) continue;
      const held = near.find((i) => gapOf(parts.caps, i * 7, q.x, floor, q.z, 0) <= 0);
      if (held !== undefined) {
        last = held;
        continue;
      }
      const name = m.parts[q.part].name;
      if (loose.includes(name)) {
        t.loose += q.area;
        continue;
      }
      const b = t.bare.get(name) ?? { area: 0, most: 0 };
      t.bare.set(name, b);
      b.area += q.area;
      b.most = Math.max(b.most, near.reduce((least, i) => Math.min(least, gapOf(parts.caps, i * 7, q.x, floor, q.z, Infinity)), Infinity));
    }

    const solid = places.filter((q) => !loose.includes(m.parts[q.part].name));
    for (let k = 0; k < SIDES; k++) {
      const a = (k / SIDES) * Math.PI * 2;
      const [ux, uz] = [Math.sin(a), Math.cos(a)];
      let [stop, by] = [0, -1];
      for (let w = parts.reach + 1; w > 0 && by < 0; w -= 0.05) {
        for (const i of near) {
          if (gapOf(parts.caps, i * 7, tr.pos.x + ux * w, floor, tr.pos.z + uz * w, 0) >= 0) continue;
          [stop, by] = [w, i];
          break;
        }
      }
      let [off, skin] = [Infinity, 0]; // to the nearest of it, and how far out he would first touch it
      for (const q of solid) {
        const [dx, dz] = [q.x - tr.pos.x, q.z - tr.pos.z];
        off = Math.min(off, (dx - ux * stop) ** 2 + (dz - uz * stop) ** 2);
        const side = Math.abs(dx * uz - dz * ux);
        if (q.area && side < MAN) skin = Math.max(skin, dx * ux + dz * uz + Math.sqrt(MAN * MAN - side * side));
      }
      const air = by < 0 || off === Infinity ? 0 : Math.max(0, Math.sqrt(off) - R);
      t.air.push(air);
      if (air > t.before.air) t.before = { part: s?.parts[s.part[by]] ?? 'its round', air, when };
      if (skin - stop > 0.2) t.sunk++;
    }
  };

  const out = s ? s.reach * (c.body.get(boss)!.height / s.height) : 2;
  put(g, boss, 0.3, out + 3);
  for (let f = 0; f < 90; f++) {
    hush(g, boss);
    stepGame(g, emptyInput());
    if (f >= 30 && f % 15 === 0) look('idle', `${f}`);
  }
  for (let f = 1; f <= 240; f++) {
    hush(g, boss, false);
    const [him, me] = [c.transform.get(boss)!.pos, c.transform.get(g.player.id)!.pos];
    stepGame(g, ahead(g, him.z - me.z + (him.x - me.x) * 0.2, me.x - him.x + (him.z - me.z) * 0.2));
    if (f % 20 === 0) look('walk', `${f}`);
  }
  const moves = c.actor.get(boss)!.moves;
  const later = (c.fight.get(boss)?.script.phases ?? []).flatMap((phase) => phase.attacks.map((a): string => a.id)).filter((move) => moves[move]);
  for (const act of new Set([...actsOf(g, boss), ...later])) {
    hush(g, boss);
    Object.assign(c.actor.get(boss)!, { move: null, frame: 0 });
    put(g, boss, 0.3, Math.max(skinAt(g, boss, 0.3) + 2, 3));
    for (let f = 0; f < 20; f++) {
      hush(g, boss);
      stepGame(g, emptyInput());
    }
    const a = c.actor.get(boss)!;
    startMove(a, act);
    for (let f = 0; f < 400 && a.move !== null; f++) {
      hush(g, boss);
      stepGame(g, emptyInput());
      if (f % stride === 4) look(act === 'stagger' ? 'stagger' : 'blows', `${a.move} ${a.frame}`);
    }
  }

  const answer: Partial<Record<State, Skin>> = {};
  for (const [state, t] of found) {
    const air = t.air.sort((x, y) => x - y);
    const bare = [...t.bare].sort((x, y) => y[1].area - x[1].area);
    const share = (v: number): number => v / Math.max(1e-9, t.area);
    answer[state] = {
      looks: t.looks,
      bare: share(bare.reduce((sum, [, b]) => sum + b.area, 0)),
      loose: share(t.loose),
      where: bare.slice(0, 4).map(([name, b]) => `${name} ${(share(b.area) * 100).toFixed(1)}% (${b.most.toFixed(2)} m)`).join(', '),
      air: [air[Math.floor(air.length * 0.5)] ?? 0, air[Math.floor(air.length * 0.9)] ?? 0],
      before: `${t.before.part} ${t.before.air.toFixed(2)} m (${t.before.when})`,
      sunk: t.sunk / Math.max(1, air.length),
    };
  }
  return answer;
}
