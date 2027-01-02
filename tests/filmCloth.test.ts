/**
 * What the people of the films wear, as cloth (render/film/clothNet.ts, clothCut.ts, filmCloth.ts), without a picture: the surface through a net goes through where it should, corners
 * bound to it lie where they lay, and the investigator's sleeves are cut to his arms (the coats of the others: filmCoats.test.ts).
 */

import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { bind, layOver, rim, rimOf, type NetShape } from '../src/render/film/clothNet';
import { actor } from '../src/render/film/filmCast';
import { giveHand, readHand } from '../src/render/film/handModel';
import { bonesNow } from '../src/render/figureBones';
import { loadFigureModels } from '../src/render/figureModels';
import { skinInto, skinPoint } from '../src/render/figureSkinMath';

vi.mock('../src/render/film/fine', async (own) => {
  const { createWorldMaterial } = await import('../src/render/worldMaterial');
  const { DataTexture } = await import('three');
  const picture = (): THREE.Texture => new DataTexture(new Uint8Array(4).fill(128), 1, 1);
  return { ...(await own<object>()), fineMaterial: () => createWorldMaterial({ texture: 'cloth' }), finePicture: picture, grainPicture: picture, grained: () => undefined, detailed: () => undefined }; // (its pictures come to a page, and there is none)
});

beforeAll(async () => {
  const film = (name: string): ArrayBuffer => Uint8Array.from(readFileSync(`public/film/${name}.bin`)).buffer;
  for (const kind of ['hand', 'glove'] as const) giveHand(kind, readHand(film(kind)));
  vi.stubGlobal('fetch', async (url: string) => new Response(Uint8Array.from(readFileSync(`public/film/people/${url.split('/').pop()}`)).buffer));
  try {
    await loadFigureModels(['investigator']);
  } finally {
    vi.unstubAllGlobals();
  }
});

/** A tube of radius 0.06 and 0.4 long. */
const TUBE: NetShape = { cols: 24, rows: 20, closed: true };
const tube = (): Float32Array => Float32Array.from({ length: TUBE.cols * TUBE.rows * 3 }, (_, i) => {
  const [n, k] = [Math.floor(i / 3), i % 3];
  const [a, y] = [((n % TUBE.cols) / TUBE.cols) * 2 * Math.PI, (Math.floor(n / TUBE.cols) / (TUBE.rows - 1)) * 0.4];
  return [0.06 * Math.cos(a), y, 0.06 * Math.sin(a)][k];
});

describe('a net of cloth', () => {
  it('carries what is bound to it, and gives it back where the net rests', () => {
    const net = rimOf(TUBE);
    rim(TUBE, tube(), net);
    const points: number[] = [];
    const ways: number[] = [];
    for (let i = 0; i < 200; i++) {
      const [a, y, r] = [i * 2.4, 0.4 * ((i * 0.618) % 1), 0.055 + 0.012 * ((i * 0.27) % 1)];
      points.push(r * Math.cos(a), y, r * Math.sin(a));
      ways.push(Math.cos(a), 0, Math.sin(a));
    }
    const b = bind(TUBE, net, points, ways, (n) => [((n * 2.4) / (2 * Math.PI)) * TUBE.cols, ((n * 0.618) % 1) * (TUBE.rows - 1)]);
    const [at, way] = [new Float32Array(points.length), new Float32Array(points.length)];
    layOver(b, net, at, way);
    points.forEach((x, i) => expect(at[i]).toBeCloseTo(x, 4));
    ways.forEach((x, i) => expect(way[i]).toBeCloseTo(x, 4));
    // turned a quarter about z and moved, as a whole
    rim(TUBE, tube().map((_, i, all) => (i % 3 === 0 ? -all[i + 1] : i % 3 === 1 ? all[i - 1] + 1 : all[i])), net);
    layOver(b, net, at, way);
    for (let i = 0; i < points.length; i += 3) {
      expect(at[i]).toBeCloseTo(-points[i + 1], 4);
      expect(at[i + 1]).toBeCloseTo(points[i] + 1, 4);
      expect(way[i + 1]).toBeCloseTo(ways[i], 4);
    }
  });

  it('is carried by joints as a skin is', () => {
    const f = actor('player').f;
    f.armR.rotation.x = -0.7;
    f.elbowR.rotation.x = -1.1;
    const bones = bonesNow(f.skin!);
    const [ids, weights] = [[1, 4, 7, 9], [0.4, 0.3, 0.2, 0.1]];
    const { at, normal } = skinPoint(bones, ids, weights, [0.1, 1.2, 0.05], [0, 0, 1]);
    const [out, way] = [new Float32Array(3), new Float32Array(3)];
    skinInto(bones, ids, weights, 0, 0.1, 1.2, 0.05, out, 0, way, 0, 0, 1);
    at.forEach((x, k) => expect(out[k]).toBeCloseTo(x, 5));
    normal.forEach((x, k) => expect(way[k]).toBeCloseTo(x, 5));
  });
});

describe('the sleeves of the investigator', () => {
  it('are cut to his arms', () => {
    const a = actor('player');
    expect(a.clothes!.nets.map((n) => n.name)).toEqual(['sleeveR', 'sleeveL']);
    for (const net of a.clothes!.nets) {
      for (const x of net.rest) expect(x).not.toBeNaN();
      const round = Array.from({ length: net.rows }, (_, r) => {
        let sum = 0;
        for (let c = 0; c < net.cols; c++) {
          const [i, j] = [(r * net.cols + c) * 3, (r * net.cols + ((c + 1) % net.cols)) * 3];
          sum += Math.hypot(net.rest[i] - net.rest[j], net.rest[i + 1] - net.rest[j + 1], net.rest[i + 2] - net.rest[j + 2]);
        }
        return sum;
      });
      expect(Math.min(...round), net.name).toBeGreaterThan(0.26);
      expect(Math.max(...round), net.name).toBeLessThan(0.62);
    }
  });

  it('lie on them as they were cut, while he has not moved', () => {
    const a = actor('player');
    const skin = a.f.skin!;
    const [pos, cloth] = ['position', 'aCloth'].map((n) => skin.mesh.geometry.getAttribute(n));
    const places = Float32Array.from({ length: pos.count * 3 }, (_, i) => pos.getComponent(Math.floor(i / 3), i % 3));
    const was = places.slice();
    for (const joint of skin.bones) joint?.quaternion.identity(); // (as the body was made)
    for (const [side, arm] of [['R', a.f.armR], ['L', a.f.armL]] as const) arm.quaternion.fromArray(bonesNow(skin), skin.names.indexOf('arm' + side) * 8).invert(); // (his arms were made held out)
    a.f.root.updateMatrixWorld(true);
    a.clothes!.lay();
    a.clothes!.over(places);
    const far: number[] = [];
    for (let v = 0; v < pos.count; v++) if (cloth.getW(v) < 1) far.push(Math.hypot(places[v * 3] - was[v * 3], places[v * 3 + 1] - was[v * 3 + 1], places[v * 3 + 2] - was[v * 3 + 2]));
    far.sort((x, y) => x - y);
    expect(far.length).toBeGreaterThan(5000);
    expect(far[Math.floor(far.length * 0.9)], 'nine in ten').toBeLessThan(0.012);
  });
});
