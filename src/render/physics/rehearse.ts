/**
 * A heap that falls where nobody looks, once, as the physics is read beside the scene. The browser makes each part of a WebAssembly ready only when it
 * is first called for, and the whole of the engine is called for by its first step: the first kill of an evening stopped the picture for it (80 ms in the cloud's
 * machine on 2026-12-30, 3 ms since). So one of everything that falls in a fight falls here beforehand: limbs on their joints, a lump, a board, over level and
 * uneven ground, against a wall, until the first of it lies.
 */

import { ActiveHooks, ColliderDesc, EventQueue, JointData, RigidBodyDesc, RigidBodyType, World, type RigidBody } from '@dimforge/rapier3d';
import { FALLEN } from './fallen';

const STEPS = 24;

export function rehearse(): void {
  const world = new World({ x: 0, y: -9.81, z: 0 });
  world.integrationParameters.maxCcdSubsteps = 1;
  world.createCollider(ColliderDesc.cuboid(2, 0.5, 2).setTranslation(-2, -0.5, 0));
  world.createCollider(ColliderDesc.heightfield(4, 4, Float32Array.from({ length: 25 }, (_, i) => 0.05 * (i % 3)), { x: 4, y: 1, z: 4 }).setTranslation(2, 0, 0));
  world.createCollider(ColliderDesc.cylinder(1, 0.3).setTranslation(0, 1, 1));
  const loose = (x: number, y: number, z: number): RigidBody => world.createRigidBody(RigidBodyDesc.dynamic().setTranslation(x, y, z).setLinvel(0, -3, 0.5).setCcdEnabled(true).setSoftCcdPrediction(FALLEN.sees).setAdditionalPgsIterations(2));
  const shape = (desc: ColliderDesc, body: RigidBody): void => void world.createCollider(desc.setActiveHooks(ActiveHooks.FILTER_CONTACT_PAIRS), body);
  const bodies: RigidBody[] = [];
  for (const x of [-1, -0.1, 1]) {
    for (let k = 0; k < 4; k++) {
      const limb = loose(x, 0.25 + 0.3 * k, 0.1 * k);
      shape(ColliderDesc.capsule(0.1, 0.08), limb);
      if (k) world.createImpulseJoint(JointData.spherical({ x: 0, y: 0.15, z: 0 }, { x: 0, y: -0.15, z: 0 }), bodies[bodies.length - 1], limb, false).setContactsEnabled(false);
      bodies.push(limb);
    }
    const lump = loose(x + 0.2, 0.3, 0);
    shape(ColliderDesc.cuboid(0.05, 0.03, 0.04), lump);
    const board = loose(x, 0.2, 0.3);
    shape(ColliderDesc.convexHull(new Float32Array([-0.3, 0, 0, 0.3, 0, 0, 0, 0.05, 0.05, 0, 0.05, -0.05, 0, -0.05, 0])) ?? ColliderDesc.ball(0.1), board);
    bodies.push(lump, board);
  }
  const unheard = new EventQueue(true);
  const hooks = { filterContactPair: (_a: number, _b: number, a: number, b: number): number | null => ((a + b) % 5 ? 1 : null), filterIntersectionPair: (): boolean => false };
  for (let i = 0; i < STEPS; i++) {
    world.step(unheard, hooks);
    for (const b of bodies) {
      b.setAngularDamping(0.6);
      b.applyImpulse({ x: 0, y: 0, z: 0.001 }, true);
    }
    if (i === STEPS / 2) for (const b of bodies.slice(0, 6)) b.setBodyType(RigidBodyType.Fixed, false);
  }
  world.contactPairsWith(bodies[0].collider(0), () => undefined);
  unheard.free();
  world.free();
}
