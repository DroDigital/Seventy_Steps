/** The far bodies read from the disk, for the tests that stand them (public/far; tools/far makes them). */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type * as THREE from 'three';
import { readFarModel, type FarModel } from '../src/render/far/farFormat';
import { keepFarModel } from '../src/render/far/farLibrary';

const DIR = join(__dirname, '..', 'public', 'far');

export const farFiles = (): string[] => readdirSync(DIR).filter((f) => f.endsWith('.s7f')).map((f) => f.slice(0, -4)).sort();

export async function readFar(id: string): Promise<FarModel> {
  const b = readFileSync(join(DIR, `${id}.s7f`));
  return readFarModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
}

/** Keeps all of them, as if fetched. `page`: what stands for the picture of each that wears one (none: they are drawn without). */
export async function keepAllFar(page?: THREE.Texture): Promise<Map<string, FarModel>> {
  const all = new Map<string, FarModel>();
  for (const id of farFiles()) {
    const m = await readFar(id);
    keepFarModel(m, (m.page && page) || null);
    all.set(id, m);
  }
  return all;
}
