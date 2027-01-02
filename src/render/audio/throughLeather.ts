/**
 * A voice out of a closed leather case (2027-01-02; docs/those_who_wait/clapham_lee.md §3): the Major's head is in it, and it is at the end of somebody's arm. Very near, and boxed: what he
 * says comes back to him from six walls a hand's breadth off, which is a comb of a few tenths of a millisecond to a millisecond and no room at all; the leather holds back the edge, and
 * less of it than an inch of oak does (throughDoor.ts), for whoever listens has to have every word. Recorded dry; nothing here is a file.
 */

import { CASE_VOICE } from '../caseVoice';

export const LEATHER = {
  hp: 150, // Hz under which so small a box does not sound
  box: [[540, 5, 1.5], [1120, 2.5, 2]], // Hz, dB and how narrow: what it gives back, along it and across it
  walls: [[0.00083, 0.3], [0.00131, -0.22]], // seconds and share: to the lid and back; to the far side and back
  shelf: [2300, -8], // Hz and dB: the edge the leather holds back
  top: 6800, // Hz past which nothing is left
  makeup: 0.7, // of level, for what the walls and the box add: as loud as it was recorded (measured on six of his lines: 3.5 dB more without)...
  hand: 1.12, // ...and when it is in the investigator's own hand
} as const;

/** Builds the case between `from` and `to`; returns every node made, to be let go after the voice. The last is where it is heard from (caseVoice.ts keeps it there). */
export function throughLeather(ctx: BaseAudioContext, from: AudioNode, to: AudioNode): AudioNode[] {
  const filter = (type: BiquadFilterType, hz: number, gain = 0, q = 0.7): BiquadFilterNode => {
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = hz;
    f.gain.value = gain;
    f.Q.value = q;
    return f;
  };
  const inside = filter('highpass', LEATHER.hp);
  from.connect(inside);
  const chain = [...LEATHER.box.map(([hz, db, q]) => filter('peaking', hz, db, q)), filter('highshelf', LEATHER.shelf[0], LEATHER.shelf[1]), filter('lowpass', LEATHER.top, 0, 0.5)];
  const level = ctx.createGain();
  level.gain.value = LEATHER.makeup * (CASE_VOICE.carried ? LEATHER.hand : 1);
  const where = ctx.createStereoPanner();
  const all = [...chain, level, where];
  all.reduce<AudioNode>((a, b) => a.connect(b), inside);
  const walls = LEATHER.walls.flatMap(([seconds, share]) => {
    const [late, back] = [ctx.createDelay(0.01), ctx.createGain()];
    late.delayTime.value = seconds;
    back.gain.value = share;
    inside.connect(late).connect(back).connect(chain[0]!);
    return [late, back];
  });
  where.connect(to);
  CASE_VOICE.pan = where.pan;
  return [inside, ...walls, ...all];
}
