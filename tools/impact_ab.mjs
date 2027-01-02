// Dev only: hits, blows, falls, breakages and the revolver (docs/IMPACT.md section 6) rendered offline through the game's own sound: a real
// game stepped, its real audio on the engine's real graph (tools/impact_ab.page.js), each case a stereo WAV, with how far the last compressor
// was pressed at every sixtieth of a second (stats.json). `--before <port>` hears the same script through another checkout served there.
// Needs Playwright and `npm run dev -- --port <port>`:
//   node tools/impact_ab.mjs <out dir> [--port 5183] [--before 5193] [--side after|before] [--bus] [case ...]
// A case is named in CASES (a part of a name takes all that hold it). `--bus` measures what WebAudio adds to a compressor of the blows' numbers
// (src/data/impactMix.ts BLOW_BUS.makeUp). tools/impact_ab.py measures and draws what was written.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const argv = process.argv.slice(2);
const take = (flag, or) => { const i = argv.indexOf(flag); return i < 0 ? or : argv.splice(i, 2)[1]; };
const port = take('--port', '5183');
const before = take('--before', null);
const side1 = take('--side', null); // after | before: that one alone
const bus = argv.includes('--bus') && argv.splice(argv.indexOf('--bus'), 1).length > 0;
const [out = 'impact_ab', ...only] = argv;

const FOES = { flesh: 'ghoul', hide: 'ghast', wet: 'deep_one', bone: 'the_hound', chitin: 'mi_go', dry: 'reanimated_corpse', slime: 'formless_spawn' };
const CASES = {};
for (const weapon of ['cane', 'axe', 'razor', 'cutlass', 'rapier']) for (const m of ['flesh', 'chitin', 'dry']) CASES[`${weapon}-${m}`] = { scenario: 'hit', seconds: 6.6, args: { weapon, foe: FOES[m], damage: 22 } };
for (const m of Object.keys(FOES)) CASES[`cane-heavy-${m}`] = { scenario: 'hit', seconds: 6.6, args: { weapon: 'cane', foe: FOES[m], damage: 60, move: 'heavy1' } };
for (const m of ['flesh', 'chitin', 'dry']) CASES[`bullet-${m}`] = { scenario: 'hit', seconds: 6.6, args: { weapon: 'cane', move: 'shoot', foe: FOES[m], damage: 40, at: 6 } };
CASES['cane-swing'] = { scenario: 'blow', seconds: 6.6, args: { weapon: 'cane', move: 'light1', foe: 'ghoul' } };
CASES['axe-swing'] = { scenario: 'blow', seconds: 6.6, args: { weapon: 'axe', move: 'heavy1', foe: 'ghoul' } };
CASES['cane-kill'] = { scenario: 'hit', seconds: 6.6, args: { weapon: 'cane', foe: 'ghoul', outcome: 'kill', damage: 40 } };
CASES['razor-riposte'] = { scenario: 'hit', seconds: 6.6, args: { weapon: 'razor', foe: 'ghoul', outcome: 'riposte', damage: 90 } };
for (const [k, z] of [['near', -4.4], ['far', -20], ['farther', -34]]) CASES[`distance-${k}`] = { scenario: 'hit', seconds: 6.6, args: { weapon: 'axe', foe: 'ghoul', damage: 50, eye: [0.5, 2.3, z] } };
for (const zone of ['head', 'chest', 'belly', 'back', 'armR', 'legL']) CASES[`him-${zone}`] = { scenario: 'struck', seconds: 7, args: { zone, edged: false } };
CASES['him-claws'] = { scenario: 'struck', seconds: 7, args: { zone: 'chest', edged: true, weight: 0.8 } };
CASES['him-unfound'] = { scenario: 'struck', seconds: 7, args: {} };
for (const o of ['blocked', 'parried', 'guardBreak']) CASES[`him-${o}`] = { scenario: 'struck', seconds: 7, args: { outcome: o } };
CASES.fall = { scenario: 'fall', seconds: 5, args: {} };
CASES.crate = { scenario: 'crate', seconds: 4, args: { matter: 'wood' } };
CASES.jar = { scenario: 'crate', seconds: 4, args: { matter: 'pottery' } };
CASES['five-axe'] = { scenario: 'five', seconds: 5.4, args: {} };
CASES['five-warned'] = { scenario: 'five', seconds: 5.4, voices: true, args: { warn: 'ghoul', tell: 'TELL' } };
CASES['one-warned'] = { scenario: 'five', seconds: 5.4, voices: true, args: { warn: 'ghoul', tell: 'TELL', hush: true } };
for (const p of ['open', 'wood', 'street', 'room', 'cellar', 'cave']) CASES[`gun-${p}`] = { scenario: 'gun', seconds: 6, place: p, args: {} };
CASES['gun-ghoul'] = { scenario: 'gun', seconds: 6, args: { foe: 'ghoul', at: 9 } };
CASES.reload = { scenario: 'reload', seconds: 3, args: {} };
for (const weapon of ['cane', 'axe', 'razor', 'cutlass', 'rapier']) CASES[`whiff-${weapon}`] = { scenario: 'whiff', seconds: 4.8, args: { weapon } };

const pw = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const chromium = pw.chromium ?? pw.default.chromium; // (a CommonJS build names it on its default)
mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
const wav = (pcm) => {
  const b = Buffer.alloc(44 + pcm.length);
  b.write('RIFF', 0); b.writeUInt32LE(36 + pcm.length, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22);
  b.writeUInt32LE(48000, 24); b.writeUInt32LE(48000 * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(pcm.length, 40);
  pcm.copy(b, 44);
  return b;
};
const errors = [];
const AT_ONCE = 3; // cases to a page
const open = async () => {
  const page = await browser.newPage();
  await page.addInitScript(() => { window.WebSocket = class extends EventTarget { send() {} close() {} }; }); // (an edit made meanwhile does not reload it)
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(`http://localhost:${port}/tools/impact_ab.html`);
  await page.waitForFunction(() => window.impactReady === true, null, { timeout: 90000 });
  return page;
};
if (bus) {
  const page = await open();
  console.log(`a compressor of the blows' numbers adds ${await page.evaluate((b) => window.busMakeUp(b), `http://localhost:${port}`)} dB`);
  await browser.close();
  process.exit(0);
}
const names = Object.keys(CASES).filter((n) => !only.length || only.some((o) => n === o || (o.endsWith('*') && n.startsWith(o.slice(0, -1)))));
const first = await open();
const world = await first.evaluate((b) => window.impactPlaces(b), `http://localhost:${port}`); // where each of the revolver's places is, and a ghoul's warned blow
await first.close();
for (const [side, at] of [['after', port], ...(before ? [['before', before]] : [])].filter(([s]) => !side1 || s === side1)) {
  const kept = `${out}/stats.${side}.json`; // (a later run of some cases keeps the others')
  const stats = existsSync(kept) ? JSON.parse(readFileSync(kept, 'utf8')) : {};
  let page = await open();
  let drawn = 0;
  for (const name of names) {
    if (drawn++ && drawn % AT_ONCE === 1) { // each case leaves a whole game and its recordings in the page: a new one, before they fill the machine
      await page.close();
      page = await open();
    }
    const { place, ...spec } = JSON.parse(JSON.stringify(CASES[name]));
    if (place) spec.args.place = world.places[place];
    if (spec.args.tell) spec.args.tell = world.tell;
    if (place && !spec.args.place) { console.log(`${name}: no such place found`); continue; }
    const began = Date.now();
    const { pcm, ...rest } = await page.evaluate((s) => window.renderImpact(s), { base: `http://localhost:${at}`, ...spec });
    writeFileSync(`${out}/${name}.${side}.wav`, wav(Buffer.from(pcm, 'base64')));
    stats[name] = rest;
    writeFileSync(kept, JSON.stringify(stats));
    console.log(`${side} ${name.padEnd(18)} pressed at most ${Math.min(0, ...rest.pulled.filter(([t]) => t >= 0).map(([, v]) => v)).toFixed(1)} dB  ${((Date.now() - began) / 1000).toFixed(0)} s${rest.failed.length ? `  FAILED ${rest.failed.join(' | ')}` : ''}`);
  }
  await page.close();
}
console.log('errors:', errors.length ? [...new Set(errors)].slice(0, 5) : 'none');
await browser.close();
