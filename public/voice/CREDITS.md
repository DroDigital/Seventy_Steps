# The voices

> Seventy Steps itself is © 2026 Alessandro A. Foddis (DigitalDro), all rights reserved (see `LICENSE`). This file credits the work of others:
> the licences named here (CC0, CC BY, OFL, Apache and the like) apply to that work only, never to the game.

Every recording in this folder is one line of the game, spoken by a synthetic voice made with
[ElevenLabs](https://elevenlabs.io), model **Eleven v4** (`eleven_v4`). The people of the
realms (`npc:<id>`) and the horrors that speak (`boss:<roster id>`) each have either one of ElevenLabs' own
premade voices or a voice designed for this game in ElevenLabs' Voice Design, cast in `src/data/speechCast.ts` (by voice id);
the narrator (`narrator:intro`, `src/data/intro.ts`; the page of the notebook, `src/data/claimPage.ts`) is one designed too. One library voice is left, whose author's licence
cannot be read from here: Dr. Francis Morgan's (*Josef Hammer*). What each says, with its [audio tags]
(`[weary]`, `[whispers]`, `[pause]`: performed, not read aloud), is in `src/data/speechNpcs.ts`,
`speechFar.ts`, `speechShutIns.ts`, `speechShutInsFar.ts` and `speechBosses.ts`.

The twenty-one people behind the lit doors (Señora Herrero to the priest of Ilarnek) have a voice each that was designed for them
for this game, and their lines were recorded in Voice Design itself (`eleven_ttv_v4`, 28 December 2026): each voice's description
and seed are in `tools/voices/doors.json`. Zadok Allen's voice was designed again on the same day, for the first had the sound of a telephone in it: `tools/voices/people.json`.

What ten of them can be asked since (`src/data/asks/`: Peaslee, Gilman, the Operator, Curtis, Morgan, the surgeon's assistant, Willett, Nathaniel, Wilmarth and Zadok) was recorded on 2 January 2027 in the same voices.

The people who wait at the places (Major Clapham-Lee and the rest; `src/data/placePeople/`, where their lines stand as they are performed) have a voice each that was
designed for them for this game in the same way, on the same day and after it: `tools/voices/people.json`.

The tall man (`src/data/tallMan.ts`, `src/data/asks/tall_man*.ts`, and `src/data/speechNear.ts`, recorded on 2 January 2027) has one that was designed for him in the same way on 29 December 2026: `tools/voices/people.json`.

A file is named by who says the line and a hash of its words (`src/data/speech.ts`, `clipOf`), so a line
whose words change needs a new recording, and one whose capitals or marks change does not.
`index.json` lists the files there are; a line with no file here is shown, and not heard.
`VOICES_INDEX=1 npx vitest run tests/voiceCoverage.test.ts` writes it again from the folder;
`VOICES_TODO=todo.json npx vitest run tests/voiceCoverage.test.ts` writes the lines that have no recording yet.
More in `docs/VOICES.md`.

## Before the game is sold

The terms of the ElevenLabs plan a recording was made under decide what may be done with it: their free
plan has asked for attribution and has not covered commercial use, and a voice from the library carries
its own licence. Check the current terms for the plan and for each voice cast, and make the recordings
again under a plan that covers selling the game if it does not. Steam also asks that AI-generated
content in a game be disclosed on its store page.
