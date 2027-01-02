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
import { placesNow } from '../src/render/figureBones';
import { TONED } from '../src/render/film/tones';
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
  it('has a body of the films’ own, and on it the picture it was made with (tools/film/originals.py)', async () => {
    const seen = new Set<string>();
    for (const scene of SCENES) {
      const go = await goer(scene);
      let t = 0;
      for (const { dur } of scene.shots) {
        for (const a of go(t + dur / 2, 1 / HZ).cast?.people.values() ?? []) seen.add(a.place.userData.actor.who as string);
        t += dur;
      }
    }
    const own = [...seen].map((who) => (who === 'player' ? 'investigator' : who));
    expect(readdirSync('public/film/people').sort()).toEqual(['CREDITS.md', ...own.flatMap((who) => [`${who}.jpg`, `${who}.s7m`, `${who}.tones.bin`])].sort());
    expect([...TONED].sort()).toEqual(own.sort());
  });
});

describe('who sleeps in the ward', () => {
  it('wears a shirt that ends at the edge of the sheet turned down over them: under it there is none to come through (2027-01-01)', async () => { // (the cut was made before anybody knew where the beds stand, and cut nothing)
    const scene = SCENES.find((s) => s.id === 'ward')!;
    const { cast, root } = (await goer(scene, new Map()))(2, 1 / HZ); // (a ward of its own: the morning's has been cut to the morning's sheets)
    const { ASLEEP, sleeper } = await import('../src/render/film/sleepers');
    const beds: THREE.Object3D[] = [];
    root.traverse((o) => void (o.userData.blanket && beds.push(o)));
    expect(beds.length).toBeGreaterThan(8);
    const p = new THREE.Vector3();
    for (const bed of beds) {
      const a = cast!.people.get(bed.userData.blanket.who as string)!;
      const edge = (bed.children.find((o) => o.name === 'cloth') as THREE.Mesh).geometry.getAttribute('position');
      const own = a.f.torso.getObjectByName('nightshirt')?.children[0] as THREE.Mesh | undefined;
      if (own) { // (the one who is looked at closely has a shirt made for it, over what is left of theirs: that reaches the sheet, goes on under it, and there lies lower than it)
        const sheet = new THREE.Mesh((bed.children.find((o) => o.name === 'cloth') as THREE.Mesh).geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
        const [pos, ray] = [own.geometry.getAttribute('position'), new THREE.Raycaster()];
        const into = bed.matrixWorld.clone().invert().multiply(own.matrixWorld);
        let [reach, through] = [-Infinity, -Infinity];
        for (let v = 0; v < pos.count; v += 23) {
          p.fromBufferAttribute(pos, v).applyMatrix4(into);
          const over = p.z - edge.getZ(56);
          reach = Math.max(reach, over);
          if (over < 0.01) continue;
          ray.set(new THREE.Vector3(p.x, p.y + 0.3, p.z), new THREE.Vector3(0, -1, 0));
          const hit = ray.intersectObject(sheet)[0];
          if (hit) through = Math.max(through, p.y - hit.point.y);
        }
        expect(reach, `${bed.userData.blanket.who}, whether it reaches it`).toBeGreaterThan(0.02);
        expect(through, `${bed.userData.blanket.who}, how far through the sheet`).toBeLessThan(0);
        continue;
      }
      const { mesh, root: its } = a.f.skin!;
      const places = placesNow(a.f.skin!, mesh.geometry);
      a.clothes!.over(places);
      const worn = mesh.geometry.getAttribute('aWorn');
      const toBed = bed.matrixWorld.clone().invert().multiply(its.matrixWorld);
      const made = sleeper(ASLEEP[Number(bed.userData.blanket.who.slice(3))]!).f.skin!.mesh.geometry.getAttribute('position').count; // (how many corners there were before the cut; its own come after them)
      let far = -Infinity;
      for (const v of new Set(mesh.geometry.index!.array as Iterable<number>)) {
        if (v >= made || worn.getX(v) < 0.5) continue; // (the points of the cut itself lie on it; a neck goes on under the sheet, and a beard lies on it)
        p.fromArray(places, v * 3).applyMatrix4(toBed);
        for (let u = 1; u < 113; u++) { // (the sheet's own first row)
          const k = (p.x - edge.getX(u - 1)) / (edge.getX(u) - edge.getX(u - 1));
          if (k >= 0 && k <= 1) {
            far = Math.max(far, p.z - THREE.MathUtils.lerp(edge.getZ(u - 1), edge.getZ(u), k));
            break;
          }
        }
      }
      expect(far, `${bed.userData.blanket.who}, how far under the sheet`).toBeLessThan(0.02);
      expect(far, `${bed.userData.blanket.who}, whether it reaches it`).toBeGreaterThan(-0.06);
    }
  });

  it.each([['ward', 2], ['woken', 4.5]] as const)('has the mattress under the blanket, and none of it comes out through that (2027-01-02: all along the beds its edges did): %s', async (id, t) => {
    const { MATTRESS: { wide, long, low, top, round } } = await import('../src/render/film/furnish');
    /** How deep in the mattress a place is, metres, its edges cut off as `slab` cuts them. */
    const deep = (x: number, y: number, z: number): number => {
      const [a, b, c] = [wide - Math.abs(x), (top - low) / 2 - Math.abs(y - (top + low) / 2), long - Math.abs(z)];
      return Math.min(a, b, c, ...[a + b, b + c, c + a].map((two) => (two - round) / Math.SQRT2));
    };
    const { root } = (await goer(SCENES.find((s) => s.id === id)!, new Map()))(t, 1 / HZ);
    const through: string[] = [];
    let beds = 0;
    root.traverse((bed) => {
      if (!bed.userData.blanket) return;
      beds++;
      for (const cloth of bed.children.filter((o) => o.name === 'wool' || o.name === 'cloth') as THREE.Mesh[]) {
        const at = cloth.geometry.getAttribute('position');
        const rows = (at.count + 4 - 2 * 113) / (2 * 113 + 2); // (113 points across on either side, its upper one first, and once about its hem)
        let most = 0;
        for (let v = 0; v < 113 * rows; v++) most = Math.max(most, deep(at.getX(v), at.getY(v), at.getZ(v)));
        if (most > 0.002) through.push(`${bed.userData.blanket.who}'s ${cloth.name}: ${(most * 1000).toFixed(0)} mm`);
      }
    });
    expect(beds).toBeGreaterThan(8);
    expect(through).toEqual([]);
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
