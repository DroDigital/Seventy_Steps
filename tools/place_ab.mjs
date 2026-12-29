/**
 * Records what the running game sounds like in its dungeons, its boss halls and its open arenas, and measures it (2026-12-28; docs/PLACE_SOUND.md):
 * the investigator is set down in each place, the music is turned off, and what leaves the game's own mixer is written to a WAV, with
 * its loudness, its tone and how much it moves. Run it against two copies of the game (`--url`) for a before and an after. Needs Playwright
 * (`PLAYWRIGHT_MODULE`, `CHROMIUM`, as tools/store_shots.mjs) and the dev server running (`npm run dev`).
 *
 *   node tools/place_ab.mjs <out dir> [--url http://127.0.0.1:5173] [--seconds 20] [--music] [--fight] [--dead] [--apart] [--part 1/2] <place> ...
 *
 * A place is `<dungeon>/<room>`, `<dungeon>` (its first room, its middle one and its hall), a horror's id (its hall or its arena), or `halls`,
 * `arenas`, `rooms` (the middle room of every dungeon), `dungeons`. A place that the out dir's `measures.jsonl` already has is passed over, so a run
 * cut short goes on where it stopped; `--part 1/2` takes every second place, for two runs side by side. A hall is heard from before the fog at its gate and an arena from just outside its ring, or, with `--fight`, within, its
 * horror fighting and the investigator unhurt, or, with `--dead`, within, its horror slain. `--music`: with the
 * music as it plays. `--apart`: what the place itself sounds of is written too, by itself, to `<place>.place.wav`. `measures.jsonl` in the out dir holds a line for each: `loud` (dBFS, A-weighted, of the whole mix), `place` (of what
 * the place itself sounds of), `own` (of that, what is its alone: without the kit's bed and spots), `blows` (of the rest: steps, cries, blows), `low`..`high` (the tenth and the ninetieth of the seconds), `tone` (Hz, the middle of its
 * spectrum), `bright` (dB: what lies over 3 kHz against the whole) and `held` (what the places say they are sounding).
 *
 * Nothing is drawn while it listens (tools/shot_page.mjs `blind`): a software renderer's frames would starve the sound. It is heard in real time.
 */

import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { blind, made, openGame, pageOptions } from './shot_page.mjs';

const args = process.argv.slice(2);
const out = args[0];
if (!out || out.startsWith('--')) throw new Error('usage: place_ab.mjs <out dir> [--url u] [--seconds 20] [--music] [--fight] [--dead] [--apart] <place> ...');
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const base = flag('--url', 'http://127.0.0.1:5173');
const seconds = Number(flag('--seconds', '20'));
const [music, fight, dead, apart] = ['--music', '--fight', '--dead', '--apart'].map((f) => args.includes(f));
const [part, parts] = flag('--part', '1/1').split('/').map(Number);
const valued = new Set(['--url', '--seconds', '--part'].flatMap((f) => (args.includes(f) ? [args[args.indexOf(f) + 1]] : [])));
const wants = args.slice(1).filter((a) => !a.startsWith('--') && !valued.has(a));
mkdirSync(out, { recursive: true });

const { browser, page } = await openGame(base, { ...pageOptions(['--near', '1']), errors: true });
const all = await page.evaluate(async ({ wants, within }) => {
  const out = within ? 0.4 : 1.12;
  const { worldLayout } = await import('/src/world/placements.ts');
  const { roomPoint } = await import('/src/world/dungeonKit.ts');
  const list = [];
  const has = (...names) => names.some((n) => wants.includes(n));
  for (const { layout } of worldLayout().dungeons) {
    const id = layout.def.id;
    const plain = layout.rooms.filter((r) => !r.def.boss);
    const some = new Set([plain[0], plain[Math.floor(plain.length / 2)], ...layout.rooms.filter((r) => r.def.boss)]);
    for (const r of layout.rooms) {
      if (!has(`${id}/${r.def.id}`, ...(some.has(r) ? [id, 'dungeons'] : []), ...(r === plain[Math.floor(plain.length / 2)] ? ['rooms'] : []), ...(r.def.boss ? ['halls', ...r.def.boss] : []))) continue;
      const at = roomPoint(r, 0, r.def.boss && within ? -r.half * 0.35 : r.def.boss ? -r.half - 3 : ['pit', 'well'].includes(r.def.kind) ? 1 - r.half : 0); // (at the brink of a pit: its middle is the hole)
      list.push({ key: r.def.boss ? `hall-${r.def.boss[0]}` : `${id}-${r.def.id}`, x: at.x, z: at.z, tx: r.x, tz: r.z, spawns: (r.def.boss ?? []).map((b) => `boss:${b}`) });
    }
  }
  for (const a of worldLayout().arenas) {
    if (has('arenas', ...a.bosses)) list.push({ key: `arena-${a.bosses[0]}`, x: a.x + a.front.x * a.radius * out, z: a.z + a.front.z * a.radius * out, tx: a.x, tz: a.z, spawns: a.bosses.map((b) => `boss:${b}`) });
  }
  return list;
}, { wants, within: fight || dead });
if (!all.length) console.log('no place matches', wants.join(' '));
const had = new Set(existsSync(`${out}/measures.jsonl`) ? readFileSync(`${out}/measures.jsonl`, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l).place) : []);
const places = all.filter((p, i) => i % parts === part - 1 && !had.has(p.key));

// The taps: whatever is joined to the way out is recorded, and the beds and the places apart from the rest.
await page.evaluate(() => {
  const join = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (to, ...rest) {
    if (to === this.context.destination && !(this.context instanceof OfflineAudioContext)) window.__out = this;
    return join.call(this, to, ...rest);
  };
});
await page.keyboard.press('KeyB'); // (a gesture starts the sound)
await page.waitForFunction(() => window.__out && window.audio.ctx?.state === 'running', null, { timeout: 60000 });
await page.evaluate(async (music) => {
  const { audio } = window;
  const worklet = "registerProcessor('tap', class extends AudioWorkletProcessor { process(inputs) { const x = inputs.map((i) => i.map((c) => c.slice())); this.port.postMessage(x); return true; } });";
  await audio.ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([worklet], { type: 'text/javascript' })));
  const tap = new AudioWorkletNode(audio.ctx, 'tap', { numberOfInputs: 4, numberOfOutputs: 1, channelCount: 2, channelCountMode: 'explicit' });
  window.__out.connect(tap, 0, 0);
  audio.bed.connect(tap, 0, 1);
  audio.placed?.connect(tap, 0, 1);
  audio.sfx.connect(tap, 0, 2);
  audio.placed?.connect(tap, 0, 3);
  const still = audio.ctx.createGain();
  still.gain.value = 0;
  tap.connect(still).connect(audio.ctx.destination);
  window.__tape = [];
  window.__taping = false;
  tap.port.onmessage = (m) => { if (window.__taping) window.__tape.push(m.data); };
  audio.setVolume(1);
  audio.setLevels({ music: music ? 1 : 0, sfx: 1, ambience: 1 });
}, music);

const b64 = (s) => new Int16Array(Buffer.from(s, 'base64').buffer.slice(0));
const wav = (l, r, rate) => {
  const b = Buffer.alloc(44 + l.length * 4);
  b.write('RIFF', 0); b.writeUInt32LE(36 + l.length * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22);
  b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(l.length * 4, 40);
  for (let i = 0; i < l.length; i++) { b.writeInt16LE(l[i], 44 + i * 4); b.writeInt16LE(r[i], 46 + i * 4); }
  return b;
};

for (const p of places) {
  await page.evaluate(async ({ p, dead }) => {
    const g = window.game;
    const { teleport } = await import('/src/systems/checkpoints.ts');
    g.ecs.c.health.get(g.player.id).immortal = true;
    for (const s of p.spawns) g.overworld.slain[dead ? 'add' : 'delete'](s);
    const { x, z } = p;
    teleport(g, { x, z, yaw: Math.atan2(p.tx - x, p.tz - z) });
    window.world.update(x, z, 300000);
  }, { p, dead });
  await made(page);
  await blind(page, true);
  await page.waitForTimeout(fight ? 12000 : 7000); // (its recordings are fetched, its room is drawn, its airs have risen; or the fight has closed)
  const r = await page.evaluate(async (seconds) => {
    window.__tape = [];
    window.__taping = true;
    await new Promise((res) => setTimeout(res, seconds * 1000));
    window.__taping = false;
    const held = await import('/src/render/audio/loopVoices.ts').then((m) => Object.fromEntries([...m.PLACES_NOW.sounding].map(([k, v]) => [k, +v.toFixed(3)])), () => null);
    const fights = [...window.game.ecs.c.fight.values()].filter((f) => f.engaged).length;
    const lay = (input, ch) => {
      const n = window.__tape.length * 128;
      const x = new Float32Array(n);
      window.__tape.forEach((q, i) => { const c = q[input]?.[ch] ?? q[input]?.[0]; if (c) x.set(c, i * 128); });
      return x;
    };
    const pack = (x) => { const i16 = Int16Array.from(x, (v) => Math.max(-1, Math.min(1, v)) * 32767); const u = new Uint8Array(i16.buffer); let s = ''; for (let j = 0; j < u.length; j += 8192) s += String.fromCharCode(...u.subarray(j, j + 8192)); return btoa(s); };
    const tapes = [[0, 0], [0, 1], [1, 0], [1, 1], [2, 0], [3, 0], [3, 1]].map(([i, c]) => pack(lay(i, c)));
    window.__tape = [];
    return { rate: window.audio.ctx.sampleRate, tapes, held, fights, region: window.game.overworld.region };
  }, seconds);
  const [l, rr, pl, pr, blows, ol, or] = r.tapes.map(b64);
  writeFileSync(`${out}/${p.key}.wav`, wav(l, rr, r.rate));
  if (apart) writeFileSync(`${out}/${p.key}.place.wav`, wav(pl, pr, r.rate));
  const own = measure(pl, pr, r.rate);
  const line = { place: p.key, ...measure(l, rr, r.rate), placeLoud: own.loud, placeWide: own.wide, placeTone: own.tone, placeBright: own.bright, blowsLoud: measure(blows, blows, r.rate).loud, ownLoud: measure(ol, or, r.rate).loud, fights: r.fights, region: r.region, held: r.held };
  appendFileSync(`${out}/measures.jsonl`, `${JSON.stringify(line)}\n`);
  console.log(p.key.padEnd(34), `loud ${line.loud} (${line.low}..${line.high})  place ${line.placeLoud}  own ${line.ownLoud}  blows ${line.blowsLoud}  its tone ${own.tone} Hz, bright ${own.bright}, wide ${own.wide}`, r.held ? `${Object.keys(r.held).length} held` : '', r.fights ? `fights ${r.fights}` : '');
}
await browser.close();

/** Loudness and tone of a stereo recording, in blocks of an eighth of a second, weighed as the ear weighs a quiet sound (A). */
function measure(l, r, rate) {
  const N = 4096;
  const blocks = [];
  const bins = new Float64Array(N / 2);
  let [mid, side] = [0, 0];
  for (let from = 0; from + N <= l.length; from += N) {
    const e = [l, r].map((x) => {
      const re = new Float64Array(N);
      for (let i = 0; i < N; i++) re[i] = (x[from + i] / 32768) * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N));
      return power(re);
    });
    let sum = 0;
    for (let k = 1; k < N / 2; k++) {
      const v = (e[0][k] + e[1][k]) * weigh((k * rate) / N) ** 2;
      bins[k] += v;
      sum += v;
    }
    blocks.push(sum);
    for (let i = from; i < from + N; i++) { mid += (l[i] + r[i]) ** 2; side += (l[i] - r[i]) ** 2; }
  }
  const db = (v) => +(10 * Math.log10(v + 1e-14)).toFixed(1);
  const scale = 1 / (N * N * 0.375);
  const sorted = blocks.map((b) => b * scale).sort((a, b) => a - b);
  const all = bins.reduce((a, b) => a + b, 0);
  let [half, run] = [0, 0];
  while (half < N / 2 && run < all / 2) run += bins[half++];
  const over = bins.slice(Math.ceil((3000 * N) / rate)).reduce((a, b) => a + b, 0);
  return { loud: db(sorted.reduce((a, b) => a + b, 0) / sorted.length), low: db(sorted[Math.floor(sorted.length * 0.1)]), high: db(sorted[Math.floor(sorted.length * 0.9)]), tone: Math.round((half * rate) / N), bright: db(over / all), wide: db(side / Math.max(1, mid)) };
}

function weigh(f) {
  const q = f * f;
  return (1.2589 * 12194 ** 2 * q * q) / ((q + 20.6 ** 2) * Math.sqrt((q + 107.7 ** 2) * (q + 737.9 ** 2)) * (q + 12194 ** 2));
}

/** The power in each bin of a real block (a radix-2 transform). */
function power(re) {
  const n = re.length;
  const im = new Float64Array(n);
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) [re[i], re[j]] = [re[j], re[i]];
  }
  for (let len = 2; len <= n; len <<= 1) {
    const [half, step] = [len / 2, (-2 * Math.PI) / len];
    for (let k = 0; k < half; k++) {
      const [c, s] = [Math.cos(step * k), Math.sin(step * k)];
      for (let i = k; i < n; i += len) {
        const [x, y] = [re[i + half] * c - im[i + half] * s, re[i + half] * s + im[i + half] * c];
        [re[i + half], im[i + half]] = [re[i] - x, im[i] - y];
        re[i] += x;
        im[i] += y;
      }
    }
  }
  return Float64Array.from({ length: n / 2 }, (_, k) => 2 * (re[k] ** 2 + im[k] ** 2));
}
