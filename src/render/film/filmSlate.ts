/**
 * The numbers a film starts from (2026-12-25). The world's shaders and the post pass read a hundred and more that whatever is in the world has set, and a
 * set needs them as they are where there is no world: the box the world's lamps are held to lay empty over a new game, and the opening's lamps
 * lit nothing. So a film clears all of them, lays its own, and puts back what it found. Render only.
 */

import * as THREE from 'three';
import { createPostPass, type PostPass } from '../postPass';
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
      each.forEach((back, i) => (value[i] = back())); // (a film lays its own shadow maps in the same slots)
      return value;
    }] as const;
  });
  return () => {
    for (const [name, back] of kept) u[name].value = back();
  };
}

/** The world's numbers as they were before there was a world: this is read as the game's scripts are. */
const untouched = keepUniforms(worldUniforms);

/** The two that are not the world's: the brightness the player asked for, and that the picture's alpha tells a character (the pipeline says it once). */
const THEIRS = new Set(['uGamma', 'uMarkCharacters']);

/** Clears the world's numbers and the post pass's; the answer puts back what they were. */
export function cleanSlate(post: PostPass): () => void {
  const [world, pass] = [keepUniforms(worldUniforms), keepUniforms(post.uniforms)];
  const [shared, now] = [worldUniforms as Uniforms, post.uniforms as Uniforms];
  const theirs = Object.keys(shared).filter((name) => THEIRS.has(name)).map((name) => [name, shared[name].value] as const);
  untouched();
  for (const [name, value] of theirs) shared[name].value = value;
  const clean = createPostPass(new THREE.Texture());
  for (const [name, { value }] of Object.entries(clean.uniforms as Uniforms)) {
    const texture = value === null || (value as THREE.Texture).isTexture;
    if (texture || THEIRS.has(name) || now[name] === shared[name]) continue;
    const mine = now[name].value;
    if (Array.isArray(value) && Array.isArray(mine) && copied(mine[0])) mine.forEach((v, i) => (v as Copied).copy(value[i]));
    else if (copied(mine)) mine.copy(value);
    else now[name].value = value;
  }
  return () => {
    world();
    pass();
  };
}
