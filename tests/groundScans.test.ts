/**
 * The open land's photographed grounds (data/groundScans.ts, public/ground, tools/ground; 2026-12-31, docs/GROUNDS.md): every one has its file, its recipe, a painted ground to stand in for
 * it and a place where it is worn, every realm has grounds of its own, and every photograph is credited. Rules, and not one look: a recipe or a realm's choice may change freely under them.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { isCombed, isScan, LAID_SCANS, SCAN_KINDS, SCAN_SIZE, SCANS } from '../src/data/groundScans';
import { LANDLESS, REGIONS } from '../src/data/regions';
import { SURFACE_RELIEF } from '../src/data/surfaceRelief';
import { CLIFF_FACE, groundsOf, landFaceOf, pairOf, patchFaceOf, roadFaceOf, strandFace } from '../src/render/groundFaces';
import { TEXTURE_KINDS } from '../src/render/textures';

const files = readdirSync('public/ground').filter((f) => f.endsWith('.webp'));
const recipes = readFileSync('tools/ground/recipes.py', 'utf8');
const sorted = (names: Iterable<string>): string[] => [...names].sort();
const OPEN = REGIONS.filter((r) => !LANDLESS.has(r.id));
/** What a realm's open land is made of: its ground and what lies over it. */
const landOf = (r: (typeof REGIONS)[number]): string[] => [landFaceOf(r), ...pairOf(patchFaceOf(r))].filter((k) => k !== undefined);

describe('the files (public/ground)', () => {
  it('are one to a ground, and none of them is a ground nobody knows', () => {
    expect(sorted(files)).toEqual(sorted(SCAN_KINDS.map((kind) => `${kind}.webp`)));
  });

  it.each(SCAN_KINDS)('%s is a webp of its colour above its height', (kind) => { // (the reader gives a file of another size up for the painted one: render/groundScans.ts)
    const b = readFileSync(`public/ground/${kind}.webp`);
    const says = (from: number, to: number): string => String.fromCharCode(...b.subarray(from, to));
    const side = (byte: number): number => (b[byte]! | (b[byte + 1]! << 8)) & 0x3fff;
    expect([says(0, 4), says(8, 16)]).toEqual(['RIFF', 'WEBPVP8 ']);
    expect([side(26), side(28)]).toEqual([SCAN_SIZE, 2 * SCAN_SIZE]);
  });

  it('are what tools/ground/recipes.py makes, each and all', () => {
    const list = /^GROUNDS = .*?\(\n([^)]*)\)/m.exec(recipes)![1]!;
    expect(sorted(list.match(/\w+/g)!)).toEqual(sorted(SCAN_KINDS));
  });

  it('are made of photographs that are all credited, and nothing is credited that is not in them', () => {
    const taken = new Set([...recipes.matchAll(/\bscan\('(\w+)'/g)].map((m) => m[1]!));
    const credited = [...readFileSync('public/ground/CREDITS.md', 'utf8').matchAll(/^\| \[(\w+)\]/gm)].map((m) => m[1]!);
    expect(sorted(credited), 'run python3 -I tools/ground/credits.py').toEqual(sorted(taken));
  });
});

describe('the grounds (data/groundScans.ts)', () => {
  it('each have a painted one to stand in for them, and are lit by a relief of their own', () => {
    for (const kind of SCAN_KINDS) {
      expect(TEXTURE_KINDS, kind).toContain(SCANS[kind].like);
      expect(SURFACE_RELIEF.kinds, kind).toHaveProperty(kind);
      expect(TEXTURE_KINDS as readonly string[], kind).not.toContain(kind); // (a name is either painted or photographed)
    }
  });

  it('are laid, or combed by wind and water, or neither; and none is both', () => { // (a laid one is never turned, a combed one never laid across itself)
    const combed = [...SCAN_KINDS, ...TEXTURE_KINDS].filter(isCombed);
    expect(combed.filter((k) => !isScan(k))).toEqual([]);
    expect([...LAID_SCANS].filter((k) => !isScan(k))).toEqual([]);
    expect(combed.filter((k) => isScan(k) && LAID_SCANS.has(k))).toEqual([]);
    expect(combed.length).toBeGreaterThan(0);
    expect(LAID_SCANS.size).toBeGreaterThan(0);
  });

  it('are each worn somewhere', () => {
    const worn = new Set<string>(OPEN.flatMap((r) => groundsOf(r.id)));
    expect(SCAN_KINDS.filter((kind) => !worn.has(kind))).toEqual([]);
  });
});

describe('the realms (render/groundFaces.ts)', () => {
  it('each have a photographed ground of their own underfoot, and every ground they name is one there is', () => {
    const known = new Set<string>([...SCAN_KINDS, ...TEXTURE_KINDS]);
    for (const r of OPEN) {
      const named = [...landOf(r), ...groundsOf(r.id), roadFaceOf(r.id, 'cobble'), strandFace(r.id, 'sand')];
      expect(named.filter((kind) => !known.has(kind)), r.id).toEqual([]);
      if (landFaceOf(r) !== 'snow') expect(isScan(landFaceOf(r)), r.id).toBe(true); // (snow lies by rules of its own: render/snowField.ts)
    }
  });

  it('no two of them stand on the same land', () => { // (but for the snow, which is snow everywhere: the Mountains', and the Cloud Summit's)
    const lands = OPEN.filter((r) => landFaceOf(r) !== 'snow').map((r) => [r.id, landOf(r).join(' ')] as const);
    const twice = lands.filter(([id, land]) => lands.some(([other, its]) => other !== id && its === land));
    expect(twice).toEqual([]);
  });

  it('and their cliffs are cut in one of them', () => expect(isScan(CLIFF_FACE)).toBe(true));
});
