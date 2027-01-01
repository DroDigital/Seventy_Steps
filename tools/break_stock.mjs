/**
 * Reads the crates, casks and wooden coffins stacked along the dungeons' walls off the dressing as it is drawn (render/dungeonDressing.ts,
 * render/kitItems.ts `thing`) and writes them to src/data/breakableStock.ts, which the rules of breaking go by (world/breakables.ts): the
 * dressing is the picture's, and the simulation never sees it. Run it after any change to the dungeons' rooms or to what lines their walls;
 * tests/breakableStock.test.ts fails until you have.
 *
 *   node tools/break_stock.mjs            # says whether the file is true to the dressing
 *   node tools/break_stock.mjs --write    # writes it
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const root = fileURLToPath(new URL('..', import.meta.url));
const file = `${root}src/data/breakableStock.ts`;
const vite = await createServer({ root, configFile: false, server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true }, define: { __DEMO__: 'false' } });
try {
  const { loadModels } = await vite.ssrLoadModule('/src/render/modelKit.ts');
  await loadModels();
  const { stockLines } = await vite.ssrLoadModule('/src/render/breaks/stockLines.ts');
  const { worldLayout } = await vite.ssrLoadModule('/src/world/placements.ts');
  const lines = worldLayout().dungeons.flatMap((d) => {
    const of = stockLines(d);
    return of.length ? [`  ${d.layout.def.id}: [`, ...of.map((l) => `    ${l},`), '  ],'] : [];
  });
  const now = readFileSync(file, 'utf8');
  const head = now.slice(0, now.indexOf('export const BREAK_STOCK'));
  const text = `${head}export const BREAK_STOCK: Readonly<Record<string, readonly Stock[]>> = {\n${lines.join('\n')}\n};\n`;
  const count = lines.filter((l) => l.startsWith('    ')).length;
  if (text === now) console.log(`${count} things: the file is true to the dressing`);
  else if (process.argv.includes('--write')) {
    writeFileSync(file, text);
    console.log(`${count} things written to ${file}`);
  } else {
    console.log(`${count} things: the file is NOT true to the dressing: run it with --write`);
    process.exitCode = 1;
  }
} finally {
  await vite.close();
}
