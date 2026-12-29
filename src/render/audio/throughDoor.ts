/**
 * A voice through a door (2026-12-28; docs/SIDE_QUESTS.md): those shut in are heard from the other side of an inch of old wood, and never otherwise. A
 * door lets the low of a voice by and holds back its edge, but whoever knocks has to have every word: so the highs are let down on a shelf, not
 * cut away, the boxy middle a small hall gives is brought out a little, and what is lost of the whole is given back. Nothing is a file.
 */

export const THROUGH = {
  hp: 130, // Hz below which the wood does not pass the chest of a voice either
  hollow: [420, 3.5], // Hz and dB: the hall behind it
  shelf: [1500, -11], // Hz and dB: the edge the wood holds back
  top: 5200, // Hz past which nothing is left
  makeup: 1.3, // of level, for what is lost
} as const;

/** Builds the door between `from` and `to`; returns every node made, to be let go after the voice. */
export function throughDoor(ctx: BaseAudioContext, from: AudioNode, to: AudioNode): AudioNode[] {
  const filter = (type: BiquadFilterType, hz: number, gain = 0, q = 0.7): BiquadFilterNode => {
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = hz;
    f.gain.value = gain;
    f.Q.value = q;
    return f;
  };
  const chain = [filter('highpass', THROUGH.hp), filter('peaking', THROUGH.hollow[0], THROUGH.hollow[1], 0.8), filter('highshelf', THROUGH.shelf[0], THROUGH.shelf[1]), filter('lowpass', THROUGH.top, 0, 0.5)];
  const level = ctx.createGain();
  level.gain.value = THROUGH.makeup;
  [...chain, level].reduce<AudioNode>((a, b) => a.connect(b), from);
  level.connect(to);
  return [...chain, level];
}
