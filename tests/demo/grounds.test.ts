/**
 * The demo's land and what is over it, in the demo's own build of the sources (`vitest --mode demo`; 2026-12-31): of the photographed grounds it knows those its own land wears and no other,
 * every one of those is among the files it ships, and it has no sky of a realm it has not.
 */
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { demoShip } from '../../tools/demo/assets.ts';
import { DEMO_LANDS } from '../../tools/demo/rules/keep.ts';
import { KEEP } from '../../src/data/demoContent.ts';
import { isCombed, LAID_SCANS, SCAN_KINDS } from '../../src/data/groundScans.ts';
import { REGIONS } from '../../src/data/regions.ts';
import { SKIES } from '../../src/data/skies.ts';
import { SURFACE_RELIEF } from '../../src/data/surfaceRelief.ts';
import { HOLDS } from '../../src/data/underfoot.ts';
import { groundsOf, landFaceOf } from '../../src/render/groundFaces.ts';
import { TEXTURE_KINDS } from '../../src/render/textures.ts';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const sorted = (names: Iterable<string>): string[] => [...new Set(names)].sort();
const PAINTED: readonly string[] = TEXTURE_KINDS;
/** What the demo's land wears, as the demo itself has it. */
const worn = sorted(REGIONS.flatMap((r) => groundsOf(r.id)).filter((kind) => !PAINTED.includes(kind)));

describe("the demo's grounds", () => {
  it('are those its land wears, and no other', () => {
    expect(sorted(SCAN_KINDS)).toEqual(worn);
    expect([...LAID_SCANS].filter((kind) => !worn.includes(kind))).toEqual([]);
    expect(SCAN_KINDS.filter(isCombed).length).toBeGreaterThan(0);
  });

  it('are in its build, each and all', () => {
    const shipped = demoShip(ROOT, new Set()).files.filter((f) => f.startsWith('ground/'));
    expect(sorted(shipped)).toEqual(worn.map((kind) => `ground/${kind}.webp`));
  });

  it('lie under all of its land, the bare land past its realms too', () => {
    expect(DEMO_LANDS.filter((id) => !REGIONS.some((r) => r.id === id))).toEqual([]);
    for (const r of REGIONS) expect(worn, r.id).toContain(landFaceOf(r));
  });

  it('hold as much of the rain as is drawn on them (2027-01-02)', () => {
    expect(sorted(Object.keys(HOLDS))).toEqual(sorted(DEMO_LANDS));
    const kinds: Record<string, { pool?: number }> = SURFACE_RELIEF.kinds;
    for (const r of REGIONS) expect(HOLDS[r.id]!.land, r.id).toBe(kinds[landFaceOf(r)]?.pool ?? 0);
  });
});

describe('what is over them', () => {
  it('is the sky of its own realms, and of no other', () => expect(sorted(Object.keys(SKIES))).toEqual(sorted(KEEP.regions)));
});
