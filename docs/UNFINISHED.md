# What is not finished on this branch

For whoever goes on with it. **This page goes out before the work is offered for merging.** Last brought up to date: 2 January 2027, 21:50 UTC.

`claude/tall-man-and-new-characters` is a safety copy of work in progress. A small program commits whatever has changed every few seconds and pushes it every three minutes, so a commit there is a moment and not a
step: at any one of them a file may be half written. The last state of a file is the one to take. `main` was merged into it on the morning of 2 January 2027.

It carries four requests of the author's, each with a design that was sent to them:

| | The request | Its design |
|---|---|---|
| A | Endings decided by what one says and does; choices in every talk; the tall man's path and the body it gives one; what is seen in the night sky, and what it leaves in his mind; a good decision takes off as much as a wrong one puts on; both roads of equal worth | `OUTSIDENESS.md`, `THE_TALL_MAN.md`, `THE_VOICE.md` |
| B | People of the tales who stand at the places themselves, and whom somebody sends one to | `THOSE_WHO_WAIT.md`, `PERSON_ACTS.md` |
| C | Seven quests in which somebody is taken along, saved or defended, and can be lost | `IN_YOUR_CARE.md` |
| D | A quest for each ally that ends in friendship or in a hard fight; what only a wrong brings; what only the other side has | `WHO_STANDS_WITH_YOU.md`, `WHAT_IT_PAYS.md` |

What was decided from day to day, with the author's words, is at the end of `DECISIONS.md` (from 28 December 2026 on).

## What stands

- **Talks with choices** for everybody in the game and for the thirty who wait at the places (`src/data/asks/`, `src/data/placePeople/`), in four languages. Deeds and their weights, the book, the stages (`src/data/outside.ts`, `deeds.ts`,
  `good.ts`; `src/systems/outsideness.ts`).
- **Three roads to the three endings**, each of them earned (`src/systems/roads.ts`); the Guide at his ring; the Court. No ending is new and none is changed: the author makes their films.
- **The good road's five steps** (`src/data/standing.ts`, `src/systems/standing.ts`) and its pages in the notebook; *What Has Come of It* at an Elder Sign.
- **The thing in the night sky** (`OUTSIDENESS.md` 4): when and where it comes (`src/systems/claim.ts`, `src/world/claimPlace.ts`), the scene (`src/render/claimScene.ts`), its sky (`claimSky.ts`, `claimBody.ts`, `shaders/claim*.ts`), its silence
  (`claimQuiet.ts`), its voice (`public/audio/claim/`; the programs that made it, and what each take was asked for: `tools/claim/voice/`), what is sung in later nights (`claimSung.ts`, `claimSongs.ts`), the page read aloud, what nine people answer to *Did you hear it?*. Its end at the Court, where the flutes have the tune and the last two lines are
  heard once he sleeps (`src/data/courtPiping.ts`, `src/render/courtPiping.ts`). Set off by the commands `claim` and `sing` (`?debug`). Nobody has heard it by ear yet but by measures; the film of it from the running game is still to be made (`tools/claim_film.mjs`).
- **The growth of the body** at every stage (`src/render/` `growth*`, `limb*`), and limbs that stir of themselves, seldom and weakly (7.3).
- **Who keeps him company on the good road** (8.3 to 8.5): the kitten, the signs people give, the street that lights its windows, *In their midst* (`src/render/company/`, `src/systems/{company,midst}.ts`). *In their midst* comes by a rest only, until the gifts call it after a fall (`inTheirMidst(g)`); the parcel waits for them too (`leaveParcel`, `takeParcel`).
  What is heard of them is recorded (`public/audio/sfx/company_*`, cut by `tools/company_sounds.py`): the purr, the pail, the dog, two prayers in their own languages, a hymn to its own tune. Under the singing sky the kitten keeps still as all does, or gets up and goes, and its clatter a little later is what breaks the song off.
- **Bodies with their own movements:** Lavinia, the thing on the doorstep, Father Iwanicki, Alice. Their way of being made: `tools/people/README.md`.
- **Zadok's night** (C, the first of the seven) with the rules all seven share (`src/systems/care*.ts`).

## What is being built at this moment

- The tall man in the world: where he stands, his courtesies, the talk at the Court, his figure and how it moves (`src/systems/tallMan*.ts`, `src/render/tallMan*.ts`). His talks must not get into the demo beyond the hill (`tests/demoLeak.test.ts`).
- What the thing leaves in his mind: a voice that says something now and then, things that are a little wrong, waking somewhere else (`src/systems/{influence,voice,wrongThings,sleepwalk,keepIt}.ts`).
- **Gifts and prices of both roads** (`OUTSIDENESS.md` 7.2, 8.2; `src/systems/bothRoads.ts` and what it reads). The page at the sign already shows their figures: **without them it says what is not true** (`src/ui/signMenu.ts`). Then both roads are weighed against each other with `tools/bands.mjs` (8.8).
- Somebody who did not build it tries to break the night of the song, to miss it, or to find it means nothing.
- Recordings of the people of the first six lands.
- Major Clapham-Lee's body, and his man's.

## What has not been begun, in this order

1. What hangs on his strap, and who comes of those he stood by (8.6, 8.7).
2. The tall man's three errands, the three steps as scenes, and how each is undone (`THE_TALL_MAN.md`).
3. The bodies of the others who wait (`tests/placePeople.test.ts` `ACT_WANTING`), land by land.
4. Recordings. About 900 lines are written and not spoken (`src/data/asks/unheard.ts` names whose); a line without a recording is read. `VOICES.md` says how they are made.
5. The surveyor's quest and the other five of C; their people's voices.
6. All of D.
7. Erich Zann's music, all but what stands of it.

## Before any of it is merged

- The whole test suite once, while nobody edits; then `npm run check`. Red on purpose until then: `voiceCoverage` alone (the surveyor has no voice yet).
- `node tools/bands.mjs --write`, for levels now go to forty.
- A new game, an old save and a journey in two seats played from end to end, in the four languages.
- This page deleted.
