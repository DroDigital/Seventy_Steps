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
- Every horror is calibrated to one band of challenge at its standing, rising by when it is met (about 0.3 lives for the first to 0.75 for the last, a little more for the great fights, with eight doses; 2026-11-29: with ten, every fight from the twentieth on is 8 to 16% lighter, and Cthulhu was lifted to stay in its band).
- No horror is easy (2026-12-05, the soulslike's contract): one recalibrated as it is modelled costs at least 0.35 lives for the first met, rising to 0.55 for the last, at its standing, and gives no pause in its pattern to heal in (Dr. Muñoz, The Hound, Charles le Sorcier, The Outsider, Keziah Mason, Brown Jenkin, The Black Man, The Colossus Beneath the Pyramids, Hypnos, High Priest Not to Be Described, Rhan-Tegoth, Ghatanothoa, Cthulhu, Hastur, Zkauba the Wizard, The Thing Beyond Erich Zann's Window, 'Umr at-Tawil).
- No true combos (2026-12-04, `systems/escape.ts`, in place of 2026-11-29's mercy after any blow): a foe's blow that staggers the investigator lets no other land until the stagger is over and 18 frames more; a blow that only hurts buys nothing.
- **Seconds** is how long the boss took with this bot's choices; actual players' fight times will differ.
- **Lives** is the damage taken against the health a person has there and the Reagent they carry there (4 doses of 40% at the start, a vial more as the horrors fall, to 10):
  1 is the equivalent of all of it. A selected dodge can fail to start or avoid damage, and a value above 1 exceeds the carried healing
  in this simulation; these raw costs are never divided by the scaling factors.
- Ghatanothoa is fought with the gaze waived (its seconds scaled by the half of a fight in its sight), Shub-Niggurath with
  its roots down (forty seconds more, to cut them), and the Great Ones and 'Umr at-Tawil with the void under their hidden
  platforms shut (a person with insight keeps to the platforms): the bot plays those badly. The Haunter of the Dark is hurt
  only by lamplight: the bot lures it to a lamp, as a person does (2026-12-19). Azathoth is exempt from the bot's time and pressure bands:
  its increased health is deliberate; it may cost at most 3 lives at its standing, and must cost the most of any.
- Dagon and Hydra share one encounter. Their individual rows are supplemental; `tests/seaBosses.test.ts` also checks both together at the expected standing, including combined time and damage against one healing inventory. Solo pressure floors are lower for these two members, while their upper limits remain in force. They take turns: the second begins a blow only 48 frames after the first's has ended, and after every 3 blows between them both hold back for 150 frames (2026-11-29).


| # | Boss | Vig/End/Might | Cane + | Boss health | Seconds | Taken | Our health | Doses | Lives | Deaths |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Dr. Muñoz | 1/0/1 | 0 | 900 | 58 | 186 | 176 | 4 | 0.41 | 0 |
| 2 | Charles le Sorcier | 3/1/3 | 1 | 950 | 73 | 289 | 208 | 4 | 0.54 | 0 |
| 3 | The Outsider | 4/2/4 | 2 | 1150 | 40 | 233 | 224 | 4 | 0.40 | 0 |
| 4 | Brown Jenkin | 5/2/4 | 2 | 600 | 80 | 384 | 240 | 4 | 0.62 | 0 |
| 5 | Ephraim Waite | 5/2/5 | 3 | 1050 | 38 | 221 | 240 | 5 | 0.31 | 0 |
| 6 | The Colour Out of Space | 6/3/5 | 3 | 1300 | 112 | 574 | 256 | 5 | 0.75 | 0 |
| 7 | The Hound | 7/3/6 | 4 | 1450 | 44 | 388 | 272 | 5 | 0.48 | 0 |
| 8 | Keziah Mason | 7/3/7 | 4 | 1600 | 44 | 362 | 272 | 5 | 0.44 | 0 |
| 9 | The Unnamable | 8/3/7 | 4 | 2000 | 73 | 510 | 288 | 6 | 0.52 | 0 |
| 10 | The Black Man | 8/4/7 | 5 | 2500 | 85 | 611 | 288 | 6 | 0.62 | 0 |
| 11 | The Haunter of the Dark | 9/4/8 | 5 | 1550 | 31 | 321 | 304 | 6 | 0.31 | 0 |
| 12 | The Gorgon of Medusa's Coil | 9/4/9 | 5 | 1600 | 43 | 354 | 304 | 7 | 0.31 | 0 |
| 13 | The Terrible Old Man | 10/5/9 | 5 | 1650 | 37 | 364 | 320 | 7 | 0.30 | 0 |
| 14 | Simon Orne | 10/5/10 | 5 | 1700 | 50 | 328 | 320 | 7 | 0.27 | 0 |
| 15 | Edward Hutchinson | 11/5/10 | 5 | 1750 | 41 | 468 | 336 | 7 | 0.37 | 0 |
| 16 | Lilith | 11/5/11 | 5 | 1900 | 54 | 512 | 336 | 8 | 0.36 | 0 |
| 17 | The Shunned House Entity | 12/6/11 | 5 | 1950 | 39 | 582 | 352 | 8 | 0.39 | 0 |
| 18 | Joseph Curwen | 12/6/12 | 5 | 2200 | 58 | 585 | 352 | 8 | 0.40 | 0 |
| 19 | Wilbur Whateley | 13/6/12 | 5 | 2400 | 72 | 675 | 368 | 8 | 0.44 | 0 |
| 20 | The Dunwich Horror | 13/6/13 | 5 | 2950 | 56 | 718 | 368 | 9 | 0.42 | 0 |
| 21 | The Whisperer in Akeley's Chair | 14/6/13 | 5 | 3150 | 57 | 558 | 384 | 9 | 0.32 | 0 |
| 22 | The Horror at Martin's Beach | 14/7/13 | 5 | 3700 | 75 | 750 | 384 | 9 | 0.42 | 0 |
| 23 | Father Dagon | 12/6/11 | 5 | 1200 | 51 | 392 | 352 | 10 | 0.22 | 0 |
| 24 | Mother Hydra | 12/6/11 | 5 | 2100 | 49 | 525 | 352 | 10 | 0.30 | 0 |
| 25 | Hypnos | 15/7/15 | 5 | 3400 | 68 | 913 | 400 | 10 | 0.46 | 0 |
| 26 | The Colossus Beneath the Pyramids | 17/8/16 | 5 | 3950 | 76 | 1252 | 432 | 10 | 0.58 | 0 |
| 27 | High Priest Not to Be Described | 18/9/18 | 5 | 4300 | 71 | 1089 | 448 | 10 | 0.49 | 0 |
| 28 | Cthulhu | 17/8/16 | 5 | 2800 | 120 | 1439 | 432 | 10 | 0.67 | 0 |
| 29 | Yig | 17/8/16 | 5 | 2900 | 115 | 1814 | 432 | 10 | 0.84 | 0 |
| 30 | Yeb | 17/8/16 | 5 | 4200 | 103 | 1253 | 432 | 10 | 0.58 | 0 |
| 31 | Tsathoggua | 17/8/16 | 5 | 4350 | 107 | 875 | 432 | 10 | 0.41 | 0 |
| 32 | Nug | 17/8/16 | 5 | 4500 | 83 | 999 | 432 | 10 | 0.46 | 0 |
| 33 | Bokrug | 17/8/16 | 5 | 4550 | 119 | 1284 | 432 | 10 | 0.59 | 0 |
| 34 | The Great Ones | 17/8/16 | 5 | 4650 | 86 | 1315 | 432 | 10 | 0.61 | 0 |
| 35 | Rhan-Tegoth | 17/8/16 | 5 | 5100 | 107 | 1230 | 432 | 10 | 0.57 | 0 |
| 36 | Ghatanothoa | 17/8/16 | 5 | 5800 | 219 | 1724 | 432 | 10 | 0.80 | 0 |
| 37 | Hastur | 17/8/16 | 5 | 7700 | 183 | 1547 | 432 | 10 | 0.72 | 0 |
| 38 | Zkauba the Wizard | 19/9/19 | 5 | 4150 | 117 | 1327 | 464 | 10 | 0.57 | 0 |
| 39 | The Thing Beyond Erich Zann's Window | 20/9/19 | 5 | 5000 | 88 | 1264 | 480 | 10 | 0.53 | 0 |
| 40 | The Other Gods | 19/9/19 | 5 | 3700 | 57 | 713 | 464 | 10 | 0.31 | 0 |
| 41 | The Daemon Pipers | 19/9/19 | 5 | 3900 | 60 | 833 | 464 | 10 | 0.36 | 0 |
| 42 | Nyarlathotep | 19/9/19 | 5 | 5150 | 232 | 1357 | 464 | 10 | 0.59 | 0 |
| 43 | The Ancient Ones | 19/9/19 | 5 | 5750 | 83 | 618 | 464 | 10 | 0.27 | 0 |
| 44 | Yog-Sothoth | 19/9/19 | 5 | 6100 | 211 | 1406 | 464 | 10 | 0.61 | 0 |
| 45 | 'Umr at-Tawil | 19/9/19 | 5 | 6350 | 206 | 2006 | 464 | 10 | 0.86 | 0 |
| 46 | Shub-Niggurath | 19/9/19 | 5 | 7650 | 188 | 1214 | 464 | 10 | 0.52 | 0 |
| 47 | Azathoth | 19/9/19 | 5 | 15075 | 425 | 3257 | 464 | 10 | 1.40 | 0 |

Bounds held by the test: each non-exempt boss finishes within 6 to 450 seconds, and costs at most 1.5 lives (a colossus, 2; a Great Old One or an Outer God, 1.35), and the bot does not die, subject to the named pressure exceptions below.
Each tier has its band: a named horror takes 14 to 90 seconds and costs 0.15 to 0.8 lives; one of the 17 great fights takes 35 to 170 seconds and costs 0.4 to 1 lives. Named exceptions are brown jenkin 14–120 seconds; colossus pyramids 14–110 seconds; daemon pipers 14–145 seconds; zkauba 14–130 seconds; hypnos 14–120 seconds; mother hydra 0.15–1 lives; father dagon 0.15–1 lives; ghatanothoa 35–330 seconds; nyarlathotep 35–430 seconds 0.4–1.1 lives; shub niggurath 35–250 seconds 0.4–1.1 lives; hastur 35–240 seconds; other gods 14–120 seconds; ancient ones 14–120 seconds; yog sothoth 35–400 seconds 0.4–1.1 lives; umr at tawil 35–220 seconds 0.3–1 lives; colour out of space 14–135 seconds 0.15–1 lives. Yog-Sothoth is additionally capped at 1.1 lives at its expected standing.

## At the cap

The same bot, from 9 starts (6 to 14 metres off), with every level bought (30 Vigour, 30 Endurance, 30 Might, which give 640 health, 340 stamina and blows of 1.96) and the cane at +10. The horrors are as they are at the standing, and every level counts (2026-12-04: the measure that held a person to a horror's standing is gone; as in the soulslikes, a person who levels past the road makes a horror easier by their own choice): this table is how far the levels carry them. **Our health** is their whole health, and the lives are weighed against it. Dagon and Hydra's combined encounter is additionally bounded in `tests/seaBosses.test.ts`.

| # | Boss | Vig/End/Might | Cane + | Boss health | Seconds | Taken | Our health | Doses | Lives | Deaths |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Dr. Muñoz | 30/30/30 | 10 | 900 | 6 | 43 | 640 | 4 | 0.03 | 0 |
| 2 | Charles le Sorcier | 30/30/30 | 10 | 950 | 11 | 75 | 640 | 4 | 0.04 | 0 |
| 3 | The Outsider | 30/30/30 | 10 | 1150 | 6 | 15 | 640 | 4 | 0.01 | 0 |
| 4 | Brown Jenkin | 30/30/30 | 10 | 600 | 5 | 24 | 640 | 4 | 0.01 | 0 |
| 5 | Ephraim Waite | 30/30/30 | 10 | 1050 | 10 | 53 | 640 | 5 | 0.03 | 0 |
| 6 | The Colour Out of Space | 30/30/30 | 10 | 1300 | 9 | 70 | 640 | 5 | 0.04 | 0 |
| 7 | The Hound | 30/30/30 | 10 | 1450 | 8 | 75 | 640 | 5 | 0.04 | 0 |
| 8 | Keziah Mason | 30/30/30 | 10 | 1600 | 8 | 75 | 640 | 5 | 0.04 | 0 |
| 9 | The Unnamable | 30/30/30 | 10 | 2000 | 10 | 52 | 640 | 6 | 0.02 | 0 |
| 10 | The Black Man | 30/30/30 | 10 | 2500 | 17 | 122 | 640 | 6 | 0.06 | 0 |
| 11 | The Haunter of the Dark | 30/30/30 | 10 | 1550 | 12 | 57 | 640 | 6 | 0.03 | 0 |
| 12 | The Gorgon of Medusa's Coil | 30/30/30 | 10 | 1600 | 18 | 143 | 640 | 7 | 0.06 | 0 |
| 13 | The Terrible Old Man | 30/30/30 | 10 | 1650 | 11 | 38 | 640 | 7 | 0.02 | 0 |
| 14 | Simon Orne | 30/30/30 | 10 | 1700 | 12 | 88 | 640 | 7 | 0.04 | 0 |
| 15 | Edward Hutchinson | 30/30/30 | 10 | 1750 | 13 | 157 | 640 | 7 | 0.06 | 0 |
| 16 | Lilith | 30/30/30 | 10 | 1900 | 13 | 130 | 640 | 8 | 0.05 | 0 |
| 17 | The Shunned House Entity | 30/30/30 | 10 | 1950 | 10 | 125 | 640 | 8 | 0.05 | 0 |
| 18 | Joseph Curwen | 30/30/30 | 10 | 2200 | 19 | 275 | 640 | 8 | 0.10 | 0 |
| 19 | Wilbur Whateley | 30/30/30 | 10 | 2400 | 18 | 268 | 640 | 8 | 0.10 | 0 |
| 20 | The Dunwich Horror | 30/30/30 | 10 | 2950 | 20 | 199 | 640 | 9 | 0.07 | 0 |
| 21 | The Whisperer in Akeley's Chair | 30/30/30 | 10 | 3150 | 26 | 193 | 640 | 9 | 0.07 | 0 |
| 22 | The Horror at Martin's Beach | 30/30/30 | 10 | 3700 | 28 | 207 | 640 | 9 | 0.07 | 0 |
| 23 | Father Dagon | 30/30/30 | 10 | 1200 | 9 | 63 | 640 | 10 | 0.02 | 0 |
| 24 | Mother Hydra | 30/30/30 | 10 | 2100 | 13 | 179 | 640 | 10 | 0.06 | 0 |
| 25 | Hypnos | 30/30/30 | 10 | 3400 | 47 | 734 | 640 | 10 | 0.23 | 0 |
| 26 | The Colossus Beneath the Pyramids | 30/30/30 | 10 | 3950 | 31 | 638 | 640 | 10 | 0.20 | 0 |
| 27 | High Priest Not to Be Described | 30/30/30 | 10 | 4300 | 34 | 606 | 640 | 10 | 0.19 | 0 |
| 28 | Cthulhu | 30/30/30 | 10 | 2800 | 56 | 629 | 640 | 10 | 0.20 | 0 |
| 29 | Yig | 30/30/30 | 10 | 2900 | 20 | 358 | 640 | 10 | 0.11 | 0 |
| 30 | Yeb | 30/30/30 | 10 | 4200 | 33 | 504 | 640 | 10 | 0.16 | 0 |
| 31 | Tsathoggua | 30/30/30 | 10 | 4350 | 44 | 376 | 640 | 10 | 0.12 | 0 |
| 32 | Nug | 30/30/30 | 10 | 4500 | 36 | 768 | 640 | 10 | 0.24 | 0 |
| 33 | Bokrug | 30/30/30 | 10 | 4550 | 40 | 589 | 640 | 10 | 0.18 | 0 |
| 34 | The Great Ones | 30/30/30 | 10 | 4650 | 37 | 740 | 640 | 10 | 0.23 | 0 |
| 35 | Rhan-Tegoth | 30/30/30 | 10 | 5100 | 45 | 646 | 640 | 10 | 0.20 | 0 |
| 36 | Ghatanothoa | 30/30/30 | 10 | 5800 | 78 | 467 | 640 | 10 | 0.15 | 0 |
| 37 | Hastur | 30/30/30 | 10 | 7700 | 64 | 795 | 640 | 10 | 0.25 | 0 |
| 38 | Zkauba the Wizard | 30/30/30 | 10 | 4150 | 43 | 556 | 640 | 10 | 0.17 | 0 |
| 39 | The Thing Beyond Erich Zann's Window | 30/30/30 | 10 | 5000 | 35 | 655 | 640 | 10 | 0.20 | 0 |
| 40 | The Other Gods | 30/30/30 | 10 | 3700 | 25 | 326 | 640 | 10 | 0.10 | 0 |
| 41 | The Daemon Pipers | 30/30/30 | 10 | 3900 | 28 | 376 | 640 | 10 | 0.12 | 0 |
| 42 | Nyarlathotep | 30/30/30 | 10 | 5150 | 59 | 351 | 640 | 10 | 0.11 | 0 |
| 43 | The Ancient Ones | 30/30/30 | 10 | 5750 | 44 | 508 | 640 | 10 | 0.16 | 0 |
| 44 | Yog-Sothoth | 30/30/30 | 10 | 6100 | 65 | 376 | 640 | 10 | 0.12 | 0 |
| 45 | 'Umr at-Tawil | 30/30/30 | 10 | 6350 | 74 | 707 | 640 | 10 | 0.22 | 0 |
| 46 | Shub-Niggurath | 30/30/30 | 10 | 7650 | 104 | 646 | 640 | 10 | 0.20 | 0 |
| 47 | Azathoth | 30/30/30 | 10 | 15075 | 170 | 1281 | 640 | 10 | 0.40 | 0 |

## The opening

The same bot against the horrors of the first hours (the hub about the first Elder Sign, and Arkham), at the standing a new
player has there: only those two realms' lesser foes (60% of them, in step) and their own bosses before it have
given Echoes and star-stones. Each may cost at most 1.5 lives; the Colour is capped at 1.3 lives.

| # | Boss | Vig/End/Might | Cane + | Boss health | Seconds | Taken | Our health | Doses | Lives | Deaths |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Dr. Muñoz | 1/0/1 | 0 | 900 | 58 | 186 | 176 | 4 | 0.41 | 0 |
| 2 | Charles le Sorcier | 3/1/3 | 1 | 950 | 73 | 289 | 208 | 4 | 0.54 | 0 |
| 3 | The Outsider | 4/2/4 | 2 | 1150 | 40 | 233 | 224 | 4 | 0.40 | 0 |
| 4 | Brown Jenkin | 5/2/4 | 2 | 600 | 80 | 384 | 240 | 4 | 0.62 | 0 |
| 5 | Ephraim Waite | 5/2/5 | 3 | 1050 | 38 | 221 | 240 | 5 | 0.31 | 0 |
| 6 | The Colour Out of Space | 6/3/5 | 3 | 1300 | 112 | 574 | 256 | 5 | 0.75 | 0 |
| 7 | The Hound | 7/3/6 | 4 | 1450 | 44 | 388 | 272 | 5 | 0.48 | 0 |
| 8 | Keziah Mason | 7/3/7 | 4 | 1600 | 44 | 362 | 272 | 5 | 0.44 | 0 |
| 9 | The Unnamable | 8/3/7 | 4 | 2000 | 73 | 510 | 288 | 6 | 0.52 | 0 |
| 10 | The Black Man | 8/4/7 | 5 | 2500 | 85 | 611 | 288 | 6 | 0.62 | 0 |
