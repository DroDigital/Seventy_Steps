import { describe, expect, it } from 'vitest';
import { ENDING_IDS, ENDINGS } from '../src/data/endings';
import { GUIDE_YIELDED } from '../src/data/outsideKeys';
import { QUESTS } from '../src/data/quests';
import { SHUT_INS } from '../src/data/shutIns';
import type { Game } from '../src/systems/components';
import { COURT_SIGN, courtOpen, endGame, parted } from '../src/systems/endings';
import { createWorldGame } from '../src/systems/game';
import { setStage } from '../src/systems/outsideLever';
import { courtEndings } from '../src/systems/roads';
import { applySave, parseSave, snapshot } from '../src/systems/save';
import { signPlace } from '../src/systems/checkpoints';
import { readNames } from '../src/systems/steps';
import { record } from './worldHelpers';

/** All that the way which wakes wants: Dr. Willett's favour and six more, the seven voices and the words (systems/roads.ts). */
const ready = (g: Game): void => {
  for (const id of ['curwen', ...SHUT_INS.slice(0, 6).map((s) => s.quest)]) g.overworld!.quests.set(id, QUESTS[id]!.stages.length);
};

describe('the three endings (spec §5)', () => {
  it('are wake and seal the Gate, pass through with ’Umr at-Tawil, and become Nyarlathotep’s herald', () => {
    expect([...ENDING_IDS]).toEqual(['seal', 'silver_key', 'herald']);
    for (const id of ENDING_IDS) {
      expect(ENDINGS[id].title.trim()).not.toBe('');
      expect(ENDINGS[id].lines.length).toBeGreaterThan(0);
    }
  });

  // (2026-12-28, the author: "with the right decisions and quests, so the player can't just simply choose an ending like it currently is". Both stood there for whoever put Azathoth down.)
  it("the Court's Elder Sign has the Gate's sealing or the herald's kneeling once Azathoth slumbers, for whoever has come to it by its own road, and never both", () => {
    const g = createWorldGame();
    expect(signPlace(COURT_SIGN)).toBeDefined();
    expect(courtOpen(g)).toBe(false);
    ready(g);
    expect(courtEndings(g, COURT_SIGN)).toEqual([]);
    g.overworld!.slain.add('boss:azathoth');
    expect(courtEndings(g, COURT_SIGN)).toEqual(['seal']);
    expect(courtEndings(g, 'hub_quad')).toEqual([]);
    const bare = createWorldGame();
    bare.overworld!.slain.add('boss:azathoth');
    expect([courtOpen(bare), courtEndings(bare, COURT_SIGN)]).toEqual([true, []]);
    const his = createWorldGame();
    his.overworld!.slain.add('boss:azathoth');
    setStage(his, 5);
    expect(courtEndings(his, COURT_SIGN)).toEqual(['herald']);
    ready(his);
    expect(courtEndings(his, COURT_SIGN), 'the key will not turn in his hand, and he would hear the names first').toEqual([]);
    readNames(his);
    expect(courtEndings(his, COURT_SIGN)).toEqual(['herald']);
  });

  it('an ending is announced and remembered, through a save', () => {
    const g = createWorldGame();
    const told = record(g, 'Ending');
    endGame(g, 'herald');
    expect(told).toEqual([{ id: 'herald' }]);
    expect(g.overworld!.ending).toBe('herald');
    const loaded = createWorldGame();
    applySave(loaded, parseSave(JSON.stringify(snapshot(g)))!);
    expect(loaded.overworld!.ending).toBe('herald');
    expect(parseSave(JSON.stringify({ ...snapshot(g), ending: 'dreamless' }))!.ending).toBeUndefined(); // an ending the game does not have is not kept (2026-12-08: it no longer voids the run)
  });

  it('the dream ends once: the Court offers nothing after an ending, and a second choice tells nothing more (round 55)', () => {
    const g = createWorldGame();
    g.overworld!.slain.add('boss:azathoth');
    ready(g);
    const told = record(g, 'Ending');
    expect(courtEndings(g, COURT_SIGN)).toEqual(['seal']);
    endGame(g, 'seal');
    expect(courtEndings(g, COURT_SIGN)).toEqual([]);
    endGame(g, 'herald'); // (a stale menu, or any other way to a second)
    endGame(g, 'silver_key');
    expect(told).toEqual([{ id: 'seal' }]);
    expect(g.overworld!.ending).toBe('seal');
  });

  it('the Guide is parted from by going through the Gate with him, by his yielding and by his fall, and a save keeps it so (2026-12-29: until then by the Gate alone)', () => {
    const g = createWorldGame();
    expect(parted(g, 'umr_at_tawil')).toBe(false);
    endGame(g, 'silver_key');
    expect(parted(g, 'umr_at_tawil')).toBe(true);
    expect(parted(g, 'yog_sothoth')).toBe(false);
    expect(parted(g, undefined)).toBe(false);
    const loaded = createWorldGame();
    applySave(loaded, parseSave(JSON.stringify(snapshot(g)))!);
    expect(parted(loaded, 'umr_at_tawil')).toBe(true);
    const [yielded, fallen] = [createWorldGame(), createWorldGame()];
    yielded.overworld!.told.add(GUIDE_YIELDED);
    fallen.overworld!.slain.add('boss:umr_at_tawil');
    for (const w of [yielded, fallen]) expect([parted(w, 'umr_at_tawil'), parted(w, 'yog_sothoth')]).toEqual([true, false]);
    const sealed = createWorldGame();
    endGame(sealed, 'seal');
    expect(parted(sealed, 'umr_at_tawil')).toBe(false);
  });
});
