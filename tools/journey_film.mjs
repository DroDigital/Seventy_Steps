/**
 * Films a journey in the running game, frame by frame, from this side to where one stands on the other (docs/VEIL.md): the page's clocks are held and let go a
 * step at a time, the deep's with them, so a film is as smooth as the game however long a frame takes to draw. Writes every frame and one sheet of them.
 * Needs Playwright (`PLAYWRIGHT_MODULE`) and the dev server (`npm run dev`); about a minute before the first frame, then a frame or more a second.
 *
 *   node tools/journey_film.mjs <out dir> <gate|travel|death|dream|fall|begin> [--from id] [--to id] [--walk metres before the gate, 6] [--ride grey|automobile] [--back]
 *        [--sea] [--read 3] [--hold] [--fps 15, never fewer than 12: the veil takes no longer step than a twelfth of a second, the water does] [--secs 5] [--skip seconds] [--calm] [--epigraph] [--wait seconds] [--pictures] [--gpu] [--near 1] [--cols 6] [--width 426] [--url u]
 *
 * `--from`: the gate walked into, or the sign one stands at; `--to`: the sign travelled to. `--hold`: the way on is held all the while (else it is let go at the
 * step into a gate, and who rides is set down on the far side: systems/mountPortal.ts). `--skip`: seconds that go by before the first frame that is kept. `--wait`: the other
 * place is so long in the making (4 at most: ui/journeys.ts). `--pictures`: writes `pictures.png` too, every picture of whoever walks into the gate that the water had, with its place in
 * the stride (render/walkSheet.ts). `fall`: over the edge of a pit, walked over as a player does it (`--from`: which dungeon's), or with `--sea` off the end of a pier (`--from`: which
 * harbour's; both: journey_film.page.js). `begin`: a new game, from a choice in the real title's menu through the opening, whose first card is left standing for `--read` seconds and the rest skipped, to the
 * waking. `--gpu`: on the machine's own graphics card instead of in software (quicker; the picture is a hair different). `--near`: how many chunks about one are built.
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const args = process.argv.slice(2);
const [out, kind] = args;
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const KINDS = ['gate', 'travel', 'death', 'dream', 'fall', 'begin'];
if (!out || out.startsWith('--') || !KINDS.includes(kind)) throw new Error(`usage: journey_film.mjs <out dir> <${KINDS.join('|')}> [...] (the top of this file)`);
const begins = kind === 'begin';
const [from, to] = [flag('--from', { gate: 'dunwich_mound', dream: '', fall: '' }[kind] ?? 'hub_quad'), flag('--to', 'arkham_streets')]; // (none said: the sign that leads into the dream, the first edge there is)
const [fps, secs, skip, near] = [Math.max(12, Number(flag('--fps', '15'))), Number(flag('--secs', '5')), Number(flag('--skip', '0')), Number(flag('--near', '1'))];
const [walk, ride] = [Number(flag('--walk', '6')), flag('--ride', '')];
mkdirSync(out, { recursive: true });

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const drawn = args.includes('--gpu') ? ['--enable-gpu', '--ignore-gpu-blocklist', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])] : ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: [...drawn, ...(process.getuid?.() === 0 ? ['--no-sandbox'] : [])] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, reducedMotion: args.includes('--calm') ? 'reduce' : 'no-preference' });
page.on('pageerror', (e) => console.log('page error:', String(e).slice(0, 600)));
page.on('console', (m) => (m.type() === 'error' || /deep is not drawn/i.test(m.text())) && !/ERR_FAILED|Failed to load/.test(m.text()) && console.log(m.type(), m.text().slice(0, 1500)));
await page.route((url) => /^\/(audio|music|voice)\//.test(url.pathname), (r) => r.abort());

await page.addInitScript(() => {
  const real = { now: performance.now.bind(performance), raf: requestAnimationFrame.bind(window), wait: setTimeout.bind(window), clear: clearTimeout.bind(window) };
  let [held, now, id] = [false, 0, 1e6];
  const [timers, frames, moving] = [new Map(), new Map(), new Map()];
  const time = () => (held ? now : real.now());
  performance.now = time;
  window.setTimeout = (fn, ms = 0, ...a) => {
    const n = ++id;
    const t = { at: time() + Math.max(0, ms || 0), fn: () => fn(...a) };
    timers.set(n, t);
    if (!held) t.real = real.wait(() => timers.delete(n) && t.fn(), Math.max(0, ms || 0));
    return n;
  };
  window.clearTimeout = (n) => {
    const t = timers.get(n);
    if (!t) return real.clear(n);
    real.clear(t.real);
    timers.delete(n);
  };
  window.requestAnimationFrame = (fn) => {
    const n = ++id;
    frames.set(n, fn);
    if (!held) real.raf(() => !held && frames.delete(n) && fn(time()));
    return n;
  };
  window.cancelAnimationFrame = (n) => void frames.delete(n);
  const animate = (ms) => { // (the words on the page move by its own transitions)
    for (const a of document.getAnimations()) {
      moving.set(a, moving.has(a) ? moving.get(a) + ms : Number(a.currentTime ?? 0));
      if (moving.get(a) >= a.effect.getComputedTiming().endTime) a.finish();
      else {
        a.pause();
        a.currentTime = moving.get(a);
      }
    }
  };
  window.noPanel = () => { // (the sliders of ?debug, which come with the game)
    for (const d of document.querySelectorAll('body > div')) if (/fx cap/.test(d.textContent)) d.remove();
  };
  window.filmClock = {
    hold() {
      now = time();
      held = true;
      for (const t of timers.values()) real.clear(t.real);
    },
    async frame(ms) {
      now += ms;
      for (const [n, t] of [...timers].sort((a, b) => a[1].at - b[1].at)) if (t.at <= now && timers.delete(n)) t.fn();
      const due = [...frames.values()];
      frames.clear();
      for (const f of due) f(now);
      animate(ms);
      await new Promise((done) => real.raf(() => real.wait(done, 0)));
    },
    painted: () => new Promise((done) => real.raf(() => real.raf(done))),
  };
});

if (begins) await page.addInitScript(() => void (window.desktop = { quit() {}, setFullscreen() {}, isFullscreen: async () => false })); // (the desktop game's title: it waits for no key)

const began = Date.now();
const lap = (s) => console.log(`[${((Date.now() - began) / 1000).toFixed(1)} s] ${s}`);
const until = async (what, test, tries = 1200) => {
  for (let i = 0; i < tries; i++) {
    if (await page.evaluate(test).catch(() => false)) return;
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`it never came: ${what}`);
};
await page.goto(`${flag('--url', 'http://localhost:5173')}/?${begins ? '' : 'fresh&'}debug`);
await (begins ? toTheMenu() : toThePlace());

/** The title's menu stands open. */
async function toTheMenu() {
  await page.evaluate(() => void (window.menuLines = () => [...document.querySelectorAll('[data-menu]:not([data-ghost]) button:not(:disabled)')].filter((b) => b.getClientRects().length)));
  await until('the menu', () => window.menuLines().length > 2);
  await new Promise((r) => setTimeout(r, 2500)); // (its lines have come by then)
  lap('the menu stands');
}

/** The world is made, and the investigator stands where the journey sets out. */
async function toThePlace() {
  await until('the game', () => !!(window.game && window.world && window.pipeline && window.journeys));
  const blind = (on) => page.evaluate((off) => { // (nothing is drawn while the way there is made: in software that is most of the time)
    const r = window.pipeline.renderer;
    r.__draw ??= r.render.bind(r);
    r.render = off ? () => {} : r.__draw;
  }, on);
  await blind(true);
  await page.evaluate(async (n) => {
    const { WORLD } = await import('/src/data/tuning.ts');
    [WORLD.load, WORLD.keep] = [n, n + 1];
  }, near);
  await until('the first arrival', () => !window.journeys.busy && !window.veil.active);
  lap('the game stands');

  await page.evaluate(async ({ from, to, kind, walk, ride, back, epigraph, sea }) => {
    const g = window.game;
    const { HINT_IDS, HINT_KEPT } = await import('/src/data/fieldGuide.ts');
    const { yawOfDir, realmAt } = await import('/src/world/worldMap.ts');
    const { worldLayout } = await import('/src/world/placements.ts');
    const cp = await import('/src/systems/checkpoints.ts');
    for (const id of HINT_IDS) g.overworld.told.add(HINT_KEPT + id);
    for (const t of worldLayout().gates) {
      const realm = realmAt(t.x, t.z)?.id;
      g.overworld.told.add(`deep:${realm}`);
      if (!epigraph) g.overworld.told.add(`seen:${realm}`);
    }
    if (kind === 'gate') {
      const gate = cp.gatePlace(from);
      const y = yawOfDir(gate.face) + (back ? Math.PI : 0);
      cp.teleport(g, { x: gate.x + Math.sin(y) * walk, z: gate.z + Math.cos(y) * walk, yaw: y + Math.PI });
    } else if (kind === 'fall') {
      cp.teleport(g, (await import('/tools/journey_film.page.js')).edge(g, from, sea));
    } else {
      from ||= worldLayout().signs.find((s) => s.dream).id;
      const s = cp.signPlace(from);
      for (const id of [from, to]) g.overworld.discovered.add(id);
      cp.teleport(g, s.rest);
      g.overworld.sign = from;
      g.player.checkpoint = { ...s.rest };
      if (kind !== 'death') g.player.kneeling = { x: s.x, z: s.z };
    }
    if (ride) {
      const { MOUNT_QUEST } = await import('/src/data/mounts.ts');
      const { mountBar, toggleMount } = await import('/src/systems/mounts.ts');
      Object.assign(g.player.mount, { selected: ride, automobileOwned: true, chariotOwned: true });
      g.overworld.quests.set(MOUNT_QUEST, 99);
      if (!toggleMount(g)) console.error(`no room for ${ride}: ${mountBar(g)}`);
    }
    const p = g.ecs.c.transform.get(g.player.id).pos;
    window.world.update(p.x, p.z, 300000);
  }, { from, to, kind, walk, ride, back: args.includes('--back'), epigraph: args.includes('--epigraph'), sea: args.includes('--sea') });
  await until('the land there', () => window.world.pending === 0);
  await new Promise((r) => setTimeout(r, 2500));
  await page.evaluate(async () => {
    window.noPanel();
    await window.relief?.finish?.();
    await window.near?.finish?.();
  }).catch(() => {});
  await blind(false);
  await page.evaluate(() => window.filmClock.painted());
  lap('they stand at the place');
}

await page.evaluate(async () => {
  window.filmClock.hold();
  const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => /\/src\/ui\/deep\.ts/.test(n)); // (the very module that the game has: a second one would be a second water)
  const deep = url ? (await import(url)).theDeep() : null;
  deep?.hold(true);
  window.filmSheet = { cell: [1, 1], views: 1, shots: [] }; // (every picture that is taken of whoever walks into a gate: render/walkSheet.ts)
  if (deep?.shot) {
    const [sheet, shot] = [deep.sheet, deep.shot];
    deep.sheet = (s) => (Object.assign(window.filmSheet, { cell: s.cell, views: s.views, shots: [] }), sheet(s));
    deep.shot = (s, pixels) => (window.filmSheet.shots.push({ slot: s.slot, phase: s.phase, pixels: pixels.slice() }), shot(s, pixels));
  }
  window.filmFrame = async (ms) => {
    await window.filmClock.frame(ms);
    await deep?.step(ms / 1000);
    await window.filmClock.painted();
  };
});
if (!begins) await page.evaluate((ms) => {
  const own = Object.getOwnPropertyDescriptor(window.world, 'pending');
  let until = -1;
  const waits = () => {
    if (!window.veil.covered) return false;
    if (until < 0) until = performance.now() + ms;
    return performance.now() < until;
  };
  if (ms > 0) Object.defineProperty(window.world, 'pending', { get: () => own.get.call(window.world) + (waits() ? 6 : 0) });
}, Number(flag('--wait', '0')) * 1000);
const step = 1000 / fps;
const shots = [];
const pass = async (keep) => {
  const said = await page.evaluate(async (ms) => {
    window.noPanel();
    await window.filmFrame(ms);
    const [player, veil] = [window.game?.player, window.veil]; // (there is neither yet while a game begun is made)
    return { into: player?.gatePass?.frame ?? null, falls: !!player?.falling, covered: !!veil?.covered, active: !!veil?.active, reads: !!document.querySelector('[data-keys]') };
  }, step);
  if (keep) {
    const png = await page.screenshot();
    writeFileSync(join(out, `${String(shots.length).padStart(3, '0')}.png`), png);
    shots.push(png.toString('base64'));
  }
  return said;
};
await pass(false);
const choose = () => page.evaluate(() => window.menuLines()[0].click());
if (begins) { // (no journey is kept: a new one, in the first slot; and at the first depth, which is where the film sets in)
  for (let page_ = 0; page_ < 2; page_++) {
    await choose();
    for (let s = 0; s < 1; s += step / 1000) await pass(false);
  }
}
await pass(true);
if (begins) await choose();
else if (kind === 'gate' || kind === 'fall') await page.keyboard.down('KeyW');
else {
  await page.evaluate(async ({ kind, to }) => {
    const g = window.game;
    const cp = await import('/src/systems/checkpoints.ts');
    const { story, t } = await import('/src/core/i18n.ts');
    if (kind === 'travel') {
      const s = cp.signPlace(to);
      window.journeys.go(story(s.name).toUpperCase(), () => cp.travel(g, to), undefined, s.region);
    } else if (kind === 'dream') {
      g.overworld.slain.add('boss:keziah_mason');
      window.journeys.go(t('sign.descendCard'), () => cp.dream(g), story('Seventy steps go down.'));
    } else {
      g.ecs.c.health.get(g.player.id).hp = 0;
      const at = { ...g.ecs.c.transform.get(g.player.id).pos };
      Object.assign(g.ecs.c.actor.get(g.player.id), { move: 'death', frame: 0 });
      g.events.emit('Died', { entity: g.player.id, by: null, killer: null, at });
    }
  }, { kind, to });
}
const marks = [];
let was = { into: null, falls: false, covered: false, active: false, reads: false };
let skipAt = Infinity; // when the opening is skipped
for (let s = 0; s < skip + secs; s += step / 1000) {
  const now = await pass(s >= skip);
  const at = `${s.toFixed(2)} s (frame ${shots.length - 1})`;
  if (now.into !== null && was.into === null) {
    marks.push(`the step in ${at}`);
    if (!args.includes('--hold')) await page.keyboard.up('KeyW');
  }
  if (now.into === null && was.into !== null) marks.push(`through ${at}`);
  if (now.falls && !was.falls) {
    marks.push(`over the edge ${at}`);
    await page.keyboard.up('KeyW');
  }
  if (now.reads && !was.reads) {
    marks.push(`the opening ${at}`);
    skipAt = s + Number(flag('--read', '3'));
  }
  if (s >= skipAt) {
    marks.push(`skipped ${at}`);
    skipAt = Infinity;
    await page.keyboard.press('Escape');
  }
  if (now.covered !== was.covered) marks.push(`${now.covered ? 'nothing stands any more' : 'the other place comes'} ${at}`);
  if (!now.active && was.active) marks.push(`the world is whole ${at}`);
  was = now;
}
lap(`${shots.length} frames; ${marks.join('; ')}`);

if (args.includes('--pictures')) {
  const png = await page.evaluate(() => {
    const { cell: [w, h], views, shots } = window.filmSheet;
    const cols = 16;
    const all = document.createElement('canvas');
    [all.width, all.height] = [cols * w * 0.5, Math.ceil(shots.length / cols) * h * 0.5];
    const to = all.getContext('2d');
    const one = document.createElement('canvas');
    shots.forEach(({ slot, phase, pixels }, i) => {
      [one.width, one.height] = [pixels.length / 4 / h, h];
      const image = one.getContext('2d').createImageData(one.width, h);
      for (let y = 0; y < h; y++) image.data.set(pixels.subarray((h - 1 - y) * one.width * 4, (h - y) * one.width * 4), y * one.width * 4);
      one.getContext('2d').putImageData(image, 0, 0);
      const [x, y] = [(i % cols) * w * 0.5, Math.floor(i / cols) * h * 0.5];
      to.fillStyle = (i + Math.floor(i / cols)) % 2 ? '#8a8f98' : '#7a7f88';
      to.fillRect(x, y, w * 0.5, h * 0.5);
      to.drawImage(one, 0, 0, w, h, x, y, w * 0.5, h * 0.5); // (from the first of `views` sides)
      to.fillStyle = '#ff0';
      to.font = '11px monospace';
      to.fillText(`${slot} ${phase.toFixed(2)}`, x + 3, y + 11);
    });
    return { url: all.toDataURL('image/png'), n: shots.length, views };
  });
  writeFileSync(join(out, 'pictures.png'), Buffer.from(png.url.split(',')[1], 'base64'));
  console.log(`${png.n} pictures of them, from ${png.views} side(s): ${join(out, 'pictures.png')}`);
}

const [cols, width] = [Number(flag('--cols', '6')), Number(flag('--width', '426'))];
const sheet = await browser.newPage({ viewport: { width: cols * (width + 2), height: 100 } });
await sheet.setContent(`<body style="margin:0;background:#555;display:grid;grid-template-columns:repeat(${cols},${width}px);gap:2px">${shots.map((png, i) => `<div style="position:relative"><img src="data:image/png;base64,${png}" style="display:block;width:${width}px"><b style="position:absolute;left:4px;top:2px;font:12px monospace;color:#ff0">${i}</b></div>`).join('')}`);
await sheet.screenshot({ path: join(out, 'sheet.png'), fullPage: true });
await browser.close();
console.log(join(out, 'sheet.png'));
