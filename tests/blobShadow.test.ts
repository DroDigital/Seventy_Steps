/**
 * The blob under every body, and the people among the shadows (round 83; render/blobShape.ts, shadows.ts, moonShadow.ts, actorViews.ts,
 * personCast.ts): the blob as wide as the body is painted and drawn out from the moon, and every person throwing their own shape's shadow,
 * by the moon, by every lamp, and by the lantern but for the investigator, who carries it.
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { BLOB } from '../src/data/fxTuning';
import { TRADERS } from '../src/data/npcs';
import { blobShape } from '../src/render/blobShape';
import { createActorViews } from '../src/render/actorViews';
import { LAMP_CASTER, LANTERN_CASTER } from '../src/render/casterScene';
import type { FigureSkin } from '../src/render/figureSkin';
import { skinPoint } from '../src/render/figureSkinMath';
import { CASTER, personShadow } from '../src/render/moonShadow';
import { SKIN_HEADER } from '../src/render/shaders/skin';
import { createShadows } from '../src/render/shadows';
import { castSilhouettes } from '../src/render/silhouetteCasters';
import { worldUniforms } from '../src/render/worldMaterial';
import { createWorldGame } from '../src/systems/game';
import { spawnCreature } from '../src/systems/creatures';
import { actFor } from '../src/systems/actFor';
import { npcLife } from '../src/systems/npcLife';

describe('the blob shadow', () => {
  it('is as it was where the moon casts none and the body is painted as its capsule', () => {
    const b = blobShape(0.4, undefined, 0, null);
    expect(b.across).toBeCloseTo(0.4 * BLOB.base, 6);
    expect(b.along).toBeCloseTo(b.across, 6);
    expect(b.shift).toBe(0);
    expect(b.alpha).toBeCloseTo(BLOB.dark, 6);
  });

  it('is as wide as a body is painted, up to a limit, and not narrower than its capsule', () => {
    expect(blobShape(1, 3.3, 0, null).across).toBeCloseTo(1 * BLOB.base * 1.65, 6);
    expect(blobShape(1, 30, 0, null).across).toBeCloseTo(1 * BLOB.base * BLOB.grow, 6);
    expect(blobShape(1, 0.5, 0, null).across).toBeCloseTo(1 * BLOB.base, 6);
  });

  it('is drawn out away from the moon, the more the lower it is, and lighter for it', () => {
    const high = blobShape(1, undefined, 0, { x: 0, y: 1, z: 0 });
    expect(high.along).toBeCloseTo(high.across, 6); // overhead: a disc
    const low = blobShape(1, undefined, 0, { x: 0.9, y: 0.3, z: 0 });
    const lower = blobShape(1, undefined, 0, { x: 0.99, y: 0.1, z: 0 });
    expect(low.along).toBeGreaterThan(low.across);
    expect(lower.along).toBeGreaterThanOrEqual(low.along);
    expect(lower.along / lower.across).toBeLessThanOrEqual(BLOB.most + 1e-9);
    expect(low.alpha).toBeLessThan(BLOB.dark);
    expect(Math.sin(low.yaw)).toBeLessThan(-0.9); // the moon is toward +x: the shadow goes toward -x
    expect(low.shift).toBeGreaterThan(0);
  });

  it('is laid under a creature the way shadows.ts is told, and shrinks and fades with a hover', () => {
    const g = createWorldGame();
    const scene = new THREE.Scene();
    const painted = new Map<number, number>();
    const stands = new Map<number, { x: number; z: number }>();
    const shadows = createShadows(scene, g, painted, stands);
    const batch = scene.children[0] as THREE.InstancedMesh;
    const me = g.ecs.c.transform.get(g.player.id)!.pos;
    const id = spawnCreature(g, 'ghoul', { x: me.x + 4, z: me.z, yaw: 0 })!;
    const at = g.ecs.c.transform.get(id)!.pos;
    worldUniforms.uShadow.value.x = 0;
    shadows.update(1);
    const [m, p, q, sc] = [new THREE.Matrix4(), new THREE.Vector3(), new THREE.Quaternion(), new THREE.Vector3()];
    const find = (): { x: number; sx: number; sz: number } => { // the blob nearest the creature
      let best = { x: 0, sx: 0, sz: 0, d: Infinity };
      for (let i = 0; i < batch.count; i++) {
        batch.getMatrixAt(i, m);
        m.decompose(p, q, sc);
        const d = Math.hypot(p.x - at.x, p.z - at.z);
        if (d < best.d) best = { x: p.x, sx: sc.x, sz: sc.z, d };
      }
      return best;
    };
    const flat = find();
    expect(flat.x).toBeCloseTo(at.x, 4);
    expect(flat.sx).toBeCloseTo(flat.sz, 6);
    worldUniforms.uShadow.value.x = 1;
    worldUniforms.uLightDir.value.set(0.95, 0.25, 0).normalize();
    shadows.update(1);
    const drawn = find();
    expect(drawn.sz).toBeGreaterThan(drawn.sx);
    expect(drawn.x).toBeLessThan(at.x); // away from the moon, which is toward +x
    painted.set(id, 4);
    shadows.update(1);
    expect(find().sx).toBeGreaterThan(drawn.sx);
    worldUniforms.uShadow.value.x = 0;
    stands.set(id, { x: at.x + 1.3, z: at.z }); // a scene's clip has stood it away from its own place
    shadows.update(1);
    expect(find().x).toBeCloseTo(at.x + 1.3, 4);
  });
});

/** Who casts now, as a person does (render/personCast.ts), and in which of the maps: `draw` stands each for the camera of the layer it is asked for. */
const people = (): THREE.Mesh[] => castSilhouettes.scene.children.filter((o): o is THREE.Mesh => o.name === 'person-cast');
function castInto(layer: number): THREE.Mesh[] {
  const camera = new THREE.PerspectiveCamera();
  camera.layers.set(layer);
  castSilhouettes.draw({ autoClear: true, render: () => undefined } as unknown as THREE.WebGLRenderer, camera, { x: 0, y: 5, z: 0, point: true });
  return people().filter((m) => m.visible);
}

describe('people among the shadows', () => {
  it('throw the shape they are drawn in, posed as they are: a trader\'s head is where he leans it against the lamp', () => {
    const g = createWorldGame();
    npcLife(g, 1 / 60);
    const shoulder = TRADERS.find(t => actFor(t.id)?.kind === 'shoulder')!;
    const traders = ['morgan', shoulder.id];
    const me = g.ecs.c.transform.get(g.player.id)!.pos;
    for (const [id, who] of g.ecs.c.npc) if (traders.includes(who)) Object.assign(g.ecs.c.transform.get(id)!.pos, { x: me.x + 20, z: me.z }); // (whoever is far off is not built: 2026-12-28. Their figures lean at their lamps all the same)
    for (const id of g.ecs.c.model.keys()) {
      if (!traders.includes(g.ecs.c.npc.get(id) ?? '')) g.ecs.c.model.delete(id);
    }
    const before = new Set(people());
    const scene = new THREE.Scene();
    const views = createActorViews(scene, g);
    for (let frame = 1; frame <= 20; frame++) views.update(1, frame / 10);
    const roots = scene.children.filter(o => o.getObjectByName('skin'));
    const casts = people().filter((m) => !before.has(m));
    expect(roots).toHaveLength(traders.length);
    expect(casts).toHaveLength(traders.length);
    for (const root of roots) {
      const { skin } = root.getObjectByName('skin') as THREE.Mesh & { skin: FigureSkin };
      root.updateMatrixWorld(true);
      const cast = casts.find((m) => m.matrixWorld === (skin.mesh.parent instanceof THREE.LOD ? skin.mesh.parent.levels.at(-1)!.object : skin.mesh).matrixWorld)!;
      expect(cast, 'it stands where the body drawn does, whatever moves that').toBeDefined();
      castSilhouettes.begin({ x: 1, z: 0 }); // (a frame: its joints are laid once in each)
      cast.onBeforeRender(null!, null!, null!, null!, null!, null!);
      const joints = ((cast.material as THREE.ShaderMaterial).uniforms.uBones.value.image.data as Float32Array).subarray(SKIN_HEADER * 4);
      const head = skin.bones[skin.names.indexOf('head')];
      const crown = new THREE.Vector3(0, 0.15, 0).applyMatrix4(new THREE.Matrix4().copy(skin.inverseBind[skin.names.indexOf('head')]).invert()); // a point of the head, in the body at rest
      const { at } = skinPoint(joints, [skin.names.indexOf('head'), 0, 0, 0], [1, 0, 0, 0], [crown.x, crown.y, crown.z]);
      const thrown = new THREE.Vector3(...at).applyMatrix4(cast.matrixWorld);
      expect(thrown.distanceTo(head.localToWorld(new THREE.Vector3(0, 0.15, 0)))).toBeLessThan(0.01);
    }
  });

  it('stand in every map, but the one who carries the lantern in none of its own; and are taken out as they leave', () => {
    const before = new Set(people());
    const g = createWorldGame();
    const scene = new THREE.Scene();
    const me = g.ecs.c.transform.get(g.player.id)!.pos;
    for (const id of g.ecs.c.npc.keys()) Object.assign(g.ecs.c.transform.get(id)!.pos, { x: me.x + 20, z: me.z }); // (whoever is far off is not built: 2026-12-28)
    const views = createActorViews(scene, g);
    views.update(1, 10, false);
    views.update(1, 10.1, false); // (nobody throws, the merchants and the sleepers included)
    const mine = (layer: number): THREE.Mesh[] => castInto(layer).filter((m) => !before.has(m));
    const [moon, lantern, lamps] = [mine(CASTER), mine(LANTERN_CASTER), mine(LAMP_CASTER)];
    expect(moon.length).toBeGreaterThan(5);
    expect(lamps).toEqual(moon);
    expect(lantern.length).toBe(moon.length - 1);
    scene.updateMatrixWorld(true);
    const [carrier] = moon.filter((m) => !lantern.includes(m));
    const at = new THREE.Vector3().setFromMatrixPosition(carrier.matrixWorld);
    expect(Math.hypot(at.x - me.x, at.z - me.z)).toBeLessThan(0.5);
    for (const id of [...g.ecs.c.model.keys()]) if (id !== g.player.id) g.ecs.c.model.delete(id);
    views.update(1, 10.2, false);
    expect(people().filter((m) => !before.has(m))).toEqual([carrier]);
  }, 120_000);

  it('have a figure of boxes where they have no skin: in the moon\'s map, and the lantern\'s but for its carrier', () => {
    expect(personShadow(0.9).layers.isEnabled(CASTER)).toBe(true);
    expect(personShadow(0.9).layers.isEnabled(LANTERN_CASTER)).toBe(false);
    const lit = personShadow(0.9, true);
    expect(lit.layers.isEnabled(CASTER)).toBe(true);
    expect(lit.layers.isEnabled(LANTERN_CASTER)).toBe(true);
  });
});
