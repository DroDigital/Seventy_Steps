/**
 * node tools/test_times.mjs <run id> [run id ...]
 *
 * Writes tests/times.json: how long each test file that takes more than a few seconds took in those runs of "Creature integration checks" on GitHub
 * (the number in a run's address, `/actions/runs/<run id>`), the middle one of several. tests/shares.ts divides the tests between GitHub's machines by it.
 * Worth doing again when one of a run's machines takes much longer than the others. Needs `gh`, signed in.
 */
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const LEAST = 4; // seconds: what takes less is not written down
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
    for (const [, file, ms] of log.matchAll(/ [✓❯] (tests\/\S+\.test\.ts) \([^)]*\)\s*(\d+)ms/g)) seen.set(file, [...(seen.get(file) ?? []), Number(ms) / 1000]);
  }
}
const middle = (list) => list.sort((a, b) => a - b)[list.length >> 1];
const times = [...seen].map(([file, list]) => [file, Math.round(middle(list))]).filter(([, s]) => s >= LEAST).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
if (!times.length) throw new Error('no test file is named in those logs');
writeFileSync('tests/times.json', `${JSON.stringify(Object.fromEntries(times), null, 1)}\n`);
console.log(`${times.length} files of ${seen.size} written to tests/times.json, ${Math.round(times.reduce((n, [, s]) => n + s, 0) / 60)} minutes of work`);
