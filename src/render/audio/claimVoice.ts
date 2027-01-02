/**
 * The voice in the night sky, played (docs/SOUND.md, "The voice in the night sky"; what there is to play: data/claimSound.ts). The scene tells it its own seconds every frame (`at`), and what is
 * due is heard: each part once, and from its midst if the clock has leapt into it, was held up, or the recording came late. At the moment they stop it is cut off by the scene's
 * clock to the thousandth, not by the frame. Whoever looks away (`away`) hears it go within a third of a second, and no more of it until the scene begins again. The world's own sound goes
 * under for it the way it does for a journey, and what is heard here joins past that, at the effects' level (deepBus.ts). Outside the scene it sings a couplet, a step's line or a flute's tune by
 * its name (`sing`).
 */

import { STOPS } from '../../data/claimSong';
import { CLAIM_GOES, CLAIM_JOINS, CLAIM_PARTS, CLAIM_PIECES, LAST_STAR, partAt, underAt, type ClaimPart, type ClaimPiece } from '../../data/claimSound';
import type { AudioEngine } from './engine';
import type { Sampler } from './sampler';
import { CHAMBER, roomBetween } from './voiceRoom';

/** Where and how loud a piece is heard: its level, its side (-1..1), and its top (Hz) if the air between has taken some of it. */
export interface ClaimHeard {
  readonly gain?: number;
  readonly pan?: number;
  readonly lowpass?: number;
}

export interface ClaimVoice {
  /** Fetches the scene's parts: some while before it begins, for they are large. */
  fetch(): void;
  /** Every frame of the scene, its own seconds (0 to 75). A clock that stands still is heard to. */
  at(seconds: number): void;
  /** He looks away, or the scene is over: all of it goes, and the world is there again. */
  away(): void;
  /** Lets the scene's recordings go: it comes once in a journey. */
  forget(): void;
  /** Sings (or pipes) one of the others; a flute's tune goes round until it is let go. Gives back what lets it go, within so many seconds. */
  sing(piece: ClaimPiece, heard?: ClaimHeard): (seconds?: number) => void;
  /** How far the world is under for it, 0..1: whatever does not run through the world's bus (the realm's music) is to give way by the same. */
  readonly under: number;
}

/** A part that is sounding: its own level, and where in the scene it was at which of the audio clock's seconds. */
interface Sounding {
  readonly part: ClaimPart;
  readonly src: AudioBufferSourceNode;
  readonly level: GainNode;
  readonly scene: number;
  readonly began: number;
}

const NOTHING = (): void => undefined;
const BEFORE = 0.3; // seconds before they stop from which the cut is laid, anew with every frame

export function createClaimVoice(e: AudioEngine, sampler: Sampler): ClaimVoice {
  const files = CLAIM_PARTS.map((p) => p.file);
  let now: Sounding | null = null;
  let under = 0;
  let clock = -1; // the scene's seconds when last told...
  let stood = 0; // ...and the audio clock's when they last went on
  let gone = false; // he has looked away
  let cut = Infinity; // when what sounds is cut off, once that is laid

  const sink = (k: number): void => {
    if (k === under) return;
    under = k;
    e.deep?.sink(k);
  };
  /** Lets a part go in so many seconds, straight down, from `at` on. */
  const end = (s: Sounding, seconds: number, at: number): void => {
    s.level.gain.cancelScheduledValues(at);
    s.level.gain.setValueAtTime(s.part.gain, at);
    s.level.gain.linearRampToValueAtTime(0, at + seconds);
    s.src.stop(at + seconds + 0.01);
  };
  const begin = (ctx: AudioContext, out: AudioNode, part: ClaimPart, seconds: number): void => {
    const buffer = sampler.buffer(part.file);
    if (!buffer) return; // (it is fetched still: heard from where the scene is by then)
    const last = now;
    const at = ctx.currentTime;
    const into = Math.max(0, seconds - part.from);
    const rises = last ? (last.part === part ? CLAIM_JOINS.mends : CLAIM_JOINS.over) : into > 0.1 ? CLAIM_JOINS.mends : into > 0.004 ? CLAIM_JOINS.starts : 0;
    const src = ctx.createBufferSource();
    const level = ctx.createGain();
    src.buffer = buffer;
    level.gain.setValueAtTime(rises ? 0 : part.gain, at);
    if (rises) level.gain.linearRampToValueAtTime(part.gain, at + rises);
    src.connect(level).connect(out);
    src.onended = () => level.disconnect();
    src.start(at, into);
    if (last) end(last, rises, at);
    cut = Infinity;
    now = { part, src, level, scene: part.from + into, began: at };
  };
  const quiet = (seconds: number): void => {
    if (now && e.ctx && e.ctx.currentTime < cut) end(now, seconds, e.ctx.currentTime); // (what was cut off is not touched again)
    now = null;
  };

  return {
    get under() {
      return under;
    },
    fetch: () => void sampler.load(files),
    forget: () => sampler.forget(files),
    at(seconds) {
      const { ctx, deep } = e;
      const moved = seconds !== clock;
      const again = seconds < clock;
      clock = seconds;
      if (gone && !again) return;
      gone = false;
      if (!ctx || !deep) return;
      sink(underAt(seconds));
      const t = ctx.currentTime;
      if (moved) stood = t;
      if (t - stood > CLAIM_GOES.stands) return quiet(CLAIM_GOES.stands); // (paused: it goes on from there when the clock does)
      const part = partAt(seconds);
      if (!part) return quiet(seconds >= LAST_STAR ? CLAIM_GOES.away : CLAIM_GOES.stops);
      const off = now?.part === part ? seconds - (now.scene + t - now.began) : 0;
      if (now?.part !== part || Math.abs(off) > (part.to === STOPS ? CLAIM_JOINS.close : CLAIM_JOINS.adrift)) begin(ctx, deep.node, part, seconds);
      if (now && part.to === STOPS && STOPS - seconds < BEFORE) {
        cut = t + STOPS - seconds;
        end(now, CLAIM_GOES.stops, Math.max(t, cut - CLAIM_GOES.stops));
      }
    },
    away() {
      gone = true;
      quiet(CLAIM_GOES.away);
      sink(0);
    },
    sing(name, heard = {}) {
      const { file, gain, loops, lasts } = CLAIM_PIECES[name];
      let letGo: (seconds: number) => void = NOTHING;
      let wanted = true;
      const play = (): void => {
        const { ctx, deep } = e;
        const buffer = sampler.buffer(file);
        const out = name === 'page' ? e.speech : deep?.node;
        if (!wanted || !ctx || !out || !buffer) return;
        const src = ctx.createBufferSource();
        const level = ctx.createGain();
        const side = ctx.createStereoPanner();
        src.buffer = buffer;
        if (loops) Object.assign(src, { loop: true, loopStart: 0, loopEnd: Math.min(lasts, buffer.duration) });
        side.pan.value = Math.max(-1, Math.min(1, heard.pan ?? 0));
        level.gain.value = gain * (heard.gain ?? 1);
        let from: AudioNode = src;
        if (heard.lowpass && heard.lowpass < 18000) {
          const dull = ctx.createBiquadFilter();
          dull.type = 'lowpass';
          dull.frequency.value = heard.lowpass;
          from = src.connect(dull);
        }
        from.connect(level).connect(side);
        const room = name === 'page' ? roomBetween(ctx, side, out) : []; // (the narrator is heard in the chamber of the opening)
        if (!room.length) side.connect(out);
        src.onended = () => {
          side.disconnect();
          setTimeout(() => room.forEach((n) => n.disconnect()), (CHAMBER.decay + CHAMBER.predelay) * 1000);
          if (!loops) sampler.forget([file]);
        };
        src.start(ctx.currentTime);
        letGo = (seconds) => {
          const t = ctx.currentTime;
          level.gain.setValueAtTime(level.gain.value, t);
          level.gain.linearRampToValueAtTime(0, t + seconds);
          src.stop(t + seconds + 0.01);
        };
      };
      if (sampler.buffer(file)) play();
      else void sampler.load([file]).then(play);
      return (seconds = 0.4) => {
        wanted = false;
        letGo(seconds);
        letGo = NOTHING;
      };
    },
  };
}
