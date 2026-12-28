# New Game Plus

New Game+ restarts the story while carrying the investigator's strength forward. The difficulty selected for the save remains in effect. Journey scaling and Echo rewards stop increasing at NG+7 (journey eight). Boss health grows by journey, independently of the investigator’s level.

## Regional progression

Ordinary enemies use the following health and damage multipliers, relative to their authored stats. Each multiplier is the geometric midpoint of the corresponding regional curve from PR #214 and the equal-step ordinary-enemy ladder from PR #209, rounded to three decimals. This keeps the earlier regions' stronger progression while moderating the steepest proposal; the numbers are a design compromise, not a guarantee that every encounter is fair.

| Journey | Early health / damage | Middle health / damage | Late health / damage |
| --- | --- | --- | --- |
| First | 1 / 1 | 1 / 1 | 1 / 1 |
| NG+1 | 1.352 / 1.134 | 1.309 / 1.124 | 1.242 / 1.110 |
| NG+2 | 1.663 / 1.265 | 1.583 / 1.242 | 1.478 / 1.219 |
| NG+3 | 1.946 / 1.394 | 1.832 / 1.363 | 1.690 / 1.327 |
| NG+4 | 2.153 / 1.478 | 2.021 / 1.448 | 1.859 / 1.412 |
| NG+5 | 2.342 / 1.563 | 2.191 / 1.528 | 2.028 / 1.483 |
| NG+6 | 2.531 / 1.639 | 2.360 / 1.604 | 2.176 / 1.554 |
| NG+7 and beyond | 2.702 / 1.710 | 2.530 / 1.679 | 2.324 / 1.620 |

The university and Arkham are early; the rest of the waking world is middle; distant realms and the Outer Dark are late. The southern 400 metres of the Dreamlands use middle. The authored spawn region takes precedence over a spatial lookup, including dungeon rooms that cross a region boundary. A creature keeps its captured home profile and existing regional pressure when it crosses a boundary or changes form. A roaming Dhole takes 60% of its region's added health and 80% of its added damage. Existing first-journey regional pressure remains in addition to the journey multiplier for ordinary enemies.

## Bosses and encounters

Bosses use their current form’s authored maximum health on the first journey. Their health increases to 115% of that value on NG+1, then by five percentage points per journey, reaching 145% at NG+7 and beyond. This health multiplier depends only on the journey, not the investigator’s level. On every journey a boss is met at the same standing (`data/bossStanding.ts`): its damage carries the weight of the levels a person has bought when they first meet it, and what the investigator has past that counts less and less in its fight (`systems/measure.ts`), on a later journey for two fifths of what it does on the first (`MEASURE.again`): everybody comes back past the standing of nearly all of them. So the first boss is about as hard to one who comes back to it as it was. A later journey adds 40% of the region's added damage (`BOSS_JOURNEY_DAMAGE`), and nothing the investigator buys strengthens a boss.

Servants inherit their encounter's journey damage growth and retain the existing servant damage reduction. They do not receive a second ordinary-region multiplier. Their health stays at its authored value. A scripted creature summoned as a servant does not start an independent boss fight. Morphs retain the fraction of health remaining and preserve servant status. Shub-Niggurath's roots keep their authored health; the Haunter's lamplight damage remains the same absolute amount, so its increased health takes longer to wear down. Cthulhu's Alert finish remains available. Azathoth is defeated in combat; it has no survival timer.

Persistent enemy projectiles, waves, clouds and pools capture their caster's outgoing scale when created, so they retain that scale and the enemy single-hit limit if the caster disappears. A projectile's pool inherits the captured value once. Phantom attacks remain physically harmless after their source vanishes. The single-blow limit is a backstop; it does not prevent death from successive hits, damage over time, petrification or falls.

## Saves and rewards

Echo rewards gain 50% of base per journey, capped at NG+7. Existing consumable prices, the three difficulty choices and their saved settings remain. Older later-journey saves receive a localized notice about the balance changes. The first older NG+ save overwritten is preserved under `<slot-key>-before-journey-balance-2`, separately from the rolling recovery backup and any earlier balance backup; clearing the slot clears all of these backups. Inventory, levels, quests, difficulty and enemy wound fractions remain in the save.

The ending card shows New Game+ as a distinct choice and explains what carries, what resets and which save slot is cleared. Each ending-card action has its own confirmation. If the carry or reload flag cannot be stored, the current journey remains open.

## Verification and limits

`tests/ngPlusMechanics.test.ts` checks the regional ladder, the ceiling, captured home profiles, journey-based boss health, encounter servants, lingering attacks and save migration. `tests/ngPlusSignatures.test.ts` checks Cthulhu, Azathoth and the Haunter across journeys. `tests/ngPlusWorld.test.ts` checks the Alert route against the streamed R'lyeh collision with attacks disabled; it is not a combat survival test.

`tests/bandAudit.ts` has two of the rebalance's three players ([REBALANCE.md](REBALANCE.md)) fight every boss on later journeys, with real health, stamina, Reagent and deaths: one who never dodges on NG+1, and one who knows the fight on NG+1 and, with everything bought, on NG+7. The figures they are held to are `LATER` in `tests/bands.ts`. `node tools/bands.mjs --write --at ng1,ng7,ng7cap` regenerates [the results](NGPLUS_RESULTS.md) for all three players. `tests/ngPlus.test.ts` opens a later journey with every weapon and puts down every ordinary hostile at the ceiling. The synthetic arenas and players of code do not predict human completion rates. Human playtesting and further real-world routes are needed to judge the tuning.
