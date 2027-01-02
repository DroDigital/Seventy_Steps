/**
 * 2027-01-01 (docs/GROUNDS.md): a photographed ground is megabytes, so a realm's are given to the graphics card one a frame before its land is built about
 * the investigator (render/groundsSent.ts), and no realm's that they are not near.
 */
import { describe, expect, it } from 'vitest';
import type { Texture } from 'three';
import { isScan } from '../src/data/groundScans';
import { REGIONS } from '../src/data/regions';
import { WORLD } from '../src/data/tuning';
import { groundsOf, pairOf, patchFaceOf } from '../src/render/groundFaces';
import { createGroundsSent, groundsAbout } from '../src/render/groundsSent';
import { regionAt } from '../src/world/worldMap';

const TILE = WORLD.regionChunks * WORLD.chunk;
const SPEED = 12 / 60; // metres a frame: a mount's gallop
const wanted = (id: string): string[] => {
  const patch = patchFaceOf(REGIONS.find((r) => r.id === id)!);
  const pair = pairOf(patch);
  const two = pair.length === 2;
  return [...groundsOf(id).filter((k) => isScan(k) && !(two && pair.includes(k))), ...(two ? [patch!] : [])].map((k) => `${k}:1`);
};

describe('the grounds sent to the graphics card (2027-01-01)', () => {
  it('goes one a frame, and a realm has all of its own before its land is built about one who rides there', () => {
    const sent: string[] = [];
    const grounds = createGroundsSent({ initTexture: (t: Texture) => void sent.push(t.name) });
    const [a, b] = [REGIONS[0]!, REGIONS.find((r) => r.id === 'dunwich')!].map((r) => ({ x: (r.area[0] + r.area[2] / 2) * TILE, z: (r.area[1] + r.area[3] / 2) * TILE }));
    const way = Math.hypot(b!.x - a!.x, b!.z - a!.z);
    const [dx, dz] = [(b!.x - a!.x) / way, (b!.z - a!.z) / way];
    const built = (WORLD.load + 1) * WORLD.chunk;
    const met = new Set<string>();
    for (let s = 0; s < way; s += SPEED) {
      const [x, z] = [a!.x + dx * s, a!.z + dz * s];
      const before = sent.length;
      grounds.update(x, z, s === 0);
      if (s > 0) expect(sent.length - before).toBeLessThanOrEqual(1);
      const next = regionAt(x + dx * built, z + dz * built);
      if (!next || met.has(next.id)) continue;
      met.add(next.id);
      for (const name of wanted(next.id)) expect(sent, `${next.id} at ${s.toFixed(0)} m`).toContain(name);
    }
    expect(met.size).toBeGreaterThan(1);
    expect(new Set(sent).size).toBe(sent.length); // (none twice)
    const far = wanted('yuggoth').filter((name) => ![...met].some((id) => wanted(id).includes(name)));
    expect(far.length).toBeGreaterThan(0);
    for (const name of far) expect(sent).not.toContain(name);
  }, 60_000);

  it('lets go of the grounds of a realm one has left behind, but for what a nearer one wears, and sends them again when one comes back', () => {
    const [sent, gone] = [[] as string[], [] as string[]];
    const seen = new Set<Texture>();
    const grounds = createGroundsSent({ initTexture: (t: Texture) => {
      sent.push(t.name);
      if (!seen.has(t)) t.addEventListener('dispose', () => void gone.push(t.name));
      seen.add(t);
    } });
    const middle = (id: string): [number, number] => {
      const r = REGIONS.find((q) => q.id === id)!;
      return [(r.area[0] + r.area[2] / 2) * TILE, (r.area[1] + r.area[3] / 2) * TILE];
    };
    const stand = (id: string, frames: number): void => {
      grounds.update(...middle(id), true);
      for (let i = 0; i < frames; i++) grounds.update(...middle(id), false);
    };
    stand('yuggoth', 60 * 60);
    expect(gone).toEqual([]);
    stand('dunwich', 20 * 60);
    expect(gone, 'not at once').toEqual([]);
    stand('dunwich', 60 * 60);
    const shared = new Set(wanted('dunwich'));
    expect(gone.sort()).toEqual(wanted('yuggoth').filter((n) => !shared.has(n)).sort());
    sent.length = 0;
    stand('yuggoth', 0);
    for (const n of wanted('yuggoth')) if (!shared.has(n)) expect(sent).toContain(n);
  }, 60_000);

  it('asks first for those of the land a game begins on, and for those about the place where one was left', () => {
    const begun = new Set(groundsAbout());
    for (const kind of groundsOf(REGIONS[0]!.id)) expect(begun).toContain(kind);
    const yuggoth = REGIONS.find((r) => r.id === 'yuggoth')!;
    expect(groundsOf('yuggoth').some((kind) => !begun.has(kind))).toBe(true);
    const left = new Set(groundsAbout({ x: (yuggoth.area[0] + 0.5) * TILE, z: (yuggoth.area[1] + 0.5) * TILE }));
    for (const kind of groundsOf('yuggoth')) expect(left).toContain(kind);
  });
});
