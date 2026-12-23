/** What a mount's wheels leave on the ground and throw up from it (2026-12-23; render/wheelTracks.ts, wheelDust.ts, data/trackTuning.ts). */
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { TRACK_LOOKS, TRACKS } from '../src/data/trackTuning';
import { createHoofFx } from '../src/render/hoofFx';
import type { Particles, ParticleSpec } from '../src/render/particles';
import { ROLLING, type Contact } from '../src/render/rolling';
import { raisedBy, type Roll } from '../src/render/wheelDust';
import { createWheelTracks, trackOn } from '../src/render/wheelTracks';
import { createWorldGame } from '../src/systems/game';
import type { GroundKind } from '../src/world/groundKind';

const wheel = (x: number, z: number, rubber = false, y = 0): Contact => ({ x, y, z, half: 0.03, rubber, hind: true });
const snow = () => trackOn('snow', 0, 0);
const mesh = (s: THREE.Scene): THREE.Mesh => s.getObjectByName('mount-tracks') as THREE.Mesh;
const quads = (s: THREE.Scene): number => mesh(s).geometry.drawRange.count / 6;
const attr = (s: THREE.Scene, name: string): THREE.BufferAttribute => mesh(s).geometry.getAttribute(name) as THREE.BufferAttribute;

describe('which ground keeps a track', () => {
  it('soft ground does, stone, boards and cobbles do not, and the shallows close over it', () => {
    for (const g of ['snow', 'mud', 'sand', 'grass', 'dirt', 'leaves', 'gravel', 'road'] as GroundKind[]) expect(trackOn(g, 0, 0), g).not.toBeNull();
    for (const g of ['stone', 'slab', 'cobble', 'water'] as GroundKind[]) expect(trackOn(g, 0, 0), g).toBeNull();
    expect(trackOn('snow', 0, 0)!.life).toBeGreaterThan(trackOn('grass', 0, 0)!.life);
  });

  it('rain makes earth into mud, and wheels out of the water wet a dry stone for a while', () => {
    expect(trackOn('dirt', 1, 0)!.look).toBe('mud');
    expect(trackOn('stone', 0, 1)!.look).toBe('wet');
    expect(trackOn('stone', 1, 0)!.look).toBe('wet');
    expect(trackOn('water', 1, 1)).toBeNull();
  });
});

describe('the tracks behind the wheels', () => {
  it('a ribbon lies under each wheel, on the land, its faces turned up', () => {
    const scene = new THREE.Scene();
    const land = (x: number, z: number): number => 0.2 * x + 0.1 * z;
    const t = createWheelTracks(scene, land, snow);
    for (let i = 0; i <= 60; i++) t.roll([wheel(0.9, i * 0.1, false, land(0.9, i * 0.1)), wheel(-0.9, i * 0.1, false, land(-0.9, i * 0.1))], i / 60, i * 0.1);
    t.update(1, 6);
    expect(quads(scene)).toBeGreaterThan(16);
    expect(quads(scene)).toBeLessThan(30); // two wheels, six metres, a piece every .55
    expect(mesh(scene).visible).toBe(true);
    const p = attr(scene, 'position'), index = mesh(scene).geometry.getIndex()!;
    const v = (i: number) => new THREE.Vector3().fromBufferAttribute(p, index.getX(i));
    for (let i = 0; i < quads(scene) * 6; i += 3) expect(new THREE.Triangle(v(i), v(i + 1), v(i + 2)).getNormal(new THREE.Vector3()).y).toBeGreaterThan(0.8);
    for (let i = 0; i < quads(scene) * 4; i++) {
      expect(p.getY(i) - land(p.getX(i), p.getZ(i))).toBeCloseTo(TRACKS.lift, 4);
      expect(Math.abs(Math.abs(p.getX(i)) - 0.9)).toBeLessThan(0.06);
    }
  });

  it('nothing is drawn from one place to another a wheel is set down in, nor under a wheel off the ground, nor on stone', () => {
    const scene = new THREE.Scene();
    const t = createWheelTracks(scene, () => 0, (x) => (x > 100 ? null : snow()));
    t.roll([wheel(0, 0)], 0, 0);
    t.roll([wheel(0, 40)], 0.1, 40); // called again elsewhere
    expect(quads(scene)).toBe(0);
    for (let i = 1; i < 20; i++) t.roll([wheel(0, 40 + i * 0.3, false, 0.6)], 0.1 + i / 60, 40 + i * 0.3);
    expect(quads(scene)).toBe(1); // the one that runs out as it leaves the ground
    expect(attr(scene, 'aLaid').getW(2)).toBe(0);
    for (let i = 0; i < 20; i++) t.roll([wheel(120, i * 0.3)], 1 + i / 60, 50 + i * 0.3);
    expect(quads(scene)).toBe(1);
  });

  it('goes over in its own time or as the mount goes on ahead, and is not drawn once the last is gone', () => {
    const scene = new THREE.Scene();
    const t = createWheelTracks(scene, () => 0, snow);
    for (let i = 0; i < 20; i++) t.roll([wheel(0, i * 0.3)], i / 60, i * 0.3);
    const laid = attr(scene, 'aLaid');
    expect(laid.getZ(0)).toBe(TRACKS.on.snow!.life);
    expect(laid.getY(4)).toBeGreaterThanOrEqual(laid.getY(0)); // metres on, by which the road takes it
    t.update(TRACKS.on.snow!.life - 1, 6);
    expect(mesh(scene).visible).toBe(true);
    t.update(TRACKS.on.snow!.life + 2, 6);
    expect(mesh(scene).visible).toBe(false);
    expect((mesh(scene).material as THREE.ShaderMaterial).uniforms.uNow.value.z).toBe(TRACKS.reach);
  });

  it('holds no more than its pieces however long the road, and says rubber from iron and a shoe', () => {
    const scene = new THREE.Scene();
    const t = createWheelTracks(scene, () => 0, snow);
    for (let i = 0; i < TRACKS.lengths + 300; i++) t.roll([wheel(0, i * 0.6, true)], i / 60, i * 0.6);
    expect(t.laid).toBe(TRACKS.lengths);
    expect(attr(scene, 'aTrack').getW(0)).toBe(1);
    t.stamp(3, 3, 0.4, 40, 900);
    const kinds = new Set(Array.from({ length: TRACKS.lengths * 4 }, (_, i) => attr(scene, 'aTrack').getW(i)));
    expect(kinds).toEqual(new Set([1, 2]));
    expect(attr(scene, 'aTrack').getZ(0)).toBe(TRACK_LOOKS.indexOf('snow'));
  });
});

describe('what the wheels raise', () => {
  const at: Roll = { yaw: 0, speed: 7, lateral: 0, brake: 0, wet: 0 };
  const many = (ground: GroundKind, r: Partial<Roll> = {}): ParticleSpec[] => {
    let n = 1;
    const rand = (): number => (n = (n * 16807) % 2147483647) / 2147483647;
    return Array.from({ length: 80 }, () => raisedBy(wheel(0, 0), ground, { ...at, ...r }, 0.5, rand)).flat();
  };
  const clouds = (all: ParticleSpec[]) => all.filter((p) => !p.gravity);

  it('dust off dry ground, more at a pace, and more again in a skid; none at a stand', () => {
    expect(many('dirt', { speed: 0.8 })).toEqual([]);
    const [slow, fast, held] = [many('dirt', { speed: 3 }), many('dirt', { speed: 10.5 }), many('dirt', { speed: 10.5, brake: 1 })];
    expect(clouds(fast).length).toBeGreaterThan(clouds(slow).length * 1.5);
    expect(held.length).toBeGreaterThan(fast.length * 1.3);
  });

  it('snow is white, mud flies in clods and hangs in no cloud, bare stone raises nothing dry', () => {
    const white = clouds(many('snow'))[0]!.color;
    expect(Math.min(...white)).toBeGreaterThan(0.8);
    expect(clouds(many('mud'))).toEqual([]);
    expect(many('mud').length).toBeGreaterThan(10);
    expect(many('stone')).toEqual([]);
  });

  it('rain lays the dust: earth flies as mud, stone throws spray', () => {
    expect(clouds(many('dirt', { wet: 1 }))).toEqual([]);
    expect(many('dirt', { wet: 1 }).length).toBeGreaterThan(10);
    expect(many('stone', { wet: 1 }).length).toBeGreaterThan(10);
  });

  it('comes off behind the tyre and is a particle whole', () => {
    for (const p of [...many('sand', { lateral: 4 }), ...many('grass')]) {
      expect(p.z).toBeLessThan(0);
      expect(p.life).toBeGreaterThan(0);
      expect(Object.values(p).flat().filter((v) => typeof v === 'number').every(Number.isFinite)).toBe(true);
    }
  });
});

describe('the marks of a ride', () => {
  afterEach(() => { Object.assign(ROLLING, { wheels: [], hooves: [], serial: 0 }); });

  it('are laid under the wheels and the hooves that are drawn', () => {
    const g = createWorldGame();
    Object.assign(g.player.mount, { selected: 'grey', active: 'grey', speed: 7, phase: 0 });
    const scene = new THREE.Scene();
    const spawned: ParticleSpec[] = [];
    const fx = createHoofFx(g, { spawn: (p) => void spawned.push(p), update: () => undefined } as Particles, scene);
    g.world = { ground: () => 0, colliders: [], off: new Set(), contain: () => {} };
    const pos = g.ecs.c.transform.get(g.player.id)!.pos;
    for (let i = 0; i < 180; i++) {
      pos.z += 7 / 60;
      g.player.mount.phase += 7 / 60 / 3.2;
      ROLLING.wheels = [wheel(pos.x + 0.9, pos.z), wheel(pos.x - 0.9, pos.z)];
      ROLLING.hooves = [[0.2, 3], [-0.2, 3], [0.2, 1.8], [-0.2, 1.8]].map(([x, z]) => ({ x: pos.x + x!, y: 0, z: pos.z + z! }));
      ROLLING.serial++;
      fx.update(i / 60);
    }
    const w = attr(scene, 'aTrack');
    const kinds = Array.from({ length: quads(scene) }, (_, i) => w.getW(i * 4));
    expect(kinds.filter((k) => k === 0).length).toBeGreaterThan(30);
    expect(kinds.filter((k) => k === 2).length).toBeGreaterThan(8);
    expect(spawned.length).toBeGreaterThan(20);
  });
});
