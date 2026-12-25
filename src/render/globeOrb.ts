/**
 * One of the spheres that are gates in Yog-Sothoth's court (his arena, data/entities/outerGods.ts; systems/signatures/yogSothoth.ts), under the
 * same film as his own globes and showing this place a moment off, as they do (shaders/globes.ts; 2026-12-24, Phase 20d). What it shows is not
 * where it leads: the sphere one comes out of is drawn at the step, and nobody knows it before. Render only.
 */

import * as THREE from 'three';
import { YOG } from '../data/tuning';
import { MOMENTS, wantMoments } from './moments';
import { createWorldMaterial } from './worldMaterial';

const RADIUS = 0.9;

export function globeOrb(seed: number): THREE.Group {
  const root = new THREE.Group();
  const material = createWorldMaterial({ texture: 'water', emissive: 0.35 });
  material.defines = { ...material.defines, GLOBE_ORB: '' };
  Object.assign(material.uniforms, MOMENTS, { uOrb: { value: new THREE.Vector3(seed, 1, 1) } });
  const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(RADIUS, 3), material);
  orb.name = 'orb';
  orb.position.y = YOG.height;
  orb.onBeforeRender = wantMoments;
  root.add(orb);
  return root;
}
