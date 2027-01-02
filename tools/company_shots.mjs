/**
 * Photographs what comes to the investigator of itself on the road of those he stood by (docs/OUTSIDENESS.md 8.3 to 8.5; systems/company.ts, render/company/), in the running game at its
 * own 640 x 360, the world held and stepped by hand so that a row of pictures is a tenth of a second or as long as is asked apart. Needs Playwright with a Chromium
 * (`PLAYWRIGHT_MODULE`, `CHROMIUM`). Without `--url` it serves the tree itself, as the files are now.
 *
 *   node tools/company_shots.mjs <out dir> [--step 2] [--from 2] [--every 0.5] [--frames 8] [--cols 4] [--walk 0.6] [--view game|near|side|top] [--hour 0.4] [--foe ghoul] [--dark]
 *        [--gain 1] [--crop 1] [--info] [--url http://127.0.0.1:5173] [--quick] <kind>:<x>:<z>[:<yaw>] ...
 *
 * `kind`: one of data/companyStirs.ts's, `sign` for the moment at the Elder Sign, `midst` for the cats about him there (`midstagain`: as it is the second time), `street` for the street of
 * candles (with `--walk 1`), `sky` for the small black one beside him as the night of the song comes (where the whole sky is open: -107.7:256), `sung` for the couplet it puts an end to (step 2), `stoodby` for the small sign of whoever is nearest, `parcel` for what is put by for him at the sign near by, or `none`. `x`, `z`: the world's metres, `yaw` degrees. It writes `<kind>-<n>.png` and the row as `<kind>.png`.
 *   --step    how many names stand by him (2 to 5)       --walk    the share of the time he walks on, and stands the rest (0: he stands)
 *   --view    the game's own lens; `near`, `side`: close to whoever came; `top`: from above        --foe   one of that kind before him, which has not seen him
 *   --info    the draws and triangles of a frame with them and without, and what it is doing at each picture
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { alone, served } from './claim/places.mjs';
import { blind, drawn, openGame, pageOptions, settle } from './shot_page.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const num = (name, fallback) => Number(flag(name, String(fallback)));
const out = resolve(args[0] ?? 'company');
const subjects = args.slice(1).filter((a) => /^[a-z]+:-?[\d.]+:-?[\d.]+/.test(a));
if (!subjects.length) throw new Error('usage: company_shots.mjs <out dir> [options] <kind>:<x>:<z>[:<yaw>] ...');
const [from, every, frames, walk, view] = [num('--from', 2), num('--every', 0.5), num('--frames', 8), num('--walk', 0), flag('--view', 'game')];
mkdirSync(out, { recursive: true });
const save = (name, url) => writeFileSync(`${out}/${name}`, Buffer.from(url.split(',')[1], 'base64'));

const server = await served(flag('--url', ''), root);
const { browser, page } = await openGame(server.url, { ...pageOptions(args), errors: true });

/** The world `seconds` on, a tenth at a time, with a frame (undrawn) between, so that whoever comes walks its way. */
const pass = (seconds) => page.evaluate(async ({ seconds, walk, dark }) => {
  const { stepGame } = await import('/src/systems/game.ts');
  const { emptyInput } = await import('/src/core/input.ts');
  const g = window.game;
  for (let s = 0; s < seconds - 1e-6; s += 0.1) {
    for (let i = 0; i < 6; i++) {
      window.__at = (window.__at ?? 0) + 1 / 60;
      const goes = walk > 0 && window.__at % 10 < 10 * walk;
      if (dark) g.mind.sanity = 100;
      if (window.cinema.step(1 / 60)) stepGame(g, { ...emptyInput(), moveY: goes ? 1 : 0 }); // (a scene keeps the time of the world under it)
    }
    window.fxlab.pass(0.1);
    await new Promise((r) => requestAnimationFrame(r));
  }
}, { seconds, walk, dark: args.includes('--dark') });

try {
  await page.evaluate(async ({ step, hour }) => {
    const g = window.game;
    const { HINT_IDS, HINT_KEPT } = await import('/src/data/fieldGuide.ts');
    for (const id of HINT_IDS) g.overworld.told.add(HINT_KEPT + id);
    const { setStanding } = await import('/src/systems/standingLever.ts');
    setStanding(g, step);
    const { CLOCK, SIM } = await import('/src/data/tuning.ts');
    const need = (hour - CLOCK.start) * CLOCK.night - g.frame / SIM.hz;
    g.overworld.hurried = ((need % CLOCK.night) + CLOCK.night) % CLOCK.night;
    window.settings.fxCap = 0;
    const cam = window.camera;
    const original = cam.updateMatrixWorld.bind(cam);
    const where = cam.getWorldPosition.bind(cam);
    const aim = () => {
      const k = window.__thing ?? window.life.company.kitten.now() ?? window.life.company.at?.();
      if (!window.__view || !k) return null;
      const p = g.ecs.c.transform.get(g.player.id).pos;
      const a = Math.atan2(p.x - k.x, p.z - k.z) + (window.__view === 'side' ? 1.4 : 0.5);
      if (window.__view === 'top') return { pos: [k.x, k.y + 3, k.z - 0.9], at: [k.x, k.y, k.z] };
      return { pos: [k.x + Math.sin(a) * 1.5, k.y + 0.6, k.z + Math.cos(a) * 1.5], at: [k.x, k.y + 0.14, k.z] };
    };
    cam.getWorldPosition = (t) => { const v = aim(); return v && window.__lens ? t.set(...v.pos) : where(t); };
    cam.updateMatrixWorld = (force) => { // (the lens is set close only for the picture: what it sees of them goes by the game's own)
      const v = window.__lens ? aim() : null;
      if (v) {
        cam.position.set(...v.pos);
        cam.lookAt(...v.at);
      }
      original(force);
    };
  }, { step: num('--step', 2), hour: num('--hour', 0.4) });
  for (const subject of subjects) {
    const [kind, x, z, yaw = '0'] = subject.split(':');
    await alone(page, Number(x), Number(z));
    await page.evaluate(async ({ x, z, yaw }) => {
      const g = window.game;
      window.__lens = false;
      window.fxlab.hold(false);
      const { teleport } = await import('/src/systems/checkpoints.ts');
      teleport(g, { x, z, yaw });
      g.camera.yaw = yaw;
      g.ecs.c.health.get(g.player.id).immortal = true;
      const gone = () => { for (const id of [...g.ecs.c.brain.keys()]) if (id !== g.player.id) g.ecs.despawn(id); };
      gone();
      clearInterval(window.__gone);
      window.__gone = setInterval(gone, 200);
    }, { x: Number(x), z: Number(z), yaw: (Number(yaw) * Math.PI) / 180 });
    await settle(page, pageOptions(args).settle, num('--gain', 1));
    await blind(page, true);
    const began = await page.evaluate(async ({ kind, view, foe }) => {
      const g = window.game;
      window.__view = view === 'game' ? null : view;
      window.fxlab.hold(true);
      if (foe) {
        clearInterval(window.__gone);
        const { spawnCreature } = await import('/src/systems/creatures.ts');
        const p = g.ecs.c.transform.get(g.player.id);
        const d = kind === 'leap' ? 2.2 : 8;
        const a = p.yaw + (kind === 'leap' ? 1.4 : 0.25);
        const id = spawnCreature(g, foe, { x: p.pos.x + Math.sin(a) * d, y: 0, z: p.pos.z + Math.cos(a) * d });
        const t = g.ecs.c.transform.get(id ?? -1);
        if (t) [t.pos.y, t.yaw] = [g.world.ground(t.pos.x, t.pos.z), kind === 'leap' ? a + Math.PI : a + 0.6];
      }
      if (kind === 'none') return 'nobody';
      if (kind === 'street') {
        g.overworld.told.delete('company:candles');
        return 'the street of candles, as he walks';
      }
      if (kind === 'stoodby') {
        const p = g.ecs.c.transform.get(g.player.id).pos;
        const near = ([e]) => Math.hypot(g.ecs.c.transform.get(e).pos.x - p.x, g.ecs.c.transform.get(e).pos.z - p.z);
        const [, who] = [...g.ecs.c.npc].reduce((a, b) => (near(b) < near(a) ? b : a));
        g.events.emit('StoodBy', { who });
        return `${who} was stood by`;
      }
      if (kind === 'parcel') {
        const { worldLayout } = await import('/src/world/placements.ts');
        const { leaveParcel, parcelNow } = await import('/src/systems/parcel.ts');
        const p = g.ecs.c.transform.get(g.player.id).pos;
        const near = (s) => Math.hypot(s.x - p.x, s.z - p.z);
        leaveParcel(g, worldLayout().signs.reduce((a, b) => (near(b) < near(a) ? b : a)));
        window.__thing = parcelNow(g).at;
        return 'a parcel at the sign';
      }
      if (kind.startsWith('midst')) {
        window.life.company.films(window.cinema);
        const { inTheirMidst, MIDST } = await import('/src/systems/midst.ts');
        if (kind === 'midst') for (const k of [MIDST.key, `${MIDST.key}:trace`]) g.overworld.told.delete(k);
        else for (const k of [MIDST.key, `${MIDST.key}:trace`]) g.overworld.told.add(k);
        inTheirMidst(g);
        return `in their midst, ${kind === 'midst' ? 'the first time' : 'again'}`;
      }
      const c = await import('/src/systems/company.ts');
      if (kind === 'sign') return JSON.stringify(c.comes(g, 'walk', { sign: true }, 'cats'));
      return JSON.stringify(c.comesIf(g, kind === 'sky' || kind === 'sung' ? 'walk' : kind));
    }, { kind, view, foe: flag('--foe', '') });
    console.log(`${kind}: ${began}`);
    await pass(from);
    if (kind === 'sky' || kind === 'sung') { // (it is beside him by now)
      console.log(`  ${await page.evaluate(async (sky) => {
        const g = window.game;
        if (sky) return `the night of the song comes: ${(await import('/src/systems/claim.ts')).claimNow(g)}`;
        g.overworld.told.add('claim');
        return `a couplet begins: ${(await import('/src/systems/claimSung.ts')).singNow(g, 1)}`;
      }, kind === 'sky')}`);
    }
    for (let i = 0; i < frames; i++) {
      if (i) await pass(every);
      await page.evaluate(() => { window.__lens = !!window.__view; });
      await blind(page, false);
      await drawn(page, 2);
      const shot = await page.evaluate(({ crop, label }) => {
        const src = window.pipeline.shot();
        const c = document.createElement('canvas');
        [c.width, c.height] = [Math.round(src.width / crop), Math.round(src.height / crop)];
        c.getContext('2d').drawImage(src, (src.width - c.width) / 2, (src.height - c.height) * 0.62, c.width, c.height, 0, 0, c.width, c.height);
        const night = window.life.company.midst?.dark();
        if (night) c.getContext('2d').drawImage(night, 0, 0, c.width, c.height);
        (window.__row ??= []).push({ label, c });
        const info = window.pipeline.renderer.info.render;
        const g = window.game;
        const p = g.ecs.c.transform.get(g.player.id).pos;
        const k = window.life.company.kitten.now();
        return { url: c.toDataURL('image/png'), info: `${info.calls} draws ${info.triangles} triangles; him ${p.x.toFixed(1)},${p.z.toFixed(1)}; ${k ? `it ${Math.hypot(k.x - p.x, k.z - p.z).toFixed(1)} m off, ${k.mind} ${k.doing} at height ${(k.y - g.world.ground(k.x, k.z)).toFixed(2)}` : 'none about'}; ${window.life.company.midst?.cats() ?? 0} cats about him, ${window.life.company.windows.lit()} candles` };
      }, { crop: num('--crop', 1), label: `${(from + i * every).toFixed(1)} s` });
      await blind(page, true);
      await page.evaluate(() => { window.__lens = false; });
      save(`${kind}-${i}.png`, shot.url);
      if (args.includes('--info')) console.log(`  ${(from + i * every).toFixed(1)} s: ${shot.info}`);
    }
    save(`${kind}.png`, await page.evaluate((cols) => {
      const row = window.__row;
      window.__row = [];
      const [w, h] = [row[0].c.width, row[0].c.height + 14];
      const s = document.createElement('canvas');
      [s.width, s.height] = [w * Math.min(cols, row.length), h * Math.ceil(row.length / cols)];
      const x = s.getContext('2d');
      x.font = '11px monospace';
      x.fillStyle = '#ddd';
      row.forEach(({ label, c }, i) => {
        x.drawImage(c, (i % cols) * w, Math.floor(i / cols) * h);
        x.fillText(label, (i % cols) * w + 3, Math.floor(i / cols) * h + h - 3);
      });
      return s.toDataURL('image/png');
    }, num('--cols', 4)));
    console.log(`${out}/${kind}.png`);
  }
} finally {
  await browser.close();
  server.close?.();
}
