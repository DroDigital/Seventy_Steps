// Works out ahead of time what the films cannot while they play (2026-12-27, asked for: "everything should have cloth sim in the cinematics to further increase realism", "sometimes the
// movements are stuttering"): goes through each scene, finds every elbow a quiet way through it (tools/film/arms/path.ts), then lets a cloth of its own weight, stiffness and rubbing fall on
// everybody in it (tools/film_lay.page.js, tools/film/cloth/), and keeps both in public/film/laid/<scene>.bin (tools/film/cloth/pack.py), which the game reads (src/render/film/laid.ts).
// To be run again for a scene whenever anybody in it moves otherwise (tests/filmLaid.test.ts says so), or their clothes are cut anew. `npm run dev` running; PLAYWRIGHT_MODULE as for
// tools/film_shots.mjs; a scene is five to thirty minutes, by how many are in it.
//   node tools/film_lay.mjs [--pages 3] [--arms] [scene[:who,who] ...]      (--arms: the elbows alone, the cloth stays as it was; `bed3~`: the blanket of the third bed)
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const args = process.argv.slice(2);
const at = args.indexOf('--pages');
const pages = at < 0 ? 3 : Number(args.splice(at, 2)[1]);
const only = args.includes('--arms') && args.splice(args.indexOf('--arms'), 1).length > 0;
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const open = async () => {
  const page = await b.newPage({ viewport: { width: 320, height: 180 } });
  page.setDefaultTimeout(3600000);
  page.on('pageerror', (e) => console.error(String(e).slice(0, 400)));
  await page.goto(`http://127.0.0.1:${process.env.PORT ?? 5173}/tools/film_shots.html?res=0.5`);
  await page.waitForFunction('window.labReady || window.labError', null, { timeout: 110000 });
  return page;
};
const first = await open();
const wanted = args.length ? args : await first.evaluate(async () => Object.values((await import('/src/data/films.ts')).FILMS).flatMap((f) => f.scenes.map((s) => s.id)));
const raw = mkdtempSync(join(tmpdir(), 'film-laid-'));
const TAKEN = 22; // seconds of people one job goes through
const [jobs, ready] = [[], new Map()];
const began = Date.now();
const since = () => `${((Date.now() - began) / 1000).toFixed(0)} s`;
mkdirSync('public/film/laid', { recursive: true });

const pack = (id) => {
  const { keep } = ready.get(id);
  const { stdout, stderr, status } = spawnSync('python3', ['-I', 'tools/film/cloth/pack.py', raw, id, `public/film/laid/${id}.bin`, ...(keep ? ['--keep'] : [])], { encoding: 'utf8' });
  console.log(`${since()}  ${stdout.trim()}${status ? stderr : ''}`);
};

/** Its elbows, and who is in it: each job is some people's sleeves. */
const survey = async (page) => {
  for (let spec = wanted.shift(); spec; spec = wanted.shift()) {
    const [id, some] = spec.split(':');
    const { people, falls } = await page.evaluate(async (id) => (await import('/tools/film_lay.page.js')).arms(id), id);
    writeFileSync(join(raw, `${id}.falls`), JSON.stringify(falls));
    const mine = [];
    if (!only) for (const [who, secs] of Object.entries(people).filter(([who]) => !some || some.split(',').includes(who)).sort((x, y) => y[1] - x[1])) {
      const job = mine.find((j) => j.secs + secs <= TAKEN);
      if (job) {
        job.who.push(who);
        job.secs += secs;
      } else mine.push({ id, who: [who], secs, falls });
    }
    jobs.push(...mine);
    ready.set(id, { left: mine.length, keep: only || !!some });
    console.log(`${since()}  ${id}: ${Object.keys(people).length} people, ${falls.length} elbows`);
    if (!mine.length) pack(id);
  }
};
const all = [first, ...(await Promise.all(Array.from({ length: Math.max(0, pages - 1) }, open)))];
await Promise.all(all.map(survey));
jobs.sort((x, y) => y.secs - x.secs);
await Promise.all(all.map(async (page) => {
  for (let job = jobs.shift(); job; job = jobs.shift()) {
    const { id, who, falls } = job;
    const t0 = Date.now();
    const got = await page.evaluate(async ([id, who, falls]) => (await import('/tools/film_lay.page.js')).laid(id, who, falls), [id, who, falls]);
    writeFileSync(join(raw, `${id}.${who[0]}.json`), JSON.stringify(got));
    const bad = got.takes.flatMap((k) => [
      ...(k.folds?.[0] < 0.02 ? [`${k.who}'s ${k.net} has turned over at ${k.folds[1].toFixed(1)} s (${(k.folds[0] * 1000).toFixed(0)} mm)`] : []),
      ...(k.rides?.[0] > -0.2 ? [`${k.who}'s ${k.net} has ridden up at ${k.rides[1].toFixed(1)} s (${((k.rides[0] + 0.28) * 100).toFixed(0)} cm over the wrist)`] : []),
      ...(k.slips?.[0] > 0.035 ? [`${k.who}'s arm is out of the ${k.net} at ${k.slips[1].toFixed(1)} s (${(k.slips[0] * 1000).toFixed(0)} mm)`] : []),
    ]);
    console.log(`${since()}  ${id}: ${who.join(', ')} in ${((Date.now() - t0) / 1000).toFixed(0)} s, ${got.takes.length} stretches${bad.length ? `; ${bad.slice(0, 6).join('; ')}` : ''}`);
    if (!(ready.get(id).left -= 1)) pack(id);
  }
}));
await b.close();
rmSync(raw, { recursive: true });
