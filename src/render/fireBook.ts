/**
 * The game's fire as it was simulated (2026-12-22; tools/flames/sim_fire.py, data/fireBook.ts): the pages of each fire's loop, how bright it is along the line of
 * sight and how that brightness is moving, opened once as the world is made (`loadFireBook`) into one array texture of a page a layer: light in red, motion in
 * green and blue. Until it is open every page is dark. render/flames.ts draws from it.
 */

import * as THREE from 'three';
import { still } from '../core/jobs';
import { FIRE_BOOK } from '../data/fireIndex';

export type BookFire = keyof typeof FIRE_BOOK.fires;
/** A layer's texels: the widest page's; a narrower one stands in its middle. */
export const PAGE = { w: Math.max(...Object.values(FIRE_BOOK.fires).map((f) => f.w)), h: Math.max(...Object.values(FIRE_BOOK.fires).map((f) => f.h)) } as const;

const texture = (data: Uint8Array, w: number, h: number, n: number): THREE.DataArrayTexture => {
  const t = new THREE.DataArrayTexture(data as Uint8Array<ArrayBuffer>, w, h, n);
  t.format = THREE.RGBAFormat;
  t.type = THREE.UnsignedByteType;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter; // (a far fire is a few pixels of its page: without the smaller ones it would glitter)
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
};

/** What the flames' shader reads the pages by (its value is changed as the book is opened). */
export const FIRE_PAGES_UNIFORM: { value: THREE.DataArrayTexture } = { value: texture(new Uint8Array([0, 128, 128, 255]), 1, 1, 1) };

/** The packed pages as their numbers: each the difference from what its left and lower neighbours promised. */
function unpacked(raw: Uint8Array, from: number, n: number, w: number, h: number): Uint8Array {
  const out = new Uint8Array(n * w * h);
  for (let p = 0, i = 0; p < n; p++) {
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++, i++) out[i] = (raw[from + i] + (((x ? out[i - 1] : 0) + (y ? out[i - w] : 0)) >> 1)) & 63;
    }
  }
  return out;
}

/** The book's pages from its inflated bytes, laid out as the texture holds them. */
export function openBook(raw: Uint8Array): Uint8Array {
  const book = new Uint8Array(PAGE.w * PAGE.h * FIRE_BOOK.pages * 4);
  for (let i = 0; i < book.length; i += 4) book.set([0, 128, 128, 255], i);
  let at = 0;
  for (const f of Object.values(FIRE_BOOK.fires)) {
    const [mw, mh, inset] = [f.w >> 2, f.h >> 2, (PAGE.w - f.w) >> 1];
    const light = unpacked(raw, at, f.frames, f.w, f.h);
    at += light.length;
    const move = unpacked(raw, at, f.frames * 2, mw, mh); // (a page's sideways motion, then its upward)
    at += move.length;
    for (let p = 0; p < f.frames; p++) {
      const across = p * 2 * mw * mh, up = across + mw * mh;
      for (let y = 0; y < f.h; y++) {
        const v = Math.min(mh - 1, Math.max(0, (y + 0.5) / 4 - 0.5)), v0 = Math.min(mh - 2, Math.floor(v)), b = v - v0;
        for (let x = 0; x < f.w; x++) {
          const u = Math.min(mw - 1, Math.max(0, (x + 0.5) / 4 - 0.5)), u0 = Math.min(mw - 2, Math.floor(u)), a = u - u0;
          const k = v0 * mw + u0;
          const eased = (o: number): number => (move[o + k] * (1 - a) + move[o + k + 1] * a) * (1 - b) + (move[o + k + mw] * (1 - a) + move[o + k + mw + 1] * a) * b;
          const o = (((f.from + p) * PAGE.h + y) * PAGE.w + inset + x) * 4;
          book[o] = Math.round(light[(p * f.h + y) * f.w + x] * (255 / 63));
          book[o + 1] = Math.round(128 + (eased(across) - 32) * (127 / 31));
          book[o + 2] = Math.round(128 + (eased(up) - 32) * (127 / 31));
        }
      }
    }
  }
  if (at !== raw.length) throw new Error(`the fire book holds ${raw.length} bytes, not ${at}`);
  return book;
}

/** The book's bytes, inflated. */
export async function readBook(): Promise<Uint8Array> {
  const { FIRE_PAGES } = await import('../data/fireBook');
  const small = Uint8Array.from(atob(FIRE_PAGES.replace(/_p/g, '+').replace(/_s/g, '/')), (c) => c.charCodeAt(0));
  return new Uint8Array(await new Response(new Blob([small]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
}

let opened: Promise<void> | null = null;

/** Opens the book, once; again, where that failed. */
export function loadFireBook(): Promise<void> {
  if (!opened) {
    opened = readBook().then(async (raw) => {
      await still();
      FIRE_PAGES_UNIFORM.value.dispose();
      FIRE_PAGES_UNIFORM.value = texture(openBook(raw), PAGE.w, PAGE.h, FIRE_BOOK.pages);
    });
    opened.catch(() => (opened = null));
  }
  return opened;
}
