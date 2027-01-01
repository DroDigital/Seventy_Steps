/** The investigator's own lantern in a film (render/film/ownLantern.ts): what the sets take its measures to be is what the game's has, and its fire at a moment is one fire. */
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FilmScene } from '../src/data/film';
import { momentOf } from '../src/render/film/filmSet';
import { handLamp, LAMP, lanternPieces, type LanternPieces } from '../src/render/film/ownLantern';
import { parseLantern, setLanternModel, type LanternModel } from '../src/render/lanternModel';
import { CASTER } from '../src/render/moonShadow';
import { asks, LEAST } from './shaderUniforms';

const FOOT = 0.347; // (its foot under the model's own nought)
let model: LanternModel;
let parts: LanternPieces;
beforeAll(async () => {
  const file = readFileSync('public/lantern/lantern.s7m');
  model = await parseLantern(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer);
  parts = lanternPieces(model.parts.metal);
  setLanternModel(model);
});
afterAll(() => setLanternModel(null));

/** The points of a shape that its faces use, over the lantern's foot. */
function pointsOf(g: THREE.BufferGeometry): THREE.Vector3[] {
  const at = g.getAttribute('position');
  const used = new Set(g.index ? Array.from(g.index.array) : Array.from({ length: at.count }, (_, i) => i));
  return [...used].map((v) => new THREE.Vector3().fromBufferAttribute(at, v).add(new THREE.Vector3(0, FOOT, 0)));
}
const heights = (g: THREE.BufferGeometry): [number, number] => pointsOf(g).reduce(([lo, hi], p) => [Math.min(lo, p.y), Math.max(hi, p.y)], [Infinity, -Infinity]);
const scene = (id: string): FilmScene => ({ id, set: 'desk', shots: [] }) as unknown as FilmScene;

describe('the lantern Armitage hands over', () => {
  it('is all of the game’s own, in the three parts that move apart', () => {
    const faces = Object.values(parts).map((g) => g.index!.count / 3);
    expect(faces.reduce((a, b) => a + b)).toBe(model.parts.metal.index!.count / 3);
    for (const n of faces) expect(n).toBeGreaterThan(50);
    expect(faces[0]).toBeGreaterThan(10 * faces[1]);
  });
  it('stands on its foot, and its flame stands in its globe', () => {
    expect(Math.abs(heights(parts.whole)[0])).toBeLessThan(0.001);
    const [foot, head] = heights(model.glass.globe);
    expect(LAMP.flame).toBeCloseTo(model.wick.y + FOOT, 3);
    expect(LAMP.flame).toBeGreaterThan(foot + 0.01);
    expect(LAMP.flame + 0.046).toBeLessThan(head);
  });
  it('is carried by a bail that hangs from its ears and has room for a hand over the chimney, its wire as thick as it was', () => {
    const [low, top] = heights(parts.bail);
    expect(Math.abs(top - LAMP.top)).toBeLessThan(0.003);
    expect(Math.abs(low - LAMP.ears)).toBeLessThan(0.012);
    expect(top - heights(parts.whole)[1]).toBeGreaterThan(0.05);
    const [was, is] = [model.parts.metal, parts.bail].map((g) => g.getAttribute('position'));
    const index = parts.bail.index!;
    let most = 0;
    for (let i = 0; i < index.count; i += 3) { // (a ring of it is as wide across as in the model: the shortest side of every face)
      const side = (at: THREE.BufferAttribute | THREE.InterleavedBufferAttribute): number => Math.min(...[[0, 1], [1, 2], [2, 0]].map(([a, b]) => new THREE.Vector3().fromBufferAttribute(at, index.getX(i + a)).distanceTo(new THREE.Vector3().fromBufferAttribute(at, index.getX(i + b)))));
      most = Math.max(most, Math.abs(side(is) - side(was)));
    }
    expect(most).toBeLessThan(0.0006);
  });
  it('has its wheel where his fingers find it, turning about the shaft they turn it by', () => {
    const points = pointsOf(parts.wheel);
    const middle = points.reduce((a, p) => a.add(p), new THREE.Vector3()).divideScalar(points.length);
    expect(middle.distanceTo(new THREE.Vector3(...LAMP.wheel))).toBeLessThan(0.0035);
    const shaft = new THREE.Vector3(...LAMP.shaft).normalize();
    const [along, across] = points.reduce(([a, c], p) => {
      const off = p.clone().sub(new THREE.Vector3(...LAMP.wheel));
      return [Math.max(a, Math.abs(off.dot(shaft))), Math.max(c, off.addScaledVector(shaft, -off.dot(shaft)).length())];
    }, [0, 0]);
    expect(along).toBeLessThan(across); // (a disc is thinner than it is wide)
  });
});

describe('as it stands in a set', () => {
  it('throws the shadow of its brass and its oil, and none of its clear glass or its flame', () => {
    const lamp = handLamp(new THREE.Group());
    const cast = new Map<string, boolean>();
    lamp.root.traverse((o) => o instanceof THREE.Mesh && cast.set(o.name, o.layers.isEnabled(CASTER)));
    expect(Object.fromEntries(cast)).toEqual({ whole: true, glass: false, font: true, flame: false, shutter: true, bail: true, wheel: true });
  });
  it('burns as the same fire at the same moment, however it is come to', () => {
    const [once, often] = [handLamp(new THREE.Group()), handLamp(new THREE.Group())];
    const tended = (t: number) => ({ gain: t < 3 ? 0.3 : 1, ax: Math.sin(t * 3), jolt: 1 });
    const at = (lamp: ReturnType<typeof handLamp>, t: number) => {
      const { light, at: from } = lamp.burn(momentOf(scene('a'), t, 0, 0), [1, 0.7, 0.4], tended);
      return [light, ...from.toArray()];
    };
    for (let t = 0; t < 5; t += 1 / 24) at(often, t);
    const whole = at(often, 5);
    expect(at(once, 5)).toEqual(whole);
    at(often, 1.2);
    expect(at(often, 5)).toEqual(whole);
    expect(whole[0]).toBeGreaterThan(0.8);
  });
  it('is dark and cold where its wick is down', () => {
    const lamp = handLamp(new THREE.Group());
    expect(lamp.burn(momentOf(scene('b'), 0, 0, 0), [1, 0.7, 0.4], () => ({ gain: 0 })).light).toBe(0);
    const flames: boolean[] = [];
    lamp.root.traverse((o) => o.name === 'flame' && flames.push(o.visible));
    expect(flames).toEqual([false, false, false]);
  });
  it('asks no more of a device in a film than every one gives (224 vectors, 16 samplers), with the room’s light and mirror in place of the land’s', () => {
    const { root } = handLamp(new THREE.Group());
    const programs = new Map<string, THREE.ShaderMaterial>();
    root.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined;
      if (m?.isShaderMaterial) programs.set(m.fragmentShader, m);
    });
    expect(programs.size).toBeGreaterThan(4); // (brass, the two glasses, the flame's parts)
    for (const m of programs.values()) {
      const { vectors, samplers } = asks(m.fragmentShader, new Set(Object.keys(m.defines ?? {})));
      expect(vectors, m.name).toBeLessThanOrEqual(LEAST.fragmentVectors);
      expect(samplers, m.name).toBeLessThanOrEqual(LEAST.samplers);
      for (const name of Object.keys(m.uniforms)) expect(m.uniforms[name], `${m.name}: ${name}`).toBeDefined();
    }
  });
});
