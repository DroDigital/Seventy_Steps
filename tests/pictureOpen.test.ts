import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { openPicture } from '../src/render/models/pictureOpen';

// The pictures of the creatures' sheets come over whatever line the game is served by: what is given up is a picture that has fallen silent, never one that is slow (render/models/pictureOpen.ts).

/** A server whose answers are written by hand: `send` gives a piece of the picture at a path, `end` is its last. */
function line(): { send(path: string): void; end(path: string): void } {
  const open = new Map<string, ReadableStreamDefaultController<Uint8Array>>();
  vi.stubGlobal('fetch', (path: string, { signal }: { signal: AbortSignal }) => Promise.resolve(new Response(new ReadableStream<Uint8Array>({
    start(body) {
      open.set(path, body);
      signal.addEventListener('abort', () => body.error(signal.reason));
    },
  }), { headers: { 'content-type': 'image/jpeg' } })));
  return { send: (path) => open.get(path)!.enqueue(new Uint8Array(100)), end: (path) => open.get(path)!.close() };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('createImageBitmap', (blob: Blob) => Promise.resolve({ bytes: blob.size, type: blob.type }));
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('waits for a picture that is slow in coming, and has the whole of it', async () => {
  const { send, end } = line();
  const picture = openPicture('a.jpg');
  for (let k = 0; k < 5; k++) {
    await vi.advanceTimersByTimeAsync(15_000);
    send('a.jpg');
  }
  await vi.advanceTimersByTimeAsync(15_000);
  end('a.jpg');
  expect(await picture).toEqual({ bytes: 500, type: 'image/jpeg' });
});

it('waits for one whose turn has not come, as long as the others are coming', async () => {
  const { send, end } = line();
  const [first, second] = [openPicture('a.jpg'), openPicture('b.jpg')];
  for (let k = 0; k < 5; k++) {
    await vi.advanceTimersByTimeAsync(15_000);
    send('a.jpg');
  }
  end('a.jpg');
  await first;
  await vi.advanceTimersByTimeAsync(15_000);
  send('b.jpg');
  end('b.jpg');
  expect(await second).toEqual({ bytes: 100, type: 'image/jpeg' });
});

it('gives up one that has fallen silent, and leaves no clock running', async () => {
  const { send } = line();
  const picture = openPicture('a.jpg').catch(String);
  await vi.advanceTimersByTimeAsync(5_000);
  send('a.jpg');
  await vi.advanceTimersByTimeAsync(30_000);
  expect(await picture).toContain('a.jpg: nothing came');
  expect(vi.getTimerCount()).toBe(0);
});

it('says so where there is none', async () => {
  vi.stubGlobal('fetch', () => Promise.resolve(new Response('no', { status: 404 })));
  await expect(openPicture('a.jpg')).rejects.toThrow('a.jpg: 404');
});
