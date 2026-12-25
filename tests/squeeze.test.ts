/**
 * A body with no bones in it gives to the place it is in (2026-12-22, Phase 17a; asked by the author: "octopuses can actually squeeze
 * through tight passages irl"; systems/squeeze.ts, render/models/modelSqueeze.ts): the star-spawn comes through its own doorways and
 * through what is narrower and lower than itself, its arms drawn in clear of the walls and its crown under the lintel, struck where it is
 * drawn; and where nothing stands about it, nothing of it changes.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { Entity } from '../src/core/ecs';
import { emptyInput } from '../src/core/input';
import { bodyOf } from '../src/data/bodies';
import { ENTITIES } from '../src/data/registry';
import { SQUEEZE } from '../src/data/squeezeTuning';
import { parseModel } from '../src/render/models/modelFormat';
import { capsulesNow } from '../src/render/models/modelParts';
import { boneMatrices, createPose, createScratch, pointOn, sampleClip, type Pose } from '../src/render/models/modelPose';
import { createPress } from '../src/render/models/modelSqueeze';
import { teleport } from '../src/systems/checkpoints';
import type { Body, Game } from '../src/systems/components';
import { spawnCreature } from '../src/systems/creatures';
import { createGame, createWorldGame, stepGame } from '../src/systems/game';
import { hurtShape, partsNow } from '../src/systems/hurtParts';
import { startMove } from '../src/systems/actions';
import { feelRoom, freeAt, giveWay, roomOf } from '../src/systems/squeeze';
import { resolveCapsule, type Collider, type CollisionWorld } from '../src/world/colliders';
import { worldLayout } from '../src/world/placements';
import { place } from './helpers';
import { sendAway } from './worldHelpers';

const DEF = ENTITIES.find((d) => d.id === 'star_spawn')!;
const SOFT = DEF.squeeze!;
const SIZE = bodyOf(DEF);
const model = (() => {
  const b = readFileSync(join(__dirname, '..', 'public', 'creatures', 'models', 'star_spawn.s7m'));
  return parseModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
})();
const ARMS = [...SOFT.ahead, ...SOFT.behind.flat()];

const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): Collider => ({ kind: 'box', min: { x: x0, y: y0, z: z0 }, max: { x: x1, y: y1, z: z1 } });
/** A wall a metre thick across the way (at z 0), its opening `wide` by `high`; `lane` metres wide on both its sides, if given. */
function wall(wide: number, high: number, lane = 0): CollisionWorld {
  const colliders = [box(-12, -wide / 2, 0, 6, -0.5, 0.5), box(wide / 2, 12, 0, 6, -0.5, 0.5), box(-wide / 2, wide / 2, high, 6, -0.5, 0.5)];
  if (lane) colliders.push(box(-lane / 2 - 1, -lane / 2, 0, 6, -12, 12), box(lane / 2, lane / 2 + 1, 0, 6, -12, 12));
  return { colliders, off: new Set(), ground: () => 0, contain: () => undefined };
}
const bodyNow = (): Body => ({ radius: SIZE.radius, height: SIZE.height, aimHeight: 2, squeeze: SOFT }) as Body;

/** The drawn body at `z` in `w`, come there from six metres off: its posed bones; `aside` metres off the middle of the way, its gait begun at `phase`. */
function drawnThrough(w: CollisionWorld, clip: string, speed: number, look: (z: number, mats: Float32Array) => void, aside = 0, phase = 0): void {
  const body = bodyNow();
  const press = createPress(model, SOFT);
  const pose = createPose(model.bones.length);
  const scratch = createScratch(model.bones.length);
  const mats = new Float32Array(model.bones.length * 12);
  const c = model.clips.get(clip)!;
  for (let f = 0; ; f++) {
    const z = -6 + (speed * f) / 60;
    if (z > 6) return;
    feelRoom(w, body, { x: aside, y: 0, z }, 0, 1 / 60);
    sampleClip(c, (((speed * f) / 60 / c.stride + phase) % 1) * c.frames, pose);
    boneMatrices(model, press.lay(pose, roomOf(body), false, 1, 1 / 60), { x: aside, y: 0, z, yaw: 0, scale: 1 }, scratch, mats, 0);
    look(z, mats);
  }
}

/** How deep a ball is in a box. */
function deepIn(x: number, y: number, z: number, r: number, c: Collider): number {
  if (c.kind !== 'box') return 0;
  const d = Math.hypot(Math.max(c.min.x - x, 0, x - c.max.x), Math.max(c.min.y - y, 0, y - c.max.y), Math.max(c.min.z - z, 0, z - c.max.z));
  if (d > 0) return Math.max(0, r - d);
  return r + Math.min(x - c.min.x, c.max.x - x, y - c.min.y, c.max.y - y, z - c.min.z, c.max.z - z);
}

describe('a body with no bones', () => {
  it('is pressed to less than its size, by parts and anchors its own model has', () => {
    const soft = ENTITIES.filter((d) => d.squeeze);
    expect(soft.map((d) => d.id)).toEqual(['star_spawn']);
    for (const d of soft) {
      const q = d.squeeze!;
      expect(q.radius, d.id).toBeLessThan(bodyOf(d).radius);
      expect(q.height, d.id).toBeLessThan(bodyOf(d).height);
      const parts = model.parts.map((x) => x.name);
      for (const name of [...q.ahead, ...q.behind.flat(), ...q.bulk]) expect(parts, `${d.id}: ${name}`).toContain(name);
      for (const name of q.crowns) expect(model.anchors.map((a) => a.name), `${d.id}: ${name}`).toContain(name);
    }
  });

  it('goes through what is narrower and lower than itself, where a body of its size does not, and is never in the stone by its least size', () => {
    const w = wall(1.7, 2.5);
    expect(SIZE.radius * 2, 'it is broader than the gap').toBeGreaterThan(1.7);
    expect(SIZE.height).toBeGreaterThan(2.5);
    const soft = { x: 0.3, y: 0, z: -5 };
    const hard = { ...soft };
    const body = bodyNow();
    for (let f = 0; f < 480; f++) {
      const was = { x: soft.x, z: soft.z };
      soft.z += 1.6 / 60;
      giveWay(w, soft, body, SOFT, was);
      const clear = { ...soft };
      resolveCapsule(w, clear, SOFT.radius, SOFT.height);
      expect(Math.hypot(clear.x - soft.x, clear.z - soft.z)).toBeLessThan(1e-6);
      hard.z += 1.6 / 60;
      resolveCapsule(w, hard, SIZE.radius, SIZE.height);
    }
    expect(soft.z, 'it is well through').toBeGreaterThan(3);
    expect(hard.z, 'one with bones stands before it').toBeLessThan(-0.5);
  });

  it('is stopped by a gap it cannot be pressed into, and by a plain wall', () => {
    for (const w of [wall(SOFT.radius * 2 - 0.2, 3), wall(3, SOFT.height - 0.2), wall(0, 0)]) {
      const pos = { x: 0, y: 0, z: -4 };
      for (let f = 0; f < 480; f++) {
        const was = { x: pos.x, z: pos.z };
        pos.z += 1.6 / 60;
        giveWay(w, pos, bodyNow(), SOFT, was);
      }
      expect(pos.z, 'its middle stands before the wall').toBeLessThan(-0.8);
    }
  });

  it('stands off a wall beside it by its whole breadth once it is at rest', () => {
    const w = wall(4, 6);
    const pos = { x: 1.2, y: 0, z: 0 };
    for (let f = 0; f < 120; f++) giveWay(w, pos, bodyNow(), SOFT, { x: pos.x, z: pos.z });
    expect(2 - pos.x).toBeGreaterThan(SIZE.radius - 0.02);
  });
});

describe('the star-spawn in Risen R\'lyeh', () => {
  it('comes through its own doorway after its quarry, in and out, though it stands higher than the lintel', () => {
    const g = createWorldGame();
    const c = g.ecs.c;
    const d = worldLayout().dungeons.find((x) => x.layout.def.id === 'risen_rlyeh')!.layout;
    for (const [from, to] of [['star_tomb', 'crypts'], ['crypts', 'star_tomb']]) {
      const door = d.doors.find((o) => o.b && [o.a.def.id, o.b.def.id].sort().join() === [from, to].sort().join())!;
      const room = door.a.def.id === from ? door.a : door.b!;
      const l = Math.hypot(room.x - door.x, room.z - door.z);
      const [ux, uz] = [(room.x - door.x) / l, (room.z - door.z) / l]; // from the doorway into the room it comes from
      const me = { x: door.x - ux * 5, z: door.z - uz * 5 };
      teleport(g, { ...me, yaw: Math.atan2(ux, uz) });
      sendAway(g);
      c.health.get(g.player.id)!.immortal = true;
      const at = { x: door.x + ux * 6, z: door.z + uz * 6 };
      const e = spawnCreature(g, 'star_spawn', { ...at, yaw: Math.atan2(-ux, -uz) })!;
      Object.assign(c.brain.get(e)!, { state: 'engage', target: g.player.id, aware: 1 });
      c.health.get(e)!.hp = c.health.get(e)!.max = 1e9;
      const tr = c.transform.get(e)!;
      const along = (): number => (tr.pos.x - door.x) * ux + (tr.pos.z - door.z) * uz;
      expect(along()).toBeGreaterThan(5);
      let past = Infinity;
      for (let f = 0; f < 720 && past > -1.5; f++) {
        for (const o of [...c.brain.keys()]) if (o !== e) g.ecs.despawn(o); // (the place's own, that would come to help it)
        const p = c.transform.get(g.player.id)!;
        p.pos = { ...me, y: g.world.ground(me.x, me.z) };
        stepGame(g, emptyInput());
        past = Math.min(past, along());
      }
      expect(past, `${from} to ${to}: metres short of the doorway`).toBeLessThan(-1.4);
      g.ecs.despawn(e);
    }
  });
});

describe('what is drawn of it', () => {
  it('draws in its arms: through a doorway of its lanes, wherever it comes to it and at any step of its gaits, none is more than a hand\'s breadth in the stone', () => {
    const w = wall(3.2, 3.4, 4);
    const P = { x: 0, y: 0, z: 0 };
    for (const [clip, speed] of [['walk', 1.6], ['run', 2.9]] as const) {
      for (const aside of [0, 0.4]) {
        for (const phase of [0, 0.25, 0.5, 0.75]) {
          let worst = { deep: 0, arm: '', z: 0 };
          const look = (z: number, mats: Float32Array): void => {
            for (const name of ARMS) {
              const part = model.parts.find((p) => p.name === name)!;
              part.bones.forEach((b, i) => {
                if (i === 0) return; // (its root is in the body)
                pointOn(mats, 0, b, model.bones[b].at, P);
                for (const c of w.colliders) {
                  const deep = deepIn(P.x, P.y, P.z, part.capsules[Math.min(i, part.capsules.length - 1)][7], c);
                  if (deep > worst.deep) worst = { deep, arm: `${name}, joint ${i}`, z };
                }
              });
            }
          };
          drawnThrough(w, clip, speed, look, aside, phase);
          expect(worst.deep, `${clip} from ${phase}, ${aside} m aside: ${worst.arm}, at ${worst.z.toFixed(1)} m from the doorway`).toBeLessThan(0.12);
        }
      }
    }
  });

  it('bows its crown under the lintel, and stands again beyond it', () => {
    const P = { x: 0, y: 0, z: 0 };
    const tops = SOFT.crowns.map((n) => model.anchors.find((a) => a.name === n)!);
    for (const high of [3.4, 2.5]) {
      const w = wall(3.2, high);
      let [before, under, after] = [0, 0, 0];
      drawnThrough(w, 'walk', 1.6, (z, mats) => {
        for (const a of tops) {
          pointOn(mats, 0, a.bone, a.at, P);
          if (Math.abs(P.z) < 0.5) under = Math.max(under, P.y);
          if (z < -5) before = Math.max(before, P.y);
          if (z > 5) after = Math.max(after, P.y);
        }
      });
      expect(before).toBeGreaterThan(3.1);
      expect(under, `under a lintel at ${high}`).toBeLessThan(Math.min(high, before - 0.2));
      expect(after).toBeGreaterThan(3.1);
    }
  });

  it('is its own clip\'s, untouched, where nothing stands about it', () => {
    const body = bodyNow();
    const press = createPress(model, SOFT);
    const pose = createPose(model.bones.length);
    sampleClip(model.clips.get('walk')!, 11, pose);
    const open: CollisionWorld = { colliders: [box(9, 10, 0, 6, -9, 9)], off: new Set(), ground: () => 0, contain: () => undefined };
    feelRoom(open, body, { x: 0, y: 0, z: 0 }, 0, 1 / 60);
    expect(roomOf(body)).toBeUndefined();
    expect(press.lay(pose, roomOf(body), false, 1, 1 / 60)).toBe(pose);
    const w = wall(3.2, 3.4);
    feelRoom(w, body, { x: 0, y: 0, z: 0 }, 0, 1 / 60);
    expect(press.lay(pose, roomOf(body), false, 1, 1 / 60)).not.toBe(pose);
    let got: Pose = createPose(1);
    for (let f = 0; f < 180; f++) { // it has come away: it is let out again, and then it is the clip's own
      feelRoom(w, body, { x: 0, y: 0, z: 40 }, 0, 1 / 60);
      got = press.lay(pose, roomOf(body), false, 1, 1 / 60);
    }
    expect(got).toBe(pose);
  });
});

/** One star-spawn, its brain taken, held at `frame` of `move`, at the origin of the arena with these walls about it (none: the open). */
function held(move: string | null, frame: number, walls: Collider[]): { g: Game; e: Entity } {
  const g = createGame();
  g.world.colliders.length = 0;
  g.world.colliders.push(...walls);
  place(g, g.player.id, 10, 10, 0);
  const e = spawnCreature(g, 'star_spawn', { x: 0, z: 0, yaw: 0 })!;
  g.ecs.c.brain.delete(e);
  const a = g.ecs.c.actor.get(e)!;
  if (move) {
    startMove(a, move);
    a.frame = frame;
  }
  for (let i = 0; i < 120; i++) feelRoom(g.world, g.ecs.c.body.get(e)!, { x: 0, y: 0, z: 0 }, 0, 1 / 60);
  return { g, e };
}

describe('what can be struck of it', () => {
  it('is where its model\'s parts are, untouched, where nothing stands about it', () => {
    const { g, e } = held(null, 0, []);
    const open = Float32Array.from(partsNow(g, e)!.caps);
    const far = held(null, 0, wall(9, 6).colliders);
    expect(Array.from(partsNow(far.g, far.e)!.caps)).toEqual(Array.from(open));
  });

  it('stands in the doorway as it is drawn there, in the midst of its blows, and what of it lies on the ground out of the walls', () => {
    const shape = hurtShape('star_spawn')!;
    const w = wall(3.2, 3.4, 4);
    const pose = createPose(model.bones.length);
    const mats = new Float32Array(model.bones.length * 12);
    const names = model.parts.flatMap((p) => p.capsules.map(() => p.name));
    for (const [move, frame] of [['spawn_dream', 30], ['spawn_lash', 20], ['spawn_reach', 40]] as const) {
      const { g, e } = held(move, frame, w.colliders);
      const body = g.ecs.c.body.get(e)!;
      const struck = partsNow(g, e)!;
      const clip = model.clips.get(move)!;
      sampleClip(clip, (frame / g.ecs.c.actor.get(e)!.moves[move].frames) * clip.frames, pose);
      boneMatrices(model, createPress(model, SOFT).lay(pose, roomOf(body), true, 1, 1 / 60), { x: 0, y: 0, z: 0, yaw: 0, scale: 1 }, createScratch(model.bones.length), mats, 0);
      const drawn = capsulesNow(model, mats, 1);
      expect(shape.radius.length).toBe(names.length);
      names.forEach((name, i) => {
        if (!ARMS.includes(name)) return;
        const o = i * 7;
        const apart = Math.hypot(struck.caps[o] - drawn[o], struck.caps[o + 1] - drawn[o + 1], struck.caps[o + 2] - drawn[o + 2]);
        expect(apart, `${move} ${frame}: ${name}, capsule ${i}`).toBeLessThan(0.35);
        if (move !== 'spawn_dream') return; // (in its thought every arm lies down)
        for (const c of w.colliders) expect(deepIn(struck.caps[o + 3], struck.caps[o + 4], struck.caps[o + 5], struck.caps[o + 6], c), `${name}, capsule ${i}: in the wall`).toBeLessThan(0.12);
      });
    }
  });

  it('keeps its bulk between the walls and under the lintel of a gap narrower than itself', () => {
    const w = wall(1.7, 2.5);
    const { g, e } = held(null, 0, w.colliders);
    const { caps, n } = partsNow(g, e)!;
    const room = roomOf(g.ecs.c.body.get(e))!;
    let bulk = 0;
    for (let i = 0; i < n; i++) {
      const o = i * 7;
      if (hurtShape('star_spawn')!.radius[i] <= 0.5) continue;
      bulk++;
      for (const p of [o, o + 3]) {
        expect(Math.abs(caps[p]) + caps[o + 6]).toBeLessThanOrEqual(freeAt(room.left, caps[p + 2]) + 1e-3);
        expect(caps[p + 1]).toBeLessThan(freeAt(room.over, caps[p + 2]));
      }
    }
    expect(bulk).toBeGreaterThanOrEqual(5);
  });

  it('swings free of the walls what it lifts to strike', () => {
    const w = wall(3.2, 6);
    const high = (walls: Collider[]): number[] => {
      const { g, e } = held('spawn_fall', 40, walls); // both great arms reared, before they fall
      return Array.from(partsNow(g, e)!.caps);
    };
    const [open, there] = [high([]), high(w.colliders)];
    const s = hurtShape('star_spawn')!;
    let lifted = 0;
    s.part.forEach((p, i) => {
      if (!SOFT.ahead.includes(s.parts[p]) || open[i * 7 + 1] < SQUEEZE.lies[1]) return;
      lifted++;
      for (let k = 0; k < 3; k++) expect(there[i * 7 + k]).toBeCloseTo(open[i * 7 + k], 5);
    });
    expect(lifted).toBeGreaterThan(8);
  });
});
