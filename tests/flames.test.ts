import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { FLAME_ATLAS, FLAME_CELLS, PUFF_CELLS } from '../src/data/flameAtlas';
import { LIGHTS } from '../src/data/tuning';
import { createFireLife } from '../src/render/fireLife';
import { createFlames, flameAtlasTexture, FLAME_HUES, FLAME_MARK, FORM_ORDER, paceOf } from '../src/render/flames';
import type { ParticleSpec, Particles } from '../src/render/particles';
import { PARTICLE_SHAPES } from '../src/render/particles';
import { worldUniforms } from '../src/render/worldMaterial';
import { createWorldLights, LIGHT_NERVES, type LightSpot } from '../src/render/worldLights';

const atlas = (): Uint8Array => Uint8Array.from(atob(FLAME_ATLAS.data), (c) => c.charCodeAt(0));
const cover = (x0: number, y0: number, w: number, h: number): number => {
  const px = atlas();
  let n = 0;
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) n += px[(y * FLAME_ATLAS.width + x) * 2 + 1] > 127 ? 1 : 0;
  return n;
};

describe('the flame flipbook (round 79: a free pixel animation, baked by tools/flames/bake_flames.py)', () => {
  it('is two bytes a texel, and its four flames and four puffs each have a body of their own', () => {
    expect(atlas().length).toBe(FLAME_ATLAS.width * FLAME_ATLAS.height * 2);
    expect(FLAME_CELLS.at).toHaveLength(4);
    expect(PUFF_CELLS.at).toHaveLength(4);
    for (const [x, y] of FLAME_CELLS.at) {
      const n = cover(x, y, FLAME_CELLS.w, FLAME_CELLS.h);
      expect(n).toBeGreaterThan(60); // a flame of some forty texels' breadth and height...
      expect(n).toBeLessThan(FLAME_CELLS.w * FLAME_CELLS.h * 0.6); // ...in a cell with room about it
    }
    for (const [x, y] of PUFF_CELLS.at) expect(cover(x, y, PUFF_CELLS.w, PUFF_CELLS.h)).toBeGreaterThan(PUFF_CELLS.w * PUFF_CELLS.h * 0.2);
  });

  it('is heat, brightest at the core: a flame is hotter at its middle than at its rim', () => {
    const px = atlas();
    const [x, y] = FLAME_CELLS.at[0];
    let rim = 0, core = 0, rn = 0, cn = 0;
    for (let j = 0; j < FLAME_CELLS.h; j++) {
      for (let i = 0; i < FLAME_CELLS.w; i++) {
        const k = ((y + j) * FLAME_ATLAS.width + x + i) * 2;
        if (px[k + 1] < 128) continue;
        const edge = [0, 1].some((d) => px[(((y + j + (d ? 1 : -1)) * FLAME_ATLAS.width) + x + i) * 2 + 1] < 128 || px[((y + j) * FLAME_ATLAS.width + x + i + (d ? 1 : -1)) * 2 + 1] < 128);
        if (edge) { rim += px[k]; rn++; } else { core += px[k]; cn++; }
      }
    }
    expect(core / cn).toBeGreaterThan(rim / rn);
  });

  it('is a texture the shaders can read, once', () => {
    const tex = flameAtlasTexture();
    expect(tex.image.width).toBe(FLAME_ATLAS.width);
    expect(flameAtlasTexture()).toBe(tex);
    expect(tex.magFilter).toBe(THREE.NearestFilter);
  });

  it('colours a flame by its ramp: each hue runs from a darker rim through its body to a paler core, and a cold one is blue', () => {
    for (const ramp of Object.values(FLAME_HUES)) {
      const luma = ramp.map((c) => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]);
      expect(luma[0]).toBeLessThan(luma[1]);
      expect(luma[1]).toBeLessThan(luma[2]);
    }
    expect(FLAME_HUES.cold[1][2]).toBeGreaterThan(FLAME_HUES.cold[1][0]);
    expect(FLAME_HUES.warm[1][0]).toBeGreaterThan(FLAME_HUES.warm[1][2]);
  });
});

describe('a batch of flames', () => {
  it('is drawn from the farthest to the nearest as the eye sees them, each with all that is its own', () => {
    const f = createFlames(4);
    f.begin({ x: 0, y: 1, z: 0 });
    f.put(0, 0, 2, 0.5, 0.1, 1, 'warm', 1, 'torch', 0.4, [1, 0, 0]);
    f.put(0, 0, 9, 0.7, 0.2, -1, 'cold', 0.8, 'hearth');
    f.put(0, 0, -5, 0.6, 0.3, 1, 'warm', 1);
    f.end();
    const of = (name: string): THREE.InstancedBufferAttribute => (f.mesh.geometry as THREE.InstancedBufferGeometry).getAttribute(name) as THREE.InstancedBufferAttribute;
    expect([0, 1, 2].map((i) => of('aFlame').getZ(i))).toEqual([9, -5, 2]);
    expect([0, 1, 2].map((i) => +of('aFlame').getW(i).toFixed(3))).toEqual([0.7, 0.6, 0.5]);
    expect([0, 1, 2].map((i) => +of('aBeat').getX(i).toFixed(3))).toEqual([0.2, 0.3, 0.1]);
    expect([0, 1, 2].map((i) => +of('aForm').getY(i).toFixed(3))).toEqual([-1, -1, 0.4]);
    expect([0, 1, 2].map((i) => [of('aAxis').getX(i), of('aAxis').getY(i), of('aAxis').getZ(i)])).toEqual([[0, 1, 0], [0, 1, 0], [1, 0, 0]]); // (up, but for the one thrown sideways)
  });

  it('fills between begin and end, and says when it is full', () => {
    const f = createFlames(3);
    f.begin();
    expect(f.put(1, 2, 3, 0.5, 0, 1, 'warm', 1)).toBe(true);
    expect(f.put(1, 2, 3, 0.5, 0.5, -1, 'cold', 1)).toBe(true);
    expect(f.put(1, 2, 3, 0.5, 0.2, 1, 'violet', 1)).toBe(true);
    expect(f.put(1, 2, 3, 0.5, 0.2, 1, 'warm', 1)).toBe(false);
    f.end();
    expect((f.mesh.geometry as THREE.InstancedBufferGeometry).instanceCount).toBe(3);
    f.begin();
    f.end();
    expect((f.mesh.geometry as THREE.InstancedBufferGeometry).instanceCount).toBe(0);
  });

  it('adds its light to what it stands before, and lays its own mark and depth over its body in a draw of its own (2026-12-22), so the post pass never mirrors wet ground, shades a corner or grades a person into it', () => {
    const { mesh } = createFlames(1);
    const light = mesh.material as THREE.ShaderMaterial;
    expect(light.depthWrite).toBe(false);
    expect(light.transparent).toBe(true);
    const stamp = mesh.children[0] as THREE.Mesh;
    expect(stamp.geometry).toBe(mesh.geometry); // the very same flames
    expect(stamp.renderOrder).toBeGreaterThan(mesh.renderOrder);
    const m = stamp.material as THREE.ShaderMaterial;
    expect(m.depthWrite).toBe(true);
    expect(m.fragmentShader).toContain(`gl_FragColor = vec4(0.0, 0.0, 0.0, ${FLAME_MARK.toFixed(1)});`);
    expect(m.blending).toBe(THREE.CustomBlending);
    expect([m.blendSrc, m.blendDst]).toEqual([THREE.ZeroFactor, THREE.OneFactor]); // its colour is left as it is...
    expect([m.blendSrcAlpha, m.blendDstAlpha]).toEqual([THREE.OneFactor, THREE.ZeroFactor]); // ...and its mark stands in place of what was marked behind it
    expect(FLAME_MARK).toBeGreaterThan(1); // no matter's, no person's, no wet ground's
  });
});

describe('the flames of the world lights', () => {
  const spot = (kind: LightSpot['kind'], x: number): LightSpot => ({ x, y: 1.5, z: 0, kind });
  const flamesOf = (spots: LightSpot[], eye = new THREE.Vector3(3, 1.5, 3)): number => {
    const lights = createWorldLights();
    lights.add(1, spots);
    lights.update(eye, 0, null);
    return (lights.flames.geometry as THREE.InstancedBufferGeometry).instanceCount;
  };

  it('stands one flame at a torch and a lamp, a fire of several at a fire, and none at a window or a sign', () => {
    expect(flamesOf([spot('torch', 0)])).toBe(LIGHTS.flames.torch!.count);
    expect(flamesOf([spot('lamp', 0)])).toBe(1);
    expect(flamesOf([spot('fire', 0)])).toBe(LIGHTS.flames.fire!.count);
    expect(LIGHTS.flames.fire!.count).toBeGreaterThan(1);
    expect(flamesOf([spot('window', 0), spot('sigil', 2)])).toBe(0);
  });

  it('keeps a shrinking plume seated on its fuel, with its tallest tongue in the centre', () => {
    const lights = createWorldLights();
    const fire = { ...spot('fire', 3), flame: 1.6 };
    const f = LIGHTS.flames.fire!;
    lights.add(1, [fire]);
    const a = lights.flames.geometry.getAttribute('aFlame');
    const eye = new THREE.Vector3();
    const tallest = (): number => Array.from({ length: f.count }, (_, i) => i).reduce((t, i) => (a.getW(i) > a.getW(t) ? i : t), 0); // (they lie from the farthest to the nearest)
    lights.update(eye, 0, null);
    const height = a.getW(tallest());
    lights.add(1, [{ ...fire, stairs: 1 }]);
    lights.update(eye, 1, null);
    const mid = tallest();
    expect(a.getW(mid)).toBeLessThan(height);
    expect(a.getX(mid)).toBe(fire.x);
    expect(a.getZ(mid)).toBe(fire.z);
    for (let i = 0; i < f.count; i++) {
      expect(a.getY(i)).toBeCloseTo(fire.y + f.base * fire.flame);
      if (i !== mid) expect(a.getW(i)).toBeLessThan(a.getW(mid));
    }
  });

  // 2026-12-25 (reported: "the new fire flickers weirdly and doesn't flow natural"): the clock of a flame's pages is the world's times its pace, and the pace was read off a height that wavers. Ten minutes on, each picture was a page seconds away from the last.
  it('burn at one pace for as long as they burn, however their height wavers', () => {
    const eye = new THREE.Vector3(0, 1.5, 3);
    const spots: LightSpot[] = [spot('torch', 0), spot('lamp', 2), { ...spot('fire', 4), flame: 1.6 }, { ...spot('fire', 7), stairs: 1 }, { ...spot('torch', 9), wicks: [[9, 1.5, 0], [9.2, 1.5, 0, 0.6]] }];
    for (const madness of [0, 1]) {
      LIGHT_NERVES.madness = madness;
      const lights = createWorldLights();
      lights.add(1, spots);
      const [foot, axis, beat] = ['aFlame', 'aAxis', 'aBeat'].map((n) => lights.flames.geometry.getAttribute(n));
      const seen = new Map<string, { paces: Set<number>; heights: number[] }>();
      for (let t = 900; t < 906; t += 1 / 30) {
        lights.update(eye, t, null);
        for (let i = 0; i < (lights.flames.geometry as THREE.InstancedBufferGeometry).instanceCount; i++) {
          const own = beat.getX(i).toFixed(5);
          const f = seen.get(own) ?? { paces: new Set(), heights: [] };
          f.paces.add(axis.getW(i));
          f.heights.push(foot.getW(i));
          seen.set(own, f);
        }
      }
      LIGHT_NERVES.madness = 0;
      expect(seen.size).toBe(1 + 1 + 2 * LIGHTS.flames.fire!.count + 2);
      for (const [own, { paces, heights }] of seen) {
        expect(paces.size, `the paces of flame ${own}`).toBe(1);
        expect(Math.max(...heights) / Math.min(...heights), `flame ${own} wavers`).toBeGreaterThan(1.005);
      }
    }
  });

  it('burn the quicker the smaller they are when whole, and at their form\'s own pace where nobody said how tall that is', () => {
    expect(paceOf('torch', 0.3)).toBeGreaterThan(paceOf('torch', 0.6));
    expect(paceOf('hearth', 1.1)).toBeCloseTo(1, 5);
    for (const form of FORM_ORDER) {
      expect(paceOf(form)).toBe(1);
      for (const full of [0, 0.05, 1, 40]) expect(paceOf(form, full) >= 0.75 && paceOf(form, full) <= 1.6, `${form} ${full} m`).toBe(true);
    }
  });

  it('casts a larger pool from a larger fire without changing sanity recovery', () => {
    const lights = createWorldLights();
    const measure = (flame: number) => {
      lights.add(1, [{ ...spot('fire', 0), flame }]);
      lights.update(new THREE.Vector3(), 0, null);
      return { reach: worldUniforms.uLamps.value[0].w, power: worldUniforms.uLampColors.value[0].x, mend: lights.lightAt(2, 0, 0, 0) };
    };
    const pit = measure(1), vent = measure(1.6), cleft = measure(4);
    expect(pit.reach).toBe(LIGHTS.kinds.fire.range);
    expect(vent.reach).toBeGreaterThan(pit.reach);
    expect(cleft.reach).toBeGreaterThan(vent.reach);
    expect(vent.power).toBeGreaterThan(pit.power);
    expect(cleft.power).toBeGreaterThan(vent.power);
    expect(cleft.mend).toBe(pit.mend);
    expect(cleft.mend).toBeGreaterThan(0);
    expect(measure(100)).toEqual(cleft);
  });

  it('draws none beyond its reach, where only the halo of a fire is seen', () => {
    expect(flamesOf([spot('torch', LIGHTS.flameReach + 5)], new THREE.Vector3(0, 1.5, 0))).toBe(0);
    expect(flamesOf([spot('torch', LIGHTS.flameReach - 5)], new THREE.Vector3(0, 1.5, 0))).toBe(1);
  });

  it('tells what fires and torches stand within reach, and not the lamps and windows', () => {
    const lights = createWorldLights();
    lights.add(1, [spot('fire', 1), spot('torch', 2), spot('lamp', 3), spot('window', 4), spot('fire', 80)]);
    const seen: string[] = [];
    lights.fires({ x: 0, y: 1.5, z: 0 }, 20, (s) => seen.push(s.kind));
    expect(seen.sort()).toEqual(['fire', 'torch']);
  });
});

describe('what a fire gives off', () => {
  const run = (kinds: LightSpot['kind'][], seconds: number, eye = { x: 0, y: 1.5, z: 0 }): ParticleSpec[] => {
    const spawned: ParticleSpec[] = [];
    const particles: Particles = { spawn: (p) => spawned.push(p), update: () => undefined };
    const lights = createWorldLights();
    lights.add(1, kinds.map((kind, i) => ({ x: 2 + i, y: 1, z: 0, kind })));
    const life = createFireLife(particles, lights);
    const e = new THREE.Vector3(eye.x, eye.y, eye.z);
    const random = vi.spyOn(Math, 'random').mockImplementation(((state) => () => { state = (state * 1664525 + 1013904223) >>> 0; return state / 4294967296; })(1)); // (the same fire every run: left to chance, thirty seconds gave ten puffs or fewer about one run in a thousand, and CI met it)
    for (let t = 0; t <= seconds; t += 1 / 30) life.update(e, t);
    random.mockRestore();
    return spawned;
  };

  it('throws a handful of sparks up at once now and then, as a log cracks', () => {
    const at: number[] = [];
    const particles: Particles = { spawn: (p) => void (p.glow && at.push(now)), update: () => undefined };
    const lights = createWorldLights();
    lights.add(1, [{ x: 2, y: 1, z: 0, kind: 'fire' }]);
    const random = vi.spyOn(Math, 'random').mockImplementation(((state) => () => { state = (state * 1664525 + 1013904223) >>> 0; return state / 4294967296; })(7)); // (before the fire takes hold of it)
    const life = createFireLife(particles, lights);
    let now = 0;
    for (; now <= 60; now += 1 / 30) life.update(new THREE.Vector3(0, 1.5, 0), now);
    random.mockRestore();
    const together = [...new Set(at)].map((t) => at.filter((o) => o === t).length).filter((n) => n >= 4);
    expect(together.length, 'cracks in a minute').toBeGreaterThan(3);
    expect(together.length).toBeLessThan(25);
    expect(Math.max(...together)).toBeLessThanOrEqual(11);
  });

  it('is a puff of smoke from a free sprite and an ember, from a fire', () => {
    const got = run(['fire'], 30);
    const puffs = got.filter((p) => p.shape === 'puff');
    const embers = got.filter((p) => p.glow);
    expect(puffs.length).toBeGreaterThan(10);
    expect(embers.length).toBeGreaterThan(20);
    for (const p of puffs) { expect(p.thick).toBeGreaterThanOrEqual(0); expect(p.thick).toBeLessThan(1); }
    for (const e of embers) expect(e.colorEnd).toBeDefined(); // cooling as it rises
  });

  it('is only a rare wisp and a stray spark from a torch beside the eye, and nothing from a lamp or a torch across the room', () => {
    const sparks = run(['torch'], 60).filter((p) => p.glow).length; // (none until 2026-12-22)
    expect(sparks).toBeGreaterThan(1);
    expect(sparks).toBeLessThan(25);
    expect(run(['lamp'], 30)).toHaveLength(0);
    expect(run(['torch'], 30, { x: 40, y: 1.5, z: 0 })).toHaveLength(0);
  });

  it('adds the puff to the particle shapes, after the first fourteen (round 90 added six after it, the effects rework one, the blood two and its drop)', () => {
    expect(PARTICLE_SHAPES[14]).toBe('puff');
    expect(PARTICLE_SHAPES.indexOf('puff')).toBe(14);
    expect(PARTICLE_SHAPES.slice(15)).toEqual(['crescent', 'lash', 'cross', 'dash', 'arc', 'mark', 'sign', 'gout', 'sheet', 'burst']);
  });
});
