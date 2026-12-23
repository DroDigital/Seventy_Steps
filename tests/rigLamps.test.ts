/**
 * The lamps of what the investigator rides (render/rigLamps.ts): the chariot's two brass lanterns, on their hooks beside him on every ride, were blocks that shone of themselves
 * and lit nothing, and so were the motor car's two beside its windscreen. Each is a lamp now: clear glass in its frame, a wick, and the flame of every other lamp on it,
 * that goes with the rig and with the swing of its hook, and lights the ground beside the wheels (2026-12-23).
 */
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { createActorViews } from '../src/render/actorViews';
import { HEARD_LIGHTS } from '../src/render/audio/heardLights';
import { createLooseFires, kindle, kindled, putOutLooseFires } from '../src/render/looseFires';
import { createMount } from '../src/render/mounts';
import { createWorldLights } from '../src/render/worldLights';
import { place, scriptedGame } from './helpers';

describe("a rig's lamps", () => {
  afterEach(putOutLooseFires);

  it('are lamps: a wick in clear glass, in a frame one sees between, and nothing that shines of itself', () => {
    for (const [id, name, count] of [['grey', 'side-lantern', 2], ['automobile', 'cowl-lantern', 2], ['chariot', 'coach-lantern', 2]] as const) {
      const visual = createMount(id);
      visual.root.updateMatrixWorld(true);
      const lamps: THREE.Object3D[] = [];
      visual.root.traverse((o) => void (o.name === name && lamps.push(o)));
      expect(lamps, id).toHaveLength(count);
      expect(visual.flames, id).toHaveLength(count);
      for (const lamp of lamps) {
        const flame = visual.flames.find((f) => { for (let p: THREE.Object3D | null = f.at; p; p = p.parent) if (p === lamp) return true; return false; });
        expect(flame, `${id}: a flame in each`).toBeDefined();
        const [solid, glass]: [THREE.Mesh[], THREE.Mesh[]] = [[], []];
        lamp.traverse((o) => { if (o instanceof THREE.Mesh) ((o.material as THREE.ShaderMaterial).transparent ? glass : solid).push(o); });
        expect(glass.length, `${id}: glass`).toBeGreaterThan(0);
        for (const m of solid) expect((m.material as THREE.ShaderMaterial).uniforms.uEmissive.value, `${id}: no block of light`).toBeLessThan(0.2);
        const heart = flame!.at.getWorldPosition(new THREE.Vector3());
        const under = new THREE.Raycaster(heart.clone().add(new THREE.Vector3(0.003, 0.02, 0.002)), new THREE.Vector3(0, -1, 0), 0, 0.06);
        for (const m of solid) (m.material as THREE.ShaderMaterial).side = THREE.DoubleSide;
        expect(under.intersectObjects(solid).length, `${id}: it stands on its wick`).toBeGreaterThan(0);
        heart.y += flame!.tall * 0.5;
        let open = 0;
        for (let k = 0; k < 48; k++) {
          const a = (k / 48) * Math.PI * 2;
          if (new THREE.Raycaster(heart, new THREE.Vector3(Math.sin(a), 0, Math.cos(a)), 0, 0.3).intersectObjects(solid).length === 0) open++;
        }
        expect(open / 48, `${id}: its flame is seen from all about`).toBeGreaterThan(0.6);
        const top = new THREE.Raycaster(heart, new THREE.Vector3(0, 1, 0), 0, 1).intersectObjects(solid)[0]; // the cap over it
        expect(top, `${id}: a cap over it`).toBeDefined();
        expect(top!.distance, `${id}: the flame has room under its cap`).toBeGreaterThan(flame!.tall * 0.6);
      }
      visual.dispose();
    }
  });

  it('burn as it is ridden, where the rig has got to, and are out as it is left', () => {
    const { g, player } = scriptedGame();
    for (const id of g.ecs.c.model.keys()) if (id !== player) g.ecs.c.model.delete(id);
    place(g, player, 0, 0, 0);
    const [scene, batch] = [new THREE.Scene(), new THREE.Scene()];
    const [views, fires] = [createActorViews(scene, g), createLooseFires(batch)];
    const geo = (batch.children[0] as THREE.Mesh).geometry as THREE.InstancedBufferGeometry;
    let time = 0;
    const seen = (frames: number): THREE.Vector3[] => {
      for (let i = 0; i < frames; i++) {
        views.update(0, (time += 1 / 60));
        fires.update(new THREE.Vector3(0, 2, 6), time);
      }
      const f = geo.getAttribute('aFlame');
      return Array.from({ length: geo.instanceCount }, (_, i) => new THREE.Vector3(f.getX(i), f.getY(i), f.getZ(i)));
    };
    expect(seen(2)).toHaveLength(1); // (his own lantern)
    g.player.mount.active = 'grey';
    expect(seen(40)).toHaveLength(3);
    expect([...kindled()]).toHaveLength(2);
    const tr = g.ecs.c.transform.get(player)!;
    tr.pos.x = tr.prev.x = 40;
    for (const f of seen(40)) expect(Math.abs(f.x - 40)).toBeLessThan(1.6);
    for (const l of kindled()) expect(Math.abs(Math.abs(l.x - 40) - 1)).toBeLessThan(0.3);
    g.player.mount.active = null;
    expect(seen(60)).toHaveLength(1);
    expect([...kindled()]).toEqual([]);
    g.player.mount.active = 'grey';
    expect(seen(40)).toHaveLength(3);
    g.events.emit('Teleported', { entity: player, from: { ...tr.pos }, to: { ...tr.pos } });
    expect([...kindled()], 'gone with its rig at once').toEqual([]);
  });

  it('a slight flame lights what is about it, but has no shadow drawn for it and is not heard as a street lamp is', () => {
    const { g } = scriptedGame();
    const lights = createWorldLights(() => g.world);
    const eye = new THREE.Vector3(0, 1.6, 0);
    const tick = (): void => { for (let t = 0; t < 3; t += 0.1) lights.update(eye, t, null); };
    kindle('a', { x: 1, y: 1.4, z: 0, kind: 'lamp', flame: 0, power: 0.4 });
    tick();
    expect(lights.casters).toHaveLength(1);
    expect(HEARD_LIGHTS).toHaveLength(1);
    kindle('a', null);
    kindle('b', { x: 1, y: 1.4, z: 0, kind: 'lamp', flame: 0, power: 0.4, slight: true });
    tick();
    expect(lights.casters).toHaveLength(0);
    expect(HEARD_LIGHTS).toHaveLength(0);
  });
});
