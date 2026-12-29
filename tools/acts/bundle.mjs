/**
 * How the light table (tools/act_sheet.mjs) comes by the game's own code in Node: the TypeScript made into one module, in half a second, with five things in it
 * put in the place of others, and nothing else changed:
 *  - the act that is tried (`--file`), for the one person asked for, where render/actorViews.ts asks render/personActs for it;
 *  - what one of the fifteen is at, where it asks systems/npcLife.ts (their strolls need the whole world);
 *  - how deep they stand in snow, which needs the land's paths and waters;
 *  - each region's plan, where world/personAt.ts and world/poiSites.ts ask for it: both from the places measured once (tools/acts/places.ts) and kept in the
 *    machine's own folder for such things, for making the world takes ten seconds.
 */

import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const { rolldown } = await import(pathToFileURL(createRequire(createRequire(import.meta.url).resolve('vite')).resolve('rolldown')).href); // (vite's own)

export const ROOT = resolve(fileURLToPath(new URL('../..', import.meta.url)));
const tree = createHash('sha1').update(ROOT).digest('hex').slice(0, 8);
export const KEPT = join(tmpdir(), `seventy-steps-acts-${tree}`);

/** The plugin. `file`: the act that is tried, if one is (whose it is, the table itself is told). */
function stands({ file }) {
  const at = (p) => join(ROOT, p);
  const tail = (p, end) => !!p && p.split('?')[0].endsWith(end);
  return {
    name: 'the-light-table',
    async resolveId(source, importer) {
      if (source.startsWith('\0')) return null;
      if (tail(importer, 'src/render/actorViews.ts') && source === './personActs') return '\0own-acts';
      if (tail(importer, 'src/render/actorViews.ts') && source === '../systems/npcLife') return '\0their-hours';
      if (tail(importer, 'src/render/actorViews.ts') && source === './snowPrints') return '\0their-snow';
      if ((tail(importer, 'src/world/personAt.ts') || tail(importer, 'src/world/poiSites.ts')) && source === './regionPlan') return '\0plans';
      if (/^[\w@]/.test(source) && importer && !importer.startsWith(ROOT)) return this.resolve(source, at('src/main.ts')); // (an act that lies outside the tree: its libraries are the tree's)
      return null;
    },
    load(name) {
      if (name === '\0own-acts')
        return `export * from ${JSON.stringify(at('src/render/personActs/index.ts'))};
import { personAct as real } from ${JSON.stringify(at('src/render/personActs/index.ts'))};
${file ? `import * as tried from ${JSON.stringify(file)};` : 'const tried = null;'}
import { watched } from ${JSON.stringify(at('tools/acts/stage.ts'))};
import { OWN_ACTS } from ${JSON.stringify(at('src/data/ownActs.ts'))};
const { id, old } = JSON.parse(process.argv[2]);
const make = tried && (tried[id] ?? tried.act ?? tried.default ?? Object.values(tried).find((x) => typeof x === 'function'));
if (tried && !make) throw new Error(\`that file gives no act: export const \${id} = (f) => ({ pose(m) {} })\`);
if (tried?.comes) OWN_ACTS[id] = tried.comes;
export const personAct = (who, f) => watched(who, f, who !== id ? real(who, f) : old ? undefined : make ? make(f) : real(who, f));`;
      if (name === '\0their-hours')
        return `export * from ${JSON.stringify(at('src/systems/npcLife.ts'))};
import { actOf as real } from ${JSON.stringify(at('src/systems/npcLife.ts'))};
import { signAct } from ${JSON.stringify(at('tools/acts/stage.ts'))};
export const actOf = (g, e) => signAct(e) ?? real(g, e);`;
      if (name === '\0their-snow') return `export { sinkOf } from ${JSON.stringify(at('tools/acts/stage.ts'))};`;
      if (name === '\0plans')
        return `import { placesPlan } from ${JSON.stringify(at('tools/acts/stage.ts'))};
export const regionPlan = (region) => placesPlan(region.id);`;
      return null;
    },
  };
}

const KEEP = 20 * 60e3; // milliseconds: each trial of an act is a module of ten megabytes of its own

/** Makes one module of `entry`, and says where it is: named by what is in it, so that what has not changed is not read anew by Node either. */
export async function bundle(entry, name, act = null) {
  mkdirSync(KEPT, { recursive: true });
  const people = readdirSync(join(ROOT, 'public/people')).filter((f) => f.endsWith('.s7m')).map((f) => f.slice(0, -4));
  const made = await rolldown({
    input: entry,
    platform: 'node',
    cwd: ROOT,
    logLevel: 'silent',
    treeshake: true,
    plugins: act ? [stands(act)] : [],
    transform: { define: { __DEMO__: 'false', __FIGURE_ASSETS__: JSON.stringify(people), __APP_VERSION__: '"0"', 'import.meta.env.BASE_URL': '"/"', 'import.meta.env.DEV': 'false', 'import.meta.env.MODE': '"table"', 'import.meta.env': '{}' } },
  });
  const { output } = await made.generate({ format: 'esm', codeSplitting: false });
  await made.close();
  const path = join(KEPT, `${name}-${createHash('sha1').update(output[0].code).digest('hex').slice(0, 12)}.mjs`);
  for (const f of readdirSync(KEPT)) { // (what nobody has asked for for a while)
    const at = join(KEPT, f);
    if (f.startsWith(`${name}-`) && at !== path && Date.now() - (statSync(at, { throwIfNoEntry: false })?.mtimeMs ?? Infinity) > KEEP) rmSync(at, { force: true });
  }
  const compiled = join(KEPT, 'compiled'); // (and Node's own reading of them: tools/act_sheet.mjs)
  if (existsSync(compiled)) for (const f of files(compiled)) if (Date.now() - (statSync(f, { throwIfNoEntry: false })?.mtimeMs ?? Infinity) > KEEP) rmSync(f, { force: true });
  if (existsSync(path)) utimesSync(path, new Date(), new Date());
  else {
    writeFileSync(`${path}.${process.pid}`, output[0].code);
    renameSync(`${path}.${process.pid}`, path);
  }
  return path;
}

const files = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : [join(dir, e.name)]));

/** The places, measured anew if the land's own files have changed, or if `again`: the path of the JSON. */
export async function places(again = false) {
  mkdirSync(KEPT, { recursive: true });
  const key = createHash('sha1');
  const said = files(join(ROOT, 'src/data')).filter((f) => /poi|scene|region|monument|spot/i.test(f.slice(ROOT.length)) && !/lang|speech|placePeople/.test(f)); // (what the land is built from; where somebody stands is asked by the stage itself)
  for (const f of [...files(join(ROOT, 'src/world')), ...said, join(ROOT, 'tools/acts/places.ts')].sort()) key.update(f + statSync(f).mtimeMs);
  const path = join(KEPT, `places-${key.digest('hex').slice(0, 12)}.json`);
  if (existsSync(path) && !again) return path;
  console.log('(measuring the land about everybody, once: ten seconds or so)');
  const code = await bundle(join(ROOT, 'tools/acts/places.ts'), 'land');
  const part = join(KEPT, `places-${process.pid}.json`);
  const { status, stderr } = spawnSync(process.execPath, [code, part], { encoding: 'utf8' });
  if (status !== 0) throw new Error(`the land could not be measured:\n${stderr.slice(-2000)}`);
  for (const f of readdirSync(KEPT)) if (/^places-[0-9a-f]{12}\.json$/.test(f)) rmSync(join(KEPT, f), { force: true });
  renameSync(part, path);
  return path;
}
export const readPlaces = (path) => JSON.parse(readFileSync(path, 'utf8'));
