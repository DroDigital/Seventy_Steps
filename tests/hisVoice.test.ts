// What is heard of the voice: nothing at the first two stages, one's own breath held from the third on, and the tall man's voice at the third and the
// fifth, where there is a recording. Nothing ever begins with a line but his own words, and a blow cuts them off.
import { describe, expect, it, vi } from 'vitest';
import { NEAR } from '../src/data/influenceTuning';
import { nearLines, saidNear } from '../src/data/speechNear';
import { wordsOf } from '../src/data/speech';
import { WHISPERS } from '../src/data/whispers';
import { HELD_BREATH } from '../src/render/heldBreath';
import { createHisVoice } from '../src/render/audio/hisVoice';
import { createWorldGame } from '../src/systems/game';

const made = () => {
  const g = createWorldGame({ seed: 1 });
  const speech = { say: vi.fn(), ahead: vi.fn(), stop: vi.fn(), speaking: false };
  const duck = vi.fn();
  const his = createHisVoice(g, { duck }, speech);
  return { g, speech, duck, his };
};

describe('the lines that are said aloud', () => {
  it('are those of the third and the fifth stage that stand on the screen, in their own words', () => {
    const should = WHISPERS.filter((w) => (w.stage === 3 || w.stage === 5) && w.band === 'low').map((w) => w.id);
    expect(nearLines().map((l) => l.id)).toEqual(should);
    for (const l of nearLines()) expect(wordsOf(l.say), l.id).toBe(wordsOf(WHISPERS.find((w) => w.id === l.id)!.say));
  });
});

describe('what is heard with a line', () => {
  it('is nothing whatever at the first and the second stage', () => {
    const { g, speech, duck, his } = made();
    for (const id of ['tired', 'shadow']) g.events.emit('HisLine', { id });
    for (let t = 0; t < 4; t += 0.05) his.update(t);
    expect(duck).not.toHaveBeenCalled();
    expect(speech.say).not.toHaveBeenCalled();
    expect(HELD_BREATH.k).toBe(0);
  });

  it('is a breath held for a second from the third on, and it is let go; at the fourth nobody speaks', () => {
    const { g, speech, duck, his } = made();
    his.update(10);
    g.events.emit('HisLine', { id: 'we_might_walk' });
    expect(duck).toHaveBeenCalledTimes(1);
    for (let t = 10; t < 10 + NEAR.breath - 0.1; t += 0.05) his.update(t);
    expect(HELD_BREATH.k).toBe(1);
    for (let t = 11.1; t < 14; t += 0.05) his.update(t);
    expect(HELD_BREATH.k).toBe(0);
    expect(speech.say).not.toHaveBeenCalled();
  });

  it('is his voice a moment later, with the world let down for as long as it lasts, and a blow cuts it off', () => {
    const { g, speech, duck, his } = made();
    his.update(10);
    g.events.emit('Whispered', { id: 'good_evening', text: 'Good evening. No, do not get up.', where: 'low' });
    expect(speech.ahead).toHaveBeenCalledTimes(1);
    g.events.emit('HisLine', { id: 'good_evening' });
    his.update(10.3);
    expect(speech.say).not.toHaveBeenCalled();
    for (let t = 10.3; t < 11; t += 0.05) his.update(t);
    expect(speech.say).toHaveBeenCalledTimes(1);
    speech.say.mock.calls[0]![2](2.5);
    expect(duck).toHaveBeenLastCalledWith(NEAR.under, expect.objectContaining({ hold: 2.5 + NEAR.after }));
    speech.speaking = true;
    his.update(11.2);
    g.mind.fought = g.frame + 1;
    his.update(11.25);
    expect(speech.stop).toHaveBeenCalledTimes(1);
  });

  it('is nothing of his over somebody who is speaking', () => {
    const { g, speech, duck } = made();
    speech.speaking = true;
    g.events.emit('HisLine', { id: 'good_evening' });
    expect(duck).not.toHaveBeenCalled();
    expect(saidNear('good_evening')).toBe(true);
  });
});
