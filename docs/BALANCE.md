# The balance table

Written by `tests/balance.test.ts` (`BALANCE_WRITE=1 npm run audit`; round 25, playtest note 8). A bot fights each scripted boss
in the arena at the standing a person has when they reach it (`tests/balanceModel.ts`). Round 60: the world is open, so
the bosses are met ring by ring as it opens about the start (the university; Arkham; the waking world beyond it; the realms down
the stair and through its gates; Beyond the Gate). In each ring its lesser foes give 60% of their Echoes in step with its named
horrors and colossi, met the weak first, each slain giving most of its own; its gods may be met in any order, so each is met
halfway through its ring with no god's Echoes in hand. The Echoes are spent on levels as a person builds (Vigour and Might most,
Endurance less), and the star-stones the bosses leave are set into the sword-cane. The bot closes to the edge of the body and
strikes when it can retain enough stamina for a roll, selects 55% of telegraphed blows for a dodge attempt, strikes down a servant or a phantom at
its elbow, takes the Alert's helm, keeps behind a monolith from a gaze that turns flesh to stone, and (round 58) drinks Laudanum
when the HUD calls for it, as a person is told to. It cannot be killed, and what it took is the tally. Each fight is the mean of
three, from 7, 10, 13 metres off (a bot's path through a fight is chaos), and a colossus is fought with the arena's middle pillars,
low walls and training dummy set aside: a body that wide finds no place to stand among them, as its own arena in the world has
nothing in its way.

- On the first journey bosses keep their authored maximum health at every level, and their damage is fixed: 0.3% for each level a person has bought when they meet it (the standing below), whatever levels the one who comes has (2026-11-29: the horrors do not scale with the player's level). Boss health rises on later journeys, capped at NG+7. **Boss health** is the maximum in that run.
- Every horror is calibrated to one band of challenge at its standing, rising by when it is met (about 0.3 lives for the first to 0.75 for the last, a little more for the great fights, with eight doses; 2026-11-29: with ten, every fight from the twentieth on is 8 to 16% lighter, and Cthulhu was lifted to stay in its band), and in its fight the investigator is held to its measure (`systems/measure.ts`), so it is met the same whenever it is met.
- A blow that lands on the investigator buys them a breath (2026-11-29, `systems/mercy.ts`): the horror, and any beside it in its arena, waits its longest gap and its band's mercy (54, 48, 42, 36 frames, first to last) before its next.
- **Seconds** is how long the boss took with this bot's choices; actual players' fight times will differ.
- **Lives** is the damage taken against the health a person has there and the Reagent they carry there (4 doses of 40% at the start, a vial more as the horrors fall, to 10):
  1 is the equivalent of all of it. A selected dodge can fail to start or avoid damage, and a value above 1 exceeds the carried healing
  in this simulation; these raw costs are never divided by the scaling factors.
- Ghatanothoa is fought with the gaze waived (its seconds scaled by the half of a fight in its sight), Shub-Niggurath with
  its roots down (forty seconds more, to cut them), and the Great Ones and 'Umr at-Tawil with the void under their hidden
  platforms shut (a person with insight keeps to the platforms): the bot plays those badly. The Haunter of the Dark is not held
  to the bounds: it is hurt only by lamplight (a person lures it to a lamp). Azathoth is also exempt from the bot's time and pressure bands:
  its increased health is deliberate; it may cost at most 3 lives at its standing, and must cost the most of any.
- Dagon and Hydra share one encounter. Their individual rows are supplemental; `tests/seaBosses.test.ts` also checks both together at the expected standing, including combined time and damage against one healing inventory. Solo pressure floors are lower for these two members, while their upper limits remain in force. They take turns: the second begins a blow only 48 frames after the first's has ended, and after every 3 blows between them both hold back for 150 frames (2026-11-29).


| # | Boss | Vig/End/Might | Cane + | Boss health | Seconds | Taken | Our health | Doses | Lives | Deaths |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Dr. Muñoz | 1/0/1 | 0 | 750 | 48 | 187 | 176 | 4 | 0.41 | 0 |
| 2 | Charles le Sorcier | 3/1/3 | 1 | 800 | 45 | 210 | 208 | 4 | 0.39 | 0 |
| 3 | The Outsider | 4/2/4 | 2 | 1150 | 41 | 192 | 224 | 4 | 0.33 | 0 |
| 4 | Brown Jenkin | 5/2/4 | 2 | 600 | 46 | 183 | 240 | 4 | 0.29 | 0 |
| 5 | Ephraim Waite | 5/2/5 | 3 | 1050 | 43 | 307 | 240 | 5 | 0.43 | 0 |
| 6 | The Colour Out of Space | 6/3/5 | 3 | 1300 | 112 | 487 | 256 | 5 | 0.63 | 0 |
| 7 | The Hound | 7/3/6 | 4 | 1450 | 42 | 292 | 272 | 5 | 0.36 | 0 |
| 8 | Keziah Mason | 7/3/7 | 4 | 1600 | 70 | 337 | 272 | 5 | 0.41 | 0 |
| 9 | The Unnamable | 8/3/7 | 4 | 2000 | 47 | 409 | 288 | 6 | 0.42 | 0 |
| 10 | The Black Man | 8/4/7 | 5 | 2900 | 79 | 381 | 288 | 6 | 0.39 | 0 |
| 11 | The Haunter of the Dark | 9/4/8 | 5 | 1050 | 218 | 1125 | 304 | 6 | 1.09 | 0 |
| 12 | The Gorgon of Medusa's Coil | 9/4/9 | 5 | 1600 | 61 | 478 | 304 | 7 | 0.41 | 0 |
| 13 | The Terrible Old Man | 10/5/9 | 5 | 1650 | 41 | 465 | 320 | 7 | 0.38 | 0 |
| 14 | Simon Orne | 10/5/10 | 5 | 1700 | 59 | 539 | 320 | 7 | 0.44 | 0 |
| 15 | Edward Hutchinson | 11/5/10 | 5 | 1750 | 42 | 493 | 336 | 7 | 0.39 | 0 |
| 16 | Lilith | 11/5/11 | 5 | 1900 | 53 | 756 | 336 | 8 | 0.54 | 0 |
| 17 | The Shunned House Entity | 12/6/11 | 5 | 1950 | 41 | 641 | 352 | 8 | 0.43 | 0 |
| 18 | Joseph Curwen | 12/6/12 | 5 | 2200 | 46 | 662 | 352 | 8 | 0.45 | 0 |
| 19 | Wilbur Whateley | 13/6/12 | 5 | 2400 | 76 | 812 | 368 | 8 | 0.53 | 0 |
| 20 | The Dunwich Horror | 13/6/13 | 5 | 2950 | 52 | 682 | 368 | 9 | 0.40 | 0 |
| 21 | The Whisperer in Akeley's Chair | 14/6/13 | 5 | 3150 | 75 | 703 | 384 | 9 | 0.40 | 0 |
| 22 | The Horror at Martin's Beach | 14/7/13 | 5 | 3700 | 78 | 732 | 384 | 9 | 0.41 | 0 |
| 23 | Mother Hydra | 12/6/11 | 5 | 2450 | 50 | 469 | 352 | 10 | 0.27 | 0 |
| 24 | Father Dagon | 12/6/11 | 5 | 2550 | 54 | 370 | 352 | 10 | 0.21 | 0 |
| 25 | Hypnos | 15/7/15 | 5 | 2900 | 75 | 651 | 400 | 10 | 0.33 | 0 |
| 26 | The Colossus Beneath the Pyramids | 17/8/16 | 5 | 3950 | 76 | 968 | 432 | 10 | 0.45 | 0 |
| 27 | High Priest Not to Be Described | 18/9/18 | 5 | 5000 | 73 | 531 | 448 | 10 | 0.24 | 0 |
| 28 | Yeb | 17/8/16 | 5 | 4200 | 75 | 1092 | 432 | 10 | 0.51 | 0 |
| 29 | Yig | 17/8/16 | 5 | 4300 | 84 | 1311 | 432 | 10 | 0.61 | 0 |
| 30 | Tsathoggua | 17/8/16 | 5 | 4350 | 108 | 1233 | 432 | 10 | 0.57 | 0 |
| 31 | Nug | 17/8/16 | 5 | 4500 | 82 | 1247 | 432 | 10 | 0.58 | 0 |
| 32 | Bokrug | 17/8/16 | 5 | 4550 | 93 | 1155 | 432 | 10 | 0.53 | 0 |
| 33 | The Great Ones | 17/8/16 | 5 | 4650 | 82 | 1179 | 432 | 10 | 0.55 | 0 |
| 34 | Rhan-Tegoth | 17/8/16 | 5 | 5100 | 94 | 1245 | 432 | 10 | 0.58 | 0 |
| 35 | Cthulhu | 17/8/16 | 5 | 6050 | 83 | 927 | 432 | 10 | 0.43 | 0 |
| 36 | Ghatanothoa | 17/8/16 | 5 | 6050 | 203 | 1313 | 432 | 10 | 0.61 | 0 |
| 37 | Hastur | 17/8/16 | 5 | 7700 | 184 | 1282 | 432 | 10 | 0.59 | 0 |
| 38 | Zkauba the Wizard | 19/9/19 | 5 | 4150 | 97 | 1232 | 464 | 10 | 0.53 | 0 |
| 39 | The Thing Beyond Erich Zann's Window | 20/9/19 | 5 | 5500 | 84 | 1215 | 480 | 10 | 0.51 | 0 |
| 40 | The Other Gods | 19/9/19 | 5 | 3700 | 59 | 1150 | 464 | 10 | 0.50 | 0 |
| 41 | The Daemon Pipers | 19/9/19 | 5 | 3900 | 58 | 1209 | 464 | 10 | 0.52 | 0 |
| 42 | Nyarlathotep | 19/9/19 | 5 | 5150 | 242 | 1439 | 464 | 10 | 0.62 | 0 |
| 43 | The Ancient Ones | 19/9/19 | 5 | 5750 | 94 | 913 | 464 | 10 | 0.39 | 0 |
| 44 | Yog-Sothoth | 19/9/19 | 5 | 6100 | 175 | 1291 | 464 | 10 | 0.56 | 0 |
| 45 | 'Umr at-Tawil | 19/9/19 | 5 | 6350 | 110 | 820 | 464 | 10 | 0.35 | 0 |
| 46 | Shub-Niggurath | 19/9/19 | 5 | 7650 | 206 | 1388 | 464 | 10 | 0.60 | 0 |
| 47 | Azathoth | 19/9/19 | 5 | 15075 | 450 | 3964 | 464 | 10 | 1.71 | 0 |

Bounds held by the test: each non-exempt boss finishes within 6 to 450 seconds, and costs at most 1.5 lives (a colossus, 2; a Great Old One or an Outer God, 1.35), and the bot does not die, subject to the named pressure exceptions below.
Each tier has its band: a named horror takes 14 to 90 seconds and costs 0.15 to 0.8 lives; one of the 17 great fights takes 35 to 170 seconds and costs 0.4 to 1 lives. Named exceptions are brown jenkin 14–120 seconds; colossus pyramids 14–110 seconds; daemon pipers 14–145 seconds; zkauba 14–130 seconds; hypnos 14–120 seconds; mother hydra 0.15–1 lives; father dagon 0.15–1 lives; ghatanothoa 35–330 seconds; nyarlathotep 35–430 seconds 0.4–1.1 lives; shub niggurath 35–250 seconds 0.4–1.1 lives; hastur 35–240 seconds; other gods 14–120 seconds; ancient ones 14–120 seconds; yog sothoth 35–400 seconds 0.4–1.1 lives; umr at tawil 0.3–1 lives; colour out of space 14–135 seconds 0.15–1 lives. Yog-Sothoth is additionally capped at 1.1 lives at its expected standing.

## At the cap

The same bot, from 9 starts (6 to 14 metres off), with every level bought (30 Vigour, 30 Endurance, 30 Might, which give 640 health, 340 stamina and blows of 1.96) and the cane at +10. The horrors are as they are at the standing; the investigator is held to each horror's measure (`systems/measure.ts`): their levels count to 9 more in all than its standing's, however spent, the cane's star-stones to +1 past its reinforcement and its shards' levels in full only where the standing's cane has its five (the first table's *Cane +* at 5), so these fights are a little easier than at the standing, never a walk-over. **Our health** is the health the measure leaves them in the fight, and the lives are weighed against it. Dagon and Hydra's combined encounter is additionally bounded in `tests/seaBosses.test.ts`.

| # | Boss | Vig/End/Might | Cane + | Boss health | Seconds | Taken | Our health | Doses | Lives | Deaths |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Dr. Muñoz | 30/30/30 | 10 | 750 | 33 | 127 | 224 | 4 | 0.22 | 0 |
| 2 | Charles le Sorcier | 30/30/30 | 10 | 800 | 26 | 102 | 256 | 4 | 0.15 | 0 |
| 3 | The Outsider | 30/30/30 | 10 | 1150 | 30 | 121 | 272 | 4 | 0.17 | 0 |
| 4 | Brown Jenkin | 30/30/30 | 10 | 600 | 26 | 132 | 288 | 4 | 0.18 | 0 |
| 5 | Ephraim Waite | 30/30/30 | 10 | 1050 | 30 | 153 | 288 | 5 | 0.18 | 0 |
| 6 | The Colour Out of Space | 30/30/30 | 10 | 1300 | 84 | 377 | 304 | 5 | 0.41 | 0 |
| 7 | The Hound | 30/30/30 | 10 | 1450 | 29 | 262 | 320 | 5 | 0.27 | 0 |
| 8 | Keziah Mason | 30/30/30 | 10 | 1600 | 38 | 157 | 320 | 5 | 0.16 | 0 |
| 9 | The Unnamable | 30/30/30 | 10 | 2000 | 43 | 302 | 336 | 6 | 0.26 | 0 |
| 10 | The Black Man | 30/30/30 | 10 | 2900 | 54 | 186 | 336 | 6 | 0.16 | 0 |
| 11 | The Haunter of the Dark | 30/30/30 | 10 | 1050 | 188 | 943 | 352 | 6 | 0.79 | 0 |
| 12 | The Gorgon of Medusa's Coil | 30/30/30 | 10 | 1600 | 37 | 325 | 352 | 7 | 0.24 | 0 |
| 13 | The Terrible Old Man | 30/30/30 | 10 | 1650 | 25 | 255 | 368 | 7 | 0.18 | 0 |
| 14 | Simon Orne | 30/30/30 | 10 | 1700 | 27 | 209 | 368 | 7 | 0.15 | 0 |
| 15 | Edward Hutchinson | 30/30/30 | 10 | 1750 | 26 | 350 | 384 | 7 | 0.24 | 0 |
| 16 | Lilith | 30/30/30 | 10 | 1900 | 34 | 403 | 384 | 8 | 0.25 | 0 |
| 17 | The Shunned House Entity | 30/30/30 | 10 | 1950 | 23 | 371 | 400 | 8 | 0.22 | 0 |
| 18 | Joseph Curwen | 30/30/30 | 10 | 2200 | 30 | 429 | 400 | 8 | 0.26 | 0 |
| 19 | Wilbur Whateley | 30/30/30 | 10 | 2400 | 41 | 501 | 416 | 8 | 0.29 | 0 |
| 20 | The Dunwich Horror | 30/30/30 | 10 | 2950 | 38 | 475 | 416 | 9 | 0.25 | 0 |
| 21 | The Whisperer in Akeley's Chair | 30/30/30 | 10 | 3150 | 48 | 478 | 432 | 9 | 0.24 | 0 |
| 22 | The Horror at Martin's Beach | 30/30/30 | 10 | 3700 | 50 | 378 | 432 | 9 | 0.19 | 0 |
| 23 | Mother Hydra | 30/30/30 | 10 | 2450 | 31 | 261 | 400 | 10 | 0.13 | 0 |
| 24 | Father Dagon | 30/30/30 | 10 | 2550 | 32 | 280 | 400 | 10 | 0.14 | 0 |
| 25 | Hypnos | 30/30/30 | 10 | 2900 | 42 | 348 | 448 | 10 | 0.16 | 0 |
| 26 | The Colossus Beneath the Pyramids | 30/30/30 | 10 | 3950 | 49 | 686 | 480 | 10 | 0.29 | 0 |
| 27 | High Priest Not to Be Described | 30/30/30 | 10 | 5000 | 60 | 432 | 496 | 10 | 0.17 | 0 |
| 28 | Yeb | 30/30/30 | 10 | 4200 | 48 | 768 | 480 | 10 | 0.32 | 0 |
| 29 | Yig | 30/30/30 | 10 | 4300 | 56 | 938 | 480 | 10 | 0.39 | 0 |
| 30 | Tsathoggua | 30/30/30 | 10 | 4350 | 70 | 799 | 480 | 10 | 0.33 | 0 |
| 31 | Nug | 30/30/30 | 10 | 4500 | 58 | 1041 | 480 | 10 | 0.43 | 0 |
| 32 | Bokrug | 30/30/30 | 10 | 4550 | 66 | 724 | 480 | 10 | 0.30 | 0 |
| 33 | The Great Ones | 30/30/30 | 10 | 4650 | 53 | 810 | 480 | 10 | 0.34 | 0 |
| 34 | Rhan-Tegoth | 30/30/30 | 10 | 5100 | 65 | 817 | 480 | 10 | 0.34 | 0 |
| 35 | Cthulhu | 30/30/30 | 10 | 6050 | 107 | 1284 | 480 | 10 | 0.53 | 0 |
| 36 | Ghatanothoa | 30/30/30 | 10 | 6050 | 124 | 683 | 480 | 10 | 0.28 | 0 |
| 37 | Hastur | 30/30/30 | 10 | 7700 | 92 | 865 | 480 | 10 | 0.36 | 0 |
| 38 | Zkauba the Wizard | 30/30/30 | 10 | 4150 | 69 | 848 | 512 | 10 | 0.33 | 0 |
| 39 | The Thing Beyond Erich Zann's Window | 30/30/30 | 10 | 5500 | 59 | 819 | 528 | 10 | 0.31 | 0 |
| 40 | The Other Gods | 30/30/30 | 10 | 3700 | 40 | 896 | 512 | 10 | 0.35 | 0 |
| 41 | The Daemon Pipers | 30/30/30 | 10 | 3900 | 46 | 913 | 512 | 10 | 0.36 | 0 |
| 42 | Nyarlathotep | 30/30/30 | 10 | 5150 | 105 | 578 | 512 | 10 | 0.23 | 0 |
| 43 | The Ancient Ones | 30/30/30 | 10 | 5750 | 65 | 548 | 512 | 10 | 0.21 | 0 |
| 44 | Yog-Sothoth | 30/30/30 | 10 | 6100 | 105 | 719 | 512 | 10 | 0.28 | 0 |
| 45 | 'Umr at-Tawil | 30/30/30 | 10 | 6350 | 73 | 600 | 512 | 10 | 0.23 | 0 |
| 46 | Shub-Niggurath | 30/30/30 | 10 | 7650 | 132 | 725 | 512 | 10 | 0.28 | 0 |
| 47 | Azathoth | 30/30/30 | 10 | 15075 | 287 | 2681 | 512 | 10 | 1.05 | 0 |

## The opening

The same bot against the horrors of the first hours (the hub about the first Elder Sign, and Arkham), at the standing a new
player has there: only those two realms' lesser foes (60% of them, in step) and their own bosses before it have
given Echoes and star-stones. Each may cost at most 1.5 lives; the Colour is capped at 1.3 lives.

| # | Boss | Vig/End/Might | Cane + | Boss health | Seconds | Taken | Our health | Doses | Lives | Deaths |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Dr. Muñoz | 1/0/1 | 0 | 750 | 48 | 187 | 176 | 4 | 0.41 | 0 |
| 2 | Charles le Sorcier | 3/1/3 | 1 | 800 | 45 | 210 | 208 | 4 | 0.39 | 0 |
| 3 | The Outsider | 4/2/4 | 2 | 1150 | 41 | 192 | 224 | 4 | 0.33 | 0 |
| 4 | Brown Jenkin | 5/2/4 | 2 | 600 | 46 | 183 | 240 | 4 | 0.29 | 0 |
| 5 | Ephraim Waite | 5/2/5 | 3 | 1050 | 43 | 307 | 240 | 5 | 0.43 | 0 |
| 6 | The Colour Out of Space | 6/3/5 | 3 | 1300 | 112 | 487 | 256 | 5 | 0.63 | 0 |
| 7 | The Hound | 7/3/6 | 4 | 1450 | 42 | 292 | 272 | 5 | 0.36 | 0 |
| 8 | Keziah Mason | 7/3/7 | 4 | 1600 | 70 | 337 | 272 | 5 | 0.41 | 0 |
| 9 | The Unnamable | 8/3/7 | 4 | 2000 | 47 | 409 | 288 | 6 | 0.42 | 0 |
| 10 | The Black Man | 8/4/7 | 5 | 2900 | 79 | 381 | 288 | 6 | 0.39 | 0 |
