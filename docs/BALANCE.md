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
| 1 | Dr. Muñoz | first | 1100 | 1/0/1 +0, 4 doses | 0% · 38 s · 1.38 | 83% · 77 s · 0.81 | 100% · 101 s · 0.30 |
| 2 | Charles le Sorcier | first | 1800 | 3/1/2 +1, 4 doses | 0% · 64 s · 1.42 | 92% · 103 s · 0.67 | 100% · 110 s · 0.34 |
| 3 | The Outsider | first | 2050 | 4/2/4 +2, 4 doses | 0% · 44 s · 1.42 | 92% · 84 s · 0.78 | 100% · 107 s · 0.21 |
| 4 | Ephraim Waite | first | 3250 | 5/2/5 +3, 5 doses | 17% · 83 s · 1.15 | 67% · 117 s · 0.85 | 100% · 145 s · 0.71 |
| 5 | The Colour Out of Space | first | 1050 | 6/3/5 +3, 5 doses | 0% · 67 s · 2.38 | 75% · 117 s · 0.96 | 100% · 122 s · 0.50 |
| 6 | The Hound | first | 1970 | 6/3/6 +4, 5 doses | 0% · 33 s · 1.28 | 83% · 61 s · 0.80 | 100% · 110 s · 0.29 |
| 7 | Keziah Mason and Brown Jenkin | first | 2755 | 7/3/6 +4, 5 doses | 17% · 45 s · 1.32 | 75% · 82 s · 0.78 | 100% · 117 s · 0.26 |
| 8 | The Unnamable | first | 3750 | 7/3/7 +4, 6 doses | 0% · 43 s · 2.01 | 75% · 103 s · 0.69 | 100% · 108 s · 0.23 |
| 9 | The Black Man | first | 3600 | 8/4/7 +5, 6 doses | 0% · 53 s · 1.66 | 92% · 108 s · 0.66 | 100% · 111 s · 0.16 |
| 10 | The Haunter of the Dark | first | 3900 | 8/4/8 +5, 6 doses | 0% · 57 s · 1.62 | 67% · 240 s · 0.86 | 92% · 310 s · 0.38 |
| 11 | The Gorgon of Medusa's Coil | first | 4525 | 9/4/9 +5, 7 doses | 0% · 35 s · 1.42 | 92% · 91 s · 0.75 | 100% · 108 s · 0.16 |
| 12 | The Terrible Old Man | first | 2900 | 10/5/9 +5, 7 doses | 0% · 44 s · 1.26 | 83% · 77 s · 0.88 | 100% · 102 s · 0.26 |
| 13 | Simon Orne | middle | 3100 | 10/5/10 +5, 7 doses | 0% · 42 s · 1.34 | 75% · 90 s · 0.88 | 100% · 114 s · 0.30 |
| 14 | Edward Hutchinson | middle | 4300 | 11/5/10 +5, 7 doses | 0% · 30 s · 2.58 | 75% · 119 s · 0.93 | 100% · 121 s · 0.40 |
| 15 | Lilith | middle | 3400 | 11/5/10 +5, 8 doses | 0% · 56 s · 1.30 | 67% · 110 s · 0.97 | 100% · 142 s · 0.34 |
| 16 | The Shunned House Entity | middle | 5050 | 11/5/11 +5, 8 doses | 0% · 46 s · 1.68 | 50% · 127 s · 1.01 | 100% · 140 s · 0.51 |
| 17 | Joseph Curwen | middle | 7250 | 12/6/11 +5, 8 doses | 0% · 73 s · 1.70 | 75% · 176 s · 0.77 | 100% · 171 s · 0.37 |
| 18 | Wilbur Whateley | middle | 4250 | 12/6/12 +5, 8 doses | 8% · 68 s · 1.70 | 58% · 104 s · 0.91 | 83% · 136 s · 0.52 |
| 19 | The Dunwich Horror | middle | 5925 | 13/6/12 +5, 9 doses | 8% · 92 s · 1.42 | 33% · 128 s · 1.19 | 100% · 142 s · 0.31 |
| 20 | The Whisperer in Akeley's Chair | middle | 5600 | 13/6/13 +5, 9 doses | 8% · 82 s · 1.19 | 67% · 123 s · 0.78 | 92% · 119 s · 0.29 |
| 21 | The Horror at Martin's Beach | middle | 7250 | 14/6/13 +5, 9 doses | 8% · 105 s · 1.31 | 50% · 181 s · 0.87 | 92% · 181 s · 0.23 |
| 22 | Father Dagon and Mother Hydra | middle | 4700 | 12/5/11 +5, 10 doses | 33% · 100 s · 1.10 | 58% · 161 s · 0.98 | 92% · 179 s · 0.36 |
| 23 | Hypnos | middle | 6050 | 15/7/14 +5, 10 doses | 17% · 93 s · 1.22 | 33% · 152 s · 1.03 | 100% · 169 s · 0.30 |
| 24 | The Colossus Beneath the Pyramids | middle | 4725 | 16/8/16 +5, 10 doses | 0% · 72 s · 1.35 | 58% · 127 s · 0.97 | 100% · 129 s · 0.19 |
| 25 | High Priest Not to Be Described | middle | 8250 | 18/8/17 +5, 10 doses | 0% · 88 s · 1.18 | 67% · 131 s · 0.88 | 100% · 131 s · 0.16 |
| 26 | Cthulhu | deep | 6950 | 16/8/16 +5, 10 doses | 33% · 132 s · 1.31 | 17% · 185 s · 1.48 | 100% · 208 s · 0.47 |
| 27 | Yig | deep | 6725 | 16/8/16 +5, 10 doses | 0% · 64 s · 1.41 | 75% · 134 s · 0.91 | 100% · 160 s · 0.46 |
| 28 | Yeb | deep | 7400 | 16/8/16 +5, 10 doses | 0% · 75 s · 1.38 | 92% · 153 s · 0.77 | 100% · 142 s · 0.26 |
| 29 | Tsathoggua | deep | 5450 | 16/8/16 +5, 10 doses | 8% · 78 s · 1.16 | 67% · 131 s · 0.89 | 100% · 129 s · 0.52 |
| 30 | Nug | deep | 7150 | 16/8/16 +5, 10 doses | 0% · 81 s · 1.24 | 92% · 135 s · 0.76 | 100% · 146 s · 0.24 |
| 31 | Bokrug | deep | 6450 | 16/8/16 +5, 10 doses | 0% · 91 s · 1.20 | 92% · 148 s · 0.85 | 100% · 157 s · 0.20 |
| 32 | The Great Ones | deep | 7700 | 16/8/16 +5, 10 doses | 0% · 81 s · 1.32 | 83% · 139 s · 0.85 | 100% · 151 s · 0.21 |
| 33 | Rhan-Tegoth | deep | 6400 | 16/8/16 +5, 10 doses | 0% · 27 s · 1.86 | 83% · 121 s · 0.87 | 100% · 149 s · 0.30 |
| 34 | Ghatanothoa | deep | 7850 | 16/8/16 +5, 10 doses | 0% · 130 s · 1.31 | 58% · 202 s · 0.95 | 100% · 184 s · 0.26 |
| 35 | Hastur | deep | 8200 | 16/8/16 +5, 10 doses | 0% · 116 s · 1.26 | 58% · 173 s · 0.87 | 100% · 159 s · 0.26 |
| 36 | Zkauba the Wizard | last | 6475 | 18/9/18 +5, 10 doses | 0% · 109 s · 1.27 | 58% · 189 s · 0.88 | 100% · 181 s · 0.24 |
| 37 | The Thing Beyond Erich Zann's Window | last | 5950 | 19/9/18 +5, 10 doses | 0% · 111 s · 1.28 | 58% · 189 s · 0.91 | 100% · 172 s · 0.32 |
| 38 | The Daemon Pipers | last | 6400 | 19/9/18 +5, 10 doses | 0% · 81 s · 1.15 | 25% · 123 s · 1.00 | 100% · 169 s · 0.44 |
| 39 | The Other Gods | last | 6150 | 19/9/18 +5, 10 doses | 0% · 95 s · 1.18 | 33% · 145 s · 1.04 | 100% · 172 s · 0.28 |
| 40 | Nyarlathotep | last | 6000 | 19/9/18 +5, 10 doses | 0% · 36 s · 2.52 | 50% · 185 s · 0.92 | 100% · 156 s · 0.21 |
| 41 | The Ancient Ones | last | 9450 | 19/9/18 +5, 10 doses | 0% · 91 s · 1.47 | 83% · 189 s · 0.85 | 100% · 172 s · 0.25 |
| 42 | Yog-Sothoth | last | 5250 | 19/9/18 +5, 10 doses | 0% · 130 s · 1.27 | 42% · 223 s · 0.99 | 100% · 171 s · 0.23 |
| 43 | 'Umr at-Tawil | last | 10150 | 19/9/18 +5, 10 doses | 0% · 86 s · 1.69 | 92% · 209 s · 0.52 | 100% · 176 s · 0.22 |
| 44 | Shub-Niggurath | last | 10500 | 19/9/18 +5, 10 doses | 0% · 129 s · 1.30 | 58% · 205 s · 0.96 | 100% · 189 s · 0.38 |
| 45 | Azathoth | last | 13350 | 19/9/18 +5, 10 doses | 0% · 164 s · 1.21 | 33% · 266 s · 1.00 | 100% · 297 s · 0.36 |
| 46 | Elder Shoggoth | middle | 5200 | 15/7/14 +5, 10 doses | 0% · 68 s · 1.95 | 58% · 136 s · 1.01 | 100% · 146 s · 0.22 |
| 47 | Polyp Swarm | middle | 4350 | 15/7/14 +5, 10 doses | 0% · 85 s · 1.30 | 58% · 128 s · 0.91 | 83% · 130 s · 0.55 |

## With half of it

The same person come too early, with half of the levels, of the cane's edge and of the doses past the first four: the first two rings, where a
player goes wherever the road leads. What is short of a horror's standing is lifted 60% of the way to it (`src/systems/measure.ts`).

| # | Boss | Band | Health | Masher | Learner | Adept |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Dr. Muñoz | first | 1100 | 0% · 37 s · 1.41 | 83% · 80 s · 0.82 | 100% · 102 s · 0.35 |
| 2 | Charles le Sorcier | first | 1800 | 0% · 59 s · 1.71 | 83% · 113 s · 0.76 | 100% · 124 s · 0.38 |
| 3 | The Outsider | first | 2050 | 0% · 45 s · 1.54 | 42% · 92 s · 1.03 | 100% · 113 s · 0.28 |
| 4 | Ephraim Waite | first | 3250 | 0% · 51 s · 1.73 | 0% · 112 s · 1.28 | 50% · 158 s · 0.96 |
| 5 | The Colour Out of Space | first | 1050 | 0% · 55 s · 7.16 | 8% · 133 s · 1.78 | 100% · 147 s · 0.73 |
| 6 | The Hound | first | 1970 | 0% · 22 s · 1.89 | 42% · 74 s · 1.11 | 100% · 134 s · 0.37 |
| 7 | Keziah Mason and Brown Jenkin | first | 2755 | 0% · 37 s · 2.04 | 33% · 80 s · 1.17 | 83% · 151 s · 0.47 |
| 8 | The Unnamable | first | 3750 | 0% · 36 s · 2.72 | 42% · 127 s · 1.10 | 100% · 126 s · 0.32 |
| 9 | The Black Man | first | 3600 | 0% · 42 s · 2.22 | 33% · 138 s · 1.09 | 83% · 139 s · 0.58 |
| 10 | The Haunter of the Dark | first | 3900 | 0% · 45 s · 2.53 | 17% · 221 s · 1.30 | 67% · 381 s · 0.62 |
| 11 | The Gorgon of Medusa's Coil | first | 4525 | 0% · 30 s · 2.43 | 0% · 62 s · 1.56 | 92% · 132 s · 0.33 |
| 12 | The Terrible Old Man | first | 2900 | 0% · 32 s · 1.85 | 0% · 52 s · 1.89 | 83% · 170 s · 0.68 |
| 13 | Simon Orne | middle | 3100 | 0% · 31 s · 2.34 | 8% · 119 s · 1.73 | 100% · 149 s · 0.51 |
| 14 | Edward Hutchinson | middle | 4300 | 0% · 23 s · 4.42 | 0% · 103 s · 1.46 | 100% · 144 s · 0.59 |
| 15 | Lilith | middle | 3400 | 0% · 35 s · 2.29 | 0% · 66 s · 2.11 | 75% · 173 s · 0.75 |
| 16 | The Shunned House Entity | middle | 5050 | 0% · 32 s · 2.98 | 0% · 112 s · 1.61 | 75% · 165 s · 0.89 |
| 17 | Joseph Curwen | middle | 7250 | 0% · 45 s · 2.74 | 25% · 206 s · 1.20 | 83% · 211 s · 0.74 |
| 18 | Wilbur Whateley | middle | 4250 | 0% · 42 s · 3.14 | 8% · 148 s · 1.58 | 58% · 160 s · 0.90 |
| 19 | The Dunwich Horror | middle | 5925 | 0% · 38 s · 3.18 | 0% · 66 s · 2.65 | 100% · 173 s · 0.58 |
| 20 | The Whisperer in Akeley's Chair | middle | 5600 | 0% · 69 s · 1.60 | 0% · 100 s · 1.24 | 67% · 181 s · 0.74 |
| 21 | The Horror at Martin's Beach | middle | 7250 | 0% · 51 s · 2.54 | 0% · 138 s · 1.57 | 83% · 256 s · 0.54 |
| 22 | Father Dagon and Mother Hydra | middle | 4700 | 0% · 83 s · 1.90 | 0% · 113 s · 1.69 | 58% · 230 s · 0.83 |
| 23 | Hypnos | middle | 6050 | 0% · 77 s · 1.74 | 0% · 119 s · 1.51 | 75% · 184 s · 0.63 |
| 24 | The Colossus Beneath the Pyramids | middle | 4725 | 0% · 46 s · 2.74 | 0% · 77 s · 2.02 | 100% · 162 s · 0.38 |
| 25 | High Priest Not to Be Described | middle | 8250 | 0% · 55 s · 2.06 | 0% · 113 s · 1.45 | 92% · 176 s · 0.49 |
| 46 | Elder Shoggoth | middle | 5200 | 0% · 47 s · 3.36 | 0% · 83 s · 2.06 | 100% · 183 s · 0.42 |
| 47 | Polyp Swarm | middle | 4350 | 0% · 60 s · 2.52 | 0% · 99 s · 1.77 | 50% · 160 s · 0.96 |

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
| 1 | Dr. Muñoz | first | 1100 | 75% · 39 s · 0.88 | 100% · 57 s · 0.38 | 100% · 71 s · 0.15 |
| 2 | Charles le Sorcier | first | 1800 | 100% · 68 s · 0.77 | 100% · 70 s · 0.37 | 100% · 72 s · 0.22 |
| 3 | The Outsider | first | 2050 | 75% · 49 s · 0.96 | 100% · 61 s · 0.44 | 100% · 74 s · 0.13 |
| 4 | Ephraim Waite | first | 3250 | 100% · 69 s · 0.67 | 100% · 89 s · 0.48 | 100% · 100 s · 0.37 |
| 5 | The Colour Out of Space | first | 1050 | 100% · 60 s · 0.72 | 100% · 86 s · 0.58 | 100% · 86 s · 0.33 |
| 6 | The Hound | first | 1970 | 92% · 30 s · 0.80 | 100% · 48 s · 0.49 | 100% · 79 s · 0.15 |
| 7 | Keziah Mason and Brown Jenkin | first | 2755 | 75% · 36 s · 0.75 | 100% · 68 s · 0.50 | 100% · 91 s · 0.16 |
| 8 | The Unnamable | first | 3750 | 8% · 59 s · 1.35 | 100% · 78 s · 0.41 | 100% · 81 s · 0.12 |
| 9 | The Black Man | first | 3600 | 50% · 59 s · 1.00 | 100% · 78 s · 0.45 | 100% · 78 s · 0.09 |
| 10 | The Haunter of the Dark | first | 3900 | 58% · 69 s · 1.00 | 83% · 104 s · 0.55 | 100% · 119 s · 0.11 |
| 11 | The Gorgon of Medusa's Coil | first | 4525 | 75% · 51 s · 0.71 | 100% · 71 s · 0.47 | 100% · 79 s · 0.14 |
| 12 | The Terrible Old Man | first | 2900 | 100% · 38 s · 0.73 | 100% · 60 s · 0.40 | 100% · 67 s · 0.18 |
| 13 | Simon Orne | middle | 3100 | 75% · 45 s · 0.86 | 100% · 73 s · 0.47 | 100% · 91 s · 0.16 |
| 14 | Edward Hutchinson | middle | 4300 | 0% · 33 s · 1.82 | 92% · 93 s · 0.65 | 100% · 93 s · 0.25 |
| 15 | Lilith | middle | 3400 | 92% · 54 s · 0.87 | 100% · 80 s · 0.54 | 100% · 118 s · 0.21 |
| 16 | The Shunned House Entity | middle | 5050 | 0% · 54 s · 1.26 | 100% · 109 s · 0.61 | 100% · 112 s · 0.39 |
| 17 | Joseph Curwen | middle | 7250 | 8% · 98 s · 1.30 | 100% · 139 s · 0.46 | 100% · 122 s · 0.22 |
| 18 | Wilbur Whateley | middle | 4250 | 33% · 61 s · 1.24 | 100% · 88 s · 0.50 | 100% · 114 s · 0.23 |
| 19 | The Dunwich Horror | middle | 5925 | 100% · 73 s · 0.81 | 100% · 97 s · 0.72 | 100% · 108 s · 0.24 |
| 20 | The Whisperer in Akeley's Chair | middle | 5600 | 75% · 72 s · 0.82 | 92% · 88 s · 0.47 | 100% · 83 s · 0.22 |
| 21 | The Horror at Martin's Beach | middle | 7250 | 50% · 96 s · 0.91 | 100% · 131 s · 0.57 | 100% · 123 s · 0.15 |
| 22 | Father Dagon and Mother Hydra | middle | 4700 | 75% · 95 s · 0.85 | 83% · 128 s · 0.66 | 100% · 146 s · 0.32 |
| 23 | Hypnos | middle | 6050 | 50% · 80 s · 0.91 | 92% · 107 s · 0.59 | 100% · 106 s · 0.16 |
| 24 | The Colossus Beneath the Pyramids | middle | 4725 | 67% · 75 s · 0.95 | 100% · 97 s · 0.69 | 100% · 100 s · 0.15 |
| 25 | High Priest Not to Be Described | middle | 8250 | 75% · 80 s · 0.86 | 100% · 99 s · 0.56 | 100% · 107 s · 0.12 |
| 26 | Cthulhu | deep | 6950 | 100% · 117 s · 0.73 | 100% · 161 s · 0.67 | 100% · 172 s · 0.34 |
| 27 | Yig | deep | 6725 | 25% · 76 s · 1.09 | 100% · 116 s · 0.66 | 100% · 129 s · 0.32 |
| 28 | Yeb | deep | 7400 | 0% · 77 s · 1.13 | 100% · 126 s · 0.66 | 100% · 118 s · 0.21 |
| 29 | Tsathoggua | deep | 5450 | 92% · 71 s · 0.89 | 100% · 114 s · 0.69 | 100% · 103 s · 0.42 |
| 30 | Nug | deep | 7150 | 67% · 86 s · 0.95 | 100% · 111 s · 0.56 | 100% · 122 s · 0.16 |
| 31 | Bokrug | deep | 6450 | 83% · 92 s · 0.95 | 100% · 124 s · 0.65 | 100% · 130 s · 0.16 |
| 32 | The Great Ones | deep | 7700 | 17% · 85 s · 1.14 | 100% · 114 s · 0.61 | 100% · 124 s · 0.20 |
| 33 | Rhan-Tegoth | deep | 6400 | 0% · 49 s · 1.41 | 100% · 103 s · 0.62 | 100% · 134 s · 0.20 |
| 34 | Ghatanothoa | deep | 7850 | 67% · 144 s · 0.91 | 100% · 158 s · 0.61 | 100% · 138 s · 0.18 |
| 35 | Hastur | deep | 8200 | 67% · 119 s · 0.93 | 83% · 129 s · 0.74 | 100% · 130 s · 0.21 |
| 36 | Zkauba the Wizard | last | 6475 | 33% · 113 s · 1.00 | 100% · 150 s · 0.57 | 100% · 160 s · 0.19 |
| 37 | The Thing Beyond Erich Zann's Window | last | 5950 | 42% · 113 s · 1.02 | 92% · 150 s · 0.67 | 100% · 133 s · 0.21 |
| 38 | The Daemon Pipers | last | 6400 | 83% · 78 s · 0.83 | 92% · 112 s · 0.58 | 100% · 125 s · 0.32 |
| 39 | The Other Gods | last | 6150 | 75% · 94 s · 0.90 | 92% · 132 s · 0.76 | 100% · 138 s · 0.18 |
| 40 | Nyarlathotep | last | 6000 | 0% · 39 s · 1.89 | 83% · 138 s · 0.66 | 100% · 137 s · 0.25 |
| 41 | The Ancient Ones | last | 9450 | 0% · 91 s · 1.31 | 100% · 147 s · 0.59 | 100% · 129 s · 0.12 |
| 42 | Yog-Sothoth | last | 5250 | 75% · 134 s · 0.90 | 100% · 186 s · 0.64 | 100% · 117 s · 0.18 |
| 43 | 'Umr at-Tawil | last | 10150 | 0% · 87 s · 1.65 | 92% · 187 s · 0.47 | 100% · 137 s · 0.28 |
| 44 | Shub-Niggurath | last | 10500 | 25% · 139 s · 1.08 | 100% · 158 s · 0.61 | 100% · 143 s · 0.28 |
| 45 | Azathoth | last | 13350 | 25% · 167 s · 1.01 | 100% · 218 s · 0.74 | 100% · 232 s · 0.23 |
| 46 | Elder Shoggoth | middle | 5200 | 0% · 80 s · 1.27 | 100% · 107 s · 0.69 | 100% · 116 s · 0.16 |
| 47 | Polyp Swarm | middle | 4350 | 50% · 91 s · 1.01 | 92% · 101 s · 0.75 | 100% · 99 s · 0.39 |
