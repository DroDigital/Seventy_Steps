# The balance table

Written by `node tools/bands.mjs --write` (docs/REBALANCE.md, 2026-12-25; it took the place of round 25's bot, which could not die). Three
players fight every scripted boss in the arena, 12 fights a figure, each with a person's real health, stamina and Reagent, and one life:

- **The masher** strikes whenever stamina allows and never dodges.
- **The learner** has seen the boss once or twice: reads about half of its blows, rolls too early from some, overstays now and then.
- **The adept** reads nine blows in ten, strikes only in an opening and drinks only in one.

Each figure is the share of the fights won, how long the won ones lasted (the lost ones, where none was won), and what the whole fight costs in
lives: past 1, more than all their health and the Reagent they carry. Written by `tests/personas.ts` and `tests/bandRuns.ts`; held by
`tests/bandsFirst`, `bandsMiddle`, `bandsDeep` and `bandsLast.test.ts` (audits) to the bands of `tests/bands.ts`:

| | Masher | Learner | Adept |
| --- | --- | --- | --- |
| At the standing | 0% to 10% won | 10% to 60% won | 80% to 100% won, in 90 to 300 s |
| At the cap | 0% to 10% won | 50% to 100% won | 90% to 100% won, in 45 to 200 s |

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
| 1 | Dr. Muñoz | first | 1190 | 1/0/1 +0, 4 doses | 0% · 31 s · 1.99 | 58% · 91 s · 0.99 | 100% · 113 s · 0.34 |
| 2 | Charles le Sorcier | first | 2000 | 3/1/3 +1, 4 doses | 0% · 48 s · 2.29 | 67% · 119 s · 0.95 | 100% · 115 s · 0.53 |
| 3 | The Outsider | first | 2150 | 4/2/4 +2, 4 doses | 0% · 43 s · 1.66 | 50% · 92 s · 1.02 | 100% · 113 s · 0.27 |
| 4 | Ephraim Waite | first | 2800 | 5/2/5 +3, 5 doses | 0% · 60 s · 1.38 | 33% · 114 s · 1.11 | 83% · 119 s · 0.72 |
| 5 | The Colour Out of Space | first | 1300 | 6/3/5 +3, 5 doses | 0% · 63 s · 2.87 | 42% · 121 s · 1.21 | 100% · 127 s · 0.59 |
| 6 | The Hound | first | 1970 | 7/3/6 +4, 5 doses | 0% · 31 s · 1.42 | 33% · 66 s · 1.07 | 92% · 115 s · 0.35 |
| 7 | Keziah Mason and Brown Jenkin | first | 2430 | 7/3/7 +4, 5 doses | 0% · 30 s · 1.61 | 75% · 78 s · 0.73 | 100% · 110 s · 0.23 |
| 8 | The Unnamable | first | 3750 | 8/3/7 +4, 6 doses | 0% · 31 s · 2.74 | 50% · 114 s · 0.96 | 100% · 117 s · 0.27 |
| 9 | The Black Man | first | 3600 | 8/4/7 +5, 6 doses | 0% · 47 s · 1.76 | 67% · 116 s · 0.93 | 100% · 114 s · 0.21 |
| 10 | The Haunter of the Dark | first | 4450 | 9/4/8 +5, 6 doses | 0% · 47 s · 2.08 | 33% · 162 s · 1.12 | 100% · 163 s · 0.36 |
| 11 | The Gorgon of Medusa's Coil | first | 3350 | 9/4/9 +5, 7 doses | 0% · 29 s · 1.82 | 42% · 92 s · 0.95 | 100% · 115 s · 0.29 |
| 12 | The Terrible Old Man | first | 2900 | 10/5/9 +5, 7 doses | 0% · 42 s · 1.48 | 50% · 84 s · 1.08 | 92% · 123 s · 0.45 |
| 13 | Simon Orne | middle | 3100 | 10/5/10 +5, 7 doses | 0% · 41 s · 1.54 | 67% · 109 s · 0.97 | 100% · 130 s · 0.39 |
| 14 | Edward Hutchinson | middle | 4300 | 11/5/10 +5, 7 doses | 0% · 29 s · 2.94 | 67% · 127 s · 0.96 | 100% · 132 s · 0.39 |
| 15 | Lilith | middle | 3000 | 11/5/11 +5, 8 doses | 0% · 41 s · 1.56 | 42% · 97 s · 1.16 | 100% · 145 s · 0.53 |
| 16 | The Shunned House Entity | middle | 5050 | 12/6/11 +5, 8 doses | 0% · 40 s · 1.87 | 67% · 130 s · 0.96 | 100% · 135 s · 0.51 |
| 17 | Joseph Curwen | middle | 7250 | 12/6/12 +5, 8 doses | 0% · 65 s · 2.11 | 25% · 183 s · 1.13 | 83% · 181 s · 0.44 |
| 18 | Wilbur Whateley | middle | 3150 | 13/6/12 +5, 8 doses | 0% · 50 s · 1.64 | 58% · 124 s · 0.93 | 83% · 177 s · 0.53 |
| 19 | The Dunwich Horror | middle | 5700 | 13/6/13 +5, 9 doses | 0% · 61 s · 1.59 | 0% · 93 s · 1.51 | 100% · 146 s · 0.36 |
| 20 | The Whisperer in Akeley's Chair | middle | 5600 | 14/6/13 +5, 9 doses | 0% · 67 s · 1.44 | 8% · 158 s · 1.13 | 83% · 129 s · 0.50 |
| 21 | The Horror at Martin's Beach | middle | 7250 | 14/7/13 +5, 9 doses | 0% · 58 s · 1.78 | 42% · 198 s · 0.97 | 100% · 167 s · 0.26 |
| 22 | Father Dagon and Mother Hydra | middle | 4700 | 12/6/11 +5, 10 doses | 0% · 99 s · 1.37 | 8% · 142 s · 1.18 | 67% · 189 s · 0.54 |
| 23 | Hypnos | middle | 6050 | 15/7/15 +5, 10 doses | 0% · 79 s · 1.27 | 25% · 141 s · 1.11 | 100% · 137 s · 0.38 |
| 24 | The Colossus Beneath the Pyramids | middle | 5900 | 17/8/16 +5, 10 doses | 0% · 67 s · 1.53 | 67% · 133 s · 0.95 | 100% · 135 s · 0.23 |
| 25 | High Priest Not to Be Described | middle | 6600 | 18/9/18 +5, 10 doses | 0% · 71 s · 1.33 | 42% · 129 s · 1.01 | 83% · 134 s · 0.33 |
| 26 | Cthulhu | deep | 6950 | 17/8/16 +5, 10 doses | 0% · 108 s · 1.90 | 0% · 167 s · 1.85 | 92% · 212 s · 0.69 |
| 27 | Yig | deep | 6350 | 17/8/16 +5, 10 doses | 0% · 67 s · 1.44 | 67% · 145 s · 0.93 | 100% · 170 s · 0.46 |
| 28 | Yeb | deep | 7400 | 17/8/16 +5, 10 doses | 0% · 58 s · 1.91 | 33% · 169 s · 1.10 | 100% · 164 s · 0.34 |
| 29 | Tsathoggua | deep | 5450 | 17/8/16 +5, 10 doses | 0% · 67 s · 1.32 | 8% · 136 s · 1.22 | 100% · 157 s · 0.70 |
| 30 | Nug | deep | 7150 | 17/8/16 +5, 10 doses | 0% · 78 s · 1.42 | 50% · 149 s · 0.96 | 100% · 166 s · 0.23 |
| 31 | Bokrug | deep | 7600 | 17/8/16 +5, 10 doses | 0% · 86 s · 1.42 | 75% · 159 s · 0.95 | 100% · 164 s · 0.29 |
| 32 | The Great Ones | deep | 7700 | 17/8/16 +5, 10 doses | 0% · 88 s · 1.39 | 75% · 159 s · 0.91 | 100% · 171 s · 0.22 |
| 33 | Rhan-Tegoth | deep | 6400 | 17/8/16 +5, 10 doses | 0% · 39 s · 1.94 | 58% · 139 s · 0.99 | 100% · 168 s · 0.26 |
| 34 | Ghatanothoa | deep | 9800 | 17/8/16 +5, 10 doses | 0% · 117 s · 1.50 | 42% · 199 s · 0.99 | 100% · 189 s · 0.27 |
| 35 | Hastur | deep | 8200 | 17/8/16 +5, 10 doses | 0% · 102 s · 1.29 | 33% · 170 s · 1.02 | 100% · 161 s · 0.31 |
| 36 | Zkauba the Wizard | last | 7700 | 19/9/19 +5, 10 doses | 0% · 103 s · 1.38 | 42% · 202 s · 0.96 | 100% · 193 s · 0.26 |
| 37 | The Thing Beyond Erich Zann's Window | last | 7450 | 20/10/19 +5, 10 doses | 0% · 98 s · 1.37 | 25% · 181 s · 1.02 | 100% · 185 s · 0.39 |
| 38 | The Daemon Pipers | last | 6400 | 19/9/19 +5, 10 doses | 0% · 81 s · 1.17 | 8% · 142 s · 1.10 | 83% · 172 s · 0.56 |
| 39 | The Other Gods | last | 7750 | 19/9/19 +5, 10 doses | 0% · 83 s · 1.35 | 17% · 176 s · 1.21 | 100% · 182 s · 0.28 |
| 40 | Nyarlathotep | last | 6000 | 19/9/19 +5, 10 doses | 0% · 26 s · 3.13 | 50% · 180 s · 0.97 | 100% · 167 s · 0.31 |
| 41 | The Ancient Ones | last | 9450 | 19/9/19 +5, 10 doses | 0% · 82 s · 1.80 | 58% · 202 s · 0.92 | 100% · 197 s · 0.32 |
| 42 | Yog-Sothoth | last | 5250 | 19/9/19 +5, 10 doses | 0% · 129 s · 1.32 | 25% · 232 s · 1.09 | 100% · 177 s · 0.32 |
| 43 | 'Umr at-Tawil | last | 10150 | 19/9/19 +5, 10 doses | 0% · 91 s · 1.99 | 58% · 223 s · 0.95 | 100% · 169 s · 0.31 |
| 44 | Shub-Niggurath | last | 10500 | 19/9/19 +5, 10 doses | 0% · 118 s · 1.46 | 42% · 207 s · 0.96 | 100% · 186 s · 0.47 |
| 45 | Azathoth | last | 13350 | 19/9/19 +5, 10 doses | 0% · 155 s · 1.31 | 8% · 247 s · 1.06 | 100% · 304 s · 0.36 |
| 46 | Elder Shoggoth | middle | 6000 | 15/7/15 +5, 10 doses | 0% · 53 s · 1.75 | 75% · 126 s · 0.94 | 100% · 135 s · 0.25 |
| 47 | Polyp Swarm | middle | 5150 | 15/7/15 +5, 10 doses | 8% · 83 s · 1.38 | 33% · 128 s · 1.01 | 83% · 120 s · 0.44 |

## At the cap

Every level bought (30 Vigour, 30 Endurance, 30 Might), the cane at +10 and 10 doses. A boss does not grow with the investigator, but what they have past its standing
counts at a falling rate in its fight (`src/systems/measure.ts`): at the most 8% more health, 6% more force and 6% more breath than its standing's, and
each dose past its standing's heals 35% of what the last did.

| # | Boss | Band | Health | Masher | Learner | Adept |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Dr. Muñoz | first | 1190 | 0% · 34 s · 1.71 | 100% · 83 s · 0.66 | 100% · 103 s · 0.30 |
| 2 | Charles le Sorcier | first | 2000 | 0% · 58 s · 1.67 | 75% · 108 s · 0.87 | 100% · 106 s · 0.43 |
| 3 | The Outsider | first | 2150 | 0% · 46 s · 1.43 | 100% · 85 s · 0.70 | 100% · 103 s · 0.20 |
| 4 | Ephraim Waite | first | 2800 | 25% · 80 s · 0.99 | 58% · 101 s · 0.88 | 100% · 113 s · 0.58 |
| 5 | The Colour Out of Space | first | 1300 | 0% · 72 s · 1.61 | 100% · 108 s · 0.75 | 100% · 116 s · 0.52 |
| 6 | The Hound | first | 1970 | 0% · 36 s · 1.22 | 58% · 67 s · 0.84 | 92% · 96 s · 0.26 |
| 7 | Keziah Mason and Brown Jenkin | first | 2430 | 0% · 38 s · 1.40 | 83% · 83 s · 0.62 | 92% · 105 s · 0.20 |
| 8 | The Unnamable | first | 3750 | 0% · 34 s · 2.33 | 58% · 106 s · 0.85 | 100% · 105 s · 0.28 |
| 9 | The Black Man | first | 3600 | 0% · 45 s · 1.67 | 92% · 102 s · 0.67 | 100% · 103 s · 0.13 |
| 10 | The Haunter of the Dark | first | 4450 | 0% · 45 s · 2.09 | 75% · 141 s · 0.80 | 100% · 122 s · 0.23 |
| 11 | The Gorgon of Medusa's Coil | first | 3350 | 0% · 30 s · 1.58 | 58% · 93 s · 0.81 | 92% · 106 s · 0.25 |
| 12 | The Terrible Old Man | first | 2900 | 0% · 46 s · 1.20 | 67% · 85 s · 0.89 | 100% · 100 s · 0.30 |
| 13 | Simon Orne | middle | 3100 | 0% · 48 s · 1.19 | 83% · 101 s · 0.86 | 100% · 119 s · 0.28 |
| 14 | Edward Hutchinson | middle | 4300 | 0% · 33 s · 2.42 | 75% · 122 s · 0.88 | 100% · 123 s · 0.29 |
| 15 | Lilith | middle | 3000 | 8% · 60 s · 1.20 | 75% · 102 s · 0.86 | 100% · 124 s · 0.34 |
| 16 | The Shunned House Entity | middle | 5050 | 0% · 52 s · 1.50 | 83% · 116 s · 0.74 | 100% · 122 s · 0.47 |
| 17 | Joseph Curwen | middle | 7250 | 0% · 68 s · 1.92 | 75% · 175 s · 0.85 | 100% · 156 s · 0.32 |
| 18 | Wilbur Whateley | middle | 3150 | 25% · 54 s · 1.22 | 92% · 107 s · 0.63 | 100% · 160 s · 0.33 |
| 19 | The Dunwich Horror | middle | 5700 | 25% · 81 s · 1.24 | 50% · 116 s · 1.05 | 100% · 127 s · 0.29 |
| 20 | The Whisperer in Akeley's Chair | middle | 5600 | 8% · 106 s · 1.25 | 58% · 123 s · 0.86 | 100% · 112 s · 0.33 |
| 21 | The Horror at Martin's Beach | middle | 7250 | 0% · 80 s · 1.58 | 75% · 176 s · 0.76 | 100% · 150 s · 0.15 |
| 22 | Father Dagon and Mother Hydra | middle | 4700 | 33% · 99 s · 1.07 | 33% · 156 s · 1.09 | 100% · 167 s · 0.33 |
| 23 | Hypnos | middle | 6050 | 8% · 90 s · 1.21 | 58% · 128 s · 0.90 | 92% · 126 s · 0.21 |
| 24 | The Colossus Beneath the Pyramids | middle | 5900 | 0% · 76 s · 1.33 | 75% · 124 s · 0.89 | 100% · 120 s · 0.20 |
| 25 | High Priest Not to Be Described | middle | 6600 | 0% · 81 s · 1.20 | 75% · 118 s · 0.84 | 100% · 122 s · 0.18 |
| 26 | Cthulhu | deep | 6950 | 33% · 130 s · 1.36 | 58% · 201 s · 1.08 | 100% · 200 s · 0.51 |
| 27 | Yig | deep | 6350 | 0% · 69 s · 1.31 | 100% · 130 s · 0.82 | 100% · 147 s · 0.38 |
| 28 | Yeb | deep | 7400 | 0% · 64 s · 1.61 | 75% · 153 s · 0.88 | 100% · 150 s · 0.25 |
| 29 | Tsathoggua | deep | 5450 | 0% · 69 s · 1.17 | 58% · 138 s · 0.96 | 100% · 135 s · 0.52 |
| 30 | Nug | deep | 7150 | 0% · 80 s · 1.28 | 92% · 136 s · 0.72 | 100% · 151 s · 0.16 |
| 31 | Bokrug | deep | 7600 | 0% · 89 s · 1.28 | 100% · 150 s · 0.81 | 100% · 154 s · 0.20 |
| 32 | The Great Ones | deep | 7700 | 0% · 83 s · 1.32 | 100% · 143 s · 0.77 | 100% · 157 s · 0.15 |
| 33 | Rhan-Tegoth | deep | 6400 | 0% · 49 s · 1.63 | 83% · 125 s · 0.86 | 100% · 152 s · 0.25 |
| 34 | Ghatanothoa | deep | 9800 | 0% · 126 s · 1.30 | 75% · 187 s · 0.84 | 100% · 162 s · 0.26 |
| 35 | Hastur | deep | 8200 | 25% · 139 s · 1.06 | 50% · 152 s · 0.90 | 100% · 155 s · 0.22 |
| 36 | Zkauba the Wizard | last | 7700 | 0% · 110 s · 1.23 | 83% · 191 s · 0.88 | 100% · 174 s · 0.22 |
| 37 | The Thing Beyond Erich Zann's Window | last | 7450 | 0% · 100 s · 1.20 | 50% · 171 s · 0.92 | 100% · 153 s · 0.33 |
| 38 | The Daemon Pipers | last | 6400 | 8% · 86 s · 1.14 | 42% · 137 s · 0.85 | 100% · 153 s · 0.45 |
| 39 | The Other Gods | last | 7750 | 0% · 87 s · 1.26 | 33% · 148 s · 0.97 | 100% · 163 s · 0.29 |
| 40 | Nyarlathotep | last | 6000 | 0% · 32 s · 2.86 | 75% · 187 s · 0.80 | 100% · 160 s · 0.24 |
| 41 | The Ancient Ones | last | 9450 | 0% · 86 s · 1.59 | 67% · 185 s · 0.87 | 100% · 159 s · 0.22 |
| 42 | Yog-Sothoth | last | 5250 | 8% · 124 s · 1.15 | 92% · 217 s · 0.86 | 100% · 159 s · 0.21 |
| 43 | 'Umr at-Tawil | last | 10150 | 8% · 157 s · 1.47 | 67% · 183 s · 0.81 | 100% · 142 s · 0.28 |
| 44 | Shub-Niggurath | last | 10500 | 0% · 126 s · 1.29 | 83% · 197 s · 0.81 | 100% · 158 s · 0.32 |
| 45 | Azathoth | last | 13350 | 0% · 159 s · 1.19 | 33% · 246 s · 0.99 | 100% · 283 s · 0.36 |
| 46 | Elder Shoggoth | middle | 6000 | 0% · 60 s · 1.42 | 83% · 114 s · 0.83 | 100% · 121 s · 0.24 |
| 47 | Polyp Swarm | middle | 5150 | 17% · 88 s · 1.16 | 92% · 107 s · 0.74 | 100% · 116 s · 0.38 |
