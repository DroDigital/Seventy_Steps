# Boss arenas and boss halls: what stands, what is missing

**How I measured.** I bundled the game's own pure planners (`worldLayout()`, `regionPlan()`) outside the repo and read the numbers off them. No repo file changed, and I ran no tests, no server and no pictures. "Empty/isolated" below is therefore judged from counts, code and docs, not seen in the game. Quotes come from the repo's planner and room headers unless marked **[mem]** (my memory of the tale: check before use).

## 1. The shape of it

- There are 51 boss spawns: **20 open arenas** (21 horrors, Nug and Yeb share one) and **28 dungeon halls** (30 horrors: Keziah + Brown Jenkin and Dagon + Hydra share).
- **Every open arena is one walled court with one gate and nothing to explore.**
  - Foes posted inside the walls: **0 in all 20**.
  - Gate to the edge of the fight ring: 18 m (Hastur 21).
  - There is no second room, floor, roof or enterable building. BOSS_PLACES says "a chapel is a solid mass whose doorway is drawn, not walked".
- **The approach** is a straight 150 m strip out from the gate (`WAY = {out: 3.6, length: 150}`, `src/world/arenaWay.ts:23`). It has paired waymarks and 3-4 spoken omens (`src/data/arenaWaysEarth.ts`, `arenaWaysBeyond.ts`, `arenaOuter.ts`), and 0-5 ordinary foes.
- **Bug: the arena guards are never placed.**
  - `src/world/planSpawns.ts:199` calls `group(a.x, a.z, 3 + Math.floor(rng() * 2), a.radius + 7, a.radius + 14)`.
  - Since round 63 that band lies inside the court. `clear` refuses any point within 1 m of a pad, so every try fails.
  - The file header still promises foes "guarding … the approach to every boss's ring".
  - Fixing it draws differently from the region's random stream and can move later posts. Add guards by hand instead, as monuments do.
- **Every boss hall but one is the same box**: 48 × 48 m (`wide: true`, 3×3 cells of 16 m), fight ring 23 m, one doorway. The exception is Curwen's pit (16 m, ring 7).
- 19 halls have a raised roof (`src/data/hallVaults.ts`, crown 8.6-33 m). 9 have no entry there: `dunwich_horror, father_dagon, shoggoth, tsathoggua, high_priest, great_ones, ghatanothoa, rhan_tegoth, umr_at_tawil`.

## 2. Where it lives

| What | File |
|---|---|
| Positions, radii | `src/data/sites.ts:67` `arena(bosses, x, z, radius)`; radius is floored at `MIN_ARENA = 24` (`arenaStyles.ts:22`), so Yig's written 20 and Martin's 16 are really 24 |
| Shell data | `House` in `data/arenaHouses.ts` (`wall, height, thick, tower, gate{width,height,flank}, reach?, bailey?, basin?, river?, place?`); entries in `arenaHousesEarth.ts`, `arenaHousesBeyond.ts`, `arenaOuter.ts` |
| **What you actually see** | `src/world/places/<name>.ts`, one planner each, 2,714 lines in all. `PlaceFn = (court: Court, house: House) => Layout`; `Layout {outline, ahead, outer?, rods?, living?, signals?, seats?, under?, dry?}` (`world/enclosurePlace.ts`) |
| Building kit | `world/placeKit.ts` `makeCourt`: frame is `a` ahead, `c` to the left; `Put`, `Run`, `BuiltPut`, `FloraPut` |
| Non-`place` shells | `enclosureBasin.ts` (Colour), `enclosureRiver.ts` (Black Man); their pieces come through `EXTRAS` / `enrich` |
| `data/arenaSets*.ts` | Almost empty since round 72: ground, air, candle and at most one `heart` |
| Assembly | `world/arenaPlace.ts` `placeArena` |
| Gates | `data/gateStyles.ts`, `render/gateRig.ts`, `render/gateViews.ts`; mist wall in `world/gatePlan.ts` |
| Halls | `data/hallSets{Earth,Far,Lairs}.ts` → `world/hallSet.ts`; pillars, walls, roof in `data/hallLore.ts`, `hallLoreLairs.ts`; room builders in `render/lore/*` (render only, no colliders) |
| Light, floor, sound | `keyLights*`, `courtLooks`, `courtFloors`, `arenaMists`, `data/places/arenas.ts` (sounds sit at fixed bearings from the gate: move a well and its sound stays behind) |
| Horizon | `data/skylines.ts`, silhouettes per region |

## 3. The 20 open arenas, most empty and isolated first

- **Ring** = fight radius. **Court** = m² inside the walls.
- **Solids** = colliding pieces standing inside, and per 1,000 m².
- **Lane** = foes in the 150 × 50 m before the gate.
- **Ranking** = solids per 1,000 m², adjusted for lane foes, neighbours, skyline and whether the text gives a building that is missing.

| # | Boss (`place id` if different), realm | Ring / court | Solids | Lane | The tale's place | Stands now | Round it | Verdict | Structure the tale gives |
|---|---|---|---|---|---|---|---|---|---|
| 1 | azathoth, court_centre | 44 / 11,199 | 23 (2.1) | 0 | "black throne … at the centre of ultimate Chaos"; "inconceivable, unlighted chambers beyond time" (Dream-Quest) | Low wall, 13 dancers, 24 m throne, seven rock arms | No skyline; one stone circle at 128 m | **Empty, isolated** | Spiral of colossal roofless chambers winding in to the throne. **Nothing may hang over the court** (author, 2026-12-28: it hid the black hole) |
| 2 | daemon_pipers, piping_dark | 24 / 3,416 (smallest) | 8 (2.3) | 1 | "half-seen columns of unsanctified temples that rest on nameless rocks beneath space" (Nyarlathotep) | Ring of flutes, 4 giants, columns | Listening Horn 92 m | **Empty.** The docs themselves call it "only a little better" | The unsanctified temple: colonnades, drum halls, organ lofts |
| 3 | nyarlathotep, court_centre | 30 / 6,543 | 51 (7.8) | 0 | The onyx castle; "the wide lane betwixt the two columns" (Dream-Quest); the Black Pharaoh's temple (Haunter) | 5 m wall, slaves, pylon façade 24 m, seated stone watchers | No skyline | **A hall that is not a hall** | Walk-in pylon, hypostyle hall, throne-room |
| 4 | zkauba, beyond | 24 / 6,083 | 15 (2.5) | 2 | "bizarre metal towers", "labyrinths of inexplicably fashioned metal", "primal tunnels" of the bholes (Silver Key) | Panels, pylons, suns, lab at the back | Landmark 120 m; land ends 36 m behind | **Isolated yard** | Yaddith's terraced city above, bhole tunnels below |
| 5 | yog_sothoth, spheres | 34 / 9,113 | 28 (3.1) | 2 | "Yog-Sothoth is the gate" (Dunwich); no place beyond it | Crystal walls, rings, globes, arches | Outcrops, circles | **Isolated** (text gives no building) | Nested gates, each opening on another precinct |
| 6 | ancient_ones, pale_lattice | 24 / 6,110 | 17 (2.8) | 1 | "oddly curved line" of hexagonal pedestals; "a titan arch" | Hexagon court, 9 pedestals, 46 m arch | Circle 119 m | **Isolated** | Amphitheatre of pedestals up to the arch |
| 7 | other_gods, cloud_summit | 24 / 4,896 | 18 (3.7) | 4 | "rises like a rock statue in a silent temple"; "Cyclopean symbol fifty cubits wide"; Barzai's **climb** | Crags, spires, eclipse, on flat levelled ground | Hermitage and Gods' Stair at 116 m | **No mountain to climb** | A multi-level ascent of the peak |
| 8 | nug (+yeb), kn_yan | 24 / 6,318 | 54 (8.5) | 0 | Only named: temples of "Yig, Tulu, Nug, Yeb" (The Mound) | Two solid 31 m pyramids, porches, slime channels | Blue terrace 101 m | **Isolated**, pyramids not enterable | Twin temples you walk through, joined by the gallery |
| 9 | cthulhu, rlyeh | 48 / 15,651 | 36 (2.3) | 5 | "hideous monolith-crowned citadel"; "titan oozy blocks which could have been no mortal staircase" | Leaning slabs, 25 m door, 89 m monolith behind | Two city skylines, titan | Grand but **a façade over an open floor** | The climb over the corpse-city to the door |
| 10 | hastur, yuggoth | 26 / 8,393 | 29 (3.5) | 1 | Chambers: "the towers of Carcosa rose behind the moon"; lake of Hali | Theatre bowl, stage, towers, lake as a sheet | Towers skyline, 13 tall props | Theatre stands **without its city** | Carcosa's streets, foyer, backstage, royal boxes |
| 11 | yig, kn_yan | 24 / 4,674 | 55 (11.8) | 2 | "a lone huge mound"; drums that "pounded ceaselessly" (Curse of Yig) | Serpent coil wall, 39 m cobra, shrine, cabin | Ruins about 103 m | Somewhat isolated | Interior of the mound, a snake-temple under the coil |
| 12 | shub_niggurath, black_wood | 32 / 5,951 | 43 (7.2) | 3 | No place given; "near the closed mouth of the cave" (Whisperer) | Trunk ring, 30 m horns, cave mouth **shut** | Black altar, mother tree, groves | Well surrounded, no depth | Open the cave: root warrens to the grove |
| 13 | bokrug, dreamlands | 24 / 10,016 | 44 (4.4) | 1 | "grey stone city Ib"; Sarnath's "green stone sea-wall", palaces and towers | Quay, lake, Sarnath as backdrop up to 57 m | **Nothing within 130 m** | Fine inside, **isolated outside** | Ruined Sarnath (palace, Zokkar's gardens, temple) before the lake |
| 14 | colossus_pyramids, pnakotus | 26 / 9,785 | 89 (9.1) | 1 | Hall "of Cyclopean columns"; "great black aperture … flanked … by two giant staircases" | Colonnade, 20 m black doorway (not enterable), Sphinx, pyramids | Maze, polyp pit about 118 m | Full court; the tale is **underground** and this is open sky | The descent under the gateway temple to the hall |
| 15 | medusa_gorgon, dunwich | 24 / 5,751 | 75 (13.0) | 4 | House "with two and a half stories and a great Ionic portico" (Medusa's Coil) | Burnt shell across the back | Only a grove at 109 m | Isolated as the tale has it, but the house is a front | A house to walk: rooms, attic studio, lime cellar |
| 16 | martins_beach_horror, innsmouth | 24 / 6,400 | 81 (12.7) | 1 | "cliff-perched Wavecrest Inn", hotel wharf | Beach, cottages, inn as an ornament | Camps, Devil Reef; land ends 32-43 m off | Not empty | The inn, its cliff and the floating museum |
| 17 | black_man, arkham | 24 / 9,158 | 139 (15.2) | 3 | "moss-grown rows of grey standing stones" on the island (Witch House) | River, ford, eight rows of stones | Camps, ruin | Not empty | None: open ground is right |
| 18 | edward_hutchinson, providence | 24 / 6,863 | 73 (10.6) | 3 | "on a crag in the dark wooded mountains"; "Must digg deeper" (C. D. Ward) | Curtain wall, gatehouse, donjon to 63 m, dig, lab | One civic site at 109 m; land ends 25 m left and back | Not empty, but **the one true castle and you cannot go in** | Castle Ferenczy: wards, donjon floors, vaults |
| 19 | simon_orne, providence | 24 / 6,399 | 176 (27.5) | 4 | Night-robbed burying grounds; Nadek's house in old Prague [mem] | Graves, tomb house, crypts, jars | Camp, mill, Festival, graveyard | Not empty | Crypts under the tomb house |
| 20 | colour_out_of_space, arkham | 24 / 6,172 | 164 (26.6) | 2 | Gardner farm, well, barn, orchard | All of it, dam and spillway | Ruin, graveyard, camps | Not empty; the best of them | House and barn made walkable |

**Best return for the author's words:** Hutchinson (castle), Cthulhu (citadel), Colossus (under the pyramids), Bokrug (Sarnath), Nyarlathotep (onyx hall), Hastur (Carcosa).

**Free land from the wall out, in metres** (another site or the land's edge stops it):

| Arena | Front | Back | Left | Right |
|---|---|---|---|---|
| Hutchinson | 119 | **25** | **25** | 73 |
| Cthulhu | **55** (its sign) | 107 | 92 | 286 |
| Hastur | **42** (sign) | 76 | 119 | 288 |
| Yig | **23** (sign) | 67 | 203 | 66 |
| Martin's | 89 | 43 | 300+ | 32 |
| Colossus | 300+ | 40 | 300+ | 109 |
| Bokrug | 300+ | 98 | 300+ | 190 |
| Zkauba | 130 | 36 | 81 | 300+ |
| Orne | 170 | 53 | 300+ | 101 |
| Nyarlathotep | 283 | 137 | 94 | 98 |
| Azathoth | 269 | 123 | 98 | 91 |
| The rest | 129+ | 27+ | 68+ | 58+ |

## 4. The 28 halls

"Way" = rooms and foes on the shortest first way in (shortcuts still shut). "All" = rooms / foes in the whole dungeon. Only Leng's hall holds an ordinary foe beside its boss. None is isolated in a field, but all share one square plan.

| Boss, dungeon, realm | Way | All | The tale's place, as the repo builds it | Verdict → structure |
|---|---|---|---|---|
| shunned_house_entity, `shunned_cellar`, providence | **2 / 0** | 11 / 8 | 135 Benefit St cellar, "white fungous growths" | **No approach**; the upper house can be skipped |
| whisperer, `akeley`, vermont | **2 / 0** | 16 / 10 | Akeley's study, chair in the "darker corner" | **No approach**; the whole mine can be skipped |
| umr_at_tawil, `ultimate_void`, beyond | **3 / 1** | 10 / 7 | Pedestals "in a vast semicircle", Ultimate Gate | **Thin** → long gulf of gates |
| curwen_pit_thing, `curwen_catacombs`, providence | 3 / 2 | 17 / 13 | Wells "capped with pierced slabs" | Small by design; keep it a pit |
| keziah_mason + brown_jenkin, `witch_house`, arkham | 4 / 2 | 17 / 14 | Gilman's garret, slanting north wall | 48 m garret; add wrong-angled space beyond the slant |
| rhan_tegoth, `migo_cities`, yuggoth | 10 / 9 | 16 / 13 | "great tiers of terraced towers built of black stone" | **All on one floor** → tower ascent |
| great_ones, `ulthar_kadath`, dreamlands | 13 / 8 | 20 / 17 | Onyx castle, "towers on towers" | **One room is all of Kadath** → a full castle; top candidate |
| high_priest, `ulthar_kadath`, dreamlands | 8 / 6 | same | "windowless" monastery of Leng, domed | One hall → labyrinth monastery |
| ghatanothoa, `risen_rlyeh`, rlyeh | 10 / 7 | 20 / 13 | Temple atop Yaddith-Gho, trap-door (Aeons) | Boss 20 m tall in a 23 m ring. Author has asked for this hall to be left out of past reworks |
| tsathoggua, `tsath`, kn_yan | 11 / 8 | 16 / 13 | N'kai, "stone channels" of slime | Grow to a cavern; deeper than its -4 m |
| shoggoth, `elder_city`, mountains | 11 / 7 | 16 / 9 | Five-pointed towers, tunnel to the sunless sea | Grow the abyss |
| flying_polyp, `archives`, pnakotus | 9 / 5 | 16 / 10 | "titanic" curved-top blocks, trap-doors | Sealed vault far below, sloping ramps |
| father_dagon + mother_hydra, `yhanthlei`, innsmouth | 10 / 6 | 15 / 9 | "Cyclopean and many-columned", palaces | Palace is a backdrop → enter it |
| haunter_of_the_dark, `starry_wisdom`, providence | 9 / 8 | 18 / 13 | Tower room, windowless steeple | Good; four levels, crown 33 m |
| joseph_curwen, `curwen_catacombs`, providence | 9 / 8 | 17 / 13 | Great pillared hall, altar, formulae | Colonnaded hall, round vaults |
| dunwich_horror, `sentinel_hill`, dunwich | 8 / 4 | 16 / 10 | "tall stone pillars", "table-like rock" | Open summit; irregular outline |
| wilbur_whateley, `whateley_farm`, dunwich | 8 / 5 | 12 / 6 | Upper storey gutted to "a single huge chamber" | Fits |
| the_outsider, `outsider_crypt`, hub | 8 / 6 | 12 / 7 | "infinitely old and infinitely horrible"; black tower | **Castle hardly there**: two levels, no tower climb |
| charles_le_sorcier, `alchemist_cellars`, hub | 7 / 6 | 10 / 8 | Château's "fallen towers", nitrous passages | **Cellars without a château** above |
| dr_munoz, `munoz_rooms`, hub | 7 / 5 | 12 / 8 | Brownstone with stucco cornices | Fits; hall too large |
| the_hound, `hound_churchyard`, arkham | 7 / 5 | 10 / 5 | Dutch churchyard; museum "far, far underground" | Add the underground museum |
| the_unnamable, `deserted_house`, arkham | 8 / 5 | 12 / 7 | Attic window | Fits |
| voice_in_the_tomb, `swamp_tomb`, arkham | 7 / 5 | 10 / 6 | Stone steps into the black | Needs far greater depth than -5 m |
| ephraim_waite, `waite_house`, innsmouth | 8 / 6 | 12 / 7 | Locked library, cellar | Fits |
| lilith, `red_hook_vaults`, providence | 9 / 7 | 12 / 8 | Church dance-hall, canal, "avenues of limitless night" | Arcades walkable |
| terrible_old_man, `old_man_house`, providence | 6 / 4 | 9 / 6 | Kingsport house, bottles | Smallest dungeon; intimate is right |
| hypnos, `sculptor_studio`, dreamlands | 7 / 7 | 11 / 8 | Studio atop an ancient tower | Tower of two levels → more storeys |
| zann_window_thing, `rue_dauseil`, beyond | 8 / 4 | 10 / 4 | Steep street, leaning houses, garret | Fewest foes; street steeper |

## 5. Rules the tests hold

| Rule | Where |
|---|---|
| Every arena has a house and vice versa; `front` lies along an axis | `arenaHouse.test.ts` |
| No collider within `radius - 1` of the centre; straight line gate → centre clear by 0.45 m, sampled every 0.5 m | `bossPlaces.test.ts:60` |
| Gate within 0.6 m of the wall line; every piece within **40 m** of the wall line; whole place under **260 × 260 m** | same |
| ≥3 emitters of ≥2 shapes; no two places made of the same models; packs credited | same |
| Flood fill: sealed gate → no way in anywhere; open gate → reaches the stake | `enclosure.test.ts` via `world/closure.ts` |
| Walls ≥5 m (a river kerb ≥1.2); stake at `radius + 10.5`, on dry ground, ≥3.2 m inside | `arenaHouse.test.ts`, `STAKE`, `HOUSE.margin` |
| Set pieces: none solid inside 0.78 of the radius except a `heart`; lane half width 2.6 m; 2.5 m gaps | `arenaSets.test.ts`, `SET_RULES` |
| Way ≥149 m, straight, on the axis, not a road, no hazards, ≥2 omens | `arenaWays.test.ts` |
| Only martins, cthulhu, bokrug, yig, nug shape ground (`SHAPED`); pads clear of ring, gate, stake, candle | `placeGround.test.ts:24` |
| Sites may not overlap (a place counts as its full `rect` + 2.5 m) and must stay 6 m inside the region | `validateWorld.ts:104` |
| Halls: solids outside 0.78 of the ring, 0.9 m off walls and pillars, 8 m of clear floor at doors, nothing above the roof | `hallSets.test.ts`, `HALL` |
| A boss room keeps **exactly one doorway**, no links; every hall has its own lore | `dungeonLinks.test.ts:78`, `hallLore.test.ts` |
| Every boss stays in its ring, can be reached by the bot, and can use every attack in that radius | `bossStand.test.ts` |
| Wakes at the ring; fog holds the player to the court's walls; mist only in the gate; nothing sees across it | `bossArena`, `fogGates`, `gates` tests |
| Light: pool at the fight, way in under 0.45 of it, no anomaly hues | `bossStages.test.ts` |
| Camera: lens inside ceilings and walls, whole colossus framed; no rule about arenas themselves | `cameraModes.test.ts`, `cinema*.test.ts` |
| Crowds: 3-5 foes within 16 m, 6-10 within 40 m by region; a room holds at most 2, a hall 3 | `docs/LEVEL_DESIGN.md` |

## 6. Traps

1. **`house.gap` is the fight's floor**, not just the wall. `bossArena.holdInVeil`, boss sight and the fog all use it. Put a complex inside the outline and the boss may roam it, with the veil closing at the outer gate. Build the complex **before** the present gate as a second enclosure, or split `gap` into fight floor and precinct.
2. **Open ground has one height per (x, z)** (`CollisionWorld.ground: HeightFn`, `world/colliders.ts:88`). Terraces work through `Layout.under` pads. Walking under or over a floor does not, so real storeys need the layout engine or a dungeon.
3. The cheapest route to an explorable complex is a **dungeon whose last room is the arena**. The boss's id, `boss:<id>` save key, quests, `regions.ts` `bosses` and `lead.ts` must still resolve.
4. A precinct in front collides with the 150 m way, its test, and the nearby signs at Yig, Hastur and Cthulhu. Moving a sign moves roads and the arena's `front`.
5. Raising feature or prop counts re-lays the region's random stream (DECISIONS 2026-11-28).
6. `tests/bossPlaces`, `placeGround` and `arenaWays` encode today's shape. They must be rewritten on purpose, not loosened.
7. Author's standing words on arenas:
   - no puzzles or locked gates (round 69)
   - no traps on the ways (round 68)
   - no ring of mist (round 78)
   - no invisible barriers (2026-12-14)
   - no stray lanterns (round 72)
   - dark, not bright (2026-12-28)
   - nothing over Azathoth's court (2026-12-28)
8. `colour_out_of_space` and `black_man`, plus the hub and Arkham halls, ship in the **demo** (`demoContent.ts:32`).
