/**
 * The colours of the pictures the films' people were made with (2027-01-02; tools/film/originals.py, the investigator's from tools/film/tones.py): a shipped body's page is brought down to 192 of them, his to
 * 256, and near a lens a cheek was a map of flat countries, with a border round each. They are laid on somebody's own copy of their page first of all, before it is dyed or made finer (bodies.ts, filmCast.ts),
 * and what those pictures have besides, finer than a page's texels, lies over them (fine.ts). Render only.
 */

import type * as THREE from 'three';
import type { FigureSkin } from '../figureSkin';

/** Who has them: whoever stands in a film. The demo has the people of the opening and its own, and may not even name the others. */
export const TONED: readonly string[] = ['investigator', 'peaslee', 'willett', 'gilman', 'carter', 'morgan', 'wilmarth', 'zamacona', ...(__DEMO__ ? [] : ['curtis', 'dyer'])];

/** A page's red, green and blue, texel by texel. */
interface Tones {
  size: number;
  rgb: Uint8Array;
}
const tones = new Map<string, Tones>();

/** After four letters and how wide the page is, packed: its red, and how far green is from that and blue from green, a sheet each; each byte less the one before it in its row, a row's first less the one below. */
export async function readTones(data: ArrayBuffer): Promise<Tones> {
  const size = new DataView(data).getUint32(4, true);
  const packed = new Blob([new Uint8Array(data, 8)]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  const less = new Uint8Array(await new Response(packed).arrayBuffer());
  const texels = size * size;
  if (less.length !== texels * 3) throw new Error(`${less.length} bytes, not ${texels * 3}`);
  const rgb = new Uint8Array(texels * 3);
  for (let sheet = 0; sheet < 3; sheet++) {
    for (let i = 0; i < texels; i++) { // (a byte: it goes round)
      const n = sheet * texels + i;
      if (i % size) less[n] += less[n - 1];
      else if (i) less[n] += less[n - size];
      rgb[i * 3 + sheet] = less[n] + (sheet ? rgb[i * 3 + sheet - 1] : 0);
    }
  }
  return { size, rgb };
}

export const giveTones = (who: string, its: Tones): void => void tones.set(who, its);

let come: Promise<unknown> | undefined;
/** Sends for them, once. Without them somebody is painted as the world has them: that is all. */
export const bringTones = (): Promise<unknown> =>
  (come ??= Promise.all(TONED.map((who) => fetch(`${import.meta.env.BASE_URL}film/people/${who}.tones.bin`)
    .then(async (r) => giveTones(who, await readTones(await (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))))
    .catch((e: unknown) => console.warn(`the tones of ${who} did not come`, e)))));

/** Lays `who`'s on the page of `skin`, which is one of theirs. */
export function toned(skin: FigureSkin, who: string): void {
  const its = tones.get(who === 'player' ? 'investigator' : who);
  const texture = (skin.mesh.material as THREE.ShaderMaterial).uniforms.uMap.value as THREE.DataTexture;
  if (!its || texture.image.width !== its.size) return;
  const rgba = new Uint8Array(texture.image.data as Uint8Array);
  for (let i = 0, n = 0; i < its.rgb.length; i += 3, n += 4) {
    rgba[n] = its.rgb[i];
    rgba[n + 1] = its.rgb[i + 1];
    rgba[n + 2] = its.rgb[i + 2];
  }
  texture.image.data = rgba;
  texture.needsUpdate = true;
}
