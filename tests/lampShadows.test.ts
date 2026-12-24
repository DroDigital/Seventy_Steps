import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { LAMP_SHADOWS } from '../src/data/fxTuning';
import { createLampShadows, type Caster } from '../src/render/lampShadows';
import { createWorldLights } from '../src/render/worldLights';
import { worldUniforms } from '../src/render/worldMaterial';

const lamp = (slot: number, x: number): Caster => ({ slot, x, y: 2, z: 0, key: `lamp${x}` });

describe('the lamps cast shadows (round 35)', () => {
  it('sways with its flame, light and shadow together, and is the same lamp all the while (2026-12-22)', () => {
    const lights = createWorldLights();
    lights.add(1, [{ x: 2, y: 2, z: 0, kind: 'torch' }, { x: 0, y: 3, z: 4, kind: 'lamp' }]);
    const at: { torch: THREE.Vector3; lamp: THREE.Vector3; keys: string }[] = [];
    for (let t = 0; t < 8; t += 0.1) {
      lights.update(new THREE.Vector3(), t, null);
      const of = (x: number): THREE.Vector3 => {
        const c = lights.casters.find((o) => Math.round(o.x) === x)!;
        const l = worldUniforms.uLamps.value[c.slot];
        expect([l.x, l.y, l.z]).toEqual([c.x, c.y, c.z]); // the light and the map it is drawn from stand in one place
        return new THREE.Vector3(c.x, c.y, c.z);
      };
      at.push({ torch: of(2), lamp: of(0), keys: lights.casters.map((c) => c.key).sort().join(' ') });
    }
    expect(new Set(at.map((a) => a.keys)).size).toBe(1);
    const farthest = (of: (a: (typeof at)[0]) => THREE.Vector3, home: THREE.Vector3): number => Math.max(...at.map((a) => of(a).distanceTo(home)));
    expect(farthest((a) => a.torch, new THREE.Vector3(2, 2, 0))).toBeGreaterThan(0.012);
    expect(farthest((a) => a.torch, new THREE.Vector3(2, 2, 0))).toBeLessThan(0.05);
    expect(farthest((a) => a.lamp, new THREE.Vector3(0, 3, 4))).toBe(0); // a wick behind glass stands still
  });

  it('lets oriented windows share the existing map budget with lamps, fires and torches', () => {
    const lights = createWorldLights();
    lights.add(1, [
      { x: 2, y: 2, z: 0, kind: 'window', glass: { x: 1.48, y: 2, z: 0 } },
      { x: -3, y: 2, z: 1, kind: 'window', glass: { x: -2.48, y: 2, z: 1 } },
      { x: 1, y: 2, z: 3, kind: 'window' }, // legacy light without a pane direction
      { x: 4, y: 2, z: 0, kind: 'window', glass: { x: 4, y: 2, z: 0 } }, // degenerate direction
      { x: 0, y: 3, z: 0, kind: 'lamp' },
      { x: 6, y: 2, z: 0, kind: 'torch' },
      { x: 8, y: 2, z: 0, kind: 'fire' },
      { x: 1, y: 2, z: 2, kind: 'sigil' },
      { x: -5, y: 2, z: 0, kind: 'window', glass: { x: -5.52, y: 2, z: 0 }, pane: 0.2 }, // this seed is put out at t = 0
    ]);
    lights.update(new THREE.Vector3(), 0, null);
    expect(lights.casters).toHaveLength(5);
    const windows = lights.casters.filter((c) => c.aim);
    expect(windows.map((c) => c.aim)).toEqual([{ x: 1, y: -0.6, z: 0 }, { x: -1, y: -0.6, z: 0 }]);
    expect(lights.casters.filter((c) => !c.aim).map((c) => Math.round(c.x))).toEqual([0, 6, 8]); // (a flame sways a hair about its place)
    const shadows = createLampShadows();
    shadows.enabled = true;
    shadows.update(lights.casters, 0.1);
    expect(worldUniforms.uLampSlot.value.filter((slot) => slot >= 0)).toHaveLength(LAMP_SHADOWS.count);
  });

  it('keeps a window map aimed outward and down as the investigator moves, while ordinary maps follow them, each drawn every other frame (2026-12-08)', () => {
    const shadows = createLampShadows();
    shadows.enabled = true;
    const window: Caster = { ...lamp(0, 0), aim: { x: 0, y: -0.6, z: 1 } };
    const ordinary = lamp(1, 3);
    shadows.update([window, ordinary], 0.1);
    const directions: THREE.Vector3[] = [];
    const renderer = {
      getRenderTarget: () => null,
      setRenderTarget: () => undefined,
      render: (_scene: THREE.Scene, camera: THREE.PerspectiveCamera) => directions.push(camera.getWorldDirection(new THREE.Vector3())),
    } as unknown as THREE.WebGLRenderer;
    const scene = new THREE.Scene();
    for (let i = 0; i < 6; i++) shadows.render(renderer, scene, i < 3 ? { x: 5, y: 0, z: 2 } : { x: -5, y: 0, z: -2 });
    const expected = new THREE.Vector3(0, -0.6, 1).normalize();
    const windowDraws = directions.filter((d) => d.distanceTo(expected) < 1e-6);
    const ordinaryDraws = directions.filter((d) => d.distanceTo(expected) >= 1e-6);
    expect(windowDraws.length).toBeGreaterThanOrEqual(2); // its aim never changes
    expect(ordinaryDraws.length).toBeGreaterThanOrEqual(2);
    expect(ordinaryDraws[0]!.distanceTo(ordinaryDraws[ordinaryDraws.length - 1]!)).toBeGreaterThan(0.5); // it follows the investigator, who moved
    expect(directions.length).toBeLessThan(12); // not both maps every frame: half of them are, each on its own frame
    expect(scene.overrideMaterial).toBeNull();
  });

  it('draws the shadows of a fire from beyond the thing that holds it, which would seal it in (2026-12-22)', () => {
    const shadows = createLampShadows();
    shadows.enabled = true;
    const pyre = { kind: 'cylinder', x: 0, z: 0, radius: 1.5, y0: -0.5, y1: 7 } as const;
    const sphinx = { kind: 'obox', x: 40, z: 0, hx: 13, hz: 33, yaw: 0.4, y0: -0.5, y1: 31 } as const;
    shadows.update([{ ...lamp(0, 0), held: [pyre] }, { ...lamp(1, 40), held: [sphinx] }, lamp(2, 6)], 0.1);
    const nears: number[] = [];
    const renderer = {
      getRenderTarget: () => null,
      setRenderTarget: () => undefined,
      clear: () => nears.push(Infinity),
      render: (_scene: THREE.Scene, camera: THREE.PerspectiveCamera) => nears.push(camera.near),
    } as unknown as THREE.WebGLRenderer;
    for (let i = 0; i < 2; i++) shadows.render(renderer, new THREE.Scene(), { x: 9, y: 0.4, z: 0 });
    expect(nears.some((n) => n > 1.45 && n < 1.9), `${nears}`).toBe(true); // the pyre's: past its timber
    expect(nears).toContain(LAMP_SHADOWS.near); // the lamp that nothing holds, as before
    expect(nears).toContain(Infinity); // the sphinx reaches beyond its light: no shadow of it is drawn at all
    const info = worldUniforms.uLSInfo.value as THREE.Vector4[];
    expect(info.map((v) => v.x).some((x) => x > 1.45 && x < 1.9)).toBe(true); // and the shader reads the depths by the lens they were drawn through
  });

  it('a lamp keeps its map while it is among the nearest, the nearest few get one, and its shadow comes in over time', () => {
    const s = createLampShadows();
    s.enabled = true;
    const slots = worldUniforms.uLampSlot.value as number[];
    const four = [lamp(0, 1), lamp(1, 2), lamp(2, 3), lamp(3, 4)];
    s.update(four, 0.05);
    expect(slots.slice(0, 4).filter((v) => v >= 0)).toHaveLength(LAMP_SHADOWS.count);
    const first = slots[0];
    expect(first).toBeGreaterThanOrEqual(0);
    const fade0 = worldUniforms.uLSInfo.value[first].w;
    s.update([four[3], four[0], four[1], four[2]].map((c, i) => ({ ...c, slot: i })), 0.05); // the order changes, the lamps do not
    expect(slots[1]).toBe(first); // lamp 1 (now slot 1) has the same map as before
    expect(worldUniforms.uLSInfo.value[first].w).toBeGreaterThan(fade0);
    for (let i = 0; i < 20; i++) s.update(four, 0.05);
    expect(worldUniforms.uLSInfo.value[first].w).toBe(1);
  });

  it('none cast when shadows are off', () => {
    const s = createLampShadows();
    s.enabled = false;
    s.update([lamp(0, 1)], 0.1);
    expect((worldUniforms.uLampSlot.value as number[]).every((v) => v === -1)).toBe(true);
  });
});
