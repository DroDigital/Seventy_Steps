/**
 * Records what is heard of a journey (docs/VEIL.md, "What is heard"): the running game in real time, its whole mix as it goes to the loudspeakers, from a little before it sets out to where one
 * stands on the other side. Writes `<journey>.wav` and `<journey>.png` (the spectrum over the wave, a line at each mark) for every one that is asked for, and prints which
 * recordings were played and when, how loud each quarter of a second is (its middle and its peak, dBFS), and how loud what a dungeon, a hall or an arena itself sounds of is, by itself. Nothing is heard while it runs. Needs Playwright (`PLAYWRIGHT_MODULE`), `ffmpeg` and the dev server (`npm run dev`); a minute, and then some twenty seconds to a journey.
 *
 *   node tools/journey_hear.mjs <out dir> [travel gate death dream fall sea begin ...: none said, all but `begin`] [--from id] [--to id] [--read 3] [--before 3] [--after 5] [--soft] [--url u]
 *
 * The kinds are tools/journey_film.mjs's, and set out as they do there (journey_film.page.js); `sea`: off the end of a pier. `begin` starts in the title's menu, and is recorded in a page of its own.
 * `--before`, `--after`: seconds kept on either side. `--soft`: drawn in software, where there is no graphics card (the journeys then take longer than they do in play). What is heard is
 * timed by what is seen, so it says how long the frames took: two or three of these run well side by side, with other journeys asked of each, as long as a frame stays near 17 ms.
 */

import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const args = process.argv.slice(2);
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const KINDS = ['travel', 'gate', 'death', 'dream', 'fall', 'sea', 'begin'];
const [out] = args;
if (!out || out.startsWith('--') || KINDS.includes(out)) throw new Error('usage: journey_hear.mjs <out dir> [journey ...] (the top of this file)');
const asked = args.slice(1).filter((a) => KINDS.includes(a));
const kinds = asked.length ? asked : KINDS.filter((k) => k !== 'begin');
const [before, after, read] = [Number(flag('--before', '3')), Number(flag('--after', '5')), Number(flag('--read', '3'))];
const url = flag('--url', 'http://localhost:5173');
mkdirSync(out, { recursive: true });

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const drawn = args.includes('--soft') ? ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] : ['--enable-gpu', '--ignore-gpu-blocklist', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])];
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: [...drawn, '--mute-audio', '--autoplay-policy=no-user-gesture-required', ...(process.getuid?.() === 0 ? ['--no-sandbox'] : [])] });
const began = Date.now();
const lap = (s) => console.log(`[${((Date.now() - began) / 1000).toFixed(1)} s] ${s}`);
const wait = (seconds) => new Promise((r) => setTimeout(r, seconds * 1000));

/** In the page: whatever goes to the loudspeakers is written down as well, off the main thread, and every change of the veil with the moment (s) of the sound's own clock. */
function listen() {
  const heard = { ctx: null, blocks: [], marks: [] };
  window.heard = heard;
  const connect = AudioNode.prototype.connect;
  const waiting = [];
  let tap = null;
  AudioNode.prototype.connect = function (to, ...rest) {
    if (to === this.context.destination && this.context instanceof AudioContext) {
      if (tap) connect.call(this, tap);
      else waiting.push(this);
      if (!heard.ctx) write(this.context);
    }
    return connect.call(this, to, ...rest);
  };
  async function write(ctx) {
    heard.ctx = ctx;
    const code = `registerProcessor('heard', class extends AudioWorkletProcessor {
      constructor() { super(); this.block = new Float32Array(8192); this.at = 0; }
      process([from]) {
        if (this.at === 0) this.began = currentFrame;
        for (let i = 0; i < 128; i++) { this.block[this.at++] = from[0]?.[i] ?? 0; this.block[this.at++] = (from[1] ?? from[0])?.[i] ?? 0; }
        if (this.at === this.block.length) { this.port.postMessage({ began: this.began, block: this.block }, [this.block.buffer]); this.block = new Float32Array(8192); this.at = 0; }
        return true;
      }
    })`;
    await ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([code], { type: 'text/javascript' })));
    tap = new AudioWorkletNode(ctx, 'heard', { numberOfInputs: 1, numberOfOutputs: 1, channelCount: 2, channelCountMode: 'explicit' });
    tap.port.onmessage = ({ data }) => void heard.blocks.push(data);
    connect.call(tap, ctx.destination); // (it says nothing itself, and is run for being connected)
    for (const node of waiting) connect.call(node, tap);
  }
  const names = new WeakMap(); // (bytes, and then what is decoded of them, by the file they came from)
  const { arrayBuffer } = Response.prototype;
  Response.prototype.arrayBuffer = async function () {
    const bytes = await arrayBuffer.call(this);
    names.set(bytes, new URL(this.url, location.href).pathname.replace(/^\/|\.\w+$/g, ''));
    return bytes;
  };
  const { decodeAudioData } = BaseAudioContext.prototype;
  BaseAudioContext.prototype.decodeAudioData = async function (bytes, ...rest) {
    const name = names.get(bytes);
    const buffer = await decodeAudioData.call(this, bytes, ...rest);
    if (name) names.set(buffer, name);
    return buffer;
  };
  const { start } = AudioBufferSourceNode.prototype;
  AudioBufferSourceNode.prototype.start = function (when = 0, ...rest) {
    const name = this.buffer && names.get(this.buffer);
    if (name) heard.played.push({ at: Math.max(when, this.context.currentTime), name, rate: this.playbackRate.value, lasts: this.loop ? null : this.buffer.duration / this.playbackRate.value });
    return start.call(this, when, ...rest);
  };
  heard.played = [];
  heard.now = () => heard.ctx?.currentTime ?? 0;
  heard.mark = (what) => void heard.marks.push({ at: heard.now(), what });
  /** What was heard from one moment to another, as 16 bits, left and right, in base64. */
  heard.cut = (from, to) => {
    const rate = heard.ctx.sampleRate;
    const [a, b] = [Math.floor(from * rate), Math.floor(to * rate)];
    const pcm = new Int16Array((b - a) * 2);
    for (const { began, block } of heard.blocks) {
      for (let i = 0; i < block.length; i++) {
        const k = (began - a) * 2 + i;
        if (k >= 0 && k < pcm.length) pcm[k] = Math.max(-1, Math.min(1, block[i])) * 32767;
      }
    }
    const bytes = new Uint8Array(pcm.buffer);
    let text = '';
    for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i, i + 32768));
    return { rate, pcm: btoa(text) };
  };
  heard.forget = () => {
    heard.blocks.length = 0;
    heard.marks.length = 0;
    heard.frames.length = 0;
    heard.played.length = 0;
    heard.places.length = 0;
  };
  let was = { active: false, covered: false, reads: false };
  let last = 0;
  heard.frames = [];
  heard.places = []; // how loud what the place itself sounds of is (docs/PLACE_SOUND.md), as it goes in: before the world goes under
  let ear = null;
  const wave = new Float32Array(2048);
  const watch = (at) => {
    requestAnimationFrame(watch);
    if (!ear && window.audio?.placed) connect.call(window.audio.placed, (ear = window.audio.ctx.createAnalyser()));
    if (ear) {
      ear.getFloatTimeDomainData(wave);
      heard.places.push({ at: heard.now(), power: wave.reduce((sum, v) => sum + v * v, 0) / wave.length });
    }
    if (window.veil?.active) heard.frames.push(at - last);
    last = at;
    const [veil, player] = [window.veil, window.game?.player];
    const now = { active: !!veil?.active, covered: !!veil?.covered, reads: !!document.querySelector('[data-keys]'), into: !!player?.gatePass, falls: !!player?.falling };
    if (now.active && !was.active) heard.mark('comes apart');
    if (now.covered && !was.covered) heard.mark('nothing stands');
    if (!now.covered && was.covered) heard.mark('the other place comes');
    if (!now.active && was.active) heard.mark('whole');
    if (now.reads && !was.reads) heard.mark('the opening');
    if (now.into && !was.into) heard.mark('into the gate');
    if (now.falls && !was.falls) heard.mark('over the edge');
    was = now;
  };
  requestAnimationFrame(watch);
}

async function open(query, desktop) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('pageerror', (e) => console.log('page error:', String(e).slice(0, 600)));
  let [loading, last] = [0, Date.now()];
  const counts = (n) => (r) => {
    if (!/^\/(audio|music|voice)\//.test(new URL(r.url()).pathname)) return;
    loading += n;
    last = Date.now();
  };
  page.on('request', counts(1));
  page.on('requestfinished', counts(-1));
  page.on('requestfailed', counts(-1));
  await page.addInitScript(listen);
  if (desktop) await page.addInitScript(() => void (window.desktop = { quit() {}, setFullscreen() {}, isFullscreen: async () => false })); // (the desktop game's title: it waits for no key)
  await page.goto(`${url}/?${query}`);
  const until = async (what, test, seconds = 180) => {
    for (const end = Date.now() + seconds * 1000; Date.now() < end; await wait(0.05)) if (await page.evaluate(test).catch(() => false)) return;
    throw new Error(`it never came: ${what}`);
  };
  /** Every recording that was asked for has come. */
  const loaded = async () => {
    for (const end = Date.now() + 60000; Date.now() < end; await wait(0.25)) if (Date.now() - last > (loading > 0 ? 8000 : 2500)) return; // (a track that is played as it comes is never done with)
    console.log('the recordings were still coming after a minute');
  };
  return { page, until, loaded };
}

const decibels = (v) => 20 * Math.log10(Math.max(v, 1e-5));
/** The journey that was marked, from `before` its first mark to `after` its last. */
async function keep(page, kind) {
  const { marks, frames, played, places, rate, pcm, from } = await page.evaluate(([b, a]) => {
    const marks = window.heard.marks.map((m) => ({ ...m }));
    const from = Math.max(0, marks[0].at - b);
    return { marks, from, played: [...window.heard.played], places: [...window.heard.places], frames: [...window.heard.frames].sort((p, q) => p - q), ...window.heard.cut(from, marks.at(-1).at + a) };
  }, [before, after]);
  const bytes = Buffer.from(pcm, 'base64');
  const head = Buffer.alloc(44);
  head.write('RIFF', 0);
  head.writeUInt32LE(36 + bytes.length, 4);
  head.write('WAVEfmt ', 8);
  head.writeUInt32LE(16, 16);
  head.writeUInt16LE(1, 20);
  head.writeUInt16LE(2, 22);
  head.writeUInt32LE(rate, 24);
  head.writeUInt32LE(rate * 4, 28);
  head.writeUInt16LE(4, 32);
  head.writeUInt16LE(16, 34);
  head.write('data', 36);
  head.writeUInt32LE(bytes.length, 40);
  const wav = join(out, `${kind}.wav`);
  writeFileSync(wav, Buffer.concat([head, bytes]));

  const x = new Int16Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length));
  const seconds = x.length / 2 / rate;
  const [w, h] = [1600, 420];
  const lines = marks.map((m) => `drawbox=x=${Math.round(((m.at - from) / seconds) * w)}:y=0:w=2:h=ih:color=cyan:t=fill`).join(',');
  const drawnTo = join(out, `${kind}.png`);
  const r = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', wav, '-filter_complex', `[0:a]aformat=channel_layouts=mono,asplit[a][b];[a]showspectrumpic=s=${w}x${h}:legend=0:scale=log:fscale=log:start=20:stop=16000:drange=100:color=magma[p];[b]showwavespic=s=${w}x120:colors=white:scale=sqrt[v];[p][v]vstack,${lines}[o]`, '-map', '[o]', '-frames:v', '1', drawnTo]);
  if (r.status !== 0) console.log(`no picture: ${r.stderr}`);

  lap(`${kind}: ${seconds.toFixed(1)} s, ${wav}, ${drawnTo}`);
  console.log(`  ${marks.map((m) => `${m.what} ${(m.at - from).toFixed(2)}`).join('; ')}`);
  console.log(`  played: ${played.filter((p) => p.at >= from).map((p) => `${(p.at - from).toFixed(2)} ${p.name.split('/').at(-1)}${p.lasts === null ? ' (goes on)' : ` ${p.lasts.toFixed(1)} s`}`).join(', ')}`);
  if (frames.length) console.log(`  ${frames.length} frames on the way: one took ${frames[frames.length >> 1].toFixed(0)} ms, the longest ${frames.at(-1).toFixed(0)} ms`);
  const cell = Math.round(rate / 4) * 2;
  const row = [];
  for (let i = 0; i + cell <= x.length; i += cell) {
    let [sum, peak] = [0, 0];
    for (let k = i; k < i + cell; k++) {
      const v = x[k] / 32768;
      sum += v * v;
      peak = Math.max(peak, Math.abs(v));
    }
    row.push(`${decibels(Math.sqrt(sum / cell)).toFixed(0)}/${decibels(peak).toFixed(0)}`);
  }
  for (let i = 0; i < row.length; i += 16) console.log(`  ${String(i / 4).padStart(3)} s  ${row.slice(i, i + 16).join('  ')}`);
  const ofPlace = [];
  for (let t = 0; t < seconds; t += 0.5) {
    const now = places.filter((p) => p.at - from >= t && p.at - from < t + 0.5);
    ofPlace.push(now.length ? decibels(Math.sqrt(now.reduce((sum, p) => sum + p.power, 0) / now.length)).toFixed(0) : '?');
  }
  console.log(`  the place itself, every half second, before the world goes under: ${ofPlace.join(' ')}`);
}

const inTheWorld = kinds.filter((k) => k !== 'begin');
if (inTheWorld.length) {
  const { page, until, loaded } = await open('fresh&debug');
  await until('the game', () => !!(window.game && window.world && window.journeys && window.audio));
  await page.evaluate(() => window.audio.start());
  await until('the first arrival', () => !window.journeys.busy && !window.veil.active);
  await loaded();
  lap('the game stands, and its sounds are there');
  for (const one of inTheWorld) {
    const kind = one === 'sea' ? 'fall' : one;
    const from = flag('--from', { gate: 'dunwich_mound', dream: '', fall: '' }[kind] ?? 'hub_quad');
    await page.evaluate(async (how) => (await import('/tools/journey_film.page.js')).stand(window.game, how), { from, to: flag('--to', 'arkham_streets'), kind, walk: 6, ride: '', sea: one === 'sea' });
    await until('the land there', () => window.world.pending === 0);
    await page.evaluate(async () => (await import('/src/systems/peace.ts')).beginPeace(window.game)); // (as after any arrival, nobody notices them while they wait, nor for their first steps: a pit's edge has foes near it)
    await wait(9); // (the land's own beds have come by then: data/playTuning.ts `AUDIO.fade`)
    await loaded();
    await page.evaluate(() => window.heard.forget());
    await wait(before + 0.5);
    const walks = kind === 'gate' || kind === 'fall';
    if (walks) {
      await page.keyboard.down('KeyW');
      await until('the step in, or over', () => !!(window.game.player.gatePass || window.game.player.falling || window.veil.active), 20);
      await page.keyboard.up('KeyW');
    } else await page.evaluate(async (how) => (await import('/tools/journey_film.page.js')).setOut(window.game, how), { kind, to: flag('--to', 'arkham_streets') });
    await until('the far side', () => window.heard.marks.some((m) => m.what === 'whole') && !window.veil.active && !window.journeys.busy, 90);
    await wait(after + 0.5);
    await keep(page, one);
  }
  await page.close();
}
if (kinds.includes('begin')) {
  const { page, until, loaded } = await open('debug', true);
  await page.evaluate(() => void (window.menuLines = () => [...document.querySelectorAll('[data-menu]:not([data-ghost]) button:not(:disabled)')].filter((b) => b.getClientRects().length)));
  await until('the menu', () => window.menuLines().length > 2);
  await page.mouse.move(20, 20);
  await page.mouse.down(); // (the sound sets in with the first hand that is laid on it)
  await page.mouse.up();
  await loaded();
  await wait(4);
  for (let i = 0; i < 2; i++) { // (no journey is kept: a new one, in the first slot; and at the first depth)
    await page.evaluate(() => window.menuLines()[0].click());
    await wait(1.2);
  }
  await page.evaluate(() => window.heard.forget());
  await wait(before + 0.5);
  await page.evaluate(() => {
    window.heard.mark('the choice');
    window.menuLines()[0].click();
  });
  await until('the opening', () => window.heard.marks.some((m) => m.what === 'the opening'), 90);
  await wait(read);
  await page.evaluate(() => window.heard.mark('skipped'));
  await page.keyboard.press('Escape');
  await until('the waking', () => window.heard.marks.some((m) => m.what === 'whole') && !window.veil.active, 120);
  await wait(after + 0.5);
  await keep(page, 'begin');
}
await browser.close();
