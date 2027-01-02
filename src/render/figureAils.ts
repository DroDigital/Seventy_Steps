/**
 * The afflictions on whoever walks as a figure (2026-12-29; shaders/ailed.ts draws them, render/ailShown.ts says how far each has them): the investigator and
 * the companion, on every material of theirs that a gaze could turn to stone. Their creatures' like is in a creature's row of texels. Render only.
 */

import * as THREE from 'three';
import type { Entity } from '../core/ecs';
import { ailsOn, bloodSeen } from './ailShown';
import type { Figure } from './figures';

/** Lets a material of theirs show them. They are well until somebody says otherwise (a new Vector4 has a w of 1: he was all rime wherever nothing lays it, as in a film). */
export function takesAils(m: THREE.ShaderMaterial): void {
  m.uniforms.uAiled = { value: new THREE.Vector4(0, 0, 0, 0) };
  m.uniforms.uAiledMind = { value: new THREE.Vector2() };
}

/** Lays what `id` has on their figure, which stands at height `foot`. */
export function layFigureAils(f: Figure, id: Entity, foot: number): void {
  const s = ailsOn(id);
  for (const m of f.materials) {
    (m.uniforms.uAiled?.value as THREE.Vector4 | undefined)?.set(bloodSeen(s?.bleed), s?.poison ?? 0, s?.burn ?? 0, s?.frost ?? 0);
    (m.uniforms.uAiledMind?.value as THREE.Vector2 | undefined)?.set(s?.delirium ?? 0, foot);
  }
}
