# The horrors on later journeys

Written by `node tools/bands.mjs --write --at ng1,ng7,ng7cap` (2026-12-25; it took the place of a bot's benchmark). The three players of
[the balance table](BALANCE.md) fight every scripted boss again, 12 fights a figure, which read as that table's do: the share won, how
long, and what the whole fight costs in lives. The health in the tables is the first journey's.

A later journey's boss is the first's at the same standing (`src/systems/measure.ts`). Everybody comes back past the standing of nearly all of them, so
what is past it is worth 40% of what it is on the first journey, and the first boss is about as hard to one who meets it again.
The journey itself makes it hardier (15% more health on NG+1, 45% on NG+7) and
its blows heavier (`BOSS_JOURNEY_DAMAGE` of what the region's foes gain). `tests/bandAudit.ts` holds the masher and the adept on NG+1 and the
adept with everything bought on NG+7 to `LATER` in `tests/bands.ts`. These are regression figures from players of code in clear arenas: no
prediction of how people fare, nor a playtest of the dungeons.

## NG+1, with what a person has as the first journey ends

| # | Boss | Band | Health | Masher | Learner | Adept |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Dr. Muñoz | first | 1100 | 0% · 34 s · 1.71 | 92% · 83 s · 0.75 | 100% · 99 s · 0.26 |
| 2 | Charles le Sorcier | first | 1800 | 0% · 60 s · 1.61 | 100% · 104 s · 0.64 | 100% · 102 s · 0.36 |
| 3 | The Outsider | first | 1950 | 0% · 47 s · 1.38 | 83% · 84 s · 0.66 | 100% · 103 s · 0.15 |
| 4 | Ephraim Waite | first | 2950 | 8% · 88 s · 1.19 | 83% · 120 s · 0.81 | 100% · 127 s · 0.51 |
| 5 | The Colour Out of Space | first | 1300 | 8% · 85 s · 1.35 | 100% · 107 s · 0.69 | 100% · 115 s · 0.45 |
| 6 | The Hound | first | 1970 | 0% · 34 s · 1.41 | 83% · 69 s · 0.80 | 100% · 115 s · 0.26 |
| 7 | Keziah Mason and Brown Jenkin | first | 2430 | 25% · 41 s · 1.32 | 75% · 81 s · 0.74 | 100% · 122 s · 0.20 |
| 8 | The Unnamable | first | 3750 | 0% · 39 s · 2.18 | 83% · 112 s · 0.71 | 100% · 111 s · 0.21 |
| 9 | The Black Man | first | 3600 | 17% · 86 s · 1.40 | 92% · 109 s · 0.76 | 100% · 122 s · 0.17 |
| 10 | The Haunter of the Dark | first | 3900 | 0% · 44 s · 1.88 | 75% · 151 s · 0.74 | 100% · 129 s · 0.28 |
| 11 | The Gorgon of Medusa's Coil | first | 3350 | 8% · 71 s · 1.25 | 83% · 92 s · 0.67 | 100% · 113 s · 0.16 |
| 12 | The Terrible Old Man | first | 2900 | 0% · 48 s · 1.20 | 83% · 83 s · 0.84 | 100% · 109 s · 0.36 |
| 13 | Simon Orne | middle | 3100 | 0% · 41 s · 1.47 | 100% · 103 s · 0.76 | 100% · 132 s · 0.35 |
| 14 | Edward Hutchinson | middle | 4300 | 0% · 30 s · 2.88 | 42% · 123 s · 1.09 | 100% · 130 s · 0.32 |
| 15 | Lilith | middle | 3000 | 0% · 49 s · 1.33 | 75% · 96 s · 0.95 | 100% · 138 s · 0.26 |
| 16 | The Shunned House Entity | middle | 5050 | 0% · 48 s · 1.80 | 83% · 135 s · 0.81 | 100% · 139 s · 0.51 |
| 17 | Joseph Curwen | middle | 7250 | 0% · 78 s · 1.84 | 83% · 201 s · 0.80 | 92% · 174 s · 0.38 |
| 18 | Wilbur Whateley | middle | 3150 | 0% · 47 s · 1.71 | 83% · 130 s · 0.82 | 100% · 133 s · 0.34 |
| 19 | The Dunwich Horror | middle | 5700 | 0% · 76 s · 1.43 | 17% · 138 s · 1.18 | 100% · 153 s · 0.32 |
| 20 | The Whisperer in Akeley's Chair | middle | 5600 | 8% · 96 s · 1.27 | 92% · 128 s · 0.73 | 100% · 114 s · 0.37 |
| 21 | The Horror at Martin's Beach | middle | 7250 | 0% · 101 s · 1.63 | 67% · 215 s · 0.86 | 100% · 187 s · 0.16 |
| 22 | Father Dagon and Mother Hydra | middle | 4700 | 25% · 107 s · 1.15 | 8% · 147 s · 1.18 | 92% · 207 s · 0.46 |
| 23 | Hypnos | middle | 6050 | 0% · 94 s · 1.32 | 58% · 152 s · 0.96 | 100% · 140 s · 0.27 |
| 24 | The Colossus Beneath the Pyramids | middle | 5900 | 0% · 70 s · 1.62 | 50% · 150 s · 1.02 | 100% · 145 s · 0.23 |
| 25 | High Priest Not to Be Described | middle | 6600 | 0% · 83 s · 1.46 | 25% · 154 s · 1.06 | 100% · 154 s · 0.22 |
| 26 | Cthulhu | deep | 6950 | 0% · 118 s · 1.84 | 33% · 206 s · 1.28 | 100% · 210 s · 0.45 |
| 27 | Yig | deep | 6350 | 0% · 67 s · 1.58 | 33% · 155 s · 1.01 | 100% · 171 s · 0.45 |
| 28 | Yeb | deep | 7400 | 0% · 71 s · 1.76 | 42% · 188 s · 0.99 | 100% · 178 s · 0.33 |
| 29 | Tsathoggua | deep | 5450 | 0% · 71 s · 1.35 | 25% · 137 s · 1.10 | 100% · 151 s · 0.56 |
| 30 | Nug | deep | 7150 | 0% · 78 s · 1.55 | 25% · 169 s · 1.03 | 100% · 176 s · 0.25 |
| 31 | Bokrug | deep | 7600 | 0% · 91 s · 1.44 | 33% · 184 s · 1.01 | 100% · 188 s · 0.24 |
| 32 | The Great Ones | deep | 7700 | 0% · 77 s · 1.68 | 58% · 171 s · 1.02 | 100% · 178 s · 0.29 |
| 33 | Rhan-Tegoth | deep | 6400 | 0% · 42 s · 1.97 | 33% · 148 s · 1.06 | 100% · 180 s · 0.31 |
| 34 | Ghatanothoa | deep | 9800 | 0% · 143 s · 1.37 | 17% · 218 s · 1.12 | 100% · 204 s · 0.31 |
| 35 | Hastur | deep | 8200 | 0% · 121 s · 1.34 | 58% · 186 s · 0.98 | 100% · 179 s · 0.28 |
| 36 | Zkauba the Wizard | last | 7700 | 0% · 107 s · 1.56 | 25% · 236 s · 1.08 | 100% · 217 s · 0.26 |
| 37 | The Thing Beyond Erich Zann's Window | last | 7450 | 0% · 102 s · 1.49 | 8% · 226 s · 1.06 | 100% · 219 s · 0.46 |
| 38 | The Daemon Pipers | last | 6400 | 0% · 92 s · 1.27 | 0% · 141 s · 1.26 | 92% · 220 s · 0.74 |
| 39 | The Other Gods | last | 7500 | 0% · 81 s · 1.52 | 0% · 140 s · 1.31 | 100% · 208 s · 0.30 |
| 40 | Nyarlathotep | last | 6000 | 0% · 26 s · 3.50 | 33% · 208 s · 1.03 | 92% · 206 s · 0.41 |
| 41 | The Ancient Ones | last | 9450 | 0% · 93 s · 1.86 | 17% · 250 s · 1.15 | 100% · 222 s · 0.34 |
| 42 | Yog-Sothoth | last | 5250 | 0% · 131 s · 1.39 | 33% · 221 s · 1.04 | 100% · 188 s · 0.30 |
| 43 | 'Umr at-Tawil | last | 10150 | 0% · 97 s · 1.94 | 42% · 248 s · 1.19 | 100% · 216 s · 0.40 |
| 44 | Shub-Niggurath | last | 10500 | 0% · 116 s · 1.70 | 17% · 232 s · 1.14 | 100% · 218 s · 0.57 |
| 45 | Azathoth | last | 13350 | 0% · 172 s · 1.39 | 0% · 263 s · 1.17 | 100% · 359 s · 0.48 |
| 46 | Elder Shoggoth | middle | 6000 | 0% · 62 s · 1.64 | 33% · 143 s · 1.05 | 100% · 145 s · 0.26 |
| 47 | Polyp Swarm | middle | 5150 | 0% · 67 s · 1.39 | 58% · 127 s · 0.98 | 92% · 127 s · 0.41 |

## NG+7, with the same

| # | Boss | Band | Health | Masher | Learner | Adept |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Dr. Muñoz | first | 1100 | 0% · 28 s · 2.62 | 33% · 103 s · 1.19 | 100% · 124 s · 0.38 |
| 2 | Charles le Sorcier | first | 1800 | 0% · 47 s · 2.57 | 42% · 137 s · 1.12 | 100% · 135 s · 0.52 |
| 3 | The Outsider | first | 1950 | 0% · 40 s · 2.07 | 50% · 110 s · 0.99 | 100% · 131 s · 0.21 |
| 4 | Ephraim Waite | first | 2950 | 0% · 56 s · 1.86 | 0% · 117 s · 1.36 | 42% · 158 s · 0.91 |
| 5 | The Colour Out of Space | first | 1300 | 0% · 69 s · 1.95 | 50% · 116 s · 1.07 | 100% · 124 s · 0.51 |
| 6 | The Hound | first | 1970 | 0% · 25 s · 2.36 | 8% · 89 s · 1.47 | 100% · 146 s · 0.35 |
| 7 | Keziah Mason and Brown Jenkin | first | 2430 | 0% · 34 s · 2.08 | 50% · 108 s · 1.09 | 100% · 141 s · 0.31 |
| 8 | The Unnamable | first | 3750 | 0% · 30 s · 3.49 | 17% · 141 s · 1.24 | 100% · 145 s · 0.40 |
| 9 | The Black Man | first | 3600 | 0% · 38 s · 2.73 | 17% · 155 s · 1.22 | 100% · 155 s · 0.30 |
| 10 | The Haunter of the Dark | first | 3900 | 0% · 21 s · 3.29 | 0% · 195 s · 1.33 | 100% · 167 s · 0.38 |
| 11 | The Gorgon of Medusa's Coil | first | 3350 | 0% · 31 s · 2.02 | 17% · 116 s · 1.16 | 100% · 145 s · 0.34 |
| 12 | The Terrible Old Man | first | 2900 | 0% · 42 s · 1.72 | 8% · 80 s · 2.10 | 83% · 147 s · 0.59 |
| 13 | Simon Orne | middle | 3100 | 0% · 35 s · 2.28 | 8% · 124 s · 1.56 | 92% · 162 s · 0.51 |
| 14 | Edward Hutchinson | middle | 4300 | 0% · 26 s · 4.37 | 0% · 110 s · 1.47 | 83% · 166 s · 0.58 |
| 15 | Lilith | middle | 3000 | 0% · 40 s · 2.02 | 25% · 127 s · 1.50 | 100% · 183 s · 0.44 |
| 16 | The Shunned House Entity | middle | 5050 | 0% · 39 s · 2.50 | 8% · 155 s · 1.32 | 83% · 173 s · 0.80 |
| 17 | Joseph Curwen | middle | 7250 | 0% · 59 s · 2.50 | 8% · 250 s · 1.39 | 92% · 234 s · 0.61 |
| 18 | Wilbur Whateley | middle | 3150 | 0% · 37 s · 2.81 | 25% · 161 s · 1.19 | 100% · 178 s · 0.47 |
| 19 | The Dunwich Horror | middle | 5700 | 0% · 52 s · 2.56 | 0% · 101 s · 1.94 | 100% · 196 s · 0.53 |
| 20 | The Whisperer in Akeley's Chair | middle | 5600 | 0% · 72 s · 1.66 | 8% · 182 s · 1.20 | 92% · 156 s · 0.53 |
| 21 | The Horror at Martin's Beach | middle | 7250 | 0% · 84 s · 1.99 | 0% · 196 s · 1.34 | 100% · 267 s · 0.38 |
| 22 | Father Dagon and Mother Hydra | middle | 4700 | 0% · 93 s · 1.67 | 0% · 111 s · 1.67 | 100% · 284 s · 0.71 |
| 23 | Hypnos | middle | 6050 | 0% · 95 s · 1.59 | 0% · 145 s · 1.38 | 83% · 177 s · 0.50 |
| 24 | The Colossus Beneath the Pyramids | middle | 5900 | 0% · 55 s · 2.55 | 0% · 111 s · 1.66 | 100% · 191 s · 0.30 |
| 25 | High Priest Not to Be Described | middle | 6600 | 0% · 67 s · 2.00 | 0% · 132 s · 1.53 | 92% · 201 s · 0.42 |
| 26 | Cthulhu | deep | 6950 | 0% · 94 s · 2.33 | 0% · 173 s · 2.11 | 75% · 253 s · 0.76 |
| 27 | Yig | deep | 6350 | 0% · 49 s · 2.62 | 0% · 124 s · 1.74 | 92% · 218 s · 0.70 |
| 28 | Yeb | deep | 7400 | 0% · 58 s · 2.66 | 0% · 149 s · 1.55 | 92% · 224 s · 0.56 |
| 29 | Tsathoggua | deep | 5450 | 0% · 61 s · 1.84 | 0% · 128 s · 1.52 | 83% · 179 s · 0.82 |
| 30 | Nug | deep | 7150 | 0% · 69 s · 2.16 | 0% · 144 s · 1.47 | 100% · 249 s · 0.46 |
| 31 | Bokrug | deep | 7600 | 0% · 74 s · 2.18 | 0% · 147 s · 1.48 | 100% · 232 s · 0.37 |
| 32 | The Great Ones | deep | 7700 | 0% · 68 s · 2.45 | 0% · 138 s · 1.56 | 92% · 227 s · 0.40 |
| 33 | Rhan-Tegoth | deep | 6400 | 0% · 30 s · 3.12 | 0% · 102 s · 1.97 | 100% · 235 s · 0.52 |
| 34 | Ghatanothoa | deep | 9800 | 0% · 119 s · 1.99 | 0% · 181 s · 1.54 | 100% · 265 s · 0.44 |
| 35 | Hastur | deep | 8200 | 0% · 105 s · 1.55 | 0% · 148 s · 1.61 | 100% · 241 s · 0.42 |
| 36 | Zkauba the Wizard | last | 7700 | 0% · 89 s · 2.24 | 0% · 194 s · 1.54 | 100% · 286 s · 0.43 |
| 37 | The Thing Beyond Erich Zann's Window | last | 7450 | 0% · 87 s · 2.11 | 0% · 171 s · 1.49 | 83% · 300 s · 0.76 |
| 38 | The Daemon Pipers | last | 6400 | 0% · 67 s · 1.57 | 0% · 125 s · 1.43 | 17% · 284 s · 1.09 |
| 39 | The Other Gods | last | 7500 | 0% · 62 s · 2.21 | 0% · 121 s · 1.71 | 83% · 273 s · 0.63 |
| 40 | Nyarlathotep | last | 6000 | 0% · 22 s · 4.69 | 8% · 257 s · 1.50 | 67% · 283 s · 0.71 |
| 41 | The Ancient Ones | last | 9450 | 0% · 70 s · 2.97 | 0% · 193 s · 1.53 | 75% · 306 s · 0.64 |
| 42 | Yog-Sothoth | last | 5250 | 0% · 100 s · 2.04 | 0% · 194 s · 1.62 | 100% · 269 s · 0.49 |
| 43 | 'Umr at-Tawil | last | 10150 | 0% · 93 s · 2.42 | 8% · 324 s · 1.84 | 50% · 276 s · 0.84 |
| 44 | Shub-Niggurath | last | 10500 | 0% · 99 s · 2.41 | 0% · 164 s · 1.79 | 75% · 277 s · 0.82 |
| 45 | Azathoth | last | 13350 | 0% · 145 s · 2.01 | 0% · 243 s · 1.63 | 75% · 461 s · 0.71 |
| 46 | Elder Shoggoth | middle | 6000 | 0% · 47 s · 2.73 | 0% · 106 s · 1.69 | 100% · 180 s · 0.39 |
| 47 | Polyp Swarm | middle | 5150 | 0% · 62 s · 1.98 | 0% · 126 s · 1.39 | 42% · 171 s · 0.71 |

## NG+7, with everything bought

| # | Boss | Band | Health | Masher | Learner | Adept |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Dr. Muñoz | first | 1100 | 0% · 29 s · 2.56 | 17% · 110 s · 1.20 | 100% · 124 s · 0.42 |
| 2 | Charles le Sorcier | first | 1800 | 0% · 47 s · 2.56 | 50% · 132 s · 1.05 | 100% · 133 s · 0.49 |
| 3 | The Outsider | first | 1950 | 0% · 39 s · 2.11 | 42% · 109 s · 1.00 | 100% · 130 s · 0.21 |
| 4 | Ephraim Waite | first | 2950 | 0% · 60 s · 1.80 | 8% · 162 s · 1.26 | 58% · 177 s · 0.89 |
| 5 | The Colour Out of Space | first | 1300 | 0% · 70 s · 1.96 | 75% · 119 s · 0.99 | 100% · 125 s · 0.56 |
| 6 | The Hound | first | 1970 | 0% · 24 s · 2.37 | 17% · 89 s · 1.39 | 100% · 144 s · 0.36 |
| 7 | Keziah Mason and Brown Jenkin | first | 2430 | 0% · 35 s · 2.02 | 33% · 132 s · 1.19 | 92% · 134 s · 0.30 |
| 8 | The Unnamable | first | 3750 | 0% · 30 s · 3.46 | 8% · 148 s · 1.30 | 100% · 149 s · 0.38 |
| 9 | The Black Man | first | 3600 | 0% · 37 s · 2.65 | 8% · 144 s · 1.48 | 100% · 144 s · 0.25 |
| 10 | The Haunter of the Dark | first | 3900 | 0% · 21 s · 3.20 | 0% · 165 s · 1.39 | 100% · 173 s · 0.29 |
| 11 | The Gorgon of Medusa's Coil | first | 3350 | 0% · 32 s · 2.10 | 42% · 122 s · 1.03 | 100% · 130 s · 0.24 |
| 12 | The Terrible Old Man | first | 2900 | 0% · 41 s · 1.69 | 17% · 98 s · 1.69 | 83% · 143 s · 0.50 |
| 13 | Simon Orne | middle | 3100 | 0% · 33 s · 2.35 | 8% · 111 s · 1.59 | 100% · 160 s · 0.53 |
| 14 | Edward Hutchinson | middle | 4300 | 0% · 26 s · 4.37 | 8% · 161 s · 1.34 | 100% · 165 s · 0.54 |
| 15 | Lilith | middle | 3000 | 0% · 41 s · 2.02 | 17% · 134 s · 1.49 | 100% · 177 s · 0.46 |
| 16 | The Shunned House Entity | middle | 5050 | 0% · 39 s · 2.50 | 8% · 165 s · 1.31 | 100% · 170 s · 0.68 |
| 17 | Joseph Curwen | middle | 7250 | 0% · 60 s · 2.70 | 17% · 246 s · 1.26 | 67% · 219 s · 0.64 |
| 18 | Wilbur Whateley | middle | 3150 | 0% · 36 s · 2.73 | 33% · 159 s · 1.13 | 92% · 175 s · 0.48 |
| 19 | The Dunwich Horror | middle | 5700 | 0% · 51 s · 2.53 | 0% · 106 s · 1.89 | 100% · 186 s · 0.45 |
| 20 | The Whisperer in Akeley's Chair | middle | 5600 | 0% · 65 s · 1.58 | 17% · 175 s · 1.17 | 92% · 164 s · 0.55 |
| 21 | The Horror at Martin's Beach | middle | 7250 | 0% · 85 s · 1.96 | 8% · 274 s · 1.31 | 100% · 253 s · 0.35 |
| 22 | Father Dagon and Mother Hydra | middle | 4700 | 0% · 93 s · 1.64 | 0% · 122 s · 1.67 | 75% · 280 s · 0.74 |
| 23 | Hypnos | middle | 6050 | 0% · 99 s · 1.49 | 0% · 145 s · 1.25 | 100% · 181 s · 0.48 |
| 24 | The Colossus Beneath the Pyramids | middle | 5900 | 0% · 57 s · 2.35 | 0% · 111 s · 1.53 | 100% · 176 s · 0.29 |
| 25 | High Priest Not to Be Described | middle | 6600 | 0% · 63 s · 2.06 | 0% · 130 s · 1.39 | 100% · 184 s · 0.34 |
| 26 | Cthulhu | deep | 6950 | 0% · 100 s · 2.27 | 0% · 155 s · 2.22 | 83% · 259 s · 0.70 |
| 27 | Yig | deep | 6350 | 0% · 47 s · 2.58 | 0% · 128 s · 1.61 | 100% · 219 s · 0.62 |
| 28 | Yeb | deep | 7400 | 0% · 58 s · 2.58 | 0% · 156 s · 1.45 | 100% · 209 s · 0.45 |
| 29 | Tsathoggua | deep | 5450 | 0% · 60 s · 1.81 | 0% · 132 s · 1.44 | 100% · 179 s · 0.78 |
| 30 | Nug | deep | 7150 | 0% · 73 s · 2.01 | 0% · 142 s · 1.46 | 100% · 246 s · 0.44 |
| 31 | Bokrug | deep | 7600 | 0% · 74 s · 2.13 | 0% · 145 s · 1.45 | 100% · 226 s · 0.30 |
| 32 | The Great Ones | deep | 7700 | 0% · 65 s · 2.41 | 0% · 136 s · 1.54 | 100% · 219 s · 0.33 |
| 33 | Rhan-Tegoth | deep | 6400 | 0% · 31 s · 3.00 | 0% · 110 s · 1.72 | 100% · 228 s · 0.49 |
| 34 | Ghatanothoa | deep | 9800 | 0% · 110 s · 1.94 | 0% · 171 s · 1.53 | 100% · 257 s · 0.50 |
| 35 | Hastur | deep | 8200 | 0% · 104 s · 1.58 | 0% · 173 s · 1.35 | 100% · 234 s · 0.41 |
| 36 | Zkauba the Wizard | last | 7700 | 0% · 93 s · 2.07 | 8% · 281 s · 1.44 | 100% · 266 s · 0.44 |
| 37 | The Thing Beyond Erich Zann's Window | last | 7450 | 0% · 90 s · 1.96 | 0% · 168 s · 1.45 | 100% · 269 s · 0.62 |
| 38 | The Daemon Pipers | last | 6400 | 0% · 77 s · 1.63 | 0% · 150 s · 1.34 | 17% · 286 s · 1.03 |
| 39 | The Other Gods | last | 7500 | 0% · 73 s · 1.91 | 0% · 129 s · 1.63 | 100% · 256 s · 0.56 |
| 40 | Nyarlathotep | last | 6000 | 0% · 25 s · 4.49 | 0% · 212 s · 1.48 | 75% · 276 s · 0.79 |
| 41 | The Ancient Ones | last | 9450 | 0% · 82 s · 2.38 | 0% · 190 s · 1.46 | 92% · 287 s · 0.49 |
| 42 | Yog-Sothoth | last | 5250 | 0% · 102 s · 1.83 | 0% · 215 s · 1.31 | 92% · 223 s · 0.50 |
| 43 | 'Umr at-Tawil | last | 10150 | 0% · 90 s · 2.35 | 8% · 288 s · 1.74 | 33% · 267 s · 0.86 |
| 44 | Shub-Niggurath | last | 10500 | 0% · 98 s · 2.27 | 0% · 176 s · 1.56 | 100% · 260 s · 0.80 |
| 45 | Azathoth | last | 13350 | 0% · 153 s · 1.78 | 0% · 256 s · 1.48 | 92% · 427 s · 0.71 |
| 46 | Elder Shoggoth | middle | 6000 | 0% · 47 s · 2.63 | 0% · 118 s · 1.48 | 100% · 182 s · 0.36 |
| 47 | Polyp Swarm | middle | 5150 | 0% · 59 s · 1.94 | 0% · 118 s · 1.35 | 58% · 172 s · 0.67 |
