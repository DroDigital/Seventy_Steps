/**
 * The room the one-shots are heard in (round 80). The engine's one-shots (and a share of its bed) are tapped into a send:
 * a low cut, a pre-delay, a short ROOM and a long HALL (two convolvers, their impulses made in code: audio/spaceImpulse.ts),
 * and a low-pass on the answer, which returns to the sanity shaper beside the dry sound, so the failing mind's distortion, the
 * near-death muffle, the limiter and the effects and ambience settings govern it with no setting of its own. Where the
 * investigator stands says how much goes to each and how dark it is (audio/spacePlan.ts); they glide over about a second, and
 * are told only of a change. The convolvers can be let go (`enable(false)`) on a machine that cannot spare them.
 *
 * 2026-12-28: a place may have a voice of its own (`voice`: an impulse made for its size and what it is built of,
 * render/audio/hallImpulse.ts). It is heard in place of both, at the level the two together had, and one place's crosses into the
 * next's on a second pair of convolvers, each let go once its tail is out: so one convolver works where two did.
 */

import { SPACE, SPACES, type SpaceRow } from '../../data/acoustics';
import { spaceImpulse } from './spaceImpulse';

export interface SpaceBus {
  /** Where what is to be heard in the room is sent, besides the one-shots and the bed's share. */
  readonly input: AudioNode;
  /** Plays `row` (its wet times `wet`), gliding there. Asked every look; the nodes are told only of a change. */
  set(row: SpaceRow, wet?: number): void;
  /** The place's own voice from now on (null: the two that every place shares). False while the last voice's tail still rings on the convolver it would take: ask again. */
  voice(impulse: AudioBuffer | null): boolean;
  /** Lets the convolvers go (false) or takes them up again (true). */
  enable(on: boolean): void;
  /** What was last asked, and whether the convolvers are in (for the debug hooks: `audio.space.state`). */
  readonly state: Readonly<SpaceRow & { on: boolean; wet: number; voiced: boolean }>;
}

/** One of the two convolvers a place's own voice is heard on. */
interface Own {
  feed: GainNode;
  conv: ConvolverNode;
  joined: boolean; // to the send
  sent: number;
  rings: number; // audio-clock seconds by which its tail is out
}

const closer = (a: number, b: number, tol: number): boolean => Math.abs(a - b) <= tol;

/** Builds the send from the engine's one-shots `sfx` and `bed` to `out` (the sanity shaper's input), standing in the open air unless told of `start` (an offline render begins in the room it renders), and with `voice` for its own if given. */
export function createSpaceBus(ctx: AudioContext, sfx: AudioNode, bed: AudioNode, out: AudioNode, start: SpaceRow = SPACES.open, voice: AudioBuffer | null = null): SpaceBus {
  const open = start;
  const sendSfx = ctx.createGain();
  sendSfx.gain.value = SPACE.sfx;
  const sendBed = ctx.createGain();
  sendBed.gain.value = open.bed;
  const input = ctx.createGain();
  const cut = ctx.createBiquadFilter();
  cut.type = 'highpass';
  cut.frequency.value = SPACE.hpHz;
  cut.Q.value = 0.5;
  const pre = ctx.createDelay(0.2);
  pre.delayTime.value = open.pre / 1000;
  const feeds = [ctx.createGain(), ctx.createGain()]; // [room, hall]
  feeds[0]!.gain.value = open.room;
  feeds[1]!.gain.value = open.hall;
  const convolvers = [ctx.createConvolver(), ctx.createConvolver()];
  convolvers.forEach((c, i) => {
    c.normalize = false; // (before the buffer: the impulse carries its own unit of energy)
    c.buffer = spaceImpulse(ctx, i === 0 ? 'room' : 'hall', i === 0 ? SPACE.room : SPACE.hall);
  });
  const dull = ctx.createBiquadFilter();
  dull.type = 'lowpass';
  dull.frequency.value = open.dark;
  dull.Q.value = 0.5;
  sfx.connect(sendSfx).connect(input);
  bed.connect(sendBed).connect(input);
  input.connect(cut).connect(pre);
  convolvers.forEach((c, i) => pre.connect(feeds[i]!).connect(c).connect(dull));
  dull.connect(out);

  let own: Own[] = []; // made when the first place with a voice is come to
  let now: Own | null = null; // the one heard
  const sent = { room: open.room, hall: open.hall, bed: open.bed, dark: open.dark, pre: open.pre }; // what the nodes were last told
  const state = { ...open, on: true, wet: 1, voiced: false };

  const together = (row: Pick<SpaceRow, 'room' | 'hall'>, wet: number): number => Math.hypot(row.room, row.hall) * wet;
  function tell(wet: number): void {
    const t = ctx.currentTime;
    const [room, hall] = now ? [0, 0] : [state.room * wet, state.hall * wet];
    if (!closer(room, sent.room, 0.002)) feeds[0]!.gain.setTargetAtTime((sent.room = room), t, SPACE.slide);
    if (!closer(hall, sent.hall, 0.002)) feeds[1]!.gain.setTargetAtTime((sent.hall = hall), t, SPACE.slide);
    for (const o of own) {
      const level = o === now ? together(state, wet) : 0;
      if (!closer(level, o.sent, 0.002)) o.feed.gain.setTargetAtTime((o.sent = level), t, SPACE.voiced.slide);
      if (o !== now && o.joined && t > o.rings) join(o, false); // (its tail is out: given nothing more, it idles)
    }
    const lead = (state.pre * (now ? SPACE.voiced.pre : 1)) / 1000;
    if (!closer(lead * 1000, sent.pre, 0.5)) pre.delayTime.setTargetAtTime((sent.pre = lead * 1000) / 1000, t, SPACE.preSlide);
  }
  function join(o: Own, on: boolean): void {
    try {
      if (on) pre.connect(o.feed);
      else pre.disconnect(o.feed);
      o.joined = on;
    } catch {
      /* a graph that will not be re-made stays as it is */
    }
  }
  const make = (): Own => {
    const feed = ctx.createGain();
    feed.gain.value = 0;
    const conv = ctx.createConvolver();
    conv.normalize = false;
    feed.connect(conv).connect(dull);
    return { feed, conv, joined: false, sent: 0, rings: -Infinity };
  };

  const bus: SpaceBus = {
    input,
    state,
    set(row, wet = 1) {
      const t = ctx.currentTime;
      Object.assign(state, row, { wet });
      state.echo = row.echo; // (a room with none leaves no echo of the last one)
      const send = row.bed * wet;
      if (!closer(send, sent.bed, 0.002)) sendBed.gain.setTargetAtTime((sent.bed = send), t, SPACE.slide);
      if (!closer(Math.log(row.dark), Math.log(sent.dark), 0.03)) dull.frequency.setTargetAtTime((sent.dark = Math.min(ctx.sampleRate * 0.45, Math.max(300, row.dark))), t, SPACE.slide);
      tell(wet);
    },
    voice(impulse) {
      if (impulse === (now?.conv.buffer ?? null)) return true;
      const t = ctx.currentTime;
      if (impulse && !own.length) own = [make(), make(), make()]; // (three: two thresholds crossed at once find the third idle while the others ring out)
      const next = impulse && own.find((o) => o !== now && (t > o.rings || o.conv.buffer === impulse));
      if (impulse && !next) return false;
      if (now) now.rings = t + SPACE.voiced.slide * 6 + (now.conv.buffer?.duration ?? 0);
      now = next || null;
      if (next) {
        if (next.conv.buffer !== impulse) next.conv.buffer = impulse;
        if (!next.joined) join(next, state.on);
      }
      state.voiced = !!now;
      tell(state.wet);
      return true;
    },
    enable(on) {
      if (on === state.on) return;
      state.on = on;
      try {
        if (on) {
          feeds.forEach((f) => pre.connect(f));
          if (now) join(now, true);
        } else {
          pre.disconnect(); // (the convolvers are given nothing, and idle once their tails are out)
          for (const o of own) o.joined = false;
        }
      } catch {
        /* a graph that will not be re-made stays as it is */
      }
    },
  };
  if (voice) {
    bus.voice(voice);
    const level = together(open, 1); // (it begins there: nothing glides)
    now!.feed.gain.value = now!.sent = level;
    feeds.forEach((f) => (f.gain.value = 0));
    [sent.room, sent.hall] = [0, 0];
  }
  return bus;
}
