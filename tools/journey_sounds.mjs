/**
 * 2026-12-30, the journeys' own sound (docs/VEIL.md, "What is heard"): what was asked of ElevenLabs' sound effects for each, which takes were kept, and how they are cut into
 * `public/audio`. Needs `ffmpeg`. The downloads and the pictures lie outside the repository.
 *
 *   node tools/journey_sounds.mjs fetch <new folder> <file.json> ...   the takes, out of the answers of the ElevenLabs connection's `creative_get_flow_run_status`, saved as they came
 *   node tools/journey_sounds.mjs look <folder> [id ...]               a picture of every take (its spectrum over its wave: `look_<n>.png`) and its loudness every tenth of a second
 *   node tools/journey_sounds.mjs cut <folder> [id ...]                the kept ones into public/audio, and their rows into public/audio/CREDITS.md. Then `python3 tools/audio_levels.py`,
 *   node tools/journey_sounds.mjs levels .                             or this, where that has no Python: the same measure of these files alone, into src/data/sampleLevels.ts (and how far
 *                                                                      it is from that tool's, on the recordings that are there already)
 *
 * A take is high-passed, cut to where it is heard, faded, and brought to a peak of -1.5 dBFS (data/journeySounds.ts and the sets in data/samples.ts say how loud it plays). A loop's slow
 * swells are evened out, and its ends crossed into each other.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const RATE = 44100;
const MADE = '2026-12-30';
const CEILING = 10 ** (-1.5 / 20);

/**
 * `keep`: the takes kept, by their number, each with the seconds it is cut from and to; `low`: the high-pass (Hz); `fade`: seconds in and out; `loop`: seconds over which its ends cross;
 * `influence`: how closely the prompt was to be kept to (0.5 where nothing is said).
 */
const SOUNDS = [
  { id: 'journey_draw', seconds: 2, low: 40, fade: [0.12, 0.08], keep: [[1, 0.3, 1.56], [2, 0.42, 1.66], [3, 0.28, 1.5]], prompt: 'Dry sand and ash sucked upward and away into a huge hollow space, one deep soft inward rush of air that starts faint, swells for a second and is swallowed into silence, no whistle, no metal, no voice, no music' },
  { id: 'journey_under', seconds: 2.4, low: 30, fade: [0.01, 0.5], keep: [[4, 0.28, 1.5], [2, 0.38, 1.65], [3, 0.45, 1.6], [1, 0.45, 1.5]], prompt: "Deep black water closing over the listener's head, heard from below the surface, one dull soft boom of pressure and a few slow heavy bubbles, muffled and dark, no splash, no voice, no music" },
  { id: 'journey_gate', seconds: 2.2, low: 40, fade: [0.12, 0.4], keep: [[1, 0.15, 2.15], [4, 0.2, 2.1], [3, 0.3, 2.1]], prompt: 'A great body of air drawn through a tall stone archway, one low hollow rush passing forward on both sides of the listener with a little grit in it, dying away ahead, no whistle, no metal, no voice, no music' },
  { id: 'journey_ash', seconds: 3, low: 60, fade: [0.2, 0.7], keep: [[4, 0.2, 2.9], [3, 0.42, 2.9]], prompt: 'Fine dry ash and dead cinders sifting down and settling slowly over still water, very soft and close, sinking away to nothing, no crackle of fire, no wind, no voice, no music' },
  { id: 'journey_breath', seconds: 3.4, low: 35, fade: [0.15, 0.7], keep: [[2, 0.35, 3.1], [3, 0.35, 3]], prompt: 'One very slow deep breath let out by something enormous asleep far down a stone stairwell, low, soft and airy, sinking in pitch as it goes down, no snore, no growl, no words, no music' },
  // (the first try, "Air tearing past the ears of someone falling down a deep shaft ...", began with a thump and hissed after it; each is cut at the height of its rush, and so stops dead)
  { id: 'journey_fall', seconds: 2.2, influence: 0.6, low: 35, fade: [0.1, 0.12], keep: [[1, 0.2, 1.42], [3, 0.3, 1.42], [4, 0.1, 1.2]], prompt: 'Low heavy wind rising from a murmur to a deep buffeting roar over two seconds, heard by someone falling, then cut off dead, no thump, no impact, no whistle, no hiss, no voice, no music' },
  // (its stroke is taken off: heard in the game's mix it was a knock 20 dB over its own ring, and it is the ring that is wanted)
  { id: 'journey_stone', seconds: 3, low: 50, past: 0.03, fade: [0.03, 0.9], keep: [[3, 0.08, 2.6], [4, 0, 2.7], [1, 0.08, 2.6]], prompt: 'A thick slab of ancient stone struck once with a soft mallet, ringing one low clear note like a stone chime heard through deep water, warm, long slow decay, no metal bell, no melody' },
  { id: 'journey_rise', seconds: 2.2, low: 60, fade: [0.15, 0.5], keep: [[4, 0.15, 1.6], [2, 0.1, 1.6], [3, 0.3, 1.5]], prompt: 'Rising slowly out of a deep pool into open night air, water running off and draining away over stone and the hush of the air coming back, gentle, no splash, no gasp, no voice, no music' },
  { id: 'journey_eye', seconds: 4, low: 28, fade: [0.3, 1], keep: [[1, 0.2, 3.3], [2, 0.2, 3.3], [3, 0.2, 3.3]], prompt: 'An immense living thing turning over far away in the deep ocean, one very low slow groan with tons of water moving round it, distant and muffled, no whale song, no roar, no music' },
  { id: 'deep_water', seconds: 14, low: 30, fade: [0, 0], loop: 1.5, keep: [[1, 0, 14]], prompt: 'Far below the surface of a black sea, steady low pressure and slow heavy water moving, dark and even, no bubbles, no hiss, no hum, no whales, no music' },
];
/** How far a loop's slow swells are evened out (0 as it came, 1 flat), over how long (s), and by how much at the most. */
const EVENED = { by: 0.6, over: 1, most: 2 };

const ff = (args, input) => {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { input, maxBuffer: 1 << 28 });
  if (r.status !== 0) throw new Error(`ffmpeg: ${r.stderr}`);
  return r.stdout;
};
const load = (path, ...filter) => {
  const raw = ff(['-i', path, ...filter, '-f', 'f32le', '-ac', '1', '-ar', String(RATE), '-']);
  return new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength));
};
const db = (v) => 20 * Math.log10(Math.max(v, 1e-9));
const rms = (x, a, b) => {
  let sum = 0;
  for (let i = a; i < b; i++) sum += x[i] * x[i];
  return Math.sqrt(sum / Math.max(1, b - a));
};
const peakOf = (x) => x.reduce((m, v) => Math.max(m, Math.abs(v)), 0);

/** Its slow swells evened out: each moment brought toward the loop's middle level. */
function evened(x) {
  const step = Math.round(RATE * 0.05);
  const half = Math.round((RATE * EVENED.over) / 2);
  const slow = [];
  for (let i = 0; i <= x.length; i += step) slow.push(rms(x, Math.max(0, i - half), Math.min(x.length, i + half)));
  const middle = [...slow].sort((a, b) => a - b)[slow.length >> 1];
  const gain = slow.map((v) => Math.min(EVENED.most, Math.max(1 / EVENED.most, (middle / Math.max(v, 1e-9)) ** EVENED.by)));
  return x.map((v, i) => {
    const k = Math.min(gain.length - 1, i / step);
    const a = Math.floor(k);
    return v * (gain[a] + ((gain[a + 1] ?? gain[a]) - gain[a]) * (k - a));
  });
}

/** The end is laid over the beginning, so that it turns without a seam. */
function closed(x, seconds) {
  const f = Math.round(seconds * RATE);
  const n = x.length - f;
  const y = x.slice(0, n);
  for (let i = 0; i < f; i++) {
    const a = (i / f) * (Math.PI / 2);
    y[i] = x[i] * Math.sin(a) + x[n + i] * Math.cos(a);
  }
  return y;
}

function faded(x, fade) {
  const [up, down] = fade.map((v) => Math.min(x.length >> 1, Math.round(v * RATE)));
  for (let i = 0; i < up; i++) x[i] *= Math.sin((i / up) * (Math.PI / 2)) ** 2;
  for (let i = 0; i < down; i++) x[x.length - 1 - i] *= Math.sin((i / down) * (Math.PI / 2)) ** 2;
  return x;
}

const [doing, dir, ...rest] = process.argv.slice(2);
if (!dir || !['fetch', 'look', 'cut', 'levels'].includes(doing)) throw new Error('usage: journey_sounds.mjs <fetch|look|cut|levels> <folder> [...] (the top of this file)');
const chosen = SOUNDS.filter((s) => doing === 'fetch' || !rest.length || rest.includes(s.id));
const takesOf = (s) => [1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({ n, path: join(dir, `${s.id}_${n}.mp3`) })).filter((t) => existsSync(t.path));

if (doing === 'fetch') {
  mkdirSync(dir, { recursive: true });
  const count = {};
  const jobs = [];
  for (const file of rest) {
    for (const g of JSON.parse(readFileSync(file, 'utf8')).generations) {
      const of = SOUNDS.find((s) => s.prompt.startsWith(g.prompt.slice(0, 60)));
      if (!of) {
        console.log(`nobody asked for: ${g.prompt}`);
        continue;
      }
      count[of.id] = (count[of.id] ?? 0) + 1;
      if (g.status === 'completed') jobs.push({ to: `${of.id}_${count[of.id]}.mp3`, url: g.content_url });
      else console.log(`${of.id} ${count[of.id]}: ${g.status}`);
    }
  }
  await Promise.all(jobs.map(async ({ to, url }) => {
    const r = await fetch(url);
    if (!r.ok) return console.log(`${to}: ${r.status}`);
    writeFileSync(join(dir, to), Buffer.from(await r.arrayBuffer()));
  }));
  console.log(`${jobs.length} takes`, count);
}

if (doing === 'look') {
  const rows = [];
  for (const s of chosen) {
    const takes = takesOf(s);
    if (!takes.length) continue;
    for (const { n, path } of takes) {
      const x = load(path);
      const cell = Math.round(RATE * (s.seconds > 6 ? 0.5 : 0.1));
      const line = [];
      for (let i = 0; i + cell <= x.length; i += cell) line.push(Math.round(db(rms(x, i, i + cell))));
      console.log(`${s.id} ${n}  ${(x.length / RATE).toFixed(2)} s  peak ${db(peakOf(x)).toFixed(1)}  rms ${db(rms(x, 0, x.length)).toFixed(1)} | ${line.join(' ')}`);
    }
    const [w, h] = [480, 200];
    const each = takes.map((_, i) => `[${i}:a]aformat=channel_layouts=mono,asplit[a${i}][b${i}];[a${i}]showspectrumpic=s=${w}x${h}:legend=0:scale=log:fscale=log:start=20:stop=16000:drange=90:color=magma[p${i}];[b${i}]showwavespic=s=${w}x60:colors=white[v${i}];[p${i}][v${i}]vstack[t${i}]`);
    const all = takes.length > 1 ? `${takes.map((_, i) => `[t${i}]`).join('')}hstack=inputs=${takes.length}` : '[t0]null';
    const to = join(dir, `row_${s.id}.png`);
    ff([...takes.flatMap((t) => ['-i', t.path]), '-filter_complex', `${each.join(';')};${all}[o]`, '-map', '[o]', '-frames:v', '1', to]);
    rows.push(to);
  }
  for (let i = 0; i < rows.length; i += 5) {
    const five = rows.slice(i, i + 5);
    const to = join(dir, `look_${i / 5 + 1}.png`);
    ff([...five.flatMap((r) => ['-i', r]), '-filter_complex', five.length > 1 ? `${five.map((_, k) => `[${k}]scale=1920:260[r${k}]`).join(';')};${five.map((_, k) => `[r${k}]`).join('')}vstack=inputs=${five.length}` : '[0]null', '-frames:v', '1', to]);
    console.log(to);
  }
}

if (doing === 'cut') {
  const credits = [];
  for (const s of chosen) {
    const where = s.loop ? 'amb' : 'sfx';
    s.keep.forEach(([n, from, to], k) => {
      const take = load(join(dir, `${s.id}_${n}.mp3`), '-af', `highpass=f=${s.low}:p=2`).slice(Math.round(from * RATE), Math.round(to * RATE));
      const loudest = peakOf(take);
      const begun = s.past ? take.slice(take.findIndex((v) => Math.abs(v) === loudest) + Math.round(s.past * RATE)) : take;
      const x = s.loop ? closed(evened(take), s.loop) : faded(begun, s.fade);
      const top = peakOf(x);
      for (let i = 0; i < x.length; i++) x[i] *= CEILING / top;
      const name = s.loop ? s.id : `${s.id}${k + 1}`;
      ff(['-f', 'f32le', '-ac', '1', '-ar', String(RATE), '-i', '-', '-b:a', '96k', join('public/audio', where, `${name}.mp3`)], Buffer.from(x.buffer));
      const cell = Math.round(RATE * (s.loop ? 0.5 : 0.1));
      const line = [];
      for (let i = 0; i + cell <= x.length; i += cell) line.push(Math.round(db(rms(x, i, i + cell))));
      console.log(`${where}/${name}: ${(x.length / RATE).toFixed(2)} s, rms ${db(rms(x, 0, x.length)).toFixed(1)} | ${line.join(' ')}`);
      credits.push(`| \`${where}/${name}.mp3\` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence ${s.influence ?? 0.5}, duration_seconds ${s.seconds.toFixed(1)}${s.loop ? ', loop' : ''}), take ${n} of ${takesOf(s).length}, ${from.toFixed(2)} to ${to.toFixed(2)} s; high-passed at ${s.low} Hz; ${s.loop ? 'its slow swells evened out, its ends crossed' : 'trimmed, faded'}, peaked at -1.5 dBFS, mono 96 kbps | ${s.prompt} | ${MADE} |`);
    });
  }
  const book = 'public/audio/CREDITS.md';
  const mine = new Set(credits.map((row) => row.split('|')[1]));
  const rows = readFileSync(book, 'utf8').split('\n').filter((row) => !mine.has(row.split('|')[1]));
  const last = rows.findLastIndex((row) => row.includes('.mp3` | ElevenLabs sound effects'));
  rows.splice(last + 1, 0, ...credits);
  writeFileSync(book, rows.join('\n'));
  console.log(`${credits.length} rows in ${book}`);
}

if (doing === 'levels') {
  const book = 'src/data/sampleLevels.ts';
  /** As tools/audio_levels.py has it: the length, the peak, and the RMS over the stretches (of 20 ms) within 40 dB of that. */
  const measured = (name) => {
    const x = load(join('public/audio', `${name}.mp3`));
    const top = peakOf(x);
    const win = Math.round(RATE * 0.02);
    const live = [];
    for (let i = 0; i + win <= x.length; i += win) {
      const v = rms(x, i, i + win);
      if (v > top * 0.01) live.push(v * v);
    }
    return { sec: Number((x.length / RATE).toFixed(2)), peak: Number(db(top).toFixed(1)), rms: Number(db(Math.sqrt(live.reduce((a, b) => a + b, 0) / Math.max(1, live.length))).toFixed(1)) };
  };
  const text = readFileSync(book, 'utf8');
  const rows = new Map([...text.matchAll(/^ {2}'([^']+)': \{ sec: ([\d.]+), peak: (-?[\d.]+), rms: (-?[\d.]+) \},$/gm)].map((m) => [m[1], m[0]]));
  const mine = SOUNDS.flatMap((s) => s.keep.map((_, k) => (s.loop ? `amb/${s.id}` : `sfx/${s.id}${k + 1}`)));
  let off = 0;
  for (const name of [...rows.keys()].filter((n) => !mine.includes(n)).filter((_, i) => i % 25 === 0)) {
    const [, peak, level] = rows.get(name).match(/peak: (-?[\d.]+), rms: (-?[\d.]+)/);
    const m = measured(name);
    off = Math.max(off, Math.abs(m.peak - peak), Math.abs(m.rms - level));
  }
  console.log(`at most ${off.toFixed(1)} dB from tools/audio_levels.py`);
  for (const name of mine) {
    const m = measured(name);
    rows.set(name, `  '${name}': { sec: ${m.sec}, peak: ${m.peak}, rms: ${m.rms} },`);
    console.log(rows.get(name));
  }
  const head = text.slice(0, text.indexOf(" = {\n", text.indexOf('SAMPLE_LEVELS')) + 5);
  writeFileSync(book, `${head}${[...rows.keys()].sort().map((k) => rows.get(k)).join('\n')}\n};\n`);
}
