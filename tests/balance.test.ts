/**
 * The balance table (playtest round 25, note 8: "no realistic balance bot"): a bot at the level a person
 * has when they reach each boss (balanceModel.ts: Echoes spent on the curve, star-stones set into the
 * sword-cane) fights it, attempting to roll from selected wind-ups, and cannot be killed. What it
 * reports is what this simulated fight cost: how long the boss took (at the bot's close-in pace), what it cost in health
 * against the health and Reagent a person has, and so how many lives' worth. `BALANCE_WRITE=1 npm run audit`
 * rewrites docs/BALANCE.md; the bounds hold the table to a fight worth having.
 */
import { writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ZONES } from '../src/data/bossTuning';
import { RECALIBRATED } from '../src/data/bossPunish';
import { getEntity } from '../src/data/registry';
import { BOSS_LEVEL_SCALING, ESCAPE, LEVELS, REAGENT, REINFORCE, SEA_BOSSES, SIM } from '../src/data/tuning';
import { botFight, type BotFight } from './botHelpers';
import { bossDamageScale } from '../src/systems/bossScaling';
import { levelsOf } from '../src/systems/levels';
import { healthAt, levelsWorth, mightAt, staminaAt } from '../src/systems/levelWorth';
import { dosesAt, KILLED, LOOSE, standings, type Standing } from './balanceModel';

const FRAMES = 60 * 60 * 10; // ten minutes
const FIGHT_TIMEOUT = 180_000; // ms one horror's fights may take (round 100: the default 30 s was already close on CI, Nyarlathotep's three starts 26 s, and the fights are half again as long: its nine starts at the cap passed it)
const SKILL = 0.55;
/** What the bot plays badly, and is let off: the gaze that turns flesh to stone (it is in sight of it for about half of a fight at best, so its seconds are scaled by the share in view), and the roots (which a person cuts down first, and so spends some seconds more). */
const WAIVED: Record<string, { waive: readonly ('petrify' | 'roots' | 'void')[]; scale: number; add: number }> = {
  ghatanothoa: { waive: ['petrify'], scale: 1 / 0.56, add: 0 },
  shub_niggurath: { waive: ['roots'], scale: 1, add: 40 },
  great_ones: { waive: ['void'], scale: 1, add: 0 }, // round 60: a person with insight keeps to the hidden platforms; the bot stood in the void, most of what those fights cost it
  umr_at_tawil: { waive: ['void'], scale: 1, add: 0 },
};
/** Where the bot starts, metres from the boss (round 60): a bot's path through a fight is chaos, a blow taken or slipped sending it another way, so each fight is the mean of three. */
const STARTS = [7, 10, 13];
const TOTAL = standings().length; // the horrors there are, for the Reagent carried

interface Row extends Standing, Pick<BotFight, 'health' | 'dealt' | 'taken' | 'fell' | 'deaths'> {
  seconds: number;
  doses: number; // the Reagent a person carries there (balanceModel.ts `dosesAt`)
  pressure: number; // damage taken, in lives: its health and the Reagent a person carries
}

/**
 * Absolute bounds, with explicit exceptions for fights whose measured pressure exceeds their tier. 2026-11-29 (asked: "challenging
 * without becoming excessively frustrating, as human performance typically falls short of the bot's capabilities"): the bot slips 55%
 * of the blows it reads at once and cannot die, so a person new to a fight pays more than it does; the ceilings are read for them.
 */
const BOUNDS = { seconds: [6, 450], lives: 1.5, colossusLives: 2, godLives: 1.35 } as const;
/** Each tier has a band so a fight is held to its kind as well as the absolute limits. */
const GREAT = new Set('mother_hydra father_dagon shub_niggurath bokrug nug rhan_tegoth yeb great_ones yig tsathoggua nyarlathotep hastur ghatanothoa cthulhu umr_at_tawil yog_sothoth azathoth'.split(' '));
// The stamina-aware bot keeps a roll in reserve and attacks less often; retain the pressure floors and cap the longer fights.
const BANDS = { named: { seconds: [14, 90], lives: [0.15, 0.8] }, god: { seconds: [35, 170], lives: [0.4, 1] } } as const; // (2026-11-29: [0.2, 1.2] and [0.45, 1.5]; then every horror calibrated to one band rising by when it is met, about 0.3 lives for the first to 0.75 for the last, and the bands drawn about it with room for the bot's chaos)
/**
 * Fights outside those tiers have fixed named bounds, including 'Umr's lower pressure with the bot avoiding the void.
 * They are limits on measured bot outcomes, not a promise that a person can finish within one inventory of healing.
 */
const WIDER: Partial<Record<string, { seconds?: readonly [number, number]; lives?: readonly [number, number] }>> = {
  brown_jenkin: { seconds: [14, 120] },
  colossus_pyramids: { seconds: [14, 110] },
  daemon_pipers: { seconds: [14, 145] },
  zkauba: { seconds: [14, 130] },
  hypnos: { seconds: [14, 120] },
  wilbur_whateley: { seconds: [14, 120] }, // (2026-12-14: since #410 a horror's press no longer shoves the investigator out through the arena's edge, movement.ts; the bot is held at the wall and its fight took 93 to 104 seconds, not under 90) // (2026-11-29: the mercy after a landed blow gives the bot fewer openings after a blow, and it took 107 seconds, not 73)
  // These are members of one encounter. seaBosses.test.ts bounds the combined fight;
  // the solo rows retain god-duration and upper-pressure limits with a member's floor.
  mother_hydra: { lives: [0.15, 1] }, // (2026-11-29: [0.2, 1.5]; together they cost the bot 1.6 lives, now 0.55)
  father_dagon: { lives: [0.15, 1] },
  ghatanothoa: { seconds: [35, 330] }, // (2026-11-28: a failing mind no longer hits harder, so the great fights, spent Uneasy and Fractured, run longer; asked to accept it)
  nyarlathotep: { seconds: [35, 430], lives: [0.4, 1.1] }, // (2026-11-29: up to 3 lives, and 2.03 measured)
  shub_niggurath: { seconds: [35, 250], lives: [0.4, 1.1] }, // (2026-11-28: likewise) (2026-11-29: up to 2 lives, and 1.7 measured)
  hastur: { seconds: [35, 240] }, // (2026-11-28: likewise)
  other_gods: { seconds: [14, 120] }, // (2026-11-28: likewise)
  ancient_ones: { seconds: [14, 120] }, // (2026-11-28: likewise)
  yog_sothoth: { seconds: [35, 400], lives: [0.4, 1.1] }, // (2026-11-29: up to 2.5)
  umr_at_tawil: { seconds: [35, 220], lives: [0.3, 1] }, // (2026-12-24, Phase 19c: struck where his cloth and his sphere are; 161 seconds over thirty-six fights, but his second phase alone lasts 24 to 105 by the draw, and these three take 206)
  colour_out_of_space: { seconds: [14, 135], lives: [0.15, 1] }, // its 30 health a second of healing makes this fight harder (2026-11-29: up to 1.5; its heaviest blow is at the 11% floor, so its damage stays)
};
const bandOf = (id: string, tier: 'named' | 'god') => ({ ...BANDS[tier], ...WIDER[id] });
/** Whether `x` is below the least or past the most a bound allows, as loosely as they are held until the rebalance (balanceModel.ts `LOOSE`). */
const under = (x: number, least: number): boolean => x < least / LOOSE;
const over = (x: number, most: number): boolean => x > most * LOOSE;
/**
 * (2026-12-05, the author: "no boss should be so easy, it's a soulslike after all") The least a horror recalibrated under the soulslike's
 * contract (data/bossPunish.ts `RECALIBRATED`) may cost at its standing, rising by when it is met: 0.35 lives for the first, 0.55 for the
 * last. The others keep their tier's floor until they are modelled and recalibrated.
 */
const FLOOR = { first: 0.35, last: 0.55 } as const;
const floorAt = (rank: number): number => FLOOR.first + ((FLOOR.last - FLOOR.first) * rank) / (TOTAL - 1);
const leastOf = (id: string, rank: number, band: { lives: readonly [number, number] }): number => (RECALIBRATED.has(id) ? Math.max(band.lives[0], floorAt(rank)) : band.lives[0]);
/**
 * The same fights again at the cap (every level bought, the cane at its most). Bosses keep their authored health and blows; the
 * investigator is held to each horror's measure (systems/measure.ts, 2026-11-29), so these runs are near those at the standing,
 * a little easier: upper pressure and completion remain checked for non-exempt fights.
 */
const CAP = { reinforced: REINFORCE.max, starts: [6, 7, 8, 9, 10, 11, 12, 13, 14] } as const;
const YOG_STANDING_MAX = 1.1; // (2026-11-29: 2.5)
/** Azathoth is held to no band (its health is as asked, 2026-11-01), but the last fight may not cost a person past this (2026-11-29: it cost the bot 5.7 lives). */
const AZATHOTH_STANDING_MAX = 3;
const YOG_CAP_MAX = 2.2;
const COLOUR_OPENING_MAX = 1.3;
/** At the cap a fight may cost at most this much (round 68: 1.25 times the tier bands' upper limits then, which round 100 does not widen with them). */
const CAP_CEILING = { named: 1.5, god: 1.875 } as const;
const CAP_LIVES_CEILING: Partial<Record<string, number>> = { yog_sothoth: YOG_CAP_MAX };
const BOUNDS_TEXT = `${BOUNDS.seconds[0]} to ${BOUNDS.seconds[1]} seconds`;
const AT_CAP_TEXT = `
## At the cap

The same bot, from ${CAP.starts.length} starts (${CAP.starts[0]} to ${CAP.starts[CAP.starts.length - 1]} metres off), with every level bought (${LEVELS.vigour.max} Vigour, ${LEVELS.endurance.max} Endurance, ${LEVELS.might.max} Might, which give ${healthAt(LEVELS.vigour.max)} health, ${staminaAt(LEVELS.endurance.max)} stamina and blows of ${mightAt(LEVELS.might.max).toFixed(2)}) and the cane at +${CAP.reinforced}. The horrors are as they are at the standing, and every level counts (2026-12-04: the measure that held a person to a horror's standing is gone; as in the soulslikes, a person who levels past the road makes a horror easier by their own choice): this table is how far the levels carry them. **Our health** is their whole health, and the lives are weighed against it. Dagon and Hydra's combined encounter is additionally bounded in \`tests/seaBosses.test.ts\`.
`;
/** Azathoth's health is intentionally outside the bot's balance limits. (2026-12-19: the Haunter, which needs lamplight, is held to its band now that the bot walks to a lamp, `lamps`.) */
const EXEMPT = ['azathoth'];

const INTRO = `# The balance table

Written by \`tests/balance.test.ts\` (\`BALANCE_WRITE=1 npm run audit\`; round 25, playtest note 8). A bot fights each scripted boss
in the arena at the standing a person has when they reach it (\`tests/balanceModel.ts\`). Round 60: the world is open, so
the bosses are met ring by ring as it opens about the start (the university; Arkham; the waking world beyond it; the realms down
the stair and through its gates; Beyond the Gate). In each ring its lesser foes give ${Math.round(KILLED * 100)}% of their Echoes in step with its named
horrors and colossi, met the weak first, each slain giving most of its own; its gods may be met in any order, so each is met
halfway through its ring with no god's Echoes in hand. The Echoes are spent on levels as a person builds (Vigour and Might most,
Endurance less), and the star-stones the bosses leave are set into the sword-cane. The bot closes to the edge of the body and
strikes when it can retain enough stamina for a roll, selects ${Math.round(SKILL * 100)}% of telegraphed blows for a dodge attempt, strikes down a servant or a phantom at
its elbow, takes the Alert's helm, keeps behind a monolith from a gaze that turns flesh to stone, and (round 58) drinks Laudanum
when the HUD calls for it, as a person is told to. It cannot be killed, and what it took is the tally. Each fight is the mean of
three, from ${STARTS.join(', ')} metres off (a bot's path through a fight is chaos), and a colossus is fought with the arena's middle pillars,
low walls and training dummy set aside: a body that wide finds no place to stand among them, as its own arena in the world has
nothing in its way.

- On the first journey bosses keep their authored maximum health at every level, and their damage is fixed: ${BOSS_LEVEL_SCALING.damage * 100}% for each level a person has bought when they meet it (the standing below), whatever levels the one who comes has (2026-11-29: the horrors do not scale with the player's level). Boss health rises on later journeys, capped at NG+7. **Boss health** is the maximum in that run.
- Every horror is calibrated to one band of challenge at its standing, rising by when it is met (about 0.3 lives for the first to 0.75 for the last, a little more for the great fights, with eight doses; 2026-11-29: with ten, every fight from the twentieth on is 8 to 16% lighter, and Cthulhu was lifted to stay in its band).
- No horror is easy (2026-12-05, the soulslike's contract): one recalibrated as it is modelled costs at least ${FLOOR.first} lives for the first met, rising to ${FLOOR.last} for the last, at its standing, and gives no pause in its pattern to heal in (${[...RECALIBRATED].map((id) => getEntity(id)!.name).join(', ')}).
- No true combos (2026-12-04, \`systems/escape.ts\`, in place of 2026-11-29's mercy after any blow): a foe's blow that staggers the investigator lets no other land until the stagger is over and ${ESCAPE.after} frames more; a blow that only hurts buys nothing.
- **Seconds** is how long the boss took with this bot's choices; actual players' fight times will differ.
- **Lives** is the damage taken against the health a person has there and the Reagent they carry there (${REAGENT.doses} doses of ${Math.round(REAGENT.heal * 100)}% at the start, a vial more as the horrors fall, to ${REAGENT.maxDoses}):
  1 is the equivalent of all of it. A selected dodge can fail to start or avoid damage, and a value above 1 exceeds the carried healing
  in this simulation; these raw costs are never divided by the scaling factors.
- Ghatanothoa is fought with the gaze waived (its seconds scaled by the half of a fight in its sight), Shub-Niggurath with
  its roots down (forty seconds more, to cut them), and the Great Ones and 'Umr at-Tawil with the void under their hidden
  platforms shut (a person with insight keeps to the platforms): the bot plays those badly. The Haunter of the Dark is hurt
  only by lamplight: the bot lures it to a lamp, as a person does (2026-12-19). Azathoth is exempt from the bot's time and pressure bands:
  its increased health is deliberate; it may cost at most ${AZATHOTH_STANDING_MAX} lives at its standing, and must cost the most of any.
- Dagon and Hydra share one encounter. Their individual rows are supplemental; \`tests/seaBosses.test.ts\` also checks both together at the expected standing, including combined time and damage against one healing inventory. Solo pressure floors are lower for these two members, while their upper limits remain in force. They take turns: the second begins a blow only ${SEA_BOSSES.rest} frames after the first's has ended, and after every ${SEA_BOSSES.breather.after} blows between them both hold back for ${SEA_BOSSES.breather.frames} frames (2026-11-29).

`;
const NOTES = `
${LOOSE > 1 ? `Until the rebalance (2026-12-23, \`LOOSE\` in \`tests/balanceModel.ts\`) the test lets a fight go ${LOOSE} times past every bound of time and lives below, and holds only that each horror can be beaten and the bot does not die as strictly as before.

` : ''}Bounds held by the test: each non-exempt boss finishes within ${BOUNDS_TEXT}, and costs at most ${BOUNDS.lives} lives (a colossus, ${BOUNDS.colossusLives}; a Great Old One or an Outer God, ${BOUNDS.godLives}), and the bot does not die, subject to the named pressure exceptions below.
Each tier has its band: a named horror takes ${BANDS.named.seconds.join(' to ')} seconds and costs ${BANDS.named.lives.join(' to ')} lives; one of the ${GREAT.size} great fights takes ${BANDS.god.seconds.join(' to ')} seconds and costs ${BANDS.god.lives.join(' to ')} lives. Named exceptions are ${Object.entries(WIDER).map(([id, b]) => `${id.replaceAll('_', ' ')}${b?.seconds ? ` ${b.seconds.join('–')} seconds` : ''}${b?.lives ? ` ${b.lives.join('–')} lives` : ''}`).join('; ')}. Yog-Sothoth is additionally capped at ${YOG_STANDING_MAX} lives at its expected standing.
`;

const OPENING_TEXT = `
## The opening

The same bot against the horrors of the first hours (the hub about the first Elder Sign, and Arkham), at the standing a new
player has there: only those two realms' lesser foes (${Math.round(KILLED * 100)}% of them, in step) and their own bosses before it have
given Echoes and star-stones. Each may cost at most 1.5 lives; the Colour is capped at ${COLOUR_OPENING_MAX} lives.
`;

/** data/bossStanding.ts: the Vigour, Might, edge and levels bought each horror is met at (round 68; 2026-11-29 the levels), for systems/bossScaling.ts. */
const standingFile = (list: readonly Standing[]): string => `/**
 * What a person has when they meet each horror (round 68; written by \`BALANCE_WRITE=1 npm run audit\`, tests/balance.test.ts, from the
 * balance model's standings, tests/balanceModel.ts, and held fresh by tests/bossStanding.test.ts): its Vigour and Might levels, the weapon's edge
 * and every level bought. On the first journey a horror's blows weigh what those levels put on them, whatever the investigator has
 * (systems/bossScaling.ts \`standingBossDamage\`; 2026-11-29: the horrors do not scale with the player's level); its health is authored.
 */
export const BOSS_STANDING: Readonly<Record<string, readonly [vigour: number, might: number, edge: number, bought: number]>> = {
${[...list].sort((a, b) => a.rank - b.rank).map((s) => `  ${s.id}: [${s.levels.vigour}, ${s.levels.might}, ${s.reinforced}, ${levelsOf(s.levels)}],`).join('\n')}
};
`;

const rows: Row[] = [];
const opening: Row[] = [];
let mainTable = '';
/** The opening (round 47): the realms about the first Elder Sign, as a new player meets them, with only what those realms give. */
const OPENING = ['hub', 'arkham'];
const OPENING_LIVES = 1.5; // a horror of the first hours costs at most this (a person carries Reagent for one, and learns it over a few tries)

/** The fights at a standing, one from each start: what they took and cost, on the mean. */
function fightAt(s: Standing, starts: readonly number[] = STARTS): Row {
  const w = WAIVED[s.id];
  const runs = starts.map((start) => botFight(s.id, FRAMES, undefined, { levels: s.levels, reinforced: s.reinforced, skill: SKILL, floor: true, smart: true, mind: true, lamps: true, waive: w?.waive, start }));
  for (const r of runs) expect(r.bad).toEqual([]);
  const mean = (k: 'dealt' | 'taken' | 'frames'): number => runs.reduce((n, r) => n + r[k], 0) / runs.length;
  const taken = mean('taken');
  return { ...s, health: runs[0].health, dealt: mean('dealt'), taken, fell: runs.every((r) => r.fell), deaths: runs.reduce((n, r) => n + r.deaths, 0), seconds: (mean('frames') / SIM.hz) * (w?.scale ?? 1) + (w?.add ?? 0), doses: dosesAt(s.rank, TOTAL), pressure: taken / (s.hp * (1 + dosesAt(s.rank, TOTAL) * REAGENT.heal)) };
}

const tableOf = (list: Row[]): string => {
  const lines = [...list].sort((a, b) => a.rank - b.rank).map((r) => `| ${r.rank + 1} | ${getEntity(r.id)!.name} | ${r.levels.vigour}/${r.levels.endurance}/${r.levels.might} | ${r.reinforced} | ${r.health} | ${r.fell ? r.seconds.toFixed(0) : '>' + r.seconds.toFixed(0)} | ${r.taken.toFixed(0)} | ${r.hp} | ${r.doses} | ${r.pressure.toFixed(2)} | ${r.deaths} |`);
  return ['| # | Boss | Vig/End/Might | Cane + | Boss health | Seconds | Taken | Our health | Doses | Lives | Deaths |', '| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |', ...lines].join('\n');
};

describe('the balance table (round 25)', () => {
  const table = standings();

  it.each(table.map((s) => [s.id, s] as const))('%s', (_id, s) => void rows.push(fightAt(s)), FIGHT_TIMEOUT);

  it('holds every boss to a fight worth having', () => {
    const bad: string[] = [];
    for (const r of rows.filter((x) => !EXEMPT.includes(x.id))) {
      const [bought, worth] = [levelsOf(r.levels), levelsWorth(r.levels)];
      const label = `${r.id} (player level ${bought + 1}, damage x${bossDamageScale(worth).toFixed(2)})`;
      const colossus = (getEntity(r.id)!.assembly?.scale ?? 0) >= ZONES.height;
      if (!r.fell || under(r.seconds, BOUNDS.seconds[0]) || over(r.seconds, BOUNDS.seconds[1])) bad.push(`${label}: ${r.fell ? r.seconds.toFixed(0) : 'not finished in ' + r.seconds.toFixed(0)} seconds`);
      const god = ['great_old_one', 'outer_god'].includes(getEntity(r.id)!.tier);
      if (over(r.pressure, WIDER[r.id]?.lives?.[1] ?? (god ? BOUNDS.godLives : colossus ? BOUNDS.colossusLives : BOUNDS.lives))) bad.push(`${label}: ${r.pressure.toFixed(1)} lives`);
      if (r.deaths > 0) bad.push(`${label}: died ${r.deaths} times`);
      const band = bandOf(r.id, GREAT.has(r.id) ? 'god' : 'named'); // (the lesser Outer Gods, the Pipers, the Other Gods and the Ancient Ones, are fought as the named are)
      if (under(r.seconds, band.seconds[0]) || over(r.seconds, band.seconds[1])) bad.push(`${label}: ${r.seconds.toFixed(0)} seconds, its tier's band is ${band.seconds.join(' to ')}`);
      const least = leastOf(r.id, r.rank, band);
      if (under(r.pressure, least) || over(r.pressure, band.lives[1])) bad.push(`${label}: ${r.pressure.toFixed(2)} lives, its band is ${least.toFixed(2)} to ${band.lives[1]}`);
    }
    expect(bad).toEqual([]);
  });

  it('bounds Yog-Sothoth pressure at its expected standing', () => {
    expect(rows.find((r) => r.id === 'yog_sothoth')!.pressure).toBeLessThanOrEqual(YOG_STANDING_MAX * LOOSE);
  });

  it('bounds the last fight, Azathoth, at its expected standing: the hardest, not past hope (2026-11-29)', () => {
    const r = rows.find((x) => x.id === 'azathoth')!;
    expect(r.fell).toBe(true);
    expect(r.pressure).toBeLessThanOrEqual(AZATHOTH_STANDING_MAX * LOOSE);
    expect(r.pressure).toBeGreaterThan(Math.max(...rows.filter((x) => x.id !== 'azathoth').map((x) => x.pressure)) / LOOSE); // still the hardest
  });

  it('makes its table', () => {
    mainTable = tableOf(rows);
    if (process.env.BALANCE_WRITE) writeFileSync('src/data/bossStanding.ts', standingFile(table));
    expect(rows.length).toBe(table.length);
  });
});

const atCap: Row[] = [];
/**
 * Every standing again with all the levels bought and the cane at its best, its lives weighed against the whole health they give (2026-12-04: the
 * horror's measure, which held them to a few levels past the standing, is gone).
 */
const atCapOf = (s: Standing): Standing => {
  const levels = { vigour: LEVELS.vigour.max, endurance: LEVELS.endurance.max, might: LEVELS.might.max } as Standing['levels'];
  return { ...s, levels, hp: healthAt(levels.vigour), reinforced: CAP.reinforced };
};

describe('at the cap: every level bought, with bosses at authored health', () => {
  const table = standings().map(atCapOf);

  it.each(table.map((s) => [s.id, s] as const))('%s', (_id, s) => void atCap.push(fightAt(s, CAP.starts)), FIGHT_TIMEOUT);

  it('bounds Yog-Sothoth pressure at the level cap', () => {
    expect(atCap.find((r) => r.id === 'yog_sothoth')!.pressure).toBeLessThanOrEqual(YOG_CAP_MAX * LOOSE);
  });

  it('keeps the encounters finishable and within their pressure ceilings', () => {
    const bad: string[] = [];
    for (const r of atCap.filter((x) => !EXEMPT.includes(x.id))) {
      const tier = GREAT.has(r.id) ? 'god' : 'named';
      if (!r.fell) bad.push(`${r.id}: not finished in ${r.seconds.toFixed(0)} seconds at the cap`);
      const ceiling = CAP_LIVES_CEILING[r.id] ?? CAP_CEILING[tier];
      if (over(r.pressure, ceiling)) bad.push(`${r.id}: ${r.pressure.toFixed(2)} lives at the cap, above ${ceiling}`);
      if (r.deaths > 0) bad.push(`${r.id}: died ${r.deaths} times at the cap`);
    }
    expect(bad).toEqual([]);
  });
});

describe('the opening (round 47): the first hours, at what they give', () => {
  const table = standings(OPENING);

  it.each(table.map((s) => [s.id, s] as const))('%s', (_id, s) => void opening.push(fightAt(s)));

  it('bounds the Colour pressure in the opening', () => {
    expect(opening.find((r) => r.id === 'colour_out_of_space')!.pressure).toBeLessThanOrEqual(COLOUR_OPENING_MAX * LOOSE);
  });

  it(`costs at most ${OPENING_LIVES} lives a horror, and writes both tables`, () => {
    const bad = opening.filter((r) => !EXEMPT.includes(r.id) && (!r.fell || over(r.pressure, WIDER[r.id]?.lives?.[1] ?? OPENING_LIVES) || r.deaths > 0)).map((r) => `${r.id}: ${r.pressure.toFixed(2)} lives${r.fell ? '' : ', not finished'}`);
    if (process.env.BALANCE_WRITE) writeFileSync('docs/BALANCE.md', `${INTRO}\n${mainTable}\n${NOTES}${AT_CAP_TEXT}\n${tableOf(atCap)}\n${OPENING_TEXT}\n${tableOf(opening)}\n`);
    expect(bad).toEqual([]);
  });
});
