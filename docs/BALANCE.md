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
| 1 | Dr. Muñoz | first | 1100 | 1/0/1 +0, 4 doses | 0% · 33 s · 1.68 | 100% · 80 s · 0.74 | 100% · 103 s · 0.31 |
| 2 | Charles le Sorcier | first | 1800 | 3/1/2 +1, 4 doses | 0% · 61 s · 1.64 | 100% · 109 s · 0.69 | 100% · 104 s · 0.35 |
| 3 | The Outsider | first | 1950 | 4/2/4 +2, 4 doses | 0% · 47 s · 1.36 | 100% · 83 s · 0.72 | 100% · 99 s · 0.25 |
| 4 | Ephraim Waite | first | 2950 | 5/2/5 +3, 5 doses | 0% · 68 s · 1.24 | 83% · 121 s · 0.83 | 100% · 134 s · 0.59 |
| 5 | The Colour Out of Space | first | 1300 | 6/3/5 +3, 5 doses | 0% · 67 s · 2.43 | 83% · 116 s · 0.86 | 100% · 123 s · 0.45 |
| 6 | The Hound | first | 1970 | 6/3/6 +4, 5 doses | 0% · 33 s · 1.34 | 67% · 65 s · 0.89 | 100% · 111 s · 0.27 |
| 7 | Keziah Mason and Brown Jenkin | first | 2430 | 7/3/6 +4, 5 doses | 0% · 39 s · 1.47 | 67% · 85 s · 0.86 | 100% · 114 s · 0.21 |
| 8 | The Unnamable | first | 3750 | 7/3/7 +4, 6 doses | 0% · 36 s · 2.32 | 83% · 108 s · 0.69 | 100% · 111 s · 0.17 |
| 9 | The Black Man | first | 3600 | 8/4/7 +5, 6 doses | 0% · 50 s · 1.65 | 67% · 110 s · 0.88 | 100% · 116 s · 0.18 |
| 10 | The Haunter of the Dark | first | 3900 | 8/4/8 +5, 6 doses | 0% · 44 s · 1.84 | 75% · 271 s · 0.79 | 92% · 217 s · 0.36 |
| 11 | The Gorgon of Medusa's Coil | first | 3350 | 9/4/9 +5, 7 doses | 0% · 49 s · 1.23 | 83% · 92 s · 0.72 | 100% · 108 s · 0.19 |
| 12 | The Terrible Old Man | first | 2900 | 10/5/9 +5, 7 doses | 0% · 47 s · 1.22 | 92% · 80 s · 0.75 | 100% · 109 s · 0.31 |
| 13 | Simon Orne | middle | 3100 | 10/5/10 +5, 7 doses | 0% · 39 s · 1.51 | 75% · 91 s · 0.85 | 100% · 126 s · 0.29 |
| 14 | Edward Hutchinson | middle | 4300 | 11/5/10 +5, 7 doses | 0% · 30 s · 2.69 | 75% · 125 s · 0.91 | 100% · 133 s · 0.38 |
| 15 | Lilith | middle | 3000 | 11/5/10 +5, 8 doses | 0% · 45 s · 1.40 | 92% · 104 s · 0.81 | 100% · 139 s · 0.25 |
| 16 | The Shunned House Entity | middle | 5050 | 11/5/11 +5, 8 doses | 0% · 49 s · 1.66 | 75% · 129 s · 0.85 | 100% · 142 s · 0.54 |
| 17 | Joseph Curwen | middle | 7250 | 12/6/11 +5, 8 doses | 0% · 75 s · 1.95 | 67% · 191 s · 0.88 | 100% · 178 s · 0.33 |
| 18 | Wilbur Whateley | middle | 3150 | 12/6/12 +5, 8 doses | 0% · 46 s · 1.62 | 58% · 109 s · 0.84 | 100% · 129 s · 0.30 |
| 19 | The Dunwich Horror | middle | 5700 | 13/6/12 +5, 9 doses | 8% · 85 s · 1.30 | 50% · 120 s · 1.01 | 100% · 142 s · 0.29 |
| 20 | The Whisperer in Akeley's Chair | middle | 5600 | 13/6/13 +5, 9 doses | 8% · 95 s · 1.20 | 75% · 119 s · 0.80 | 100% · 115 s · 0.22 |
| 21 | The Horror at Martin's Beach | middle | 7250 | 14/6/13 +5, 9 doses | 0% · 107 s · 1.41 | 58% · 198 s · 0.88 | 100% · 170 s · 0.17 |
| 22 | Father Dagon and Mother Hydra | middle | 4700 | 12/5/11 +5, 10 doses | 33% · 101 s · 1.06 | 33% · 147 s · 1.05 | 100% · 180 s · 0.34 |
| 23 | Hypnos | middle | 6050 | 15/7/14 +5, 10 doses | 8% · 91 s · 1.16 | 58% · 135 s · 0.86 | 100% · 138 s · 0.19 |
| 24 | The Colossus Beneath the Pyramids | middle | 5900 | 16/8/16 +5, 10 doses | 0% · 74 s · 1.44 | 33% · 132 s · 0.98 | 100% · 131 s · 0.24 |
| 25 | High Priest Not to Be Described | middle | 6600 | 18/8/17 +5, 10 doses | 0% · 91 s · 1.23 | 75% · 129 s · 0.83 | 100% · 138 s · 0.20 |
| 26 | Cthulhu | deep | 6950 | 16/8/16 +5, 10 doses | 8% · 117 s · 1.56 | 33% · 179 s · 1.28 | 100% · 208 s · 0.43 |
| 27 | Yig | deep | 6350 | 16/8/16 +5, 10 doses | 0% · 67 s · 1.43 | 67% · 137 s · 0.91 | 100% · 165 s · 0.42 |
| 28 | Yeb | deep | 7400 | 16/8/16 +5, 10 doses | 0% · 73 s · 1.53 | 92% · 162 s · 0.81 | 100% · 159 s · 0.28 |
| 29 | Tsathoggua | deep | 5450 | 16/8/16 +5, 10 doses | 0% · 73 s · 1.20 | 75% · 148 s · 0.92 | 100% · 143 s · 0.54 |
| 30 | Nug | deep | 7150 | 16/8/16 +5, 10 doses | 0% · 82 s · 1.32 | 83% · 152 s · 0.84 | 100% · 153 s · 0.19 |
| 31 | Bokrug | deep | 7600 | 16/8/16 +5, 10 doses | 0% · 92 s · 1.30 | 75% · 153 s · 0.89 | 100% · 160 s · 0.23 |
| 32 | The Great Ones | deep | 7700 | 16/8/16 +5, 10 doses | 0% · 84 s · 1.42 | 67% · 151 s · 0.94 | 100% · 158 s · 0.24 |
| 33 | Rhan-Tegoth | deep | 6400 | 16/8/16 +5, 10 doses | 0% · 52 s · 1.73 | 58% · 131 s · 0.91 | 100% · 165 s · 0.29 |
| 34 | Ghatanothoa | deep | 9800 | 16/8/16 +5, 10 doses | 0% · 136 s · 1.27 | 50% · 195 s · 0.89 | 100% · 174 s · 0.26 |
| 35 | Hastur | deep | 8200 | 16/8/16 +5, 10 doses | 8% · 154 s · 1.16 | 92% · 170 s · 0.81 | 100% · 160 s · 0.20 |
| 36 | Zkauba the Wizard | last | 7700 | 18/9/18 +5, 10 doses | 0% · 111 s · 1.34 | 92% · 202 s · 0.84 | 100% · 190 s · 0.25 |
| 37 | The Thing Beyond Erich Zann's Window | last | 7450 | 19/9/18 +5, 10 doses | 0% · 108 s · 1.27 | 50% · 187 s · 0.97 | 100% · 169 s · 0.35 |
| 38 | The Daemon Pipers | last | 6400 | 19/9/18 +5, 10 doses | 8% · 103 s · 1.14 | 17% · 130 s · 1.09 | 100% · 164 s · 0.45 |
| 39 | The Other Gods | last | 7500 | 19/9/18 +5, 10 doses | 17% · 113 s · 1.22 | 25% · 168 s · 1.07 | 100% · 162 s · 0.26 |
| 40 | Nyarlathotep | last | 6000 | 19/9/18 +5, 10 doses | 0% · 31 s · 2.63 | 92% · 185 s · 0.72 | 100% · 168 s · 0.31 |
| 41 | The Ancient Ones | last | 9450 | 19/9/18 +5, 10 doses | 0% · 91 s · 1.61 | 67% · 206 s · 0.86 | 100% · 190 s · 0.30 |
| 42 | Yog-Sothoth | last | 5250 | 19/9/18 +5, 10 doses | 0% · 136 s · 1.18 | 50% · 226 s · 0.94 | 100% · 159 s · 0.22 |
| 43 | 'Umr at-Tawil | last | 10150 | 19/9/18 +5, 10 doses | 0% · 84 s · 1.74 | 75% · 197 s · 0.75 | 100% · 172 s · 0.27 |
| 44 | Shub-Niggurath | last | 10500 | 19/9/18 +5, 10 doses | 0% · 122 s · 1.41 | 58% · 214 s · 0.92 | 100% · 189 s · 0.37 |
| 45 | Azathoth | last | 13350 | 19/9/18 +5, 10 doses | 0% · 163 s · 1.26 | 17% · 259 s · 1.03 | 100% · 294 s · 0.29 |
| 46 | Elder Shoggoth | middle | 6000 | 15/7/14 +5, 10 doses | 0% · 64 s · 1.48 | 58% · 127 s · 0.92 | 100% · 137 s · 0.23 |
| 47 | Polyp Swarm | middle | 5150 | 15/7/14 +5, 10 doses | 0% · 67 s · 1.22 | 42% · 130 s · 0.95 | 92% · 121 s · 0.42 |

## With half of it

The same person come too early, with half of the levels, of the cane's edge and of the doses past the first four: the first two rings, where a
player goes wherever the road leads. What is short of a horror's standing is lifted 60% of the way to it (`src/systems/measure.ts`).

| # | Boss | Band | Health | Masher | Learner | Adept |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Dr. Muñoz | first | 1100 | 0% · 33 s · 1.76 | 100% · 81 s · 0.74 | 100% · 106 s · 0.35 |
| 2 | Charles le Sorcier | first | 1800 | 0% · 51 s · 2.07 | 92% · 116 s · 0.80 | 92% · 119 s · 0.59 |
| 3 | The Outsider | first | 1950 | 0% · 47 s · 1.50 | 67% · 88 s · 0.90 | 100% · 110 s · 0.26 |
| 4 | Ephraim Waite | first | 2950 | 0% · 64 s · 1.70 | 8% · 136 s · 1.32 | 50% · 157 s · 0.99 |
| 5 | The Colour Out of Space | first | 1300 | 0% · 56 s · 7.19 | 0% · 114 s · 1.89 | 100% · 143 s · 0.63 |
| 6 | The Hound | first | 1970 | 0% · 24 s · 1.95 | 33% · 76 s · 1.15 | 100% · 140 s · 0.38 |
| 7 | Keziah Mason and Brown Jenkin | first | 2430 | 0% · 31 s · 2.00 | 25% · 90 s · 1.32 | 100% · 139 s · 0.31 |
| 8 | The Unnamable | first | 3750 | 0% · 32 s · 3.05 | 25% · 130 s · 1.26 | 100% · 135 s · 0.24 |
| 9 | The Black Man | first | 3600 | 0% · 40 s · 2.42 | 42% · 132 s · 1.03 | 100% · 145 s · 0.32 |
| 10 | The Haunter of the Dark | first | 3900 | 0% · 32 s · 2.93 | 25% · 203 s · 1.18 | 92% · 356 s · 0.59 |
| 11 | The Gorgon of Medusa's Coil | first | 3350 | 0% · 33 s · 2.32 | 25% · 109 s · 1.21 | 100% · 131 s · 0.21 |
| 12 | The Terrible Old Man | first | 2900 | 0% · 37 s · 1.87 | 33% · 93 s · 1.60 | 92% · 138 s · 0.56 |
| 13 | Simon Orne | middle | 3100 | 0% · 31 s · 2.53 | 0% · 60 s · 2.20 | 100% · 157 s · 0.45 |
| 14 | Edward Hutchinson | middle | 4300 | 0% · 23 s · 4.66 | 0% · 92 s · 1.68 | 75% · 150 s · 0.73 |
| 15 | Lilith | middle | 3000 | 0% · 35 s · 2.28 | 8% · 119 s · 1.84 | 100% · 170 s · 0.50 |
| 16 | The Shunned House Entity | middle | 5050 | 0% · 32 s · 2.85 | 0% · 112 s · 1.46 | 67% · 174 s · 0.96 |
| 17 | Joseph Curwen | middle | 7250 | 0% · 53 s · 2.94 | 0% · 166 s · 1.57 | 100% · 216 s · 0.60 |
| 18 | Wilbur Whateley | middle | 3150 | 0% · 33 s · 2.98 | 25% · 134 s · 1.49 | 92% · 194 s · 0.64 |
| 19 | The Dunwich Horror | middle | 5700 | 0% · 42 s · 2.89 | 0% · 69 s · 2.49 | 100% · 177 s · 0.56 |
| 20 | The Whisperer in Akeley's Chair | middle | 5600 | 0% · 66 s · 1.82 | 17% · 158 s · 1.25 | 75% · 150 s · 0.63 |
| 21 | The Horror at Martin's Beach | middle | 7250 | 0% · 69 s · 2.71 | 8% · 231 s · 1.61 | 100% · 232 s · 0.46 |
| 22 | Father Dagon and Mother Hydra | middle | 4700 | 0% · 82 s · 1.91 | 0% · 113 s · 1.91 | 58% · 259 s · 0.89 |
| 23 | Hypnos | middle | 6050 | 0% · 75 s · 1.74 | 0% · 134 s · 1.34 | 83% · 182 s · 0.61 |
| 24 | The Colossus Beneath the Pyramids | middle | 5900 | 0% · 45 s · 2.82 | 0% · 96 s · 1.74 | 100% · 168 s · 0.36 |
| 25 | High Priest Not to Be Described | middle | 6600 | 0% · 53 s · 2.27 | 0% · 131 s · 1.33 | 83% · 162 s · 0.38 |
| 46 | Elder Shoggoth | middle | 6000 | 0% · 38 s · 2.83 | 0% · 84 s · 1.99 | 100% · 170 s · 0.36 |
| 47 | Polyp Swarm | middle | 5150 | 0% · 51 s · 2.06 | 0% · 101 s · 1.63 | 67% · 159 s · 0.83 |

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
| 1 | Dr. Muñoz | first | 1100 | 42% · 41 s · 1.04 | 100% · 61 s · 0.36 | 100% · 72 s · 0.16 |
| 2 | Charles le Sorcier | first | 1800 | 100% · 69 s · 0.87 | 100% · 75 s · 0.46 | 100% · 77 s · 0.24 |
| 3 | The Outsider | first | 1950 | 83% · 45 s · 0.88 | 100% · 62 s · 0.43 | 100% · 72 s · 0.11 |
| 4 | Ephraim Waite | first | 2950 | 100% · 68 s · 0.70 | 100% · 85 s · 0.49 | 100% · 94 s · 0.34 |
| 5 | The Colour Out of Space | first | 1300 | 100% · 61 s · 0.72 | 100% · 87 s · 0.56 | 100% · 87 s · 0.32 |
| 6 | The Hound | first | 1970 | 83% · 31 s · 0.87 | 100% · 52 s · 0.50 | 100% · 84 s · 0.15 |
| 7 | Keziah Mason and Brown Jenkin | first | 2430 | 42% · 30 s · 1.02 | 100% · 69 s · 0.34 | 100% · 76 s · 0.10 |
| 8 | The Unnamable | first | 3750 | 0% · 43 s · 1.46 | 100% · 79 s · 0.44 | 100% · 82 s · 0.15 |
| 9 | The Black Man | first | 3600 | 42% · 58 s · 1.01 | 100% · 77 s · 0.42 | 100% · 88 s · 0.08 |
| 10 | The Haunter of the Dark | first | 3900 | 17% · 55 s · 1.22 | 92% · 164 s · 0.54 | 100% · 137 s · 0.13 |
| 11 | The Gorgon of Medusa's Coil | first | 3350 | 75% · 51 s · 0.80 | 100% · 72 s · 0.45 | 100% · 83 s · 0.10 |
| 12 | The Terrible Old Man | first | 2900 | 100% · 41 s · 0.75 | 100% · 62 s · 0.44 | 100% · 73 s · 0.12 |
| 13 | Simon Orne | middle | 3100 | 50% · 48 s · 0.99 | 100% · 79 s · 0.46 | 100% · 95 s · 0.19 |
| 14 | Edward Hutchinson | middle | 4300 | 0% · 33 s · 1.96 | 92% · 97 s · 0.66 | 100% · 98 s · 0.22 |
| 15 | Lilith | middle | 3000 | 42% · 48 s · 1.00 | 100% · 76 s · 0.54 | 100% · 99 s · 0.16 |
| 16 | The Shunned House Entity | middle | 5050 | 8% · 69 s · 1.21 | 100% · 107 s · 0.60 | 100% · 112 s · 0.42 |
| 17 | Joseph Curwen | middle | 7250 | 8% · 109 s · 1.47 | 100% · 150 s · 0.50 | 100% · 135 s · 0.24 |
| 18 | Wilbur Whateley | middle | 3150 | 58% · 47 s · 0.99 | 100% · 91 s · 0.47 | 100% · 116 s · 0.21 |
| 19 | The Dunwich Horror | middle | 5700 | 100% · 72 s · 0.77 | 100% · 96 s · 0.64 | 100% · 115 s · 0.21 |
| 20 | The Whisperer in Akeley's Chair | middle | 5600 | 50% · 74 s · 0.92 | 92% · 89 s · 0.53 | 100% · 86 s · 0.14 |
| 21 | The Horror at Martin's Beach | middle | 7250 | 42% · 119 s · 1.05 | 100% · 144 s · 0.45 | 100% · 127 s · 0.10 |
| 22 | Father Dagon and Mother Hydra | middle | 4700 | 75% · 93 s · 0.87 | 92% · 131 s · 0.66 | 100% · 141 s · 0.27 |
| 23 | Hypnos | middle | 6050 | 67% · 85 s · 0.87 | 100% · 108 s · 0.64 | 100% · 111 s · 0.18 |
| 24 | The Colossus Beneath the Pyramids | middle | 5900 | 25% · 77 s · 1.04 | 100% · 104 s · 0.68 | 100% · 103 s · 0.17 |
| 25 | High Priest Not to Be Described | middle | 6600 | 58% · 83 s · 0.91 | 100% · 102 s · 0.54 | 100% · 109 s · 0.12 |
| 26 | Cthulhu | deep | 6950 | 83% · 114 s · 0.85 | 83% · 166 s · 0.81 | 100% · 175 s · 0.35 |
| 27 | Yig | deep | 6350 | 33% · 79 s · 1.07 | 100% · 117 s · 0.69 | 100% · 126 s · 0.30 |
| 28 | Yeb | deep | 7400 | 0% · 77 s · 1.22 | 100% · 134 s · 0.65 | 100% · 128 s · 0.22 |
| 29 | Tsathoggua | deep | 5450 | 58% · 72 s · 0.99 | 100% · 115 s · 0.66 | 100% · 116 s · 0.39 |
| 30 | Nug | deep | 7150 | 42% · 87 s · 1.04 | 100% · 120 s · 0.57 | 100% · 130 s · 0.15 |
| 31 | Bokrug | deep | 7600 | 42% · 96 s · 1.02 | 100% · 130 s · 0.69 | 100% · 138 s · 0.17 |
| 32 | The Great Ones | deep | 7700 | 0% · 81 s · 1.22 | 100% · 124 s · 0.74 | 100% · 132 s · 0.17 |
| 33 | Rhan-Tegoth | deep | 6400 | 0% · 61 s · 1.25 | 100% · 112 s · 0.67 | 100% · 130 s · 0.21 |
| 34 | Ghatanothoa | deep | 9800 | 58% · 144 s · 0.97 | 100% · 161 s · 0.49 | 100% · 143 s · 0.15 |
| 35 | Hastur | deep | 8200 | 83% · 121 s · 0.80 | 100% · 126 s · 0.56 | 100% · 121 s · 0.15 |
| 36 | Zkauba the Wizard | last | 7700 | 0% · 118 s · 1.09 | 100% · 162 s · 0.62 | 100% · 159 s · 0.20 |
| 37 | The Thing Beyond Erich Zann's Window | last | 7450 | 33% · 105 s · 1.02 | 100% · 156 s · 0.63 | 100% · 133 s · 0.20 |
| 38 | The Daemon Pipers | last | 6400 | 50% · 85 s · 0.95 | 92% · 119 s · 0.63 | 100% · 131 s · 0.31 |
| 39 | The Other Gods | last | 7500 | 50% · 96 s · 0.98 | 83% · 135 s · 0.73 | 100% · 142 s · 0.19 |
| 40 | Nyarlathotep | last | 6000 | 0% · 36 s · 2.01 | 92% · 155 s · 0.70 | 100% · 140 s · 0.24 |
| 41 | The Ancient Ones | last | 9450 | 0% · 101 s · 1.29 | 100% · 161 s · 0.60 | 100% · 145 s · 0.14 |
| 42 | Yog-Sothoth | last | 5250 | 58% · 130 s · 0.94 | 100% · 186 s · 0.70 | 100% · 121 s · 0.16 |
| 43 | 'Umr at-Tawil | last | 10150 | 17% · 123 s · 1.36 | 92% · 156 s · 0.58 | 100% · 123 s · 0.21 |
| 44 | Shub-Niggurath | last | 10500 | 0% · 135 s · 1.14 | 92% · 172 s · 0.74 | 100% · 146 s · 0.28 |
| 45 | Azathoth | last | 13350 | 33% · 176 s · 1.04 | 100% · 230 s · 0.81 | 100% · 244 s · 0.28 |
| 46 | Elder Shoggoth | middle | 6000 | 67% · 75 s · 0.99 | 100% · 99 s · 0.65 | 100% · 106 s · 0.18 |
| 47 | Polyp Swarm | middle | 5150 | 67% · 67 s · 0.94 | 92% · 92 s · 0.57 | 100% · 92 s · 0.25 |
