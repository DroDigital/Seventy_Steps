/**
 * A release whose Mac was never begun is tried again by itself (tools/release_retry.mjs, .github/workflows/release-again.yml): GitHub gives a
 * job up when it has had no machine free for it in fifteen minutes. The tool is run here as CI runs it, against a stand-in for GitHub that
 * answers as GitHub did for Release builds #283 (1.9.9), and what is held is what it asked of it: which runs it began again, and how often.
 */
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { describe, expect, it } from 'vitest';

type Job = { name: string; conclusion: string; runner_id: number | null; steps: object[] };
type Attempt = { conclusion: string; jobs: Job[] };
type Run = { id: number; run_number: number; head_sha: string; event: string; head_branch: string };

const job = (name: string, conclusion: string): Job => ({ name, conclusion, runner_id: 1000004501, steps: [{ number: 1 }] });
const noMachine = (name: string): Job => ({ name, conclusion: 'cancelled', runner_id: 0, steps: [] }); // (as GitHub tells of a job it gave up)
const tag = (conclusion: string): Job => (conclusion === 'skipped' ? { name: 'tag', conclusion, runner_id: null, steps: [] } : job('tag', conclusion));

const shipped: Attempt = { conclusion: 'success', jobs: [job('windows', 'success'), job('linux', 'success'), job('mac', 'success'), tag('success')] };
const waited: Attempt = { conclusion: 'failure', jobs: [job('windows', 'success'), job('linux', 'success'), noMachine('mac'), tag('skipped')] };
const failed = (...jobs: Job[]): Attempt => ({ conclusion: 'failure', jobs: [...jobs, tag('skipped')] });

const run: Run = { id: 283, run_number: 283, head_sha: 'aaa', event: 'workflow_dispatch', head_branch: 'main' };

/** Runs the tool on `run`, whose attempts end as `attempts` say, one after another; `others` are the workflow's other runs. */
async function retry(attempts: Attempt[], { others = [] as Run[], of = run, args = ['--run'] } = {}): Promise<{ again: number; code: number | null; said: string; asked: string[] }> {
  let at = 0;
  let polls = 0; // (an attempt just asked for is not over at the next look)
  const asked: string[] = [];
  const server = createServer((req, res) => {
    const url = new URL(req.url ?? '', 'http://x');
    const send = (body: object, status = 200): void => void res.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify(body));
    const attempt = attempts[Math.min(at, attempts.length - 1)];
    if (req.headers.authorization !== 'Bearer t0ken') return send({ message: 'Bad credentials' }, 401);
    if (req.method === 'POST') {
      asked.push(url.pathname);
      at++;
      polls = 2;
      return send({}, 201);
    }
    if (url.pathname === `/repos/o/r/actions/runs/${of.id}`) {
      const over = polls-- <= 0;
      return send({ ...of, workflow_id: 7, run_attempt: at + 1, status: over ? 'completed' : 'in_progress', conclusion: over ? attempt.conclusion : null });
    }
    if (url.pathname === `/repos/o/r/actions/runs/${of.id}/jobs`) return send({ total_count: attempt.jobs.length, jobs: attempt.jobs });
    if (url.pathname === '/repos/o/r/actions/workflows/7/runs') {
      const branch = url.searchParams.get('branch');
      return send({ workflow_runs: [of, ...others].filter((r) => r.event === url.searchParams.get('event') && (!branch || r.head_branch === branch)) });
    }
    return send({ message: 'Not Found' }, 404);
  });
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  const env = { PATH: process.env.PATH, GITHUB_API_URL: `http://127.0.0.1:${(server.address() as AddressInfo).port}`, GITHUB_REPOSITORY: 'o/r', GITHUB_TOKEN: 't0ken' };
  const child = spawn(process.execPath, ['tools/release_retry.mjs', String(of.id), '--every', '0.01', ...args], { env });
  let said = '';
  child.stdout.on('data', (d) => (said += d));
  child.stderr.on('data', (d) => (said += d));
  const code = await new Promise<number | null>((done) => child.on('close', done));
  server.close();
  return { again: asked.length, code, said, asked };
}

describe('a release GitHub had no Mac for', () => {
  it('is tried again, the failed jobs alone, until a Mac is had', async () => {
    const r = await retry([waited, waited, shipped]);
    expect(r.asked, r.said).toEqual(Array(2).fill('/repos/o/r/actions/runs/283/rerun-failed-jobs'));
    expect(r.code).toBe(0);
  });

  it('is given up after six attempts, and says so', async () => {
    const r = await retry([waited]);
    expect(r.again, r.said).toBe(5);
    expect(r.code).toBe(1);
    expect(r.said).toMatch(/::error::.*mac/);
  });

  it('only says what it would do without --run', async () => {
    const r = await retry([waited], { args: [] });
    expect(r.again).toBe(0);
    expect(r.said).toMatch(/would/);
  });
});

describe('what is not tried again', () => {
  it('a job that began and failed, alone or beside one that never began: someone has to look', async () => {
    expect((await retry([failed(job('mac', 'failure'))])).again).toBe(0);
    expect((await retry([failed(job('windows', 'failure'), noMachine('mac'))])).again).toBe(0);
    expect((await retry([waited, failed(job('mac', 'failure'))])).again).toBe(1);
  });

  it('a run that went well, and one that somebody cancelled', async () => {
    expect((await retry([shipped])).again).toBe(0);
    expect((await retry([{ ...waited, conclusion: 'cancelled' }])).again).toBe(0);
  });

  it('a release there is a newer one than: its Mac would go out over the newer', async () => {
    const newer = { ...run, id: 285, run_number: 285, head_sha: 'bbb' };
    expect((await retry([waited, shipped], { others: [newer] })).again).toBe(0);
    expect((await retry([waited, shipped], { others: [{ ...newer, head_branch: 'hotfix' }] })).again).toBe(0); // (by hand, from any branch)
    expect((await retry([waited, shipped], { others: [{ ...newer, head_sha: 'aaa' }] })).again).toBe(1); // (the demo of the same commit)
    expect((await retry([waited, shipped], { others: [{ ...newer, run_number: 281 }] })).again).toBe(1); // (an older one)
    expect((await retry([waited, shipped], { others: [{ ...newer, event: 'pull_request' }] })).again).toBe(1); // (which sends nothing out)
  });

  it('is asked of a pull request by its own branch', async () => {
    const pr = { ...run, event: 'pull_request', head_branch: 'work' };
    const newer = { ...pr, id: 285, run_number: 285, head_sha: 'bbb' };
    expect((await retry([waited, shipped], { of: pr, others: [{ ...newer, head_branch: 'other' }] })).again).toBe(1);
    expect((await retry([waited, shipped], { of: pr, others: [newer] })).again).toBe(0);
  });
});

describe('the workflows', () => {
  const release = readFileSync('.github/workflows/release-builds.yml', 'utf8');
  const again = readFileSync('.github/workflows/release-again.yml', 'utf8');

  it('the one that tries again follows the one that releases, by its name, and may begin a run', () => {
    const name = /^name: (.+)$/m.exec(release)?.[1];
    expect(again).toContain(`workflows: ['${name}']`);
    expect(again).toMatch(/actions: write/);
    expect(again).toMatch(/release_retry\.mjs "\$RUN" --run/);
  });

  it('the demo does not wait for the game', () => {
    expect(/^ {2}group: (.+)$/m.exec(release)?.[1]).toContain("inputs.demo && '-demo'");
  });
});
