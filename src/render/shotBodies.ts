/**
 * The bodies of the shots, kept (2026-12-25; render/shotShapes.ts builds them): sculpted ahead, off the page's own thread, from the moment the game
 * is opened (render/madeAhead.ts), and one wanted before it has come is made where it is wanted. Whoever draws one is given a geometry of its own over
 * the same numbers, to hang its instances' own on.
 */

import * as THREE from 'three';
import type { ShotForm } from '../data/shotForms';
import { geometryOf, type Sculpted } from './sculpted';
import { SHAPES } from './shotShapes';

const kept = new Map<ShotForm, THREE.BufferGeometry>();

export function bodyOf(form: ShotForm): THREE.BufferGeometry {
  let body = kept.get(form);
  if (!body) kept.set(form, (body = SHAPES[form]()));
  const own = new THREE.BufferGeometry();
  own.setIndex(body.index);
  for (const [name, a] of Object.entries(body.attributes)) own.setAttribute(name, a);
  return own;
}

/** One sculpted off the page's thread (render/madeAhead.ts), kept unless it was wanted before it came. */
export function keepBody(form: ShotForm, sculpted: Sculpted): void {
  if (!kept.has(form)) kept.set(form, geometryOf(sculpted));
}
