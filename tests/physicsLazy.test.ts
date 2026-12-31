/** The physics' WebAssembly is read beside the scene and never by the game's own start (render/physics/host.ts): where it cannot run, the game still does. */

import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { expect, it } from 'vitest';

const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : e.name.endsWith('.ts') ? [join(dir, e.name)] : []));

it('is imported by nothing that starts with the game, but for its types', () => {
  const text = new Map(files('src').map((f) => [f, readFileSync(f, 'utf8')]));
  const imports = (f: string): string[] => [...text.get(f)!.matchAll(/^(?:import|export)\s+(?!type\b)([^;]*?)from '([^']+)'/gms)]
    .filter((m) => !/^\{\s*type [^,}]+(?:,\s*type [^,}]+)*,?\s*\}\s*$/.test(m[1]))
    .map((m) => m[2]);
  const needs = new Set([...text.keys()].filter((f) => imports(f).includes('@dimforge/rapier3d')));
  expect(needs.size).toBeGreaterThan(2);
  for (let grown = true; grown;) { // all that would pull it in
    grown = false;
    for (const f of text.keys()) if (!needs.has(f) && imports(f).some((i) => i.startsWith('.') && needs.has(relative('.', join(dirname(f), `${i}.ts`))))) grown = !!needs.add(f);
  }
  expect([...needs].map((f) => relative('src/render', f)).sort()).toEqual(['breaks/fallingPieces.ts', 'debris.ts', 'physics/doll.ts', 'physics/fallen.ts', 'physics/kit.ts', 'physics/limbs.ts', 'physics/rehearse.ts']);
});
