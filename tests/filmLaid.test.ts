/**
 * What was worked out ahead of time for the films (public/film/laid, tools/film_lay.mjs) still fits them (2026-12-27): every arm lies in its sleeve as it did when that was laid, so nobody has been
 * posed otherwise since without their cloth being laid anew; and nobody in them is jerked from one sixtieth of a second to the next.
 */

import { readdirSync } from 'node:fs';
import * as THREE from 'three';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { lengthOf, shotAt } from '../src/data/film';
import { FILMS } from '../src/data/films';
import { takesOf } from '../src/render/film/clothTrack';
import type { Actor } from '../src/render/film/filmCast';
import { bringAll, goer, pageless } from './filmSets';

const SCENES = Object.values(FILMS).flatMap((f) => f.scenes);
const FAR = 6; // degrees between two poses that one sleeve will do for
const HZ = 60;
const MOST = 45; // metres a second, for each second, of a joint: twice what a hand is swung with (tools/film_motion.mjs finds the least of them)
const JOINTS = /^(torso|head|elbow[RL]|hand[RL])$/;

vi.setConfig({ testTimeout: 180_000 }); // (a scene goes by in sixtieths of a second, with all who are in it: on a busy machine that takes its time)

beforeAll(async () => {
  pageless();
  await bringAll();
});
afterAll(() => void vi.unstubAllGlobals());

const turned = (o: THREE.Object3D): THREE.Quaternion => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().extractRotation(o.matrixWorld)).normalize();
const between = (a: THREE.Quaternion, b: readonly number[]): number => THREE.MathUtils.radToDeg(a.angleTo(new THREE.Quaternion().fromArray(b).normalize()));

/** How far somebody is from how they were as a net was laid on them (degrees): the arm on the trunk, and the forearm on that; under a blanket the trunk, and a thigh. */
function off({ f }: Actor, net: string, was: readonly number[]): number {
  const now = (...names: string[]): THREE.Quaternion[] => names.map((n) => turned(f.skin!.bones[f.skin!.names.indexOf(n)]!));
  if (net === 'blanket' || net === 'breath') return Math.max(...now('torso', 'legR').map((q, i) => between(q, was.slice(i * 4, i * 4 + 4))));
  const side = net.endsWith('L') ? 'L' : 'R';
  const [trunk, arm, elbow] = now('torso', `arm${side}`, `elbow${side}`);
  return Math.max(between(trunk.conjugate().multiply(arm), was.slice(0, 4)), between(arm.clone().conjugate().multiply(elbow), was.slice(4, 8)));
}

describe('who is in the films', () => {
  it('has a page that was made finer for a near lens (tools/film/people.py)', async () => {
    const seen = new Set<string>();
    for (const scene of SCENES) {
      const go = await goer(scene);
      let t = 0;
      for (const { dur } of scene.shots) {
        for (const a of go(t + dur / 2, 1 / HZ).cast?.people.values() ?? []) seen.add(a.place.userData.actor.who as string);
        t += dur;
      }
    }
    expect(readdirSync('public/film/people').sort()).toEqual([...seen].map((who) => `${who === 'player' ? 'investigator' : who}.jpg`).sort());
  });
});

describe('what was laid ahead of time for the films', () => {
  it.each(SCENES.map((s) => [s.id, s] as const))('fits them as they are: %s', async (id, scene) => {
    const go = await goer(scene);
    const stale: string[] = [];
    const all = takesOf(id).flatMap((k) => (k.pose ?? []).map(([t, ...was]) => ({ who: k.who, net: k.net, t, was })));
    for (const t of [...new Set(all.map((p) => p.t))].sort((a, b) => a - b)) {
      const { cast } = go(t, 1 / HZ);
      for (const { who, net, was } of all.filter((p) => p.t === t)) {
        const much = off(cast!.people.get(who)!, net, was);
        if (much > FAR) stale.push(`${who}'s ${net} at ${t.toFixed(1)} s: ${much.toFixed(0)} degrees`);
      }
    }
    expect(stale, `node tools/film_lay.mjs ${id}`).toEqual([]);
  });

  it.each(SCENES.map((s) => [s.id, s] as const))('and nobody in them is jerked: %s', async (_id, scene) => {
    const go = await goer(scene);
    const ways = new Map<string, number[][]>();
    const jerked: string[] = [];
    const p = new THREE.Vector3();
    let shown = -1;
    for (let n = 0; n / HZ < lengthOf(scene); n++) {
      const t = n / HZ;
      const set = go(t, 1 / HZ);
      const { index } = shotAt(scene, t);
      if (index !== shown) ways.clear();
      shown = index;
      for (const [who, a] of set.cast?.people ?? []) {
        if (!a.place.visible || !a.f.skin) continue;
        a.f.skin.names.forEach((name, i) => {
          if (!JOINTS.test(name) || !a.f.skin!.bones[i]) return;
          const way = ways.get(`${who} ${name}`) ?? [];
          ways.set(`${who} ${name}`, way);
          way.push([t, ...p.setFromMatrixPosition(a.f.skin!.bones[i]!.matrixWorld).toArray()]);
          if (way.length > 3) way.shift();
          if (way.length < 3 || way[2][0] - way[0][0] > 2.5 / HZ) return;
          const much = Math.hypot(...[1, 2, 3].map((k) => way[0][k] - 2 * way[1][k] + way[2][k])) * HZ * HZ;
          if (much > MOST) jerked.push(`${who}'s ${name} at ${t.toFixed(2)} s: ${much.toFixed(0)}`);
        });
      }
    }
    expect(jerked, 'node tools/film_motion.mjs').toEqual([]);
  });
});
