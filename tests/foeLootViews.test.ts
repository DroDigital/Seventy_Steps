/**
 * What the foes have left, as it is seen (2026-12-28, "make the new loot more visible"; render/foeLootViews.ts, corpseLights.ts, docs/LOOT.md):
 * a corpse-light stands over each thing that lies there, the nearest are lamps to the ground about them and are stopped by its walls, the
 * grass lies down round them, and all of it is told from its place, near and far.
 */
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { LAMP_SHADOWS } from '../src/data/fxTuning';
import { isRare, LOOT_IDS, type LootId } from '../src/data/foeLoot';
import { evenly, LOOT_GLINT, LOOT_HUES } from '../src/data/foeLootTuning';
import { createBodyPush } from '../src/render/bodyPush';
import { createCorpseLights } from '../src/render/corpseLights';
import { layFlashes, putOutFlashes } from '../src/render/flashLights';
import { createFoeLootViews } from '../src/render/foeLootViews';
import { createHalos } from '../src/render/halos';
import type { Caster } from '../src/render/lampShadows';
import { trample } from '../src/render/trample';
import { LAMP_SLOTS } from '../src/render/shaders/world';
import { worldUniforms } from '../src/render/worldMaterial';
import type { Game } from '../src/systems/components';
import { leaveLoot } from '../src/systems/foeLoot';
import { createGame } from '../src/systems/game';

interface Flame { x: number; z: number; tall: number; half: number; hue: number[]; there: number; rare: boolean }

/** The things laid in a row before the investigator, `apart` metres one from the next, and what is drawn of them. */
function strewn(ids: readonly LootId[], apart = 1.2, first = 2) {
  const g = createGame();
  const scene = new THREE.Scene();
  const views = createFoeLootViews(scene, g, { particles: { spawn: () => undefined } as never, audio: { recipe: () => undefined, sampleAt: () => undefined } as never });
  const me = g.ecs.c.transform.get(g.player.id)!.pos;
  ids.forEach((id, i) => leaveLoot(g, { id, n: 1, worth: 1 }, { x: me.x, y: me.y, z: me.z + first + i * apart }));
  const batch = scene.children.find((o) => (o as THREE.Mesh).geometry?.getAttribute('aFoot')) as THREE.Mesh<THREE.InstancedBufferGeometry>;
  const eye = new THREE.Vector3(me.x, me.y + 2.2, me.z - 3.4);
  const draw = (from = eye): Flame[] => {
    views.update(from, g.frame / 60, 1);
    const at = (name: string, i: number) => new THREE.Vector4().fromBufferAttribute(batch.geometry.getAttribute(name) as THREE.BufferAttribute, i);
    return Array.from({ length: batch.geometry.instanceCount }, (_, i) => {
      const [foot, light, own] = [at('aFoot', i), at('aLight', i), at('aOwn', i)];
      return { x: foot.x, z: foot.z, tall: foot.w, half: light.w, hue: [light.x, light.y, light.z], there: own.w % 2, rare: own.w >= 2 };
    });
  };
  const land = (): void => void (g.frame = Math.max(...[...g.ecs.c.loot.values()].map((l) => l.land)) + 240);
  const lie = (g: Game) => [...g.ecs.c.loot].map(([e, l]) => ({ id: l.id, pos: g.ecs.c.transform.get(e)!.pos }));
  return { g, me, eye, draw, land, lying: () => lie(g) };
}

/** The lamps as the shader is given them, and which of them throw shadows. */
function lamps(at: { x: number; y: number; z: number }) {
  const slots = Array.from({ length: LAMP_SLOTS }, () => new THREE.Vector4());
  const colors = Array.from({ length: LAMP_SLOTS }, () => new THREE.Vector3());
  const casters: Caster[] = [];
  const steps = Array.from({ length: LAMP_SLOTS }, () => 0);
  const n = layFlashes(slots, colors, casters, 1, at, steps);
  return { n, steps: steps.slice(LAMP_SLOTS - n), slots: slots.slice(LAMP_SLOTS - n), colors: colors.slice(LAMP_SLOTS - n), casters };
}

afterEach(putOutFlashes);

describe('the corpse-lights over what the foes have left', () => {
  it('stand over each thing once it has landed, and over none in the air', () => {
    const s = strewn(LOOT_IDS);
    s.g.frame += 6;
    expect(s.draw()).toHaveLength(0);
    s.land();
    const flames = s.draw();
    expect(flames).toHaveLength(LOOT_IDS.length);
    s.lying().forEach(({ id, pos }, i) => {
      expect(Math.hypot(flames[i].x - pos.x, flames[i].z - pos.z), id).toBeLessThan(LOOT_GLINT.flame.behind + 0.01);
      expect(flames[i].rare, id).toBe(isRare(id));
    });
  });

  it('are rooted behind the thing as the eye sees it, from any side', () => {
    const s = strewn(['reagent']);
    s.land();
    const { pos } = s.lying()[0];
    for (let a = 0; a < 6; a++) {
      const eye = new THREE.Vector3(pos.x + Math.cos(a) * 5, pos.y + 2, pos.z + Math.sin(a) * 5);
      const [f] = s.draw(eye);
      expect(Math.hypot(f.x - eye.x, f.z - eye.z)).toBeCloseTo(5 + LOOT_GLINT.flame.behind, 4);
    }
  });

  it('stand over knee-high grass, the rare two far over a man, and are never lost in the picture for being far', () => {
    for (const id of LOOT_IDS) {
      const s = strewn([id]);
      s.land();
      const { pos } = s.lying()[0];
      for (const far of [4, 10, 16, 28, 44]) {
        const [f] = s.draw(new THREE.Vector3(pos.x, pos.y + 2, pos.z - far));
        expect(f.tall, `${id} at ${far} m`).toBeGreaterThan(isRare(id) ? 4 : 0.9);
        const pixel = (2 * far * Math.tan(THREE.MathUtils.degToRad(30))) / 360; // metres to a pixel of the game's own picture, sixty degrees high
        expect((2 * f.half) / pixel, `${id} at ${far} m`).toBeGreaterThan(7);
        expect(f.tall / pixel, `${id} at ${far} m`).toBeGreaterThan(12);
      }
    }
  });

  it('ease as one stands over the thing, are out past their reach, and the rare two are not', () => {
    const s = strewn(['ruby', 'star_stone'], 0.6);
    s.land();
    const { pos } = s.lying()[0];
    const from = (far: number) => s.draw(new THREE.Vector3(pos.x, pos.y + 1, pos.z - far));
    const [close, off] = [from(1)[0].there, from(9)[0].there];
    expect(close).toBeLessThan(off * 0.6);
    expect(close).toBeGreaterThan(0.2);
    expect(from(LOOT_GLINT.reach + 1).map((f) => f.rare)).toEqual([true]);
  });

  it('are as bright in one hue as in another: a ruby is not lost beside the gold', () => {
    const shines = LOOT_IDS.map((id) => {
      const [r, g, b] = LOOT_HUES[id];
      return (0.2126 * r + 0.7152 * g + 0.0722 * b) * evenly(LOOT_HUES[id]);
    });
    const raw = LOOT_IDS.map((id) => 0.2126 * LOOT_HUES[id][0] + 0.7152 * LOOT_HUES[id][1] + 0.0722 * LOOT_HUES[id][2]);
    const spread = (v: number[]) => Math.max(...v) / Math.min(...v);
    expect(spread(shines)).toBeLessThan(2);
    expect(spread(shines)).toBeLessThan(spread(raw) * 0.7);
  });
});

describe('how they are drawn (2026-12-29: "make the flames/lights dithered and more subtle")', () => {
  const material = (m: THREE.Mesh) => m.material as THREE.ShaderMaterial;

  it('is by the picture\'s own sieve, the flame and what it is to the mist by the same one: a pixel of either, or none', () => {
    const { meshes: [flames, veils] } = createCorpseLights(4);
    expect(material(flames).fragmentShader).toContain('< bayerAt(gl_FragCoord.xy)) discard');
    expect(material(veils).fragmentShader).toBe(material(flames).fragmentShader);
  });

  it('is never whole, nor bright to the eye in any hue: one sees through it', () => {
    expect(LOOT_GLINT.flame.most).toBeLessThan(1);
    expect(LOOT_GLINT.flame.bright).toBeLessThan(0.7);
    const s = strewn(LOOT_IDS);
    s.land();
    for (const f of s.draw()) {
      expect(f.there).toBeGreaterThan(0);
      expect(f.there).toBeLessThanOrEqual(1);
      expect(0.2126 * f.hue[0] + 0.7152 * f.hue[1] + 0.0722 * f.hue[2]).toBeLessThan(0.55); // as the eye sees it (a red one is laid stronger to look as bright as a yellow: `evenly`)
    }
  });

  it('sieves the haze about a thing, and leaves the haze of the world\'s own lamps smooth', () => {
    expect(material(createHalos(1, 0.35, true, LOOT_GLINT.sieved).mesh).defines).toEqual({ LIGHT: 1, SIEVED: LOOT_GLINT.sieved.toFixed(3) });
    expect(material(createHalos(1, 0.35, true).mesh).defines).toEqual({ LIGHT: 1 });
  });
});

describe('the mist before them', () => {
  it('is laid by a flame\'s own distance: the flames are drawn again last of all, into the depth and the mark alone', () => {
    const { meshes: [flames, veils] } = createCorpseLights(4);
    const m = veils.material as THREE.ShaderMaterial;
    expect(veils.geometry).toBe(flames.geometry);
    expect(veils.renderOrder).toBeGreaterThan(flames.renderOrder);
    expect([m.blendSrc, m.blendDst]).toEqual([THREE.ZeroFactor, THREE.OneFactor]); // it changes no colour
    expect(m.depthWrite).toBe(true);
    expect((flames.material as THREE.ShaderMaterial).depthWrite).toBe(false);
    expect(m.uniforms.uSoft).not.toBe((flames.material as THREE.ShaderMaterial).uniforms.uSoft);
    expect(m.uniforms.uFogNear).toBe(worldUniforms.uFogNear);
    expect(LOOT_GLINT.flame.through).toBeLessThan(1);
  });
});

describe('the light they give', () => {
  it('is the nearest things\' alone, from the investigator, and is stopped by what stands about: each throws shadows', () => {
    const s = strewn(['gold', 'gold', 'ruby', 'gold', 'gold', 'gold'], 1.5);
    s.land();
    s.draw();
    const lit = lamps(s.me);
    expect(lit.steps).toEqual(Array.from({ length: lit.n }, () => LOOT_GLINT.lamp.steps)); // dithered on the ground, not smooth
    expect(lit.n).toBe(LOOT_GLINT.lamp.most);
    const nearest = s.lying().map(({ pos }) => pos.z).sort((a, b) => a - b).slice(0, lit.n);
    expect(lit.slots.map((l) => l.z).sort((a, b) => a - b)).toEqual(nearest.map((z) => expect.closeTo(z, 4)));
    expect(lit.casters).toHaveLength(lit.n);
    for (const c of lit.casters) expect(c.far).toBeCloseTo(LOOT_GLINT.lamp.range + LAMP_SHADOWS.reach, 6);
    expect(new Set(lit.casters.map((c) => c.slot)).size).toBe(lit.n);
  });

  it('goes over from one to the next with no step as the investigator walks along them', () => {
    const s = strewn(['gold', 'gold', 'gold', 'gold', 'gold', 'gold', 'gold'], 1.4);
    s.land();
    let was: Map<string, number> | null = null;
    for (let z = 0; z < 9; z += 0.05) {
      s.me.z += 0.05;
      s.draw();
      const lit = lamps(s.me);
      const now = new Map(lit.slots.map((l, i) => [l.z.toFixed(2), lit.colors[i].x]));
      if (was) for (const key of new Set([...was.keys(), ...now.keys()])) expect(Math.abs((now.get(key) ?? 0) - (was.get(key) ?? 0)), `${key} at ${z.toFixed(2)}`).toBeLessThan(0.25);
      was = now;
    }
  });

  it('is out when the thing has gone', () => {
    const s = strewn(['gold']);
    s.land();
    s.draw();
    expect(lamps(s.me).n).toBe(1);
    for (const e of [...s.g.ecs.c.loot.keys()]) s.g.ecs.despawn(e);
    expect(s.draw()).toHaveLength(0);
    expect(lamps(s.me).n).toBe(0);
  });
});

describe('the grass about it', () => {
  it('lies down once the thing has landed, not before', () => {
    const s = strewn(['copper'], 1, 5);
    s.g.overworld = {} as never; // (there is no grass in the arena)
    const push = createBodyPush(s.g);
    const { pos } = s.lying()[0];
    push.update({ x: s.me.x, z: s.me.z }, 1, false, 1);
    const laid = () => trample.at(pos.x, pos.z);
    expect(laid()).toBe(0);
    s.land();
    push.update({ x: s.me.x, z: s.me.z }, 1 + 1 / 60, false, 1);
    expect(laid()).toBeGreaterThan(0.8);
  });
});
