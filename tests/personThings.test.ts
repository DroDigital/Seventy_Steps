/**
 * What people work with, in its picture (render/personThings.ts): the large picture that comes later lies as the small page of the file does, or the thing wears it upside down. Nobody sees that
 * on the light table, which has the page alone (2027-01-02: a case, a trowel and a bucket of mortar did, in the game).
 */
import { readFileSync } from 'node:fs';
import { afterEach, expect, it, vi } from 'vitest';
import { PERSON_THINGS } from '../src/data/personThings';
import { loadThings } from '../src/render/personThings';

afterEach(() => vi.unstubAllGlobals());

it('reads each picture from its lowest row up, as a page is read', async () => {
  const read: (ImageBitmapOptions | undefined)[] = [];
  const asked: string[] = [];
  vi.stubGlobal('fetch', async (url: string) => {
    asked.push(url);
    return new Response(readFileSync(`public/${url.slice(url.indexOf('people/'))}`));
  });
  vi.stubGlobal('createImageBitmap', async (_: Blob, how?: ImageBitmapOptions) => {
    read.push(how);
    return { width: 1024, height: 1024, close: () => undefined };
  });
  await loadThings(Object.keys(PERSON_THINGS));
  const things = Object.values(PERSON_THINGS).flat();
  await vi.waitFor(() => expect(read).toHaveLength(things.length));
  expect(asked.filter((url) => url.endsWith('.jpg'))).toHaveLength(things.length);
  for (const how of read) expect(how).toMatchObject({ imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
});
