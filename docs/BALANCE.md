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
- No horror is easy (2026-12-05, the soulslike's contract): one recalibrated as it is modelled costs at least 0.35 lives for the first met, rising to 0.55 for the last, at its standing, and gives no pause in its pattern to heal in (Dr. Muñoz, The Hound, Charles le Sorcier, The Outsider, Keziah Mason, Brown Jenkin, The Black Man, The Colossus Beneath the Pyramids, Hypnos, High Priest Not to Be Described, Rhan-Tegoth, Ghatanothoa, Cthulhu, Hastur, The Other Gods, Shub-Niggurath, The Ancient Ones, The Daemon Pipers, Yog-Sothoth, Azathoth, Zkauba the Wizard, The Thing Beyond Erich Zann's Window, 'Umr at-Tawil, Nyarlathotep).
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
| 1 | Dr. Muñoz | 1/0/1 | 0 | 900 | 56 | 241 | 176 | 4 | 0.53 | 0 |
| 2 | Charles le Sorcier | 3/1/3 | 1 | 950 | 57 | 287 | 208 | 4 | 0.53 | 0 |
| 3 | The Outsider | 4/2/4 | 2 | 1150 | 40 | 256 | 224 | 4 | 0.44 | 0 |
| 4 | Brown Jenkin | 5/2/4 | 2 | 600 | 43 | 194 | 240 | 4 | 0.31 | 0 |
| 5 | Ephraim Waite | 5/2/5 | 3 | 1050 | 40 | 191 | 240 | 5 | 0.26 | 0 |
| 6 | The Colour Out of Space | 6/3/5 | 3 | 1300 | 106 | 606 | 256 | 5 | 0.79 | 0 |
| 7 | The Hound | 7/3/6 | 4 | 1450 | 43 | 260 | 272 | 5 | 0.32 | 0 |
| 8 | Keziah Mason | 7/3/7 | 4 | 1600 | 37 | 343 | 272 | 5 | 0.42 | 0 |
| 9 | The Unnamable | 8/3/7 | 4 | 2000 | 58 | 471 | 288 | 6 | 0.48 | 0 |
| 10 | The Black Man | 8/4/7 | 5 | 2500 | 106 | 735 | 288 | 6 | 0.75 | 0 |
| 11 | The Haunter of the Dark | 9/4/8 | 5 | 1550 | 32 | 273 | 304 | 6 | 0.26 | 0 |
| 12 | The Gorgon of Medusa's Coil | 9/4/9 | 5 | 1600 | 63 | 575 | 304 | 7 | 0.50 | 0 |
| 13 | The Terrible Old Man | 10/5/9 | 5 | 1650 | 41 | 496 | 320 | 7 | 0.41 | 0 |
| 14 | Simon Orne | 10/5/10 | 5 | 1700 | 47 | 417 | 320 | 7 | 0.34 | 0 |
| 15 | Edward Hutchinson | 11/5/10 | 5 | 1750 | 52 | 524 | 336 | 7 | 0.41 | 0 |
| 16 | Lilith | 11/5/11 | 5 | 1900 | 56 | 618 | 336 | 8 | 0.44 | 0 |
| 17 | The Shunned House Entity | 12/6/11 | 5 | 1950 | 37 | 575 | 352 | 8 | 0.39 | 0 |
| 18 | Joseph Curwen | 12/6/12 | 5 | 2200 | 45 | 548 | 352 | 8 | 0.37 | 0 |
| 19 | Wilbur Whateley | 13/6/12 | 5 | 2400 | 64 | 749 | 368 | 8 | 0.48 | 0 |
| 20 | The Dunwich Horror | 13/6/13 | 5 | 2950 | 62 | 713 | 368 | 9 | 0.42 | 0 |
| 21 | The Whisperer in Akeley's Chair | 14/6/13 | 5 | 3150 | 58 | 421 | 384 | 9 | 0.24 | 0 |
| 22 | The Horror at Martin's Beach | 14/7/13 | 5 | 3700 | 70 | 499 | 384 | 9 | 0.28 | 0 |
| 23 | Father Dagon | 12/6/11 | 5 | 1200 | 40 | 345 | 352 | 10 | 0.20 | 0 |
| 24 | Mother Hydra | 12/6/11 | 5 | 2100 | 43 | 447 | 352 | 10 | 0.25 | 0 |
| 25 | Hypnos | 15/7/15 | 5 | 3400 | 123 | 1777 | 400 | 10 | 0.89 | 0 |
| 26 | The Colossus Beneath the Pyramids | 17/8/16 | 5 | 3950 | 76 | 1309 | 432 | 10 | 0.61 | 0 |
| 27 | High Priest Not to Be Described | 18/9/18 | 5 | 4300 | 76 | 1241 | 448 | 10 | 0.55 | 0 |
| 28 | Cthulhu | 17/8/16 | 5 | 2800 | 128 | 1492 | 432 | 10 | 0.69 | 0 |
| 29 | Yig | 17/8/16 | 5 | 2900 | 127 | 2809 | 432 | 10 | 1.30 | 0 |
| 30 | Yeb | 17/8/16 | 5 | 4200 | 78 | 1214 | 432 | 10 | 0.56 | 0 |
| 31 | Tsathoggua | 17/8/16 | 5 | 4350 | 110 | 1068 | 432 | 10 | 0.49 | 0 |
| 32 | Nug | 17/8/16 | 5 | 4500 | 111 | 1334 | 432 | 10 | 0.62 | 0 |
| 33 | Bokrug | 17/8/16 | 5 | 4550 | 98 | 1258 | 432 | 10 | 0.58 | 0 |
| 34 | The Great Ones | 17/8/16 | 5 | 4650 | 87 | 1121 | 432 | 10 | 0.52 | 0 |
| 35 | Rhan-Tegoth | 17/8/16 | 5 | 5100 | 121 | 1516 | 432 | 10 | 0.70 | 0 |
| 36 | Ghatanothoa | 17/8/16 | 5 | 5800 | 206 | 1499 | 432 | 10 | 0.69 | 0 |
| 37 | Hastur | 17/8/16 | 5 | 7700 | 175 | 1582 | 432 | 10 | 0.73 | 0 |
| 38 | Zkauba the Wizard | 19/9/19 | 5 | 4150 | 95 | 1265 | 464 | 10 | 0.55 | 0 |
| 39 | The Thing Beyond Erich Zann's Window | 20/10/19 | 5 | 5000 | 80 | 1667 | 480 | 10 | 0.69 | 0 |
| 40 | The Daemon Pipers | 19/9/19 | 5 | 3900 | 71 | 1574 | 464 | 10 | 0.68 | 0 |
| 41 | The Other Gods | 19/9/19 | 5 | 4600 | 109 | 1609 | 464 | 10 | 0.69 | 0 |
| 42 | Nyarlathotep | 19/9/19 | 5 | 5150 | 202 | 1427 | 464 | 10 | 0.62 | 0 |
| 43 | The Ancient Ones | 19/9/19 | 5 | 5750 | 87 | 983 | 464 | 10 | 0.42 | 0 |
| 44 | Yog-Sothoth | 19/9/19 | 5 | 6100 | 235 | 1919 | 464 | 10 | 0.83 | 0 |
| 45 | 'Umr at-Tawil | 19/9/19 | 5 | 6350 | 182 | 1563 | 464 | 10 | 0.67 | 0 |
| 46 | Shub-Niggurath | 19/9/19 | 5 | 7650 | 203 | 1774 | 464 | 10 | 0.76 | 0 |
| 47 | Azathoth | 19/9/19 | 5 | 15075 | 400 | 3862 | 464 | 10 | 1.66 | 0 |

Until the rebalance (2026-12-23, `LOOSE` in `tests/balanceModel.ts`) the test lets a fight go 2 times past every bound of time and lives below, and holds only that each horror can be beaten and the bot does not die as strictly as before.

Bounds held by the test: each non-exempt boss finishes within 6 to 450 seconds, and costs at most 1.5 lives (a colossus, 2; a Great Old One or an Outer God, 1.35), and the bot does not die, subject to the named pressure exceptions below.
Each tier has its band: a named horror takes 14 to 90 seconds and costs 0.15 to 0.8 lives; one of the 17 great fights takes 35 to 170 seconds and costs 0.4 to 1 lives. Named exceptions are brown jenkin 14–120 seconds; colossus pyramids 14–110 seconds; daemon pipers 14–145 seconds; zkauba 14–130 seconds; hypnos 14–120 seconds; wilbur whateley 14–120 seconds; mother hydra 0.15–1 lives; father dagon 0.15–1 lives; ghatanothoa 35–330 seconds; nyarlathotep 35–430 seconds 0.4–1.1 lives; shub niggurath 35–250 seconds 0.4–1.1 lives; hastur 35–240 seconds; other gods 14–120 seconds; ancient ones 14–120 seconds; yog sothoth 35–400 seconds 0.4–1.1 lives; umr at tawil 35–220 seconds 0.3–1 lives; colour out of space 14–135 seconds 0.15–1 lives. Yog-Sothoth is additionally capped at 1.1 lives at its expected standing.

## At the cap

The same bot, from 9 starts (6 to 14 metres off), with every level bought (30 Vigour, 30 Endurance, 30 Might, which give 640 health, 340 stamina and blows of 1.96) and the cane at +10. The horrors are as they are at the standing, and every level counts (2026-12-04: the measure that held a person to a horror's standing is gone; as in the soulslikes, a person who levels past the road makes a horror easier by their own choice): this table is how far the levels carry them. **Our health** is their whole health, and the lives are weighed against it. Dagon and Hydra's combined encounter is additionally bounded in `tests/seaBosses.test.ts`.

| # | Boss | Vig/End/Might | Cane + | Boss health | Seconds | Taken | Our health | Doses | Lives | Deaths |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Dr. Muñoz | 30/30/30 | 10 | 900 | 6 | 62 | 640 | 4 | 0.04 | 0 |
| 2 | Charles le Sorcier | 30/30/30 | 10 | 950 | 8 | 54 | 640 | 4 | 0.03 | 0 |
| 3 | The Outsider | 30/30/30 | 10 | 1150 | 7 | 17 | 640 | 4 | 0.01 | 0 |
| 4 | Brown Jenkin | 30/30/30 | 10 | 600 | 5 | 33 | 640 | 4 | 0.02 | 0 |
| 5 | Ephraim Waite | 30/30/30 | 10 | 1050 | 10 | 48 | 640 | 5 | 0.03 | 0 |
| 6 | The Colour Out of Space | 30/30/30 | 10 | 1300 | 9 | 70 | 640 | 5 | 0.04 | 0 |
| 7 | The Hound | 30/30/30 | 10 | 1450 | 9 | 97 | 640 | 5 | 0.05 | 0 |
| 8 | Keziah Mason | 30/30/30 | 10 | 1600 | 7 | 56 | 640 | 5 | 0.03 | 0 |
| 9 | The Unnamable | 30/30/30 | 10 | 2000 | 10 | 79 | 640 | 6 | 0.04 | 0 |
| 10 | The Black Man | 30/30/30 | 10 | 2500 | 18 | 138 | 640 | 6 | 0.06 | 0 |
| 11 | The Haunter of the Dark | 30/30/30 | 10 | 1550 | 12 | 63 | 640 | 6 | 0.03 | 0 |
| 12 | The Gorgon of Medusa's Coil | 30/30/30 | 10 | 1600 | 19 | 136 | 640 | 7 | 0.06 | 0 |
| 13 | The Terrible Old Man | 30/30/30 | 10 | 1650 | 11 | 62 | 640 | 7 | 0.03 | 0 |
| 14 | Simon Orne | 30/30/30 | 10 | 1700 | 11 | 65 | 640 | 7 | 0.03 | 0 |
| 15 | Edward Hutchinson | 30/30/30 | 10 | 1750 | 14 | 153 | 640 | 7 | 0.06 | 0 |
| 16 | Lilith | 30/30/30 | 10 | 1900 | 12 | 149 | 640 | 8 | 0.06 | 0 |
| 17 | The Shunned House Entity | 30/30/30 | 10 | 1950 | 11 | 207 | 640 | 8 | 0.08 | 0 |
| 18 | Joseph Curwen | 30/30/30 | 10 | 2200 | 13 | 150 | 640 | 8 | 0.06 | 0 |
| 19 | Wilbur Whateley | 30/30/30 | 10 | 2400 | 15 | 211 | 640 | 8 | 0.08 | 0 |
| 20 | The Dunwich Horror | 30/30/30 | 10 | 2950 | 19 | 199 | 640 | 9 | 0.07 | 0 |
| 21 | The Whisperer in Akeley's Chair | 30/30/30 | 10 | 3150 | 27 | 228 | 640 | 9 | 0.08 | 0 |
| 22 | The Horror at Martin's Beach | 30/30/30 | 10 | 3700 | 28 | 229 | 640 | 9 | 0.08 | 0 |
| 23 | Father Dagon | 30/30/30 | 10 | 1200 | 10 | 85 | 640 | 10 | 0.03 | 0 |
| 24 | Mother Hydra | 30/30/30 | 10 | 2100 | 12 | 160 | 640 | 10 | 0.05 | 0 |
| 25 | Hypnos | 30/30/30 | 10 | 3400 | 52 | 802 | 640 | 10 | 0.25 | 0 |
| 26 | The Colossus Beneath the Pyramids | 30/30/30 | 10 | 3950 | 33 | 561 | 640 | 10 | 0.18 | 0 |
| 27 | High Priest Not to Be Described | 30/30/30 | 10 | 4300 | 36 | 782 | 640 | 10 | 0.24 | 0 |
| 28 | Cthulhu | 30/30/30 | 10 | 2800 | 61 | 671 | 640 | 10 | 0.21 | 0 |
| 29 | Yig | 30/30/30 | 10 | 2900 | 18 | 298 | 640 | 10 | 0.09 | 0 |
| 30 | Yeb | 30/30/30 | 10 | 4200 | 32 | 591 | 640 | 10 | 0.18 | 0 |
| 31 | Tsathoggua | 30/30/30 | 10 | 4350 | 44 | 424 | 640 | 10 | 0.13 | 0 |
| 32 | Nug | 30/30/30 | 10 | 4500 | 37 | 701 | 640 | 10 | 0.22 | 0 |
| 33 | Bokrug | 30/30/30 | 10 | 4550 | 39 | 607 | 640 | 10 | 0.19 | 0 |
| 34 | The Great Ones | 30/30/30 | 10 | 4650 | 35 | 675 | 640 | 10 | 0.21 | 0 |
| 35 | Rhan-Tegoth | 30/30/30 | 10 | 5100 | 45 | 739 | 640 | 10 | 0.23 | 0 |
| 36 | Ghatanothoa | 30/30/30 | 10 | 5800 | 80 | 488 | 640 | 10 | 0.15 | 0 |
| 37 | Hastur | 30/30/30 | 10 | 7700 | 63 | 767 | 640 | 10 | 0.24 | 0 |
| 38 | Zkauba the Wizard | 30/30/30 | 10 | 4150 | 43 | 567 | 640 | 10 | 0.18 | 0 |
| 39 | The Thing Beyond Erich Zann's Window | 30/30/30 | 10 | 5000 | 37 | 780 | 640 | 10 | 0.24 | 0 |
| 40 | The Daemon Pipers | 30/30/30 | 10 | 3900 | 31 | 597 | 640 | 10 | 0.19 | 0 |
| 41 | The Other Gods | 30/30/30 | 10 | 4600 | 36 | 528 | 640 | 10 | 0.16 | 0 |
| 42 | Nyarlathotep | 30/30/30 | 10 | 5150 | 60 | 325 | 640 | 10 | 0.10 | 0 |
| 43 | The Ancient Ones | 30/30/30 | 10 | 5750 | 52 | 922 | 640 | 10 | 0.29 | 0 |
| 44 | Yog-Sothoth | 30/30/30 | 10 | 6100 | 80 | 544 | 640 | 10 | 0.17 | 0 |
| 45 | 'Umr at-Tawil | 30/30/30 | 10 | 6350 | 94 | 941 | 640 | 10 | 0.29 | 0 |
| 46 | Shub-Niggurath | 30/30/30 | 10 | 7650 | 107 | 667 | 640 | 10 | 0.21 | 0 |
| 47 | Azathoth | 30/30/30 | 10 | 15075 | 168 | 1446 | 640 | 10 | 0.45 | 0 |

## The opening

The same bot against the horrors of the first hours (the hub about the first Elder Sign, and Arkham), at the standing a new
player has there: only those two realms' lesser foes (60% of them, in step) and their own bosses before it have
given Echoes and star-stones. Each may cost at most 1.5 lives; the Colour is capped at 1.3 lives.

| # | Boss | Vig/End/Might | Cane + | Boss health | Seconds | Taken | Our health | Doses | Lives | Deaths |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Dr. Muñoz | 1/0/1 | 0 | 900 | 56 | 241 | 176 | 4 | 0.53 | 0 |
| 2 | Charles le Sorcier | 3/1/3 | 1 | 950 | 57 | 287 | 208 | 4 | 0.53 | 0 |
| 3 | The Outsider | 4/2/4 | 2 | 1150 | 40 | 256 | 224 | 4 | 0.44 | 0 |
| 4 | Brown Jenkin | 5/2/4 | 2 | 600 | 43 | 194 | 240 | 4 | 0.31 | 0 |
| 5 | Ephraim Waite | 5/2/5 | 3 | 1050 | 40 | 191 | 240 | 5 | 0.26 | 0 |
| 6 | The Colour Out of Space | 6/3/5 | 3 | 1300 | 106 | 606 | 256 | 5 | 0.79 | 0 |
| 7 | The Hound | 7/3/6 | 4 | 1450 | 43 | 260 | 272 | 5 | 0.32 | 0 |
| 8 | Keziah Mason | 7/3/7 | 4 | 1600 | 37 | 343 | 272 | 5 | 0.42 | 0 |
| 9 | The Unnamable | 8/3/7 | 4 | 2000 | 58 | 471 | 288 | 6 | 0.48 | 0 |
| 10 | The Black Man | 8/4/7 | 5 | 2500 | 106 | 735 | 288 | 6 | 0.75 | 0 |
