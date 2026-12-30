/** The deep's worker (runner.ts): the first message brings the canvas it draws on, the rest what happens on the page. */

import { createRunner, type Told } from './runner';

const page = self as unknown as { postMessage(m: unknown): void; onmessage: ((e: MessageEvent<Told | { readonly canvas: OffscreenCanvas }>) => void) | null };
let hear: ((m: Told) => void) | null = null;
page.onmessage = (e) => {
  if ('canvas' in e.data) hear = createRunner(e.data.canvas, (m) => page.postMessage(m));
  else hear?.(e.data);
};
