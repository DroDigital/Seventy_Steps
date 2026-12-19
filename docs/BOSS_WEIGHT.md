# The weight of the great bodies, and how they are heard

The author's order of 2026-12-19: a large boss must carry a real sense of weight and impact. The finished bosses are reviewed for
blows that move too quickly for their size. Each boss and each new creature gets its own sound, true to its tale and in time with
its movements and its look. Free recorded sounds may be used, and so may the author's ElevenLabs connection. This file holds the
review's measure, what it found, what is mended, and the plan for the rest and for the sound.

## The measure (`node tools/creatures/weight.mjs`)

A body k times larger moves naturally at √k times the speed and takes √k times as long. This is dynamic similarity: a film of a
miniature is slowed by the same rule, so that its waves and falls look full-sized. Each blow is measured as the game plays it: its
clip retimed to its move's frames, the creature spawned as the game spawns it. Two figures come out of each blow:

- **Delivery**: the median bone's fastest speed, from 20 frames before the blow lands to its end, divided by √(gH). This is the
  speed of the body's mass, not of a whip's tip.
- **Windup**: the seconds to its hit window, divided by √(H / 1.8). This is the time a man of the investigator's height would take.
  A link that follows another is not judged by its windup, since its windup belongs to the link before.

The blows of bodies up to 2.4 m set the measure: 181 blows, with an upper quartile of 1.87 for delivery and a lower quartile of
0.36 s for windup. A body of 3 m or more that is faster than the first, or shorter than the second, is named.

## What it found (2026-12-19)

Of the 57 blows of bodies of 3 m or more, 44 were quicker than a man's for their size, across 11 bodies. In 42 of the 57 they
still are; Tsathoggua is mended.

| Body | H | What is too quick |
|---|---|---|
| Father Dagon | 11 m | the arms' slam ×3.4, the monolith ×5.7, the breach ×5.1, the wade ×1.7: his whole mass drops about 3 m in 3 frames; every windup short (×0.60 to 0.93) |
| Mother Hydra | 10.5 m | the clasp ×4.9, the hop ×4.7, the paws ×3.8, the depths ×4.5; windups ×0.72 to 0.88 |
| The Colossus of the Pyramids | 14 m | the hammer ×2.9; five of six windups short (×0.68 to 0.82: 0.7 s for a 14 m body) |
| The Dunwich Horror | 9 m | four windups short (×0.62 to 0.82: the rush in 0.5 s) |
| The Horror at Martin's Beach | 5.1 m | the sweep ×2.5, the spray ×3.4, the undertow ×3.3 |
| The shoggoth's great form | 6.3 m | the crush ×1.7, the maw's burst ×1.4 |
| The Yithian (a greater creature) | 3.2 m | the clamp ×3.3, the nips ×1.7 and ×2.0 |
| The great Flying Polyp | 5.8 m | windups short (×0.56 to 1.0) |
| Yig | 4.5 m | the strike ×1.2, the fangs ×1.05: **kept**, since a serpent's strike is among the quickest motions in nature (a rattlesnake's accelerates at many times gravity) |
| The Colour out of Space | 3.5 m | its flare ×1.17: **exempt**, a light with no mass |
| Tsathoggua | 3.6 m | **mended**: the belly's flop fell in 4 frames, the slumber's fall in 5 (×1.7 and ×3.1); now 16 and 28, a body let go from that height (×0.96 and ×1.21, both under the measure) |

## The rules the weight phase will hold

1. **A mass falls no faster than it would be let go.** A body that drops d metres takes at least √(2d/g) seconds, less by at most a
   third when it drives itself down. Its hit frame is kept, and the fall is begun earlier, as Tsathoggua's are.
2. **A blow's delivery stays within 1.3 times a man's upper quartile** (about 2.4, by v / √(gH)). A serpent's strike and a whip's or
   tentacle's tip are exempt, each named.
3. **A windup is at least a man's lower quartile for its size**: 0.36 s × √(H / 1.8), so 0.85 s for a 10 m body. This changes a
   move's frames, so it is the one place the weight touches the fight's numbers. The look comes first (§8). The fight is then
   brought back by its own numbers, or in the rebalance (docs/REBALANCE.md), where a slow, heavy tell pairs with a delayed and
   heavier landing.
4. **Weight is also heard and seen**: a landing's shake, its dust and its sound (below), and a recovery long enough to read the
   mass coming to rest.
5. Once the bodies above are mended, `tests/bossWeight.test.ts` holds every model of 3 m or more to rules 1 to 3, naming its
   exceptions.

## How they are heard (the plan)

What is heard today: each creature's voice (its call, its alert, its hurt and its death, `data/creatureSounds.ts`); a blow's sound
at its first frame and its tell as it begins; footfalls at its clips' contacts, deeper and louder by its heft
(`data/creatureSteps.ts`); and the boss's music. What is not heard: the body's own motion. That means the mass landing in a slam,
a flop or a breach; the parts moving (wings, coils, jaws, tentacles, a rattle, a throat swelling); and a great body breathing.

- **The machinery.** A clip marks its sounds as it marks its contacts, with `snd_<name>` markers set by the creature's module where
  its motion makes them (the wings' downstroke, the jaw shutting, the belly landing). A sound that lasts as long as a motion is a
  loop driven by that motion (a coil's slither by its ground speed and its bones' turning; a great body's breath by its idle). The
  data goes in `data/creatureFoley.ts`: each body's markers and loops, their recordings, level and pitch by heft, and the ground they
  strike. `render/audio/creatureFoley.ts` plays them, placed and walled, the nearest bodies only, giving way to blows and cries as
  the steps do. A landing's weight adds a sub-bass thump and a ground shake by heft and distance, and dust and debris where the
  ground gives them. `tests/creatureFoley.test.ts`: every marker has its sound, and every blow that lands a mass of a 3 m body or
  more has its impact.
- **The sources.** Free CC0 recordings (Freesound, OpenGameArt) where one fits, as the game's 377 sound files do now. For what no
  free recording gives, sound effects made with the author's ElevenLabs connection (a god's furred belly on stone, the coil of a
  serpent seven metres long on sand). Each is kept in `public/audio/sfx`, treated as the rest are, and credited in
  `public/audio/CREDITS.md` with its source and its prompt (docs/ASSETS.md gains the line).
- **True to the tale.** Each body's sheet gets a sound list read from its story and its look. Tsathoggua is slow, wet, furred and
  sleepy: slow breaths, a lazy croak, a heavy furred thud, the black ooze. Yig is the rattlesnake of the tale: the rattle as his
  warning, scales hissing on stone, leathery wingbeats. Dagon carries the sea: water pouring off him and the deep thud of his
  landings.
- **The order.** First the machinery and the great bodies above (Dagon, Hydra, the Colossus, the Dunwich Horror, the shoggoth,
  Martin's Beach, Tsathoggua and Yig), each mended for weight in the same pass, so its sound falls on its new timing. Then every
  other finished boss, and after that every new model's phase, which is not done until its body is heard.
- **Begun with the changes of phase (2026-12-19).** The author asked that every boss's change of phase have its own sounds and the
  tale's blood (docs/PHASE_CHANGES.md). Its first part of the machinery is built: a clip's `snd_<name>` markers, `data/creatureFoley.ts`
  (`CLIP_SOUNDS`: by creature, a recorded set, its gain and its range), `render/audio/creatureFoley.ts` (placed and walled, from the body),
  an act's markers heard on its own frames (`render/models/modelPlayer.ts`), and `gore_<bone>` markers for its blood
  (`render/models/modelMarks.ts`). Wilbur Whateley's change is the first heard, its five sounds made with ElevenLabs. The loops (a coil's
  slither, a body's breath), the landing's thump and shake, and every blow's own body sounds are still to come, as above.

## The full measure (2026-12-19, after Tsathoggua's mend)

| Body | H (m) | Blow | Delivery (m/s) | v/√(gH) | Windup (s) | Windup for a man (s) | Too quick |
|---|---|---|---|---|---|---|---|
| colossus_pyramids | 14.0 | colossus_paw | 4.2 | 0.361 | 0.72 | 0.26 | short ×0.71 |
| colossus_pyramids | 14.0 | colossus_grasp | 19.4 | 1.651 | 0.68 | 0.25 | short ×0.68 |
| colossus_pyramids | 14.0 | colossus_lumber | 9.1 | 0.776 | 0.83 | 0.30 | short ×0.82 |
| colossus_pyramids | 14.0 | colossus_hammer | 63.7 | 5.437 | 1.10 | 0.39 | fast ×2.90 |
| colossus_pyramids | 14.0 | colossus_jaws | 8.3 | 0.706 | 0.68 | 0.25 | short ×0.68 |
| colossus_pyramids | 14.0 | colossus_heave | 10.7 | 0.915 | 0.77 | 0.27 | short ×0.76 |
| colour_out_of_space | 3.5 | colour_bloom | 7.2 | 1.233 | 0.70 | 0.50 |  |
| colour_out_of_space | 3.5 | colour_flare (a link) | 12.8 | 2.185 | 0.58 | 0.42 | fast ×1.17 |
| dunwich_horror | 9.0 | dunwich_ropes | 0.5 | 0.050 | 0.67 | 0.30 | short ×0.82 |
| dunwich_horror | 9.0 | dunwich_tread | 3.9 | 0.416 | 0.63 | 0.28 | short ×0.78 |
| dunwich_horror | 9.0 | dunwich_tread_2 (a link) | 9.3 | 0.990 | 0.40 | 0.18 |  |
| dunwich_horror | 9.0 | dunwich_crash | 10.0 | 1.062 | 0.83 | 0.37 |  |
| dunwich_horror | 9.0 | dunwich_rush | 11.3 | 1.198 | 0.50 | 0.22 | short ×0.62 |
| dunwich_horror | 9.0 | dunwich_suck | 1.0 | 0.105 | 0.63 | 0.28 | short ×0.78 |
| father_dagon | 11.0 | dagon_arms | 65.7 | 6.325 | 0.63 | 0.26 | fast ×3.37, short ×0.71 |
| father_dagon | 11.0 | dagon_monolith | 110.6 | 10.648 | 0.72 | 0.29 | fast ×5.68, short ×0.80 |
| father_dagon | 11.0 | dagon_wake | 18.4 | 1.771 | 0.53 | 0.22 | short ×0.60 |
| father_dagon | 11.0 | dagon_wade | 32.2 | 3.104 | 0.83 | 0.34 | fast ×1.66, short ×0.93 |
| father_dagon | 11.0 | dagon_breach | 98.9 | 9.520 | 0.80 | 0.32 | fast ×5.08, short ×0.89 |
| flying_polyp_boss (not a boss) | 5.8 | polyp_wind | 7.0 | 0.921 | 0.37 | 0.20 | short ×0.56 |
| flying_polyp_boss (not a boss) | 5.8 | polyp_grip | 3.8 | 0.504 | 0.65 | 0.36 | short ×1.00 |
| flying_polyp_boss (not a boss) | 5.8 | polyp_lash | 6.6 | 0.868 | 0.62 | 0.34 | short ×0.95 |
| flying_polyp_boss (not a boss) | 5.8 | polyp_gale_burst (a link) | 10.3 | 1.355 | 0.13 | 0.07 |  |
| flying_polyp_boss (not a boss) | 5.8 | polyp_burst | 3.3 | 0.439 | 0.63 | 0.35 | short ×0.97 |
| martins_beach_horror | 5.1 | martin_rope | 3.0 | 0.420 | 0.60 | 0.36 | short ×0.98 |
| martins_beach_horror | 5.1 | martin_sweep | 33.3 | 4.688 | 0.57 | 0.34 | fast ×2.50, short ×0.93 |
| martins_beach_horror | 5.1 | martin_undertow_burst (a link) | 44.4 | 6.255 | 0.33 | 0.20 | fast ×3.34 |
| martins_beach_horror | 5.1 | martin_spray | 45.0 | 6.337 | 0.53 | 0.32 | fast ×3.38, short ×0.87 |
| mother_hydra | 10.5 | hydra_clasp | 93.4 | 9.200 | 0.68 | 0.28 | fast ×4.91, short ×0.78 |
| mother_hydra | 10.5 | hydra_hop | 89.7 | 8.838 | 0.77 | 0.32 | fast ×4.71, short ×0.88 |
| mother_hydra | 10.5 | hydra_paws | 71.9 | 7.082 | 0.63 | 0.26 | fast ×3.78, short ×0.72 |
| mother_hydra | 10.5 | hydra_paws_2 (a link) | 71.9 | 7.082 | 0.30 | 0.12 | fast ×3.78 |
| mother_hydra | 10.5 | hydra_depths_burst (a link) | 85.5 | 8.422 | 0.27 | 0.11 | fast ×4.49 |
| shoggoth_boss (not a boss) | 6.3 | shoggoth_pseudopods | 12.7 | 1.619 | 0.63 | 0.34 | short ×0.93 |
| shoggoth_boss (not a boss) | 6.3 | shoggoth_engulf | 11.7 | 1.490 | 0.67 | 0.36 | short ×0.98 |
| shoggoth_boss (not a boss) | 6.3 | shoggoth_crush | 24.7 | 3.147 | 0.68 | 0.37 | fast ×1.68 |
| shoggoth_boss (not a boss) | 6.3 | shoggoth_eyes | 2.9 | 0.375 | 0.65 | 0.35 | short ×0.96 |
| shoggoth_boss (not a boss) | 6.3 | shoggoth_maw_burst (a link) | 20.6 | 2.619 | 0.20 | 0.11 | fast ×1.40 |
| shoggoth_boss (not a boss) | 6.3 | shoggoth_train | 7.9 | 1.011 | 0.82 | 0.44 |  |
| tsathoggua | 3.6 | tsath_tongue | 1.9 | 0.325 | 0.55 | 0.39 |  |
| tsathoggua | 3.6 | tsath_belly | 5.7 | 0.955 | 0.67 | 0.47 |  |
| tsathoggua | 3.6 | tsath_slumber | 7.2 | 1.210 | 1.17 | 0.82 |  |
| tsathoggua | 3.6 | tsath_gulp_burst (a link) | 3.2 | 0.535 | 0.27 | 0.19 |  |
| wilbur_whateley | 3.0 | wilbur_hands | 4.7 | 0.867 | 0.58 | 0.45 |  |
| wilbur_whateley | 3.0 | wilbur_feelers | 5.9 | 1.083 | 0.53 | 0.41 |  |
| wilbur_whateley | 3.0 | wilbur_feelers_2 (a link) | 2.9 | 0.538 | 0.30 | 0.23 |  |
| wilbur_whateley | 3.0 | wilbur_draw_burst (a link) | 1.9 | 0.348 | 0.13 | 0.10 |  |
| yig | 4.5 | yig_fangs | 13.1 | 1.970 | 0.55 | 0.35 | fast ×1.05, short ×0.96 |
| yig | 4.5 | yig_strike | 15.0 | 2.259 | 0.68 | 0.43 | fast ×1.21 |
| yig | 4.5 | yig_coils | 9.9 | 1.495 | 0.55 | 0.35 | short ×0.96 |
| yig | 4.5 | yig_coils_2 (a link) | 15.0 | 2.263 | 0.30 | 0.19 | fast ×1.21 |
| yig | 4.5 | yig_coils_3 (a link) | 9.2 | 1.385 | 0.43 | 0.27 |  |
| yig | 4.5 | yig_slither | 0.3 | 0.048 | 0.73 | 0.46 |  |
| yithian (not a boss) | 3.2 | yith_nip | 17.5 | 3.113 | 0.37 | 0.27 | fast ×1.66, short ×0.76 |
| yithian (not a boss) | 3.2 | yith_nip_2 (a link) | 21.4 | 3.796 | 0.27 | 0.20 | fast ×2.03 |
| yithian (not a boss) | 3.2 | yith_clamp | 35.2 | 6.251 | 0.40 | 0.30 | fast ×3.33, short ×0.82 |
| yithian (not a boss) | 3.2 | yith_arc | 11.4 | 2.024 | 0.60 | 0.45 | fast ×1.08 |

