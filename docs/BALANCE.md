# The balance table

Written by `node tools/bands.mjs --write` (docs/REBALANCE.md, 2026-12-25; it took the place of round 25's bot, which could not die). Three
players fight every scripted boss in the arena, 12 fights a figure, each with a person's real health, stamina and Reagent, and one life:

- **The masher** strikes whenever stamina allows and never dodges.
- **The learner** has seen the boss once or twice: reads about half of its blows, rolls too early from some, overstays now and then.
- **The adept** reads nine blows in ten, strikes only in an opening and drinks only in one.

Each figure is the share of the fights won, how long the won ones lasted (the lost ones, where none was won), and what the whole fight costs in
lives: past 1, more than all their health and the Reagent they carry. Written by `tests/personas.ts` and `tests/bandRuns.ts`; held by
`tests/bandsFirst`, `bandsMiddle`, `bandsDeep` and `bandsLast.test.ts` (audits) to the bands of `tests/bands.ts`:

| Horrors | Met | Masher | Learner | Adept |
| --- | --- | --- | --- | --- |
| first | with half of it |  | 25% to 60% won | 80% to 100% won |
| first | at the standing | 0% to 6% won | 70% to 92% won | 90% to 100% won |
| first | at the cap | 50% to 85% won | 90% to 100% won | 95% to 100% won |
| middle | with half of it |  | 0% to 20% won | 75% to 100% won |
| middle | at the standing | 0% to 6% won | 47% to 72% won | 90% to 100% won |
| middle | at the cap | 33% to 65% won | 85% to 100% won | 95% to 100% won |
| deep | at the standing | 0% to 6% won | 45% to 72% won | 90% to 100% won |
| deep | at the cap | 22% to 56% won | 85% to 100% won | 95% to 100% won |
| last | at the standing | 0% to 6% won | 30% to 60% won | 90% to 100% won |
| last | at the cap | 10% to 42% won | 80% to 100% won | 95% to 100% won |

Dagon and Hydra are met together and fought so, and Brown Jenkin joins Keziah once she is half spent and dies with her: each pair is one fight.
The Elder Shoggoth and the Polyp Swarm, which a dungeon holds, are met at the standing of their ring's first horror.
Ghatanothoa's gaze, Shub-Niggurath's roots and the void about the Great Ones and 'Umr at-Tawil are left out: the players play those badly.

## At the standing

What a person has when they reach each boss (`tests/balanceModel.ts`): the world is open, so the bosses are met ring by ring as it opens about
the start (the university; Arkham; the waking world beyond it; the realms down the stair and through its gates; Beyond the Gate). In each ring
its lesser foes give 60% of their Echoes in step with its named horrors and colossi, each slain giving most of its own; its gods may be met in any
order, so each is met halfway through its ring with no god's Echoes in hand. The Echoes are spent as a person builds (Vigour and Might most,
Endurance less), and the star-stones the bosses leave are set into the sword-cane.

| # | Boss | Band | Health | Vig/End/Might, cane, Reagent | Masher | Learner | Adept |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Dr. Muñoz | first | 1100 | 1/0/1 +0, 4 doses | 0% · 35 s · 1.53 | 75% · 79 s · 0.87 | 100% · 112 s · 0.31 |
| 2 | Charles le Sorcier | first | 1800 | 3/1/2 +1, 4 doses | 0% · 70 s · 1.30 | 100% · 110 s · 0.63 | 100% · 110 s · 0.33 |
| 3 | The Outsider | first | 2050 | 4/2/4 +2, 4 doses | 0% · 44 s · 1.44 | 83% · 84 s · 0.81 | 100% · 103 s · 0.18 |
| 4 | Ephraim Waite | first | 3250 | 5/2/5 +3, 5 doses | 0% · 77 s · 1.16 | 75% · 117 s · 0.88 | 92% · 135 s · 0.62 |
| 5 | The Colour Out of Space | first | 1050 | 6/3/5 +3, 5 doses | 0% · 67 s · 2.38 | 75% · 117 s · 0.96 | 100% · 122 s · 0.50 |
| 6 | The Hound | first | 1970 | 6/3/6 +4, 5 doses | 0% · 33 s · 1.28 | 83% · 61 s · 0.80 | 100% · 110 s · 0.29 |
| 7 | Keziah Mason and Brown Jenkin | first | 2755 | 7/3/6 +4, 5 doses | 8% · 40 s · 1.47 | 50% · 87 s · 1.03 | 100% · 115 s · 0.18 |
| 8 | The Unnamable | first | 3750 | 7/3/7 +4, 6 doses | 0% · 47 s · 1.69 | 100% · 105 s · 0.49 | 100% · 105 s · 0.21 |
| 9 | The Black Man | first | 3600 | 8/4/7 +5, 6 doses | 25% · 95 s · 1.09 | 100% · 112 s · 0.47 | 100% · 120 s · 0.20 |
| 10 | The Haunter of the Dark | first | 3900 | 8/4/8 +5, 6 doses | 100% · 75 s · 0.76 | 100% · 383 s · 0.46 | 83% · 330 s · 0.21 |
| 11 | The Gorgon of Medusa's Coil | first | 4525 | 9/4/9 +5, 7 doses | 17% · 68 s · 1.24 | 83% · 91 s · 0.77 | 100% · 107 s · 0.16 |
| 12 | The Terrible Old Man | first | 2900 | 10/5/9 +5, 7 doses | 0% · 46 s · 1.21 | 83% · 77 s · 0.87 | 100% · 99 s · 0.30 |
| 13 | Simon Orne | middle | 3100 | 10/5/10 +5, 7 doses | 0% · 41 s · 1.35 | 83% · 92 s · 0.79 | 100% · 111 s · 0.30 |
| 14 | Edward Hutchinson | middle | 4300 | 11/5/10 +5, 7 doses | 0% · 30 s · 2.58 | 67% · 115 s · 0.91 | 100% · 125 s · 0.40 |
| 15 | Lilith | middle | 3400 | 11/5/10 +5, 8 doses | 42% · 61 s · 1.06 | 58% · 105 s · 0.97 | 100% · 153 s · 0.30 |
| 16 | The Shunned House Entity | middle | 5050 | 11/5/11 +5, 8 doses | 0% · 51 s · 1.56 | 75% · 134 s · 0.89 | 100% · 137 s · 0.55 |
| 17 | Joseph Curwen | middle | 7250 | 12/6/11 +5, 8 doses | 0% · 74 s · 1.71 | 92% · 182 s · 0.71 | 100% · 164 s · 0.32 |
| 18 | Wilbur Whateley | middle | 4250 | 12/6/12 +5, 8 doses | 0% · 73 s · 1.59 | 42% · 136 s · 1.09 | 92% · 192 s · 0.51 |
| 19 | The Dunwich Horror | middle | 5925 | 13/6/12 +5, 9 doses | 8% · 84 s · 1.43 | 25% · 124 s · 1.17 | 100% · 135 s · 0.34 |
| 20 | The Whisperer in Akeley's Chair | middle | 5600 | 13/6/13 +5, 9 doses | 17% · 86 s · 1.19 | 67% · 120 s · 0.80 | 92% · 120 s · 0.21 |
| 21 | The Horror at Martin's Beach | middle | 7250 | 14/6/13 +5, 9 doses | 0% · 116 s · 1.12 | 83% · 195 s · 0.74 | 100% · 197 s · 0.19 |
| 22 | Father Dagon and Mother Hydra | middle | 4700 | 12/5/11 +5, 10 doses | 33% · 98 s · 1.08 | 42% · 165 s · 1.05 | 100% · 191 s · 0.34 |
| 23 | Hypnos | middle | 6050 | 15/7/14 +5, 10 doses | 17% · 93 s · 1.22 | 33% · 152 s · 1.03 | 100% · 169 s · 0.30 |
| 24 | The Colossus Beneath the Pyramids | middle | 4725 | 16/8/16 +5, 10 doses | 8% · 89 s · 1.36 | 92% · 127 s · 0.91 | 100% · 127 s · 0.21 |
| 25 | High Priest Not to Be Described | middle | 8250 | 18/8/17 +5, 10 doses | 0% · 88 s · 1.18 | 67% · 131 s · 0.88 | 100% · 130 s · 0.16 |
| 26 | Cthulhu | deep | 6950 | 16/8/16 +5, 10 doses | 17% · 116 s · 1.47 | 0% · 164 s · 1.69 | 100% · 202 s · 0.53 |
| 27 | Yig | deep | 6725 | 16/8/16 +5, 10 doses | 0% · 64 s · 1.41 | 75% · 134 s · 0.91 | 100% · 160 s · 0.46 |
| 28 | Yeb | deep | 7400 | 16/8/16 +5, 10 doses | 0% · 75 s · 1.38 | 92% · 153 s · 0.77 | 100% · 142 s · 0.26 |
| 29 | Tsathoggua | deep | 5450 | 16/8/16 +5, 10 doses | 8% · 82 s · 1.15 | 17% · 157 s · 1.08 | 100% · 156 s · 0.65 |
| 30 | Nug | deep | 7150 | 16/8/16 +5, 10 doses | 0% · 81 s · 1.24 | 92% · 135 s · 0.76 | 100% · 146 s · 0.24 |
| 31 | Bokrug | deep | 6450 | 16/8/16 +5, 10 doses | 0% · 91 s · 1.20 | 92% · 148 s · 0.85 | 100% · 157 s · 0.20 |
| 32 | The Great Ones | deep | 7700 | 16/8/16 +5, 10 doses | 0% · 81 s · 1.32 | 83% · 139 s · 0.85 | 100% · 151 s · 0.21 |
| 33 | Rhan-Tegoth | deep | 6400 | 16/8/16 +5, 10 doses | 8% · 87 s · 1.51 | 75% · 131 s · 0.90 | 100% · 162 s · 0.30 |
| 34 | Ghatanothoa | deep | 7850 | 16/8/16 +5, 10 doses | 0% · 129 s · 1.31 | 50% · 203 s · 0.97 | 100% · 184 s · 0.26 |
| 35 | Hastur | deep | 8200 | 16/8/16 +5, 10 doses | 8% · 142 s · 1.21 | 58% · 173 s · 0.89 | 100% · 159 s · 0.26 |
| 36 | Zkauba the Wizard | last | 6475 | 18/9/18 +5, 10 doses | 0% · 109 s · 1.27 | 58% · 189 s · 0.88 | 100% · 181 s · 0.24 |
| 37 | The Thing Beyond Erich Zann's Window | last | 5950 | 19/9/18 +5, 10 doses | 0% · 111 s · 1.27 | 75% · 188 s · 0.88 | 100% · 172 s · 0.32 |
| 38 | The Daemon Pipers | last | 6400 | 19/9/18 +5, 10 doses | 0% · 81 s · 1.15 | 25% · 120 s · 0.98 | 100% · 167 s · 0.44 |
| 39 | The Other Gods | last | 6150 | 19/9/18 +5, 10 doses | 8% · 105 s · 1.17 | 33% · 144 s · 1.06 | 100% · 173 s · 0.28 |
| 40 | Nyarlathotep | last | 6000 | 19/9/18 +5, 10 doses | 0% · 36 s · 2.52 | 50% · 182 s · 0.88 | 100% · 154 s · 0.25 |
| 41 | The Ancient Ones | last | 9450 | 19/9/18 +5, 10 doses | 0% · 91 s · 1.47 | 75% · 189 s · 0.86 | 100% · 172 s · 0.25 |
| 42 | Yog-Sothoth | last | 5250 | 19/9/18 +5, 10 doses | 0% · 131 s · 1.27 | 42% · 236 s · 0.99 | 100% · 171 s · 0.23 |
| 43 | 'Umr at-Tawil | last | 10150 | 19/9/18 +5, 10 doses | 0% · 88 s · 1.68 | 92% · 184 s · 0.53 | 100% · 172 s · 0.22 |
| 44 | Shub-Niggurath | last | 10500 | 19/9/18 +5, 10 doses | 0% · 129 s · 1.30 | 67% · 203 s · 0.93 | 100% · 190 s · 0.38 |
| 45 | Azathoth | last | 13350 | 19/9/18 +5, 10 doses | 0% · 164 s · 1.21 | 33% · 263 s · 1.00 | 100% · 298 s · 0.37 |
| 46 | Elder Shoggoth | middle | 5200 | 15/7/14 +5, 10 doses | 0% · 64 s · 1.62 | 75% · 140 s · 0.91 | 100% · 148 s · 0.22 |
| 47 | Polyp Swarm | middle | 4350 | 15/7/14 +5, 10 doses | 42% · 91 s · 1.06 | 92% · 132 s · 0.78 | 92% · 126 s · 0.34 |

## With half of it

The same person come too early, with half of the levels, of the cane's edge and of the doses past the first four: the first two rings, where a
player goes wherever the road leads. What is short of a horror's standing is lifted 60% of the way to it (`src/systems/measure.ts`).

| # | Boss | Band | Health | Masher | Learner | Adept |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Dr. Muñoz | first | 1100 | 0% · 33 s · 1.61 | 75% · 80 s · 0.94 | 100% · 112 s · 0.31 |
| 2 | Charles le Sorcier | first | 1800 | 0% · 63 s · 1.63 | 92% · 118 s · 0.72 | 100% · 123 s · 0.43 |
| 3 | The Outsider | first | 2050 | 0% · 45 s · 1.56 | 58% · 98 s · 0.92 | 100% · 116 s · 0.26 |
| 4 | Ephraim Waite | first | 3250 | 0% · 58 s · 1.72 | 0% · 109 s · 1.29 | 50% · 157 s · 0.92 |
| 5 | The Colour Out of Space | first | 1050 | 0% · 55 s · 7.16 | 8% · 133 s · 1.78 | 100% · 147 s · 0.73 |
| 6 | The Hound | first | 1970 | 0% · 22 s · 1.89 | 42% · 74 s · 1.11 | 100% · 134 s · 0.37 |
| 7 | Keziah Mason and Brown Jenkin | first | 2755 | 0% · 31 s · 2.01 | 42% · 99 s · 1.17 | 100% · 150 s · 0.41 |
| 8 | The Unnamable | first | 3750 | 0% · 40 s · 2.48 | 58% · 124 s · 0.88 | 100% · 120 s · 0.24 |
| 9 | The Black Man | first | 3600 | 0% · 62 s · 1.66 | 33% · 142 s · 1.02 | 100% · 160 s · 0.25 |
| 10 | The Haunter of the Dark | first | 3900 | 42% · 83 s · 1.03 | 67% · 374 s · 0.82 | 75% · 420 s · 0.44 |
| 11 | The Gorgon of Medusa's Coil | first | 4525 | 0% · 30 s · 2.42 | 8% · 107 s · 1.43 | 100% · 129 s · 0.34 |
| 12 | The Terrible Old Man | first | 2900 | 0% · 35 s · 1.75 | 0% · 54 s · 1.86 | 83% · 164 s · 0.68 |
| 13 | Simon Orne | middle | 3100 | 0% · 32 s · 2.14 | 8% · 118 s · 1.58 | 92% · 153 s · 0.47 |
| 14 | Edward Hutchinson | middle | 4300 | 0% · 23 s · 4.42 | 8% · 162 s · 1.37 | 100% · 138 s · 0.59 |
| 15 | Lilith | middle | 3400 | 0% · 38 s · 2.11 | 0% · 56 s · 2.33 | 92% · 186 s · 0.59 |
| 16 | The Shunned House Entity | middle | 5050 | 0% · 39 s · 2.43 | 0% · 120 s · 1.48 | 67% · 176 s · 0.89 |
| 17 | Joseph Curwen | middle | 7250 | 0% · 45 s · 2.72 | 25% · 193 s · 1.28 | 83% · 211 s · 0.65 |
| 18 | Wilbur Whateley | middle | 4250 | 0% · 53 s · 2.75 | 0% · 161 s · 3.15 | 17% · 225 s · 1.82 |
| 19 | The Dunwich Horror | middle | 5925 | 0% · 38 s · 3.18 | 0% · 66 s · 2.65 | 100% · 167 s · 0.59 |
| 20 | The Whisperer in Akeley's Chair | middle | 5600 | 0% · 69 s · 1.62 | 8% · 142 s · 1.26 | 67% · 180 s · 0.68 |
| 21 | The Horror at Martin's Beach | middle | 7250 | 0% · 80 s · 1.94 | 17% · 225 s · 1.40 | 83% · 250 s · 0.42 |
| 22 | Father Dagon and Mother Hydra | middle | 4700 | 0% · 84 s · 1.94 | 0% · 115 s · 1.68 | 83% · 243 s · 0.68 |
| 23 | Hypnos | middle | 6050 | 0% · 77 s · 1.74 | 0% · 119 s · 1.51 | 75% · 184 s · 0.62 |
| 24 | The Colossus Beneath the Pyramids | middle | 4725 | 0% · 43 s · 2.76 | 0% · 79 s · 1.91 | 100% · 167 s · 0.31 |
| 25 | High Priest Not to Be Described | middle | 8250 | 0% · 55 s · 2.06 | 0% · 116 s · 1.42 | 92% · 177 s · 0.50 |
| 46 | Elder Shoggoth | middle | 5200 | 0% · 40 s · 3.15 | 0% · 81 s · 2.04 | 100% · 188 s · 0.34 |
| 47 | Polyp Swarm | middle | 4350 | 0% · 70 s · 1.72 | 0% · 118 s · 1.44 | 75% · 162 s · 0.73 |

## At the cap

Every level bought (30 Vigour, 30 Endurance, 30 Might), the cane at +10 and 10 doses. A boss does not grow with the investigator, but what they have past its standing
counts at a falling rate in its fight (`src/systems/measure.ts`), and for less the further on in the journey the boss is met. Each dose past its
standing's heals 35% of what the last did. At the most, against its standing's:

| Horrors | More health | More force | More breath |
| --- | --- | --- | --- |
| first | 12% | 30% | 10% |
| middle | 10% | 22% | 8% |
| deep | 8% | 18% | 6% |
| last | 8% | 14% | 6% |

| # | Boss | Band | Health | Masher | Learner | Adept |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Dr. Muñoz | first | 1100 | 92% · 39 s · 0.86 | 100% · 58 s · 0.42 | 100% · 75 s · 0.18 |
| 2 | Charles le Sorcier | first | 1800 | 100% · 66 s · 0.68 | 100% · 72 s · 0.43 | 100% · 71 s · 0.21 |
| 3 | The Outsider | first | 2050 | 58% · 45 s · 0.93 | 100% · 61 s · 0.47 | 100% · 78 s · 0.12 |
| 4 | Ephraim Waite | first | 3250 | 100% · 67 s · 0.67 | 100% · 88 s · 0.48 | 100% · 101 s · 0.34 |
| 5 | The Colour Out of Space | first | 1050 | 100% · 60 s · 0.72 | 100% · 86 s · 0.58 | 100% · 86 s · 0.33 |
| 6 | The Hound | first | 1970 | 92% · 30 s · 0.80 | 100% · 48 s · 0.49 | 100% · 79 s · 0.15 |
| 7 | Keziah Mason and Brown Jenkin | first | 2755 | 42% · 39 s · 1.03 | 92% · 75 s · 0.57 | 100% · 79 s · 0.07 |
| 8 | The Unnamable | first | 3750 | 25% · 61 s · 1.14 | 100% · 75 s · 0.39 | 100% · 74 s · 0.12 |
| 9 | The Black Man | first | 3600 | 100% · 65 s · 0.67 | 100% · 76 s · 0.32 | 100% · 74 s · 0.05 |
| 10 | The Haunter of the Dark | first | 3900 | 100% · 58 s · 0.46 | 100% · 119 s · 0.24 | 100% · 92 s · 0.06 |
| 11 | The Gorgon of Medusa's Coil | first | 4525 | 58% · 49 s · 0.83 | 100% · 69 s · 0.53 | 100% · 82 s · 0.16 |
| 12 | The Terrible Old Man | first | 2900 | 100% · 38 s · 0.70 | 100% · 58 s · 0.41 | 100% · 67 s · 0.17 |
| 13 | Simon Orne | middle | 3100 | 92% · 45 s · 0.80 | 100% · 75 s · 0.50 | 100% · 88 s · 0.15 |
| 14 | Edward Hutchinson | middle | 4300 | 0% · 33 s · 1.82 | 100% · 93 s · 0.65 | 100% · 93 s · 0.25 |
| 15 | Lilith | middle | 3400 | 100% · 54 s · 0.69 | 100% · 79 s · 0.56 | 92% · 118 s · 0.19 |
| 16 | The Shunned House Entity | middle | 5050 | 17% · 69 s · 1.10 | 100% · 109 s · 0.57 | 100% · 113 s · 0.42 |
| 17 | Joseph Curwen | middle | 7250 | 8% · 98 s · 1.33 | 100% · 141 s · 0.48 | 100% · 120 s · 0.18 |
| 18 | Wilbur Whateley | middle | 4250 | 83% · 68 s · 0.87 | 100% · 115 s · 0.42 | 100% · 125 s · 0.23 |
| 19 | The Dunwich Horror | middle | 5925 | 100% · 72 s · 0.80 | 100% · 97 s · 0.71 | 100% · 109 s · 0.23 |
| 20 | The Whisperer in Akeley's Chair | middle | 5600 | 67% · 74 s · 0.89 | 100% · 83 s · 0.41 | 100% · 80 s · 0.21 |
| 21 | The Horror at Martin's Beach | middle | 7250 | 92% · 106 s · 0.72 | 100% · 132 s · 0.43 | 100% · 114 s · 0.07 |
| 22 | Father Dagon and Mother Hydra | middle | 4700 | 92% · 99 s · 0.78 | 83% · 135 s · 0.68 | 100% · 148 s · 0.27 |
| 23 | Hypnos | middle | 6050 | 50% · 80 s · 0.91 | 92% · 107 s · 0.58 | 100% · 106 s · 0.16 |
| 24 | The Colossus Beneath the Pyramids | middle | 4725 | 58% · 78 s · 1.02 | 92% · 96 s · 0.70 | 100% · 100 s · 0.16 |
| 25 | High Priest Not to Be Described | middle | 8250 | 75% · 80 s · 0.86 | 100% · 98 s · 0.54 | 100% · 107 s · 0.12 |
| 26 | Cthulhu | deep | 6950 | 100% · 115 s · 0.78 | 92% · 169 s · 0.75 | 100% · 154 s · 0.27 |
| 27 | Yig | deep | 6725 | 25% · 76 s · 1.09 | 100% · 116 s · 0.66 | 100% · 129 s · 0.32 |
| 28 | Yeb | deep | 7400 | 0% · 77 s · 1.13 | 100% · 126 s · 0.66 | 100% · 118 s · 0.21 |
| 29 | Tsathoggua | deep | 5450 | 75% · 68 s · 0.94 | 100% · 113 s · 0.65 | 100% · 121 s · 0.42 |
| 30 | Nug | deep | 7150 | 67% · 86 s · 0.95 | 100% · 110 s · 0.56 | 100% · 122 s · 0.16 |
| 31 | Bokrug | deep | 6450 | 83% · 92 s · 0.95 | 100% · 124 s · 0.65 | 100% · 130 s · 0.16 |
| 32 | The Great Ones | deep | 7700 | 17% · 85 s · 1.14 | 100% · 114 s · 0.61 | 100% · 124 s · 0.20 |
| 33 | Rhan-Tegoth | deep | 6400 | 42% · 72 s · 1.03 | 100% · 104 s · 0.60 | 100% · 127 s · 0.17 |
| 34 | Ghatanothoa | deep | 7850 | 67% · 144 s · 0.93 | 100% · 158 s · 0.63 | 100% · 138 s · 0.18 |
| 35 | Hastur | deep | 8200 | 58% · 119 s · 0.94 | 83% · 129 s · 0.76 | 100% · 131 s · 0.23 |
| 36 | Zkauba the Wizard | last | 6475 | 33% · 113 s · 1.00 | 100% · 150 s · 0.57 | 100% · 160 s · 0.19 |
| 37 | The Thing Beyond Erich Zann's Window | last | 5950 | 42% · 113 s · 1.02 | 92% · 152 s · 0.67 | 100% · 133 s · 0.21 |
| 38 | The Daemon Pipers | last | 6400 | 83% · 78 s · 0.83 | 92% · 112 s · 0.58 | 100% · 123 s · 0.32 |
| 39 | The Other Gods | last | 6150 | 75% · 94 s · 0.90 | 92% · 132 s · 0.76 | 100% · 138 s · 0.18 |
| 40 | Nyarlathotep | last | 6000 | 0% · 39 s · 1.89 | 92% · 147 s · 0.70 | 100% · 136 s · 0.27 |
| 41 | The Ancient Ones | last | 9450 | 0% · 91 s · 1.30 | 100% · 147 s · 0.59 | 100% · 130 s · 0.12 |
| 42 | Yog-Sothoth | last | 5250 | 75% · 134 s · 0.90 | 100% · 183 s · 0.62 | 100% · 117 s · 0.18 |
| 43 | 'Umr at-Tawil | last | 10150 | 8% · 151 s · 1.58 | 92% · 187 s · 0.47 | 100% · 137 s · 0.28 |
| 44 | Shub-Niggurath | last | 10500 | 25% · 139 s · 1.08 | 100% · 159 s · 0.61 | 100% · 143 s · 0.28 |
| 45 | Azathoth | last | 13350 | 25% · 167 s · 1.01 | 100% · 218 s · 0.75 | 100% · 232 s · 0.23 |
| 46 | Elder Shoggoth | middle | 5200 | 50% · 82 s · 1.05 | 100% · 109 s · 0.62 | 100% · 114 s · 0.15 |
| 47 | Polyp Swarm | middle | 4350 | 83% · 78 s · 0.80 | 100% · 95 s · 0.48 | 100% · 99 s · 0.25 |
