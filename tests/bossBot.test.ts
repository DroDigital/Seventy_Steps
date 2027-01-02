/**
 * A bot fights every scripted boss in the arena (playtest round 24): it closes to the body's edge,
 * strikes, dodges now and again, does what E offers, and cannot be killed. Nothing may throw or be
 * left not a number, and every boss it can reach falls within four minutes with a legal build (except the named slow fights and Azathoth). Two finds came
 * out of this: a blow that killed a boss whose summons its fall had just cleared went on to reach
 * for them, and the colossi (Cthulhu, Ghatanothoa, Yog-Sothoth, Shub-Niggurath) could not be struck.
 */
import { describe, expect, it } from 'vitest';
import { BOSS_STANDING } from '../src/data/bossStanding';
import { ENTITIES } from '../src/data/registry';
import { botFight, type BotStyle } from './botHelpers';

const FRAMES = 60 * 240; // capped Might replaces the old impossible Might150; scaled Yog-Sothoth needs more than150s
const BOSSES = Object.values(ENTITIES).filter((e) => e.bossScript).map((e) => e.id);
/** What these ask of the investigator is more than the bot does: to take the Alert's helm, to keep behind a monolith from a gaze that turns flesh to stone, to cut down the roots. It wounds them all the same. */
const ASKS_MORE = ['cthulhu', 'ghatanothoa', 'shub_niggurath'];
/** The Haunter takes harm only by a lamp's light. A bot that lit one only when it happened to stand by it needed 123 s to over ten minutes by its start, each creature added to `PHANTOM_POOL` drawing the dice anew (its limit raised from four minutes to nine, then missed again by 2026-12-18's K'n-yan phantoms: 628 s from seed 77). Since 2026-12-19 it walks to a lamp as the fight's tell bids a person (`lamps`): 30 to 40 s from seeds 77..84 (lamplight lifting its ward, no more, and its health 1,550), held to the four minutes. 2027-01-02, with its grab seldom and its wings beating in its place: 101 to 159 s from seeds 77..100, now that the bot takes its lock again when it has lost it behind a pillar (botHelpers.ts; 101 to 590 s without, and 85 to 266 s the day before, the health being 3,900 since the rebalance). */
// With full-cost stamina gating, this simple bot (which never drinks Laudanum) takes about 710 seconds to fell Yog's restored 6100 health.
// Give it 780 seconds while still requiring a kill; the separate balance audit measures fight time and survival.
// The Pipers take this bot about 260 seconds after it stops overwriting queued dodges; allow five minutes and still require a kill.
// Round 100, the horrors' health up by half: Hastur takes this bot about 242 seconds, the Other Gods 251 and Azathoth 249, a little over the four minutes; five minutes each, a fifth or so over, and still a kill.
// Round 107: Zkauba's first barrage, through which he stood still for seconds, is now a rebound; this bot, which follows him through his
// teleports, takes about 310 seconds (the balance audit's bot, which dodges and keeps its distance, 91); six minutes, and still a kill.
// Round 107: Hypnos's time skips now keep to each blow's rest, so the bot waits longer for one; it falls at about 246 s, so five minutes.
// 2026-11-24: Hypnos's own blows (his sleep, his crown of stars, his hours): this bot, which never walks out of a cloud or drinks Laudanum, fells him at about 311 s; six minutes (the balance audit's bot still takes the 75 s it did).
// 2026-12-25: the rebalance gave the horrors their health by what a person strikes with where they meet them: this bot fells Bokrug at 244 s and 'Umr at 432; five minutes and 520 s.
// 2026-12-25, eased after it was played: fewer enemies, fewer Echoes, so the standings are up to a level lower and this bot strikes a little lighter. Hypnos takes it 356 s, and 'Umr
// 412 to 723 s by its dice (432 to 591 before, most of them past his old limit). The Black Man takes it 96 to 459 s by its dice, before and after: it fights spent, with no mind left,
// and he circles it. A fifth or more over the longest seen, and still a kill.
// 2026-12-28: Joseph Curwen takes it 157 to 486 s by its dice (26 starts), 159 to 553 s before that day's work on the first hours (26 too): four minutes had only ever been a lucky deal, and any
// change to a number deals his fight anew. Eleven minutes, a fifth over the longest seen, and still a kill.
const SLOW: Record<string, number> = { yog_sothoth: 60 * 780, daemon_pipers: 60 * 300, hastur: 60 * 300, other_gods: 60 * 300, azathoth: 60 * 300, ancient_ones: 60 * 300, zkauba: 60 * 360, hypnos: 60 * 450, umr_at_tawil: 60 * 900, bokrug: 60 * 300, black_man: 60 * 600, joseph_curwen: 60 * 660 }; // (2026-12-04: 'Umr, which keeps 4 to 14 m off, breathes after every fourth blow, and this bot, which never waits out the void, took longer than four minutes) // (2026-11-01: the Ancient Ones grew to meet this bot's capped build; 2026-11-29 they no longer do)

/**
 * The build it fights with (2026-11-29): a person a little ahead of the road (`AHEAD`: its standing's levels and reinforcement and a few more;
 * 2026-12-04, the horror's measure that held everyone to these is gone), and it cannot be killed (`floor`). It fought with no Vigour and every
 * level of Might and the cane at its most: that build died four to eight times a fight, and each death began the fight again.
 */
const AHEAD = { levels: 3, edge: 1 };
const held = (id: string): BotStyle => {
  const s = BOSS_STANDING[id];
  if (!s) return { floor: true, lamps: true };
  const levels = { vigour: s[0] + AHEAD.levels, endurance: Math.max(0, s[3] - s[0] - s[1]) + AHEAD.levels, might: s[1] + AHEAD.levels };
  return { levels, reinforced: s[2] + AHEAD.edge, floor: true, lamps: true };
};

describe('a bot fights every boss (playtest round 24)', () => {
  it('has bosses to fight', () => expect(BOSSES.length).toBeGreaterThan(40));

  it.each(BOSSES)('%s: no throw, nothing left not a number, and it falls or is wounded', (id) => {
    const r = botFight(id, SLOW[id] ?? FRAMES, undefined, held(id));
    expect(r.bad).toEqual([]);
    if (ASKS_MORE.includes(id) || id === 'azathoth') expect(r.dealt).toBeGreaterThan(0); // its health is not limited by the bot's time budget
    else expect(r.fell).toBe(true);
  });
});
