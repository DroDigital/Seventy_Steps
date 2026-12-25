/**
 * The star-spawn of Cthulhu (2026-12-22, Phase 17a; docs/creature_models/star_spawn.md): it is carried low and rises to its whole height
 * the first time it makes you out (its brain's `rears`, its model's clip `sight`), it keeps its arm under the paving until the arm's end
 * has struck, and its skin's bands, its pouring arm and its emptied mantle (its morphs) are each seen in the one clip they belong to.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { Entity } from '../src/core/ecs';
import { yawOf } from '../src/core/geom';
import { bodyOf } from '../src/data/bodies';
import { RISEN_ARMS } from '../src/data/creatureFx';
import { PLAYER_MOVES, type HitDef, type MoveSet } from '../src/data/moves';
import { ENTITIES } from '../src/data/registry';
import { WEAPONS } from '../src/data/weapons';
import { parseModel, type CreatureModel } from '../src/render/models/modelFormat';
import { morphNames, morphShades } from '../src/render/models/modelMorphs';
import { boneMatrices, createPose, createScratch, pointOn, sampleClip } from '../src/render/models/modelPose';
import { risenLife } from '../src/render/models/modelRisen';
import { startMove } from '../src/systems/actions';
import { bladeGap, hitCentre } from '../src/systems/combat';
import type { Game } from '../src/systems/components';
import { creatureModel, spawnCreature, toCombatant } from '../src/systems/creatures';
import { createGame } from '../src/systems/game';
import { place, steps } from './helpers';

const DEF = ENTITIES.find((d) => d.id === 'star_spawn')!;
const MOVES = toCombatant(DEF).moves;
const RISES = DEF.behavior.params!.rears!;
const model = (() => {
  const b = readFileSync(join(__dirname, '..', 'public', 'creatures', 'models', 'star_spawn.s7m'));
  return parseModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
})();

/** It at one end, the investigator before it out of its blows' reach; the acts its body is bid are written down. */
function met(gap: number): { g: Game; it: Entity; acts: string[] } {
  const g = createGame({ creature: 'star_spawn' });
  const it = [...g.ecs.c.model].find(([, m]) => m === creatureModel('star_spawn'))![0];
  const acts: string[] = [];
  g.events.on('BodyAct', ({ entity, act }) => void (entity === it && acts.push(act)));
  place(g, it, 4, -4, 0);
  place(g, g.player.id, 4, -4 + gap, Math.PI);
  g.ecs.c.health.get(g.player.id)!.immortal = true;
  return { g, it, acts };
}

describe('the star-spawn', () => {
  it('stands and rises to its height the first time it makes you out, its face to you, and only then comes on', () => {
    const { g, it: id, acts } = met(8);
    const br = g.ecs.c.brain.get(id)!;
    for (let f = 0; f < 240 && br.state !== 'engage'; f++) steps(g, 1);
    expect(br.state).toBe('engage');
    expect(acts).toEqual(['sight']);
    const from = { ...g.ecs.c.transform.get(id)!.pos };
    steps(g, RISES - 4);
    const tr = g.ecs.c.transform.get(id)!;
    const you = g.ecs.c.transform.get(g.player.id)!.pos;
    expect(Math.hypot(tr.pos.x - from.x, tr.pos.z - from.z), 'it stands').toBeLessThan(0.1);
    expect(g.ecs.c.actor.get(id)!.move, 'it strikes no blow').toBeNull();
    expect(Math.cos(tr.yaw - yawOf(you.x - tr.pos.x, you.z - tr.pos.z)), 'it looks at you').toBeGreaterThan(0.98);
    let came = false;
    for (let f = 0; f < 300 && !came; f++) {
      steps(g, 1);
      came = Math.hypot(tr.pos.x - from.x, tr.pos.z - from.z) > 0.3 || g.ecs.c.actor.get(id)!.move !== null;
    }
    expect(came, 'then it comes').toBe(true);
    expect(acts).toEqual(['sight']);
  });

  it('stands to look no longer once it is struck', () => {
    const { g, it: id } = met(8);
    const br = g.ecs.c.brain.get(id)!;
    for (let f = 0; f < 240 && br.state !== 'engage'; f++) steps(g, 1);
    expect(br.rearing).toBeGreaterThan(0);
    g.events.emit('Hit', { attacker: g.player.id, target: id, outcome: 'hit', damage: 1 });
    expect(br.rearing).toBe(0);
  });

  it('does not rise again when it finds what it had lost', () => {
    const { g, it: id, acts } = met(8);
    const br = g.ecs.c.brain.get(id)!;
    Object.assign(br, { state: 'search', searching: 200, target: g.player.id, aware: 1 });
    steps(g, 4);
    expect(br.state).toBe('engage');
    expect(br.rearing ?? 0).toBe(0);
    expect(acts).toEqual([]);
  });

  it('leaves its arm under the paving until its end has come up', () => {
    const m = MOVES.spawn_reach;
    const strikes = m.marks!.frame + m.marks!.delay;
    expect(m.frames).toBeGreaterThan(strikes + 24);
    const under = model.anchors.findIndex((a) => a.name === 'armL_tip');
    const clip = model.clips.get('spawn_reach')!;
    for (const f of [m.marks!.frame, (m.marks!.frame + strikes) / 2, strikes]) expect(height(clip.name, f, under), `at ${f}`).toBeLessThan(0);
    expect(height(clip.name, 0, under)).toBeGreaterThan(0);
    expect(height(clip.name, clip.frames, under)).toBeGreaterThan(0);
    const out = Array.from({ length: clip.frames - strikes }, (_, i) => strikes + i).find((f) => height(clip.name, f, under) > 0)!;
    expect(out, 'drawn out at its body only once it has gone down where it rose').toBeGreaterThanOrEqual(strikes + Math.floor(risenLife(RISEN_ARMS.star_spawn) * 60));
  });

  it('is met by every blow the investigator has from every side, at rest, in the midst of its own blows and after them', () => {
    const g = createGame();
    const blows: HitDef[] = [PLAYER_MOVES as MoveSet, ...Object.values(WEAPONS).map((w) => w.moves as MoveSet)].flatMap((set) => Object.values(set).flatMap((m) => m.hit ?? []));
    const feet = { x: 0, y: 0, z: 0 };
    const away = bodyOf(DEF).radius + 0.4; // (as near as its body lets one stand)
    const poses: [string, number][] = [['', 0], ...Object.entries(MOVES).filter(([name]) => name.startsWith('spawn_')).flatMap(([name, m]): [string, number][] => [0.3, 0.6, 0.85].map((k) => [name, Math.round(m.frames * k)]))];
    expect(poses.length).toBeGreaterThan(20);
    for (const [move, frame] of poses) {
      for (let side = 0; side < 16; side++) {
        const e = spawnCreature(g, 'star_spawn', { x: 0, z: away, yaw: Math.PI + (side * Math.PI) / 8 })!;
        const a = g.ecs.c.actor.get(e)!;
        if (move) {
          startMove(a, move);
          a.frame = frame;
        }
        for (const hit of blows) {
          const gap = Math.min(...[0, 0.25, 0.5, 0.75].map((p) => {
            const { gap2, radius } = bladeGap(g, e, feet, hit, hitCentre(feet, 0, hit, p), hitCentre(feet, 0, hit, p + 0.25));
            return Math.sqrt(gap2) - radius - hit.radius;
          }));
          expect(gap, `${move || 'at rest'} ${frame}, side ${side} of 16`).toBeLessThanOrEqual(0);
        }
        g.ecs.despawn(e);
      }
    }
  });

  it('is carried under three and a half metres and rises past four', () => {
    const crown = model.anchors.findIndex((a) => a.name === 'crown');
    const most = (name: string) => Math.max(...Array.from({ length: Math.floor(model.clips.get(name)!.frames / 4) + 1 }, (_, i) => height(name, i * 4, crown)));
    for (const name of ['idle', 'walk', 'run', 'turn']) expect(most(name), name).toBeLessThan(3.5);
    for (const name of ['sight', 'spawn_fall']) expect(most(name), name).toBeGreaterThan(4);
    expect(model.clips.get('sight')!.frames).toBe(RISES);
  });

  it('shows its bands in its thought, its swelling arm in its reach and its emptied mantle in its death, and nowhere else', () => {
    const names = morphNames(model);
    expect(names).toEqual(['band0', 'band1', 'band2', 'band3', 'pour', 'sag', 'swell0', 'swell1', 'swell2']);
    const own: Record<string, string> = { band: 'spawn_dream', pour: 'spawn_reach', swell: 'spawn_reach', sag: 'death' };
    const pose = createPose(model.bones.length);
    for (const [name, clip] of model.clips) {
      const most = names.map(() => 0);
      for (let f = 0; f <= clip.frames; f += 2) {
        sampleClip(clip, f, pose);
        names.forEach((_, i) => (most[i] = Math.max(most[i], pose.morph[i])));
      }
      names.forEach((n, i) => {
        if (own[n.replace(/\d/, '')] === name) expect(most[i], `${n} in ${name}`).toBeGreaterThan(0.5);
        else expect(most[i], `${n} in ${name}`).toBeLessThan(0.01);
      });
    }
    const shades = morphShades(model)!;
    expect(shades.slice(0, 4).every((s) => s > 0), 'its bands darken').toBe(true);
    sampleClip(model.clips.get('death')!, model.clips.get('death')!.frames, pose);
    expect(pose.morph[names.indexOf('sag')], 'it stays down').toBeGreaterThan(0.9);
  });
});

/** How high the anchor stands on frame `f` of a clip. */
function height(clip: string, f: number, anchor: number): number {
  const m: CreatureModel = model;
  const pose = createPose(m.bones.length);
  sampleClip(m.clips.get(clip)!, f, pose);
  const mats = new Float32Array(m.bones.length * 12);
  boneMatrices(m, pose, { x: 0, y: 0, z: 0, yaw: 0, scale: 1 }, createScratch(m.bones.length), mats, 0);
  const at = { x: 0, y: 0, z: 0 };
  pointOn(mats, 0, m.anchors[anchor].bone, m.anchors[anchor].at, at);
  return at.y;
}
