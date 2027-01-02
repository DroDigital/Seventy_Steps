/**
 * What of the world's props still wears a shape built in code or an old plain model, and what a Tripo model stands for (docs/FINISH.md):
 * every prop the game's own planner lays, in the open world, in the dungeons and on their hills, in the arenas, counted by what it is
 * (`kind:form`, `set:id`) and set beside the `uses` of the models' records (tools/props/sources/*.json). Loads the game's own modules
 * through Vite, so what it counts is what the game lays.
 *
 *   node tools/props/coverage.mjs [--sources <dir>] [--lists <dir of plans in words>] [--all] [--by realm] [--json out.json]
 *
 * It prints how many of the props in scope a model stands for, then what is left, the most seen first. Trees, bushes, houses and steeples
 * are out of scope (the author's word), and so is a light with no shape of its own.
 * `--sources` counts by records elsewhere (another working copy's), `--lists` marks with `~` what a written plan names, `--all` prints the
 * covered ones too.
 */

import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const args = process.argv.slice(2);
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const here = dirname(fileURLToPath(import.meta.url));
const sources = flag('--sources', join(here, 'sources'));
const lists = flag('--lists', '');
const byRealm = flag('--by', '') === 'realm';

/** Kinds the author left out, and those that are no thing to be modelled. */
const OUT = new Set(['tree', 'pine', 'bush', 'house', 'steeple']);
const NO_SHAPE = new Set(['set:sc_light']);
/** Chunks past a realm's border that are looked through for what stands on its coast. */
const SHORE = 3;

/** Every use a record names, with the models that have it. */
function covered() {
  const uses = new Map();
  if (!existsSync(sources)) return uses;
  for (const f of readdirSync(sources).filter((n) => n.endsWith('.json')).sort()) {
    for (const m of JSON.parse(readFileSync(join(sources, f), 'utf8')).models ?? []) {
      for (const u of m.uses ?? []) uses.set(u, [...(uses.get(u) ?? []), m.id]);
    }
  }
  return uses;
}

/** What a plan in words names: `set:xyz`, `kind:form`, and the bare ids after a `set:`. */
function planned() {
  const names = new Set();
  if (!lists || !existsSync(lists)) return names;
  for (const f of readdirSync(lists).filter((n) => n.endsWith('.md'))) {
    for (const w of readFileSync(join(lists, f), 'utf8').match(/[a-z_]+:?[a-z0-9_*]+/gi) ?? []) {
      names.add(w);
      if (!w.includes(':')) names.add(`set:${w}`);
    }
  }
  return names;
}

const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
try {
  const load = (p) => vite.ssrLoadModule(p);
  const [{ REGIONS }, { chunkContent }, { regionRect, chunkOf }, { worldLayout }, { lookOf, formOf }, { createRng }] = await Promise.all(
    ['/src/data/regions.ts', '/src/world/chunks.ts', '/src/world/worldMap.ts', '/src/world/placements.ts', '/src/data/propLooks.ts', '/src/core/rng.ts'].map(load),
  );
  const FORMS = { rock: ['rocks', 'boulder'], pillar: ['pillars', 'round'], monolith: ['monoliths', 'slab'], grave: ['graves', 'round'], ruin: ['ruins', 'wall'], wall: ['walls', 'drystone'], fence: ['fences', 'rail'], log: ['logs', 'plain'], stump: ['stumps', 'cut'] };
  /** What a prop is: the form is the draw the renderer makes (render/propShapes.ts propPieces). */
  const nameOf = (p, region) => {
    if (p.kind === 'set') return `set:${p.set?.id ?? '?'}`;
    const f = FORMS[p.kind];
    return f ? `${p.kind}:${formOf(lookOf(region)[f[0]], createRng(p.seed * 31 + 7)(), f[1])}` : p.kind;
  };
  const count = new Map();
  const seen = new Set();
  const add = (p, region, where) => {
    if (OUT.has(p.kind) || seen.has(p)) return;
    seen.add(p);
    const n = nameOf(p, region);
    if (NO_SHAPE.has(n)) return;
    const c = count.get(n) ?? { n: 0, land: 0, dungeon: 0, arena: 0, realms: new Map() };
    c.n++;
    c[where]++;
    c.realms.set(region, (c.realms.get(region) ?? 0) + 1);
    count.set(n, c);
  };
  for (const r of REGIONS) {
    const b = regionRect(r);
    for (let cx = chunkOf(b.x0) - SHORE; cx <= chunkOf(b.x1) + SHORE; cx++) {
      for (let cz = chunkOf(b.z0) - SHORE; cz <= chunkOf(b.z1) + SHORE; cz++) {
        const c = chunkContent(cx, cz);
        for (const p of c.props) add(p, (c.region ?? c.coast)?.id ?? r.id, 'land');
      }
    }
  }
  if (!count.size) throw new Error('the open land has no props: the walk over its chunks is wrong');
  const w = worldLayout();
  for (const d of w.dungeons) for (const p of [...d.decor, ...(d.outside ?? [])]) add(p, d.layout.region, 'dungeon');
  for (const a of w.arenas) for (const p of a.decor) add(p, a.region, 'arena');

  const has = covered();
  const plan = planned();
  const rows = [...count].map(([name, c]) => ({ name, ...c, models: has.get(name) ?? [], planned: plan.has(name) || plan.has(name.replace(/[-_]?(\d+|[a-d])$/, '')) })).sort((a, b) => b.n - a.n);
  const sum = (l) => l.reduce((s, r) => s + r.n, 0);
  const total = sum(rows);
  const done = rows.filter((r) => r.models.length);
  console.log(`${total} props in scope of ${rows.length} kinds; a model stands for ${sum(done)} (${((100 * sum(done)) / total).toFixed(1)} %) of ${done.length} kinds`);
  if (lists) console.log(`a written plan names ${sum(rows.filter((r) => r.models.length || r.planned))} of them, ${rows.filter((r) => r.models.length || r.planned).length} kinds`);
  for (const r of rows) {
    if (r.models.length && !args.includes('--all')) continue;
    const realms = byRealm ? `  ${[...r.realms].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([id, n]) => `${id} ${n}`).join(', ')}` : '';
    console.log(`${r.models.length ? '+' : r.planned ? '~' : ' '} ${String(r.n).padStart(6)}  ${r.name.padEnd(28)} land ${String(r.land).padStart(5)}  dungeon ${String(r.dungeon).padStart(5)}  arena ${String(r.arena).padStart(5)}${r.models.length ? `  ${r.models.join(', ')}` : ''}${realms}`);
  }
  const out = flag('--json', '');
  if (out) writeFileSync(out, `${JSON.stringify(rows.map((r) => ({ ...r, realms: Object.fromEntries(r.realms) })), null, 1)}\n`);
} finally {
  await vite.close();
}
