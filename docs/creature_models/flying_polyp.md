# The Flying Polyp & Polyp Swarm

Built and verified in Phase 14b (2026-12-17; docs/CREATURE_REVIEWS.md §37). Met in Pnakotus (`src/data/entities/greater.ts:43-51`, `regions.ts:103`), Beyond the Gate, the Piping Dark, the Gate of Spheres, and outer monuments (`monumentsDream.ts:51,56`, `poisBeyond.ts:33`, `poisOuter.ts:36`), and in the sealed Vault beneath the Archives of the Great Race (`dungeonsDeep.ts:59,65`):

- **Standard Flying Polyp (`flying_polyp`, `greater`, `invisible_stalker`)**: **`2.520 m` tall (`2.44 m` built), `0.792 m` in radius** (`blob`
  `[0.7, 0.22]` at scale 3.6; `k = 1.326`), `hp 800`, `poise 120`, `damage 32`, `speed 5.0`, `resist: ['slash', 'blunt', 'shot']`,
  `weak: ['light']`, `sanityAura 2.0`, `sanityDamage 6`, `800` echoes, `voice: 'whistle'`, `gore: P('black')`, `sounds: s(undefined,
  'gust', 'slime', 'dieSlime', 0.7, 0.85)`, `EYE_LIGHTS.flying_polyp = null`, `footless`, §10 own moveset (`polyp_gust`, `polyp_snare`,
  `polyp_flail -> polyp_flail_2`, `polyp_stamp`, `polyp_squall`, `polyp_pipe`; **3.70** total physical power in `src/data/foeMovesGreater.ts`).
  Built asset: `public/creatures/models/flying_polyp.s7m` (`1,325,902` bytes, `[5000, 2498, 1150]` tris, `73` bones `<= 128`, `256 px` body page
  at `42` texels/m + `256 px` subdued `formveil` page with `14` ribbons / `156` tris, `17` clips, `check.py` = `clean` with `0.0 cm` self-hit &
  `formHit` clean, hurt shape `src/data/hurt/shapes/flying_polyp.ts` `39` capsules / `28,369` baked bytes with zero veil hurtboxes, `idleMaxXZ = 0.711 m`).
  So it was first built; its size and its page today: the last section.
- **Polyp Swarm (`flying_polyp#boss`, `bossVariant`, vaulted boss of `archives`'s `vault`)**: **`5.840 m` tall (`5.66 m` built, `OVER = 0` under the
  `6.0 m` basalt vault), `2.000 m` in radius** (`body: [0.73, 0.25]` at scale 8), `hp 1900`, `poise 800`, `damage 55`, `speed 5.0`, `8000` echoes,
  `insightOnSight: 2`, §9 boss blows `polyp_wind`, `polyp_grip`, `polyp_lash`, `polyp_gale -> polyp_gale_burst`, `polyp_burst`, `polyp_whistle`
  (tightened via `tight: true` on `polyp_wind`, `polyp_lash`, `polyp_burst` in `src/data/bossMovesDream.ts`), hooks `decoys` and `control_swap`.
  Built asset: `public/creatures/models/flying_polyp_boss.s7m` via §13 `bossVariant.model.asset` (`4,116,480` bytes, `[14000, 6800, 3000]` tris, `101`
  bones `<= 256`, `1024 px` body page at `70` texels/m + `256 px` subdued `formveil` page with `16` ribbons / `180` tris, `4` coalesced
  asymmetric fluted secondary Swarm lobes voxel-fused around the spire, `19` clips incl. `phase` & `arrive`, `check.py` = `clean` with `0.0 cm`
  deepest touch across all clips incl. `polyp_lash` + `formHit` clean, hurt shape `src/data/hurt/shapes/flying_polyp_boss.ts` `65` capsules /
  `46,690` baked bytes with zero veil hurtboxes, `nearest part 0.67 m`). So it was first built; its body since: "Rework" below; what it
  wears: the last section.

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
| its shape & sightlessness | *"half-polypous, utterly alien entities... monstrous plasticity"*; *"their senses did not include that of sight"* | "black, beetle-like star-shaped body with long curved tentacle limbs" (028/029) | **lore over sprite**: discard the beetle carapace; **eyeless, wingless** half-polypous protoplasmic vortex-sac tapering up from five hanging circular suction toe-pads (`EYE_LIGHTS.flying_polyp = null`, zero eyes) |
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
toe-pads and tentacle suckers, subtle damp specular oiliness, and **strictly zero eyes / zero glow** (`EYE_LIGHTS.flying_polyp = null`).
`formveil` wind ribbons carry subdued dark violet-ash mist (`0.22..0.44` albedo, glow `<= 0.12`) with zero hurt capsules.

So both were first painted. The Swarm has had milky eyes since its rework, which see nothing and have no light; the skin of both is the generator's own
since 2026-12-28 (the last section). The wind ribbons are as told here.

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

## Rework — Polyp Swarm only

### Reference synthesis

I compared the following clear views from DeviantArt with [Quico Vicens-Picatto on ArtStation](https://www.artstation.com/artwork/obg4ZO)
(the long curl, with fine threads trailing behind it). The earlier sheet above describes the first build.

- [BorjaPindado](https://www.deviantart.com/borjapindado/art/Flying-Polyp-417166415),
  [Barguest](https://www.deviantart.com/barguest/art/Flying-Polyp-195119630) and
  [Nottsuo](https://www.deviantart.com/nottsuo/art/flying-polyp-691262079) give it a heavy, knotted head. The eyes vary
  greatly in size and sit deep in raised rims. Carry them around the sides and back as well.
- [Jazon19](https://www.deviantart.com/jazon19/art/Flying-Polyp-Madness-revisted-177270832),
  [WillOBrien](https://www.deviantart.com/willobrien/art/Flying-Polyp-826832870),
  [infernalengines](https://www.deviantart.com/infernalengines/art/Flying-Polyp-1-282867723) and
  [JohnDrawFatties](https://www.deviantart.com/johndrawfatties/art/Cthulhu-Mythos%3A-The-Flying-Polyps-1130059871)
  put the gapes at different heights and angles. Give the largest a ragged fence of long, inward-pointing teeth.
- [TheLivingShadow](https://www.deviantart.com/thelivingshadow/art/Flying-Polyp-349605376),
  [mb-hurdygurdy](https://www.deviantart.com/mb-hurdygurdy/art/Flying-Polyp-114323150) and
  [HrvojeSilic](https://www.deviantart.com/hrvojesilic/art/Flying-polyp-748122440) bend the whole creature.
  Keep the crooked line of swelling and pinching lobes and leave out the wings.
- [TikiFreaky](https://www.deviantart.com/tikifreaky/art/Flying-Polyp-730659194) and
  [Eclectixx](https://www.deviantart.com/eclectixx/art/Flying-Polyp-284371164) sweep the feelers away from the head.
  Keep their fine hooks visible even between the long lashes.

In [The Shadow out of Time](https://www.hplovecraft.com/writings/texts/fiction/sot.aspx) the race has no sight.
These milky eyes contract under pressure and never track the investigator. The wind, intermittent visibility, wingless flight
and five circular toe pads stay. No reference pixels enter the game.

### Tripo body

Textured and unrigged. The core comes from Tripo, with the feelers and striking limbs fitted separately for motion.

> Flying Polyp, a grotesque massive floating alien horror. Single full creature core, upright, front facing, height twice its width. Big swollen top-heavy crooked body, several lumpy asymmetrical round fleshy sacs twisting together into one S-shaped mass with a heavy dangling lower bulb. An enormous black gaping maw in the upper front, ragged fleshy lips bristling with long irregular inward-pointing ivory needle teeth. Two smaller toothy mouths on the flanks. Dozens of bulging glossy blind eyes of very different sizes embedded all over the front, back and sides with wrinkled raised sockets and cloudy pale bone-white eyeballs with dark amber pupils. Thick folds, vascular blisters, warty ridges of slick dark bruised purple-grey plum skin, lighter over stretched knobs, liver-red gums. Detailed sculpt, serious eldritch horror game creature. Only the limbless fleshy core with short tentacle buds, long curling tentacles will be rigged separately.

Negative prompt

> pedestal, ground, base, wings, humanoid face, humanoid limbs, legs, long tentacles, extended arms, cartoon, cute, single eye, smooth cone, column, bright neon, scene

The first take supplied the eyes, toothed maw, folds and hooked tail. Task `01a29107-e33a-7c26-8436-9e4f3da9dc1c`,
asset `01a29109-76de-738d-8a37-8a99f4383234`, export `01a29109-848d-746c-ab89-a91b8f11800b`.
Run `glb_plain.mjs`, then `tripo_body.py flying_polyp_boss <plain.glb> --ahead=-y` with Python's `-I`.
The original has 1,023,889 points, 1,998,148 triangles and a 2,048 px texture. The body module turns its mouth forward,
fuses two smaller Polyps under it facing out to either side, and projects the original colours onto all three.

### Motion and change of phase

The whistling in the tale comes from both directions in the passage. I read the change at half health as more throats
taking up that whistle. The tale gives no second form. The two lower mouths and the eyes above them are squeezed
shut to begin with. In the 92-frame change a shudder runs up the body as it draws air in. The left and right sacs
split on overlapping beats (30–43 and 38–55), the body buckles, and the eyes follow (48–69). Black blood marks the
break. The wind spreads, the sacs rise and the openings stay exposed. The underlying clips change on frame 61.
The change is heard (2026-12-20, made in another session on the author's paid ElevenLabs plan, and the model built again there
from the same Tripo export to carry the markers): the air drawn in (frame 2), the first throat split (30), the second torn (38),
black blood (34 and 51), the lids peeled back (50), and the throats whistling together at the wind's height (57). The existing
whistle and phase sting stay in the game; the cry on frame 34 is still the old one.

Twelve fine feelers follow the moving skin. Their roots turn with it, with the wave arriving later along each curl.
They trail on the rush, flare on the blow and droop in death. Only these thin feelers are loose. The fourteen
striking tentacles retain the old strike windows and emerge as the air turns visible. The tails flex with the current
and the five pads flex underneath. The existing death leaves its five round prints.

### Build and reach (2026-12-20)

- `flying_polyp_boss.s7m` weighs 5,605,710 bytes (built again on 2026-12-20 to carry the sounds; it was 5,606,398). The three levels have 14,000, 6,800 and 2,998 triangles.
  The rig has 197 bones and ten morphs. The 1,024 px skin uses 29% of its page at 52 texels per metre
  with a worst stretch of 1.54. The 16 wind ribbons have 180 triangles and a 256 px page.
- The 31 clips run for 2,190 frames with no animation warnings. The build found no collisions between the
  solid parts, no faults on the fourteen striking limbs and no wind ribbon faults. Only the twelve loose
  feelers can pass into other parts, by up to 8 cm in this build.
- The highest point was 5.4963 m on frame 26 of `polyp_whistle`, under the 5.84 m limit. This covers all
  2,221 frame samples including endpoints at all three levels of detail, with both matrix and dual quaternion
  skinning on the packed model.
- The hurt shape has 66 capsules and 7,723 keys over 21 clips (74,624 packed bytes). The nearest part is
  1.02 m from the investigator at contact. Against the stationary boss in the five-second reach test, the
  cane landed 8 light and 6 heavy blows, the axe 7 and 4, the razor 8 and 7, the cutlass 8 and 5, and
  the rapier 8 and 7. The entity and its moves needed no changes.
- A visual pass covered 122 poses across all 31 clips. Playing the change over four points in the idle loop
  gave a cry on frame 34, black blood on 34, 39, 45 and 51, and the switch on 61. The two lower mouths and
  the eyes stayed open after frame 92.

### Its arrival (`arrive`, 384 frames, 2026-12-23; `flying_polyp_boss_arrive.py`)

"The air is whistling. There is nothing there to whistle." The elder things are "only partly material", with "monstrous plasticity, and ...
temporary lapses of visibility". So while the whistling is all there is, the winds go round nothing: the body is not drawn (a clip's
`lapses`, `render/models/modelShows.ts`) until the lamps are out. Then it is overhead. It lapses twice more, and is each time somewhere
else, lower and nearer; and it lets itself down on its five round toes. How far it hangs and that it lapses twice are invented.

## Its own texture again (2026-12-24; overtaken by the last section)

The lesser one's page wears Tripo's own colours now, not a ramp of ours laid by its light and dark: its smoked flesh, its painted-in
light evened. Put right: its indigo has two fifths of its strength (at its own the night's grade keeps it a neon's) and goes half
way to the "charcoal-violet" above. Its feelers and pads, made in code, take that colour and keep their own lights and pale rims.
The Swarm wore Tripo's own skin already; its highlights are held now, its gums are liver red and not magenta, and its feelers,
striking limbs and pads, made in code, are brought to the skin's own bruised grey, no longer a brighter purple beside it.

## Its weight and its sounds (the great form) (2026-12-24)

Of its 10 blows (each phase's taken apart), 5 were quicker than a body of 5.8 m can move; none is now
([docs/BOSS_WEIGHT.md](../BOSS_WEIGHT.md)). The poses are as they were; the pace along them is new. Most changed: `polyp_wind`
lands on frame 39 (was 22), `polyp_gale_burst` lands on frame 12 (was 8), `polyp_lash` lands on frame 39 (was 37).

Heard: the wind it goes by, drawn in and let go; its arms through the air. It hangs in the air and lands nowhere.

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the picture Tripo AI made with its body, on its own unwrap and in full colour (`flying_polyp`, 2048 px a side), on one sheet of 2048 × 2292: 450
texels to the metre where the baked page had 42. The few triangles that no cut could put right, 0.7 % of its surface, wear a picture sampled anew from the
original's own colours (`flying_polyp_laid.jpg`). Cut along the picture's islands, its three levels have 9,278 / 5,000 / 2,458 triangles (they had 5,000 /
2,498 / 1,150); shape, bones, clips and hurt shapes are as they were. The file is 2,025 kB (was 1,005). What no generator made of it, 28 % of its surface, is
painted by its painter, at the new grain and in the colours of what it joins.

`flying_polyp_boss` (the great form) wears the picture Tripo AI made with its body, on its own unwrap and in full colour (`flying_polyp_boss`, 2048 px a
side), on one sheet of 4096 × 2496: 263 texels to the metre where the baked page had 52. The few triangles that no cut could put right, 3 % of its surface,
wear a picture sampled anew from the original's own colours (`flying_polyp_boss_laid.jpg`). Cut along the picture's islands, its three levels have 27,333 /
14,355 / 6,126 triangles (they had 14,000 / 6,800 / 2,998); shape, bones, clips and hurt shapes are as they were. The file is 7,415 kB (was 4,959). What no
generator made of it, 33 % of its surface, is painted by its painter, at the new grain and in the colours of what it joins. Put right on the generator's own
picture, at its full size and no further than this (`tools/creatures/mends/flying_polyp_boss.py`): “their senses did not include that of sight” (The Shadow
out of Time); its sheet keeps “these milky eyes”, and two or three had come with irises of a burning amber and black pupils that looked at one. A film lies
over iris and pupil as over an old dog's, thickest on the great ones: the amber goes out of them, the pupil is a dim place under the milk, and the rays, the
wet and every gleam are still there.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

The painter of the lesser one still paints its feelers and its five pads, which were made in code: they take the body's colour and keep their own lights
and pale rims. The body's violet is the generator's own again, at its full strength.

On the great form the one body Tripo AI made is laid three times, once for each of its sacs. Its feelers, its striking limbs and its pads were made here.
They all take one colour, the one the sacs lean to in their folds, and pale over their ridges. Matched each to the skin beside it, the lowest limbs on its
right had gone as pale as the underside they grow from. Nothing on either form is lit, and the wind ribbons are drawn as before.

The Swarm's eyes came with amber irises and black pupils that looked at one; since 2027-01-02 a milky film lies over them, thickest on the three great ones, and
they are the "milky eyes" of this sheet again. Their rays and their gleams are still the generator's.

Seen and left: the feelers are smoother than the skin they grow from.
