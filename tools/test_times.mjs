/**
 * node tools/test_times.mjs <run id> [run id ...]
 *
 * Writes tests/times.json: how long each test file that takes more than a few seconds took in those runs of "Creature integration checks" on GitHub
 * (the number in a run's address, `/actions/runs/<run id>`), the middle one of several. tests/shares.ts divides the tests between GitHub's machines by it.
 * Worth doing again when the same share takes much longer than the others, run after run. Two or three runs are better than one, for the machines
 * are not alike: each is measured by how it did, at the middle, with the files whose times are known already, and its own times are set right by that (so that
 * what a slow machine ran does not pass for long). Needs `gh`, signed in.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const OUT = 'tests/times.json';
const LEAST = 4; // seconds: what takes less is not written down
const known = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : {};
const middle = (list) => list.sort((a, b) => a - b)[list.length >> 1];
const gh = (path) => execFileSync('gh', ['api', path], { encoding: 'utf8', maxBuffer: 1 << 28 });
const runs = process.argv.slice(2);
if (!runs.length) {
  console.error('node tools/test_times.mjs <run id> [run id ...]');
  process.exit(1);
}

const seen = new Map(); // file → seconds, one a run
for (const run of runs) {
  const { jobs } = JSON.parse(gh(`repos/{owner}/{repo}/actions/runs/${run}/jobs?per_page=100`));
  for (const job of jobs) {
    const log = gh(`repos/{owner}/{repo}/actions/jobs/${job.id}/logs`).replace(/\x1b\[[0-9;]*m/g, '');
    const took = [...log.matchAll(/ [✓❯] (tests\/\S+\.test\.ts) \([^)]*\)\s*(\d+)ms/g)].map(([, file, ms]) => [file, Number(ms) / 1000]);
    if (!took.length) continue;
    const slower = middle(took.filter(([file]) => known[file]).map(([file, s]) => s / known[file])) ?? 1;
    console.log(`${run} ${job.name}: ${took.length} files, ${slower.toFixed(2)} times as long as the times known`);
    for (const [file, s] of took) seen.set(file, [...(seen.get(file) ?? []), s / slower]);
  }
}
const times = [...seen].filter(([file]) => existsSync(file)).map(([file, list]) => [file, Math.round(middle(list))]).filter(([, s]) => s >= LEAST).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
if (!times.length) throw new Error('no test file is named in those logs');
writeFileSync(OUT, `${JSON.stringify(Object.fromEntries(times), null, 1)}\n`);
console.log(`${times.length} files of ${seen.size} written to ${OUT}, ${Math.round(times.reduce((n, [, s]) => n + s, 0) / 60)} minutes of work`);
