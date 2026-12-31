# The author's words on props, items, dungeons, arenas, light, textures and Tripo

**How to read this**
- `D:n` = `docs/DECISIONS.md` line n. Entries before about line 900 are round-numbered and mostly undated. The clone is shallow, so blame cannot date them; I give the round.
- The log says "he" of the author in places. Use they/them.
- "XDro" and "the author" are the same person.
- **Binds?** is my reading, not the log's. The new request overrides older words where they truly collide.
- I read the DECISIONS entries by grep and by section, not end to end. I checked the subject docs for quotes only, not in full.

## 1. Tripo, textures, retro against realism

| Date | Words | Line | What was done | Binds? |
|---|---|---|---|---|
| 12-24 | "why are you never using the original tripo-made textures and just decimate/bake them ?"; "apply the original textures to all existing 3D models and **formalize this as a standard decision for future projects**. Ensure color consistency across components, particularly for models comprising multiple parts"; "consistent with the established lore, that light interactions are accurate" | D:6882-6893 | 75 of 93 pages repainted with Tripo's painted highlights evened out | Yes, but see the next row |
| 12-24 | "liked the old ones better. revert them again. idk why but I actually **liked all the highlights**.." | D:6940-6976 | 57 of the 75 put back. Rule in `docs/CREATURE_MODELS.md:622-640`: highlights stay; brightness may be set, not hue; pieces made apart are matched to one look; the tale corrects by the least that will do | **Yes.** "Accurate light" does not mean de-lighting the texture |
| 12-27 | "apply the original Tripo textures to all in-game enemies **without baking them**. Instead, apply minor optimizations only where necessary, as the in-game retro filter will handle the remaining stylistic processing" | D:8060-8062 | The horse and car then wore the Studio picture on its own unwrap with every colour kept, no palette (D:8088-8093). Cost 28.4 MB more on disk, about 90 MB of card memory each (D:8109) | Yes on not baking. The new request goes further ("not degraded to a retro aesthetic"), so the reliance on the retro filter is superseded for these assets |
| 12-27 | the chariot is "colored/textured crudely and look flat and out of place" | D:8084 | Causes: a 1024 px page at 256 colours, code-painted parts, vertex lighting, straps wound inside out | The same faults to avoid on props |
| 12-12 | "remove the face budgets and all other budgets and rules that hold back the game's true potential"; later "yes all should go" | D:1260, D:1267 | No caps on faces, draws or files; asset files and dependencies allowed | Yes |
| 12-19 | "remove the audio size limit and other limits that could hold back the game and compromise quality" | D:4455 | Size caps deleted. Creature triangle counts kept "for the retro look" (author: "Keep them", D:4465) | Yes. The kept counts concern creatures only |
| 12-21 | creases "just look a little darker but **not actually going into the material**"; "still flat"; depth "visually apparent from the sides"; parallax "appears to increase the thickness of the creases" | D:1485, D:1515 | Parallax removed; real displacement within 10 m (`shaders/displace.ts`) | Yes: real relief, not painted relief |
| 12-23 | "improve all the textures on all the dungeon outside and inside", "all openworld boss arenas outside and inside", "all open world props (like stones, pillars, etc..)" | D:1915 | Built surfaces repainted (`builtPaint.ts`, `textureBuilt.ts`, `texturePlaces.ts`, 256 texels to 4 m). The PSX pack's surface patterns removed because they stood in the way (D:1917) | Yes. This is the baseline for the "realistic finishes" work |
| 12-16 | none (engineering) | D:1429 | A triplanar PBR pass on the whole world was built, then **reverted the same day**: it "changed the game's material response too broadly" | Precedent. A new PBR pass needs before/after pictures |
| Round 79 | "source the best and fitting PS1 era textures and shaders" | D:790 | PS1 patterns brought in | **No.** Superseded on 12-23 and by the new request |
| 11-03 | "switch the default to 640x360" (it was 800×450 at their earlier wish, D:671) | D:927 | Default 640×360 | Yes, until they say otherwise. Not touched by the new request |
| Round 34 | playtest: creatures and people lose their colour | D:349 | Characters carry alpha 0.75, take 30% of the grade, and skip the realm palette (`shaders/post.ts` `posterize`) | Useful: a precedent for letting Tripo props escape the palette |
| 12-06, 12-07 | Tripo ghoul trial: stop, keep the ghoul. Then "The bosses look ridiculous and not even scary… Try to use Tripo AI for them" | D:2749, D:2934 | Since then the standard way for creatures. Text prompts from the tale's words, never from a sprite | Yes |
| 12-25 | (points of interest) | D:7569 | "Paid generation (Tripo) was not used, for want of an ask" | The ask now exists |

**Limits recorded on Tripo**
- Creatures: "up to five generations a creature from the same prompt… past five, ask the author" (D:3679). Nothing is said for props.
- Whether the author's plan grants commercial use is noted as unchecked (D:2760, D:2948). I found no later note that it was checked.
- The Studio account had **no credits left** on 12-25 and 12-27 (D:7412, D:8091). It has generated since: the HUD eyes, 12-29 (`docs/ASSETS.md:14`).
- The moderator refused prompts that name anatomy, even in a negative (D:3093, D:3181).

## 2. Light levels: a swing with both ends rejected

| When | Words | Line | Result |
|---|---|---|---|
| Round 32 | "too dark and foggy" | D:339, D:341 | Mist thinned |
| Round 58 | "reduce ambient lighting in selected dungeons and corridors so that navigation relies primarily on the player's lantern"; the open world at night "lacks sufficient darkness" | D:661 | Darker. Then "I liked the fog on the open world way more like it was before" (D:671) |
| 11-06, 11-24 | Stairs of Slumber: "dim the lights… significantly", "maximal dense fog… exponentially stronger"; "too overcast and **not eerie and dark enough**" | D:929, D:952, D:957 | Its own realm, darker with depth |
| 12-25 | "review every boss arena and boss room, and make them look significantly better in every way", "except the Ghatanothoa one because it already got a significant upgrade" | D:7514 | 47 places lit, roofed (`data/hallVaults.ts`) and floored. Halls had stood at 0.02 to 0.04 mean luma |
| 12-28 | "most of the redesigned boss rooms and arenas are **excessively bright now**, which diminishes the intended horror atmosphere"; missing contact shadows make "assets, walls, props… detached and incongruous" | D:8150 | Halls .163 to .067, courts .206 to .114. Grounding pass and real shadow casters |
| 12-31 | "Significantly Improve the overall lighting and shadows in every way" | D:9356 | "Light is moved, not added": mean brightness kept, low moon, windowed rooms |

**Binding targets** (`docs/BOSS_PLACES.md`, "How a place is lit", from line 59)
- Whole picture .07 to .15 luma with the horror standing there. An empty hall at .045 and over is a dark room; under .04 it is a hole.
- One beam on the fight, one fire at the far side, one or two small fires of another temper, the rest dark.
- An over-pale floor is darkened, not lit less.
- **No rim light**: turned down three times (D:8240, D:9364).
- "The dungeons' dark is liked" (D:9203).
- New Tripo props must cast shadows and pass the grounding pass, or the 12-28 complaint returns.

## 3. Dungeons

| When | Words | Line | Done / binds |
|---|---|---|---|
| 11-06 | "improve every dungeon 3D model drastically in every way that it visually fits best for the lore that is housing the boss"; "improve boss room… more distinct to the others and more fitting to lore ... keep the outside boss arenas unchanged" | D:932 | Own pillars, frieze and roof per dungeon. The "unchanged" clause is long superseded |
| 11-24 | Stairs of Slumber: 44 foes "nearly impossible without sprinting"; then six was "way too few… **15-25 total**" | D:952, D:955 | Now nineteen |
| 11-24 | the stairs "way more lore accurate" | D:956 | Seventy and seven hundred steps are the tale's own count: do not add floors or shortcuts there |
| 11-26 | "do the absolute best you can do for 2., dont give up till the whole game is overhauled and correct" | D:972 | Loops, barred shortcuts, drops, ambushes (`docs/LEVEL_DESIGN.md`) |
| 11-29 | terrain "excessively flat"; dungeons "lack visual interest and uniformity, with **many appearing identical**", "incongruous and poorly integrated into the environment", insides "**repetitive**" with no "regional distinction" | D:1124 | Skins and shells. The new request is the same complaint, about shape this time |
| 12-14 | "remove the **neon trim** and the snowflakes" | D:1370 | Glowing wall strips and symbol bands gone, even lore ones asked for earlier. **Never return** |
| 12-14 | "the entrance and door carvings should be enhanced, not deleted" | D:1372 | Runes that wake as one nears. Keep |
| 12-14 | "glyphs engraved into the material, not black-rimmed boxes; less aligned, historically authentic" | D:1374 | `render/inscribe.ts`. Binds for new pieces |
| 12-14 | checkerboard floor "repetitive and lacked aesthetic appeal" | D:1379 | Irregular masonry |
| 12-22 | "windows are clipping into furniture and doorway"; "a floating stone above the door"; "the transition between floors looks bad"; flickering doorframe | D:1661, 1669, 1676, 1681 | Room ledger, door sills, audits. All binds |
| 12-23 | "props clipping into others in waite's dungeon"; "weird props on the wall in the witch house… out of place and crude" | D:1920-1921 | Furniture yields to a room's own things |
| 12-23 | barrows' outsides: "make those dungeons look way better from the outside, because they look **crude**" | D:1647 | One hill per dungeon. Growing a dungeon means redoing its hill |
| 12-25 | "in some dungeons or POIs the enemy density is too high and can be frustrating" | D:7939 | At most two foes in a corridor, stair, well, pit or bridge; three in a hall; no more than two held rooms in a row (`docs/LEVEL_DESIGN.md`, `data/crowdTuning.ts`, `tests/crowds.test.ts`) |
| 12-27 | "high density of enemies at points of interest (POIs) results in frustrating combat encounters" | D:8245 | Guards 2 at the university and in Arkham, 3 elsewhere |

- **Density tension.** The new request wants dungeons "populated with lore-appropriate enemies". Satisfy it with more rooms at the same per-room measure, not thicker rooms.
- **Lifts and ladders.** I found **no** earlier author request for either. "Lift" today means shortcut doors named so (the Library, Akeley's farm). Vertical travel is unclaimed ground.
- **Dungeon length.** I found no complaint that dungeons are too long or too short. The only related words are the Stairs' "nearly impossible".

**Traps** (`docs/LEVEL_DESIGN.md`)
- Doorways sit at the middle of a side, by rule.
- A boss's hall has one doorway.
- `tests/levelDesign.test.ts` pins rooms that people describe in dialogue: the Witch House's landing sign, Tsath's stair and span, Akeley's Mi-Go cities, the Ultimate Void's span, Pnakotus's reading hall.

## 4. Boss halls and arenas

| When | Words | Line | Binds |
|---|---|---|---|
| Round 61 | arenas "lack compelling visual direction… completely reimagined to align more closely with thematic and narrative elements… **externally and internally**; external assets… royalty-free" | D:709 | Yes |
| Round 72 | "replacing the corresponding assets, **not just adding alongside**"; "eliminate legacy props such as the lanterns, which are inconsistently positioned… ensure consistent, **intentional decoration**" | D:769 | **Yes, and it is the pattern for this job**: delete what is replaced |
| Round 68 | "remove all traps from all paths that lead to bosses" | D:738 | Yes for the courts' ways. Dungeons do have fair traps |
| Round 73 | Outer Gods moved to space; "progressively more incomprehensible dimensions… visually striking and meticulously polished while remaining faithful to the established lore" | D:771 | Yes |
| Round 78 | "remove all of the mist rings from all boss areas" | D:782 | Yes: mist stands only in the gate |
| 11-07 | "if this is how the floor sigils look, **remove all of them**" | D:933 | Yes: no glowing ground sigils. Built inlay stays |
| 11-28 | "every boss arena is modeled accurately and redesigned… lore-accurate and visually superior" | D:1013, `docs/BOSS_PLACES.md:157` | Yes. Each planner header says what is text and what is design |
| 12-14 | "**no invisible barriers** far inside the boss arenas; let players explore all of each arena, and every asset accurate collision" | D:1373 | Yes |
| 12-14 | "too many lanterns; a single central lantern should remain post-combat" | D:1375 | Yes (the Haunter's hall) |
| 12-28 | "remove the recently implemented new prop over azathoths arena, it **blocks the view on the black hole/star**" | D:8384-8388 | **Yes. "Do not hang anything over this court again"** |
| 12-23, 12-25 | Ghatanothoa's hall exempted as already upgraded; pyramid and two fire bowls taken out to open the floor | D:5606-5616, D:7514 | Approved work: replace only with care |
| 12-29 | "silver vials in boss rooms should only spawn after a boss is killed… more visible… a **fancy new model and floating animation**" | D:8458 | Yes: any new vial keeps the rise, float and timing |
| Round 33 | "the castle drawn over the hills" | D:348 | Far-land draw order |
| 11-23 | far land "out of the place and not immersed, merged or blended enough"; "I liked the glow of the city before" | D:950 | Yes, for monumental backdrops |

## 5. Props, points of interest, loot, breakables

| When | Words | Line | Binds |
|---|---|---|---|
| 11-07 | "significantly increase the variety of every reoccurring generated 3D asset… over every region" | D:935 | **Yes.** One Tripo mesh for each kind would regress this. `data/propLooks.ts` holds 11 rock, 5 headstone, 4 pillar and 3 monolith forms, weighted over 19 regions |
| 11-23 | "comprehensive review of all props… realism through increased detail"; "more varied and distinct from each other"; "do the same for the dungeon props and arena sets" | D:947, D:948 | Yes |
| 11-25 | jars on shelves "have too much glow of its own and stick out too much even far away" | D:964 | Yes: no self-lit props |
| 11-26 | shelves "not attached to anything properly… scan every dungeon for similar issues" | D:978 | Yes (`world/wallFlush.ts`) |
| 12-12 | "a comprehensive audit of all procedural assets"; "regional alignment and fit" | D:1268 | `tests/assetAudit.test.ts` |
| 12-23 | resting stone: "i dont like the new star pattern… it looks cheap" | D:1930 | Plain old stone, its sign only |
| 11-28 | buildings "visually striking and impressive", with enemies and/or loot; "make sure they never look out of place" | D:1030, D:1031 | Yes; no monument repeats a subject |
| 12-25 | "Make every open-world POI and their props look significantly better in every way" | D:7555 | 146 places have scenes: replace piece by piece, keep the compositions |
| 12-23 | "make sure the mounts don't get stuck so often anymore on small props" | `docs/MOUNTS.md:144` | Yes: colliders must not grow |
| 11-29 | keepsakes: "one-of-a-kind things per realm that change how you play" | D:1065 | Eleven keepsakes; their functions stay |
| 12-28 | "diverse range of loot drops"; "make the new loot more visible"; then "make the flames/lights **dithered and more subtle**" | D:8116, 8787, 8806 | Yes: both visible and quiet. The corpse-light is measured |
| 12-28 | "integrate **destructible environmental props governed by a physical realism simulation, with a 50% probability of containing loot**" | D:8977, D:9028 | **Yes.** 1,319 breakables (`src/data/breakables.ts` `FORM_OF`, `breakableStock.ts`). They break from the drawn triangles into staves and boards (`render/breaks/`). State is saved by place |
| 12-30 | lantern: "octopus's arms… too much… more subtle (e.g. lovecraftian engravings or so)"; "NOO I liked the scales"; "no octopus"; "save a copy of the lamp so I can go back to it" | D:8961-8965 | Yes: engraved, not stuck-on tentacles. Keep the old version recoverable |
| 12-31 | "visible crude square patches on house doors" | D:9271 | Houses are out of scope now; same fault class |

## 6. Lore, licences, performance

- **Lore.** "everything should be highly lore accurate, **don't invent anything**" (12-04, D:2467). Amended 12-07: "If literally nothing-almost nothing is described… you may invent things but **only if they are fitting**" (D:2861). List inventions as "Invented, fitting".
- **References.** Before a boss's first generation, at least ten reference pictures, synthesised into one design (12-18, `docs/CREATURE_MODELS.md:609`). Written for bosses; sensible for great architecture.
- **Licences.** CC BY accepted with credit since round 72 (D:769). Packs 07 and 41 are barred, and `tests/bossPlaces.test.ts` holds it. Every Tripo asset needs its words and task id in a CREDITS file.
- **Performance, all from the author.**
  - "from 40-60fps to 20-25fps, please fix the performance **without compromising quality**" (12-22, D:1587).
  - "The game is really laggy now after the gore and ragdoll update" (12-30, D:9221).
  - "make sure it doesn't affect FPS a lot" (snow, D:2048).
  - Lesson at D:1592: triangles smaller than a pixel block were the cost, and the software renderer hid it. Dense Tripo props carry exactly this risk.
- **Download size.** I found no words from the author about the game's size. `public/` is 770 MB now: music 277, creatures 211, audio 149, voice 65, mounts 37. `src/data/models` is 3.8 MB, inside the bundle.
- **The spec is stale on look.** `docs/SPEC.md:28-48` still says "nearly colorless", palette quantisation and vertex snapping. The newer words win; correct it as you pass.

## Never do this again

1. Even out, repaint or palette-crush Tripo's textures or highlights.
2. Light a boss place evenly, or leave it a black hole.
3. Hang anything over Azathoth's court.
4. Neon trim, glowing symbol bands, glowing floor sigils, self-lit shelf goods, mist rings, rim light.
5. Props that float, clip, stand off their wall, flicker in one plane, or cast no shadow.
6. Add beside the old asset instead of replacing it.
7. Invisible walls in arenas; traps on the ways to bosses.
8. Crowds: more than two foes in a corridor or three in a hall.
9. One model repeated across realms.
10. Stuck-on octopus or tentacle ornament on objects.
11. Mend one complaint into its opposite, or strip a liked detail along with a disliked one (D:8965).
12. Invent against the tale.

## They loved this, keep it

- Tripo's painted highlights (D:6942).
- The open world's coloured mist (D:671) and the dungeons' dark (D:9203).
- The far city's lit windows (D:950).
- Carvings that wake on doors and gates (D:1372).
- The lantern's scales and engraved drawings (D:8963-8965).
- The see-through portals: "should still have the cool lookthrough effect" (D:8497).
- The black hole over Azathoth (D:8384).
- Ghatanothoa's hall (D:7514).
- The wild star spin, at very low sanity only (D:963).
- The Stairs of Slumber at 15 to 25 foes, foggier and darker with depth (D:952-957).