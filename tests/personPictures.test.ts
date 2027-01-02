/**
 * The journal's pictures of people (2027-01-02): each body is fetched as one comes near it, and a picture is kept once it has been made. Whoever
 * opened the journal before a body had come saw its owner as the boxes that stand in for it until the game was closed.
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';

const here = new Set<string>();
vi.mock('../src/render/figureModels', async (real) => ({ ...(await real<object>()), bodyReady: (id: string) => here.has(id) }));

import { SHUT_INS } from '../src/data/shutIns';
import { personReady, whenPerson } from '../src/render/showpieces';

describe('somebody whose body is still on its way', () => {
  beforeEach(() => {
    here.clear();
    vi.useFakeTimers();
  });

  it('is pictured only once it is there', () => {
    const shown = vi.fn();
    expect(personReady('alice')).toBe(false);
    whenPerson('alice', () => true, shown);
    vi.advanceTimersByTime(5000);
    expect(shown).not.toHaveBeenCalled();
    here.add('alice');
    vi.advanceTimersByTime(500);
    expect(shown).toHaveBeenCalledTimes(1);
  });

  it('is not waited for by a page that has been turned', () => {
    const shown = vi.fn();
    whenPerson('alice', () => false, shown);
    vi.advanceTimersByTime(500);
    here.add('alice');
    vi.advanceTimersByTime(500);
    expect(shown).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('is not waited for where a door is shown in their stead', () => {
    for (const s of SHUT_INS) expect(personReady(s.id), s.id).toBe(true);
  });
});
