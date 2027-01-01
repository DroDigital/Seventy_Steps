import { describe, expect, it } from 'vitest';
import { REAGENT } from '../src/data/tuning';
import { createWorldGame } from '../src/systems/game';
import { talk } from '../src/systems/npcs';
import { give } from '../src/systems/questGifts';
import { NOTICE, createAside, createNoticeBoard, createNoticeClock, createQuestNews, noticeGone, noticeHold, noticeOpacity } from '../src/ui/noticeFade';

describe('round 58: a notice stands long enough to read, and fades slowly', () => {
  it('stands longer for longer words, within bounds', () => {
    const [short, gate, vast] = ['PARRY', 'THE DOOR IS SEALED · 1 OF 4 GREAT HORRORS HAVE FALLEN', 'X'.repeat(500)];
    expect(noticeHold(short)).toBeGreaterThanOrEqual(NOTICE.base);
    expect(noticeHold(gate)).toBeGreaterThan(noticeHold(short));
    expect(noticeHold(gate)).toBeGreaterThan(2000); // the gate's line was up for 1.1 s, then 4.5 s; it is read in about two and a quarter
    expect(noticeHold(gate) + NOTICE.fadeOut).toBeLessThan(3500); // and is gone in about three, half what it was
    expect(noticeHold(vast)).toBe(NOTICE.max);
  });

  it('comes in at once, stands in full, and goes out gradually (never in a single step)', () => {
    const hold = noticeHold('THE DOOR IS SEALED');
    expect(noticeOpacity(0, hold)).toBe(0);
    expect(noticeOpacity(NOTICE.fadeIn, hold)).toBe(1);
    expect(noticeOpacity(hold - 1, hold)).toBe(1);
    let last = 1;
    for (let age = hold; age <= hold + NOTICE.fadeOut; age += 50) {
      const o = noticeOpacity(age, hold);
      expect(o).toBeLessThanOrEqual(last + 1e-9);
      expect(last - o).toBeLessThan(0.1); // a slow fade: a tenth or less in fifty milliseconds
      last = o;
    }
    expect(noticeOpacity(hold + NOTICE.fadeOut, hold)).toBe(0);
    expect(noticeGone(hold + NOTICE.fadeOut - 1, hold)).toBe(false);
    expect(noticeGone(hold + NOTICE.fadeOut, hold)).toBe(true);
  });

  it('is not shown before it is put up', () => {
    expect(noticeOpacity(-5, 2000)).toBe(0);
    expect(noticeOpacity(NaN, 2000)).toBe(0);
  });
});

describe('round 58: the board that keeps the line in the middle of the screen', () => {
  const GATE = 'THE DOOR IS SEALED · 1 OF 4 GREAT HORRORS HAVE FALLEN';
  const rig = () => {
    const screen = { text: '' };
    const board = createNoticeBoard((t) => (screen.text = t));
    return { screen, board };
  };

  it('shows a notice at once, keeps the next waiting until the one up has stood in full, and then shows it', () => {
    const { screen, board } = rig();
    board.say(GATE, 0);
    expect(screen.text).toBe(GATE);
    board.say('PARRY', 500);
    expect(screen.text).toBe(GATE); // waits
    board.step(noticeHold(GATE) - 1);
    expect(screen.text).toBe(GATE);
    board.step(noticeHold(GATE));
    expect(screen.text).toBe('PARRY');
  });

  it('a notice said again while it is up stands afresh instead of twice', () => {
    const { screen, board } = rig();
    board.say('PARRY', 0);
    const hold = noticeHold('PARRY');
    board.say('PARRY', hold + 500); // in its fade
    expect(board.opacity(hold + 500)).toBe(1);
    board.step(hold * 3);
    expect(screen.text).toBe('PARRY');
    board.say('RIPOSTE', hold + 600);
    board.say('RIPOSTE', hold + 700);
    board.step(hold * 10);
    expect(screen.text).toBe('RIPOSTE'); // once
  });

  it('an answer to a press waits for nothing and takes the place of the last one, however fast they are pressed; what it found up comes again after it (2026-12-30)', () => {
    const { screen, board } = rig();
    board.say(GATE, 0);
    board.say('PETROL', 300, false, undefined, 'lantern');
    expect(screen.text).toBe('PETROL');
    expect(board.opacity(300)).toBe(0); // (it comes in as any does...)
    board.say('RIVER OIL', 380, false, undefined, 'lantern');
    expect([screen.text, board.opacity(380)]).toEqual(['RIVER OIL', 1]); // (...and gives way to the next with no fade between)
    board.say('THE HOOD', 460, false, undefined, 'lantern');
    board.step(460 + noticeHold('THE HOOD'));
    expect(screen.text).toBe(GATE);
    board.step(460 + noticeHold('THE HOOD') + noticeHold(GATE) + NOTICE.fadeOut * 2);
    expect(screen.text).toBe(GATE); // (and none of the answers that were passed over)
  });

  it('keeps at most NOTICE.queued waiting', () => {
    const { screen, board } = rig();
    board.say('A', 0);
    for (const t of ['B', 'C', 'D', 'E', 'F']) board.say(t, 10);
    const seen: string[] = [screen.text];
    for (let now = 10_000; now < 100_000; now += 10_000) {
      board.step(now);
      if (screen.text !== seen[seen.length - 1]) seen.push(screen.text);
    }
    expect(seen).toEqual(['A', 'B', 'C', 'D']);
    expect(NOTICE.queued).toBe(3);
  });

  it('what waits goes before what is said just as the one up has run out: a warning and its advice are not parted by a parry', () => {
    const { screen, board } = rig();
    const hold = noticeHold('ELDER SIGN FOUND');
    board.say('ELDER SIGN FOUND', 0);
    board.say('THIS GATE LEADS TO PNAKOTUS', 0);
    board.say('NEARER YOUR STRENGTH: ARKHAM', 0);
    board.say('PARRY', hold + 5); // before the frame that would have taken the next
    expect(screen.text).toBe('THIS GATE LEADS TO PNAKOTUS');
    const seen: string[] = [];
    for (let now = hold + 16; now < 20_000; now += 16) {
      board.step(now);
      if (screen.text !== seen[seen.length - 1]) seen.push(screen.text);
    }
    expect(seen).toEqual(['THIS GATE LEADS TO PNAKOTUS', 'NEARER YOUR STRENGTH: ARKHAM', 'PARRY']);
  });

  it('one that waits, or is up, and is then said as one that must be read, is one from then on', () => {
    for (const waits of [false, true]) {
      const { screen, board } = rig();
      if (waits) board.say('PARRY', 0);
      board.say('A STAR-STONE', 0);
      board.say('A STAR-STONE', 10, true);
      board.step(20, false); // a veil falls
      board.step(30_000, false);
      expect(screen.text).toBe(waits ? 'PARRY' : '');
      board.step(30_016, true);
      expect(screen.text).toBe('A STAR-STONE');
    }
  });

  it('a notice that must be read waits past the three, so the quest done and the next one begun are both shown at a horror\'s fall', () => {
    const { screen, board } = rig();
    const fall = ['A STAR-STONE', 'RELIC · THE RING · KEPT', 'SILVER ROUNDS · +6', 'ECHOES · +2,200'];
    for (const t of fall) board.say(t, 0);
    board.say('ELDER SIGN FOUND', 0); // a fifth of the lesser is dropped, as ever
    board.say('QUEST COMPLETE · WHAT THE WELL KEPT', 0, true);
    board.say('NEW QUEST · THE JADE HOUND', 0, true);
    board.say('NEW QUEST · THE JADE HOUND', 0, true); // (once)
    board.say('PARRY', 0); // nor do they make room for more of the lesser
    const seen: string[] = [screen.text];
    for (let now = 0; now < 60_000; now += 100) {
      board.step(now);
      if (screen.text !== seen[seen.length - 1]) seen.push(screen.text);
    }
    expect(seen).toEqual([...fall, 'QUEST COMPLETE · WHAT THE WELL KEPT', 'NEW QUEST · THE JADE HOUND']);
  });

  it('a notice that must be read is laid aside while a talk, a veil or a death has the screen, and stands its whole time after; the others are not kept for it', () => {
    const { screen, board } = rig();
    board.say('NEW QUEST · THE COLD ROOM', 0, true); // someone asks it, and in the same breath the talk opens over it
    expect(screen.text).toBe('NEW QUEST · THE COLD ROOM');
    board.step(16, false);
    expect(screen.text).toBe('');
    board.say('PARRY', 1000);
    expect(screen.text).toBe('PARRY'); // unread, as ever
    board.say('QUEST COMPLETE · THIRTY-TWO', 5000, true);
    for (let now = 5000; now < 20_000; now += 100) board.step(now, false);
    expect(screen.text).toBe('PARRY'); // long gone, and nothing has taken its place
    expect(board.opacity(20_000)).toBe(0);
    board.step(20_000, true);
    expect(screen.text).toBe('NEW QUEST · THE COLD ROOM');
    expect(board.opacity(20_000 + NOTICE.fadeIn)).toBe(1);
    board.clear(20_500); // struck down while it stands: at the waking it is still to be read, and the next after it
    expect(screen.text).toBe('');
    board.step(21_000, false);
    board.step(30_000, true);
    expect(screen.text).toBe('NEW QUEST · THE COLD ROOM');
    const read = 30_000 + noticeHold(screen.text);
    board.step(read, true);
    expect(screen.text).toBe('QUEST COMPLETE · THIRTY-TWO');
    board.step(read + 60_000, false);
    board.step(read + 60_100, true);
    expect(screen.text).toBe(''); // it has had its time, and does not come again
  });

  it('a death or a fall takes the notice that is up, and what waits, and it does not come back at the waking (Codex, PR 146)', () => {
    const { screen, board } = rig();
    board.say(GATE, 0);
    board.say('PARRY', 100);
    expect(board.opacity(1000)).toBe(1);
    board.clear(1000); // the fall begins at 1 s
    expect(screen.text).toBe('');
    expect(board.opacity(1000)).toBe(0);
    // the waking, after the dying: a notice's own hold (2.2 s) and fade would have run on
    for (const now of [2500, 3000, 4600, 5500, 60_000]) {
      board.step(now);
      expect(board.opacity(now), `at ${now}`).toBe(0);
      expect(screen.text).toBe('');
    }
    board.say(GATE, 70_000); // and the next notice shows as the first
    expect(screen.text).toBe(GATE);
    expect(board.opacity(70_000 + NOTICE.fadeIn)).toBe(1);
  });

  it('clearing an empty board does nothing, and a notice said just after a clear is shown', () => {
    const { screen, board } = rig();
    board.clear(0);
    expect(board.opacity(0)).toBe(0);
    board.say('PARRY', 0);
    board.clear(0);
    board.say('PARRY', 1);
    expect(screen.text).toBe('PARRY');
  });
});

describe("the notices' clock", () => {
  it('stands while a screen is open, so what is given in a talk is read after it, and what a fall left after the card of its relic', () => {
    const clock = createNoticeClock(5000);
    expect(clock.now).toBe(0);
    clock.set(5016, false);
    expect(clock.now).toBe(16);
    for (let page = 5032; page < 25_000; page += 16) clock.set(page, true); // twenty seconds of someone's words
    expect(clock.now).toBe(16);
    clock.set(25_016, false);
    expect(clock.now).toBeLessThan(50); // it goes on from where it stood
  });

  it('counts no more than a moment of the time a window was out of sight, but the whole of a slow frame', () => {
    const clock = createNoticeClock(0);
    clock.set(400, false);
    expect(clock.now).toBe(400);
    clock.set(90_000, false);
    expect(clock.now).toBe(400 + NOTICE.frame);
  });
});

describe('what a screen says behind itself', () => {
  it('is shown after it if it was the last thing done there, once, and is stale any later', () => {
    const aside = createAside();
    expect(aside.take(0)).toBeNull();
    aside.keep('THE CAVALRY SABRE IN HAND', 1000, { mark: 'hand' }); // a find's card says it and is put away in the same breath
    expect(aside.take(1016)).toEqual({ text: 'THE CAVALRY SABRE IN HAND', look: { mark: 'hand' } }); // (and its mark with it)
    expect(aside.take(1032)).toBeNull();
    aside.keep('PRESS AGAIN TO CLEAR 3 MARKERS', 5000); // the map, put away ten seconds later
    expect(aside.take(15_000)).toBeNull();
    expect(aside.take(15_016)).toBeNull();
  });
});

describe('what a favour gives', () => {
  it('is said as one that must be read, whichever of the things with no count of its own on the screen it is', () => {
    for (const gift of [{ vial: true }, { stones: 1 }, { stones: 2 }, { silver: 4 }] as const) {
      const g = createWorldGame();
      const said: { text: string; must?: boolean }[] = [];
      g.events.on('Notice', (n) => said.push({ ...n }));
      give(g, gift, 'a test');
      expect(said, JSON.stringify(gift)).toHaveLength(1);
      expect(said[0].must, JSON.stringify(gift)).toBe(true);
    }
    const g = createWorldGame();
    g.player.reagentMax = REAGENT.maxDoses; // a kit that holds no more: its worth is given, and said
    const [said, before]: [string[], number] = [[], g.player.echoes];
    g.events.on('Notice', (n) => said.push(n.text));
    give(g, { vial: true }, 'a test');
    expect(g.player.echoes - before).toBe(REAGENT.surplus);
    expect(said[0]).toContain(String(REAGENT.surplus));
  });
});

describe('what a change to a quest is said as', () => {
  it('says once that a favour asked at a door is new, though the word that asks it closes its first stage at once', () => {
    const g = createWorldGame();
    const news = createQuestNews();
    const said: string[] = [];
    let changes = 0;
    g.events.on('QuestChanged', (e) => {
      changes++;
      const word = news(e, g.frame);
      if (word) said.push(`${word} ${e.id}`);
    });
    talk(g, 'herrero');
    expect(changes).toBe(2);
    expect(said).toEqual(['New cold_room']);
  });

  it('says that it goes on when that comes later, as at a door the chain has led to, and when it is done', () => {
    const news = createQuestNews();
    expect(news({ id: 'thirty_two', stage: 0, done: false }, 100)).toBe('New');
    expect(news({ id: 'thirty_two', stage: 1, done: false }, 4000)).toBe('Updated');
    expect(news({ id: 'wests_six', stage: 0, done: false }, 4000)).toBe('New'); // two in one frame: each has its own
    expect(news({ id: 'thirty_two', stage: 2, done: false }, 4000)).toBe('Updated');
    expect(news({ id: 'thirty_two', stage: 4, done: true }, 9000)).toBe('Done');
  });
});
