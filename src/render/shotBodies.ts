/**
 * The bodies of the shots, kept (2026-12-25; render/shotShapes.ts builds them): sculpted ahead in a thread of their own from the moment the game
 * is opened (`warmShots`), and one wanted before it has come is made where it is wanted. Whoever draws one is given a geometry of its own over the
 * same numbers, to hang its instances' own on.
 */

import * as THREE from 'three';
import { SHOT_FORMS, type ShotForm } from '../data/shotForms';
import { SHAPES } from './shotShapes';
import type { Body } from './shotWorker';

const kept = new Map<ShotForm, THREE.BufferGeometry>();

export function bodyOf(form: ShotForm): THREE.BufferGeometry {
  let body = kept.get(form);
  if (!body) kept.set(form, (body = SHAPES[form]()));
  const own = new THREE.BufferGeometry();
  own.setIndex(body.index);
  for (const [name, a] of Object.entries(body.attributes)) own.setAttribute(name, a);
  return own;
}

export function warmShots(): void {
  if (typeof Worker === 'undefined') return;
  try {
    const worker = new Worker(new URL('./shotWorker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }: MessageEvent<Body | null>) => {
      if (!data) return worker.terminate();
      if (kept.has(data.form)) return; // (made meanwhile, where it was wanted)
      const g = new THREE.BufferGeometry();
      g.setIndex(new THREE.BufferAttribute(data.index, 1));
      for (const { name, size, array } of data.attrs) g.setAttribute(name, new THREE.BufferAttribute(array, size));
      kept.set(data.form, g);
    };
    worker.onerror = (e) => {
      console.warn('shots: no worker', e.message);
      worker.terminate();
    };
    worker.postMessage(SHOT_FORMS);
  } catch {
    // no worker to be had: each is made as it is wanted
  }
}
