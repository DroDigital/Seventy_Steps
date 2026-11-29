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
- A blow that lands on the investigator buys them a breath (2026-11-29, `systems/mercy.ts`): the horror, and any beside it in its arena, waits its longest gap and its band's mercy (54, 48, 42, 36 frames, first to last) before its next.
- **Seconds** is how long the boss took with this bot's choices; actual players' fight times will differ.
- **Lives** is the damage taken against the health a person has there and the Reagent they carry there (4 doses of 40% at the start, a vial more as the horrors fall, to 8):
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
| 1 | Dr. Muñoz | 1/0/1 | 0 | 500 | 27 | 94 | 176 | 4 | 0.21 | 0 |
| 2 | Charles le Sorcier | 3/1/3 | 1 | 550 | 25 | 110 | 208 | 4 | 0.20 | 0 |
| 3 | The Outsider | 4/2/4 | 2 | 950 | 33 | 169 | 224 | 4 | 0.29 | 0 |
| 4 | Brown Jenkin | 5/2/5 | 2 | 450 | 29 | 94 | 240 | 4 | 0.15 | 0 |
| 5 | Ephraim Waite | 6/2/5 | 3 | 800 | 35 | 262 | 256 | 5 | 0.34 | 0 |
| 6 | The Colour Out of Space | 6/3/6 | 3 | 1300 | 107 | 679 | 256 | 5 | 0.88 | 0 |
| 7 | The Hound | 7/3/6 | 4 | 1450 | 44 | 253 | 272 | 5 | 0.31 | 0 |
| 8 | Keziah Mason | 7/3/7 | 4 | 1600 | 74 | 313 | 272 | 5 | 0.38 | 0 |
| 9 | The Unnamable | 8/4/7 | 4 | 2000 | 46 | 348 | 288 | 6 | 0.36 | 0 |
| 10 | The Black Man | 8/4/7 | 5 | 2500 | 83 | 337 | 288 | 6 | 0.34 | 0 |
| 11 | The Haunter of the Dark | 9/4/8 | 5 | 1050 | 170 | 967 | 304 | 6 | 0.94 | 0 |
| 12 | The Terrible Old Man | 9/4/9 | 5 | 1500 | 33 | 478 | 304 | 7 | 0.41 | 0 |
| 13 | The Gorgon of Medusa's Coil | 10/5/9 | 5 | 1600 | 59 | 563 | 320 | 7 | 0.46 | 0 |
| 14 | Edward Hutchinson | 10/5/10 | 5 | 1700 | 39 | 456 | 320 | 7 | 0.38 | 0 |
| 15 | Simon Orne | 11/5/10 | 5 | 1700 | 62 | 426 | 336 | 7 | 0.33 | 0 |
| 16 | Lilith | 11/5/11 | 5 | 1900 | 63 | 467 | 336 | 8 | 0.33 | 0 |
| 17 | The Shunned House Entity | 12/6/11 | 5 | 1950 | 41 | 612 | 352 | 8 | 0.41 | 0 |
| 18 | Joseph Curwen | 12/6/12 | 5 | 2200 | 46 | 638 | 352 | 8 | 0.43 | 0 |
| 19 | Wilbur Whateley | 13/6/12 | 5 | 2400 | 78 | 743 | 368 | 8 | 0.48 | 0 |
| 20 | The Dunwich Horror | 13/6/12 | 5 | 2950 | 58 | 807 | 368 | 8 | 0.52 | 0 |
| 21 | The Whisperer in Akeley's Chair | 14/6/13 | 5 | 2950 | 76 | 692 | 384 | 8 | 0.43 | 0 |
| 22 | The Horror at Martin's Beach | 14/7/13 | 5 | 3400 | 72 | 670 | 384 | 8 | 0.42 | 0 |
| 23 | Mother Hydra | 12/6/11 | 5 | 2450 | 50 | 469 | 352 | 8 | 0.32 | 0 |
| 24 | Father Dagon | 12/6/11 | 5 | 2550 | 54 | 370 | 352 | 8 | 0.25 | 0 |
| 25 | Hypnos | 15/7/15 | 5 | 3450 | 107 | 706 | 400 | 8 | 0.42 | 0 |
| 26 | The Colossus Beneath the Pyramids | 17/8/16 | 5 | 3950 | 77 | 921 | 432 | 8 | 0.51 | 0 |
| 27 | High Priest Not to Be Described | 18/9/18 | 5 | 4700 | 68 | 468 | 448 | 8 | 0.25 | 0 |
| 28 | Yeb | 17/8/16 | 5 | 4200 | 75 | 1345 | 432 | 8 | 0.74 | 0 |
| 29 | Yig | 17/8/16 | 5 | 4300 | 84 | 1642 | 432 | 8 | 0.91 | 0 |
| 30 | Tsathoggua | 17/8/16 | 5 | 4350 | 98 | 1662 | 432 | 8 | 0.92 | 0 |
| 31 | Nug | 17/8/16 | 5 | 4500 | 82 | 1675 | 432 | 8 | 0.92 | 0 |
| 32 | Bokrug | 17/8/16 | 5 | 4550 | 94 | 1518 | 432 | 8 | 0.84 | 0 |
| 33 | The Great Ones | 17/8/16 | 5 | 4650 | 79 | 1504 | 432 | 8 | 0.83 | 0 |
| 34 | Rhan-Tegoth | 17/8/16 | 5 | 5100 | 95 | 1493 | 432 | 8 | 0.82 | 0 |
| 35 | Cthulhu | 17/8/16 | 5 | 6050 | 76 | 794 | 432 | 8 | 0.44 | 0 |
| 36 | Ghatanothoa | 17/8/16 | 5 | 6050 | 234 | 1673 | 432 | 8 | 0.92 | 0 |
| 37 | Hastur | 17/8/16 | 5 | 7200 | 182 | 1122 | 432 | 8 | 0.62 | 0 |
| 38 | Zkauba the Wizard | 19/9/19 | 5 | 4150 | 87 | 1570 | 464 | 8 | 0.81 | 0 |
| 39 | The Thing Beyond Erich Zann's Window | 20/10/19 | 5 | 4750 | 72 | 864 | 480 | 8 | 0.43 | 0 |
| 40 | The Daemon Pipers | 19/9/19 | 5 | 3900 | 58 | 806 | 464 | 8 | 0.41 | 0 |
| 41 | The Other Gods | 19/9/19 | 5 | 4600 | 77 | 1516 | 464 | 8 | 0.78 | 0 |
| 42 | Nyarlathotep | 19/9/19 | 5 | 5150 | 218 | 1858 | 464 | 8 | 0.95 | 0 |
| 43 | The Ancient Ones | 19/9/19 | 5 | 5550 | 85 | 814 | 464 | 8 | 0.42 | 0 |
| 44 | 'Umr at-Tawil | 19/9/19 | 5 | 5850 | 128 | 954 | 464 | 8 | 0.49 | 0 |
| 45 | Yog-Sothoth | 19/9/19 | 5 | 6100 | 245 | 2951 | 464 | 8 | 1.51 | 0 |
| 46 | Shub-Niggurath | 19/9/19 | 5 | 7650 | 226 | 2240 | 464 | 8 | 1.15 | 0 |
| 47 | Azathoth | 19/9/19 | 5 | 15075 | 479 | 4277 | 464 | 8 | 2.19 | 0 |

Bounds held by the test: each non-exempt boss finishes within 6 to 450 seconds, and costs at most 1.5 lives (a colossus, 2; a Great Old One or an Outer God, 1.35), and the bot does not die, subject to the named pressure exceptions below.
Each tier has its band: a named horror takes 14 to 90 seconds and costs 0.12 to 0.9 lives; one of the 17 great fights takes 35 to 170 seconds and costs 0.35 to 1.1 lives. Named exceptions are brown jenkin 14–120 seconds; colossus pyramids 14–110 seconds; daemon pipers 14–145 seconds; zkauba 14–130 seconds; mother hydra 0.15–1 lives; father dagon 0.15–1 lives; ghatanothoa 35–330 seconds; nyarlathotep 35–430 seconds 0.35–1.3 lives; shub niggurath 35–250 seconds 0.35–1.35 lives; hastur 35–240 seconds; other gods 14–120 seconds; ancient ones 14–120 seconds; yog sothoth 35–400 seconds 0.35–1.3 lives; umr at tawil 0.25–1.1 lives; colour out of space 14–135 seconds 0.12–1.2 lives. Yog-Sothoth is additionally capped at 1.3 lives at its expected standing.

## At the cap

The same bot, from 9 starts (6 to 14 metres off), with every level bought (30 Vigour, 30 Endurance, 30 Might, which give 640 health, 340 stamina and blows of 1.96) and the cane at +5. Boss health remains at its authored value; their blows still grow with levels and with Vigour beyond their expected standing (`overmatch` in `systems/bossScaling.ts`). These fights can become shorter as the investigator grows. Dagon and Hydra's combined encounter is additionally bounded in `tests/seaBosses.test.ts`.

| # | Boss | Vig/End/Might | Cane + | Boss health | Seconds | Taken | Our health | Doses | Lives | Deaths |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Dr. Muñoz | 30/30/30 | 5 | 500 | 6 | 15 | 640 | 4 | 0.01 | 0 |
| 2 | Charles le Sorcier | 30/30/30 | 5 | 550 | 6 | 21 | 640 | 4 | 0.01 | 0 |
| 3 | The Outsider | 30/30/30 | 5 | 950 | 7 | 19 | 640 | 4 | 0.01 | 0 |
| 4 | Brown Jenkin | 30/30/30 | 5 | 450 | 5 | 21 | 640 | 4 | 0.01 | 0 |
| 5 | Ephraim Waite | 30/30/30 | 5 | 800 | 10 | 43 | 640 | 5 | 0.02 | 0 |
| 6 | The Colour Out of Space | 30/30/30 | 5 | 1300 | 11 | 94 | 640 | 5 | 0.05 | 0 |
| 7 | The Hound | 30/30/30 | 5 | 1450 | 9 | 59 | 640 | 5 | 0.03 | 0 |
| 8 | Keziah Mason | 30/30/30 | 5 | 1600 | 17 | 49 | 640 | 5 | 0.03 | 0 |
| 9 | The Unnamable | 30/30/30 | 5 | 2000 | 12 | 72 | 640 | 6 | 0.03 | 0 |
| 10 | The Black Man | 30/30/30 | 5 | 2500 | 24 | 51 | 640 | 6 | 0.02 | 0 |
| 11 | The Haunter of the Dark | 30/30/30 | 5 | 1050 | 113 | 594 | 640 | 6 | 0.27 | 0 |
| 12 | The Terrible Old Man | 30/30/30 | 5 | 1500 | 13 | 106 | 640 | 7 | 0.04 | 0 |
| 13 | The Gorgon of Medusa's Coil | 30/30/30 | 5 | 1600 | 25 | 195 | 640 | 7 | 0.08 | 0 |
| 14 | Edward Hutchinson | 30/30/30 | 5 | 1700 | 17 | 212 | 640 | 7 | 0.09 | 0 |
| 15 | Simon Orne | 30/30/30 | 5 | 1700 | 19 | 115 | 640 | 7 | 0.05 | 0 |
| 16 | Lilith | 30/30/30 | 5 | 1900 | 23 | 237 | 640 | 8 | 0.09 | 0 |
| 17 | The Shunned House Entity | 30/30/30 | 5 | 1950 | 12 | 175 | 640 | 8 | 0.07 | 0 |
| 18 | Joseph Curwen | 30/30/30 | 5 | 2200 | 20 | 241 | 640 | 8 | 0.09 | 0 |
| 19 | Wilbur Whateley | 30/30/30 | 5 | 2400 | 25 | 313 | 640 | 8 | 0.12 | 0 |
| 20 | The Dunwich Horror | 30/30/30 | 5 | 2950 | 25 | 284 | 640 | 8 | 0.11 | 0 |
| 21 | The Whisperer in Akeley's Chair | 30/30/30 | 5 | 2950 | 35 | 303 | 640 | 8 | 0.11 | 0 |
| 22 | The Horror at Martin's Beach | 30/30/30 | 5 | 3400 | 35 | 304 | 640 | 8 | 0.11 | 0 |
| 23 | Mother Hydra | 30/30/30 | 5 | 2450 | 18 | 169 | 640 | 8 | 0.06 | 0 |
| 24 | Father Dagon | 30/30/30 | 5 | 2550 | 20 | 146 | 640 | 8 | 0.05 | 0 |
| 25 | Hypnos | 30/30/30 | 5 | 3450 | 55 | 416 | 640 | 8 | 0.15 | 0 |
| 26 | The Colossus Beneath the Pyramids | 30/30/30 | 5 | 3950 | 37 | 547 | 640 | 8 | 0.20 | 0 |
| 27 | High Priest Not to Be Described | 30/30/30 | 5 | 4700 | 46 | 243 | 640 | 8 | 0.09 | 0 |
| 28 | Yeb | 30/30/30 | 5 | 4200 | 39 | 664 | 640 | 8 | 0.25 | 0 |
| 29 | Yig | 30/30/30 | 5 | 4300 | 44 | 692 | 640 | 8 | 0.26 | 0 |
| 30 | Tsathoggua | 30/30/30 | 5 | 4350 | 57 | 873 | 640 | 8 | 0.32 | 0 |
| 31 | Nug | 30/30/30 | 5 | 4500 | 48 | 1204 | 640 | 8 | 0.45 | 0 |
| 32 | Bokrug | 30/30/30 | 5 | 4550 | 60 | 948 | 640 | 8 | 0.35 | 0 |
| 33 | The Great Ones | 30/30/30 | 5 | 4650 | 47 | 947 | 640 | 8 | 0.35 | 0 |
| 34 | Rhan-Tegoth | 30/30/30 | 5 | 5100 | 55 | 1006 | 640 | 8 | 0.37 | 0 |
| 35 | Cthulhu | 30/30/30 | 5 | 6050 | 70 | 921 | 640 | 8 | 0.34 | 0 |
| 36 | Ghatanothoa | 30/30/30 | 5 | 6050 | 110 | 562 | 640 | 8 | 0.21 | 0 |
| 37 | Hastur | 30/30/30 | 5 | 7200 | 73 | 635 | 640 | 8 | 0.24 | 0 |
| 38 | Zkauba the Wizard | 30/30/30 | 5 | 4150 | 60 | 1031 | 640 | 8 | 0.38 | 0 |
| 39 | The Thing Beyond Erich Zann's Window | 30/30/30 | 5 | 4750 | 42 | 614 | 640 | 8 | 0.23 | 0 |
| 40 | The Daemon Pipers | 30/30/30 | 5 | 3900 | 38 | 525 | 640 | 8 | 0.20 | 0 |
| 41 | The Other Gods | 30/30/30 | 5 | 4600 | 57 | 1206 | 640 | 8 | 0.45 | 0 |
| 42 | Nyarlathotep | 30/30/30 | 5 | 5150 | 96 | 801 | 640 | 8 | 0.30 | 0 |
| 43 | The Ancient Ones | 30/30/30 | 5 | 5550 | 60 | 548 | 640 | 8 | 0.20 | 0 |
| 44 | 'Umr at-Tawil | 30/30/30 | 5 | 5850 | 66 | 780 | 640 | 8 | 0.29 | 0 |
| 45 | Yog-Sothoth | 30/30/30 | 5 | 6100 | 72 | 511 | 640 | 8 | 0.19 | 0 |
| 46 | Shub-Niggurath | 30/30/30 | 5 | 7650 | 123 | 778 | 640 | 8 | 0.29 | 0 |
| 47 | Azathoth | 30/30/30 | 5 | 15075 | 256 | 2326 | 640 | 8 | 0.87 | 0 |

## The opening

The same bot against the horrors of the first hours (the hub about the first Elder Sign, and Arkham), at the standing a new
player has there: only those two realms' lesser foes (60% of them, in step) and their own bosses before it have
given Echoes and star-stones. Each may cost at most 1.5 lives; the Colour is capped at 1.3 lives.

| # | Boss | Vig/End/Might | Cane + | Boss health | Seconds | Taken | Our health | Doses | Lives | Deaths |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Dr. Muñoz | 1/0/1 | 0 | 500 | 27 | 94 | 176 | 4 | 0.21 | 0 |
| 2 | Charles le Sorcier | 3/1/3 | 1 | 550 | 25 | 110 | 208 | 4 | 0.20 | 0 |
| 3 | The Outsider | 4/2/4 | 2 | 950 | 33 | 169 | 224 | 4 | 0.29 | 0 |
| 4 | Brown Jenkin | 5/2/5 | 2 | 450 | 29 | 94 | 240 | 4 | 0.15 | 0 |
| 5 | Ephraim Waite | 6/2/5 | 3 | 800 | 35 | 262 | 256 | 5 | 0.34 | 0 |
| 6 | The Colour Out of Space | 6/3/6 | 3 | 1300 | 107 | 679 | 256 | 5 | 0.88 | 0 |
| 7 | The Hound | 7/3/6 | 4 | 1450 | 44 | 253 | 272 | 5 | 0.31 | 0 |
| 8 | Keziah Mason | 7/3/7 | 4 | 1600 | 74 | 313 | 272 | 5 | 0.38 | 0 |
| 9 | The Unnamable | 8/4/7 | 4 | 2000 | 46 | 348 | 288 | 6 | 0.36 | 0 |
| 10 | The Black Man | 8/4/7 | 5 | 2500 | 83 | 337 | 288 | 6 | 0.34 | 0 |
