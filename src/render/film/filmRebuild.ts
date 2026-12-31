/**
 * The film's picture made twice as fine as it was drawn, by a small network of our own (2026-12-27, asked for: "image upscaling & AI reconstruction"; shaders/filmRebuild.ts): what is drawn at
 * nine hundred lines is shown on a screen of twice as many with its edges and its fine lines found again, and a slow machine may draw fewer and lose little. Render only.
 */

import * as THREE from 'three';
import { FILM_NET, type FilmNet } from '../../data/filmNet';
import { firstLayer, nextLayer, REBUILT_FRAG, type NetLayer } from '../shaders/filmRebuild';
import { createPass, sheetOf, sized, type Pass, type Uniforms } from './filmPass';

/** The network's layers, from the bytes they are kept in. */
export function layersOf(net: FilmNet): NetLayer[] {
  const bytes = Uint8Array.from(atob(net.numbers), (c) => c.charCodeAt(0));
  const numbers = Float32Array.from(new Int16Array(bytes.buffer), (n) => n * net.unit);
  let o = 0;
  return net.layers.map(([from, to, wide]) => {
    const weights = numbers.subarray(o, (o += from * to * wide * wide));
    const bias = numbers.subarray(o, (o += to));
    return { from, to, wide, weights, bias };
  });
}

export interface FilmRebuild {
  readonly passes: readonly Pass<Uniforms>[];
  /** Lays the picture into `out`, twice as fine as it is. */
  draw(renderer: THREE.WebGLRenderer, picture: THREE.WebGLRenderTarget, out: THREE.WebGLRenderTarget): void;
  dispose(): void;
}

export function createFilmRebuild(net: FilmNet = FILM_NET): FilmRebuild {
  const layers = layersOf(net);
  const picture = { value: null as THREE.Texture | null };
  const many = layers[0].to / 4;
  const [one, two] = [sheetOf({ sharp: true, many }), sheetOf({ sharp: true, many })];
  const rest = sheetOf({ sharp: true });
  /** What each layer is laid on, and so what the next one reads. */
  const onto = layers.map((_, i) => (i === layers.length - 1 ? rest : i % 2 ? two : one));
  const steps = layers.map((l, i) => (i ? createPass<Uniforms>(nextLayer(l), Object.fromEntries(onto[i - 1].textures.map((t, k) => [`tSheet${k}`, { value: t }]))) : createPass<Uniforms>(firstLayer(l), { tPrint: picture })));
  const last = createPass<Uniforms>(REBUILT_FRAG, { tPrint: picture, tRest: { value: rest.texture }, uMuch: { value: 1 } });
  return {
    passes: [...steps, last],
    draw(renderer, from, out) {
      picture.value = from.texture;
      for (const s of [one, two, rest]) sized(s, from.width, from.height);
      steps.forEach((p, i) => p.draw(renderer, onto[i]));
      sized(out, from.width * 2, from.height * 2);
      last.draw(renderer, out);
    },
    dispose() {
      for (const p of [...steps, last]) p.dispose();
      for (const s of [one, two, rest]) s.dispose();
    },
  };
}
