/**
 * A petrifying gaze as it is seen (2026-12-22, asked: "make the gaze effect look way better"; data/stoneGaze.ts): his sight is drawn as a
 * light, and the promise of it is that a place is lit just when the rule has it seen (systems/reality.ts `petrify`). It is held to that
 * here in his own hall, with the five stones up: the wedges of shade, and the round of bearings the shader reads them from. Then what
 * follows the rule's stone: the lids, the crust that shuts and opens, the grey up the investigator and the posture they are left in.
 */
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng';
import { STONE_GAZE } from '../src/data/stoneGaze';
import { BOSS, DUNGEON, REALITY } from '../src/data/tuning';
import { buildFigure } from '../src/render/figures';
import { cower } from '../src/render/figureStone';
import { layRound, openOn, openTo } from '../src/render/gazeRound';
import { pose } from '../src/render/poses';
import { createPostPass } from '../src/render/postPass';
import { createStoneGaze, crustAfter, lidOf, petrifies, shadesAbout, STONE } from '../src/render/stoneGaze';
import type { Game } from '../src/systems/components';
import { colliderGap, hasLineOfSight, type Collider } from '../src/world/colliders';
import { worldLayout } from '../src/world/placements';
import { createWorldCollision } from '../src/world/worldCollision';
import { bossGame, calm, engage } from './bossHelpers';
import { place, steps } from './helpers';

const room = worldLayout().dungeons.flatMap((d) => d.layout.rooms).find((r) => r.def.boss?.[0] === 'ghatanothoa')!;
const world = createWorldCollision();
for (let k = 0; k < BOSS.monoliths; k++) { // the five stones, as the fight raises them (systems/arenaChanges.ts)
  const t = (k / BOSS.monoliths) * Math.PI * 2;
  const r = (room.half - DUNGEON.wall) * BOSS.monolithShare;
  const [x, z, w] = [room.x + Math.sin(t) * r, room.z + Math.cos(t) * r, BOSS.monolith[0] / 2];
  const stone: Collider = { kind: 'box', min: { x: x - w, y: room.level - 0.5, z: z - w }, max: { x: x + w, y: room.level + BOSS.monolith[1], z: z + w } };
  world.colliders.push(stone);
}

describe('his sight, as the light it is drawn as', () => {
  const g = { world } as unknown as Game;
  /** Places about the hall a person's body may be at, and what the rule says of each: left out within a hand's breadth of a shadow's edge, where the picture is soft. */
  function places(eye: { x: number; y: number; z: number }, n: number): { p: { x: number; y: number; z: number }; seen: boolean }[] {
    const rng = createRng(11);
    const out: { p: { x: number; y: number; z: number }; seen: boolean }[] = [];
    const standing = [...world.colliders, ...world.near!(room.x - 25, room.z - 25, room.x + 25, room.z + 25)].filter((c) => (c.kind === 'box' ? c.max.y : c.y1) > room.level + 0.3 && (c.kind === 'box' ? c.min.y : c.y0) < room.level + 2);
    while (out.length < n) {
      const half = room.half - DUNGEON.wall / 2 - 0.2;
      const p = { x: room.x + (rng() * 2 - 1) * half, y: room.level + 0.15 + rng() * 2, z: room.z + (rng() * 2 - 1) * half };
      if (Math.hypot(p.x - eye.x, p.z - eye.z) < 7 || standing.some((c) => colliderGap(c, p.x, p.z) < 0.05)) continue; // (nobody stands in a stone)
      const seen = hasLineOfSight(world, eye, p);
      const near = [[0.2, 0], [-0.2, 0], [0, 0.2], [0, -0.2]].map(([x, z]) => hasLineOfSight(world, eye, { x: p.x + x, y: p.y, z: p.z + z }));
      const up = [0.12, -0.12].map((y) => hasLineOfSight(world, eye, { x: p.x, y: p.y + y, z: p.z }));
      if ([...near, ...up].every((s) => s === seen)) out.push({ p, seen });
    }
    return out;
  }

  it('falls where the rule sees and nowhere else, wherever in the hall he stands', () => {
    for (const [x, z] of [[0, 0], [3, -4], [-5, 2], [1.5, 6]]) {
      const eye = { x: room.x + x, y: room.level + 6, z: room.z + z };
      const shades = shadesAbout(g, eye, room.level);
      expect(shades.length).toBeGreaterThan(15); // the stones, the pillars, the piers, the trap-door, the people of stone
      const round = layRound(shades, eye.y, room.level + 3);
      const all = places(eye, 3000);
      expect(all.filter((q) => !q.seen).length).toBeGreaterThan(400);
      const [byWedge, byRound] = [all.filter(({ p, seen }) => openTo(eye, shades, p) !== seen), all.filter(({ p, seen }) => openOn(round, eye, p) !== seen)];
      const say = (q: typeof all): string => q.slice(0, 6).map(({ p, seen }) => `${(p.x - room.x).toFixed(2)}, ${(p.y - room.level).toFixed(2)}, ${(p.z - room.z).toFixed(2)} ${seen ? 'seen' : 'hidden'}`).join('; ');
      expect(byWedge.length / all.length, `from ${x}, ${z}: ${say(byWedge)}`).toBeLessThan(0.006);
      expect(byRound.length / all.length, `from ${x}, ${z}, by the round: ${say(byRound)}`).toBeLessThan(0.012);
    }
  });

  it('leaves the ground behind every stone dark, where the investigator is safe', () => {
    const eye = { x: room.x, y: room.level + 6, z: room.z };
    const round = layRound(shadesAbout(g, eye, room.level), eye.y, room.level + 3);
    for (let k = 0; k < BOSS.monoliths; k++) {
      const t = (k / BOSS.monoliths) * Math.PI * 2;
      const r = (room.half - DUNGEON.wall) * BOSS.monolithShare;
      const at = (far: number, y: number): { x: number; y: number; z: number } => ({ x: room.x + Math.sin(t) * (r + far), y: room.level + y, z: room.z + Math.cos(t) * (r + far) });
      for (const y of [0.05, 1, 1.7]) expect(openOn(round, eye, at(1.8, y)), `behind stone ${k}, ${y} up`).toBe(false);
      expect(openOn(round, eye, at(-1.6, 1)), `before stone ${k}`).toBe(true);
    }
  });
});

describe('what his look does, frame by frame', () => {
  afterEach(() => void Object.assign(STONE, { body: 0, fixed: 0 }));

  it('lifts its three lids one after another and lets them fall when it is over', () => {
    const window = [40, 70] as const;
    for (const i of [0, 1, 2]) {
      expect(lidOf(0, window, i)).toBe(0);
      expect(lidOf(55, window, i)).toBeGreaterThan(0.95);
      expect(lidOf(window[1] + STONE_GAZE.beams.fall + 1, window, i)).toBe(0);
      for (let f = 0; f < 110; f++) expect(Math.abs(lidOf(f + 1, window, i) - lidOf(f, window, i)), `lid ${i} at ${f}`).toBeLessThan(0.12); // no flash
    }
    expect(lidOf(20, window, 0)).toBeGreaterThan(lidOf(20, window, 1));
    expect(lidOf(24, window, 1)).toBeGreaterThan(lidOf(24, window, 2));
  });

  it('shuts the crust over sight when the stone has them, holds it, and opens it on what is left', () => {
    const { shut, hold, open } = STONE_GAZE.crust.seconds;
    expect(crustAfter(0, 0.95)).toBeCloseTo(0.95, 5);
    for (let t = shut; t < shut + hold; t += 0.05) expect(crustAfter(t, 0.95)).toBeGreaterThan(1);
    expect(crustAfter(shut + hold + open + 1, 0.95)).toBeCloseTo(STONE_GAZE.crust.left, 5);
    for (let t = 0; t < 3; t += 1 / 60) expect(Math.abs(crustAfter(t + 1 / 60, 0.95) - crustAfter(t, 0.95)), `${t}`).toBeLessThan(0.04);
  });

  it('is his alone', () => {
    expect(petrifies(bossGame('ghatanothoa').g, bossGame('ghatanothoa').boss)).toBe(true);
    const other = bossGame('hastur');
    expect(petrifies(other.g, other.boss)).toBe(false);
  });

  it('follows the rule: the light comes with the fight, the stone with the rule\'s own, and both go when they wake again', () => {
    const b = bossGame('ghatanothoa');
    const { g, boss, fight } = b;
    place(g, boss, fight.arena.x, fight.arena.z, 0);
    engage(b);
    calm(b);
    const post = createPostPass(new THREE.Texture());
    const gaze = createStoneGaze(g, { spawn: () => undefined } as never, () => undefined);
    let time = 0;
    const run = (seconds: number): void => {
      for (let i = 0; i < seconds * 60; i++) {
        steps(g, 1);
        gaze.update(post, 1, (time += 1 / 60));
      }
    };
    run(3);
    const at = g.reality.petrify;
    expect(at).toBeGreaterThan(0.2);
    expect(STONE.body).toBeGreaterThan(at - 0.05);
    expect(STONE.body).toBeLessThanOrEqual(at);
    expect(post.uniforms.uGaze.value.x).toBeGreaterThan(0.2);
    run(1 / REALITY.petrifyRate / 60 - 3 + 0.2);
    expect(g.ecs.c.actor.get(g.player.id)!.move).toBe('death');
    run(0.6);
    expect(STONE).toEqual({ body: expect.closeTo(1, 2), fixed: 1 });
    expect(post.uniforms.uCrust.value).toBeGreaterThan(1);
    g.events.emit('Respawned', {} as never);
    g.reality.petrify = 0;
    expect(STONE).toEqual({ body: 0, fixed: 0 });
  });
});

describe('the investigator as stone', () => {
  it('is left crouched, both hands before the face, as the mummy of the tale was found', () => {
    const f = buildFigure('player');
    const at = (o: THREE.Object3D): THREE.Vector3 => o.getWorldPosition(new THREE.Vector3());
    pose(f, { move: null, def: undefined, frame: 0, speed: 0, stride: 0, guard: false, flinch: 0, rollYaw: 0, time: 0 });
    f.root.updateMatrixWorld(true);
    const standing = at(f.head).y;
    pose(f, { move: null, def: undefined, frame: 0, speed: 0, stride: 0, guard: false, flinch: 0, rollYaw: 0, time: 0, kneel: 1 });
    cower(f, 1);
    f.root.updateMatrixWorld(true);
    const head = at(f.head);
    expect(head.y).toBeLessThan(standing - 0.35);
    for (const [name, hand] of [['right', f.handR], ['left', f.handL]] as const) {
      const h = at(hand);
      expect(h.distanceTo(head), `${name} hand`).toBeLessThan(0.5);
      expect(Math.abs(h.y - head.y), `${name} hand`).toBeLessThan(0.32);
    }
  });

  it('takes the stone on everything of theirs but the flame they carry', () => {
    const f = buildFigure('player');
    const [stone, not] = [f.materials.filter((m) => 'FIGURE_STONE' in m.defines), f.materials.filter((m) => !('FIGURE_STONE' in m.defines))];
    expect(stone.length).toBeGreaterThan(3);
    for (const m of not) expect(m.userData.emissive).toBeGreaterThan(0);
    for (const m of stone) expect(m.uniforms.uStoneBody).toBeDefined();
  });
});
