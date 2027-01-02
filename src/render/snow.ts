/**
 * 2026-12-23, snow that gives way (docs/SURFACE_MAPS.md): the field (render/snowField.ts) and the wind's drifts (render/snowDrifts.ts) as the one
 * texture the world shader reads them from (shaders/snow.ts): three layers, what is pressed near and finely, the same far and coarsely, the drifts.
 * One texture, since the ground's shader has the sixteenth and last place a browser promises it for this alone.
 *  - Nothing is made and nothing sent until the investigator first comes to a land of snow: twelve megabytes then, once, and afterwards only the
 *    rectangles that have changed, given to the GPU before the picture is drawn (`snowSend`).
 *  - The drifts are made a little a frame (`snowTick`), level until they are done; under the loading veil at once.
 */

import * as THREE from 'three';
import { SNOW } from '../data/snowTuning';
import { drain } from '../core/slicer';
import { driftSteps } from './snowDrifts';
import { snowField, windowOf, type Sent } from './snowField';
import { trailsClear } from './snowTrail';
import { SNOW_NONE, snowUniforms } from './snowUniforms';

const N = SNOW.field.size;

let texture: THREE.DataArrayTexture | null = null;
let drifts: Generator<void, Uint8Array> | null = null;
let whole = false; // the texture has yet to be sent whole
let drifted = false; // and the drifts since they were made

/** The bytes made and given to the shaders. */
function begin(): void {
  const bytes = snowField.begin();
  const drift = N * N * 4 * 2;
  bytes.fill(128, drift); // level, until they are made
  texture = new THREE.DataArrayTexture(bytes as Uint8Array<ArrayBuffer>, N, N, 3);
  texture.name = 'snow';
  texture.magFilter = texture.minFilter = THREE.LinearFilter;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
  whole = true;
  drifts = driftSteps();
  snowUniforms.uSnowMap.value = texture;
}

/** The drifts laid in their layer, over and over until it is full (their tile goes a whole number of times into it). */
function layDrifts(tile: Uint8Array): void {
  const [n, bytes, from] = [SNOW.drift.tile, snowField.bytes!, N * N * 4 * 2];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i += n) bytes.set(tile.subarray((j % n) * n * 4, ((j % n) + 1) * n * 4), from + (j * N + i) * 4);
  drifts = null;
  drifted = true;
}

/** The drifts made for `budget` milliseconds of this frame, or to their end (Infinity). */
export function snowTick(budget: number): void {
  if (!drifts) return;
  if (budget === Infinity) return layDrifts(drain(drifts));
  for (const start = performance.now(); performance.now() - start < budget; ) {
    const step = drifts.next();
    if (step.done) return layDrifts(step.value);
  }
}

/** One drawn frame about (x, z): `snowy`, the land here is one of snow (else nothing is done, and nothing of it is read); `dt` seconds have gone by, the snow filling in `fast` times as on a calm night. */
export function snowAbout(x: number, z: number, snowy: boolean, dt: number, fast: number): void {
  const box = snowUniforms.uSnowBox.value;
  snowField.pass(dt, fast);
  if (!snowy) {
    box.w = box.z = 0;
    return;
  }
  if (!texture) begin();
  snowField.recentre(x, z);
  snowField.settle();
  const w = windowOf(snowField);
  box.set(w.x, w.z, w.near, w.far);
}

const at = new THREE.Vector3();
let packed = new Uint8Array(SNOW.field.tile * SNOW.field.tile * 4);
const parcel = new THREE.DataTexture(packed, 1, 1); // what a rectangle is sent in: never a texture of its own
parcel.generateMipmaps = false;

/**
 * What has changed given to the GPU (before the picture is drawn: never in the midst of a pass). Each rectangle goes packed, its own bytes and no more: named as a
 * part of the whole sheet it was the whole sheet the browser copied every time, twelve megabytes for a print.
 */
export function snowSend(renderer: THREE.WebGLRenderer): void {
  if (!texture) return;
  const sent = snowField.sent();
  if (whole) {
    renderer.initTexture(texture);
    whole = false;
    if (!drifted) return;
  }
  const bytes = snowField.bytes!;
  const send = ({ layer, x, y, w, h }: Sent): void => {
    if (packed.length < w * h * 4) packed = new Uint8Array(w * h * 4);
    for (let j = 0; j < h; j++) {
      const from = ((layer * N + y + j) * N + x) * 4;
      packed.set(bytes.subarray(from, from + w * 4), j * w * 4);
    }
    Object.assign(parcel.image, { data: packed.subarray(0, w * h * 4), width: w, height: h });
    renderer.copyTextureToTexture(parcel, texture!, null, at.set(x, y, layer));
  };
  if (drifted) {
    drifted = false;
    send({ layer: 2, x: 0, y: 0, w: N, h: N });
    packed = new Uint8Array(SNOW.field.tile * SNOW.field.tile * 4); // (the drifts are sent once: no need to keep room for them)
  }
  for (const s of sent) send(s);
}

/** A new game, or a journey: the snow is whole again. */
export function snowClear(): void {
  snowField.clear();
  trailsClear();
  snowUniforms.uSnowBox.value.set(0, 0, 0, 0);
}

/** `?debug` `window.snow`: what it holds. */
export const snowStats = (): { pieces: number; made: boolean; drifts: boolean } => ({ pieces: snowField.count, made: !!texture && texture !== SNOW_NONE, drifts: !drifts });
