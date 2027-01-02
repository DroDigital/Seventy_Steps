/**
 * The afflictions on whoever walks as a figure (2026-12-29; shaders/ailed.ts draws them, render/ailShown.ts says how far each has them): the investigator and
 * the companion, on every material of theirs that a gaze could turn to stone. Their creatures' like is in a creature's row of texels. Render only.
 */

import * as THREE from 'three';
import type { Entity } from '../core/ecs';
import { AIL_COLOURS } from '../data/ailLook';
import { AIL_FLOATS, ailsOn, bloodSeen, layAils } from './ailShown';
import { createBodyAils, type BodyAils } from './ails/bodyAils';
import type { AilSkin } from './ails/layers';
import type { Figure } from './figures';
import { SKIN_AIL } from './shaders/skinRow';

/** Lets a material of theirs show them. */
export function takesAils(m: THREE.ShaderMaterial): void {
  m.uniforms.uAiled = { value: new THREE.Vector4() };
  m.uniforms.uAiledMind = { value: new THREE.Vector4() };
}

const wraps = new WeakMap<Figure, BodyAils>();
const row = new Float32Array(AIL_FLOATS);
const TALL = 1.8; // metres

/** Their skin, for what is laid on it: none of a figure that has not one skin of its own. */
export function ailSkinOf(f: Figure): AilSkin | null {
  if (!f.skin?.fitted) return null;
  const { uniforms } = f.skin.mesh.material as THREE.ShaderMaterial;
  const levels = f.skin.mesh.parent!.children as THREE.Mesh[];
  return {
    geo: levels[levels.length - 1]!.geometry,
    defines: { AIL_FIGURE: '', LOOSE_COAT: '' },
    uniforms: { uBones: uniforms.uBones!, uGone: uniforms.uGone!, uMap: uniforms.uMap!, uGore: { value: new THREE.Vector3(...AIL_COLOURS.blood) } },
  };
}

/** What wraps and grows on their figure (render/ails/): its own skin again, by its own bones. Made the first time there is something of it. */
function wrap(f: Figure, id: Entity, ill: boolean): void {
  let its = wraps.get(f);
  if (!its) {
    const skin = ill ? ailSkinOf(f) : null;
    if (!skin) return;
    wraps.set(f, (its = createBodyAils(f.root, skin)));
  }
  its.begin();
  if (ill) {
    layAils(id, row, -SKIN_AIL * 4);
    its.lay(0, TALL, row, (id * 0.618) % 1);
  }
  its.finish();
}

/** Lays what `id` has on their figure, which stands at height `foot`. */
export function layFigureAils(f: Figure, id: Entity, foot: number): void {
  const s = ailsOn(id);
  wrap(f, id, s !== undefined);
  for (const m of f.materials) {
    (m.uniforms.uAiled?.value as THREE.Vector4 | undefined)?.set(bloodSeen(s?.bleed), s?.poison ?? 0, s?.burn ?? 0, s?.frost ?? 0);
    (m.uniforms.uAiledMind?.value as THREE.Vector4 | undefined)?.set(s?.delirium ?? 0, foot, s?.body.beat ?? 0, s ? Math.atan2(s.body.cold[0], s.body.cold[1]) : 0);
  }
}
