/**
 * When somebody's body cannot be had (2027-01-02; render/figureModels.ts `bodyLost`): that is told of them, and only of them, so that the journal keeps their sign in place of a picture of
 * the figure made in code (render/showpieces.ts), and the game goes on.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, expect, it, vi } from 'vitest';
import { bodyLost, bodyReady, loadFigureModels } from '../src/render/figureModels';

afterEach(() => vi.unstubAllGlobals());

it('is lost where its file was asked for and did not come, and nobody else is', async () => {
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  vi.stubGlobal('fetch', async (url: string) => (url.includes('majors_man') ? new Response('', { status: 404 }) : new Response(Uint8Array.from(readFileSync(join('public', url))).buffer)));
  expect(bodyLost('majors_man'), 'not before it was asked for').toBe(false);
  await loadFigureModels(['majors_man', 'clapham_lee']);
  expect([bodyReady('clapham_lee'), bodyLost('clapham_lee')]).toEqual([true, false]);
  expect(bodyLost('majors_man')).toBe(true);
  expect(bodyLost('nobody_at_all'), 'who never had one has lost none').toBe(false);
});
