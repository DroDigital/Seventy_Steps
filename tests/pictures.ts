/** The pictures bodies wear (render/models/modelSheet.ts): every sheet's held against the folder they lie in. */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { expect } from 'vitest';
import type { CreatureModel } from '../src/render/models/modelFormat';

/** A JPEG's width and height, from its frame header. */
export function jpegSize(file: string): [number, number] {
  const bytes = readFileSync(file);
  const b = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  for (let i = 2; i < b.byteLength; i += 2 + b.getUint16(i + 2)) if (b.getUint8(i + 1) >= 0xc0 && b.getUint8(i + 1) <= 0xc2) return [b.getUint16(i + 7), b.getUint16(i + 5)];
  throw new Error(`${file} is no JPEG`);
}

/** Every picture `models` wear lies in `folder` at the size its sheet says, all that is laid on a sheet lies within it and in a skin its body has, and no picture lies there unworn. */
export function expectPictures(models: readonly CreatureModel[], from: string, folder: string): void {
  const worn = new Set<string>();
  for (const { id, sheet, skins, pages, meta } of models) {
    if (!sheet) continue;
    expect(sheet.from, id).toBe(from);
    const turned = meta.turn as { page: number } | undefined; // (the page a morph turns the skin to is a skin too, by its own name: modelBatch.ts `wear`)
    const known = [...Object.keys(skins), ...(turned ? [pages[turned.page].name] : [])];
    for (const p of [...sheet.pieces, ...sheet.patches, ...sheet.glows]) {
      expect(p.at.every((v, i) => v >= 0 && v + p.size[i] <= sheet.size[i]), `${id}: ${p.size} at ${p.at} on a sheet of ${sheet.size}`).toBe(true);
      for (const s of p.skins ?? []) expect(known, `${id}: a part of its sheet is for the skin ${s}`).toContain(s);
    }
    for (const p of sheet.pieces) {
      worn.add(`${p.texture}.jpg`);
      expect(jpegSize(join(folder, `${p.texture}.jpg`)), `${id}: ${p.texture}`).toEqual([...p.size]);
    }
  }
  expect(readdirSync(folder).sort(), 'no picture lies there that nobody wears').toEqual([...worn].sort());
}
