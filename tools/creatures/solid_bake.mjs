/**
 * node tools/creatures/solid_bake.mjs [id ...] [--jobs 2]
 *
 * Bakes how the great adversaries stand and go as they are drawn (docs/BOSS_SOLID.md; src/data/solid/loops.ts says what is stored and why), for the investigator to be held off by:
 * the model's own player with its life laid over its clips (render/models/life) stands and goes each way the body goes in its fight, and where its parts are is written to
 * src/data/solid/shapes/<id>.ts, and all of them into src/data/solid/index.ts. With no id, every one. An id is its model's file (`yig`, `zkauba_eldritch`).
 * Run it after a model is rebuilt (after hurt_bake.mjs), after a horror's life in src/data/motion/bosses/<id>.ts is changed, or its speed: tests/bossSolidPose.test.ts says when one is stale.
 * The work itself is tests/solidLoops.ts, which that test reads too. Writes outside tools/ only those files.
 */
import { fork } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const dir = join(root, 'src/data/solid');
const load = (file) => import(pathToFileURL(file).href);

/** A worker: bakes the ids it is sent, one at a time. */
async function work(file) {
  const { goers, bakeLoops } = await load(file);
  const all = new Map(goers().map((w) => [w.asset, w]));
  process.on('message', (id) => {
    if (!id) process.exit(0);
    const d = bakeLoops(all.get(id));
    writeFileSync(join(dir, `shapes/${id}.ts`), `/** How ${id} stands and goes as it is drawn, baked from public/creatures/models/${id}.s7m and its life by tools/creatures/solid_bake.mjs: do not edit, bake it again. */\nimport type { LoopData } from '../loops';\n\nconst loops: LoopData = ${JSON.stringify(d)};\nexport default loops;\n`);
    process.send(`${id}: ${Object.keys(d.clips).join(' ')}, ${Math.round(d.data.length / 1024)} KB`);
  });
  process.send('');
}

/** Everything in one file, so that a worker begins at once. */
async function bundle(to) {
  const entry = join(to, 'entry.ts');
  writeFileSync(entry, `export * from '${join(root, 'tests/solidLoops.ts')}';\n`);
  const { build } = await import('vite');
  await build({ root, configFile: false, logLevel: 'error', define: { __DEMO__: 'false' }, build: { ssr: entry, outDir: join(to, 'out'), minify: false, rollupOptions: { output: { entryFileNames: 'loops.mjs' } } } });
  return join(to, 'out/loops.mjs');
}

/** The table of them all, from what lies in shapes/. */
function table(ids) {
  for (const f of readdirSync(join(dir, 'shapes'))) if (!ids.includes(f.replace(/\.ts$/, ''))) rmSync(join(dir, 'shapes', f));
  const there = ids.filter((id) => existsSync(join(dir, `shapes/${id}.ts`)));
  const rows = there.map((id) => `import s_${id} from './shapes/${id}';`);
  const keys = there.map((id) => `  ${id}: s_${id},`);
  writeFileSync(join(dir, 'index.ts'), `/** How every great adversary stands and goes as it is drawn, by its model's file. Written by tools/creatures/solid_bake.mjs: do not edit. */\nimport type { LoopData } from './loops';\n${rows.join('\n')}\n\nexport const LOOP_DATA: Readonly<Record<string, LoopData>> = {\n${keys.join('\n')}\n};\n`);
}

async function main() {
  process.chdir(root);
  const args = process.argv.slice(2);
  const k = args.indexOf('--jobs');
  const jobs = k >= 0 ? Number(args.splice(k, 2)[1]) : 2;
  const to = mkdtempSync(join(tmpdir(), 'solid-'));
  try {
    const file = await bundle(to);
    const { goers } = await load(file);
    const ids = goers().map((w) => w.asset);
    const wrong = args.filter((id) => !ids.includes(id));
    if (wrong.length) throw new Error(`no horror goes by ${wrong.join(', ')}: ${ids.join(' ')}`);
    const queue = args.length ? args : [...ids];
    const one = (done, fail) => {
      const child = fork(fileURLToPath(import.meta.url), ['--worker', file]);
      child.on('message', (said) => {
        if (said) console.log(said);
        child.send(queue.shift() ?? null);
      });
      child.on('exit', (code) => (code ? fail(new Error(`a worker ended with ${code}`)) : done()));
    };
    await Promise.all(Array.from({ length: Math.min(jobs, queue.length) }, () => new Promise(one)));
    table(ids);
  } finally {
    rmSync(to, { recursive: true, force: true });
  }
}

if (process.argv[2] === '--worker') await work(process.argv[3]);
else await main();
