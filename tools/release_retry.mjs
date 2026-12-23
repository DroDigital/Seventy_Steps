// Tries a release again when GitHub had no machine for one of its jobs (the Mac's, as a rule). docs/RELEASE.md.
//   node tools/release_retry.mjs <run id>          says what it would do
//   node tools/release_retry.mjs <run id> --run    does it: begins the jobs that never began again, waits for them, and again if need be
//   --every 60                                     how often it looks, in seconds
// GitHub looks for a machine for fifteen minutes and then gives the job up: "The job was not acquired by Runner of type hosted even after
// multiple attempts". Such a job is `cancelled`, on no machine, with no step begun. Nothing else is tried again: a job that began and failed
// needs someone to look, a run somebody cancelled was meant to stop, and a release there is a newer one than would go out over the newer.
// CI runs it when a run of Release builds fails (.github/workflows/release-again.yml).
// Environment: GITHUB_REPOSITORY (owner/name), GITHUB_TOKEN (it needs `actions: write` to begin a run).
const TRIES = 6; // the attempts a run is given in all, the first counted: about an hour and a half of asking for a Mac

const args = process.argv.slice(2);
const id = args[0];
const every = args.includes('--every') ? Number(args[args.indexOf('--every') + 1]) : 60;
const { GITHUB_API_URL: host = 'https://api.github.com', GITHUB_REPOSITORY: repo, GITHUB_TOKEN: token } = process.env;
if (!/^\d+$/.test(id ?? '') || !(every > 0) || !repo) {
  console.error('GITHUB_REPOSITORY=<owner/name> node tools/release_retry.mjs <run id> [--run] [--every <seconds>]');
  process.exit(2);
}

const rest = () => new Promise((done) => setTimeout(done, every * 1000));
const ask = (path, method = 'GET') =>
  fetch(`${host}/repos/${repo}/actions/${path}`, { method, headers: { accept: 'application/vnd.github+json', ...(token && { authorization: `Bearer ${token}` }) } });

/** Reads `path`; a stumble of GitHub's (no answer, or a 5xx) is asked again, a few times. */
async function read(path) {
  for (let left = 5; ; left--) {
    const res = await ask(path).catch((error) => ({ ok: false, status: 599, text: async () => String(error) }));
    if (res.ok) return res.json();
    if (res.status < 500 || left === 0) throw new Error(`${path}: ${res.status} ${await res.text()}`);
    await rest();
  }
}

/** Why the finished `run` is left as it is, or the names of its jobs that never began. */
async function look(run) {
  if (run.conclusion !== 'failure') return { leave: `it ended as ${run.conclusion}` };
  const { jobs } = await read(`runs/${id}/jobs?per_page=100`); // (of its latest attempt)
  const bad = jobs.filter((j) => j.conclusion !== 'success' && j.conclusion !== 'skipped');
  const never = (j) => j.conclusion === 'cancelled' && !j.runner_id && j.steps.length === 0;
  const began = bad.filter((j) => !never(j)).map((j) => j.name);
  if (began.length || !bad.length) return { leave: `it is not for want of a machine (${began.join(', ') || 'no job failed'}): someone has to look` };
  // a release by hand goes to the same place from any branch; a pull request's or a tag's run is its own branch's
  const branch = run.event === 'workflow_dispatch' ? '' : `&branch=${encodeURIComponent(run.head_branch)}`;
  const { workflow_runs: runs } = await read(`workflows/${run.workflow_id}/runs?event=${run.event}&per_page=30${branch}`);
  const newer = runs.find((r) => r.run_number > run.run_number && r.head_sha !== run.head_sha);
  if (newer) return { leave: `#${newer.run_number} is newer, and of another commit` };
  return { never: bad.map((j) => j.name).join(', ') };
}

for (let seen = 0; ; await rest()) {
  const run = await read(`runs/${id}`);
  if (run.status !== 'completed' || run.run_attempt <= seen) continue; // (still going, or not begun again yet)
  const { leave, never } = await look(run);
  const name = `Run #${run.run_number}, attempt ${run.run_attempt}`;
  if (leave) {
    console.log(`${name}: left as it is, ${leave}.`);
    break;
  }
  if (run.run_attempt >= TRIES) {
    console.log(`::error::${name}: GitHub still has no machine for ${never}, and it is not asked again. Re-run the failed jobs by hand later.`);
    process.exitCode = 1;
    break;
  }
  if (!args.includes('--run')) {
    console.log(`${name}: GitHub had no machine for ${never}; with --run it would be tried again.`);
    break;
  }
  const res = await ask(`runs/${id}/rerun-failed-jobs`, 'POST');
  if (!res.ok) throw new Error(`could not begin it again: ${res.status} ${await res.text()}`);
  console.log(`${name}: GitHub had no machine for ${never}; asked again.`);
  seen = run.run_attempt;
}
