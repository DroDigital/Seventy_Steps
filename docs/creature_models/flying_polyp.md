# The Flying Polyp & Polyp Swarm

Built and verified in Phase 14b (2026-12-17; docs/CREATURE_REVIEWS.md §37). Met in Pnakotus (`src/data/entities/greater.ts:43-51`, `regions.ts:103`), Beyond the Gate, the Piping Dark, the Gate of Spheres, and outer monuments (`monumentsDream.ts:51,56`, `poisBeyond.ts:33`, `poisOuter.ts:36`), and in the sealed Vault beneath the Archives of the Great Race (`dungeonsDeep.ts:59,65`):

- **Standard Flying Polyp (`flying_polyp`, `greater`, `invisible_stalker`)**: **`2.520 m` tall (`2.44 m` built), `0.792 m` in radius** (`blob`
  `[0.7, 0.22]` at scale 3.6; `k = 1.326`), `hp 800`, `poise 120`, `damage 32`, `speed 5.0`, `resist: ['slash', 'blunt', 'shot']`,
  `weak: ['light']`, `sanityAura 2.0`, `sanityDamage 6`, `800` echoes, `voice: 'whistle'`, `gore: P('black')`, `sounds: s(undefined,
  'gust', 'slime', 'dieSlime', 0.7, 0.85)`, `MODEL_EYES.flying_polyp = null`, `footless`, §10 own moveset (`polyp_gust`, `polyp_snare`,
  `polyp_flail -> polyp_flail_2`, `polyp_stamp`, `polyp_squall`, `polyp_pipe`; **3.70** total physical power in `src/data/foeMovesGreater.ts`).
  Built asset: `public/creatures/models/flying_polyp.s7m` (`1,325,902` bytes, `[5000, 2498, 1150]` tris, `73` bones `<= 128`, `256 px` body page
  at `42` texels/m + `256 px` subdued `formveil` page with `14` ribbons / `156` tris, `17` clips, `check.py` = `clean` with `0.0 cm` self-hit &
  `formHit` clean, hurt shape `src/data/hurt/shapes/flying_polyp.ts` `39` capsules / `28,369` baked bytes with zero veil hurtboxes, `idleMaxXZ = 0.711 m`).
- **Polyp Swarm (`flying_polyp#boss`, `bossVariant`, vaulted boss of `archives`'s `vault`)**: **`5.840 m` tall (`5.66 m` built, `OVER = 0` under the
  `6.0 m` basalt vault), `2.000 m` in radius** (`body: [0.73, 0.25]` at scale 8), `hp 1900`, `poise 800`, `damage 55`, `speed 5.0`, `8000` echoes,
  `insightOnSight: 2`, §9 boss blows `polyp_wind`, `polyp_grip`, `polyp_lash`, `polyp_gale -> polyp_gale_burst`, `polyp_burst`, `polyp_whistle`
  (tightened via `tight: true` on `polyp_wind`, `polyp_lash`, `polyp_burst` in `src/data/bossMovesDream.ts`), hooks `decoys` and `control_swap`.
  Built asset: `public/creatures/models/flying_polyp_boss.s7m` via §13 `bossVariant.model.asset` (`4,116,480` bytes, `[14000, 6800, 3000]` tris, `101`
  bones `<= 256`, `1024 px` body page at `70` texels/m + `256 px` subdued `formveil` page with `16` ribbons / `180` tris, `4` coalesced
  asymmetric fluted secondary Swarm lobes voxel-fused around the spire, `19` clips incl. `phase` & `arrive`, `check.py` = `clean` with `0.0 cm`
  deepest touch across all clips incl. `polyp_lash` + `formHit` clean, hurt shape `src/data/hurt/shapes/flying_polyp_boss.ts` `65` capsules /
  `46,690` baked bytes with zero veil hurtboxes, `nearest part 0.67 m`).

## The tale's words

Read in *"The Shadow out of Time"* (June 1936 *Astounding Stories*; Gutenberg AU / Wikisource; exact URLs in docs/CREATURE_REVIEWS.md,
"Quotations and sources (Phase 14)"). Quotations are short; the rest is in my words.

- **Form, materiality and sightlessness**: *"a horrible elder race of half-polypous, utterly alien entities"*; *"only partly material—as we
  understand matter"*; *"monstrous plasticity, and of temporary lapses of visibility"*; *"their senses did not include that of sight"*
  (**strictly eyeless**).
- **Powers, sound and footprints**: *"control and military use of great winds"*; *"singular whistling noises, and colossal footprints made
  up of five circular toe marks"*; defeated only by electrical discharges (*"certain forms of electrical energy could wholly destroy them"*).
- **Not in the tale**: chitinous beetle shells, star-shaped arachnid legs, eyes, or wing membranes (`"lacked visible wings"`).

| | the tale says | the sprite says | the model does |
|---|---|---|---|
| its shape & sightlessness | *"half-polypous, utterly alien entities... monstrous plasticity"*; *"their senses did not include that of sight"* | "black, beetle-like star-shaped body with long curved tentacle limbs" (028/029) | **lore over sprite**: discard the beetle carapace; **eyeless, wingless** half-polypous protoplasmic vortex-sac tapering up from five hanging circular suction toe-pads (`MODEL_EYES.flying_polyp = null`, zero eyes) |
| its half-materiality & wind | *"only partly material... temporary lapses of visibility... control and military use of great winds"* | flat black `blob` with 8/14 tentacles | **recommended (question 5)**: **`soft` + `formveil` hybrid**—semi-solid smoked dark-violet/obsidian half-polypous core (`invisible_stalker` `unseen` shimmer + striking-tentacle fade) wrapped in translucent swirling whistling `formveil` wind-and-vapour ribbons |
| its tracks | *"colossal footprints made up of five circular toe marks"* (already in `bossDeathsWaking.ts:19` `prints: 5`) | tentacles only | five blunt basal **circular suction toe-pads** (`foot0..4`) clustered underneath the polypous base—drawn slightly up when hovering/drifting and stomping downward in blows |
| its sound & fall | *"singular whistling noises"*; flickering out of visibility | `'gust'`, `'dieSlime'`, flickering death leaving 5 circular prints | streaming wind-ribbons flare during whistling pipes and dissipate into circular sand-dust rings on `death` |

## Sheet

**Two-asset split via §13 (`bossVariant.model.asset`, question 4 recommended)**:
- `public/creatures/models/flying_polyp.s7m` (standard `2.52 m` tall, `0.792 m` radius, standard budget **5,000 / 2,500 / 1,150 tris**,
  **256 px page**, `~62` bones, `8` gradually extruding polypous tentacles + `5` basal toe-pads + `formveil` wind ribbons).
- `public/creatures/models/flying_polyp_boss.s7m` (Elder/Boss "Polyp Swarm", `5.84 m` tall strictly under 6.0 m `basalt` roof, `2.000 m`
  radius, horror budget **14,000 / 6,800 / 3,000 tris**, **1024 px page**, `~118` bones, `14` polypous tentacles + `5` massive circular
  toe-pads + multi-ring `formveil` wind ribbons + `unseen` shimmer table).

*(Notice `MODEL_TONE_SHARE` stays gentle or natural, and `unseen` follows `modelShows.ts` so `flying_polyp` shimmers semi-visible and
materializes tentacles clearly during its strike frames while `whole` reveals the entire sculpture in proof sheets.)*

**Required parts & anchors (`flying_polyp` / `flying_polyp_boss`)**:
- `mass` (core polypous rubbery body with 5 basal circular toe-pads `pad0..4`), `t0..t7` (`flying_polyp`) / `t0..t13` (`flying_polyp_boss`)
  with tip anchors `tip0..`, `throat` (whistling siphon aperture), and `veils` (streaming wind ribbons).
- **Morphs**: `quiver`, `quiver2`, `swell`, `sink` (basal slump), `squeeze` (`plasticity` waist compression).
- **Hard ceiling check**: every animated peak of `flying_polyp_boss` must keep world `Y <= 5.84 m` (`OVER = 0`, `roof: 'vault'` at 6.0 m).

**What never rests**: ghostly expansion/contraction of the rubbery polyp-sac (`quiver`/`squeeze`), five circular toe-pads subtly flexing
beneath the hovering mass, and endless spiraling motion of its translucent whistling wind-ribbons (`formveil`).

## Its blows (`src/data`) & proposed §10 / §9 reshapes

### Standard Flying Polyp (§10 proposed — `src/data/foeMovesGreater.ts`)

Replaces the three shared blows (`wind_push` `0.4` + `grab` `1.4` + `tentacle_burst` `1.2` = **3.0** total physical power) with five opening
blows + mind whistle (**3.70** total physical power, leaving `SHARED_STILL`):

| attack | built on | its job | what does it | power | the tale |
|---|---|---|---|---|---|
| `polyp_gust` | `wind_push` | shoving wind blast | flares wind ribbons forward, blasting target back 3.5 m | about 0.40 | *"military use of great winds"* |
| `polyp_snare` | `grab` | unseen close constrict | materializes front tentacles out of shimmer to seize prey | about 1.20 | *"temporary lapses of visibility"*; predatory prey-taking |
| `polyp_flail` | `tentacle_burst` | all-round polyp lash | whips all 8 polypous tendrils across `[120, -120]` | about 1.10 | *"half-polypous"* |
| `polyp_stamp` | `slam` | heavy basal stomp | drops all five heavy circular toe-pads down onto stone | about 0.60 | *"colossal footprints made up of five circular toe marks"* |
| `polyp_squall` | `projectile` | from afar, wind shear | tightens whistling siphon and launches slicing vortex blade of compressed air | about 0.40 | *"control and military use of great winds"* |
| `polyp_pipe` | `roar` | from afar, on the mind | swells polyp siphon, releasing freezing alien whistling | sanity about 0.50 | *"singular whistling noises"* |

### Polyp Swarm (`flying_polyp#boss`, §9 review — `src/data/bossMovesDream.ts:80`)

Compiled at `k = 3.074`, `sqrt(k) = 1.753` (middle-band damage 55, capsule `5.84 m` tall, `2.00 m` radius):

| Blow (built on) | Job | Compiled numbers (`bossMovesDream.ts:80-87`) | Performer | Origin | Cause | Tale | Verdict |
|---|---|---|---|---|---|---|---|
| `polyp_wind` (`wind_push`) | Shoving gale; 2 both phases. | W22[24]/A9/R39, dmg 23, **compiled `reach 10.02 m, r 3.54 m`** (6.48–13.56 m: **4.48 m dead zone** outside 2.0 m hull!). | Siphons + flaring `formveil` wind ribbons driving gale forward. | | | *"control and military use of great winds"*. | **Reshape ¶** (`tight: true` + tuned `reach`/`radius` covering 2.0–8.0 m): question 6. |
| `polyp_grip` (`grab`) | Unblockable unseen seize; 1 both phases. | W39[32]/A7/R45, dmg 81, `reach 3.54 m, r 2.06 m` (1.48–5.60 m). | Materializing front polyp tentacles enveloping prey. | | | *"only partly material... temporary lapses of visibility"*. | **Keep.** |
| `polyp_lash` (`tentacle_burst`) | Wide sweep; 1 both phases. | W37[32]/A13/R41, dmg 69, **compiled `reach 7.66 m, r 2.06 m`** (5.60–9.72 m: **3.60 m dead zone** outside 2.0 m hull!). | Fourteen writhing polyp tendrils whipping `[90, -90]`. | | | *"half-polypous, utterly alien entities"*. | **Reshape ¶** (`tight: true` + tuned `reach`/`radius` covering 2.0–7.5 m): question 6. |
| `polyp_gale` → `_burst` (`vortex` → `vortex_burst`) | Suction whirlwind → burst; 1 phase 1. | W20/A54, pull 4.4 over 32.42 m → W8/A7/R50, dmg 83, `r 5.49 m` (tight). | Swirling `formveil` ribbons spiraling inward then detonating outward. | | | *"great winds"*. | **Keep.** |
| `polyp_burst` (`aoe_ring`) | Pressure blast; 1 phase 2. | W38[30]/A7/R43, dmg 75, **`reach 0, r 8.25 m`** (**16.5 m across** inside a finite basalt vault!). | Rapid compression & rebound of whole plastic polyp mass + veils. | | | *"monstrous plasticity"*. | **Reshape ¶ (strongly recommended)**: add `tight: true` (`r 8.25 m → ~4.91 m`): question 6. |
| `polyp_whistle` (`procession`) | Advancing wind-wall rows; 1 phase 2. | 5×5 rows, `ring [2.58, 16.31]`, `r 2.40 m`, delay 56. | Alien whistling blasts pulsing in rhythmic rows. | | | *"singular whistling noises"*. | **Keep.** |
| hooks `decoys`, `control_swap` | Phantom illusions; phase 2 mind-shock. | | Flickering phantom polyps. | | | | **Keep** (`control_swap` label note below). |

**Words of the game that part from the tale** (reported, not changed): `realityTricks.ts:6` comments `control_swap` as *"the Great Race's
body-theft"* though here it fires on the Polyp Swarm; `sprite` describes *"beetle-like star-shaped"* rather than half-polypous plasticity;
`SPRITE_PROMPTS` lists beetle traits that we override strictly per lore rule ("lore outweighs sprite").

## Invented, fitting (the author's rule of 2026-12-07)

1. Dark smoked-indigo/violet-slate translucent polyp sac with matte suction ribs and five rubbery circular toe-pads underneath.
2. Exact placement/count of 8 vs 14 gradually extruding tendrils (`SCALES`) and multi-band `formveil` whistling wind-streamers.
3. Unlit `polyp_stamp` and `polyp_squall` standard moves.

## Page and paint

Two pages (`256 px` standard, `1024 px` boss) + dedicated translucent `formveil` page: smoky dark charcoal-violet and bruised indigo
semi-translucent polyp flesh (`palette: 'ichor'`, `MEAN_LUMA ~0.16`), pale rubbery lavender-grey circular suction rims under the five basal
toe-pads and tentacle suckers, subtle damp specular oiliness, and **strictly zero eyes / zero glow** (`MODEL_EYES.flying_polyp = null`).
`formveil` wind ribbons carry subdued dark violet-ash mist (`0.22..0.44` albedo, glow `<= 0.12`) with zero hurt capsules.

## Tripo

**Built Tripo generations (2026-12-17, `hd`, `v3.5-20261108`, textured, unrigged; brought via `glb_plain.mjs` + `tripo_body.py --ahead`)**:
- Standard `flying_polyp`: `s14-flying_polyp-a1-20261217` (task `01a284d1-a261-737d-aad6-4f134a5d8280`, model `01a284d3-558a-75f4-8837-86cef19a7593`, export `01a284d4-25b1-7782-b0ab-16f13cf342e5` -> `body.npz` `1,018,090` pts / `1,989,334` tris).
- Boss `flying_polyp_boss`: `b1` (`01a284d4-6f45-7e1f-b1bf-5d5cf4af71a3`) rejected for eye sockets; `b2` `s14-flying_polyp_boss-b2-20261217` selected (task `01a284d7-2b7a-7de2-90a3-e24e8207b23e`, model `01a284d9-3182-78e3-8f82-33449ca8e56a`, export `01a284db-5954-7232-82a3-17dd098891ca` -> `body.npz` `1,028,492` pts / `1,995,058` tris).

Exact prompt:

> An eyeless half-polypous cosmic entity from H. P. Lovecraft's "The Shadow out of Time", neutral symmetric upright form facing straight
> ahead. Completely eyeless, wingless, non-beetle amorphous conical polyp-sac of dark smoked purple-black semi-elastic rubbery flesh with
> strange plastic folds, a fluted whistling siphon cavity at the top, and five blunt thick cylindrical suction feet with circular rims
> clustered underneath its base. Wet dark charcoal-violet organic relief, completely NO eyes, NO beetle shell, NO insect legs. Grim
> realistic cosmic horror, not cartoon, not cute.

Negative prompt: `eyes, eye stalks, beetle shell, carapace, insect legs, spider, wing membranes, face, skull, bright neon purple slime,
pedestal, base, cartoon, cute, toy`

## Proof sheets (`tools/creature_shots.mjs`)

- Standard (`flying_polyp`, `--whole`): [flying_polyp_turn_moon.png](flying_polyp_turn_moon.png), [flying_polyp_turn_lantern.png](flying_polyp_turn_lantern.png), [flying_polyp_acts.png](flying_polyp_acts.png) (`polyp_snare`, `polyp_pipe`), [flying_polyp_strike.png](flying_polyp_strike.png) (`polyp_snare --volumes`).
- Polyp Swarm (`flying_polyp#boss`, `--variant boss --whole`): [flying_polyp_boss_turn_moon.png](flying_polyp_boss_turn_moon.png), [flying_polyp_boss_turn_lantern.png](flying_polyp_boss_turn_lantern.png), [flying_polyp_boss_acts.png](flying_polyp_boss_acts.png) (`polyp_burst`, `polyp_gale`), [flying_polyp_boss_strike.png](flying_polyp_boss_strike.png) (`polyp_lash --volumes`).
