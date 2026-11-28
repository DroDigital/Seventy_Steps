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

- On the first journey bosses keep their authored maximum health at every level. Boss health rises on later journeys, capped at NG+7; it does not scale with player level. On the first journey their damage gains 0.3% per purchased player level. **Boss health** is the maximum in that run.
- **Seconds** is how long the boss took with this bot's choices; actual players' fight times will differ.
- **Lives** is the damage taken against the health a person has there and the Reagent they carry there (4 doses of 40% at the start, a vial more as the horrors fall, to 8):
  1 is the equivalent of all of it. A selected dodge can fail to start or avoid damage, and a value above 1 exceeds the carried healing
  in this simulation; these raw costs are never divided by the scaling factors.
- Ghatanothoa is fought with the gaze waived (its seconds scaled by the half of a fight in its sight), Shub-Niggurath with
  its roots down (forty seconds more, to cut them), and the Great Ones and 'Umr at-Tawil with the void under their hidden
  platforms shut (a person with insight keeps to the platforms): the bot plays those badly. The Haunter of the Dark is not held
  to the bounds: it is hurt only by lamplight (a person lures it to a lamp). Azathoth is also exempt from the bot's time and pressure bounds:
  its increased health is deliberate and is checked through combat tests instead.
- Dagon and Hydra share one encounter. Their individual rows are supplemental; `tests/seaBosses.test.ts` also checks both together at the expected standing, including combined time and damage against one healing inventory. Solo pressure floors are lower for these two members, while their upper limits remain in force.


| # | Boss | Vig/End/Might | Cane + | Boss health | Seconds | Taken | Our health | Doses | Lives | Deaths |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Dr. Muñoz | 1/0/1 | 0 | 500 | 28 | 132 | 176 | 4 | 0.29 | 0 |
| 2 | Charles le Sorcier | 3/1/2 | 1 | 550 | 27 | 134 | 208 | 4 | 0.25 | 0 |
| 3 | The Outsider | 4/2/3 | 2 | 950 | 36 | 225 | 224 | 4 | 0.39 | 0 |
| 4 | Brown Jenkin | 5/2/4 | 2 | 450 | 35 | 131 | 240 | 4 | 0.21 | 0 |
| 5 | Ephraim Waite | 5/2/5 | 3 | 800 | 30 | 239 | 240 | 5 | 0.33 | 0 |
| 6 | The Colour Out of Space | 6/2/5 | 3 | 1300 | 117 | 698 | 256 | 5 | 0.91 | 0 |
| 7 | The Hound | 6/3/6 | 4 | 1450 | 48 | 263 | 256 | 5 | 0.34 | 0 |
| 8 | Keziah Mason | 7/3/6 | 4 | 1600 | 52 | 213 | 272 | 5 | 0.26 | 0 |
| 9 | The Unnamable | 7/3/7 | 4 | 2000 | 50 | 465 | 272 | 6 | 0.50 | 0 |
| 10 | The Black Man | 8/3/7 | 5 | 2500 | 66 | 240 | 288 | 6 | 0.25 | 0 |
| 11 | The Haunter of the Dark | 8/4/7 | 5 | 1050 | 183 | 1373 | 288 | 6 | 1.40 | 0 |
| 12 | The Terrible Old Man | 9/4/8 | 5 | 1500 | 35 | 597 | 304 | 7 | 0.52 | 0 |
| 13 | The Gorgon of Medusa's Coil | 9/4/9 | 5 | 1600 | 50 | 557 | 304 | 7 | 0.48 | 0 |
| 14 | Edward Hutchinson | 10/5/9 | 5 | 1700 | 49 | 564 | 320 | 7 | 0.46 | 0 |
| 15 | Simon Orne | 10/5/10 | 5 | 1700 | 54 | 421 | 320 | 7 | 0.35 | 0 |
| 16 | Lilith | 11/5/10 | 5 | 1900 | 63 | 558 | 336 | 8 | 0.40 | 0 |
| 17 | The Shunned House Entity | 11/5/11 | 5 | 1950 | 41 | 803 | 336 | 8 | 0.57 | 0 |
| 18 | Joseph Curwen | 11/5/11 | 5 | 2200 | 62 | 676 | 336 | 8 | 0.48 | 0 |
| 19 | Wilbur Whateley | 12/6/11 | 5 | 2400 | 78 | 1086 | 352 | 8 | 0.73 | 0 |
| 20 | The Dunwich Horror | 12/6/11 | 5 | 2950 | 74 | 1097 | 352 | 8 | 0.74 | 0 |
| 21 | The Whisperer in Akeley's Chair | 13/6/12 | 5 | 2950 | 71 | 699 | 368 | 8 | 0.45 | 0 |
| 22 | The Horror at Martin's Beach | 13/6/13 | 5 | 3400 | 64 | 581 | 368 | 8 | 0.38 | 0 |
| 23 | Mother Hydra | 11/5/11 | 5 | 2450 | 53 | 812 | 336 | 8 | 0.58 | 0 |
| 24 | Father Dagon | 11/5/11 | 5 | 2550 | 59 | 441 | 336 | 8 | 0.31 | 0 |
| 25 | Hypnos | 14/7/13 | 5 | 3450 | 73 | 597 | 384 | 8 | 0.37 | 0 |
| 26 | The Colossus Beneath the Pyramids | 16/7/15 | 5 | 3950 | 80 | 1208 | 416 | 8 | 0.69 | 0 |
| 27 | High Priest Not to Be Described | 17/8/17 | 5 | 4700 | 71 | 464 | 432 | 8 | 0.26 | 0 |
| 28 | Yeb | 16/8/15 | 5 | 4200 | 80 | 1566 | 416 | 8 | 0.90 | 0 |
| 29 | Yig | 16/8/15 | 5 | 4300 | 85 | 1547 | 416 | 8 | 0.89 | 0 |
| 30 | Tsathoggua | 16/8/15 | 5 | 4350 | 138 | 2132 | 416 | 8 | 1.22 | 0 |
| 31 | Nug | 16/8/15 | 5 | 4500 | 89 | 2158 | 416 | 8 | 1.24 | 0 |
| 32 | Bokrug | 16/8/15 | 5 | 4550 | 94 | 1744 | 416 | 8 | 1.00 | 0 |
| 33 | The Great Ones | 16/8/15 | 5 | 4650 | 93 | 1690 | 416 | 8 | 0.97 | 0 |
| 34 | Rhan-Tegoth | 16/8/15 | 5 | 5100 | 109 | 1960 | 416 | 8 | 1.12 | 0 |
| 35 | Cthulhu | 16/8/15 | 5 | 6050 | 150 | 2549 | 416 | 8 | 1.46 | 0 |
| 36 | Ghatanothoa | 16/8/15 | 5 | 6050 | 284 | 2305 | 416 | 8 | 1.32 | 0 |
| 37 | Hastur | 16/8/15 | 5 | 7200 | 200 | 1087 | 416 | 8 | 0.62 | 0 |
| 38 | Zkauba the Wizard | 18/9/17 | 5 | 4150 | 121 | 2018 | 448 | 8 | 1.07 | 0 |
| 39 | The Thing Beyond Erich Zann's Window | 18/9/18 | 5 | 4750 | 81 | 1042 | 448 | 8 | 0.55 | 0 |
| 40 | The Daemon Pipers | 18/9/18 | 5 | 3900 | 61 | 833 | 448 | 8 | 0.44 | 0 |
| 41 | The Other Gods | 18/9/18 | 5 | 4600 | 101 | 1993 | 448 | 8 | 1.06 | 0 |
| 42 | Nyarlathotep | 18/9/18 | 5 | 5150 | 278 | 3819 | 448 | 8 | 2.03 | 0 |
| 43 | The Ancient Ones | 18/9/18 | 5 | 5550 | 102 | 618 | 448 | 8 | 0.33 | 0 |
| 44 | 'Umr at-Tawil | 18/9/18 | 5 | 5850 | 144 | 1262 | 448 | 8 | 0.67 | 0 |
| 45 | Yog-Sothoth | 18/9/18 | 5 | 6100 | 213 | 2947 | 448 | 8 | 1.57 | 0 |
| 46 | Shub-Niggurath | 18/9/18 | 5 | 7650 | 248 | 3191 | 448 | 8 | 1.70 | 0 |
| 47 | Azathoth | 18/9/18 | 5 | 15075 | 518 | 10324 | 448 | 8 | 5.49 | 0 |

Bounds held by the test: each non-exempt boss finishes within 6 to 450 seconds, and costs at most 3 lives (a colossus, 6; a Great Old One or an Outer God, 1.5), and the bot does not die, subject to the named pressure exceptions below.
Each tier has its band: a named horror takes 14 to 90 seconds and costs 0.2 to 1.2 lives (the Colour may cost up to 1.5); one of the 17 great fights takes 35 to 170 seconds and costs 0.45 to 1.5 lives. Named exceptions are brown jenkin 14–120 seconds; colossus pyramids 14–110 seconds; daemon pipers 14–145 seconds 0.2–1.6 lives; zkauba 14–130 seconds; mother hydra 0.2–1.5 lives; father dagon 0.2–1.5 lives; ghatanothoa 35–330 seconds; nyarlathotep 35–430 seconds 0.45–3 lives; shub niggurath 35–250 seconds 0.45–2 lives; hastur 35–240 seconds; other gods 14–120 seconds; ancient ones 14–120 seconds; yog sothoth 35–400 seconds 0.45–2.5 lives; umr at tawil 0.25–1.5 lives; colour out of space 14–135 seconds. Yog-Sothoth is additionally capped at 2.5 lives at its expected standing.

## At the cap

The same bot, from 9 starts (6 to 14 metres off), with every level bought (30 Vigour, 30 Endurance, 30 Might, which give 640 health, 340 stamina and blows of 1.96) and the cane at +5. Boss health remains at its authored value; their blows still grow with levels and with Vigour beyond their expected standing (`overmatch` in `systems/bossScaling.ts`). These fights can become shorter as the investigator grows. Dagon and Hydra's combined encounter is additionally bounded in `tests/seaBosses.test.ts`.

| # | Boss | Vig/End/Might | Cane + | Boss health | Seconds | Taken | Our health | Doses | Lives | Deaths |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Dr. Muñoz | 30/30/30 | 5 | 500 | 13 | 137 | 640 | 4 | 0.08 | 0 |
| 2 | Charles le Sorcier | 30/30/30 | 5 | 550 | 10 | 84 | 640 | 4 | 0.05 | 0 |
| 3 | The Outsider | 30/30/30 | 5 | 950 | 17 | 277 | 640 | 4 | 0.17 | 0 |
| 4 | Brown Jenkin | 30/30/30 | 5 | 450 | 9 | 84 | 640 | 4 | 0.05 | 0 |
| 5 | Ephraim Waite | 30/30/30 | 5 | 800 | 14 | 138 | 640 | 5 | 0.07 | 0 |
| 6 | The Colour Out of Space | 30/30/30 | 5 | 1300 | 23 | 433 | 640 | 5 | 0.23 | 0 |
| 7 | The Hound | 30/30/30 | 5 | 1450 | 16 | 319 | 640 | 5 | 0.17 | 0 |
| 8 | Keziah Mason | 30/30/30 | 5 | 1600 | 24 | 217 | 640 | 5 | 0.11 | 0 |
| 9 | The Unnamable | 30/30/30 | 5 | 2000 | 24 | 389 | 640 | 6 | 0.18 | 0 |
| 10 | The Black Man | 30/30/30 | 5 | 2500 | 40 | 251 | 640 | 6 | 0.12 | 0 |
| 11 | The Haunter of the Dark | 30/30/30 | 5 | 1050 | 181 | 2433 | 640 | 6 | 1.12 | 0 |
| 12 | The Terrible Old Man | 30/30/30 | 5 | 1500 | 20 | 522 | 640 | 7 | 0.21 | 0 |
| 13 | The Gorgon of Medusa's Coil | 30/30/30 | 5 | 1600 | 32 | 544 | 640 | 7 | 0.22 | 0 |
| 14 | Edward Hutchinson | 30/30/30 | 5 | 1700 | 22 | 540 | 640 | 7 | 0.22 | 0 |
| 15 | Simon Orne | 30/30/30 | 5 | 1700 | 26 | 340 | 640 | 7 | 0.14 | 0 |
| 16 | Lilith | 30/30/30 | 5 | 1900 | 32 | 647 | 640 | 8 | 0.24 | 0 |
| 17 | The Shunned House Entity | 30/30/30 | 5 | 1950 | 19 | 606 | 640 | 8 | 0.23 | 0 |
| 18 | Joseph Curwen | 30/30/30 | 5 | 2200 | 30 | 786 | 640 | 8 | 0.29 | 0 |
| 19 | Wilbur Whateley | 30/30/30 | 5 | 2400 | 31 | 753 | 640 | 8 | 0.28 | 0 |
| 20 | The Dunwich Horror | 30/30/30 | 5 | 2950 | 38 | 1131 | 640 | 8 | 0.42 | 0 |
| 21 | The Whisperer in Akeley's Chair | 30/30/30 | 5 | 2950 | 45 | 581 | 640 | 8 | 0.22 | 0 |
| 22 | The Horror at Martin's Beach | 30/30/30 | 5 | 3400 | 45 | 547 | 640 | 8 | 0.20 | 0 |
| 23 | Mother Hydra | 30/30/30 | 5 | 2450 | 29 | 690 | 640 | 8 | 0.26 | 0 |
| 24 | Father Dagon | 30/30/30 | 5 | 2550 | 28 | 597 | 640 | 8 | 0.22 | 0 |
| 25 | Hypnos | 30/30/30 | 5 | 3450 | 73 | 936 | 640 | 8 | 0.35 | 0 |
| 26 | The Colossus Beneath the Pyramids | 30/30/30 | 5 | 3950 | 48 | 1131 | 640 | 8 | 0.42 | 0 |
| 27 | High Priest Not to Be Described | 30/30/30 | 5 | 4700 | 50 | 383 | 640 | 8 | 0.14 | 0 |
| 28 | Yeb | 30/30/30 | 5 | 4200 | 53 | 1395 | 640 | 8 | 0.52 | 0 |
| 29 | Yig | 30/30/30 | 5 | 4300 | 58 | 1794 | 640 | 8 | 0.67 | 0 |
| 30 | Tsathoggua | 30/30/30 | 5 | 4350 | 72 | 1736 | 640 | 8 | 0.65 | 0 |
| 31 | Nug | 30/30/30 | 5 | 4500 | 58 | 2085 | 640 | 8 | 0.78 | 0 |
| 32 | Bokrug | 30/30/30 | 5 | 4550 | 73 | 1965 | 640 | 8 | 0.73 | 0 |
| 33 | The Great Ones | 30/30/30 | 5 | 4650 | 60 | 1844 | 640 | 8 | 0.69 | 0 |
| 34 | Rhan-Tegoth | 30/30/30 | 5 | 5100 | 70 | 1864 | 640 | 8 | 0.69 | 0 |
| 35 | Cthulhu | 30/30/30 | 5 | 6050 | 96 | 2208 | 640 | 8 | 0.82 | 0 |
| 36 | Ghatanothoa | 30/30/30 | 5 | 6050 | 136 | 1326 | 640 | 8 | 0.49 | 0 |
| 37 | Hastur | 30/30/30 | 5 | 7200 | 104 | 1235 | 640 | 8 | 0.46 | 0 |
| 38 | Zkauba the Wizard | 30/30/30 | 5 | 4150 | 71 | 1516 | 640 | 8 | 0.56 | 0 |
| 39 | The Thing Beyond Erich Zann's Window | 30/30/30 | 5 | 4750 | 50 | 928 | 640 | 8 | 0.35 | 0 |
| 40 | The Daemon Pipers | 30/30/30 | 5 | 3900 | 43 | 853 | 640 | 8 | 0.32 | 0 |
| 41 | The Other Gods | 30/30/30 | 5 | 4600 | 65 | 1925 | 640 | 8 | 0.72 | 0 |
| 42 | Nyarlathotep | 30/30/30 | 5 | 5150 | 128 | 2277 | 640 | 8 | 0.85 | 0 |
| 43 | The Ancient Ones | 30/30/30 | 5 | 5550 | 60 | 823 | 640 | 8 | 0.31 | 0 |
| 44 | 'Umr at-Tawil | 30/30/30 | 5 | 5850 | 80 | 1268 | 640 | 8 | 0.47 | 0 |
| 45 | Yog-Sothoth | 30/30/30 | 5 | 6100 | 96 | 935 | 640 | 8 | 0.35 | 0 |
| 46 | Shub-Niggurath | 30/30/30 | 5 | 7650 | 141 | 1769 | 640 | 8 | 0.66 | 0 |
| 47 | Azathoth | 30/30/30 | 5 | 15075 | 330 | 10177 | 640 | 8 | 3.79 | 0 |

## The opening

The same bot against the horrors of the first hours (the hub about the first Elder Sign, and Arkham), at the standing a new
player has there: only those two realms' lesser foes (60% of them, in step) and their own bosses before it have
given Echoes and star-stones. Each may cost at most 1.5 lives; the Colour is capped at 1.3 lives.

| # | Boss | Vig/End/Might | Cane + | Boss health | Seconds | Taken | Our health | Doses | Lives | Deaths |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Dr. Muñoz | 1/0/1 | 0 | 500 | 28 | 132 | 176 | 4 | 0.29 | 0 |
| 2 | Charles le Sorcier | 3/1/2 | 1 | 550 | 27 | 134 | 208 | 4 | 0.25 | 0 |
| 3 | The Outsider | 4/2/3 | 2 | 950 | 36 | 225 | 224 | 4 | 0.39 | 0 |
| 4 | Brown Jenkin | 5/2/4 | 2 | 450 | 35 | 131 | 240 | 4 | 0.21 | 0 |
| 5 | Ephraim Waite | 5/2/5 | 3 | 800 | 30 | 239 | 240 | 5 | 0.33 | 0 |
| 6 | The Colour Out of Space | 6/2/5 | 3 | 1300 | 117 | 698 | 256 | 5 | 0.91 | 0 |
| 7 | The Hound | 6/3/6 | 4 | 1450 | 48 | 263 | 256 | 5 | 0.34 | 0 |
| 8 | Keziah Mason | 7/3/6 | 4 | 1600 | 52 | 213 | 272 | 5 | 0.26 | 0 |
| 9 | The Unnamable | 7/3/7 | 4 | 2000 | 50 | 465 | 272 | 6 | 0.50 | 0 |
| 10 | The Black Man | 8/3/7 | 5 | 2500 | 66 | 240 | 288 | 6 | 0.25 | 0 |
