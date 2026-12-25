# The horrors on later journeys

Written by `node tools/bands.mjs --write --at ng1,ng7,ng7cap` (2026-12-25; it took the place of a bot's benchmark). The three players of
[the balance table](BALANCE.md) fight every scripted boss again, 12 fights a figure, which read as that table's do: the share won, how
long, and what the whole fight costs in lives. The health in the tables is the first journey's.

A later journey's boss is the first's at the same standing (`src/systems/measure.ts`): what a person has past it counts at the same falling
rate, so the first boss is no easier to one who comes back to it. The journey alone makes it hardier (15% more health on NG+1, 45% on NG+7) and
its blows heavier (`BOSS_JOURNEY_DAMAGE` of what the region's foes gain). `tests/bandAudit.ts` holds the masher and the adept on NG+1 and the
adept with everything bought on NG+7 to `LATER` in `tests/bands.ts`. These are regression figures from players of code in clear arenas: no
prediction of how people fare, nor a playtest of the dungeons.

## NG+1, with what a person has as the first journey ends

| # | Boss | Band | Health | Masher | Learner | Adept |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Dr. Muñoz | first | 1190 | 0% · 33 s · 2.09 | 67% · 95 s · 0.89 | 100% · 120 s · 0.33 |
| 2 | Charles le Sorcier | first | 2000 | 0% · 50 s · 2.26 | 50% · 128 s · 0.96 | 100% · 124 s · 0.50 |
| 3 | The Outsider | first | 2150 | 0% · 41 s · 1.85 | 50% · 98 s · 0.99 | 100% · 121 s · 0.19 |
| 4 | Ephraim Waite | first | 2800 | 8% · 91 s · 1.15 | 58% · 125 s · 1.00 | 92% · 128 s · 0.74 |
| 5 | The Colour Out of Space | first | 1300 | 0% · 73 s · 1.82 | 83% · 112 s · 0.85 | 100% · 119 s · 0.52 |
| 6 | The Hound | first | 1970 | 0% · 34 s · 1.47 | 42% · 75 s · 1.06 | 100% · 112 s · 0.27 |
| 7 | Keziah Mason and Brown Jenkin | first | 2430 | 0% · 35 s · 1.73 | 67% · 95 s · 0.80 | 100% · 105 s · 0.18 |
| 8 | The Unnamable | first | 3750 | 0% · 35 s · 2.67 | 42% · 121 s · 1.08 | 100% · 122 s · 0.32 |
| 9 | The Black Man | first | 3600 | 0% · 41 s · 2.09 | 83% · 115 s · 0.86 | 100% · 119 s · 0.22 |
| 10 | The Haunter of the Dark | first | 4450 | 0% · 41 s · 2.55 | 33% · 235 s · 1.04 | 100% · 196 s · 0.31 |
| 11 | The Gorgon of Medusa's Coil | first | 3350 | 0% · 24 s · 1.94 | 50% · 99 s · 0.89 | 100% · 123 s · 0.26 |
| 12 | The Terrible Old Man | first | 2900 | 0% · 44 s · 1.49 | 75% · 91 s · 0.89 | 100% · 109 s · 0.39 |
| 13 | Simon Orne | middle | 3100 | 0% · 41 s · 1.64 | 17% · 105 s · 1.40 | 100% · 138 s · 0.33 |
| 14 | Edward Hutchinson | middle | 4300 | 0% · 31 s · 3.03 | 58% · 143 s · 1.03 | 100% · 145 s · 0.44 |
| 15 | Lilith | middle | 3000 | 0% · 42 s · 1.54 | 50% · 116 s · 1.08 | 100% · 153 s · 0.42 |
| 16 | The Shunned House Entity | middle | 5050 | 0% · 51 s · 1.77 | 75% · 136 s · 0.90 | 100% · 140 s · 0.57 |
| 17 | Joseph Curwen | middle | 7250 | 0% · 72 s · 2.16 | 33% · 213 s · 1.18 | 100% · 198 s · 0.53 |
| 18 | Wilbur Whateley | middle | 3150 | 0% · 51 s · 1.53 | 75% · 134 s · 0.81 | 92% · 232 s · 0.64 |
| 19 | The Dunwich Horror | middle | 5700 | 0% · 63 s · 1.65 | 0% · 103 s · 1.46 | 100% · 155 s · 0.31 |
| 20 | The Whisperer in Akeley's Chair | middle | 5600 | 0% · 73 s · 1.46 | 25% · 159 s · 1.13 | 100% · 148 s · 0.46 |
| 21 | The Horror at Martin's Beach | middle | 7250 | 0% · 59 s · 2.22 | 50% · 222 s · 0.97 | 100% · 190 s · 0.22 |
| 22 | Father Dagon and Mother Hydra | middle | 4700 | 0% · 104 s · 1.29 | 0% · 124 s · 1.25 | 83% · 212 s · 0.56 |
| 23 | Hypnos | middle | 6050 | 0% · 92 s · 1.40 | 25% · 154 s · 1.15 | 92% · 155 s · 0.43 |
| 24 | The Colossus Beneath the Pyramids | middle | 5900 | 0% · 65 s · 1.77 | 17% · 166 s · 1.13 | 100% · 152 s · 0.23 |
| 25 | High Priest Not to Be Described | middle | 6600 | 0% · 69 s · 1.57 | 8% · 144 s · 1.21 | 100% · 164 s · 0.36 |
| 26 | Cthulhu | deep | 6950 | 0% · 108 s · 2.09 | 0% · 160 s · 1.95 | 100% · 224 s · 0.59 |
| 27 | Yig | deep | 6350 | 0% · 63 s · 1.71 | 8% · 165 s · 1.16 | 100% · 182 s · 0.48 |
| 28 | Yeb | deep | 7400 | 0% · 61 s · 2.04 | 8% · 174 s · 1.17 | 100% · 180 s · 0.31 |
| 29 | Tsathoggua | deep | 5450 | 0% · 66 s · 1.44 | 0% · 130 s · 1.28 | 100% · 162 s · 0.76 |
| 30 | Nug | deep | 7150 | 0% · 82 s · 1.50 | 8% · 176 s · 1.12 | 100% · 184 s · 0.22 |
| 31 | Bokrug | deep | 7600 | 0% · 85 s · 1.56 | 33% · 175 s · 1.10 | 100% · 191 s · 0.29 |
| 32 | The Great Ones | deep | 7700 | 0% · 80 s · 1.65 | 75% · 175 s · 0.92 | 100% · 185 s · 0.28 |
| 33 | Rhan-Tegoth | deep | 6400 | 0% · 37 s · 2.18 | 25% · 161 s · 1.22 | 100% · 182 s · 0.31 |
| 34 | Ghatanothoa | deep | 9800 | 0% · 126 s · 1.56 | 17% · 238 s · 1.12 | 100% · 210 s · 0.38 |
| 35 | Hastur | deep | 8200 | 0% · 106 s · 1.45 | 33% · 195 s · 1.11 | 100% · 185 s · 0.33 |
| 36 | Zkauba the Wizard | last | 7700 | 0% · 99 s · 1.62 | 8% · 235 s · 1.17 | 100% · 221 s · 0.31 |
| 37 | The Thing Beyond Erich Zann's Window | last | 7450 | 0% · 86 s · 1.75 | 8% · 235 s · 1.27 | 100% · 221 s · 0.50 |
| 38 | The Daemon Pipers | last | 6400 | 0% · 81 s · 1.35 | 0% · 127 s · 1.26 | 50% · 224 s · 0.93 |
| 39 | The Other Gods | last | 7750 | 0% · 79 s · 1.68 | 0% · 125 s · 1.48 | 92% · 230 s · 0.48 |
| 40 | Nyarlathotep | last | 6000 | 0% · 26 s · 3.69 | 8% · 292 s · 1.23 | 100% · 223 s · 0.45 |
| 41 | The Ancient Ones | last | 9450 | 0% · 83 s · 2.05 | 8% · 244 s · 1.21 | 92% · 229 s · 0.40 |
| 42 | Yog-Sothoth | last | 5250 | 0% · 123 s · 1.54 | 0% · 227 s · 1.21 | 100% · 211 s · 0.41 |
| 43 | 'Umr at-Tawil | last | 10150 | 0% · 95 s · 2.08 | 25% · 242 s · 1.25 | 92% · 228 s · 0.56 |
| 44 | Shub-Niggurath | last | 10500 | 0% · 110 s · 1.79 | 0% · 190 s · 1.29 | 100% · 229 s · 0.63 |
| 45 | Azathoth | last | 13350 | 0% · 155 s · 1.52 | 0% · 253 s · 1.26 | 100% · 367 s · 0.54 |
| 46 | Elder Shoggoth | middle | 6000 | 0% · 53 s · 1.92 | 8% · 138 s · 1.22 | 100% · 144 s · 0.27 |
| 47 | Polyp Swarm | middle | 5150 | 0% · 69 s · 1.38 | 33% · 127 s · 1.03 | 83% · 123 s · 0.50 |

## NG+7, with the same

| # | Boss | Band | Health | Masher | Learner | Adept |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Dr. Muñoz | first | 1190 | 0% · 23 s · 3.48 | 0% · 74 s · 1.72 | 92% · 145 s · 0.63 |
| 2 | Charles le Sorcier | first | 2000 | 0% · 40 s · 3.62 | 0% · 89 s · 1.97 | 92% · 147 s · 0.79 |
| 3 | The Outsider | first | 2150 | 0% · 34 s · 2.89 | 8% · 131 s · 1.32 | 100% · 155 s · 0.29 |
| 4 | Ephraim Waite | first | 2800 | 0% · 56 s · 1.87 | 0% · 91 s · 1.56 | 42% · 176 s · 1.06 |
| 5 | The Colour Out of Space | first | 1300 | 0% · 63 s · 2.60 | 33% · 124 s · 1.22 | 100% · 129 s · 0.65 |
| 6 | The Hound | first | 1970 | 0% · 24 s · 2.34 | 0% · 31 s · 2.03 | 83% · 149 s · 0.47 |
| 7 | Keziah Mason and Brown Jenkin | first | 2430 | 0% · 33 s · 2.33 | 42% · 103 s · 1.14 | 100% · 145 s · 0.34 |
| 8 | The Unnamable | first | 3750 | 0% · 20 s · 4.19 | 17% · 180 s · 1.45 | 92% · 159 s · 0.49 |
| 9 | The Black Man | first | 3600 | 0% · 30 s · 3.25 | 8% · 144 s · 1.45 | 92% · 158 s · 0.39 |
| 10 | The Haunter of the Dark | first | 4450 | 0% · 20 s · 4.05 | 0% · 217 s · 1.78 | 58% · 282 s · 0.67 |
| 11 | The Gorgon of Medusa's Coil | first | 3350 | 0% · 19 s · 2.37 | 0% · 70 s · 1.52 | 83% · 157 s · 0.49 |
| 12 | The Terrible Old Man | first | 2900 | 0% · 33 s · 2.06 | 0% · 32 s · 2.65 | 92% · 159 s · 0.66 |
| 13 | Simon Orne | middle | 3100 | 0% · 36 s · 2.44 | 0% · 80 s · 1.84 | 100% · 177 s · 0.54 |
| 14 | Edward Hutchinson | middle | 4300 | 0% · 28 s · 4.39 | 8% · 191 s · 1.46 | 92% · 176 s · 0.67 |
| 15 | Lilith | middle | 3000 | 0% · 29 s · 2.53 | 0% · 36 s · 2.77 | 83% · 188 s · 0.74 |
| 16 | The Shunned House Entity | middle | 5050 | 0% · 36 s · 2.74 | 0% · 122 s · 1.41 | 100% · 167 s · 0.74 |
| 17 | Joseph Curwen | middle | 7250 | 0% · 61 s · 3.09 | 0% · 165 s · 1.77 | 67% · 231 s · 0.75 |
| 18 | Wilbur Whateley | middle | 3150 | 0% · 43 s · 2.70 | 33% · 146 s · 1.27 | 83% · 199 s · 0.67 |
| 19 | The Dunwich Horror | middle | 5700 | 0% · 47 s · 2.84 | 0% · 75 s · 2.53 | 92% · 195 s · 0.62 |
| 20 | The Whisperer in Akeley's Chair | middle | 5600 | 0% · 67 s · 1.89 | 0% · 111 s · 1.64 | 75% · 198 s · 0.77 |
| 21 | The Horror at Martin's Beach | middle | 7250 | 0% · 59 s · 2.52 | 8% · 289 s · 1.51 | 100% · 281 s · 0.36 |
| 22 | Father Dagon and Mother Hydra | middle | 4700 | 0% · 89 s · 1.93 | 0% · 70 s · 1.99 | 75% · 273 s · 0.79 |
| 23 | Hypnos | middle | 6050 | 0% · 94 s · 1.64 | 0% · 123 s · 1.48 | 67% · 206 s · 0.79 |
| 24 | The Colossus Beneath the Pyramids | middle | 5900 | 0% · 52 s · 2.70 | 0% · 97 s · 1.90 | 100% · 192 s · 0.33 |
| 25 | High Priest Not to Be Described | middle | 6600 | 0% · 35 s · 2.33 | 0% · 78 s · 1.88 | 83% · 212 s · 0.59 |
| 26 | Cthulhu | deep | 6950 | 0% · 89 s · 2.44 | 0% · 148 s · 2.41 | 33% · 287 s · 1.25 |
| 27 | Yig | deep | 6350 | 0% · 46 s · 2.76 | 0% · 117 s · 1.86 | 83% · 233 s · 0.72 |
| 28 | Yeb | deep | 7400 | 0% · 49 s · 3.17 | 0% · 132 s · 1.75 | 100% · 229 s · 0.51 |
| 29 | Tsathoggua | deep | 5450 | 0% · 51 s · 2.12 | 0% · 103 s · 1.81 | 67% · 196 s · 0.99 |
| 30 | Nug | deep | 7150 | 0% · 69 s · 2.23 | 0% · 138 s · 1.56 | 100% · 259 s · 0.49 |
| 31 | Bokrug | deep | 7600 | 0% · 69 s · 2.37 | 0% · 142 s · 1.58 | 100% · 233 s · 0.41 |
| 32 | The Great Ones | deep | 7700 | 0% · 72 s · 2.33 | 0% · 150 s · 1.50 | 100% · 234 s · 0.36 |
| 33 | Rhan-Tegoth | deep | 6400 | 0% · 27 s · 3.33 | 0% · 81 s · 2.15 | 92% · 244 s · 0.59 |
| 34 | Ghatanothoa | deep | 9800 | 0% · 102 s · 2.16 | 0% · 165 s · 1.68 | 100% · 276 s · 0.55 |
| 35 | Hastur | deep | 8200 | 0% · 80 s · 1.68 | 0% · 170 s · 1.44 | 100% · 249 s · 0.41 |
| 36 | Zkauba the Wizard | last | 7700 | 0% · 80 s · 2.39 | 0% · 184 s · 1.66 | 92% · 309 s · 0.55 |
| 37 | The Thing Beyond Erich Zann's Window | last | 7450 | 0% · 78 s · 2.33 | 0% · 160 s · 1.69 | 58% · 315 s · 0.89 |
| 38 | The Daemon Pipers | last | 6400 | 0% · 49 s · 1.67 | 0% · 113 s · 1.57 | 0% · 183 s · 1.36 |
| 39 | The Other Gods | last | 7750 | 0% · 35 s · 2.52 | 0% · 87 s · 2.15 | 50% · 278 s · 0.78 |
| 40 | Nyarlathotep | last | 6000 | 0% · 16 s · 5.28 | 0% · 172 s · 1.91 | 58% · 274 s · 0.86 |
| 41 | The Ancient Ones | last | 9450 | 0% · 66 s · 3.09 | 0% · 173 s · 1.73 | 67% · 316 s · 0.76 |
| 42 | Yog-Sothoth | last | 5250 | 0% · 93 s · 2.09 | 0% · 163 s · 1.90 | 92% · 287 s · 0.71 |
| 43 | 'Umr at-Tawil | last | 10150 | 0% · 91 s · 2.60 | 0% · 159 s · 1.86 | 58% · 319 s · 0.91 |
| 44 | Shub-Niggurath | last | 10500 | 0% · 92 s · 2.55 | 0% · 164 s · 1.85 | 58% · 288 s · 0.90 |
| 45 | Azathoth | last | 13350 | 0% · 133 s · 2.17 | 0% · 221 s · 1.75 | 50% · 461 s · 0.81 |
| 46 | Elder Shoggoth | middle | 6000 | 0% · 43 s · 2.96 | 0% · 87 s · 1.99 | 100% · 184 s · 0.43 |
| 47 | Polyp Swarm | middle | 5150 | 0% · 58 s · 2.10 | 0% · 110 s · 1.58 | 42% · 178 s · 0.77 |

## NG+7, with everything bought

| # | Boss | Band | Health | Masher | Learner | Adept |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Dr. Muñoz | first | 1190 | 0% · 26 s · 3.31 | 0% · 81 s · 1.59 | 100% · 147 s · 0.52 |
| 2 | Charles le Sorcier | first | 2000 | 0% · 39 s · 3.83 | 0% · 91 s · 1.91 | 92% · 153 s · 0.79 |
| 3 | The Outsider | first | 2150 | 0% · 34 s · 2.87 | 8% · 127 s · 1.33 | 100% · 151 s · 0.36 |
| 4 | Ephraim Waite | first | 2800 | 0% · 58 s · 1.90 | 0% · 83 s · 1.72 | 25% · 169 s · 1.07 |
| 5 | The Colour Out of Space | first | 1300 | 0% · 62 s · 2.58 | 8% · 121 s · 1.41 | 100% · 131 s · 0.70 |
| 6 | The Hound | first | 1970 | 0% · 25 s · 2.33 | 0% · 54 s · 1.67 | 67% · 147 s · 0.69 |
| 7 | Keziah Mason and Brown Jenkin | first | 2430 | 0% · 33 s · 2.16 | 42% · 102 s · 1.18 | 100% · 137 s · 0.30 |
| 8 | The Unnamable | first | 3750 | 0% · 23 s · 4.13 | 8% · 157 s · 1.48 | 92% · 164 s · 0.55 |
| 9 | The Black Man | first | 3600 | 0% · 33 s · 3.02 | 25% · 175 s · 1.19 | 100% · 158 s · 0.39 |
| 10 | The Haunter of the Dark | first | 4450 | 0% · 22 s · 3.83 | 0% · 189 s · 1.67 | 92% · 279 s · 0.58 |
| 11 | The Gorgon of Medusa's Coil | first | 3350 | 0% · 19 s · 2.38 | 8% · 117 s · 1.37 | 75% · 150 s · 0.47 |
| 12 | The Terrible Old Man | first | 2900 | 0% · 33 s · 2.06 | 0% · 45 s · 2.37 | 83% · 146 s · 0.58 |
| 13 | Simon Orne | middle | 3100 | 0% · 35 s · 2.48 | 8% · 151 s · 1.81 | 92% · 183 s · 0.58 |
| 14 | Edward Hutchinson | middle | 4300 | 0% · 28 s · 4.43 | 0% · 132 s · 1.41 | 83% · 180 s · 0.66 |
| 15 | Lilith | middle | 3000 | 0% · 30 s · 2.55 | 0% · 46 s · 2.72 | 67% · 190 s · 0.73 |
| 16 | The Shunned House Entity | middle | 5050 | 0% · 36 s · 2.75 | 8% · 184 s · 1.36 | 92% · 163 s · 0.80 |
| 17 | Joseph Curwen | middle | 7250 | 0% · 56 s · 2.99 | 0% · 145 s · 1.73 | 75% · 230 s · 0.69 |
| 18 | Wilbur Whateley | middle | 3150 | 0% · 40 s · 2.58 | 33% · 161 s · 1.13 | 42% · 178 s · 0.98 |
| 19 | The Dunwich Horror | middle | 5700 | 0% · 47 s · 2.83 | 0% · 82 s · 2.31 | 92% · 193 s · 0.69 |
| 20 | The Whisperer in Akeley's Chair | middle | 5600 | 0% · 67 s · 1.86 | 0% · 119 s · 1.58 | 58% · 195 s · 0.77 |
| 21 | The Horror at Martin's Beach | middle | 7250 | 0% · 59 s · 2.52 | 0% · 164 s · 1.56 | 100% · 261 s · 0.39 |
| 22 | Father Dagon and Mother Hydra | middle | 4700 | 0% · 86 s · 2.01 | 0% · 98 s · 1.89 | 75% · 263 s · 0.73 |
| 23 | Hypnos | middle | 6050 | 0% · 91 s · 1.67 | 0% · 143 s · 1.42 | 100% · 194 s · 0.41 |
| 24 | The Colossus Beneath the Pyramids | middle | 5900 | 0% · 54 s · 2.54 | 0% · 107 s · 1.70 | 100% · 186 s · 0.32 |
| 25 | High Priest Not to Be Described | middle | 6600 | 0% · 43 s · 2.13 | 0% · 100 s · 1.58 | 92% · 186 s · 0.45 |
| 26 | Cthulhu | deep | 6950 | 0% · 90 s · 2.49 | 0% · 145 s · 2.35 | 83% · 268 s · 0.83 |
| 27 | Yig | deep | 6350 | 0% · 49 s · 2.55 | 0% · 118 s · 1.71 | 100% · 219 s · 0.64 |
| 28 | Yeb | deep | 7400 | 0% · 50 s · 3.08 | 0% · 154 s · 1.49 | 100% · 221 s · 0.53 |
| 29 | Tsathoggua | deep | 5450 | 0% · 57 s · 1.92 | 0% · 107 s · 1.66 | 50% · 192 s · 0.98 |
| 30 | Nug | deep | 7150 | 0% · 74 s · 2.02 | 0% · 156 s · 1.37 | 100% · 247 s · 0.48 |
| 31 | Bokrug | deep | 7600 | 0% · 71 s · 2.25 | 0% · 142 s · 1.49 | 100% · 218 s · 0.41 |
| 32 | The Great Ones | deep | 7700 | 0% · 71 s · 2.24 | 0% · 148 s · 1.44 | 100% · 221 s · 0.34 |
| 33 | Rhan-Tegoth | deep | 6400 | 0% · 27 s · 3.09 | 0% · 79 s · 2.02 | 92% · 221 s · 0.52 |
| 34 | Ghatanothoa | deep | 9800 | 0% · 103 s · 1.97 | 0% · 180 s · 1.45 | 92% · 258 s · 0.55 |
| 35 | Hastur | deep | 8200 | 0% · 111 s · 1.66 | 0% · 153 s · 1.52 | 100% · 236 s · 0.40 |
| 36 | Zkauba the Wizard | last | 7700 | 0% · 87 s · 2.14 | 0% · 190 s · 1.56 | 100% · 276 s · 0.50 |
| 37 | The Thing Beyond Erich Zann's Window | last | 7450 | 0% · 83 s · 2.03 | 0% · 161 s · 1.50 | 92% · 266 s · 0.72 |
| 38 | The Daemon Pipers | last | 6400 | 0% · 76 s · 1.63 | 0% · 116 s · 1.39 | 25% · 241 s · 0.99 |
| 39 | The Other Gods | last | 7750 | 0% · 52 s · 2.04 | 0% · 114 s · 1.77 | 100% · 262 s · 0.64 |
| 40 | Nyarlathotep | last | 6000 | 0% · 22 s · 4.49 | 0% · 201 s · 1.49 | 75% · 303 s · 0.80 |
| 41 | The Ancient Ones | last | 9450 | 0% · 72 s · 2.57 | 0% · 189 s · 1.41 | 92% · 284 s · 0.64 |
| 42 | Yog-Sothoth | last | 5250 | 0% · 100 s · 1.90 | 0% · 202 s · 1.51 | 92% · 238 s · 0.53 |
| 43 | 'Umr at-Tawil | last | 10150 | 0% · 98 s · 2.40 | 8% · 262 s · 1.55 | 58% · 238 s · 0.70 |
| 44 | Shub-Niggurath | last | 10500 | 0% · 96 s · 2.31 | 8% · 279 s · 1.43 | 92% · 262 s · 0.76 |
| 45 | Azathoth | last | 13350 | 0% · 143 s · 1.91 | 0% · 258 s · 1.45 | 92% · 426 s · 0.70 |
| 46 | Elder Shoggoth | middle | 6000 | 0% · 44 s · 2.77 | 0% · 98 s · 1.77 | 100% · 182 s · 0.34 |
| 47 | Polyp Swarm | middle | 5150 | 0% · 56 s · 2.05 | 0% · 111 s · 1.43 | 42% · 174 s · 0.78 |
