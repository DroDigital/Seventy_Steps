# The effects rework: blows, warnings and changes of phase as fine as the bodies

The phase that follows the enemy models (docs/CREATURE_MODELS.md) and their weight pass (docs/BOSS_WEIGHT.md), and comes before the
rebalance (docs/REBALANCE.md), unless the author orders it otherwise. The allies' models may come before it or after it, as for the
rebalance. The author's brief (2026-12-20): "Following the completion of all enemy modeling, please initiate a subsequent phase
dedicated to substantially improving/reworking the visual fidelity of attack effect visualizers and indicators for enemies and
bosses, as well as supplementary effects such as phase transition visual effects." Nothing here is built before that phase. This
file is the plan, the research behind it, and the rules that will hold it.

**Why here in the order.** The effects follow the bodies and the frames of their blows, so they are drawn once both are final. The
weight pass lengthens the great bodies' windups and adds a landing's shake, dust and sound; this phase builds on those and does not
make them again. The rebalance comes after it, because a fight is only as fair as its tells are legible, and this phase moves most
of them from the ground to the body. The bands, and the author's own play of three bosses, should be judged with the tells the
game will ship. The warnings that remain are timed back from the blow (the frames before it lands), so the rebalance's delays
and feints need no change to any effect.

## What the games and their artists say (the research, 2026-12-21)

No studio publishes its rules for enemy warnings. The principles below come from published VFX guides and design analyses, and
from accessibility guidelines. The sources are listed at the end.

1. **Clarity first, then the theme.** Riot's VFX style guide sets four goals: visual clarity for gameplay comes first, then little
   clutter, the champion's theme, and surprise. When Riot remade old effects, it ranked readability above the theme. Each effect
   is built round one focal point, with its secondary parts kept down. Its loudness follows its weight in play, so a plain blow
   is never as loud as the greatest one.
2. **The shape says what, which way and how far.** Antonio Gil Herrera (God of War Ragnarök, Halo Infinite): "Shape and profile can
   be clear identifiers", and shapes can "underscore direction, area, or any other information". The size of a particle can mark
   the area a blow reaches. Effects that carry a core mechanic "should often be unambiguous in all settings".
3. **Fast, then it lingers.** A burst that grows quickly and then slows lets the player see its final size: "the slower, lingering
   motion after the rapid expansion offers players enough time to register the final size" (Gil Herrera). The anatomy of our blows
   is in docs/REBALANCE.md, 2: the signal and the attack take at least 20 frames, and the live hit 2 to 4.
4. **The body warns; a sign is the exception.** In the soulslikes a blow is read from the body: its pose's silhouette, its sound
   and sometimes a light (docs/REBALANCE.md, 2). Sekiro adds one sign, its 危 and a sound, for the blows that need their own
   answer. Players read the sound more surely than the sign, and some say the sign hides the body's motion.
5. **One sign, one meaning, and never colour alone.** Kubodera (Death's Gambit): "if they glow red, the expected outcome should
   always be the same". The game accessibility guidelines and Xbox's guideline 103 agree: no essential information is carried by
   a fixed colour alone. Colour backs up a shape, a pattern or a symbol.
6. **A change of phase is a cue.** New patterns are "usually triggered through phase changes after the player has chunked a portion
   of a boss fight" (Kubodera). Each change is announced clearly; Morgott's line "signifies a phase change". FromSoftware hid a
   change of body under a cutscene when it had to (the Nameless King). Our rule is stricter: shown, never swapped
   (docs/PHASE_CHANGES.md).
7. **The retro picture.** The people who rebuild the PS1's look use a low internal resolution, few colours with dithering,
   additive light and camera-facing sprites. The game already has each of these: a low-resolution picture (400 × 225 times the
   resolution setting, 600 × 338 by default), dithered particles and decals, and the post pass's 4×4 Bayer dither and palette.
   The new effects keep to them and do not reach for smooth modern blends.

## What this game has already (so the phase builds on it)

docs/ATTACK_FX.md describes all of it. In short:
- **A horror's blow** has four parts: its colours (`data/bossAttackTheme.ts` → `render/attackLook.ts`, lifted to DANGER_FLOOR 0.42
  and LIGHT_FLOOR 0.58), its element (twelve, `render/fxKit.ts`), the path (`attackFx.ts`, `meleeFx.ts`, `telegraphs.ts`,
  `beams.ts`) and its signature (18 forms and 6 motions, `data/attackSignatures.ts` → `render/fxForms.ts`, held to `BUDGET`).
- **The warnings** are decals on the ground (`render/decals.ts`, up to 256): a disc, a sector, a lane, a ring or a swirl. Each has a
  bright edge, a dark outline, a hatched promise of the whole shape from the first frame, and a fill that grows. `INDICATOR`
  (`data/fxTuning.ts`) keeps them quiet. Only the horrors draw them. A grab flares crimson about the head as it begins, and the
  `danger` alert sounds (`combatFx.ts`, `audio/foley.ts`). A quiet foe's slow, heavy blow glints before it falls (`foeStrike.ts`).
  A caster's matter gathers over its last 28 frames (`windup.ts`). Some creatures' own tell sounds play as a blow begins
  (`audio/foley.ts` `tellSound`).
- **Every other creature** draws one quiet mark of its own (`render/foeFx.ts`, `data/foeBlows.ts`, round 90). A crowd is thinned
  (`foeCrowd.ts`).
- **The pools and the camera**: 4,096 dithered particles (`render/particles.ts`, shapes in `shaders/particleMasks.ts`). 12 lamps,
  which a flash borrows (`flashLights.ts`). Up to four blast waves that bend the grass and part the mist (`blastWaves.ts`). The
  camera's jolt (`presence.ts`), the pad's rumble (`rumbleFx.ts`), and the post pass's screen-wide shock (`uShock`, used today when
  a sanity band is lost).
- **Trails**: the investigator's weapon leaves a ribbon in the air (`swingTrails.ts`). A horror's swing lights its arc on the ground
  and throws streaks from its tip (`meleeFx.ts`).
- **A change of phase**: the body's own `phase` clip, its `snd_` sounds and its `gore_` blood (docs/PHASE_CHANGES.md). Over it, every
  horror gets the same: a burst, a column, two shock rings and a scar in its element (`attackFx.ts`), a blast wave, a jolt, a long
  rumble, the game's sting, and a line saying what the fight now asks (`ui/bossHud.ts`).
- **A death** is each horror's own, with cues at shares of its death move (`data/bossDeaths.ts`, `render/bossDeathFx.ts`): matter,
  rings, scars, light, a bolt, a wave and a sound.
- **The effects lab**: `?spawn=<id>&debug` and `window.fxlab` (`ui/fxLab.ts`), and `tools/creature_shots.mjs` for photographs.

## What the models have left behind (read from the code; step 1 measures it)

The effects were drawn for painted sprites (rounds 51 to 109), when the picture could not show which part struck. The bodies are
now models, and every blow has a performer and an origin on the body (docs/CREATURE_MODELS.md §9). They are named in the move
files' notes and the modules' `LOOSES` anchors, but in no field the effects read. What that leaves:
- **Every horror's blow is warned on the ground**, though the body now shows most of them: a swing's arc, a slam's disc, a
  charge's lane, a bolt's and a beam's line (`telegraphs.ts`). A grab is warned too (the flare and the alert), and so is a quiet
  foe's heavy blow (the glint).
- **The effects follow the data, not the body.** A swing's streaks leave from a point turned through its arc at its reach
  (`meleeFx.ts`). A cast gathers at a share of the body's height (`attackFx.ts` `bodyAt`). Neither is where the claw, the mouth
  or the casting hand actually is.
- **A horror's swing leaves nothing in the air.** Only the investigator's weapon does.
- **A warning's clock is the whole windup.** A mark fills by `frame / window[0]` (`telegraphs.ts`), so a held or delayed blow fills
  more slowly and its last frames read differently. That breaks the rebalance's rule that every windup's last 20 frames read the
  same.
- **A change of phase is drawn the same for every horror**, all in the instant `BossPhase` fires. The body under it takes one to
  three seconds to strain, break and rise, on beats of its own.
- **The other moments** (an arrival, a summoning, a stance broken) are generic in the same way. A death is already each horror's
  own and stays so.

## The phase

### 1. The measure, before anything is drawn
- Every horror's every blow is photographed at five moments: the tell begins, the tell's last 20 frames begin, the first live frame,
  the last live frame, and 0.5 s after. A new `fx` mode of `creature_shots.mjs` does it, with the effects lab stopping the clock at
  each moment. Each blow is shot on two grounds (dark moor, pale sand) and in two lights (the moon, a lamp). The quiet foes are also
  shot in a crowd of eight.
- Each blow is scored against the rules below in a table in this file, as docs/BOSS_WEIGHT.md records "What it found". The table
  also gives its particles, decals and lamps, and what is left on screen after 0.5 s.
- F3 and `?bench` are measured at the busiest fights (the colossi, a summoner's room, a crowd). Those figures are the floor the
  rework may not fall below.

### 2. The rules the rework holds
1. **Clarity before the theme.** No effect hides a body's windup, which is now the only warning most blows give, and every kept
   warning reads on any ground in the game's light. The theme is what a blow is made of, never what hides it. The hottest,
   brightest point of an effect is the part to avoid; its matter and its signature come second and stay smaller.
2. **From the body.** An effect leaves from the part that performs the blow and follows that part's real path. Each blow's
   performer and origin, which §9 asks for as fields beside `of`, become render data the effects read: a bone and a point on it.
   A swing's trail is the ribbon its striking part draws (the investigator's `swingTrails.ts`, made general). A cast gathers at
   its mouth or hand, and its bolt leaves from there. A mark on the ground follows what the body did: a slam's crater is where the
   fists landed.
3. **A warning only where the body cannot give one.** The author, 2026-12-21: "Not every attack will be preceded by a warning;
   notifications will be reserved exclusively for events that players cannot anticipate or time, such as tentacles emerging from
   the ground or sanity-based attacks, etc." A blow the body shows has no warning: a swing, a slam, a bite, a charge, a grab, or a
   bolt or beam cast by a body in view. Its tell is the body's windup and its own sound, which the models carry
   (docs/CREATURE_MODELS.md §10: "Tells stay honest and learnable"). A warning is drawn only for what the player cannot see coming
   or time:
   - what comes out of the ground or from anywhere but the body: tentacles, roots or spikes erupting, a lob's landing and the pool
     it spreads, what falls from the sky onto the investigator;
   - the mind struck: a sanity attack, a gaze;
   - a reach the body does not show: a vortex's pull, a quake's band far from the body;
   - a ranged blow from outside the picture, announced by its sound (§10).

   The list is kept in data and held by a test (step 8).
4. **A kept warning's clock is the blow's.** It shows its whole shape from the first frame and fills slowly while the blow is
   held. Its last 20 frames before the first live frame read the same for every warning of every creature: the edge closes in
   and brightens. A delay is a hold before those frames, never inside them (docs/REBALANCE.md). The live frames flash, and the
   mark is gone when they end.
5. **One sign, one meaning, never colour alone.** Each kind of kept warning (the ground opening, the mind struck, an unseen
   reach) has one look for every creature. It is backed by its shape and pattern (the hatching, a lane's chevrons), so a player
   who cannot tell the hues apart reads the same warning.
6. **Loud by weight.** An effect's size, its light and how long it holds follow the blow's danger (its damage at the standing, and
   its reach). A fight's heaviest blow is its loudest, and a quick jab's effect is small. Fast, then lingering: a burst grows
   quickly and then slows, so its final size is seen.
7. **Quiet where there are many.** Round 90 holds: a creature that is not a horror draws one mark of its own, at higher fidelity
   rather than in greater number. The crowd's budget (`foeCrowd.ts`) is shared as it is today.
8. **Drawn as the game draws.** Dithered, never sorted; display sRGB; every material a `ShaderMaterial`, the world's on
   `worldUniforms`; lit by the twelve lamps; the lifted floors kept (`tests/attackLook.test.ts`). No texture or sprite files: masks
   are made in code (`particleMasks.ts`, `data/markAtlas.ts`).

### 3. A pilot first
One horror is done end to end before the rest: its blows, its warnings and its change of phase. A suggestion is Father Dagon,
whose blows are of most kinds and whose change is already heard and bled. The author judges it, the way each model was judged,
before the others follow in batches by band.

### 4. The horrors' blows
- **Trails from the body.** Each sweeping blow leaves a ribbon from its performer's bone over its live frames, a few frames either
  side, as the investigator's does. The ribbon is in the horror's own light, as wide as the part, and throws the element's matter
  off its edge. A coil or a tentacle draws it along its last bones.
- **Impacts at the contact.** Where a blow meets the ground or the investigator, on its live frames: a crater's decal, and the
  ground's own matter (chips on stone, sand on sand, spray on the sea). A dust ring sized by the weight pass's heft, and debris that
  lands and lies. The scar stays as it does today, its cracks cooling (`groundFx.ts`).
- **Casts from their origin.** The gathering happens at the mouth, hand or organ that casts. The bolt leaves from it, a beam's root
  sits on it (`beams.ts`), and the signature's forms come out of it. The gathering is the body's own tell, not a warning, so it
  stays.
- **The signature kept.** Each horror keeps its element, form, motion and accent (`tests/attackSignatures.test.ts`). They are drawn
  finer, not traded for new ones.

### 5. The warnings
Today's warnings, sorted by rule 3:

| Today (`telegraphs.ts`, `combatFx.ts`, `foeStrike.ts`) | In the rework | Why |
|---|---|---|
| a swing's arc, a slam's disc, a charge's lane | gone | the body shows them |
| a bolt's or a straight volley's line, a beam's line, a sweeping beam's arc | gone | cast by a body in view: a bolt is seen in flight, a sweep as it sweeps |
| a grab's crimson flare and its `danger` alert | gone | the body's reach shows it; the creature's own sound stays |
| a quiet foe's glint before a slow, heavy blow | gone | the body shows it |
| an eruption's mark (tentacles, roots or spikes from the ground) | kept | nothing of the body shows where or when |
| a lob's landing, and the circle its pool spreads in | kept | where it lands and how far it spreads cannot be read from the throw |
| a quake's band, a vortex's reach and the blast at its heart | kept | a reach the body does not show |
| a gaze's line, a sanity attack | kept | the mind is struck with nothing to see |

A quake's racing ring is the blow itself, seen as it travels, and stays as its effect. So does a caster's gathering (step 4).

- **The kept warnings redrawn.** A crisper edge at the low resolution, the hatching as the read that needs no colour, a brighter
  front to the fill, and the commit read of rule 4. Each kind is checked for how it reads at the default resolution and at the
  auto-quality ladder's lowest rung (docs/PERFORMANCE.md).
- **The body as the tell.** Step 1 also photographs every blow that loses its warning and checks that its windup reads on its own,
  on both grounds and in both lights: the pose, the side the blow comes from, its sound. A blow whose windup does not read goes back
  to its model's clip (§10), never to a warning.
- **The quiet foes** draw no warnings at all. Their marks are what a blow leaves, not what it promises.

### 6. The changes of phase
- **Each horror's own, keyed to its clip.** The effects follow the `phase` clip as its sounds and blood do. `fx_<cue>` markers
  (`render/models/modelMarks.ts`) are set by the creature's module where its motion makes them: the strain, the break, the rise.
  Each names a cue in a table of that horror's matter from its tale, kept in data (`data/bossPhaseFx.ts`, as `data/bossDeaths.ts`
  is for its death).
- **What a cue can be:** a shock through the ground where the body breaks; its matter (sand pouring off the Colossus, the sea off
  Dagon, spores, ash); a light from a wound or from eyes that open; a blast wave throwing out the mist; the post pass's shock,
  centred on the body; the arena's grade sinking a step where the table asks it; the camera's jolt and the pad's rumble on the
  break.
- **Today's generic burst goes.** Only what a horror's table keeps of it stays.
- **Blood stays the body's.** It flows only where the change wounds the body (docs/PHASE_CHANGES.md, 5), and no effect adds blood
  of its own.
- **Read from afar.** The shock and the light reach a player who cannot see the body.
- **Held** as the sounds are: `tests/creatureFoley.test.ts` grows to check that every `fx_` marker names a cue in its horror's
  table, on its own clip's frames.
- **The other moments** are brought to the same fidelity from the same table, where the tale gives them: the arrival
  (`bossArrival.ts`), the summoning, and the stance broken.

### 7. Budgets
- Each kind of blow is held to a table of particles, decals, lamps and seconds on screen, as `BUDGET` holds a signature today. A
  change of phase has a table of its own.
- Everything stays in the instanced pools: no effect adds a draw call of its own per particle.
- The busiest fights measured in step 1 keep the bench's smooth verdict: 55 fps on average, with a 1% low of 40 (docs/PERFORMANCE.md).

### 8. Done when
- Every horror's blows, every quiet foe's marks and every change of phase meet the eight rules in step 1's table, photographed again.
- Tests show that:
  - no blow the body shows draws a warning, and every kept warning is of a kind rule 3 lists;
  - the last 20 frames of every kept warning are the same;
  - every blow's performer and origin is a bone of its model;
  - every `fx_` marker is a cue of its horror's;
  - the floors and the signatures are still distinct;
  - the budgets hold.
- The bench's smooth verdict holds at the busiest fights.
- The author watches a set of fights (one of each band, a crowd of foes and three changes of phase) and judges them.

## Sources

- Clarity first, the focal point, loudness by weight: [League of Legends VFX style guide (PDF), Riot Games, 2017](https://nexus.leagueoflegends.com/wp-content/uploads/2017/10/VFX_Styleguide_final_public_hidpjqwx7lqyx0pjj3ss.pdf);
  [Behind the scenes of VFX updates, Riot Games](https://www.leagueoflegends.com/en-gb/news/dev/dev-behind-the-scenes-of-vfx-updates/);
  [Clarity in League, Riot Games](https://www.leagueoflegends.com/en-us/news/dev/clarity-in-league/).
- Shape, colour, contrast and timing: [Antonio Gil Herrera, VFX as game design tools: the ludology of VFX in God of War: Ragnarök and Halo Infinite, Game Developer, 2024](https://www.gamedeveloper.com/design/vfx-as-game-design-tools-the-ludology-of-vfx-in-god-of-war-ragnarok-and-halo-infinite).
- Readability, one sign for one meaning, Sekiro's sign, cues at a change of phase: [Alex Kubodera, Designing for Difficulty: Readability in ARPGs, Game Developer, 2022](https://www.gamedeveloper.com/blogs/designing-for-difficulty-readability-in-arpgs).
- Players on Sekiro's sign and its sound: [Steam discussion](https://steamcommunity.com/app/814380/discussions/0/1771511442689734855);
  [Nexus Mods forum](https://forums.nexusmods.com/topic/7510946-mod-request-coloured-kanji-for-sweepthrust-attacks).
- A change of body hidden under a cutscene: [PC Gamer on the Nameless King in Nightreign](https://www.pcgamer.com/games/action/one-of-elden-ring-nightreigns-returning-dark-souls-bosses-launches-into-the-stratosphere-halfway-through-the-fight-to-hide-that-he-gets-replaced-by-a-second-smaller-guy).
- Colour never alone: [Game Accessibility Guidelines](https://gameaccessibilityguidelines.com/ensure-no-essential-information-is-conveyed-by-a-fixed-colour-alone/);
  [Xbox Accessibility Guideline 103](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/103).
- The PS1's look rebuilt: [Godot PSX style demo](https://github.com/MenacingMecha/godot-psx-style-demo).
- The anatomy of a blow: [Anatomy of an Enemy Attack in Dark Souls 3, Game Developer](https://www.gamedeveloper.com/game-platforms/anatomy-of-an-enemy-attack-in-dark-souls-3).
