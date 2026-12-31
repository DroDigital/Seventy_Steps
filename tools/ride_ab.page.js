// Dev only (tools/ride_ab.mjs): a scripted ride rendered offline through the game's own ride audio (render/audio/mountAudio.ts and
// mountBed.ts, the recipes played by synth.ts, the recordings by sampler.ts), stopped every 16 ms (a render frame) for the ride's update.
// Beside it, if asked, a realm's ambience on the bed bus; both through the game's limiter. Returns the PCM and what was measured.
import { createGame } from '/src/systems/game.ts';
import { cyclesFor } from '/src/systems/mountGait.ts';
import { createMountAudio } from '/src/render/audio/mountAudio.ts';
import { effectsIn } from '/src/data/effectLife.ts';
import { effectsOf } from '/src/render/audio/effects.ts';
import { createMountBed } from '/src/render/audio/mountBed.ts';
import { playSound } from '/src/render/audio/synth.ts';
import { createVarier } from '/src/render/audio/vary.ts';
import { createSampler } from '/src/render/audio/sampler.ts';
import { RECORDED_FOR, SAMPLE_SETS, setOf, recipeShare } from '/src/data/samples.ts';
import { ENGINE_LOOPS, HOOF_FALLS, RIDE_LOOPS } from '/src/data/rideTuning.ts';
import { ROLLING } from '/src/render/rolling.ts';

const SR = 48000;
const FRAME = 768; // samples between the ride's updates
/** The ride, [seconds, m/s] with straight lines between: stand, walk off, the cruise, a long gallop, easing, hauled up, standing. */
const RIDE = [[0, 0], [5, 0], [6, 2], [11, 2], [14, 7], [20, 7], [22, 10.5], [58, 10.5], [60, 7], [66, 7], [66.6, 0], [72, 0]];
const OFF = 72; // dismounted
const END = 74;
export const SECTIONS = { stand: [1, 5], walk: [7, 11], cruise: [15, 20], gallop: [23, 31], longGallop: [48, 58], halted: [67.5, 72] };
/** A realm's beds as data/samples.ts AMBIENCE has them (Arkham), looped on the bed bus. */
const AMB = [['amb/wind', 0.7], ['amb/crickets', 0.11]];

const speedAt = (t) => {
  for (let i = 1; i < RIDE.length; i++) {
    const [[t0, v0], [t1, v1]] = [RIDE[i - 1], RIDE[i]];
    if (t <= t1) return v0 + (v1 - v0) * Math.max(0, Math.min(1, (t - t0) / Math.max(1e-6, t1 - t0)));
  }
  return 0;
};

function biquad(x, [b0, b1, b2], [, a1, a2]) {
  const y = new Float32Array(x.length);
  let [x1, x2, y1, y2] = [0, 0, 0, 0];
  for (let i = 0; i < x.length; i++) {
    const v = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    [x2, x1, y2, y1] = [x1, x[i], y1, v];
    y[i] = v;
  }
  return y;
}
/** RBJ cookbook: a low-pass or high-pass at `hz` (Q 0.707), normalised. */
function pass(type, hz) {
  const w = (2 * Math.PI * hz) / SR;
  const [c, alpha] = [Math.cos(w), Math.sin(w) / (2 * 0.7071)];
  const k = type === 'low' ? 1 - c : 1 + c;
  const b = [k / 2, type === 'low' ? k : -k, k / 2];
  const a0 = 1 + alpha;
  return [b.map((v) => v / a0), [1, (-2 * c) / a0, (1 - alpha) / a0]];
}
const band = (x, lo, hi) => { let y = x; if (lo) y = biquad(biquad(y, ...pass('high', lo)), ...pass('high', lo)); if (hi) y = biquad(biquad(y, ...pass('low', hi)), ...pass('low', hi)); return y; };
/** BS.1770's K-weighting at 48 kHz. */
const kWeight = (x) => biquad(biquad(x, [1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, 0.73248077421585]), [1, -2, 1], [1, -1.99004745483398, 0.99007225036621]);
const db = (v) => 10 * Math.log10(v + 1e-20);
const meanSquare = (x, from = 0, to = x.length) => { let s = 0; for (let i = from; i < to; i++) s += x[i] * x[i]; return s / Math.max(1, to - from); };

/** Loudness (LUFS, ungated) of [from, to) seconds, and how far its 400 ms windows stray (dB: the spread of the momentary loudness). */
function loudness(kl, kr, [from, to]) {
  const [a, b] = [Math.round(from * SR), Math.round(to * SR)];
  const whole = -0.691 + db(meanSquare(kl, a, b) + meanSquare(kr, a, b));
  const win = Math.round(0.4 * SR), hop = Math.round(0.1 * SR);
  const m = [];
  for (let i = a; i + win <= b; i += hop) m.push(-0.691 + db(meanSquare(kl, i, i + win) + meanSquare(kr, i, i + win)));
  m.sort((p, q) => p - q);
  const pick = (p) => m[Math.min(m.length - 1, Math.floor(p * m.length))];
  return { lufs: +whole.toFixed(1), spread: +(pick(0.9) - pick(0.1)).toFixed(1) };
}

/** Over [from, to): each band's share of the energy, and how much its 100 ms level varies (dB, standard deviation): a steady noise barely moves. */
function texture(mono, [from, to]) {
  const [a, b] = [Math.round(from * SR), Math.round(to * SR)];
  const part = mono.subarray(a, b);
  const bands = { sub: [0, 150], low: [150, 600], mid: [600, 2500], high: [2500, 0] };
  const out = {};
  let total = 0;
  const energies = {};
  for (const [name, [lo, hi]] of Object.entries(bands)) {
    const y = band(part, lo, hi);
    energies[name] = meanSquare(y);
    total += energies[name];
    const hop = Math.round(0.1 * SR);
    const levels = [];
    for (let i = 0; i + hop <= y.length; i += hop) levels.push(db(meanSquare(y, i, i + hop)));
    const mean = levels.reduce((s, v) => s + v, 0) / levels.length;
    out[name] = { stdDb: +Math.sqrt(levels.reduce((s, v) => s + (v - mean) ** 2, 0) / levels.length).toFixed(2) };
  }
  for (const name of Object.keys(bands)) out[name].share = +(energies[name] / (total || 1)).toFixed(3);
  return out;
}

const b64 = (l, r) => {
  const pcm = new Int16Array(l.length * 2);
  for (let i = 0; i < l.length; i++) [pcm[2 * i], pcm[2 * i + 1]] = [Math.max(-1, Math.min(1, l[i])) * 32767, Math.max(-1, Math.min(1, r[i])) * 32767];
  let s = '';
  const u = new Uint8Array(pcm.buffer);
  for (let j = 0; j < u.length; j += 8192) s += String.fromCharCode(...u.subarray(j, j + 8192));
  return btoa(s);
};

/** One case: `mount` (grey, automobile), `ground` (dirt, road, stone, water), `amb` (the realm's beds beside it), `bed` (the ride's beds alone: no one-shots), `kind` (the ground's own name: snow, mud, grass ...), `code` (no recordings: what is heard before they load), `wet` (0..1). */
export async function renderRide({ mount, ground, kind = ground, amb = false, bed = false, code = false, wet = 0, seed = 7 }) {
  let state = seed;
  Math.random = () => ((state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296); // (the same ride every run)
  const ctx = new OfflineAudioContext(2, SR * END, SR);
  const limiter = ctx.createDynamicsCompressor(); // the game's (render/audio/engine.ts)
  limiter.threshold.value = -10;
  limiter.ratio.value = 8;
  limiter.connect(ctx.destination);
  const [sfx, bedBus] = [ctx.createGain(), ctx.createGain()];
  sfx.connect(limiter);
  bedBus.connect(limiter);
  const e = { ctx, sfx, bed: bedBus, score: null, music: null, speech: null, hushed: 0, detune: 0, playing: 0, onStart: (fn) => fn(ctx), start() {}, setVolume() {}, setSpeech() {}, setLevels() {}, setDistortion() {}, setMuffle() {}, setHush() {} };
  const sampler = createSampler(e, '/audio/');
  const want = new Set();
  for (const fall of Object.values(HOOF_FALLS)) for (const s of [fall.set, fall.over?.set]) if (s) for (const f of SAMPLE_SETS[s].files) want.add(`sfx/${f}`);
  if (!code) for (const f of [...Object.values(RIDE_LOOPS.wood), ...Object.values(RIDE_LOOPS.tyre), RIDE_LOOPS.brush, ...ENGINE_LOOPS.files.map(([file]) => file)]) want.add(`amb/${f}`);
  for (const [key, id] of Object.entries(RECORDED_FOR)) if (key.startsWith('mount:')) for (const f of setOf(id).files) want.add(`sfx/${f}`);
  if (!code) await sampler.load([...want]);
  if (!code) await effectsOf(e).load([...effectsIn('mount'), ...effectsIn('bed')]); // (2026-12-31: what was made in code is recorded, the wheels and the engine with it)
  if (amb) for (const [file, gain] of AMB) {
    const bytes = await (await fetch(`/audio/${file}.mp3`)).arrayBuffer();
    const src = ctx.createBufferSource();
    src.buffer = await ctx.decodeAudioData(bytes);
    src.loop = true;
    const g = ctx.createGain();
    g.gain.value = gain;
    src.connect(g).connect(bedBus);
    src.start(0, 3);
  }
  const varier = createVarier();
  const recipe = bed ? () => true : (key, sound, o = {}) => { // gameAudio.ts's recipe, unplaced
    const rec = RECORDED_FOR[key];
    const took = !!rec && sampler.play(setOf(rec), { gain: Math.min(1, o.gain ?? 1) * (o.level ?? 1), pan: o.pan });
    const under = recipeShare(rec, took);
    if (under <= 0) return true;
    return playSound(e, varier(key, sound, o.vary ?? 1), { gain: (o.gain ?? 1) * (o.level ?? 1) * under, pan: o.pan, pitch: o.pitch });
  };
  const g = createGame();
  Object.assign(g.player.mount, { selected: mount, active: mount, automobileOwned: true, chariotOwned: true, speed: 0, phase: 0 });
  const tf = g.ecs.c.transform.get(g.player.id);
  const pos = tf.pos;
  tf.yaw = Math.atan2(-0.45, 0.89); // (across the wind's default bearing, render/windField.ts: neither head wind nor tail wind)
  const audio = createMountAudio(g, recipe, bed ? { play: () => false } : sampler, createMountBed(e, sampler), () => ground, () => kind);
  const dt = FRAME / SR;
  let t = 0;
  const tick = () => {
    t += dt;
    const speed = speedAt(t);
    const m = g.player.mount;
    if (t >= OFF) m.active = null;
    if (Math.abs(t - 20.2) < dt / 2 || Math.abs(t - 21) < dt / 2) { m.reins.struck++; m.reins.begun++; }
    if (Math.abs(t - 66) < dt / 2) { m.reins.halts++; m.reins.haltSpeed = 7; }
    pos.x += Math.sin(tf.yaw) * speed * dt;
    pos.z += Math.cos(tf.yaw) * speed * dt;
    m.speed = speed;
    m.yawRate = (t > 16 && t < 18) || (t > 62 && t < 64) ? 0.8 : 0; // (it comes round twice)
    Object.assign(ROLLING, { gone: ROLLING.gone + speed * dt, serial: ROLLING.serial + 1, wheels: ROLLING.wheels.length ? ROLLING.wheels : [{}, {}, {}, {}] }); // (as the picture tells it)
    if (Math.abs(t - 30) < dt / 2 || Math.abs(t - 30.17) < dt / 2) g.events.emit('MountJolt', { at: { ...pos }, force: 0.8, ahead: t < 30.1 ? 0.5 : -1.2, side: 1 }); // a log gone over by its two near wheels
    m.phase += cyclesFor(speed * dt, speed);
    audio.update(dt, t, { time: t, wind: 1, wet }); // (clear weather: the trees' sway of 1)
  };
  audio.update(dt, 0, { time: 0, wind: 1, wet });
  for (let k = 1; k * FRAME < SR * END; k++) ctx.suspend((k * FRAME) / SR).then(() => { tick(); ctx.resume(); });
  const out = await ctx.startRendering();
  const [l, r] = [out.getChannelData(0), out.getChannelData(1)];
  const [kl, kr] = [kWeight(l), kWeight(r)];
  const mono = Float32Array.from(l, (v, i) => (v + r[i]) / 2);
  const peak = Math.max(...[l, r].map((c) => c.reduce((p, v) => Math.max(p, Math.abs(v)), 0)));
  const stats = { whole: loudness(kl, kr, [0, END]), peak: +(20 * Math.log10(peak + 1e-12)).toFixed(1) };
  for (const [name, span] of Object.entries(SECTIONS)) stats[name] = loudness(kl, kr, span);
  stats.texture = texture(mono, SECTIONS.longGallop);
  return { stats, pcm: b64(l, r) };
}
