/**
 * The people of the films (render/film/filmCast.ts and what poses them), without a picture: every one the sets ask for is built on their own baked
 * body, a hand gets to what it holds and no wrist or neck goes further than one does, feet stay where they are planted, an empty-handed walk swings its arms, the coat of whoever sits lies
 * over their knees, and nobody is ever quite still.
 */

import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { KEEP, OPENING_CAST } from '../src/data/demoContent';
import { npcLook } from '../src/data/npcLooks';
import { forgetBodies } from '../src/render/film/bodies';
import { actor, type Actor } from '../src/render/film/filmCast';
import { alive } from '../src/render/film/filmLife';
import { lookAt, sit, stand, walk } from '../src/render/film/filmPoses';
import { hold, plant, wristStrain } from '../src/render/film/filmReach';
import { giveHand, readHand } from '../src/render/film/handModel';
import { giveMoves, readMoves } from '../src/render/film/moves';
import { strain } from '../src/render/film/necks';
import { letGo, matter } from '../src/render/film/setKit';
import { loadFigureModels } from '../src/render/figureModels';
import { HANGS } from '../src/render/lanternBulk';
import { parseLantern, setLanternModel } from '../src/render/lanternModel';
import { createTexture, worldUniforms } from '../src/render/worldMaterial';

const CAST = [...KEEP.npcs, ...OPENING_CAST];

vi.mock('../src/render/film/fine', async (own) => {
  const { createWorldMaterial } = await import('../src/render/worldMaterial');
  const { DataTexture } = await import('three');
  const picture = (): THREE.Texture => new DataTexture(new Uint8Array(4).fill(128), 1, 1);
  return { ...(await own<object>()), fineMaterial: () => createWorldMaterial({ texture: 'cloth' }), finePicture: picture, grainPicture: picture, grained: () => undefined, detailed: () => undefined }; // (its pictures come to a page, and there is none here)
});

beforeAll(async () => {
  const film = (name: string): ArrayBuffer => Uint8Array.from(readFileSync(`public/film/${name}.bin`)).buffer;
  for (const kind of ['hand', 'glove'] as const) giveHand(kind, readHand(film(kind)));
  giveMoves(readMoves(film('motion')));
  vi.stubGlobal('fetch', async (url: string) => new Response(Uint8Array.from(readFileSync(`public/film/people/${url.split('/').pop()}`)).buffer));
  try {
    await loadFigureModels(['investigator', ...CAST]);
  } finally {
    vi.unstubAllGlobals();
  }
});

const where = (o: THREE.Object3D): THREE.Vector3 => o.getWorldPosition(new THREE.Vector3());
/** As they are at a moment, breathing. */
function at(a: Actor, time: number): Actor {
  stand(a, time);
  alive(a, time, 3);
  a.place.updateMatrixWorld(true);
  return a;
}

describe('the people of the films', () => {
  it('stands each in the body made for them, in either edition', () => {
    for (const id of CAST) {
      expect(npcLook(id), id).toBeDefined();
      expect(actor(id).f.skin?.fitted, id).toBe(true);
    }
    expect(actor('player').f.skin?.fitted).toBe(true);
  });

  it('has nothing on anybody that the world lays on them as they live there: no stain, no stone, no rime, no oil on a blade', () => { // (one after another came with an end of 1, which is how three makes a vector of four, and the investigator sat in the films soaked in black, and then frozen)
    for (const who of ['player', ...CAST]) {
      for (const m of actor(who).f.materials) {
        for (const [name, its] of Object.entries(m.uniforms)) {
          if (its === worldUniforms[name as keyof typeof worldUniforms] || !(its.value instanceof THREE.Vector4)) continue;
          expect(its.value.toArray(), `${who}: ${name}, which nobody has laid`).not.toEqual([0, 0, 0, 1]);
        }
      }
    }
  });

  it('reads no texture of the world’s any smoother for having been in a film', () => {
    const cloth = createTexture('cloth', 1);
    actor('peaslee');
    actor('player');
    expect([cloth.magFilter, cloth.minFilter, cloth.anisotropy]).toEqual([THREE.NearestFilter, THREE.NearestMipmapNearestFilter, 1]);
  });

  it('lets go of a person’s own page and joints with the set, and keeps what the sets share', () => {
    forgetBodies(); // (whoever comes a second time wears the page of the first: bodies.ts)
    const a = actor('peaslee');
    const own = a.f.skin!.mesh.material as THREE.ShaderMaterial;
    const shared = matter('cloth');
    const root = new THREE.Group();
    root.add(a.place, new THREE.Mesh(new THREE.BufferGeometry(), shared));
    const gone: string[] = [];
    (own.uniforms.uMap.value as THREE.Texture).addEventListener('dispose', () => gone.push('page'));
    (own.uniforms.uBones.value as THREE.Texture).addEventListener('dispose', () => gone.push('joints'));
    shared.addEventListener('dispose', () => gone.push('shared'));
    letGo(root);
    expect(gone.sort()).toEqual(['joints', 'page']);
  });

  it('puts a hand where what it holds is', () => {
    for (const who of ['player', 'peaslee', 'willett']) {
      const a = at(actor(who), 1);
      for (const side of ['R', 'L'] as const) {
        const s = side === 'R' ? -1 : 1;
        for (const [x, y, z] of [[0.12, 1.15, 0.38], [0.3, 1.35, 0.25], [0.2, 0.95, 0.3]]) {
          const to = new THREE.Vector3(s * x, y, z);
          a.hands[side].shape('loose');
          hold(a, side, { at: to, by: 'palm', palm: [0, 1, 0], along: [0, 0, 1] });
          a.place.updateMatrixWorld(true);
          expect(a.hands[side].wrist.localToWorld(a.hands[side].at('palm').clone()).distanceTo(to), `${who} ${side} ${x} ${y} ${z}`).toBeLessThan(0.012);
        }
      }
    }
  });

  it('asks no wrist and no neck for more than one has, whatever a hand is put to and wherever they look', () => {
    for (const who of ['player', 'willett']) {
      const a = at(actor(who), 1);
      for (const [x, y, z] of [[0.12, 1.15, 0.38], [-0.2, 0.9, 0.3], [0.45, 1.5, 0.1]])
        for (const along of [[0, 1, 0], [0, -1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, -1]] as const) {
          hold(a, 'R', { at: [-x, y, z], palm: [0.2, -0.3, 1], along });
          expect(wristStrain(a.f.handR).bend, `${who}, at ${x} ${y} ${z}, along ${along}`).toBeLessThanOrEqual(1);
        }
      for (const [x, y, z] of [[0, 0, 0.3], [0, 4, 0.2], [3, 1.5, -2], [-2, 0, -3]]) {
        stand(a, 1);
        lookAt(a, x, y, z);
        alive(a, 1, 3);
        expect(strain(a.f.head), `${who}, looking to ${x} ${y} ${z}`).toBeLessThanOrEqual(1.001);
      }
    }
  });

  it('leaves the lantern of his kit in the world, and all else that he has by him', async () => { // (the game has its model before any film: its brass, drawn by a program of its own, let none of them begin)
    setLanternModel(await parseLantern(Uint8Array.from(readFileSync('public/lantern/lantern.s7m')).buffer));
    try {
      const { f } = actor('player');
      expect(f.lamp, 'the lantern he has').toBeDefined();
      const meshes: THREE.Mesh[] = [];
      f.root.traverse((o) => o instanceof THREE.Mesh && meshes.push(o));
      expect(meshes.filter((o) => o.userData.lantern).map((o) => o.name)).toEqual([]);
      expect(f.skin!.hangs!(new Float32Array(HANGS)), 'whether his coat is pressed in where it would hang').toBe(false);
      const drawn = new Set(meshes.map((o) => o.material as THREE.ShaderMaterial));
      for (const m of f.materials) expect('FILM' in m.defines, drawn.has(m) ? 'what a film draws of him' : 'what it does not').toBe(drawn.has(m));
    } finally {
      setLanternModel(null);
    }
  });

  it('walks with empty arms that hang at the sides and swing against the legs', () => {
    const a = actor('player');
    const [hands, feet] = [[], []] as number[][];
    for (let gone = 0; gone < 1.4; gone += 0.1) {
      walk(a, gone, 0.95, gone);
      a.place.updateMatrixWorld(true);
      const [r, l, footR, footL] = [a.f.handR, a.f.handL, a.f.footR!, a.f.footL!].map(where);
      for (const [hand, s] of [[r, -1], [l, 1]] as const) {
        expect(s * hand.x, `a hand at ${gone}`).toBeGreaterThan(0.2); // clear of the coat
        expect(hand.y, `a hand at ${gone}`).toBeLessThan(1.02); // and down by it
      }
      hands.push(r.z - l.z);
      feet.push(footR.z - footL.z);
    }
    expect(Math.max(...feet) - Math.min(...feet)).toBeGreaterThan(0.7);
    expect(Math.max(...hands) - Math.min(...hands)).toBeGreaterThan(0.3);
    expect(hands.reduce((sum, h, i) => sum + h * feet[i], 0)).toBeLessThan(0);
  });

  it('lays his coat over his knees as he sits, and no knee comes through it', () => {
    const a = actor('player');
    for (const time of [1, 3]) {
      sit(a, time, { height: 0.475 });
      a.coat!(time, true);
      const { now } = a.f.skin!.coat!;
      const nodes = Array.from({ length: now.length / 3 }, (_, i) => new THREE.Vector3().fromArray(now, 3 * i));
      expect(nodes.every((p) => Number.isFinite(p.x + p.y + p.z))).toBe(true);
      for (const [knee, foot, sheet] of [[a.f.kneeR, a.f.footR!, 0], [a.f.kneeL, a.f.footL!, 1]] as const) {
        const [k, f] = [where(knee), where(foot)];
        const its = nodes.slice((sheet * nodes.length) / 2, ((sheet + 1) * nodes.length) / 2);
        const [shin, near] = [new THREE.Line3(k, f), new THREE.Vector3()];
        for (const p of its) expect(shin.closestPointToPoint(p, true, near).distanceTo(p), `a node off the ${sheet ? 'left' : 'right'} shin`).toBeGreaterThan(0.075);
        const over = its.filter((p) => p.z > k.z && p.distanceTo(k) < 0.24);
        expect(over.length, 'nodes past the knee').toBeGreaterThan(1);
      }
    }
  });

  it('keeps a planted foot where it is while they shift about it', () => {
    const a = actor('player');
    const steps = [0, 1.3, 2.9, 4.4].map((time) => {
      at(a, time);
      plant(a, 'R', -0.12, 0, 0.1);
      a.place.updateMatrixWorld(true);
      return where(a.f.footR!);
    });
    for (const p of steps) expect(p.distanceTo(steps[0])).toBeLessThan(0.004);
  });

  it('never leaves anyone stiff: the head, the chest and the hands move from one second to the next', () => {
    for (const who of ['player', 'peaslee']) {
      const a = actor(who);
      for (const pose of [(t: number) => stand(a, t), (t: number) => sit(a, t, { height: 0.46 })]) {
        for (let t = 0; t < 12; t += 2) {
          const seen = [t, t + 0.8].map((time) => {
            pose(time);
            alive(a, time, 3);
            a.place.updateMatrixWorld(true);
            return [a.f.head, a.f.chest ?? a.f.torso, a.hands.R.wrist].map((o) => new THREE.Matrix4().copy(o.matrixWorld).elements);
          });
          seen[0].forEach((was, i) => expect(Math.hypot(...was.map((v, k) => v - seen[1][i][k])), `${who} at ${t}, part ${i}`).toBeGreaterThan(0.0004));
        }
      }
    }
  });
});
