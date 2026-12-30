/**
 * What stands in the way of the lantern (round 34; its own shape since 2026-12-27: render/casterScene.ts): what casts is looked out of the
 * world once a frame, whatever holds it, and drawn by both its faces into a map of depths from the investigator; the shaders read that map back in
 * metres, and take what it hides out of the lantern's light alone. How the shadows fall is looked at in groundedWebGL.test.ts.
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { LANTERN_SHADOW } from '../src/data/fxTuning';
import { LANTERN } from '../src/data/tuning';
import { castersIn, LAMP_CASTER, LANTERN_CASTER, SOLID } from '../src/render/casterScene';
import { createLanternShadow } from '../src/render/lanternShadow';
import { CASTER, casting, shadowMesh } from '../src/render/moonShadow';
import { SHADOW_GLSL } from '../src/render/shaders/shadow';
import { SPRITE_FRAG, SPRITE_VERT } from '../src/render/shaders/sprite';
import { WORLD_FRAG } from '../src/render/shaders/world';

const thing = (...layers: number[]): THREE.Mesh => {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1));
  for (const l of layers) mesh.layers.enable(l);
  return mesh;
};

describe('what casts', () => {
  it('is looked out of the world wherever it hangs, but not where it is put away', () => {
    const scene = new THREE.Scene();
    const [plain, wall, chair, carried, hidden] = [thing(), thing(LANTERN_CASTER), thing(LANTERN_CASTER), thing(LAMP_CASTER), thing(LANTERN_CASTER)];
    const [room, seat, away] = [new THREE.Group(), new THREE.Group(), new THREE.Group()];
    away.visible = false;
    away.add(hidden);
    seat.position.set(3, 0, 0);
    seat.add(chair);
    room.add(plain, wall, seat);
    scene.add(room, away, carried);
    scene.updateMatrixWorld();
    const casters = castersIn(scene);
    expect(new Set(casters.children)).toEqual(new Set([wall, chair, carried]));
    expect(chair.parent).toBe(seat); // (it is only pointed at: it stands where its own scene has it)
    expect(new THREE.Vector3().setFromMatrixPosition(chair.matrixWorld).x).toBe(3);
    casters.updateMatrixWorld(true);
    expect(new THREE.Vector3().setFromMatrixPosition(chair.matrixWorld).x).toBe(3);
    away.visible = true;
    expect(castersIn(scene).children).toHaveLength(4); // afresh each time
    expect(castersIn(new THREE.Scene()).children).toHaveLength(0);
  });

  it('is on the moon\'s layer and the flames\', whether a chunk\'s one mesh or a door by itself, and not before the eye', () => {
    const eye = new THREE.Layers();
    const mesh = shadowMesh([new THREE.BoxGeometry(1, 1, 1)])!;
    const door = casting(new THREE.Group().add(thing()));
    for (const o of [mesh, door.children[0]!]) for (const l of [CASTER, LANTERN_CASTER]) expect(o.layers.isEnabled(l)).toBe(true);
    expect(mesh.layers.test(eye)).toBe(false);
    expect(door.children[0]!.layers.test(eye)).toBe(true); // (a door is seen as well)
    expect(shadowMesh([])).toBeNull();
  });

  it('is drawn by both its faces and by nothing but its depth, a thing a flame burns within being left out of that flame\'s', () => {
    expect(SOLID.side).toBe(THREE.DoubleSide); // (by the far ones alone a shadow began a wall's thickness from its foot)
    expect(SOLID.colorWrite).toBe(false);
    const [pyre, post] = [new THREE.BoxGeometry(1, 1, 1), new THREE.BoxGeometry(1, 1, 1)];
    const own = shadowMesh([pyre, post], new Map([[pyre, 7]]))!.geometry.getAttribute('aOwn');
    expect(new Set(Array.from(own.array).slice(0, 24))).toEqual(new Set([7]));
    expect(new Set(Array.from(own.array).slice(24))).toEqual(new Set([0]));
    expect(shadowMesh([post])!.geometry.getAttribute('aOwn')).toBeUndefined(); // (most chunks hold none, and pay nothing for it)
  });
});

describe('the lantern\'s map', () => {
  it('is drawn of what casts with the one material, and gives the scene and the screen back', () => {
    const lantern = createLanternShadow();
    const scene = new THREE.Scene();
    const drawn: { by: THREE.Material | null; into: unknown; from: number[] }[] = [];
    let bound: unknown = null;
    const renderer = {
      autoClear: true,
      getRenderTarget: () => bound,
      setRenderTarget: (t: unknown) => void (bound = t),
      render: (s: THREE.Scene, lens: THREE.Camera) => void drawn.push({ by: s.overrideMaterial, into: bound, from: lens.position.toArray() }),
    } as unknown as THREE.WebGLRenderer;
    lantern.render(renderer, scene, new THREE.PerspectiveCamera(), { x: 1, y: 2, z: 3 });
    expect(drawn).toHaveLength(0); // (the setting is off)
    lantern.enabled = true;
    lantern.render(renderer, scene, new THREE.PerspectiveCamera(), { x: 1, y: 2, z: 3 });
    expect(drawn[0]!.by).toBe(SOLID);
    expect(drawn[0]!.into).not.toBeNull();
    expect(drawn[0]!.from).toEqual([1, 2 + LANTERN_SHADOW.height, 3]);
    expect(scene.overrideMaterial).toBeNull();
    expect(bound).toBeNull();
  });

  it('holds the depths a perspective camera draws, which the shaders reckon with one over the metres', () => {
    const near = LANTERN_SHADOW.near;
    const far = LANTERN.range + LANTERN_SHADOW.reach;
    const lens = new THREE.PerspectiveCamera(LANTERN_SHADOW.fov, 1, near, far);
    lens.position.set(1, 2, 3);
    lens.lookAt(4, 2, 3);
    lens.updateMatrixWorld(true);
    const a = far / (far - near), b = near * a; // (softLit in shaders/softShadow.ts)
    for (const metres of [0.5, 2, 5.5, 9, 10.4]) {
      const p = new THREE.Vector3(1 + metres, 2, 3).applyMatrix4(lens.matrixWorldInverse).applyMatrix4(lens.projectionMatrix);
      expect(a - b / metres).toBeCloseTo(p.z * 0.5 + 0.5, 6); // window depth, as the depth texture holds it
    }
    expect(SHADOW_GLSL).toContain('float a = span.y / (span.y - span.x), b = span.x * a;');
    expect(SHADOW_GLSL).toContain('softLit(uLShadowMap, vec4(0.5), c, near1, slope, uLShadowNF,');
  });

  it('looks as far as the lantern shines, and no wider than a picture can be', () => {
    expect(LANTERN_SHADOW.reach).toBeGreaterThan(0);
    expect(LANTERN_SHADOW.fov).toBeLessThan(180);
    expect(LANTERN_SHADOW.height).toBeGreaterThan(LANTERN.height); // from the chest, not from the belt where the lantern hangs
    expect(LANTERN_SHADOW.strength).toBeLessThan(1); // a wall is not black: the rest of the light leaks round
    expect(LANTERN_SHADOW.bias).toBeLessThan(0.03); // what stands on the ground shades it from its very foot: a hand's breadth of light there and it floats
    expect(LANTERN_SHADOW.offset).toBeLessThan(0.03);
  });

  it('takes the shadow out of the lantern\'s light alone, in the world and on the sprites', () => {
    expect(WORLD_FRAG).toContain('float falloff = lanternFalloff(ld);');
    expect(WORLD_FRAG).toMatch(/if \(falloff > 0\.0\) lanternVis = mix\(1\.0, lanternLit\(vWorld, n\), uLShadow\.x \* \(1\.0 - self\)\)/);
    expect(WORLD_FRAG).toMatch(/lanternHue\(ld\) \* through \* falloff \* mix\(facing, share, character\) \* lanternVis/); // (2026-12-28: in its hue at that distance, and in the oil's under its font: shaders/lanternPool.ts, lanternCast.ts)
    expect(WORLD_FRAG).not.toMatch(/lampLight(Gloss)?\([^)]*\)[^;]*(lanternLit|lanternVis)/); // the lamps, fires and windows are not the lantern
    expect(SPRITE_VERT).toMatch(/vShade = vec2\(moon, lamp\)/); // the shadow of the lantern is taken at the creature's middle,
    expect(SPRITE_FRAG).toMatch(/bodyLantern = lanternAt\(toLamp\) \* lamp/); // and lays the light at each pixel, its own shadow taken there (round 113: shaders/bodyLight.ts)
  });
});
