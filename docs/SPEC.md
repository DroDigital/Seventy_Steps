# [WORKING TITLE] — Technical Spec
A Lovecraftian open-world soulslike in retro 3D (Doom sprites + PS1-era worlds).
Built with Claude Code, one phase per session. At the start of each session, read this file and CLAUDE.md, then do only the phase named in the message.

## 0. Working rules (these keep cost down)
- Do only the requested phase. Never scaffold later phases "in advance."
- Write a plan of 15 lines or fewer, then execute without asking for confirmation. Stop only if blocked.
- If something is ambiguous, pick the simplest option that fits this spec, log it as one line in `docs/DECISIONS.md`, and keep going.
- Never echo file contents or large diffs in chat. End each phase with a summary of 10 lines or fewer, plus a git commit.
- Make surgical edits. Never rewrite a whole file for a small change. Keep one responsibility to a file (2026-12-12: the 300-line limit was taken out): split a file when it does two jobs, not at a line count. Data tables and generated files have no limit. Never pack several statements onto a line to save lines (2026-12-09, the author).
- Verify with `npm run check` (typecheck + tests). Read only the failing output. Never open `node_modules/` or `dist/`.
- Assets (2026-12-12: the rule 'no asset files' was taken out): a thing may be made in code or brought in as a file, whichever makes it best; what is brought in is credited with its licence, and nothing ships whose licence forbids it.
- Creatures are data, not classes (2026-12-12: of whatever length they need). Bosses get phase scripts, and those are data too.
- Dependencies (2026-12-12: no asking first): add what the work needs and say in `docs/DECISIONS.md` what was added and why.
- Nothing is out of scope by rule (2026-12-12: the list was taken out): online play and mobile are not built yet, and may be (local co-op is in: 2026-11-30, docs/COOP.md; the adversaries are skinned meshes on skeletons: 2026-11-29, `docs/CREATURE_MODELS.md` §4 and §5; and so are the investigator and the people: `docs/PLAYER.md`, `docs/FIGURE_MODELS.md`).

## 1. Stack & architecture
- TypeScript (strict) + Three.js (WebGL2) + Vite, with Vitest for tests. Runs in the browser, with keyboard/mouse and the Gamepad API for input.
- Minimal hand-rolled ECS:
  - numeric entity ids
  - components stored in typed Maps
  - systems are plain functions run in a fixed order
  - fixed 60 Hz simulation with interpolated rendering
- Simulation logic must not import Three.js, so it stays unit-testable in Node. This covers combat, stamina, sanity, AI decisions, the registry, and streaming math.
- No physics engine. Use a kinematic capsule vs. heightfield, simple box/cylinder colliders, and sphere/capsule hitbox sweeps.
- A typed event bus carries cross-system signals.
- Folder layout:
  - `src/core`: ecs, loop, events, input, rng
  - `src/render`: pipeline, shaders, procedural textures, sprite generator
  - `src/systems`
  - `src/data`: roster, entities by tier, archetypes, attacks, regions, tuning
  - `src/world`
  - `src/ui`
  - `tests/`
- All gameplay numbers live in `src/data/tuning.ts`.

## 2. Art direction: retro 3D
The look is Doom's billboarded sprites plus PS1-era low-poly worlds, with a third-person soulslike camera. The world is oppressive, foggy, and nearly colorless. Color means something is wrong.

- **Resolution:** render to a low-res target (640×360 by default, 800×450 at the standard maximum) and upscale it so every low-res pixel is drawn the same size (sharp bilinear; nearest-neighbor where the screen holds it a whole number of times, or when Even pixels is off). Lower resolutions remain configurable; an optional higher resolution (960×540) sits behind a collapsed choice with an immersion warning.
- **World geometry:**
  - low-poly and vertex-lit
  - procedural 64×64 textures: stone, wood, rot, wet flesh, water
  - vertex snapping
  - affine texture wobble, emulated because WebGL2 has no `noperspective`: pass uv·w and divide in the fragment shader
  - dense fog fading to near-black, which also hides chunk streaming
- **Creatures:** instanced billboard sprites, generated at startup from each entity's `sprite` recipe. (2026-11-29: the adversaries are becoming 3D models, a creature at a time, to the late PlayStation 2's ceiling: an entity's `model` recipe beside its `sprite`, drawn with the world's material and GPU skinning. Since 2026-12-24 the author has approved every one and the game draws them; `?models=off` draws the sprites. `docs/CREATURE_MODELS.md`.)
  - A recipe is a silhouette archetype + palette + feature params (eye count, tentacles, wings, limbs, glow, scale).
  - Each state gets 2–4 frames, and everything is packed into one atlas.
  - Colossal bosses are low-poly primitive assemblies (segment-chain tentacles, lathed bodies) built from the same data.
- **Palette:** charcoal, bone, rust, sea-grey. The saturated anomaly colors are Eldritch Magenta `#D80073`, Cosmic Purple `#6A0DAD`, and Void Green `#2BFFA0`, and nothing else in the world gets saturation.
- **Post-processing:** one fullscreen post pass handles everything:
  1. Color isolation: desaturate toward bone/sepia, except hues near the anomaly colors, which get boosted by an `anomalyProximity` uniform.
  2. Palette quantization (64 colors or fewer) with 4×4 Bayer dithering.
  3. Sanity warp: UV ripple and chromatic split, scaled by (1 − sanity/100).
  4. (2026-12-12) The scene is drawn brighter than white where something shines and toned back before step 1, with a bloom of its brightest; what a lamp lit keeps its own colour through step 1 (the realm's hue is the night's), short of the anomaly hues, which stay the anomalies' alone.
- **Non-Euclidean distortion:** sanity-driven vertex displacement is injected into all world materials, plus camera FOV "breathing" and a slight projection skew. Clamp it so combat stays readable, and expose an intensity cap in settings for accessibility.
- **No budgets (2026-12-12, the author: "remove the face budgets and all other budgets and rules that hold back the game's true potential").** Nothing caps what may be authored: no limit of faces, triangles, particles, draw calls or file size on a model, a place, a figure, an effect or a recording, and no test holds one. How the game runs is measured, not presumed: the frame meter (F3 or `?perf`), the benchmark (`?bench`, docs/PERFORMANCE.md), `node tools/boss_shots.mjs --info`, and the first launch's quality ladder, which fits the picture to the computer. What the engine itself keeps stays, as tunable numbers and not as rules: the creatures awake at once (`WORLD.maxActive`), the particle pools, the crowd's thinning, the time slicer.

## 3. Core systems

### A. Sanity & Insight (reality processor)
- `sanity` ranges from 0 to 100. `insight` is an integer, 0 or higher.
- Sanity has four bands, with 3-point hysteresis on the boundaries:
  - Lucid: 70 and above
  - Uneasy: 40–70
  - Fractured: 15–40
  - Unmoored: below 15
- The system emits `SanityBandChanged` and `InsightChanged` events.
- Sanity drains from:
  - being near an entity with a `sanityAura`
  - specific attacks
  - the first sight of any greater-tier or higher entity
- Sanity is restored at checkpoints and by consumables, and (round 22) mends by itself away from a fight, faster by lamplight. Falling sanity, from Uneasy down, lowers the damage dealt and raises the damage taken, more at each band (2026-11-28: it once raised both until Unmoored); Unmoored, the body suffers besides, with slower stamina and a slow bleed that never kills.
- Insight is gained from the first sight of named or boss entities, and from tomes. It can be spent on upgrades, but spending it re-hides whatever it revealed. Secret paths require retained Insight rather than charging on entry, and what they ask climbs with the journey (2026-11-29): 1 for the two introductory doors, 3 to 4 in Arkham, 6 to 14 across the waking world, 20 to 24 in the deep world, 32 to 36 in the far realms and 48 at the foot of the Ultimate Void; what lies beyond is worth more the more the way asks (a reliquary of Echoes, then star-stones, then a shard of the Shining Trapezohedron). Required boss routes remain accessible without Insight.
- World hooks are components that listen to the event bus:
  1. `HiddenLayer {minInsight?, maxSanity?}`: eldritch geometry, bridges, and doors that exist only for the enlightened.
  2. `VariantSwap`: at Fractured or lower, entities switch to their `eldritchVariant` overrides.
  3. FX controller: sets shader uniforms and applies audio detune/distortion.
  4. Hallucinations (Unmoored only): fake enemies that deal sanity damage and vanish when struck.

### B. Combat & controller
- Kinematic capsule controller, with a third-person camera that pulls in on collision.
- Input buffer: one queued action with a 250 ms window (150 ms until playtest round 7; `COMBAT.bufferMs`). It is consumed at the end of recovery or at a cancel window.
- Actions:
  - light and heavy attacks, with combo chains defined in data
  - directional dodge roll, with i-frames defined as a frame window
  - backstep and sprint
  - block, which takes stamina damage on hit
  - parry window
  - off-hand 1920s revolver: low damage, but a well-timed shot interrupts (Bloodborne-style)
- Stamina: an action with a cost starts from any bar above empty and may overdraw it into debt, which must regenerate above empty before another costed action can begin and to zero before a free shot (2026-10-28); sprinting requires the next step of its drain. Revolver shots cost no stamina. Regen is delayed after spending, and a blocked hit that empties stamina causes a guard break.
- Poise and stagger apply to both the player and enemies. Hits get 2–4 frames of hitstop.
- Critical bonuses are modest: +15% against ordinary enemies, +10% against bosses. Backstabs require a heavy attack within the rear 40° of a small non-boss foe. Body parts have no weakspot bonuses; multipart hitboxes only follow the creature's shape.
- Lock-on:
  - targets must be within 25 m with line of sight
  - candidates are scored by distance plus angle from the camera's forward direction
  - the player can switch targets left/right
  - lock breaks automatically on range or LOS loss
- Animation is procedural (tweened primitives and sprite frames), but for the adversaries' models (2026-11-29, `docs/CREATURE_MODELS.md` §8: clips on skeletons, made for the game's frame data and carrying its markers) and the investigator (`docs/PLAYER.md`); nothing is forbidden (2026-12-12).
- Death: the player drops currency ("Echoes") where they fell and respawns at the last Elder Sign (checkpoint). Non-boss enemies reset. Touching the drop recovers it. Every arrival (round 88: a rising, fast travel, a rest, a game continued at its stone) is at peace: nothing notices or reaches the investigator until they have moved or acted and a few seconds more have passed, or at once if they strike, shoot or throw first, or come to a sleeping horror's ring, which they then wake as ever.

### C. Entity registry
- `src/data/roster.ts` holds every id from §4 and is the source of truth.
- `EntityDef` fields:
  - `id`, `name`, `tier`, `source` (the story title), `regions[]`, `canonLooks: boolean`
  - `sprite` or `assembly`, and (2026-11-29) `model` beside them: the baked 3D model that is drawn when models are on
  - `behavior {archetype, params}`
  - `stats {hp, poise, damage, speed, sanityAura, sanityDamage}`
  - `resist`/`weak`, `drops`, `insightOnSight`
  - `eldritchVariant?` (partial overrides)
  - `hidden? {minInsight?, maxSanity?}`
  - `bossScript?`
- Behavior archetypes are shared finite state machines with perception:
  - `pack_hunter`, `ambusher`, `brute`, `skirmisher`, `caster`
  - `flyer_swoop`, `hover_ranged`, `burrower`, `swarm`
  - `invisible_stalker`, `mind_thief`, `stationary_horror`
  - `boss`, `ally`
- Each entity picks one archetype and tunes it with params. Add a new archetype only if three or more entities need it.
- A `validateRegistry()` test must check that:
  - every roster id has a definition
  - every reference (variant, attack, archetype, region) resolves
  - all numbers are in range
- Debug routes:
  - `?bestiary` shows every sprite with its name and tier; clicking one spawns it in an arena.
  - `?spawn=<id>` spawns an entity directly.
- Where Lovecraft barely describes something (Hastur, Nug, Yeb, the Unnamable…), design from the textual hints and set `canonLooks: false`.
- Scope is Lovecraft's own fiction, including his revisions and collaborations.
  - Exclude later-mythos additions such as Cthugha, Ithaqua, Byakhee, Hunting Horrors, Dark Young, and the Tcho-Tcho.
  - If you are confident something from his fiction is missing from §4, add it and log it in DECISIONS.md.

### D. World
- Streaming:
  - 64 m chunk grid
  - load a 5×5 area around the player, and unload chunks beyond 7×7
  - chunk generation is time-sliced to 2 ms per frame or less
- Terrain:
  - a seeded noise heightfield per region, driven by that region's biome params
  - props and landmarks come from region data
  - legacy dungeons are built from a primitive kit (corridor, hall, stair, pit, bridge, well), described as room graphs in data
- Elden Ring structure:
  - a central hub
  - open regions, each with a legacy dungeon and a region boss
  - Elder Sign checkpoints, with fast travel between discovered ones
  - optional bosses scattered through the open world
- The Dreamlands are entered by resting at the hub's special Elder Sign. The path is: 70 Steps of Light Slumber → Cavern of Flame → 700 Steps of Deeper Slumber.

| Region | Legacy dungeon | Boss(es) |
|---|---|---|
| Hub: Miskatonic University | University Library | — |
| Arkham & the Blasted Heath | The Witch House | Colour Out of Space; Keziah Mason & Brown Jenkin |
| Dunwich & the Round Hills | Sentinel Hill | Dunwich Horror; Shub-Niggurath (optional) |
| Innsmouth & Devil Reef | Y'ha-nthlei | Father Dagon & Mother Hydra |
| Providence & Kingsport | Curwen's catacombs; Starry Wisdom church | Joseph Curwen; Haunter of the Dark |
| Vermont Hills | Akeley farmhouse / Mi-Go outpost | The Whisperer in Akeley's Chair |
| Mountains of Madness | Elder Thing city | Elder Shoggoth (boss variant of Shoggoth) |
| Pnakotus | Archives of the Great Race | Polyp Swarm (boss variant of Flying Polyp) |
| K'n-yan & N'kai | Tsath | Yig; Tsathoggua; Nug & Yeb (optional) |
| Dreamlands | Ulthar → Leng → Vaults of Zin → Kadath | High Priest Not to Be Described; Bokrug; the Great Ones |
| Mu & R'lyeh | Risen R'lyeh | Ghatanothoa; Cthulhu |
| Yuggoth | Mi-Go cities | Rhan-Tegoth; Hastur |
| Beyond the Gate | The Ultimate Void | 'Umr at-Tawil → Yog-Sothoth → Azathoth's Court; Nyarlathotep (in his own hall in the Court: the main line leads to him, an ending passes over him) |

Place every other entity in the spawn tables of its best-fitting region.

### E. Bosses
- `bossScript` is data: `phases[] {hpBelow, attacks[] (weighted ids), summons?, realityHooks?, arenaChange?, eldritch?}`.
- Bosses never scale with the investigator's level (2026-11-29). Boss health starts at the authored maximum for its current form, grows to 115% on NG+1, then by five percentage points per journey to 145% at NG+7 and beyond. On the first journey a boss's damage gains +0.3% for each level a person has bought at its expected standing (`data/bossStanding.ts`, `standingBossDamage`), whatever levels the investigator has. What the investigator has past a boss's standing still counts in its fight, but less and less (2026-12-25, `systems/measure.ts`; docs/REBALANCE.md, rule 5). A later journey's boss is the same boss at the same standing, its blows heavier by 40% of what the region's foes gain, through NG+7 (`docs/NGPLUS.md`); the chosen difficulty still applies. Every Vigour and Endurance level grants its full benefit, while Might gives half its damage per level past level 18 (`LEVELS.might.knee`). Leveling leaves a living boss's health and wounds unchanged. Ordinary enemies receive regional journey scaling; encounter servants keep authored health and inherit the encounter's journey damage growth.
- Every boss keeps one contract of fair play, a soulslike's (2026-12-04; revised 2026-12-05, the author: "change the fairness rule to your liking in order to make this a great soulslike"), each rule held by a test. What is fair: every blow shows itself before it lands (`tests/bossPace`, `fairness`); no true combos: a foe's blow that staggers the investigator lets no other land until they have risen and drawn a breath (`systems/escape.ts`); every string of blows leaves an opening to punish, longer the earlier the boss is met (`PUNISH`, `tests/bossPunish`); no blow kills from full health, however Nightmare and a failing mind stack on it (`BOSS.blowMost`). What is not softened: a horror's heaviest blow may take up to 40% of the health a person has where they meet it (it was 30%; `tests/bossBlows`), so two leave them standing and three do not; no horror gives a pause in its pattern to heal in (2026-12-25: none does; it was the recalibrated ones alone): one drinks in the openings its strings leave, and a dose (56 frames) taken in the wrong one is paid for; and three players of different skill hold how hard each is, where it is met and with everything bought (docs/REBALANCE.md, `tests/bands.ts`): one who never dodges loses, one who is learning wins most fights with the first horrors and about half of those with the last, a practised one nearly all (2026-12-25, played and found "a little too hard now", "especially early on": the difficulty rises with the journey). How many ordinary enemies stand together has its measure too (docs/LEVEL_DESIGN.md, "How thick the enemies stand"). Within it each boss fights as its tale has it, and is as hard as its tale makes it.
- The High Priest reveals its eldritch form in phases two and three regardless of sanity. Dagon and Hydra coordinate attacks while engaged together in the same arena, waiting through the partner's complete recovery plus 48 rest frames before another wind-up, and after every three blows between them both hold back until the last is 150 frames behind them. The waiting boss yields 0.75 m beyond the two collision radii, leaving room to dodge while remaining within blade reach. Their authored health is 2550/2450 and damage 32/33, balanced as one combined encounter. Their flood remains, while second-phase darkness and servant packs are removed to preserve visible ground cues and space to counterattack.
- Arenas have no decorative neon floor symbols. Markings on arena props and functional combat or puzzle markings remain.
- Shared attack library, about 20 parameterized attacks:
  - melee: sweep, slam, lunge, charge, grab, bite, tentacle_burst
  - ranged: projectile, projectile_fan, beam, spit, wind_push
  - area: aoe_ring, pool, dive
  - special: teleport, summon, roar (sanity damage), gaze (buildup), darkness
- Reality hooks, about 10:
  - arena_reconnect (non-Euclidean room rewiring)
  - darkness, flood, camera_warp, hidden_platforms, decoys
  - time_skip, control_swap, petrify_buildup, light_dependency
- Signature mechanics are the only bespoke boss logic allowed:
  - **Cthulhu:** weapons can kill it. The optional ship set-piece rams it; it reforms, and R'lyeh sinks.
  - **Colour Out of Space:** heals by draining saturation from the world, and is rendered in a hue outside the palette.
  - **Dunwich Horror:** invisible. Reveal it with the Powder of Ibn Ghazi. Weapons can kill it; the incantation is an optional finish in its last phase.
  - **Ghatanothoa:** its gaze builds up petrification, so you must break line of sight.
  - **Haunter of the Dark:** can't exist in light. It snuffs out light sources while you defend them.
  - **Great Race:** `control_swap`. Body-theft briefly hands the player's body to the AI.
  - **Hastur:** its name flickers onto the HUD as sanity falls, and the third appearance summons it.
  - **Shub-Niggurath:** endlessly spawns the Thousand Young until you destroy the spawning roots.
  - **Yog-Sothoth:** its iridescent spheres are gates, and the arena teleports between them.
  - **Nyarlathotep:** appears as avatars throughout the game. Its final form copies earlier bosses' movesets. Nodens can be summoned as an ally for this fight.
  - **Azathoth:** blind, and the hardest fight in the game (it was once invulnerable, a fight of silence against a timer; 2026-10-29). It aims nothing: its blows are rhythms laid over the whole court (rings of sound, beats of boils, a dance of thirteen, a seething that leaves pools, a miasma that spreads outward and takes the mind, a centre that draws all in), read by where and when they fall. It hears the loud, a shot and a sprint (in its last phase a roll and a swing too), and answers where it was made.

Every other boss is composed from the shared library's mechanics, and every boss's moveset is its own (2026-11-24): each of its blows is a library attack it is built on, with the boss's own timing, shape, matter and chain, struck by no other creature and no other boss (`src/data/bossMoves*.ts`). Only the summons is shared, since what it calls up is each boss's own. Azathoth's blows are the library's, and no other creature strikes them; Nyarlathotep's last form borrows the slain bosses' own blows.

## 4. Bestiary roster (implement every entry)
Sanity variants and boss variants are overrides on existing entries, not new roster ids.

**lesser:** Deep One · Innsmouth Hybrid · Esoteric Order of Dagon Priest · Cthulhu Cultist · Ghoul · Ghast · Zoog · Night-gaunt · Moon-beast · Man of Leng · Cat from Saturn · Wamp · Gnorri · Serpent Man of Valusia · K'n-yan Dweller · Y'm-bhi · Gyaa-yothn · Reanimated Corpse (Herbert West) · Martense Degenerate · Exham Priory Troglodyte · Rat Swarm · Winged Hybrid (The Festival) · Moon-Bog Wraith · Being of Ib · Nameless City Reptile · Hybrid Mummy (Under the Pyramids) · Venusian Man-Lizard · The Beast in the Cave · Child of Yig (snake swarm) · Blind Albino Penguin (ambient)

**greater:** Mi-Go · Elder Thing · Shoggoth · Star-spawn of Cthulhu · Yithian · Flying Polyp · Gug · Dhole · Shantak · Formless Spawn of Tsathoggua · Yekubian · Being from Beyond (visible only when Unmoored or through Tillinghast's resonator) · Thousand Young of Shub-Niggurath (original design, not the RPG's "Dark Young")

**named:** The Colour Out of Space · Wilbur Whateley · The Dunwich Horror · Keziah Mason · Brown Jenkin · The Black Man (Nyarlathotep avatar) · Joseph Curwen · Simon Orne · Edward Hutchinson · Things in Curwen's Pits · Ephraim Waite · The Haunter of the Dark (Nyarlathotep avatar) · The Whisperer in Akeley's Chair · The Hound · The Unnamable · The Shunned House Entity · Lilith (Red Hook) · The Thing Beyond Erich Zann's Window · The Voice in the Tomb · High Priest Not to Be Described · The Colossus Beneath the Pyramids · The Horror at Martin's Beach · Dr. Muñoz · Charles le Sorcier · The Gorgon of Medusa's Coil · Hypnos · The Outsider · The Terrible Old Man

**great_old_one:** Cthulhu · Father Dagon · Mother Hydra · Hastur · Tsathoggua · Ghatanothoa · Rhan-Tegoth · Yig · Bokrug · Nug · Yeb · The Great Ones (gods of Earth)

**outer_god:** Azathoth · The Daemon Pipers · The Other Gods · Yog-Sothoth · 'Umr at-Tawil · The Ancient Ones · Shub-Niggurath · Nyarlathotep (Crawling Chaos pharaoh + true form)

**ally (non-hostile by default):** Nodens · Tritons of Nodens' Court · Cats of Ulthar · Richard Upton Pickman (ghoul) · Nasht & Kaman-Thah · The Light-Being from Algol · Yithian Archivist

## 5. Phases
Each phase is one session, and each ends with `npm run check` passing and a commit.

- **Phase 0: Scaffold & look**
  - Set up Vite/TS/Three/Vitest with `npm run dev | check | build`.
  - Write `CLAUDE.md` (40 lines or fewer): commands, folder map, the §0 rules condensed, and a pointer to this spec.
  - Build the §2 pipeline with a test scene: a terrain patch, some pillars, and one anomaly object.
  - Add keyboard toggles for each effect, plus a sanity slider.
  - Done when every effect visibly responds to the slider.
- **Phase 1: Player & combat**
  - Implement §3B in a flat arena against a training dummy and one placeholder Deep One.
  - Tests: stamina, i-frame windows, input buffer, lock-on scoring.
- **Phase 2: Registry & bestiary**
  - Implement §3C: schema, archetypes, sprite generator, and every §4 entry as data, one file per tier. Boss scripts can be one-phase stubs for now.
  - Tests: `validateRegistry`, including roster completeness.
  - Done when `?bestiary` shows every entity.
  - If the context gets long, split it: 2a covers lesser + greater, 2b covers the rest.
- **Phase 3: Sanity & Insight**
  - Implement §3A, the HUD bars, and all four hooks.
  - Tests: band transitions and hysteresis, variant swap, hidden layers.
- **Phase 4: World**
  - Implement §3D: streaming, regions, the dungeon kit, checkpoints, the death/Echo loop, fast travel, and save/load (localStorage JSON).
  - Test: every roster entity is reachable, meaning it appears in a spawn table, a boss arena, or an ally location.
- **Phase 5: Bosses**
  - Implement §3E in batches: 5a named, 5b great old ones, 5c outer gods plus three endings.
  - The three endings: wake and seal the Gate · pass through with 'Umr at-Tawil · become Nyarlathotep's herald.
  - Test: every bossScript's phases, attacks, and hooks resolve.
- **Phase 6: Audio & polish**
  - Procedural WebAudio: drones, stingers, and per-entity cues such as the polyps' whistling and the shoggoth's "Tekeli-li" piping.
  - Main menu and settings: FX intensity cap, sensitivity, resolution scale.
  - Performance pass (the budgets it met were taken out of §2 on 2026-12-12).
