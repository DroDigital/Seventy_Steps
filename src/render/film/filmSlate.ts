/**
 * The numbers a film starts from (2026-12-25). The world's shaders read a hundred and more that whatever is in the world has set, and a set needs them as they are where there is no world: the box
 * the world's lamps are held to lay empty over a new game, and the opening's lamps lit nothing. So a film clears all of them, lays its own, and puts back what it found. Render only.
 */

import type * as THREE from 'three';
import { worldUniforms } from '../worldMaterial';

type Uniforms = Record<string, { value: unknown }>;
type Copied = { copy(from: unknown): unknown; clone(): unknown };
const copied = (v: unknown): v is Copied => !!v && typeof v === 'object' && !(v as THREE.Texture).isTexture && typeof (v as Copied).copy === 'function' && typeof (v as Copied).clone === 'function';

/** Every number of a set of uniforms as it stands; the answer puts them back, into the same objects. */
export function keepUniforms(u: Uniforms): () => void {
  /** What puts one of them back: the same object, with what it held. */
  const keep = (v: unknown): (() => unknown) => {
    if (!copied(v)) return () => v;
    const was = v.clone();
    return () => v.copy(was) ?? v;
  };
  const kept = Object.entries(u).map(([name, { value }]) => {
    if (!Array.isArray(value)) return [name, keep(value)] as const;
    const each = value.map(keep);
    return [name, () => {
      each.forEach((back, i) => (value[i] = back()));
      return value;
    }] as const;
  });
  return () => {
    for (const [name, back] of kept) u[name].value = back();
  };
}

/** The world's numbers as they were before there was a world: this is read as the game's scripts are. */
const untouched = keepUniforms(worldUniforms);

/** Clears the world's numbers; the answer puts back what they were. */
export function cleanSlate(): () => void {
  const back = keepUniforms(worldUniforms);
  const { value } = worldUniforms.uMarkCharacters; // (that a picture's alpha tells a character: the pipeline says it once)
  untouched();
  worldUniforms.uMarkCharacters.value = value;
  return back;
}
