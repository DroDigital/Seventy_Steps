/**
 * The far bodies as they come from their files (public/far, made by tools/far; docs/HORIZON.md): fetched before a realm that shows them is come into,
 * unpacked on a thread of their own (farWorker.ts) and kept; what was sculpted in the Studio comes with the picture it wears. A body whose file cannot be had is only not there. Render only.
 */

import * as THREE from 'three';
import { readFarModel, type FarModel } from './farFormat';
import type { Unpacked } from './farWorker';

export interface FarShape { model: FarModel; geometry: THREE.BufferGeometry; page: THREE.Texture | null }

const kept = new Map<string, FarShape>();
const asked = new Map<string, Promise<void>>();
const pages = new Map<string, Promise<THREE.Texture>>(); // (what was cut out of another wears the other's picture: one of it for both)

function geometryOf(m: FarModel): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('aPlace', new THREE.BufferAttribute(m.place, 4, true));
  g.setAttribute('aTurn', new THREE.BufferAttribute(m.normal, 4, true));
  g.setAttribute('aMatter', new THREE.BufferAttribute(m.matter, 4));
  if (m.joints) g.setAttribute('aJoints', new THREE.BufferAttribute(m.joints, 4));
  if (m.page) g.setAttribute('aPage', new THREE.BufferAttribute(m.page, 2, true));
  g.setIndex(new THREE.BufferAttribute(m.drawn, 1));
  g.setDrawRange(0, m.index.length);
  const [x0, y0, z0, x1, y1, z1] = m.box;
  g.boundingBox = new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1));
  g.boundingSphere = g.boundingBox.getBoundingSphere(new THREE.Sphere());
  return g;
}

/** Which of a body's faces are drawn: all of them, or the few that do for a mirror's water. Said before each drawing of it, for all that draw it share the one shape. */
export function drawFaces({ geometry, model }: FarShape, mirrored: boolean): void {
  const few = model.drawn.length - model.index.length;
  if (mirrored && few) geometry.setDrawRange(model.index.length, few);
  else geometry.setDrawRange(0, model.index.length);
}

/** A body, ready to be stood. */
export const farShapeOf = (m: FarModel, page: THREE.Texture | null = null): FarShape => ({ model: m, geometry: geometryOf(m), page });

/** Keeps a body read elsewhere (the tests read them from the disk). */
export const keepFarModel = (m: FarModel, page: THREE.Texture | null = null): void => void kept.set(m.id, farShapeOf(m, page));

/** Unpacks a body's file on a thread of its own; where there is none to be had, here. */
const unpack = ((): ((buffer: ArrayBuffer) => Promise<FarModel>) => {
  let thread: Worker | null = null;
  let gone = typeof Worker === 'undefined';
  let asks = 0;
  const waiting = new Map<number, { come(m: FarModel): void; fail(e: unknown): void }>();
  return (buffer) => {
    if (!gone && !thread) {
      try {
        thread = new Worker(new URL('./farWorker.ts', import.meta.url), { type: 'module' });
        thread.onmessage = ({ data }: MessageEvent<Unpacked>) => {
          const w = waiting.get(data.ask);
          waiting.delete(data.ask);
          if (data.model) w?.come(data.model);
          else w?.fail(new Error(data.error));
        };
        thread.onerror = (e) => { // (what was sent to it is asked for again, and read here)
          gone = true;
          thread?.terminate();
          thread = null;
          for (const w of waiting.values()) w.fail(new Error(`the far bodies' thread is gone: ${e.message}`));
          waiting.clear();
        };
      } catch {
        gone = true;
      }
    }
    if (!thread) return readFarModel(buffer);
    return new Promise((come, fail) => {
      waiting.set(++asks, { come, fail });
      thread!.postMessage({ ask: asks, buffer }, [buffer]);
    });
  };
})();

async function bytesOf(file: string): Promise<Response> {
  const r = await fetch(`${import.meta.env.BASE_URL}far/${file}`);
  if (!r.ok) throw new Error(`${r.status}`);
  return r;
}

/** The picture a body wears, as it came: its rows from the top, as its places on it are told. It is drawn out of its file before it is given to the card. */
function pageOf(id: string): Promise<THREE.Texture> {
  let p = pages.get(id);
  if (!p) {
    p = bytesOf(`${id}.webp`).then((r) => r.blob()).then((b) => createImageBitmap(b, { imageOrientation: 'none', premultiplyAlpha: 'none', colorSpaceConversion: 'none' })).then((image) => {
      const t = new THREE.Texture(image);
      t.name = `far:${id}`;
      t.flipY = false;
      t.colorSpace = THREE.NoColorSpace; // (colours are display sRGB from end to end)
      t.anisotropy = 8;
      t.needsUpdate = true;
      return t;
    });
    p.catch(() => pages.delete(id)); // (asked for again with the body)
    pages.set(id, p);
  }
  return p;
}

export const farShape = (id: string): FarShape | null => kept.get(id) ?? null;

const WAITS = [5, 30, 120]; // seconds before one that could not be had is asked for again
const failed = new Map<string, { tries: number; until: number }>();
const HERE = Promise.resolve();

function ask(id: string): Promise<void> | undefined {
  const was = failed.get(id);
  if (was && performance.now() < was.until) return undefined;
  const p = bytesOf(`${id}.s7f`)
    .then((r) => r.arrayBuffer())
    .then(unpack)
    .then(async (m) => keepFarModel(m, m.wears ? await pageOf(m.wears) : null))
    .then(() => void failed.delete(id), (e: unknown) => {
      const tries = (was?.tries ?? 0) + 1;
      failed.set(id, { tries, until: performance.now() + WAITS[Math.min(tries, WAITS.length) - 1]! * 1000 });
      if (tries === 1) console.warn(`the far body ${id} cannot be had:`, e);
    })
    .finally(() => asked.delete(id));
  asked.set(id, p);
  return p;
}

/** Fetches what is not here yet: the promise is kept when all of it has come, or cannot. It may be called every frame. */
export function fetchFar(ids: readonly string[]): Promise<void> {
  const wanted = ids.filter((id) => !kept.has(id));
  return wanted.length ? Promise.all(wanted.map((id) => asked.get(id) ?? ask(id))).then(() => undefined) : HERE;
}
