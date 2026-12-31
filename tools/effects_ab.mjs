// 2026-12-31, dev only: the same act heard eight times over, each time as the game plays it (its recipe, varied, through render/audio/synth.ts
// on the engine's real graph), rendered offline to WAV: the sounds that were made in code beside the recordings in their place
// (docs/SOUND.md, "Every made sound recorded"). Needs `npm run dev`, and for `--before` a checkout from before that day served there:
//   node tools/effects_ab.mjs <out dir> [--port 5173] [--before 5174] [name ...]
//   python3 tools/impact_ab.py <out dir> [--sheet picture.png]     how loud, how sharp, where its middle lies, and how unlike one play is to the next
import { mkdirSync, writeFileSync } from 'node:fs';

const argv = process.argv.slice(2);
const flag = (name, or) => {
  const i = argv.indexOf(name);
  return i < 0 ? or : argv.splice(i, 2)[1];
};
const [port, before] = [flag('--port', '5173'), flag('--before', null)];
const [out = 'effects_ab', ...only] = argv;
/** name: the module, the way to the recipe in it, seconds from one play to the next. A name followed by () is called with what stands after it. */
const CASES = {
  'menu-move': ['data/foleySounds.ts', ['UI', 'move'], 0.7], 'menu-choose': ['data/foleySounds.ts', ['UI', 'choose'], 1.1], 'menu-open': ['data/foleySounds.ts', ['UI', 'open'], 1.7],
  guard: ['data/foleySounds.ts', ['HANDS', 'guard'], 1], swallow: ['data/foleySounds.ts', ['HANDS', 'swallow'], 1.1], coins: ['data/foleySounds.ts', ['HANDS', 'coins'], 1.2],
  mist: ['data/foleySounds.ts', ['mistPass', 2], 3], 'step-grass': ['data/footSounds.ts', ['STEP_LAYERS', 'grass'], 0.7], 'step-flesh': ['data/footSounds.ts', ['STEP_LAYERS', 'flesh'], 0.7],
  coat: ['data/footSounds.ts', ['GEAR', 'rustle'], 0.7], creak: ['data/footSounds.ts', ['BOARD_CREAK'], 1], hoof: ['data/mountSounds.ts', ['hoofBeat', 'dirt'], 0.8], refused: ['data/sounds.ts', ['STINGERS', 'refused'], 0.9],
  lock: ['data/sounds.ts', ['STINGERS', 'lock'], 0.8], heal: ['data/sounds.ts', ['STINGERS', 'healed'], 3], level: ['data/sounds.ts', ['STINGERS', 'levelUp'], 5], thunder: ['data/stormSounds.ts', ['thunderRoll', 0.5], 7],
  drop: ['data/roomSounds.ts', ['ROOM_SOUNDS', 'drop'], 0.9], stone: ['data/roomSounds.ts', ['ROOM_SOUNDS', 'settle'], 1.8], 'trap-warns': ['data/trapSounds.ts', ['TRAP_WARN', 'darts'], 1.2],
};
const pw = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const chromium = pw.chromium ?? pw.default.chromium; // (a CommonJS build names it on its default)
mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
const errors = [];

/** In the page: eight plays of each of `cases`. */
async function render({ base, cases }) {
  const SR = 48000;
  const PLAYS = 8;
  const at = (p) => import(/* @vite-ignore */ `${base}/src/${p}`);
  const [real, Real] = [window.fetch.bind(window), window.AudioContext];
  window.fetch = (url, o) => real(String(url).startsWith('audio/') ? `${base}/${url}` : url, o);
  const [{ createAudioEngine }, { playSound }, { createVarier }] = [await at('render/audio/engine.ts'), await at('render/audio/synth.ts'), await at('render/audio/vary.ts')];
  await at('data/recordedAs.ts').catch(() => null);
  const [effects, tags] = [await at('render/audio/effects.ts').catch(() => null), await at('data/effectTag.ts').catch(() => null)];
  const done = {};
  for (const [name, [from, [first, ...rest], gap]] of cases) {
    let state = 11;
    Math.random = () => ((state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296); // (the same takes every run)
    const found = (await at(from))[first];
    const sound = typeof found === 'function' ? found(...rest) : rest.reduce((v, k) => v?.[k], found);
    if (!sound) {
      done[name] = null;
      continue;
    }
    const ctx = new OfflineAudioContext(2, Math.ceil((0.2 + gap * PLAYS) * SR), SR);
    window.AudioContext = function () { return ctx; };
    const e = createAudioEngine(1);
    e.start();
    window.AudioContext = Real;
    const tag = tags?.recordedAs(sound);
    if (tag) await effects.effectsOf(e).load([tag.id]);
    const vary = createVarier();
    const marks = [];
    for (let k = 0; k < PLAYS; k++) {
      const t = Math.round(((0.1 + k * gap) * SR) / 128) * 128 / SR;
      marks.push([name, t]);
      void ctx.suspend(t).then(() => {
        playSound(e, vary(name, sound), {});
        void ctx.resume();
      });
    }
    const buffer = await ctx.startRendering();
    const [l, r] = [buffer.getChannelData(0), buffer.getChannelData(1)];
    const both = new Int16Array(l.length * 2);
    for (let i = 0; i < l.length; i++) {
      both[2 * i] = Math.max(-1, Math.min(1, l[i])) * 32767;
      both[2 * i + 1] = Math.max(-1, Math.min(1, r[i])) * 32767;
    }
    const bytes = new Uint8Array(both.buffer);
    let text = '';
    for (let i = 0; i < bytes.length; i += 8192) text += String.fromCharCode(...bytes.subarray(i, i + 8192));
    done[name] = { pcm: btoa(text), marks, pulled: [[0, 0, 0]] };
  }
  return done;
}

const wav = (pcm) => {
  const b = Buffer.alloc(44 + pcm.length);
  b.write('RIFF', 0); b.writeUInt32LE(36 + pcm.length, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22);
  b.writeUInt32LE(48000, 24); b.writeUInt32LE(48000 * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(pcm.length, 40);
  pcm.copy(b, 44);
  return b;
};
const cases = Object.entries(CASES).filter(([name]) => !only.length || only.includes(name));
await Promise.all([['after', port], ...(before ? [['before', before]] : [])].map(async ([side, p]) => {
  const page = await browser.newPage();
  page.on('pageerror', (e) => errors.push(`${side}: ${e}`));
  await page.goto(`http://localhost:${p}/tools/sound_ab.html`); // (a blank page)
  const done = await page.evaluate(render, { base: `http://localhost:${p}`, cases });
  const stats = {};
  for (const [name, made] of Object.entries(done)) {
    if (!made) {
      errors.push(`${side}: no such recipe, ${name}`);
      continue;
    }
    const { pcm, ...rest } = made;
    writeFileSync(`${out}/${name}.${side}.wav`, wav(Buffer.from(pcm, 'base64')));
    stats[name] = rest;
  }
  writeFileSync(`${out}/stats.${side}.json`, JSON.stringify(stats));
  console.log(side, Object.keys(stats).length, 'rendered');
}));
console.log('errors:', errors.length ? errors : 'none');
await browser.close();
