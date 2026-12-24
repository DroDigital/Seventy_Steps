/** A pool of short Quarks showers, one emitter per simultaneous impact, batched
 * together. In world space a new impact never drags the last one's embers with it. */
import * as THREE from 'three';
import {
  ApplyForce, BatchedRenderer, Bezier, ConeEmitter, ConstantColor, ConstantValue,
  IntervalValue, ParticleSystem, PiecewiseBezier, SizeOverLife, Vector3, Vector4,
} from 'three.quarks';
import type { V3 } from '../core/geom';
import { ADDED } from './blend';

export function createDebrisSparks(scene: THREE.Scene, count: number) {
  const batch = new BatchedRenderer();
  batch.name = 'Impact sparks';
  batch.visible = false;
  scene.add(batch);
  const material = new THREE.MeshBasicMaterial({ transparent: true, ...ADDED, depthWrite: false });
  const systems = Array.from({ length: count }, () => {
    const sparks = new ParticleSystem({
      duration: 0.1, looping: false, worldSpace: true, autoDestroy: false,
      shape: new ConeEmitter({ radius: 0.23, angle: 1.15 }),
      startLife: new IntervalValue(0.25, 0.75),
      startSpeed: new IntervalValue(1.6, 5),
      startSize: new IntervalValue(0.025, 0.065),
      startColor: new ConstantColor(new Vector4(1, 0.73, 0.39, 0.8)),
      emissionOverTime: new ConstantValue(0),
      emissionBursts: [{ time: 0, count: new ConstantValue(22), cycle: 1, interval: 0.1, probability: 1 }],
      behaviors: [
        new ApplyForce(new Vector3(0, -1, 0), new ConstantValue(7)),
        new SizeOverLife(new PiecewiseBezier([[new Bezier(1, 0.85, 0.45, 0), 0]])),
      ],
      material,
    });
    sparks.emitter.rotation.x = -Math.PI / 2;
    scene.add(sparks.emitter);
    batch.addSystem(sparks);
    sparks.stop();
    return sparks;
  });
  batch.traverse((o) => { if (o instanceof THREE.Mesh) for (const m of [o.material].flat()) Object.assign(m, ADDED); }); // (the library draws them with a material of its own, and does not take the alpha's part over)
  let next = 0;
  let left = 0;
  return {
    burst(at: V3) {
      const sparks = systems[next];
      next = (next + 1) % count;
      sparks.emitter.position.set(at.x, at.y + 0.12, at.z);
      sparks.emitter.updateMatrixWorld();
      sparks.restart();
      sparks.play();
      left = 0.9;
    },
    update(dt: number) {
      batch.visible = left > 0;
      if (left <= 0 || dt <= 0) return;
      batch.update(dt);
      left -= dt;
    },
    clear() {
      left = 0;
      batch.visible = false;
      for (const sparks of systems) sparks.stop();
    },
  };
}
