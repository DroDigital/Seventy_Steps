// Dev only: renders a scripted 74 s ride (summoned, standing, a walk, the cruise, a 36 s gallop, easing, hauled up, standing, let go)
// through the game's own ride audio (tools/ride_ab.page.js, in an OfflineAudioContext), and writes each case as a WAV with what was
// measured: the loudness (LUFS, ungated, K-weighted) of each stretch and how far its momentary loudness strays, and over the long gallop
// each band's share and how much its level moves (a steady noise barely does). Needs Playwright and `npx vite --port <port>`:
//   node tools/ride_ab.mjs <out dir> [port=5190] [case ...]
// A case is <mount>-<ground>[-amb][-bed][-code][-wet]: chariot or car; dirt, road, stone or water, or a ground by its own name (snow, sand,
// mud, grass, leaves, gravel, slab, cobble); -code is what is heard before the recordings have loaded; -amb lays Arkham's wind and crickets
// beside it on the bed bus (as the game does); -bed is the ride's beds alone; -wet a soaked ground. (No GL is used: the page is blank.)
import { mkdirSync, writeFileSync } from 'node:fs';

const [out = 'ride_ab', port = '5190', ...only] = process.argv.slice(2);
const CASES = ['chariot-dirt', 'chariot-road', 'chariot-dirt-amb', 'chariot-dirt-bed', 'car-road', 'car-dirt', 'car-road-amb', 'car-road-bed'];
const cases = only.length ? only : CASES;
const pw = await import(process.env.PLAYWRIGHT ?? 'playwright');
const chromium = pw.chromium ?? pw.default.chromium; // (a CommonJS build names it on its default)
mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
await page.goto(`http://localhost:${port}/tools/ride_ab.html`);
await page.waitForFunction(() => window.rideReady === true, null, { timeout: 60000 });

const wav = (pcm) => {
  const n = pcm.length / 4;
  const b = Buffer.alloc(44 + pcm.length);
  b.write('RIFF', 0); b.writeUInt32LE(36 + pcm.length, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22);
  b.writeUInt32LE(48000, 24); b.writeUInt32LE(48000 * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 4, 40);
  pcm.copy(b, 44);
  return b;
};
const all = {};
for (const name of cases) {
  const [mount, kind, ...flags] = name.split('-');
  const ground = ['dirt', 'road', 'stone', 'water'].includes(kind) ? kind : kind === 'slab' || kind === 'cobble' ? 'stone' : 'dirt';
  const spec = { mount: mount === 'car' ? 'automobile' : 'grey', ground, kind, code: flags.includes('code'), amb: flags.includes('amb'), bed: flags.includes('bed'), wet: flags.includes('wet') ? 1 : 0 };
  const started = Date.now();
  const { stats, pcm } = await page.evaluate((s) => window.renderRide(s), spec);
  writeFileSync(`${out}/${name}.wav`, wav(Buffer.from(pcm, 'base64')));
  all[name] = stats;
  const row = ['whole', 'stand', 'walk', 'cruise', 'gallop', 'longGallop', 'halted'].map((k) => `${k} ${stats[k].lufs}/${stats[k].spread}`).join('  ');
  console.log(`${name.padEnd(18)} ${row}  peak ${stats.peak}  (${((Date.now() - started) / 1000).toFixed(0)} s)`);
  console.log(`${''.padEnd(18)} long gallop bands: ${Object.entries(stats.texture).map(([k, v]) => `${k} ${(v.share * 100).toFixed(0)}% ±${v.stdDb} dB`).join('  ')}`);
}
writeFileSync(`${out}/stats.json`, JSON.stringify(all, null, 1));
console.log('errors:', errors.length ? errors : 'none');
await browser.close();
