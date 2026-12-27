/** The surface of the chariot's horse and wagon (docs/MOUNTS.md "The surface"; tools/mounts/relief.py): their pictures whole, a page of how each texel leans and shines, and the light that reads it. */
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { forgetMountModels, loadMountModels, mountModel } from '../src/render/mountModels';
import { mountPages } from '../src/render/mountPages';
import { createMount, type MountId } from '../src/render/mounts';
import type { ModelLod } from '../src/render/models/modelFormat';

beforeAll(async () => {
  vi.stubGlobal('fetch', async (url: string) => new Response(new Uint8Array(readFileSync(`public/${url.replace(/^\//, '')}`))));
  await loadMountModels();
  vi.unstubAllGlobals();
});
afterAll(forgetMountModels);

/** The volume within each piece of a mesh (its triangles that meet at a point): below nothing when it is wound inside out. */
function volumes(lod: ModelLod, only: (vertex: number) => boolean): number[] {
  const place = new Map<string, number>(), at = new Int32Array(lod.verts), up = Array.from({ length: lod.verts }, (_, i) => i);
  for (let i = 0; i < lod.verts; i++) {
    const key = [0, 1, 2].map((k) => Math.round(lod.pos[i * 3 + k]! * 2e4)).join();
    if (!place.has(key)) place.set(key, i);
    at[i] = place.get(key)!;
  }
  const root = (i: number): number => {
    while (up[i] !== i) i = up[i] = up[up[i]!]!;
    return i;
  };
  const faces: [number, number, number][] = [];
  for (let t = 0; t < lod.tris; t++) {
    const [a, b, c] = [0, 1, 2].map((k) => at[lod.index[t * 3 + k]!]!) as [number, number, number];
    if (!only(lod.index[t * 3]!)) continue;
    faces.push([a, b, c]);
    up[root(a)] = root(b);
    up[root(b)] = root(c);
  }
  const whole = new Map<number, number>(), middle = new Map<number, THREE.Vector3>();
  const p = (i: number): THREE.Vector3 => new THREE.Vector3().fromArray(lod.pos, i * 3);
  for (const [a, b, c] of faces) {
    const r = root(a);
    if (!middle.has(r)) middle.set(r, p(a));
    const m = middle.get(r)!;
    whole.set(r, (whole.get(r) ?? 0) + p(a).sub(m).dot(p(b).sub(m).cross(p(c).sub(m))) / 6);
  }
  return [...whole.values()];
}

describe.each(['horse', 'wagon'] as const)("the chariot's %s", (id) => {
  const lean = (page: Uint8Array, i: number): number => Math.hypot(page[i * 4]! - 127.5, page[i * 4 + 1]! - 127.5) / 127.5;
  /** The share of the page's texels of which something is so. */
  const share = (is: (texel: number) => boolean): number => {
    const { width, height } = mountPages(mountModel(id)!)!;
    let n = 0;
    for (let i = 0; i < width * height; i++) if (is(i)) n++;
    return n / (width * height);
  };

  it('wears its pictures whole: every colour they were painted in, none cut to a palette', () => {
    const { colour } = mountPages(mountModel(id)!)!, seen = new Set<number>();
    for (let i = 0; i < colour.length; i += 4) seen.add((colour[i]! << 16) | (colour[i + 1]! << 8) | colour[i + 2]!);
    expect(seen.size).toBeGreaterThan(20000);
  });

  it('has a page of how each texel leans from its skin, and how glossy it is', () => {
    const { form } = mountPages(mountModel(id)!)!;
    expect(share((i) => lean(form, i) > 0.03), 'grain, hair and stitches').toBeGreaterThan(0.2);
    expect(share((i) => lean(form, i) > 0.95), 'none stands on end').toBeLessThan(0.02);
    expect(share((i) => form[i * 4 + 3]! < 0.3 * 255), 'hair, mud and weathered wood').toBeGreaterThan(0.1);
    expect(share((i) => form[i * 4 + 3]! > 0.72 * 255), 'its brass').toBeGreaterThan(0.0005);
  });

  it('has no piece wound inside out: a strap was lit as if from behind until 2026-12-27', () => {
    const lod = mountModel(id)!.lods[0]!;
    const pieces = volumes(lod, (v) => id === 'wagon' || lod.part[v] === 1).filter((v) => Math.abs(v) > 1e-7);
    expect(pieces.length).toBeGreaterThan(id === 'wagon' ? 300 : 50);
    expect(pieces.filter((v) => v < 0)).toEqual([]);
  });
});

it('takes the graphics card once, however many ride: two of a mount wear the same pages', () => {
  const worn = (): unknown[] => {
    const seen: unknown[] = [];
    createMount('grey').root.traverse((o) => { if (o instanceof THREE.Mesh && 'MOUNT_FORM' in ((o.material as THREE.ShaderMaterial).defines ?? {})) seen.push((o.material as THREE.ShaderMaterial).uniforms.uMap.value, (o.material as THREE.ShaderMaterial).uniforms.uMap2.value); });
    return [...new Set(seen)];
  };
  expect(worn()).toHaveLength(4);
  const [first, second] = [worn(), worn()];
  expect(first.every((page, i) => page === second[i])).toBe(true);
});

it('is lit at every pixel as its driver is, and the car, which has no such page, by its gloss alone', () => {
  const lit = (id: MountId): Record<string, unknown>[] => {
    const seen: Record<string, unknown>[] = [];
    createMount(id).root.traverse((o) => { if (o instanceof THREE.Mesh && 'FITTED_FIGURE' in ((o.material as THREE.ShaderMaterial).defines ?? {})) seen.push((o.material as THREE.ShaderMaterial).defines); });
    return seen;
  };
  for (const d of lit('grey')) {
    expect(d).toHaveProperty('MOUNT_FORM');
    expect(d).toHaveProperty('FIGURE_LIT');
    expect(d).not.toHaveProperty('MOUNT_PAGE');
  }
  expect(lit('grey').length).toBeGreaterThan(0);
  for (const d of lit('automobile')) expect([d.MOUNT_PAGE, d.MOUNT_FORM]).toEqual(['', undefined]);
  expect(lit('automobile').length).toBeGreaterThan(0);
});
