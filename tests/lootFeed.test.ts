/** The HUD's list of what was picked up from the slain (src/ui/lootFeed.ts), its rules without its page. */
import { describe, expect, it } from 'vitest';
import { LOOT_IDS } from '../src/data/foeLoot';
import { LOOT_FEED } from '../src/data/foeLootTuning';
import { joinCompanion } from '../src/systems/coop';
import { createWorldGame } from '../src/systems/game';
import { addLine, LOOT_SIGN, lineAlpha, lineTail, type FeedLine } from '../src/ui/lootFeed';
import { SIGNS } from '../src/ui/signs';

const took = (id: FeedLine['id'], n = 1, worth = 0): Omit<FeedLine, 'at'> => ({ id, refused: false, n, worth });

describe('the list of what was picked up', () => {
  it('adds one more of what is still up to its line, and brings that line down beside the counts', () => {
    const lines: FeedLine[] = [];
    addLine(lines, took('rounds', 2), 0);
    addLine(lines, took('oil'), 100);
    addLine(lines, took('rounds', 3), 900);
    expect(lines.map((l) => [l.id, l.n, l.at])).toEqual([['oil', 1, 100], ['rounds', 5, 900]]);
  });

  it('keeps what was refused apart from what was taken', () => {
    const lines: FeedLine[] = [];
    addLine(lines, took('oil'), 0);
    addLine(lines, { ...took('oil', 0), refused: true }, 10);
    expect(lines).toHaveLength(2);
  });

  it('never holds more lines than it has room for: the oldest goes', () => {
    const lines: FeedLine[] = [];
    LOOT_IDS.forEach((id, i) => addLine(lines, took(id), i));
    expect(lines).toHaveLength(LOOT_FEED.most);
    expect(lines.at(-1)!.id).toBe(LOOT_IDS.at(-1));
  });

  it('holds a line, then fades it', () => {
    expect(lineAlpha(0)).toBe(1);
    expect(lineAlpha(LOOT_FEED.hold)).toBe(1);
    expect(lineAlpha(LOOT_FEED.hold + LOOT_FEED.fade / 2)).toBeCloseTo(0.5);
    expect(lineAlpha(LOOT_FEED.hold + LOOT_FEED.fade)).toBe(0);
  });

  it('says what the pockets hold, or what it was worth, or that there was no room', () => {
    const g = createWorldGame();
    g.player.oil = 2;
    g.player.stones = 7;
    const line = (l: Partial<FeedLine> & { id: FeedLine['id'] }): string => lineTail(g, { refused: false, n: 1, worth: 0, at: 0, ...l });
    expect(line({ id: 'oil' })).toMatch(/^2 of \d+$/);
    expect(line({ id: 'star_stone' })).toBe('7 carried');
    expect(line({ id: 'gold', worth: 1240 })).toMatch(/^\+1.?240 Echoes$/);
    expect(line({ id: 'leaf', n: 2 })).toBe('+2 Insight');
    expect(line({ id: 'laudanum', refused: true })).toBe('no room for more');
  });

  it('keeps what went into the companion\'s pocket on a line of its own, with the companion\'s count', () => {
    const lines: FeedLine[] = [];
    addLine(lines, took('reagent'), 0);
    addLine(lines, { ...took('reagent'), theirs: true }, 10);
    addLine(lines, { ...took('reagent'), theirs: true }, 20);
    expect(lines.map((l) => [!!l.theirs, l.n])).toEqual([[false, 1], [true, 2]]);
    const g = createWorldGame();
    joinCompanion(g);
    const { host, seat } = g.coop!;
    host.reagent = 1;
    seat.reagent = seat.reagentMax; // the last there was room for: it is still theirs that is counted
    expect(lineTail(g, lines[0])).toBe(`1 of ${host.reagentMax}`);
    expect(lineTail(g, lines[1])).toBe(`${seat.reagentMax} of ${seat.reagentMax}`);
  });

  it('has a mark for everything', () => {
    for (const id of LOOT_IDS) expect(SIGNS[LOOT_SIGN[id]], id).toBeTruthy();
  });
});
