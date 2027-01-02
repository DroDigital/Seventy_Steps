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
| 1 | Dr. Muñoz | first | 1100 | 0% · 37 s · 1.47 | 83% · 78 s · 0.77 | 100% · 107 s · 0.31 |
| 2 | Charles le Sorcier | first | 1800 | 0% · 71 s · 1.34 | 100% · 108 s · 0.60 | 100% · 103 s · 0.29 |
| 3 | The Outsider | first | 2050 | 0% · 48 s · 1.38 | 83% · 85 s · 0.78 | 100% · 106 s · 0.14 |
| 4 | Ephraim Waite | first | 3250 | 8% · 92 s · 1.15 | 83% · 132 s · 0.85 | 100% · 145 s · 0.55 |
| 5 | The Colour Out of Space | first | 1050 | 0% · 76 s · 1.40 | 100% · 107 s · 0.70 | 100% · 112 s · 0.39 |
| 6 | The Hound | first | 1970 | 8% · 36 s · 1.38 | 67% · 67 s · 0.89 | 100% · 112 s · 0.24 |
| 7 | Keziah Mason and Brown Jenkin | first | 2430 | 8% · 45 s · 1.60 | 92% · 91 s · 0.68 | 100% · 112 s · 0.21 |
| 8 | The Unnamable | first | 3750 | 0% · 50 s · 1.67 | 100% · 104 s · 0.52 | 100% · 105 s · 0.13 |
| 9 | The Black Man | first | 3600 | 17% · 82 s · 1.27 | 67% · 118 s · 0.71 | 100% · 133 s · 0.19 |
| 10 | The Haunter of the Dark | first | 3900 | 0% · 53 s · 1.63 | 67% · 96 s · 0.75 | 100% · 86 s · 0.18 |
| 11 | The Gorgon of Medusa's Coil | first | 4525 | 0% · 35 s · 1.53 | 75% · 96 s · 0.79 | 100% · 115 s · 0.19 |
| 12 | The Terrible Old Man | first | 2900 | 0% · 47 s · 1.15 | 92% · 84 s · 0.68 | 100% · 113 s · 0.33 |
| 13 | Simon Orne | middle | 3100 | 0% · 40 s · 1.44 | 67% · 93 s · 0.85 | 100% · 121 s · 0.36 |
| 14 | Edward Hutchinson | middle | 4300 | 0% · 30 s · 2.77 | 75% · 125 s · 0.88 | 92% · 127 s · 0.43 |
| 15 | Lilith | middle | 3400 | 8% · 61 s · 1.26 | 17% · 120 s · 1.27 | 92% · 151 s · 0.45 |
| 16 | The Shunned House Entity | middle | 5050 | 0% · 54 s · 1.50 | 75% · 146 s · 0.83 | 100% · 145 s · 0.54 |
| 17 | Joseph Curwen | middle | 7250 | 0% · 76 s · 1.71 | 83% · 187 s · 0.75 | 100% · 167 s · 0.32 |
| 18 | Wilbur Whateley | middle | 3400 | 0% · 59 s · 1.67 | 50% · 141 s · 1.02 | 92% · 164 s · 0.41 |
| 19 | The Dunwich Horror | middle | 5925 | 25% · 91 s · 1.31 | 8% · 158 s · 1.35 | 100% · 152 s · 0.35 |
| 20 | The Whisperer in Akeley's Chair | middle | 5600 | 0% · 80 s · 1.17 | 50% · 122 s · 0.78 | 100% · 130 s · 0.18 |
| 21 | The Horror at Martin's Beach | middle | 7250 | 8% · 179 s · 1.21 | 58% · 211 s · 0.92 | 92% · 198 s · 0.25 |
| 22 | Father Dagon and Mother Hydra | middle | 4700 | 33% · 100 s · 1.10 | 33% · 170 s · 1.08 | 92% · 215 s · 0.46 |
| 23 | Hypnos | middle | 6050 | 0% · 95 s · 1.30 | 17% · 163 s · 1.05 | 100% · 173 s · 0.31 |
| 24 | The Colossus Beneath the Pyramids | middle | 4725 | 0% · 62 s · 1.74 | 42% · 140 s · 1.05 | 100% · 145 s · 0.22 |
| 25 | High Priest Not to Be Described | middle | 8250 | 0% · 87 s · 1.36 | 17% · 139 s · 1.05 | 100% · 151 s · 0.24 |
| 26 | Cthulhu | deep | 6950 | 17% · 131 s · 1.56 | 0% · 172 s · 1.91 | 100% · 218 s · 0.50 |
| 27 | Yig | deep | 6725 | 0% · 59 s · 1.73 | 17% · 150 s · 1.18 | 100% · 176 s · 0.48 |
| 28 | Yeb | deep | 7400 | 0% · 73 s · 1.55 | 75% · 167 s · 0.89 | 100% · 167 s · 0.31 |
| 29 | Tsathoggua | deep | 5450 | 8% · 90 s · 1.16 | 42% · 160 s · 1.01 | 100% · 148 s · 0.57 |
| 30 | Nug | deep | 7150 | 0% · 83 s · 1.36 | 58% · 154 s · 0.92 | 100% · 164 s · 0.23 |
| 31 | Bokrug | deep | 6450 | 0% · 85 s · 1.42 | 42% · 163 s · 0.97 | 100% · 178 s · 0.27 |
| 32 | The Great Ones | deep | 7700 | 0% · 77 s · 1.50 | 58% · 154 s · 0.93 | 100% · 164 s · 0.24 |
| 33 | Rhan-Tegoth | deep | 6400 | 0% · 47 s · 1.70 | 42% · 145 s · 1.05 | 100% · 177 s · 0.29 |
| 34 | Ghatanothoa | deep | 7850 | 8% · 195 s · 1.35 | 58% · 222 s · 0.94 | 100% · 203 s · 0.26 |
| 35 | Hastur | deep | 8200 | 0% · 117 s · 1.30 | 17% · 193 s · 1.09 | 100% · 178 s · 0.29 |
| 36 | Zkauba the Wizard | last | 6475 | 0% · 108 s · 1.43 | 25% · 223 s · 1.06 | 100% · 209 s · 0.24 |
| 37 | The Thing Beyond Erich Zann's Window | last | 5950 | 0% · 103 s · 1.50 | 8% · 249 s · 1.12 | 100% · 219 s · 0.44 |
| 38 | The Daemon Pipers | last | 6400 | 0% · 80 s · 1.26 | 8% · 169 s · 1.16 | 92% · 232 s · 0.68 |
| 39 | The Other Gods | last | 6150 | 0% · 87 s · 1.43 | 0% · 142 s · 1.30 | 100% · 205 s · 0.32 |
| 40 | Nyarlathotep | last | 6000 | 0% · 30 s · 3.32 | 25% · 267 s · 1.05 | 100% · 202 s · 0.29 |
| 41 | The Ancient Ones | last | 9450 | 0% · 91 s · 1.71 | 42% · 223 s · 0.97 | 100% · 215 s · 0.31 |
| 42 | Yog-Sothoth | last | 5250 | 0% · 129 s · 1.46 | 25% · 236 s · 1.16 | 100% · 214 s · 0.34 |
| 43 | 'Umr at-Tawil | last | 10150 | 0% · 76 s · 1.91 | 75% · 228 s · 0.82 | 100% · 212 s · 0.23 |
| 44 | Shub-Niggurath | last | 10500 | 0% · 118 s · 1.57 | 0% · 198 s · 1.20 | 100% · 232 s · 0.54 |
| 45 | Azathoth | last | 13350 | 0% · 166 s · 1.39 | 0% · 265 s · 1.13 | 100% · 334 s · 0.40 |
| 46 | Elder Shoggoth | middle | 5200 | 0% · 60 s · 1.83 | 33% · 147 s · 1.07 | 100% · 160 s · 0.22 |
| 47 | Polyp Swarm | middle | 4350 | 17% · 90 s · 1.26 | 58% · 130 s · 0.91 | 67% · 135 s · 0.45 |

## NG+7, with the same

| # | Boss | Band | Health | Masher | Learner | Adept |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Dr. Muñoz | first | 1100 | 0% · 29 s · 2.47 | 0% · 75 s · 1.43 | 100% · 135 s · 0.54 |
| 2 | Charles le Sorcier | first | 1800 | 0% · 48 s · 2.35 | 83% · 129 s · 0.89 | 100% · 136 s · 0.50 |
| 3 | The Outsider | first | 2050 | 0% · 37 s · 2.18 | 17% · 104 s · 1.25 | 92% · 129 s · 0.30 |
| 4 | Ephraim Waite | first | 3250 | 0% · 64 s · 1.70 | 0% · 114 s · 1.39 | 50% · 183 s · 1.00 |
| 5 | The Colour Out of Space | first | 1050 | 0% · 69 s · 1.95 | 58% · 121 s · 1.03 | 100% · 125 s · 0.55 |
| 6 | The Hound | first | 1970 | 0% · 25 s · 2.24 | 0% · 59 s · 1.31 | 92% · 141 s · 0.45 |
| 7 | Keziah Mason and Brown Jenkin | first | 2430 | 0% · 33 s · 2.05 | 58% · 86 s · 0.92 | 92% · 124 s · 0.24 |
| 8 | The Unnamable | first | 3750 | 0% · 40 s · 2.61 | 58% · 142 s · 0.93 | 100% · 138 s · 0.26 |
| 9 | The Black Man | first | 3600 | 0% · 49 s · 2.15 | 17% · 151 s · 1.06 | 92% · 156 s · 0.31 |
| 10 | The Haunter of the Dark | first | 3900 | 0% · 38 s · 2.32 | 67% · 121 s · 0.95 | 92% · 108 s · 0.25 |
| 11 | The Gorgon of Medusa's Coil | first | 4525 | 0% · 27 s · 1.81 | 0% · 64 s · 1.40 | 92% · 142 s · 0.33 |
| 12 | The Terrible Old Man | first | 2900 | 0% · 43 s · 1.59 | 8% · 90 s · 2.01 | 92% · 162 s · 0.60 |
| 13 | Simon Orne | middle | 3100 | 0% · 30 s · 2.26 | 17% · 114 s · 1.66 | 83% · 149 s · 0.44 |
| 14 | Edward Hutchinson | middle | 4300 | 0% · 25 s · 4.10 | 8% · 172 s · 1.40 | 92% · 160 s · 0.56 |
| 15 | Lilith | middle | 3400 | 0% · 36 s · 2.08 | 8% · 153 s · 1.97 | 83% · 206 s · 0.59 |
| 16 | The Shunned House Entity | middle | 5050 | 0% · 49 s · 2.22 | 8% · 175 s · 1.32 | 100% · 171 s · 0.71 |
| 17 | Joseph Curwen | middle | 7250 | 0% · 58 s · 2.21 | 17% · 237 s · 1.22 | 100% · 210 s · 0.41 |
| 18 | Wilbur Whateley | middle | 3400 | 0% · 44 s · 2.24 | 33% · 121 s · 1.17 | 58% · 182 s · 0.83 |
| 19 | The Dunwich Horror | middle | 5925 | 0% · 49 s · 2.74 | 0% · 94 s · 2.13 | 100% · 195 s · 0.58 |
| 20 | The Whisperer in Akeley's Chair | middle | 5600 | 0% · 75 s · 1.47 | 0% · 127 s · 1.08 | 92% · 186 s · 0.43 |
| 21 | The Horror at Martin's Beach | middle | 7250 | 0% · 70 s · 1.72 | 8% · 278 s · 1.28 | 100% · 271 s · 0.33 |
| 22 | Father Dagon and Mother Hydra | middle | 4700 | 0% · 91 s · 1.67 | 0% · 103 s · 1.54 | 75% · 257 s · 0.67 |
| 23 | Hypnos | middle | 6050 | 0% · 96 s · 1.70 | 0% · 157 s · 1.38 | 58% · 211 s · 0.69 |
| 24 | The Colossus Beneath the Pyramids | middle | 4725 | 0% · 49 s · 2.62 | 0% · 96 s · 1.75 | 100% · 180 s · 0.35 |
| 25 | High Priest Not to Be Described | middle | 8250 | 0% · 63 s · 2.03 | 0% · 127 s · 1.43 | 92% · 210 s · 0.49 |
| 26 | Cthulhu | deep | 6950 | 0% · 108 s · 2.31 | 0% · 155 s · 2.29 | 92% · 276 s · 0.76 |
| 27 | Yig | deep | 6725 | 0% · 46 s · 2.51 | 0% · 118 s · 1.62 | 100% · 219 s · 0.67 |
| 28 | Yeb | deep | 7400 | 0% · 58 s · 2.36 | 0% · 153 s · 1.39 | 100% · 203 s · 0.40 |
| 29 | Tsathoggua | deep | 5450 | 0% · 68 s · 1.54 | 0% · 142 s · 1.31 | 92% · 189 s · 0.80 |
| 30 | Nug | deep | 7150 | 0% · 72 s · 1.87 | 0% · 142 s · 1.35 | 100% · 225 s · 0.43 |
| 31 | Bokrug | deep | 6450 | 0% · 70 s · 2.03 | 0% · 132 s · 1.48 | 100% · 232 s · 0.39 |
| 32 | The Great Ones | deep | 7700 | 0% · 68 s · 2.11 | 0% · 140 s · 1.40 | 100% · 208 s · 0.35 |
| 33 | Rhan-Tegoth | deep | 6400 | 0% · 26 s · 3.05 | 8% · 186 s · 1.99 | 100% · 233 s · 0.51 |
| 34 | Ghatanothoa | deep | 7850 | 0% · 102 s · 2.03 | 0% · 182 s · 1.49 | 100% · 268 s · 0.51 |
| 35 | Hastur | deep | 8200 | 0% · 102 s · 1.59 | 0% · 174 s · 1.39 | 100% · 234 s · 0.32 |
| 36 | Zkauba the Wizard | last | 6475 | 0% · 89 s · 1.99 | 0% · 198 s · 1.48 | 100% · 273 s · 0.33 |
| 37 | The Thing Beyond Erich Zann's Window | last | 5950 | 0% · 85 s · 2.23 | 0% · 181 s · 1.48 | 92% · 303 s · 0.70 |
| 38 | The Daemon Pipers | last | 6400 | 0% · 69 s · 1.52 | 0% · 121 s · 1.49 | 17% · 302 s · 1.00 |
| 39 | The Other Gods | last | 6150 | 0% · 63 s · 1.98 | 0% · 116 s · 1.80 | 75% · 277 s · 0.67 |
| 40 | Nyarlathotep | last | 6000 | 0% · 22 s · 4.23 | 0% · 197 s · 1.58 | 100% · 278 s · 0.56 |
| 41 | The Ancient Ones | last | 9450 | 0% · 78 s · 2.33 | 0% · 199 s · 1.40 | 100% · 284 s · 0.48 |
| 42 | Yog-Sothoth | last | 5250 | 0% · 100 s · 2.05 | 0% · 209 s · 1.57 | 100% · 275 s · 0.51 |
| 43 | 'Umr at-Tawil | last | 10150 | 0% · 74 s · 2.40 | 8% · 238 s · 1.45 | 75% · 269 s · 0.67 |
| 44 | Shub-Niggurath | last | 10500 | 0% · 99 s · 2.24 | 0% · 161 s · 1.83 | 83% · 288 s · 0.82 |
| 45 | Azathoth | last | 13350 | 0% · 149 s · 1.83 | 0% · 241 s · 1.55 | 67% · 434 s · 0.72 |
| 46 | Elder Shoggoth | middle | 5200 | 0% · 48 s · 2.91 | 0% · 109 s · 1.71 | 100% · 203 s · 0.40 |
| 47 | Polyp Swarm | middle | 4350 | 0% · 70 s · 1.88 | 0% · 118 s · 1.48 | 42% · 163 s · 0.74 |

## NG+7, with everything bought

| # | Boss | Band | Health | Masher | Learner | Adept |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Dr. Muñoz | first | 1100 | 0% · 29 s · 2.48 | 42% · 106 s · 1.10 | 100% · 133 s · 0.56 |
| 2 | Charles le Sorcier | first | 1800 | 0% · 49 s · 2.27 | 67% · 115 s · 0.89 | 100% · 124 s · 0.45 |
| 3 | The Outsider | first | 2050 | 0% · 37 s · 2.18 | 25% · 106 s · 1.21 | 92% · 127 s · 0.26 |
| 4 | Ephraim Waite | first | 3250 | 0% · 63 s · 1.77 | 0% · 123 s · 1.41 | 33% · 180 s · 1.11 |
| 5 | The Colour Out of Space | first | 1050 | 0% · 69 s · 1.91 | 42% · 118 s · 1.06 | 100% · 125 s · 0.56 |
| 6 | The Hound | first | 1970 | 0% · 25 s · 2.24 | 25% · 81 s · 1.33 | 100% · 135 s · 0.39 |
| 7 | Keziah Mason and Brown Jenkin | first | 2430 | 0% · 33 s · 2.06 | 50% · 105 s · 1.01 | 92% · 137 s · 0.36 |
| 8 | The Unnamable | first | 3750 | 0% · 41 s · 2.54 | 33% · 133 s · 1.00 | 100% · 134 s · 0.43 |
| 9 | The Black Man | first | 3600 | 0% · 45 s · 2.26 | 33% · 149 s · 0.98 | 83% · 165 s · 0.37 |
| 10 | The Haunter of the Dark | first | 3900 | 0% · 39 s · 2.57 | 25% · 116 s · 1.22 | 92% · 108 s · 0.35 |
| 11 | The Gorgon of Medusa's Coil | first | 4525 | 0% · 30 s · 1.93 | 33% · 113 s · 1.12 | 100% · 132 s · 0.19 |
| 12 | The Terrible Old Man | first | 2900 | 0% · 43 s · 1.62 | 17% · 119 s · 1.72 | 100% · 137 s · 0.50 |
| 13 | Simon Orne | middle | 3100 | 0% · 30 s · 2.24 | 33% · 120 s · 1.32 | 92% · 156 s · 0.43 |
| 14 | Edward Hutchinson | middle | 4300 | 0% · 25 s · 4.02 | 8% · 150 s · 1.34 | 92% · 148 s · 0.54 |
| 15 | Lilith | middle | 3400 | 0% · 34 s · 2.01 | 0% · 51 s · 2.17 | 67% · 191 s · 0.57 |
| 16 | The Shunned House Entity | middle | 5050 | 0% · 48 s · 2.26 | 17% · 170 s · 1.23 | 100% · 163 s · 0.74 |
| 17 | Joseph Curwen | middle | 7250 | 0% · 56 s · 2.41 | 25% · 251 s · 1.25 | 92% · 221 s · 0.48 |
| 18 | Wilbur Whateley | middle | 3400 | 0% · 47 s · 2.31 | 25% · 137 s · 1.26 | 92% · 206 s · 0.50 |
| 19 | The Dunwich Horror | middle | 5925 | 0% · 48 s · 2.68 | 0% · 96 s · 2.03 | 100% · 196 s · 0.55 |
| 20 | The Whisperer in Akeley's Chair | middle | 5600 | 0% · 72 s · 1.48 | 0% · 117 s · 1.19 | 83% · 170 s · 0.46 |
| 21 | The Horror at Martin's Beach | middle | 7250 | 0% · 72 s · 1.70 | 0% · 143 s · 1.31 | 100% · 261 s · 0.39 |
| 22 | Father Dagon and Mother Hydra | middle | 4700 | 0% · 95 s · 1.64 | 0% · 112 s · 1.58 | 33% · 250 s · 0.82 |
| 23 | Hypnos | middle | 6050 | 0% · 93 s · 1.56 | 0% · 156 s · 1.29 | 83% · 219 s · 0.60 |
| 24 | The Colossus Beneath the Pyramids | middle | 4725 | 0% · 50 s · 2.40 | 8% · 159 s · 1.70 | 100% · 165 s · 0.36 |
| 25 | High Priest Not to Be Described | middle | 8250 | 0% · 70 s · 1.75 | 0% · 137 s · 1.35 | 92% · 188 s · 0.43 |
| 26 | Cthulhu | deep | 6950 | 0% · 102 s · 2.15 | 0% · 161 s · 2.19 | 100% · 255 s · 0.66 |
| 27 | Yig | deep | 6725 | 0% · 46 s · 2.47 | 0% · 120 s · 1.64 | 100% · 213 s · 0.60 |
| 28 | Yeb | deep | 7400 | 0% · 57 s · 2.32 | 0% · 153 s · 1.36 | 100% · 193 s · 0.39 |
| 29 | Tsathoggua | deep | 5450 | 0% · 66 s · 1.56 | 0% · 129 s · 1.40 | 100% · 176 s · 0.73 |
| 30 | Nug | deep | 7150 | 0% · 70 s · 1.87 | 0% · 162 s · 1.23 | 100% · 203 s · 0.36 |
| 31 | Bokrug | deep | 6450 | 0% · 68 s · 1.98 | 0% · 143 s · 1.38 | 100% · 214 s · 0.31 |
| 32 | The Great Ones | deep | 7700 | 0% · 65 s · 2.12 | 0% · 132 s · 1.39 | 100% · 201 s · 0.36 |
| 33 | Rhan-Tegoth | deep | 6400 | 0% · 28 s · 2.85 | 0% · 106 s · 1.73 | 100% · 226 s · 0.41 |
| 34 | Ghatanothoa | deep | 7850 | 0% · 111 s · 1.88 | 0% · 201 s · 1.34 | 100% · 246 s · 0.50 |
| 35 | Hastur | deep | 8200 | 0% · 110 s · 1.54 | 0% · 162 s · 1.38 | 100% · 224 s · 0.42 |
| 36 | Zkauba the Wizard | last | 6475 | 0% · 93 s · 1.84 | 0% · 201 s · 1.35 | 100% · 256 s · 0.34 |
| 37 | The Thing Beyond Erich Zann's Window | last | 5950 | 0% · 92 s · 1.90 | 0% · 184 s · 1.38 | 92% · 261 s · 0.55 |
| 38 | The Daemon Pipers | last | 6400 | 0% · 77 s · 1.54 | 0% · 127 s · 1.29 | 67% · 244 s · 0.80 |
| 39 | The Other Gods | last | 6150 | 0% · 73 s · 1.86 | 0% · 141 s · 1.49 | 92% · 256 s · 0.46 |
| 40 | Nyarlathotep | last | 6000 | 0% · 25 s · 4.09 | 0% · 222 s · 1.34 | 92% · 255 s · 0.62 |
| 41 | The Ancient Ones | last | 9450 | 0% · 78 s · 2.20 | 8% · 280 s · 1.20 | 100% · 255 s · 0.48 |
| 42 | Yog-Sothoth | last | 5250 | 0% · 101 s · 1.98 | 0% · 213 s · 1.42 | 100% · 223 s · 0.44 |
| 43 | 'Umr at-Tawil | last | 10150 | 0% · 84 s · 2.14 | 25% · 274 s · 1.30 | 67% · 253 s · 0.75 |
| 44 | Shub-Niggurath | last | 10500 | 0% · 103 s · 2.04 | 0% · 189 s · 1.40 | 100% · 252 s · 0.70 |
| 45 | Azathoth | last | 13350 | 0% · 157 s · 1.67 | 0% · 263 s · 1.37 | 92% · 410 s · 0.67 |
| 46 | Elder Shoggoth | middle | 5200 | 0% · 48 s · 2.82 | 0% · 103 s · 1.72 | 100% · 194 s · 0.35 |
| 47 | Polyp Swarm | middle | 4350 | 0% · 73 s · 1.83 | 0% · 121 s · 1.34 | 67% · 169 s · 0.70 |
