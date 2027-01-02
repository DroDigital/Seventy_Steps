/**
 * Photographs what stands at the horizon and out in the water, from the game itself (2026-12-31, docs/HORIZON.md): each realm's far land from
 * where one walks, and what lives in its sea. Needs Playwright with a Chromium (`PLAYWRIGHT_MODULE`, `CHROMIUM`, as tools/boss_shots.mjs) and the
 * dev server running (`npm run dev`).
 *
 *   node tools/horizon_shots.mjs <out dir> [--url http://127.0.0.1:5173] [--phase 0.35] [--gain 1] [--fov 58] [--weather rain] [--sanity 100]
 *                                [--frames 1 --gap 700] [--sheet n] [--info stats.jsonl] [--quick | --near 1 --settle 2] [name or realm ...]
 *
 * No names: every shot of tools/far/views.mjs. `--frames` takes a few, `--gap` milliseconds apart; `--sheet n` lays all of a run on one picture, n across
 * (`sheet.png`); `--gain` multiplies the finished picture, to read what is dark (never how it looks); `--show id` calls up a sight of the sea now
 * (data/seaSights.ts) and `--at s` seconds into it, or for one
 * picture `view+sight@s` (`dream_east+galleys@62`: many sights in one run); `--info` appends the frame's counts.
 */

import { appendFileSync, mkdirSync } from 'node:fs';
import { SHOTS } from './far/views.mjs';
import { blind, frameInfo, lap, openGame, PAGE_FLAGS, pageOptions, settle } from './shot_page.mjs';

const args = process.argv.slice(2);
const out = args[0];
if (!out || out.startsWith('--')) throw new Error('usage: horizon_shots.mjs <out dir> [--url u] [--phase p] [name or realm ...]');
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const base = flag('--url', 'http://127.0.0.1:5173');
const phase = Number(flag('--phase', '0.35'));
const gain = Number(flag('--gain', '1'));
const fov = Number(flag('--fov', '58'));
const weather = flag('--weather', 'clear');
const sanity = Number(flag('--sanity', '100'));
const [frames, gap] = [Number(flag('--frames', '1')), Number(flag('--gap', '700'))];
const sheet = Number(flag('--sheet', '0'));
const every = { show: flag('--show', ''), at: Number(flag('--at', '10')) };
const info = flag('--info', '');
const page0 = pageOptions(args);
const taken = new Set(['--url', '--phase', '--gain', '--fov', '--weather', '--sanity', '--frames', '--gap', '--sheet', '--info', '--show', '--at', ...PAGE_FLAGS].flatMap((f) => (args.includes(f) ? [args.indexOf(f) + 1] : [])));
const wants = args.slice(1).filter((a, i) => !a.startsWith('--') && !taken.has(i + 1));
mkdirSync(out, { recursive: true });

const { browser, page } = await openGame(base, { ...page0, errors: true });
await page.evaluate(async ({ sanity }) => {
  const { HINT_IDS, HINT_KEPT } = await import('/src/data/fieldGuide.ts');
  for (const id of HINT_IDS) window.game.overworld.told.add(HINT_KEPT + id);
  const { REGIONS } = await import('/src/data/regions.ts');
  for (const r of REGIONS) window.game.overworld.told.add('seen:' + r.id); // (no realm's card over a picture)
  if (sanity >= 100) window.settings.fxCap = 0;
  const { CLOCK, SIM } = await import('/src/data/tuning.ts');
  window.__phase = 0.35;
  setInterval(() => { // the night held at the hour asked, and the weather, and the mind
    const g = window.game;
    if (!g.overworld) return;
    const need = (window.__phase - CLOCK.start) * CLOCK.night - g.frame / SIM.hz;
    g.overworld.hurried = ((need % CLOCK.night) + CLOCK.night) % CLOCK.night;
    const kind = window.__weather ?? 'clear';
    Object.assign(g.overworld.weather, { kind, want: kind, amount: kind === 'clear' ? 0 : 1, until: g.frame + 216000 });
    g.mind.sanity = sanity;
  }, 60);
  const cam = window.camera;
  const original = cam.updateMatrixWorld.bind(cam);
  const where = cam.getWorldPosition.bind(cam);
  cam.getWorldPosition = (t) => { const v = window.__cam; return v ? t.set(...v.pos) : where(t); };
  cam.updateMatrixWorld = (force) => {
    const v = window.__cam;
    if (v) {
      cam.position.set(...v.pos);
      if (cam.fov !== v.fov) { cam.fov = v.fov; cam.updateProjectionMatrix(); }
      cam.lookAt(...v.at);
    }
    original(force);
  };
}, { sanity });

const shots = [];
const named = wants.flatMap((w) => { // a view, or a realm's views, and it may be a sight out there and how far into it
  const [, name, sight, age] = /^(\w+)(?:\+(\w+)@([\d.]+))?$/.exec(w) ?? [];
  return SHOTS.filter((x) => x.name === name || x.realm === name).map((x) => ({ ...x, ...(sight && { show: sight, at: Number(age), file: `${x.name}_${sight}_${age}` }) }));
});
for (const s of wants.length ? named : SHOTS) {
  const [show, at] = [s.show ?? every.show, s.at ?? every.at];
  await blind(page, true);
  await page.evaluate(async ({ s, phase, weather, fov, show }) => {
    const g = window.game;
    [window.__cam, window.__phase, window.__weather] = [null, s.phase ?? phase, s.weather ?? weather];
    const { teleport } = await import('/src/systems/checkpoints.ts');
    const { regionRect } = await import('/src/world/worldMap.ts');
    const { getRegion } = await import('/src/data/regions.ts');
    const { WORLD } = await import('/src/data/tuning.ts');
    const r = regionRect(getRegion(s.realm));
    const [x, z] = [r.x0 + s.from[0], r.z0 + s.from[1]];
    const y = Math.max(g.world.ground(x, z), WORLD.seaLevel) + (s.h ?? 1.9);
    const [b, up] = [(s.look * Math.PI) / 180, (s.up * Math.PI) / 180];
    if (g.overworld) g.overworld.region = s.realm;
    const inX = Math.min(r.x1 - 6, Math.max(r.x0 + 6, x)), inZ = Math.min(r.z1 - 6, Math.max(r.z0 + 6, z));
    teleport(g, { x: inX - Math.sin(b) * 3, z: inZ - Math.cos(b) * 3, yaw: b });
    g.ecs.c.health.get(g.player.id).immortal = true;
    window.world.update(x, z, 300000);
    window.__cam = { pos: [x, y, z], at: [x + Math.sin(b) * 100, y + Math.tan(up) * 100, z + Math.cos(b) * 100], fov };
    window.__show = show;
  }, { s, phase, weather, fov, show });
  lap('placed');
  if (show) await page.evaluate(({ show, at }) => window.seaSights?.call(show, at), { show, at });
  await settle(page, page0.settle, gain);
  for (let k = 0; k < frames; k++) {
    if (show) { // it lives by the game's clock, and a picture may take long to draw: at the age asked for, whatever that took
      await page.evaluate(({ show, age }) => window.seaSights?.call(show, age), { show, age: at + (k * gap) / 1000 });
      await page.waitForTimeout(1500);
    }
    const file = `${out}/${s.file ?? s.name}${frames > 1 ? `-${k}` : ''}.png`;
    shots.push([s.file ?? s.name, (await page.screenshot({ path: file, timeout: 180_000 })).toString('base64')]);
    console.log(file);
    if (k < frames - 1 && !show) await page.waitForTimeout(gap);
  }
  if (info) appendFileSync(info, JSON.stringify({ shot: s.name, ...(await frameInfo(page)) }) + '\n');
}
if (sheet > 0) {
  const p = await browser.newPage({ viewport: { width: 640 * sheet, height: 382 * Math.ceil(shots.length / sheet) } });
  await p.setContent(`<body style="margin:0;background:#000;color:#aaa;font:14px sans-serif;display:grid;grid-template-columns:repeat(${sheet},640px)">${shots.map(([n, b]) => `<div><img width=640 height=360 src="data:image/png;base64,${b}"><div style="height:22px;padding-left:6px">${n}</div></div>`).join('')}</body>`);
  await p.screenshot({ path: `${out}/sheet.png` });
  console.log(`${out}/sheet.png`);
}
await browser.close();
