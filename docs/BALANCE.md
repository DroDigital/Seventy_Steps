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
| first | at the standing | 0% to 6% won | 70% to 92% won | 90% to 100% won |
| first | at the cap | 0% to 25% won | 85% to 100% won | 95% to 100% won |
| middle | at the standing | 0% to 6% won | 47% to 72% won | 90% to 100% won |
| middle | at the cap | 0% to 25% won | 75% to 100% won | 95% to 100% won |
| deep | at the standing | 0% to 6% won | 45% to 72% won | 90% to 100% won |
| deep | at the cap | 0% to 20% won | 75% to 100% won | 95% to 100% won |
| last | at the standing | 0% to 6% won | 30% to 60% won | 90% to 100% won |
| last | at the cap | 0% to 20% won | 70% to 100% won | 95% to 100% won |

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
| 1 | Dr. Muñoz | first | 1100 | 1/0/1 +0, 4 doses | 0% · 33 s · 1.73 | 92% · 82 s · 0.77 | 100% · 107 s · 0.32 |
| 2 | Charles le Sorcier | first | 1800 | 3/1/2 +1, 4 doses | 0% · 57 s · 1.85 | 100% · 115 s · 0.77 | 100% · 113 s · 0.48 |
| 3 | The Outsider | first | 1950 | 4/2/4 +2, 4 doses | 8% · 60 s · 1.36 | 92% · 86 s · 0.74 | 100% · 104 s · 0.21 |
| 4 | Ephraim Waite | first | 2950 | 5/2/5 +3, 5 doses | 17% · 92 s · 1.22 | 83% · 121 s · 0.85 | 83% · 127 s · 0.65 |
| 5 | The Colour Out of Space | first | 1300 | 6/3/5 +3, 5 doses | 0% · 67 s · 2.67 | 83% · 119 s · 0.88 | 100% · 127 s · 0.53 |
| 6 | The Hound | first | 1970 | 7/3/6 +4, 5 doses | 0% · 35 s · 1.29 | 75% · 64 s · 0.85 | 100% · 114 s · 0.27 |
| 7 | Keziah Mason and Brown Jenkin | first | 2430 | 7/3/6 +4, 5 doses | 8% · 51 s · 1.53 | 67% · 81 s · 0.82 | 100% · 113 s · 0.20 |
| 8 | The Unnamable | first | 3750 | 7/3/7 +4, 6 doses | 0% · 38 s · 2.26 | 67% · 115 s · 0.79 | 100% · 114 s · 0.21 |
| 9 | The Black Man | first | 3600 | 8/4/7 +5, 6 doses | 0% · 51 s · 1.67 | 92% · 115 s · 0.67 | 100% · 112 s · 0.15 |
| 10 | The Haunter of the Dark | first | 3900 | 8/4/8 +5, 6 doses | 0% · 44 s · 1.85 | 83% · 159 s · 0.79 | 100% · 122 s · 0.25 |
| 11 | The Gorgon of Medusa's Coil | first | 3350 | 9/4/9 +5, 7 doses | 8% · 79 s · 1.31 | 92% · 97 s · 0.72 | 100% · 113 s · 0.18 |
| 12 | The Terrible Old Man | first | 2900 | 10/5/9 +5, 7 doses | 0% · 48 s · 1.24 | 92% · 84 s · 0.78 | 100% · 118 s · 0.39 |
| 13 | Simon Orne | middle | 3100 | 10/5/10 +5, 7 doses | 0% · 40 s · 1.49 | 83% · 101 s · 0.87 | 100% · 132 s · 0.37 |
| 14 | Edward Hutchinson | middle | 4300 | 11/5/10 +5, 7 doses | 0% · 29 s · 2.83 | 83% · 131 s · 0.88 | 100% · 132 s · 0.44 |
| 15 | Lilith | middle | 3000 | 11/5/11 +5, 8 doses | 0% · 47 s · 1.34 | 83% · 99 s · 0.86 | 100% · 141 s · 0.28 |
| 16 | The Shunned House Entity | middle | 5050 | 11/5/11 +5, 8 doses | 0% · 50 s · 1.71 | 58% · 135 s · 0.96 | 100% · 144 s · 0.56 |
| 17 | Joseph Curwen | middle | 7250 | 12/6/11 +5, 8 doses | 0% · 75 s · 1.91 | 75% · 207 s · 0.89 | 100% · 183 s · 0.38 |
| 18 | Wilbur Whateley | middle | 3150 | 12/6/12 +5, 8 doses | 0% · 45 s · 1.66 | 83% · 125 s · 0.80 | 100% · 169 s · 0.34 |
| 19 | The Dunwich Horror | middle | 5700 | 13/6/12 +5, 9 doses | 0% · 76 s · 1.42 | 50% · 130 s · 1.00 | 100% · 146 s · 0.31 |
| 20 | The Whisperer in Akeley's Chair | middle | 5600 | 13/6/13 +5, 9 doses | 0% · 76 s · 1.38 | 50% · 137 s · 0.95 | 92% · 144 s · 0.45 |
| 21 | The Horror at Martin's Beach | middle | 7250 | 14/6/13 +5, 9 doses | 0% · 100 s · 1.60 | 50% · 218 s · 0.97 | 100% · 176 s · 0.17 |
| 22 | Father Dagon and Mother Hydra | middle | 4700 | 12/5/11 +5, 10 doses | 25% · 107 s · 1.18 | 33% · 162 s · 1.01 | 100% · 207 s · 0.38 |
| 23 | Hypnos | middle | 6050 | 15/7/14 +5, 10 doses | 0% · 88 s · 1.29 | 33% · 134 s · 0.95 | 100% · 136 s · 0.26 |
| 24 | The Colossus Beneath the Pyramids | middle | 5900 | 16/8/16 +5, 10 doses | 0% · 74 s · 1.48 | 50% · 132 s · 0.96 | 100% · 137 s · 0.21 |
| 25 | High Priest Not to Be Described | middle | 6600 | 18/8/17 +5, 10 doses | 0% · 88 s · 1.27 | 50% · 138 s · 0.92 | 100% · 148 s · 0.19 |
| 26 | Cthulhu | deep | 6950 | 16/8/16 +5, 10 doses | 8% · 127 s · 1.66 | 42% · 204 s · 1.25 | 100% · 218 s · 0.55 |
| 27 | Yig | deep | 6350 | 16/8/16 +5, 10 doses | 0% · 66 s · 1.48 | 83% · 145 s · 0.87 | 100% · 168 s · 0.46 |
| 28 | Yeb | deep | 7400 | 16/8/16 +5, 10 doses | 0% · 74 s · 1.56 | 83% · 168 s · 0.84 | 100% · 158 s · 0.33 |
| 29 | Tsathoggua | deep | 5450 | 16/8/16 +5, 10 doses | 0% · 70 s · 1.26 | 67% · 137 s · 0.95 | 100% · 146 s · 0.56 |
| 30 | Nug | deep | 7150 | 16/8/16 +5, 10 doses | 0% · 82 s · 1.36 | 50% · 146 s · 0.96 | 100% · 167 s · 0.22 |
| 31 | Bokrug | deep | 7600 | 16/8/16 +5, 10 doses | 0% · 90 s · 1.35 | 75% · 161 s · 0.92 | 100% · 166 s · 0.28 |
| 32 | The Great Ones | deep | 7700 | 16/8/16 +5, 10 doses | 0% · 83 s · 1.47 | 92% · 157 s · 0.86 | 100% · 171 s · 0.24 |
| 33 | Rhan-Tegoth | deep | 6400 | 16/8/16 +5, 10 doses | 0% · 52 s · 1.76 | 58% · 139 s · 0.93 | 100% · 169 s · 0.24 |
| 34 | Ghatanothoa | deep | 9800 | 16/8/16 +5, 10 doses | 0% · 133 s · 1.33 | 50% · 206 s · 0.92 | 100% · 186 s · 0.27 |
| 35 | Hastur | deep | 8200 | 16/8/16 +5, 10 doses | 0% · 114 s · 1.29 | 42% · 173 s · 0.98 | 100% · 163 s · 0.26 |
| 36 | Zkauba the Wizard | last | 7700 | 18/9/18 +5, 10 doses | 0% · 109 s · 1.36 | 42% · 195 s · 0.98 | 100% · 192 s · 0.26 |
| 37 | The Thing Beyond Erich Zann's Window | last | 7450 | 19/9/18 +5, 10 doses | 0% · 107 s · 1.33 | 33% · 194 s · 0.97 | 100% · 186 s · 0.36 |
| 38 | The Daemon Pipers | last | 6400 | 19/9/18 +5, 10 doses | 0% · 82 s · 1.15 | 25% · 139 s · 1.08 | 92% · 192 s · 0.67 |
| 39 | The Other Gods | last | 7500 | 19/9/18 +5, 10 doses | 0% · 97 s · 1.21 | 33% · 158 s · 1.01 | 100% · 179 s · 0.27 |
| 40 | Nyarlathotep | last | 6000 | 19/9/18 +5, 10 doses | 0% · 30 s · 2.86 | 58% · 207 s · 0.93 | 92% · 170 s · 0.33 |
| 41 | The Ancient Ones | last | 9450 | 19/9/18 +5, 10 doses | 0% · 91 s · 1.64 | 58% · 208 s · 0.94 | 100% · 195 s · 0.30 |
| 42 | Yog-Sothoth | last | 5250 | 19/9/18 +5, 10 doses | 0% · 136 s · 1.24 | 42% · 233 s · 0.97 | 100% · 168 s · 0.27 |
| 43 | 'Umr at-Tawil | last | 10150 | 19/9/18 +5, 10 doses | 0% · 90 s · 1.97 | 58% · 237 s · 0.98 | 100% · 191 s · 0.33 |
| 44 | Shub-Niggurath | last | 10500 | 19/9/18 +5, 10 doses | 0% · 125 s · 1.40 | 50% · 227 s · 0.95 | 100% · 193 s · 0.41 |
| 45 | Azathoth | last | 13350 | 19/9/18 +5, 10 doses | 0% · 165 s · 1.28 | 0% · 252 s · 1.11 | 100% · 310 s · 0.34 |
| 46 | Elder Shoggoth | middle | 6000 | 15/7/14 +5, 10 doses | 0% · 63 s · 1.53 | 58% · 133 s · 0.99 | 100% · 142 s · 0.20 |
| 47 | Polyp Swarm | middle | 5150 | 15/7/14 +5, 10 doses | 8% · 81 s · 1.28 | 50% · 134 s · 0.94 | 92% · 123 s · 0.41 |

## At the cap

Every level bought (30 Vigour, 30 Endurance, 30 Might), the cane at +10 and 10 doses. A boss does not grow with the investigator, but what they have past its standing
counts at a falling rate in its fight (`src/systems/measure.ts`): at the most 8% more health, 6% more force and 6% more breath than its standing's, and
each dose past its standing's heals 35% of what the last did.

| # | Boss | Band | Health | Masher | Learner | Adept |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Dr. Muñoz | first | 1100 | 8% · 49 s · 1.40 | 100% · 79 s · 0.57 | 100% · 95 s · 0.25 |
| 2 | Charles le Sorcier | first | 1800 | 8% · 89 s · 1.29 | 100% · 103 s · 0.65 | 100% · 100 s · 0.36 |
| 3 | The Outsider | first | 1950 | 17% · 58 s · 1.12 | 92% · 79 s · 0.57 | 100% · 96 s · 0.16 |
| 4 | Ephraim Waite | first | 2950 | 42% · 80 s · 0.97 | 75% · 116 s · 0.74 | 100% · 122 s · 0.43 |
| 5 | The Colour Out of Space | first | 1300 | 17% · 90 s · 1.19 | 100% · 108 s · 0.66 | 100% · 112 s · 0.43 |
| 6 | The Hound | first | 1970 | 17% · 41 s · 1.23 | 92% · 66 s · 0.64 | 100% · 103 s · 0.21 |
| 7 | Keziah Mason and Brown Jenkin | first | 2430 | 8% · 36 s · 1.36 | 92% · 86 s · 0.58 | 100% · 108 s · 0.14 |
| 8 | The Unnamable | first | 3750 | 0% · 39 s · 1.97 | 100% · 105 s · 0.57 | 100% · 103 s · 0.24 |
| 9 | The Black Man | first | 3600 | 8% · 80 s · 1.34 | 92% · 103 s · 0.62 | 100% · 102 s · 0.11 |
| 10 | The Haunter of the Dark | first | 3900 | 0% · 52 s · 1.59 | 92% · 126 s · 0.64 | 100% · 99 s · 0.21 |
| 11 | The Gorgon of Medusa's Coil | first | 3350 | 25% · 65 s · 1.14 | 100% · 87 s · 0.45 | 100% · 106 s · 0.14 |
| 12 | The Terrible Old Man | first | 2900 | 25% · 49 s · 1.05 | 100% · 80 s · 0.66 | 100% · 102 s · 0.24 |
| 13 | Simon Orne | middle | 3100 | 17% · 57 s · 1.23 | 92% · 99 s · 0.69 | 100% · 116 s · 0.23 |
| 14 | Edward Hutchinson | middle | 4300 | 0% · 33 s · 2.35 | 83% · 127 s · 0.85 | 100% · 121 s · 0.32 |
| 15 | Lilith | middle | 3000 | 17% · 51 s · 1.09 | 100% · 88 s · 0.66 | 100% · 124 s · 0.26 |
| 16 | The Shunned House Entity | middle | 5050 | 0% · 55 s · 1.40 | 100% · 124 s · 0.70 | 100% · 127 s · 0.47 |
| 17 | Joseph Curwen | middle | 7250 | 0% · 80 s · 1.71 | 100% · 188 s · 0.69 | 92% · 163 s · 0.31 |
| 18 | Wilbur Whateley | middle | 3150 | 25% · 55 s · 1.22 | 92% · 127 s · 0.70 | 100% · 136 s · 0.30 |
| 19 | The Dunwich Horror | middle | 5700 | 75% · 84 s · 0.96 | 92% · 120 s · 0.78 | 100% · 131 s · 0.27 |
| 20 | The Whisperer in Akeley's Chair | middle | 5600 | 17% · 101 s · 1.15 | 75% · 120 s · 0.65 | 100% · 121 s · 0.28 |
| 21 | The Horror at Martin's Beach | middle | 7250 | 0% · 108 s · 1.38 | 75% · 183 s · 0.71 | 100% · 153 s · 0.18 |
| 22 | Father Dagon and Mother Hydra | middle | 4700 | 58% · 105 s · 0.97 | 58% · 152 s · 0.95 | 100% · 180 s · 0.29 |
| 23 | Hypnos | middle | 6050 | 17% · 105 s · 1.15 | 58% · 137 s · 0.84 | 100% · 133 s · 0.22 |
| 24 | The Colossus Beneath the Pyramids | middle | 5900 | 0% · 78 s · 1.23 | 83% · 128 s · 0.81 | 100% · 123 s · 0.17 |
| 25 | High Priest Not to Be Described | middle | 6600 | 8% · 97 s · 1.14 | 92% · 130 s · 0.74 | 100% · 128 s · 0.20 |
| 26 | Cthulhu | deep | 6950 | 33% · 122 s · 1.27 | 58% · 196 s · 1.05 | 100% · 194 s · 0.43 |
| 27 | Yig | deep | 6350 | 0% · 74 s · 1.24 | 83% · 133 s · 0.80 | 100% · 149 s · 0.37 |
| 28 | Yeb | deep | 7400 | 0% · 76 s · 1.38 | 100% · 153 s · 0.75 | 100% · 144 s · 0.24 |
| 29 | Tsathoggua | deep | 5450 | 33% · 76 s · 1.02 | 100% · 132 s · 0.77 | 100% · 129 s · 0.45 |
| 30 | Nug | deep | 7150 | 0% · 87 s · 1.19 | 92% · 141 s · 0.71 | 100% · 150 s · 0.16 |
| 31 | Bokrug | deep | 7600 | 0% · 97 s · 1.15 | 100% · 149 s · 0.80 | 100% · 151 s · 0.20 |
| 32 | The Great Ones | deep | 7700 | 0% · 84 s · 1.32 | 83% · 141 s · 0.76 | 100% · 156 s · 0.15 |
| 33 | Rhan-Tegoth | deep | 6400 | 0% · 56 s · 1.52 | 92% · 126 s · 0.76 | 100% · 147 s · 0.24 |
| 34 | Ghatanothoa | deep | 9800 | 8% · 162 s · 1.15 | 100% · 188 s · 0.66 | 100% · 161 s · 0.20 |
| 35 | Hastur | deep | 8200 | 42% · 140 s · 1.00 | 83% · 152 s · 0.78 | 100% · 150 s · 0.16 |
| 36 | Zkauba the Wizard | last | 7700 | 0% · 118 s · 1.23 | 83% · 187 s · 0.77 | 100% · 174 s · 0.19 |
| 37 | The Thing Beyond Erich Zann's Window | last | 7450 | 0% · 110 s · 1.17 | 83% · 172 s · 0.74 | 100% · 146 s · 0.23 |
| 38 | The Daemon Pipers | last | 6400 | 8% · 94 s · 1.08 | 92% · 139 s · 0.77 | 100% · 140 s · 0.38 |
| 39 | The Other Gods | last | 7500 | 17% · 106 s · 1.11 | 58% · 153 s · 0.90 | 100% · 159 s · 0.22 |
| 40 | Nyarlathotep | last | 6000 | 0% · 33 s · 2.56 | 67% · 188 s · 0.78 | 100% · 161 s · 0.27 |
| 41 | The Ancient Ones | last | 9450 | 0% · 99 s · 1.49 | 67% · 186 s · 0.80 | 100% · 163 s · 0.20 |
| 42 | Yog-Sothoth | last | 5250 | 8% · 135 s · 1.06 | 100% · 208 s · 0.74 | 100% · 165 s · 0.23 |
| 43 | 'Umr at-Tawil | last | 10150 | 8% · 168 s · 1.48 | 83% · 203 s · 0.76 | 100% · 143 s · 0.29 |
| 44 | Shub-Niggurath | last | 10500 | 0% · 133 s · 1.26 | 92% · 194 s · 0.79 | 100% · 168 s · 0.31 |
| 45 | Azathoth | last | 13350 | 8% · 196 s · 1.09 | 75% · 266 s · 0.95 | 100% · 280 s · 0.30 |
| 46 | Elder Shoggoth | middle | 6000 | 0% · 72 s · 1.22 | 92% · 121 s · 0.78 | 100% · 126 s · 0.20 |
| 47 | Polyp Swarm | middle | 5150 | 8% · 82 s · 1.13 | 58% · 113 s · 0.78 | 100% · 118 s · 0.36 |
