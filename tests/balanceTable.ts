/** What `node tools/bands.mjs --write` writes: docs/BALANCE.md and docs/NGPLUS_RESULTS.md, from the fights measured, and data/bossStanding.ts, from the balance model. */

import { BOSS_BAND, type PunishBand } from '../src/data/bossPunish';
import { BOSS_JOURNEY_HEALTH } from '../src/data/ngPlusTuning';
import { getEntity, variantOf, type Variant } from '../src/data/registry';
import type { EntityDef } from '../src/data/schema';
import { LEVELS, MEASURE, REAGENT, REINFORCE } from '../src/data/tuning';
import { levelsOf } from '../src/systems/levels';
import { dosesAt, KILLED, type Standing } from './balanceModel';
import { bosses, encounters, type Tally } from './bandRuns';
import { WHOLE, type Band } from './bands';
import { MATES, type PersonaId } from './personas';

const WHO: readonly PersonaId[] = ['masher', 'learner', 'adept'];
const PLACES = ['standing', 'cap'] as const;
const JOURNEYS = ['ng1', 'ng7', 'ng7cap'] as const;
const BANDS: readonly PunishBand[] = ['first', 'middle', 'deep', 'last'];
const formOf = (id: string, variant?: Variant): EntityDef => (variant ? variantOf(getEntity(id)!, variant)! : getEntity(id)!);
const nameOf = (id: string, variant?: Variant): string => formOf(id, variant).name;
const percent = (x: number): string => `${Math.round(x * 100)}%`;

/** data/bossStanding.ts, for `list`. */
export const standingFile = (list: readonly Standing[] = bosses()): string => `/**
 * What a person has when they meet each horror (round 68; written by \`node tools/bands.mjs --write\` from the balance model's standings,
 * tests/balanceModel.ts, and held fresh by tests/bossStanding.test.ts), in the order they are met in: its Vigour and Might levels, the weapon's
 * edge, every level bought, the doses of Reagent carried and the revolver's own levels (systems/measure.ts). On every journey a horror's blows weigh what those levels
 * put on them, whatever the investigator has (systems/bossScaling.ts \`standingBossDamage\`; 2026-11-29: the horrors do not scale with the
 * player's level); its health is authored.
 */
export const BOSS_STANDING: Readonly<Record<string, readonly [vigour: number, might: number, edge: number, bought: number, doses: number, gun: number]>> = {
${list.map((s) => `  ${s.id}: [${s.levels.vigour}, ${s.levels.might}, ${s.reinforced}, ${levelsOf(s.levels)}, ${dosesAt(s.rank, list.length)}, ${s.gun}],`).join('\n')}
};
`;

const bandText = (b: Band): string => `${b.won.map(percent).join(' to ')} won${b.seconds ? `, in ${b.seconds.join(' to ')} s` : ''}`;
const cell = (r: Tally | undefined): string => (r ? `${percent(r.wins)} · ${r.seconds.toFixed(0)} s · ${r.cost.toFixed(2)}` : '');

function table(rows: readonly Tally[], place: (typeof PLACES | typeof JOURNEYS)[number]): string {
  const lines = encounters().map((s, i) => {
    const mate = MATES[s.id];
    const health = formOf(s.id, s.variant).stats.hp + (mate ? getEntity(mate)!.stats.hp : 0);
    const kit = place === 'standing' ? ` ${s.levels.vigour}/${s.levels.endurance}/${s.levels.might} +${s.reinforced}, ${dosesAt(s.rank, bosses().length)} doses |` : '';
    const of = (who: PersonaId): Tally | undefined => rows.find((r) => r.id === s.id && r.place === place && r.who === who);
    return `| ${i + 1} | ${nameOf(s.id, s.variant)}${mate ? ` and ${nameOf(mate)}` : ''} | ${BOSS_BAND[s.id]} | ${health} |${kit} ${WHO.map((w) => cell(of(w))).join(' | ')} |`;
  });
  const kit = place === 'standing' ? ' Vig/End/Might, cane, Reagent |' : '';
  return [`| # | Boss | Band | Health |${kit} Masher | Learner | Adept |`, `|${' --- |'.repeat(place === 'standing' ? 8 : 7)}`, ...lines].join('\n');
}

/** docs/BALANCE.md, from every horror's fights by the three players at both places. */
export const balanceDoc = (rows: readonly Tally[]): string => `# The balance table

Written by \`node tools/bands.mjs --write\` (docs/REBALANCE.md, 2026-12-25; it took the place of round 25's bot, which could not die). Three
players fight every scripted boss in the arena, ${rows[0]?.fights ?? 0} fights a figure, each with a person's real health, stamina and Reagent, and one life:

- **The masher** strikes whenever stamina allows and never dodges.
- **The learner** has seen the boss once or twice: reads about half of its blows, rolls too early from some, overstays now and then.
- **The adept** reads nine blows in ten, strikes only in an opening and drinks only in one.

Each figure is the share of the fights won, how long the won ones lasted (the lost ones, where none was won), and what the whole fight costs in
lives: past 1, more than all their health and the Reagent they carry. Written by \`tests/personas.ts\` and \`tests/bandRuns.ts\`; held by
\`tests/bandsFirst\`, \`bandsMiddle\`, \`bandsDeep\` and \`bandsLast.test.ts\` (audits) to the bands of \`tests/bands.ts\`:

| Horrors | Met | Masher | Learner | Adept |
| --- | --- | --- | --- | --- |
${BANDS.flatMap((b) => PLACES.map((p) => `| ${b} | at ${p === 'cap' ? 'the cap' : 'the standing'} | ${WHO.map((w) => bandText(WHOLE[b][p][w])).join(' | ')} |`)).join('\n')}

Dagon and Hydra are met together and fought so, and Brown Jenkin joins Keziah once she is half spent and dies with her: each pair is one fight.
The Elder Shoggoth and the Polyp Swarm, which a dungeon holds, are met at the standing of their ring's first horror.
Ghatanothoa's gaze, Shub-Niggurath's roots and the void about the Great Ones and 'Umr at-Tawil are left out: the players play those badly.

## At the standing

What a person has when they reach each boss (\`tests/balanceModel.ts\`): the world is open, so the bosses are met ring by ring as it opens about
the start (the university; Arkham; the waking world beyond it; the realms down the stair and through its gates; Beyond the Gate). In each ring
its lesser foes give ${Math.round(KILLED * 100)}% of their Echoes in step with its named horrors and colossi, each slain giving most of its own; its gods may be met in any
order, so each is met halfway through its ring with no god's Echoes in hand. The Echoes are spent as a person builds (Vigour and Might most,
Endurance less), and the star-stones the bosses leave are set into the sword-cane.

${table(rows, 'standing')}

## At the cap

Every level bought (${LEVELS.vigour.max} Vigour, ${LEVELS.endurance.max} Endurance, ${LEVELS.might.max} Might), the cane at +${REINFORCE.max} and ${REAGENT.maxDoses} doses. A boss does not grow with the investigator, but what they have past its standing
counts at a falling rate in its fight (\`src/systems/measure.ts\`): at the most ${percent(MEASURE.health)} more health, ${percent(MEASURE.force)} more force and ${percent(MEASURE.breath)} more breath than its standing's, and
each dose past its standing's heals ${percent(MEASURE.dose)} of what the last did.

${table(rows, 'cap')}
`;

/** docs/NGPLUS_RESULTS.md, from the same fights on later journeys. */
export const journeysDoc = (rows: readonly Tally[]): string => `# The horrors on later journeys

Written by \`node tools/bands.mjs --write --at ng1,ng7,ng7cap\` (2026-12-25; it took the place of a bot's benchmark). The three players of
[the balance table](BALANCE.md) fight every scripted boss again, ${rows[0]?.fights ?? 0} fights a figure, which read as that table's do: the share won, how
long, and what the whole fight costs in lives. The health in the tables is the first journey's.

A later journey's boss is the first's at the same standing (\`src/systems/measure.ts\`): what a person has past it counts at the same falling
rate, so the first boss is no easier to one who comes back to it. The journey alone makes it hardier (${percent(BOSS_JOURNEY_HEALTH[1] - 1)} more health on NG+1, ${percent(BOSS_JOURNEY_HEALTH[7] - 1)} on NG+7) and
its blows heavier (\`BOSS_JOURNEY_DAMAGE\` of what the region's foes gain). \`tests/bandAudit.ts\` holds the masher and the adept on NG+1 and the
adept with everything bought on NG+7 to \`LATER\` in \`tests/bands.ts\`. These are regression figures from players of code in clear arenas: no
prediction of how people fare, nor a playtest of the dungeons.

## NG+1, with what a person has as the first journey ends

${table(rows, 'ng1')}

## NG+7, with the same

${table(rows, 'ng7')}

## NG+7, with everything bought

${table(rows, 'ng7cap')}
`;
