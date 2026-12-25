# The weight of the great bodies, and how they are heard

The author's order of 2026-12-19: a large boss must carry a real sense of weight and impact. The finished bosses are reviewed for
blows that move too quickly for their size. Each boss and each new creature gets its own sound, true to its tale and in time with
its movements and its look. Free recorded sounds may be used, and so may the author's ElevenLabs connection.

**Where it stands (2026-12-24): done** for the 28 bodies of 3 m or more that have a mass. 184 of their 293 clips of blows were
quicker than their size allows; none is now. `tests/bossWeight.test.ts` holds them to it, and every body of that size made later.
The author's word while it was done: "it doesn't matter if anything changes the balancing as long as it looks good, as the
rebalance comes in a later phase anyway", and "also review the weight MD for anything that can be better and apply it".

## What the review of this plan changed

The plan of 2026-12-19 stood here. Read against the bodies that have come since, it had these faults, each mended below:

1. **It measured the middle bone, not the mass.** A god who is half feelers was judged by his feelers, and a body whose heavy arms
   fly while its small bones stand passed. The measure is now the share of the body's bulk each bone carries, taken from the skin.
2. **It did not count the ground covered.** A lunge or a leap is made by the game, not by the clip, so the quickest thing a body
   does was not in its number. It is now.
3. **It held a blow's fastest moment and nothing of its falls.** Rule 1 had no measure. Each fall is now measured in g.
4. **It let a body stop dead.** What takes time to set off takes time to stop: a charge now brakes, and a recovery is long enough
   for the mass to come to rest, by number and not by eye.
5. **It left out staggers and deaths**, where the greatest masses fall furthest.
6. **It left out turning.** A 14 m body spun about as a man does.
7. **It said a landing would be marked by hand.** Landings are found by measurement, with how hard each is, so none is forgotten
   and a softer one is heard and felt softer.
8. **It would have had each clip keyed anew.** Its poses were right and already approved. Now only the pace along them changes, so
   no foot slides, nothing new touches and no hand turns another way, and a creature built again gets the same.
9. **It made a cry or a gaze wait for the body's size.** Only what is done with the body's weight does: blows, sweeps, the stamp that
   sends a wave and what is struck up out of the ground.

## The measure (`tools/creatures/weigh.py`; the same in `tests/modelWeight.ts`)

A body k times larger moves naturally at √k times the speed and takes √k times as long. This is dynamic similarity: a film of a
miniature is slowed by the same rule, so that its waves and falls look full-sized. Each blow is measured as the game plays it, with
the ground it covers. Every bone has its share of the bulk, and three things are read:

- **Half and quarter**: the fastest that half of the body's mass goes, and the fastest that a quarter does (its heavy limbs), from 20
  frames before the blow lands to its end, divided by √(gH).
- **Falls**: how hard the mass comes down, in g (1 is a body let go).
- **Gathers**: the seconds to the blow, divided by √(H / 1.8), which is the time a man would take. A link that follows another has none.

A man's measure is taken from the 247 blows of the 34 bodies up to 2.4 m. Three in four of them stay under 2.56 for the half and 2.9 for
the quarter, and three in four are gathered for 0.36 s or longer.

## The rules (`src/data/heft.ts` `WEIGHT`)

1. **Speed.** Half of the mass goes no faster than 2.4 √(gH), the limit this plan set; a quarter no faster than 3.1 √(gH). So a great body's
   quickest blows go about as a man's quick ones do for his size, and never as his quickest.
2. **Falls.** No mass is thrown down harder than 2.25 g, so a fall takes at most a third less time than a body let go. The test allows
   2.9 g, for what a clip's reduced keys give back.
3. **Gathering.** An opening blow made with the body's weight takes at least 0.36 s × √(H / 1.8): 0.85 s at 10 m, 1.7 s at 40 m.
4. **Stopping.** Nothing is stopped harder than 3 g but by what it strikes. A lunge gets up its speed and loses it (`Travel`), and the
   recovery holds the time the mass needs to come to rest.
5. **Turning.** A great body comes about slower by the root of its size (`turnShare`).
6. **Staggers and deaths** keep rule 2 (`REEL`).
7. **A landing** is heard, felt and seen, by its height and by how hard it is.

What is not held, and why:

| Who | Why |
|---|---|
| Yog-Sothoth, the Colour out of Space | light: they have no mass |
| Azathoth | keeps the time of the music about him |
| Yig's strike and fangs (`QUICK`) | a serpent's strike is among the quickest motions in nature; they are still gathered for |
| The Shantak's wings, in the falls alone (`BEATS`) | a wing is driven down on the air, over and over, and never falls. Held to it, its skim took 5.6 s |
| `summon` (`SHARED`) | one blow of the shared library, one length for every body |
| Father Dagon's change of phase, Shub-Niggurath's summon (`STEADY`) | must keep their frames: paced better within them |

## How it is done

- **`src/data/heft.ts` `HEFT`** gives a blow the frames its body's mass needs, laid over the blow as it is made (`data/attacks.ts`). The
  blow as written is not touched, so the rebalance has both. `REEL` does the same for staggers and deaths. Both are kept by
  creature, or by a form of one (`shoggoth#boss`), so the demo's build leaves out those it does not hold.
- **`tools/creatures/weigh.py`** finds those frames (`--need --write`) and lays the clips out on them (`--lay`). `build.py` and
  `reclip.py` do the same to what they solve, so a creature's module goes on keying to the blow as written.
- **To give a new great body its weight:** `export_data.mjs`, then `weigh.py --need --write`, `export_data.mjs` again, `build.py`,
  `foley.py --write`, `hurt_bake.mjs`, and `npm run check`. The clips laid out already need `--base REV`, a revision where they are not.

## A landing

`tools/creatures/foley.py` finds each frame on which a mass that was sinking is stopped at the ground, or by limbs that already stand on
it, and marks it `land<k>_<bone>`: where, and how hard, in tenths of the speed a body of that size falls at. The game answers each
(`src/data/landings.ts`, `src/render/landings.ts`):

- **the ground shakes**, by the height, by how hard, and by how near the investigator stands; the controller with it;
- **a deep thump** under everything, lower the larger the body, and over it the body's own sound (`LAND_VOICE`: the sea's hands of
  Dagon, the sand of the Colossus, a furred belly);
- **a ring of dust and clods** of whatever the ground is: snow, sand, mud, spray over water, pale grit off flagstones;
- **a front** through the grass and the mist.

The steps of a body of 6 m or more carry a soft thump of their own (`data/creatureSteps.ts`). What hangs in the air, a cloth with nothing in
it, and a cone that glides on its base land nowhere, and the test names them.

## How they are heard

- **The machinery.** A clip marks its sounds where its motion makes them (`snd_<name>`). `tools/creatures/foley_table.py` holds them for the
  bodies whose modules mark none, and `data/creatureFoley.ts` says what each name is, its level, its range and its pitch.
  `render/audio/creatureFoley.ts` plays them from the body, walled and placed. What a body does of itself (its breath, its coils) gives way
  to blows and cries.
- **The great swing.** The air a limb of many tons shoulders aside is heard before it comes down, so a heavy blow is told by ear too.
- **The sources.** 70 files of 31 kinds, made with the author's ElevenLabs connection where the game had no recording that fits, each with
  its prompt in `public/audio/CREDITS.md`. The rest are recordings the game had. **No person has listened to them yet**: they
  were judged by their waveforms, spectra and levels.
- **True to the tale.** Each great body's sheet has its list ("Its weight and its sounds").
- **Tests.** `tests/creatureFoley.test.ts`: every marker has its sound. `tests/bossWeight.test.ts`: every blow that brings down the mass of a
  great body has its landing. `tests/landings.test.ts`: heavier and harder is louder, deeper and felt further.

## The measure, before and after

From `python3 -I tools/creatures/weigh.py --measure --base 2dc31bdd --md`. Before is the trunk as it was; the figures are each body's
quickest blow (Yig's strike and fangs left out), and its shortest gathering.

| Body | H (m) | Blows | Too quick | Half | Quarter | Falls (g) | Gathers (s) |
|---|---|---|---|---|---|---|---|
| bokrug | 5.0 | 11 | 10 → 0 | 10.5 → 2.2 | 16.6 → 3.0 | 108.0 → 1.8 | 0.36 → 0.61 |
| colossus_pyramids | 14.0 | 12 | 12 → 0 | 2.7 → 1.4 | 3.5 → 1.4 | 13.1 → 1.8 | 0.18 → 0.36 |
| cthulhu | 40.0 | 26 | 18 → 0 | 3.9 → 1.1 | 5.4 → 1.4 | 34.4 → 1.9 | 0.14 → 0.36 |
| dhole | 3.9 | 7 | 7 → 0 | 3.5 → 1.3 | 5.8 → 1.6 | 49.0 → 2.8 | 0.23 → 0.44 |
| dunwich_horror | 9.0 | 9 | 6 → 0 | 4.1 → 1.7 | 4.1 → 1.7 | 14.5 → 2.1 | 0.22 → 0.36 |
| father_dagon | 11.0 | 10 | 9 → 0 | 11.0 → 2.0 | 12.4 → 2.4 | 119.8 → 2.2 | 0.22 → 0.46 |
| flying_polyp_boss | 5.8 | 10 | 5 → 0 | 1.2 → 0.6 | 2.0 → 1.1 | 0.0 → 0.0 | 0.20 → 0.36 |
| ghatanothoa | 20.0 | 12 | 5 → 0 | 1.1 → 0.9 | 1.4 → 1.1 | 2.6 → 1.5 | 0.15 → 0.36 |
| great_ones | 4.2 | 11 | 8 → 0 | 3.7 → 1.9 | 4.6 → 2.4 | 29.6 → 1.9 | 0.39 → 0.48 |
| gug | 5.7 | 6 | 5 → 0 | 2.5 → 1.0 | 4.4 → 1.7 | 17.0 → 1.8 | 0.24 → 0.36 |
| hastur | 7.2 | 16 | 15 → 0 | 4.1 → 1.6 | 5.5 → 1.9 | 33.6 → 2.4 | 0.30 → 0.36 |
| martins_beach_horror | 5.1 | 7 | 4 → 0 | 6.2 → 2.3 | 7.3 → 2.7 | 11.3 → 1.9 | 0.32 → 0.36 |
| mother_hydra | 10.5 | 15 | 15 → 0 | 8.4 → 1.7 | 12.8 → 2.9 | 212.7 → 2.2 | 0.26 → 0.48 |
| nug | 5.8 | 8 | 6 → 0 | 6.7 → 1.9 | 7.8 → 2.0 | 9.2 → 1.7 | 0.28 → 0.36 |
| nyarlathotep_eldritch | 4.2 | 7 | 3 → 0 | 2.8 → 0.9 | 6.4 → 1.9 | 16.9 → 1.8 | 0.39 → 0.39 |
| other_gods | 5.4 | 8 | 4 → 0 | 3.7 → 1.8 | 4.2 → 2.1 | 13.0 → 1.6 | 0.33 → 0.43 |
| rhan_tegoth | 3.0 | 11 | 5 → 0 | 4.8 → 2.2 | 5.1 → 2.4 | 14.2 → 1.9 | 0.41 → 0.41 |
| shantak | 3.2 | 9 | 9 → 0 | 7.3 → 2.0 | 9.2 → 3.0 | 30.8 → 1.6 | 0.25 → 0.55 |
| shoggoth_boss | 6.3 | 11 | 7 → 0 | 6.3 → 2.1 | 6.3 → 2.1 | 7.5 → 1.7 | 0.30 → 0.36 |
| shub_niggurath | 18.0 | 17 | 12 → 0 | 3.1 → 1.6 | 4.1 → 2.0 | 15.2 → 2.3 | 0.17 → 0.36 |
| star_spawn | 4.2 | 7 | 1 → 0 | 6.8 → 0.9 | 9.4 → 1.2 | 144.7 → 2.2 | 0.37 → 0.37 |
| tsathoggua | 3.6 | 10 | 0 → 0 | 1.0 → 1.0 | 1.2 → 1.2 | 2.2 → 1.6 | 0.39 → 0.39 |
| umr_at_tawil | 3.6 | 13 | 5 → 0 | 1.9 → 0.8 | 4.8 → 1.8 | 0.8 → 0.8 | 0.40 → 0.40 |
| wilbur_whateley | 3.0 | 10 | 1 → 0 | 1.0 → 0.7 | 1.4 → 0.8 | 5.2 → 2.3 | 0.41 → 0.41 |
| yeb | 5.5 | 7 | 2 → 0 | 1.4 → 1.4 | 1.6 → 1.6 | 16.3 → 1.8 | 0.34 → 0.36 |
| yig | 4.5 | 9 | 6 → 0 | 4.7 → 2.0 | 7.5 → 2.0 | 16.3 → 2.0 | 0.35 → 0.36 |
| yithian | 3.2 | 7 | 2 → 0 | 0.8 → 0.7 | 1.1 → 1.0 | 0.0 → 0.0 | 0.27 → 0.36 |
| yithian_archivist | 3.2 | 7 | 2 → 0 | 0.9 → 0.6 | 1.4 → 1.1 | 1.7 → 1.7 | 0.27 → 0.36 |

## What is left

- **By ear and in the hand.** The sounds, their levels against the music, and the shake with a controller are for a person to judge.
- **The rebalance** (docs/REBALANCE.md) inherits longer windups and recoveries. What they moved is in docs/DECISIONS.md (2026-12-24, the
  weight pass).
- **Changes of phase are measured but not held.** Two are quicker than rule 2: Cthulhu's (7.6 g, then 4.8 g) and Father Dagon's (2.9 g). Four arrivals are
  quicker still in their first frames, while the body is out of sight.
- **The bodies under 3 m** keep their own times. A man's speed is right for them.
