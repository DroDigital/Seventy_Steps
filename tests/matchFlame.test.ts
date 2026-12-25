/**
 * The match a lamp is lit with (render/matchFlame.ts). It was a stick with a head that glowed from the moment it was in his hand: struck along his belt it now takes fire,
 * flares, burns down to a small flame as he bows to the lamp with it, and is shaken out (2026-12-23). And no match is struck to lift the bar of a door, which is
 * worked with the same motions.
 */
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { createActorViews } from '../src/render/actorViews';
import { createLooseFires, kindled, putOutLooseFires } from '../src/render/looseFires';
import { matchAt } from '../src/render/matchFlame';
import { PLAYER_MOVES } from '../src/data/moves';
import { place, scriptedGame } from './helpers';

/** Every frame of `move`: the flames drawn (his lantern's own is always one), the match's head in the world, whether it is seen in his hand, and the lights there are. */
function played(move: 'kindle' | 'unbar') {
  const { g, player } = scriptedGame();
  for (const id of g.ecs.c.model.keys()) if (id !== player) g.ecs.c.model.delete(id);
  place(g, player, 0, 0, 0);
  const a = g.ecs.c.actor.get(player)!;
  const [scene, batch] = [new THREE.Scene(), new THREE.Scene()];
  const [views, fires] = [createActorViews(scene, g), createLooseFires(batch)];
  const geo = (batch.children[0] as THREE.Mesh).geometry as THREE.InstancedBufferGeometry;
  const eye = new THREE.Vector3(0, 1.6, 3);
  views.update(0, 0);
  fires.update(eye, 0);
  a.move = move;
  return Array.from({ length: PLAYER_MOVES[move].frames }, (_, frame) => {
    a.frame = frame;
    const time = (frame + 1) / 60;
    views.update(0, time);
    fires.update(eye, time);
    const match = scene.getObjectByName('prop:match') as THREE.Mesh;
    match.updateWorldMatrix(true, false);
    const p = match.geometry.getAttribute('position');
    const head = new THREE.Vector3(0, Infinity, 0); // the end of it that is farthest down his hand
    for (let i = 0; i < p.count; i++) if (p.getY(i) < head.y) head.fromBufferAttribute(p, i);
    match.localToWorld(head);
    const f = geo.getAttribute('aFlame');
    return { frame, held: match.visible, head, lights: [...kindled()].length, flames: Array.from({ length: geo.instanceCount }, (_, i) => ({ at: new THREE.Vector3(f.getX(i), f.getY(i), f.getZ(i)), h: f.getW(i) })) };
  });
}

describe('the match', () => {
  afterEach(putOutLooseFires);

  it('is dark till it is struck, flares, burns small, and is out before it leaves his hand', () => {
    expect(matchAt(0)).toBe(0);
    expect(matchAt(5)).toBe(0); // (the stroke down the belt is from the fifth frame to the seventh)
    const heights = Array.from({ length: 41 }, (_, f) => matchAt(f));
    const flare = heights.indexOf(Math.max(...heights));
    expect(flare).toBeGreaterThanOrEqual(7);
    expect(flare).toBeLessThanOrEqual(12);
    for (let f = 14; f <= 25; f++) { // (at the twenty-fifth it is still in the lamp)
      expect(heights[f]!, `frame ${f}`).toBeGreaterThan(0.025);
      expect(heights[f]!, `frame ${f}`).toBeLessThan(heights[flare]!);
    }
    expect(matchAt(29)).toBe(0);
    for (let f = 0; f < 40; f++) expect(Math.abs(heights[f + 1]! - heights[f]!), `frame ${f}`).toBeLessThan(0.05); // (nothing leaps)
  });

  it('a lamp lit: its flame stands on its head, wherever his hand has it, and lights him a little', () => {
    const frames = played('kindle');
    for (const f of frames) {
      const h = matchAt(f.frame);
      expect(f.flames.length, `frame ${f.frame}`).toBe(h > 0 ? 2 : 1);
      expect(f.lights, `frame ${f.frame}`).toBe(h > 0 ? 1 : 0);
      if (h > 0) {
        expect(f.held, `frame ${f.frame}`).toBe(true);
        const its = f.flames.find((q) => Math.abs(q.h - h) < 1e-5);
        expect(its, `frame ${f.frame}: as tall as a match's`).toBeDefined();
        expect(its!.at.distanceTo(f.head), `frame ${f.frame}`).toBeLessThan(0.025);
      }
    }
    expect(frames.filter((f) => f.flames.length > 1).length).toBeGreaterThan(15);
  });

  it('a bar lifted: the same motions, and nothing in his hand', () => {
    const frames = played('unbar');
    expect(frames.every((f) => !f.held && f.flames.length === 1 && f.lights === 0)).toBe(true);
  });
});
