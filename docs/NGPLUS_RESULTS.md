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
| 1 | Dr. Muñoz | first | 1100 | 0% · 34 s · 1.81 | 83% · 87 s · 0.82 | 100% · 109 s · 0.32 |
| 2 | Charles le Sorcier | first | 1800 | 0% · 61 s · 1.68 | 83% · 115 s · 0.82 | 100% · 114 s · 0.43 |
| 3 | The Outsider | first | 1950 | 0% · 51 s · 1.34 | 92% · 91 s · 0.72 | 100% · 109 s · 0.18 |
| 4 | Ephraim Waite | first | 2950 | 8% · 103 s · 1.18 | 67% · 135 s · 0.88 | 92% · 150 s · 0.68 |
| 5 | The Colour Out of Space | first | 1300 | 0% · 81 s · 1.55 | 100% · 115 s · 0.76 | 100% · 119 s · 0.44 |
| 6 | The Hound | first | 1970 | 0% · 35 s · 1.41 | 67% · 74 s · 0.82 | 100% · 114 s · 0.24 |
| 7 | Keziah Mason and Brown Jenkin | first | 2430 | 8% · 43 s · 1.42 | 92% · 90 s · 0.60 | 100% · 123 s · 0.24 |
| 8 | The Unnamable | first | 3750 | 0% · 40 s · 2.24 | 42% · 125 s · 0.94 | 100% · 121 s · 0.30 |
| 9 | The Black Man | first | 3600 | 0% · 51 s · 1.76 | 67% · 122 s · 0.89 | 100% · 126 s · 0.26 |
| 10 | The Haunter of the Dark | first | 3900 | 0% · 45 s · 2.02 | 58% · 175 s · 0.84 | 100% · 161 s · 0.22 |
| 11 | The Gorgon of Medusa's Coil | first | 3350 | 0% · 53 s · 1.28 | 75% · 102 s · 0.74 | 92% · 122 s · 0.18 |
| 12 | The Terrible Old Man | first | 2900 | 0% · 50 s · 1.29 | 67% · 88 s · 0.93 | 100% · 115 s · 0.38 |
| 13 | Simon Orne | middle | 3100 | 0% · 44 s · 1.50 | 75% · 120 s · 0.85 | 100% · 137 s · 0.34 |
| 14 | Edward Hutchinson | middle | 4300 | 0% · 30 s · 2.93 | 42% · 137 s · 1.02 | 100% · 147 s · 0.42 |
| 15 | Lilith | middle | 3000 | 0% · 47 s · 1.45 | 75% · 114 s · 0.89 | 100% · 136 s · 0.31 |
| 16 | The Shunned House Entity | middle | 5050 | 0% · 52 s · 1.72 | 92% · 144 s · 0.80 | 100% · 147 s · 0.56 |
| 17 | Joseph Curwen | middle | 7250 | 0% · 81 s · 1.92 | 67% · 212 s · 0.90 | 100% · 193 s · 0.38 |
| 18 | Wilbur Whateley | middle | 3150 | 0% · 48 s · 1.73 | 83% · 125 s · 0.77 | 83% · 181 s · 0.53 |
| 19 | The Dunwich Horror | middle | 5700 | 0% · 77 s · 1.46 | 33% · 142 s · 1.13 | 100% · 159 s · 0.30 |
| 20 | The Whisperer in Akeley's Chair | middle | 5600 | 0% · 81 s · 1.45 | 50% · 150 s · 0.90 | 100% · 154 s · 0.40 |
| 21 | The Horror at Martin's Beach | middle | 7250 | 0% · 97 s · 1.57 | 42% · 215 s · 0.93 | 100% · 196 s · 0.25 |
| 22 | Father Dagon and Mother Hydra | middle | 4700 | 25% · 104 s · 1.18 | 0% · 176 s · 1.17 | 100% · 204 s · 0.40 |
| 23 | Hypnos | middle | 6050 | 0% · 101 s · 1.33 | 33% · 163 s · 1.02 | 100% · 157 s · 0.33 |
| 24 | The Colossus Beneath the Pyramids | middle | 5900 | 0% · 71 s · 1.65 | 25% · 149 s · 1.09 | 100% · 152 s · 0.21 |
| 25 | High Priest Not to Be Described | middle | 6600 | 0% · 83 s · 1.48 | 33% · 156 s · 1.10 | 100% · 156 s · 0.23 |
| 26 | Cthulhu | deep | 6950 | 8% · 145 s · 1.67 | 17% · 228 s · 1.50 | 100% · 245 s · 0.63 |
| 27 | Yig | deep | 6350 | 0% · 67 s · 1.63 | 42% · 165 s · 1.01 | 100% · 180 s · 0.44 |
| 28 | Yeb | deep | 7400 | 0% · 75 s · 1.70 | 58% · 186 s · 0.97 | 100% · 179 s · 0.30 |
| 29 | Tsathoggua | deep | 5450 | 0% · 76 s · 1.28 | 17% · 190 s · 1.15 | 100% · 153 s · 0.54 |
| 30 | Nug | deep | 7150 | 0% · 83 s · 1.50 | 42% · 171 s · 1.00 | 100% · 186 s · 0.20 |
| 31 | Bokrug | deep | 7600 | 0% · 91 s · 1.47 | 42% · 186 s · 1.03 | 100% · 190 s · 0.25 |
| 32 | The Great Ones | deep | 7700 | 0% · 81 s · 1.67 | 25% · 173 s · 1.04 | 100% · 186 s · 0.30 |
| 33 | Rhan-Tegoth | deep | 6400 | 0% · 51 s · 1.94 | 50% · 150 s · 0.96 | 100% · 186 s · 0.30 |
| 34 | Ghatanothoa | deep | 9800 | 0% · 132 s · 1.50 | 17% · 241 s · 1.11 | 100% · 211 s · 0.34 |
| 35 | Hastur | deep | 8200 | 0% · 122 s · 1.39 | 42% · 199 s · 1.08 | 100% · 190 s · 0.25 |
| 36 | Zkauba the Wizard | last | 7700 | 0% · 106 s · 1.62 | 0% · 227 s · 1.16 | 100% · 223 s · 0.32 |
| 37 | The Thing Beyond Erich Zann's Window | last | 7450 | 0% · 106 s · 1.53 | 8% · 231 s · 1.17 | 100% · 227 s · 0.47 |
| 38 | The Daemon Pipers | last | 6400 | 0% · 89 s · 1.36 | 0% · 141 s · 1.21 | 58% · 235 s · 0.86 |
| 39 | The Other Gods | last | 7500 | 0% · 86 s · 1.50 | 0% · 149 s · 1.26 | 100% · 208 s · 0.31 |
| 40 | Nyarlathotep | last | 6000 | 0% · 29 s · 3.64 | 25% · 232 s · 1.20 | 92% · 219 s · 0.40 |
| 41 | The Ancient Ones | last | 9450 | 0% · 92 s · 1.95 | 17% · 245 s · 1.10 | 100% · 247 s · 0.40 |
| 42 | Yog-Sothoth | last | 5250 | 0% · 129 s · 1.50 | 0% · 235 s · 1.20 | 100% · 194 s · 0.30 |
| 43 | 'Umr at-Tawil | last | 10150 | 0% · 95 s · 2.10 | 25% · 229 s · 1.30 | 83% · 209 s · 0.53 |
| 44 | Shub-Niggurath | last | 10500 | 0% · 118 s · 1.72 | 8% · 245 s · 1.18 | 100% · 227 s · 0.54 |
| 45 | Azathoth | last | 13350 | 0% · 162 s · 1.49 | 0% · 266 s · 1.21 | 100% · 372 s · 0.43 |
| 46 | Elder Shoggoth | middle | 6000 | 0% · 64 s · 1.61 | 58% · 141 s · 0.96 | 100% · 150 s · 0.25 |
| 47 | Polyp Swarm | middle | 5150 | 0% · 72 s · 1.36 | 33% · 138 s · 1.06 | 100% · 135 s · 0.47 |

## NG+7, with the same

| # | Boss | Band | Health | Masher | Learner | Adept |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Dr. Muñoz | first | 1100 | 0% · 29 s · 2.81 | 17% · 109 s · 1.25 | 100% · 137 s · 0.48 |
| 2 | Charles le Sorcier | first | 1800 | 0% · 47 s · 2.85 | 8% · 144 s · 1.57 | 83% · 142 s · 0.68 |
| 3 | The Outsider | first | 1950 | 0% · 40 s · 2.28 | 25% · 114 s · 1.15 | 100% · 138 s · 0.20 |
| 4 | Ephraim Waite | first | 2950 | 0% · 65 s · 1.85 | 17% · 167 s · 1.32 | 17% · 181 s · 1.11 |
| 5 | The Colour Out of Space | first | 1300 | 0% · 70 s · 2.33 | 42% · 123 s · 1.06 | 100% · 130 s · 0.61 |
| 6 | The Hound | first | 1970 | 0% · 27 s · 2.27 | 17% · 98 s · 1.42 | 100% · 151 s · 0.37 |
| 7 | Keziah Mason and Brown Jenkin | first | 2430 | 0% · 34 s · 2.14 | 33% · 99 s · 1.13 | 92% · 166 s · 0.46 |
| 8 | The Unnamable | first | 3750 | 0% · 32 s · 3.58 | 8% · 161 s · 1.34 | 100% · 166 s · 0.44 |
| 9 | The Black Man | first | 3600 | 0% · 38 s · 2.77 | 0% · 121 s · 1.38 | 100% · 162 s · 0.36 |
| 10 | The Haunter of the Dark | first | 3900 | 0% · 23 s · 3.76 | 8% · 170 s · 1.32 | 100% · 246 s · 0.47 |
| 11 | The Gorgon of Medusa's Coil | first | 3350 | 0% · 35 s · 2.23 | 25% · 128 s · 1.17 | 83% · 146 s · 0.33 |
| 12 | The Terrible Old Man | first | 2900 | 0% · 46 s · 1.76 | 17% · 123 s · 1.74 | 100% · 155 s · 0.54 |
| 13 | Simon Orne | middle | 3100 | 0% · 33 s · 2.35 | 25% · 144 s · 1.49 | 100% · 177 s · 0.50 |
| 14 | Edward Hutchinson | middle | 4300 | 0% · 26 s · 4.13 | 8% · 191 s · 1.60 | 100% · 181 s · 0.63 |
| 15 | Lilith | middle | 3000 | 0% · 43 s · 1.97 | 8% · 161 s · 1.49 | 100% · 175 s · 0.53 |
| 16 | The Shunned House Entity | middle | 5050 | 0% · 46 s · 2.41 | 0% · 131 s · 1.34 | 83% · 175 s · 0.78 |
| 17 | Joseph Curwen | middle | 7250 | 0% · 60 s · 2.67 | 17% · 252 s · 1.33 | 92% · 239 s · 0.55 |
| 18 | Wilbur Whateley | middle | 3150 | 0% · 39 s · 2.61 | 17% · 148 s · 1.37 | 75% · 191 s · 0.74 |
| 19 | The Dunwich Horror | middle | 5700 | 0% · 54 s · 2.49 | 0% · 96 s · 2.13 | 100% · 205 s · 0.58 |
| 20 | The Whisperer in Akeley's Chair | middle | 5600 | 0% · 66 s · 1.90 | 0% · 125 s · 1.56 | 92% · 199 s · 0.56 |
| 21 | The Horror at Martin's Beach | middle | 7250 | 0% · 79 s · 2.31 | 8% · 312 s · 1.35 | 100% · 282 s · 0.39 |
| 22 | Father Dagon and Mother Hydra | middle | 4700 | 0% · 99 s · 1.64 | 0% · 149 s · 1.57 | 67% · 257 s · 0.71 |
| 23 | Hypnos | middle | 6050 | 0% · 97 s · 1.72 | 0% · 159 s · 1.40 | 83% · 218 s · 0.62 |
| 24 | The Colossus Beneath the Pyramids | middle | 5900 | 0% · 57 s · 2.51 | 0% · 104 s · 1.76 | 100% · 197 s · 0.31 |
| 25 | High Priest Not to Be Described | middle | 6600 | 0% · 66 s · 2.12 | 0% · 137 s · 1.48 | 92% · 211 s · 0.41 |
| 26 | Cthulhu | deep | 6950 | 0% · 100 s · 2.39 | 0% · 158 s · 2.31 | 83% · 287 s · 0.82 |
| 27 | Yig | deep | 6350 | 0% · 49 s · 2.70 | 0% · 126 s · 1.72 | 100% · 232 s · 0.70 |
| 28 | Yeb | deep | 7400 | 0% · 61 s · 2.60 | 0% · 165 s · 1.48 | 100% · 226 s · 0.45 |
| 29 | Tsathoggua | deep | 5450 | 0% · 62 s · 1.86 | 0% · 129 s · 1.53 | 100% · 187 s · 0.75 |
| 30 | Nug | deep | 7150 | 0% · 75 s · 2.06 | 0% · 144 s · 1.51 | 100% · 257 s · 0.42 |
| 31 | Bokrug | deep | 7600 | 0% · 74 s · 2.23 | 0% · 154 s · 1.47 | 100% · 237 s · 0.40 |
| 32 | The Great Ones | deep | 7700 | 0% · 69 s · 2.44 | 0% · 153 s · 1.46 | 100% · 236 s · 0.37 |
| 33 | Rhan-Tegoth | deep | 6400 | 0% · 36 s · 2.98 | 0% · 106 s · 1.85 | 100% · 240 s · 0.53 |
| 34 | Ghatanothoa | deep | 9800 | 0% · 117 s · 2.05 | 0% · 197 s · 1.49 | 100% · 277 s · 0.56 |
| 35 | Hastur | deep | 8200 | 0% · 112 s · 1.60 | 0% · 172 s · 1.39 | 100% · 247 s · 0.44 |
| 36 | Zkauba the Wizard | last | 7700 | 0% · 88 s · 2.30 | 0% · 199 s · 1.65 | 100% · 313 s · 0.55 |
| 37 | The Thing Beyond Erich Zann's Window | last | 7450 | 0% · 86 s · 2.21 | 0% · 171 s · 1.60 | 83% · 316 s · 0.76 |
| 38 | The Daemon Pipers | last | 6400 | 0% · 72 s · 1.66 | 0% · 132 s · 1.67 | 0% · 198 s · 1.22 |
| 39 | The Other Gods | last | 7500 | 0% · 60 s · 2.26 | 0% · 117 s · 1.93 | 92% · 284 s · 0.63 |
| 40 | Nyarlathotep | last | 6000 | 0% · 21 s · 4.84 | 0% · 192 s · 1.81 | 75% · 303 s · 0.75 |
| 41 | The Ancient Ones | last | 9450 | 0% · 69 s · 3.03 | 0% · 196 s · 1.58 | 100% · 325 s · 0.59 |
| 42 | Yog-Sothoth | last | 5250 | 0% · 102 s · 2.07 | 0% · 205 s · 1.61 | 92% · 295 s · 0.62 |
| 43 | 'Umr at-Tawil | last | 10150 | 0% · 90 s · 2.63 | 0% · 153 s · 1.88 | 25% · 288 s · 1.23 |
| 44 | Shub-Niggurath | last | 10500 | 0% · 99 s · 2.50 | 0% · 158 s · 1.99 | 75% · 302 s · 0.82 |
| 45 | Azathoth | last | 13350 | 0% · 147 s · 2.02 | 0% · 240 s · 1.68 | 83% · 472 s · 0.74 |
| 46 | Elder Shoggoth | middle | 6000 | 0% · 47 s · 2.78 | 0% · 93 s · 1.96 | 100% · 192 s · 0.36 |
| 47 | Polyp Swarm | middle | 5150 | 0% · 58 s · 2.10 | 0% · 122 s · 1.43 | 58% · 177 s · 0.78 |

## NG+7, with everything bought

| # | Boss | Band | Health | Masher | Learner | Adept |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Dr. Muñoz | first | 1100 | 0% · 29 s · 2.72 | 8% · 104 s · 1.30 | 100% · 138 s · 0.46 |
| 2 | Charles le Sorcier | first | 1800 | 0% · 45 s · 3.01 | 25% · 138 s · 1.39 | 100% · 139 s · 0.59 |
| 3 | The Outsider | first | 1950 | 0% · 41 s · 2.22 | 33% · 116 s · 1.13 | 100% · 138 s · 0.32 |
| 4 | Ephraim Waite | first | 2950 | 0% · 65 s · 1.78 | 0% · 125 s · 1.54 | 8% · 203 s · 1.14 |
| 5 | The Colour Out of Space | first | 1300 | 0% · 70 s · 2.29 | 42% · 121 s · 1.08 | 100% · 131 s · 0.59 |
| 6 | The Hound | first | 1970 | 0% · 27 s · 2.26 | 25% · 99 s · 1.25 | 100% · 151 s · 0.40 |
| 7 | Keziah Mason and Brown Jenkin | first | 2430 | 0% · 34 s · 2.25 | 25% · 107 s · 1.20 | 92% · 160 s · 0.29 |
| 8 | The Unnamable | first | 3750 | 0% · 29 s · 3.73 | 17% · 166 s · 1.30 | 100% · 162 s · 0.49 |
| 9 | The Black Man | first | 3600 | 0% · 42 s · 2.55 | 8% · 173 s · 1.17 | 92% · 156 s · 0.44 |
| 10 | The Haunter of the Dark | first | 3900 | 0% · 25 s · 3.41 | 0% · 133 s · 1.49 | 100% · 235 s · 0.41 |
| 11 | The Gorgon of Medusa's Coil | first | 3350 | 0% · 33 s · 2.21 | 25% · 146 s · 1.03 | 100% · 151 s · 0.29 |
| 12 | The Terrible Old Man | first | 2900 | 0% · 45 s · 1.81 | 8% · 128 s · 1.91 | 83% · 145 s · 0.65 |
| 13 | Simon Orne | middle | 3100 | 0% · 36 s · 2.31 | 0% · 95 s · 1.87 | 100% · 171 s · 0.52 |
| 14 | Edward Hutchinson | middle | 4300 | 0% · 26 s · 4.11 | 0% · 139 s · 1.38 | 92% · 183 s · 0.64 |
| 15 | Lilith | middle | 3000 | 0% · 39 s · 2.01 | 0% · 90 s · 1.64 | 100% · 185 s · 0.42 |
| 16 | The Shunned House Entity | middle | 5050 | 0% · 45 s · 2.48 | 8% · 167 s · 1.30 | 100% · 169 s · 0.75 |
| 17 | Joseph Curwen | middle | 7250 | 0% · 55 s · 2.70 | 0% · 187 s · 1.57 | 83% · 246 s · 0.62 |
| 18 | Wilbur Whateley | middle | 3150 | 0% · 39 s · 2.61 | 25% · 175 s · 1.21 | 83% · 182 s · 0.60 |
| 19 | The Dunwich Horror | middle | 5700 | 0% · 52 s · 2.59 | 0% · 104 s · 1.91 | 100% · 194 s · 0.46 |
| 20 | The Whisperer in Akeley's Chair | middle | 5600 | 0% · 73 s · 1.75 | 8% · 223 s · 1.45 | 75% · 211 s · 0.65 |
| 21 | The Horror at Martin's Beach | middle | 7250 | 0% · 79 s · 2.46 | 0% · 187 s · 1.46 | 100% · 274 s · 0.43 |
| 22 | Father Dagon and Mother Hydra | middle | 4700 | 0% · 94 s · 1.68 | 0% · 106 s · 1.68 | 75% · 317 s · 0.78 |
| 23 | Hypnos | middle | 6050 | 0% · 95 s · 1.64 | 0% · 150 s · 1.36 | 100% · 196 s · 0.48 |
| 24 | The Colossus Beneath the Pyramids | middle | 5900 | 0% · 59 s · 2.28 | 0% · 104 s · 1.76 | 100% · 180 s · 0.38 |
| 25 | High Priest Not to Be Described | middle | 6600 | 0% · 74 s · 1.90 | 0% · 139 s · 1.36 | 83% · 202 s · 0.45 |
| 26 | Cthulhu | deep | 6950 | 0% · 99 s · 2.36 | 0% · 167 s · 2.26 | 83% · 252 s · 0.75 |
| 27 | Yig | deep | 6350 | 0% · 50 s · 2.56 | 0% · 117 s · 1.74 | 100% · 219 s · 0.61 |
| 28 | Yeb | deep | 7400 | 0% · 62 s · 2.45 | 0% · 171 s · 1.37 | 100% · 218 s · 0.43 |
| 29 | Tsathoggua | deep | 5450 | 0% · 62 s · 1.76 | 0% · 133 s · 1.38 | 92% · 176 s · 0.72 |
| 30 | Nug | deep | 7150 | 0% · 74 s · 1.99 | 0% · 163 s · 1.38 | 100% · 252 s · 0.48 |
| 31 | Bokrug | deep | 7600 | 0% · 75 s · 2.11 | 0% · 157 s · 1.39 | 100% · 226 s · 0.36 |
| 32 | The Great Ones | deep | 7700 | 0% · 69 s · 2.28 | 0% · 144 s · 1.47 | 100% · 222 s · 0.34 |
| 33 | Rhan-Tegoth | deep | 6400 | 0% · 35 s · 2.84 | 0% · 113 s · 1.72 | 100% · 228 s · 0.53 |
| 34 | Ghatanothoa | deep | 9800 | 0% · 118 s · 1.96 | 0% · 207 s · 1.34 | 100% · 261 s · 0.42 |
| 35 | Hastur | deep | 8200 | 0% · 109 s · 1.48 | 0% · 173 s · 1.36 | 92% · 238 s · 0.36 |
| 36 | Zkauba the Wizard | last | 7700 | 0% · 92 s · 2.09 | 0% · 202 s · 1.53 | 100% · 264 s · 0.37 |
| 37 | The Thing Beyond Erich Zann's Window | last | 7450 | 0% · 97 s · 1.91 | 0% · 180 s · 1.41 | 92% · 270 s · 0.60 |
| 38 | The Daemon Pipers | last | 6400 | 0% · 86 s · 1.61 | 0% · 147 s · 1.36 | 42% · 268 s · 0.97 |
| 39 | The Other Gods | last | 7500 | 0% · 80 s · 1.81 | 0% · 144 s · 1.51 | 92% · 259 s · 0.59 |
| 40 | Nyarlathotep | last | 6000 | 0% · 27 s · 4.43 | 0% · 241 s · 1.41 | 83% · 249 s · 0.66 |
| 41 | The Ancient Ones | last | 9450 | 0% · 82 s · 2.35 | 0% · 212 s · 1.34 | 100% · 286 s · 0.56 |
| 42 | Yog-Sothoth | last | 5250 | 0% · 115 s · 1.78 | 0% · 214 s · 1.47 | 100% · 235 s · 0.41 |
| 43 | 'Umr at-Tawil | last | 10150 | 0% · 99 s · 2.37 | 17% · 280 s · 1.50 | 67% · 255 s · 0.65 |
| 44 | Shub-Niggurath | last | 10500 | 0% · 104 s · 2.20 | 0% · 193 s · 1.47 | 92% · 273 s · 0.73 |
| 45 | Azathoth | last | 13350 | 0% · 160 s · 1.73 | 0% · 268 s · 1.41 | 100% · 431 s · 0.66 |
| 46 | Elder Shoggoth | middle | 6000 | 0% · 48 s · 2.60 | 0% · 112 s · 1.58 | 100% · 181 s · 0.36 |
| 47 | Polyp Swarm | middle | 5150 | 0% · 66 s · 1.77 | 0% · 127 s · 1.43 | 25% · 175 s · 0.75 |
