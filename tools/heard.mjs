/**
 * The ear of the tools that record the running game (tools/journey_hear.mjs, tools/claim_hear.mjs): its whole mix as it goes to the loudspeakers, written down in the page beside them, with
 * marks at what happened. `listen` is run in the page before anything of it is (`page.addInitScript(listen)`; then `window.heard`), and `keep` writes what was heard as a wave and its picture
 * (the spectrum over the wave, a line at each mark; needs `ffmpeg`) and says which recordings were played and when, how loud each quarter of a second was (its middle and its peak, dBFS), and how loud
 * what the place itself sounds of is, by itself. It answers with the wave's name, its length, and the second in it of every mark.
 */

import { spawnSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

/** In the page: whatever goes to the loudspeakers is written down as well, off the main thread, and every change of the veil with the moment (s) of the sound's own clock. */
export function listen() {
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
      constructor() { super(); this.block = new Int16Array(8192); this.at = 0; }
      put(v) { this.block[this.at++] = Math.max(-1, Math.min(1, v)) * 32767; }
      process([from]) {
        if (this.at === 0) this.began = currentFrame;
        for (let i = 0; i < 128; i++) {
          this.put(from[0]?.[i] ?? 0);
          this.put((from[1] ?? from[0])?.[i] ?? 0);
        }
        if (this.at === this.block.length) {
          this.port.postMessage({ began: this.began, block: this.block }, [this.block.buffer]);
          this.block = new Int16Array(8192);
          this.at = 0;
        }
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
        if (k >= 0 && k < pcm.length) pcm[k] = block[i];
      }
    }
    const bytes = new Uint8Array(pcm.buffer);
    let text = '';
    for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i, i + 32768));
    return btoa(text);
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

const decibels = (v) => 20 * Math.log10(Math.max(v, 1e-5));
const CUT = 10; // seconds handed over at a time (a recording of two minutes in one piece was more than the page had room for: it died with all of it, 2027-01-02)

/** What was heard from `before` the first mark to `after` the last, as `<name>.wav` and `<name>.png` in `out`, and what was played in it and how loud it was, told line by line. */
export async function keep(page, name, { out, before, after, say = console.log }) {
  const { marks, frames, played, places, rate, from, to } = await page.evaluate(([b, a]) => {
    const marks = window.heard.marks.map((m) => ({ ...m }));
    const from = Math.max(0, marks[0].at - b);
    return { marks, from, to: marks.at(-1).at + a, rate: window.heard.ctx.sampleRate, played: [...window.heard.played], places: [...window.heard.places], frames: [...window.heard.frames].sort((p, q) => p - q) };
  }, [before, after]);
  const cuts = [];
  for (let at = from; at < to; at += CUT) cuts.push(Buffer.from(await page.evaluate(([a, b]) => window.heard.cut(a, b), [at, Math.min(to, at + CUT)]), 'base64'));
  const bytes = Buffer.concat(cuts);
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
  const wav = join(out, `${name}.wav`);
  writeFileSync(wav, Buffer.concat([head, bytes]));

  const x = new Int16Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length));
  const seconds = x.length / 2 / rate;
  const [w, h] = [1600, 420];
  const lines = marks.map((m) => `drawbox=x=${Math.round(((m.at - from) / seconds) * w)}:y=0:w=2:h=ih:color=cyan:t=fill`).join(',');
  const drawnTo = join(out, `${name}.png`);
  const r = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', wav, '-filter_complex', `[0:a]aformat=channel_layouts=mono,asplit[a][b];[a]showspectrumpic=s=${w}x${h}:legend=0:scale=log:fscale=log:start=20:stop=16000:drange=100:color=magma[p];[b]showwavespic=s=${w}x120:colors=white:scale=sqrt[v];[p][v]vstack,${lines}[o]`, '-map', '[o]', '-frames:v', '1', drawnTo]);
  if (r.status !== 0) console.log(`no picture: ${r.stderr}`);

  say(`${name}: ${seconds.toFixed(1)} s, ${wav}, ${drawnTo}`);
  console.log(`  ${marks.map((m) => `${m.what} ${(m.at - from).toFixed(2)}`).join('; ')}`);
  console.log(`  played: ${played.filter((p) => p.at >= from).map((p) => `${(p.at - from).toFixed(2)} ${p.name.split('/').slice(-2).join('/')}${p.lasts === null ? ' (goes on)' : ` ${p.lasts.toFixed(1)} s`}`).join(', ')}`);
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
  return {
    wav, seconds, marks: marks.map((m) => ({ what: m.what, at: Number((m.at - from).toFixed(3)) })),
    played: played.filter((p) => p.at + (p.lasts ?? Infinity) >= from).map((p) => ({ name: p.name, at: Number((p.at - from).toFixed(3)), lasts: p.lasts === null ? null : Number(p.lasts.toFixed(3)) })), // (those that had begun before, too)
  };
}
