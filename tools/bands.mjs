/**
 * node tools/bands.mjs [name ...] [--foes] [--who masher,learner,adept] [--at standing,cap] [--fights 12] [--jobs 3] [--json out.json] [--try numbers.json] [--blows] [--road none,limbs,midst] [--step 3,4,5]
 * node tools/bands.mjs --write [--at standing,short,cap,ng1,ng7,ng7cap] [--jobs 4]
 *
 * Fights every horror (or those named by their ids) with the three players of the rebalance (docs/REBALANCE.md; tests/personas.ts) and
 * prints what the fights come to: the share won, how long, what of a person's health and Reagent they cost. `--foes`: the ordinary enemies
 * instead, alone and three together, in the first realm each is met in and the hardest (tests/foeRuns.ts); a name is the start of one's key.
 * `--try`: a file of { id: { health, damage } }, so many times each horror's own: how its numbers are found before they are written.
 * `--blows`: what each blow took of the player's health, too.
 * Dagon is fought with Hydra beside him, and Keziah with Brown Jenkin once he joins her: neither of those two has a row of its own.
 * `--road`: on neither of the two roads of docs/OUTSIDENESS.md, on the tall man's (limbs) or on that of those one stood by (midst), at each `--step` of it (3 to 5): with all that it gives and takes.
 * `--at`: where it is met: at its standing, with half of what that has (short), with everything bought (cap), on the next journey (ng1) and the seventh (ng7) with what a person has
 * as the first one ends, or on the seventh with everything bought (ng7cap).
 * `--write`: every horror, at its standing and at the cap (and those of the first two rings with half of it), into docs/BALANCE.md, and first the standings they are fought at into
 * src/data/bossStanding.ts; with the three later journeys among `--at`, those into docs/NGPLUS_RESULTS.md.
 * The fights are split over `--jobs` processes.
 */
import { fork } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const CHUNK = 4; // fights to a job
const load = (file) => import(pathToFileURL(file).href);

/** A worker: takes jobs one at a time, answers each with its outcomes. */
async function work(file) {
  const { encounters, measure, foePlaces, measureFoe } = await load(file);
  const horrors = new Map(encounters().map((s) => [s.id, s]));
  const foes = new Map(foePlaces().map((f) => [f.key, f]));
  process.on('message', (job) => {
    if (!job) process.exit(0);
    const runs = foes.has(job.id) ? measureFoe(foes.get(job.id), job.who, job.fights, job.from, job.tried, job.road) : measure(horrors.get(job.id), job.who, job.place, job.fights, job.from, job.tried, job.road);
    process.send({ job, runs });
  });
  process.send({ ready: true });
}

/** The players and the simulation in one file, so that a process begins at once and runs at full speed. */
async function bundle(dir, name) {
  const entry = join(dir, 'entry.ts');
  writeFileSync(entry, `export * from '${resolve('tests/bandRuns.ts')}';\nexport * from '${resolve('tests/foeRuns.ts')}';\nexport * from '${resolve('tests/balanceTable.ts')}';\nexport { BOSS_BAND } from '${resolve('src/data/bossPunish.ts')}';\n`);
  const { build } = await import('vite');
  const output = { entryFileNames: `${name}.mjs` };
  await build({ configFile: false, publicDir: false, logLevel: 'error', define: { __DEMO__: 'false' }, build: { ssr: entry, outDir: join(dir, name), minify: false, rollupOptions: { output } } });
  return join(dir, name, `${name}.mjs`);
}

/** Every job done by `jobs` processes: the outcomes of each key. */
async function share(file, queue, jobs) {
  const runs = new Map();
  const one = (done, fail) => {
    const child = fork(process.argv[1], ['--worker', file]);
    child.on('message', (m) => {
      if (m.runs) runs.set(m.job.key, [...(runs.get(m.job.key) ?? []), ...m.runs]);
      child.send(queue.shift() ?? null);
    });
    child.on('exit', (code) => (code ? fail(new Error(`a worker ended with ${code}`)) : done()));
  };
  await Promise.all(Array.from({ length: jobs }, () => new Promise(one)));
  return runs;
}

const COLUMNS = [
  ['foe', (r) => r.id],
  ['at', (r) => r.place],
  ['who', (r) => r.who],
  ['road', (r) => (r.road ? `${r.road.way}${r.road.step || ''}` : '-')],
  ['won', (r) => `${Math.round(r.wins * 100)}%`],
  ['secs', (r) => r.seconds.toFixed(0)],
  ['lives', (r) => r.spent.toFixed(2)],
  ['bars', (r) => r.bar.toFixed(2)],
  ['cost', (r) => r.cost.toFixed(2)],
  ['foe left', (r) => r.foe.toFixed(2)],
  ['timeouts', (r) => r.timeouts],
  ['struck', (r) => r.struck.toFixed(1)],
  ['landed', (r) => r.landed.toFixed(1)],
  ['broken', (r) => r.broken.toFixed(1)],
];

async function main() {
  const args = process.argv.slice(2);
  const take = (name, fallback) => {
    const i = args.indexOf(`--${name}`);
    return i < 0 ? fallback : args.splice(i, 2)[1];
  };
  const flag = (name) => {
    const i = args.indexOf(`--${name}`);
    return i >= 0 && args.splice(i, 1).length > 0;
  };
  const foes = flag('foes');
  const blows = flag('blows');
  const write = flag('write');
  const who = take('who', 'masher,learner,adept').split(',');
  const at = foes ? ['met'] : take('at', write ? 'standing,short,cap' : 'standing,cap').split(',');
  const fights = Number(take('fights', '12'));
  const jobs = Number(take('jobs', '3'));
  const json = take('json', '');
  const ways = take('road', '');
  const steps = take('step', '3,4,5').split(',').map(Number);
  const roads = ways ? ways.split(',').flatMap((way) => (way === 'none' ? [{ way, step: 0 }] : steps.map((step) => ({ way, step })))) : [undefined];
  const tried = JSON.parse(readFileSync(take('try', '/dev/null'), 'utf8') || '{}');
  const dir = mkdtempSync(join(tmpdir(), 'bands-'));
  try {
    if (write) writeFileSync('src/data/bossStanding.ts', (await load(await bundle(dir, 'standings'))).standingFile());
    const file = await bundle(dir, 'bands');
    const { encounters, MATES, foePlaces, tally, balanceDoc, journeysDoc, EARLY, BOSS_BAND } = await load(file);
    const all = foes ? foePlaces().map((f) => f.key) : encounters().map((s) => s.id);
    const ids = args.length ? all.filter((id) => args.some((a) => (foes ? id.startsWith(a) : id === a))) : all;
    const metSo = (id, place) => !write || place !== 'short' || EARLY.includes(BOSS_BAND[id]);
    const sets = ids.flatMap((id) => at.filter((place) => metSo(id, place)).flatMap((place) => who.flatMap((w) => roads.map((road) => ({ key: `${id}|${place}|${w}|${road ? road.way + road.step : ''}`, id, place, who: w, road })))));
    const numbers = (id) => { // (an ordinary enemy's by its id, whatever realm it is fought in)
      const own = tried[id.split('@')[0]];
      return own && { ...own, mate: tried[MATES[id]] };
    };
    const split = (s) => Array.from({ length: Math.ceil(fights / CHUNK) }, (_, k) => ({ ...s, tried: numbers(s.id), from: k * CHUNK, fights: Math.min(CHUNK, fights - k * CHUNK) }));
    const queue = sets.flatMap(split);
    const start = Date.now();
    const runs = await share(file, queue, jobs);
    const rows = sets.map((s) => ({ ...tally(s.id, s.who, s.place, runs.get(s.key)), ...(s.road && { road: s.road }) }));
    const fought = (...places) => places.every((p) => at.includes(p));
    if (write && fought('standing', 'short', 'cap')) writeFileSync('docs/BALANCE.md', balanceDoc(rows));
    if (write && fought('ng1', 'ng7', 'ng7cap')) writeFileSync('docs/NGPLUS_RESULTS.md', journeysDoc(rows));
    if (json) writeFileSync(json, JSON.stringify(rows, null, 1));
    console.log(COLUMNS.map(([name]) => name).join('\t'));
    for (const r of rows) {
      console.log(COLUMNS.map(([, of]) => of(r)).join('\t'));
      if (blows) console.log(Object.entries(r.by).map(([blow, bars]) => `    ${blow} ${bars.toFixed(2)}`).join('\n'));
    }
    console.log(`${rows.length * fights} fights in ${((Date.now() - start) / 1000).toFixed(0)} s`);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

await (process.argv[2] === '--worker' ? work(process.argv[3]) : main());
