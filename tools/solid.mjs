/**
 * node tools/solid.mjs [name ...] [--quick] [--jobs 2] [--json out.json] [--against before.json]
 *
 * How solid every horror (or those named: the id, `<id>#boss`, `<id>#eldritch`) is to the investigator (docs/BOSS_SOLID.md; tests/solidMeasure.ts), and prints a row for each:
 *  press   one who walks into it from sixteen sides through all of its blows: the share of the frames he is more than 0.1 m within a part as the simulation has it, and the deepest
 *  drawn   the same against its parts as they are drawn (its living player, tests/drawnBody.ts), from four of the sides
 *  walks   one who stands while it walks up to him and about him, against its parts as they are drawn
 *  pushed  the most he was moved in one frame by it, standing still at its skin (a blow's own throw is left out)
 *  stuck   the longest he pressed to be gone from among its parts and got nowhere, in frames
 *  inside  the share of the places among its parts from which he had not walked out within four seconds: for the greatest of them it is further than that
 *  bot     a bot's fight of forty seconds: as `press`, and what it dealt and took
 * (Frames in which the body's own blow strikes are left out of the first three: what strikes him goes into him.) `--json` keeps the measure; `--against` sets one kept before beside it, and
 * names the blows that land otherwise on one who stands still before it. `--quick`: a quarter of the sides.
 */
import { fork } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const load = (file) => import(pathToFileURL(file).href);

async function work(file, quick) {
  const { measureSolid } = await load(file);
  process.on('message', (key) => {
    if (!key) process.exit(0);
    process.send({ key, made: measureSolid(key, quick) });
  });
  process.send({});
}

async function bundle(dir) {
  const { build } = await import('vite');
  await build({ configFile: false, logLevel: 'error', define: { __DEMO__: 'false' }, build: { ssr: resolve('tests/solidMeasure.ts'), outDir: join(dir, 'out'), minify: false, rollupOptions: { output: { entryFileNames: 'solid.mjs' } } } });
  return join(dir, 'out/solid.mjs');
}

const share = (w) => `${((100 * w.within) / Math.max(1, w.frames)).toFixed(1).padStart(5)}% ${w.deep.toFixed(2)}`;
const row = (d) => [share(d.press), share(d.drawn), share(d.walks), d.pushed.toFixed(2), String(d.stuck).padStart(3), d.inside.toFixed(2), share(d.bot), d.bot.dealt.toFixed(0).padStart(4), d.bot.taken.toFixed(0).padStart(4)].join('  ');
const HEAD = 'press       drawn       walks       pushed stuck inside bot        dealt taken';

const args = process.argv.slice(2);
if (args[0] === '--worker') await work(args[1], args[2] === 'quick');
else {
  const take = (name) => {
    const i = args.indexOf(name);
    return i < 0 ? undefined : args.splice(i, 2)[1];
  };
  const [jobs, json, against] = [Number(take('--jobs') ?? 2), take('--json'), take('--against')];
  const quick = args.includes('--quick');
  const names = args.filter((a) => a !== '--quick');
  const dir = mkdtempSync(join(tmpdir(), 'solid-'));
  try {
    const file = await bundle(dir);
    const { FIGHTS } = await load(file);
    const keys = FIGHTS.map((f) => f.key).filter((k) => !names.length || names.some((n) => k === n || k.startsWith(`${n}#`)));
    const was = against ? JSON.parse(readFileSync(against, 'utf8')) : {};
    const all = {};
    const queue = [...keys];
    console.log(`${''.padEnd(24)}${HEAD}`);
    const one = (done, fail) => {
      const child = fork(process.argv[1], ['--worker', file, quick ? 'quick' : 'whole']);
      child.on('message', ({ key, made }) => {
        if (key) {
          all[key] = made;
          if (was[key]) console.log(`${`${key} before`.padEnd(24)}${row(was[key])}`);
          console.log(`${key.padEnd(24)}${row(made)}`);
          const other = was[key] ? Object.keys(made.blows).filter((b) => was[key].blows[b] !== undefined && Math.abs(was[key].blows[b] - made.blows[b]) > 1) : [];
          if (other.length) console.log(`${''.padEnd(24)}of eight, struck by: ${other.map((b) => `${b} ${was[key].blows[b]} then, ${made.blows[b]} now`).join('; ')}`);
        }
        child.send(queue.shift() ?? null);
      });
      child.on('exit', (code) => (code ? fail(new Error(`a worker ended with ${code}`)) : done()));
    };
    await Promise.all(Array.from({ length: Math.max(1, Math.min(jobs, queue.length)) }, () => new Promise(one)));
    if (json) writeFileSync(json, JSON.stringify(Object.fromEntries(keys.map((k) => [k, all[k]]))));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
