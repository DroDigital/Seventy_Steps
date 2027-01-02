# Level design: the dungeons as Souls levels

Round 127. The request was: "do the absolute best you can do for 2.", which was the second point of a review: *design the dungeons the way Souls levels are designed*.

Before this round, every dungeon was a tree of rooms. Each room had one way in, from its parent. Going deeper meant walking every room back again, and nothing ever opened behind you. Souls levels work the other way round:

- the way on winds forward and **folds back** on itself;
- a door that was barred on the way in **is opened from the far side**, so the next run is short;
- a **ledge** can be dropped from but never climbed;
- something **lies in wait** where the room invites a careless step;
- through a **window** you see a place you have not reached yet.

This document covers six things:

- [the vocabulary](#the-vocabulary): how to write each of those five things;
- [the rules the layout enforces](#the-rules-the-layout-enforces);
- [how thick the enemies stand](#how-thick-the-enemies-stand), in the dungeons and on the land;
- [the open ground](#the-open-ground) between the places, and who is met there;
- [the audits](#the-audits) that keep every dungeon honest;
- [the 28 dungeons](#the-28-dungeons), one line each.

## The vocabulary

The room tree is kept as it was: `room(...)` in `src/data/roomBuild.ts`, each room with its `from` and its `dir`. The second ways are listed after the rooms, as `links`.

```ts
links: [link('passage', 'crypt', 'shortcut'), link('pantry', 'sump', 'drop'), link('balcony', 'aisle', 'window')],
```

| Kind | What it is | Who walks it | Code |
|---|---|---|---|
| `open` | A second doorway between two rooms: a loop. | Both ways. | `world/dungeonLinks.ts` |
| `shortcut` | A doorway shut by a door barred on `from`'s side. Press E at the bar ("lift the bar", "draw the bolt" or "throw the lever", by its kind) to open it for good. From `to`'s side the door rattles and holds ("Barred from the other side"). | Once opened, both ways. | `world/shortcutPlan.ts`, `systems/shortcuts.ts`, `render/shortcutViews.ts`, `data/shortcutLooks.ts`, `data/shortcutSounds.ts` |
| `drop` | A doorway on a ledge 1.2–2.4 m over the lower room, `to`. The ledge's face is a wall from the lower floor up to the doorway's sill. | Down only. | `world/dungeonWalls.ts`, `systems/drops.ts` |
| `window` | A barred opening (a grate) between two rooms, 1.1 m to 2.7 m high, whose floors may stand up to 3.2 m apart. | Nobody: it is for seeing through. | `world/dungeonWalls.ts`, `render/grateShape.ts` |
| `lurk` | Foes on a room (`lurk: ['ghoul']`). They are laid hidden, cannot be targeted or locked on, and spring at an investigator within `AMBUSH.reach` (4.2 m) whom they can see, or who brushes within 2.2 m of them. | — | `systems/ambush.ts`, `render/lurkFx.ts`, `world/roomFurnish.ts` |

More on shortcuts and drops:

- **Persistence.** An opened shortcut is kept in the save as `cut:<dungeon>:<from>><to>` in `ow.told`, so the save format does not change. A new journey (NG+) bars every door again: `cycles.ts` carries hints and finds, nothing else.
- **The seal.** While a door is barred, its collider fills the doorway. It is taken out of the world `SHORTCUT.solidFor` frames after the bar is lifted, once the leaves have swung well aside.
- **The door's look.** It follows the kit of the `from` room:
  - plank kits: a beam across the door;
  - grille kits: a bolt;
  - slab and membrane kits: a lever;
  - curtain kits: a bronze grille;
  - kits with no door: an iron gate.
- **Falling.** Inside a dungeon, a body whose ground falls away by more than `DROP.snap` (0.6 m) in a step keeps its height and falls to the new ground with gravity `DROP.gravity` (22). It lands with `Dropped` (heard and felt from 1.6 m). A teleport or a rising sets the body down where it is put; it never falls.
- **The ledge.** It is drawn in the lower room's half of the wall, so its top lies beside the upper floor, not inside it. Its collider fills the whole wall's thickness: a body that steps past the wall's middle is pushed out on the lower side, and falls.
- **Peace.** A foe lying in wait never springs at an investigator who is out of reach: at peace on arriving, in a talk, in a cutscene, or in a fog. A rest lays it in wait again.

The numbers live in `src/data/levelTuning.ts` (`LINK`, `SHORTCUT`, `AMBUSH`, `DROP`).

## The rules the layout enforces

`layLinks` (`world/dungeonLinks.ts`) refuses a link with an error that `validateWorld` reports, in any of these cases:

- **The rooms must meet side by side.** The two rooms have to share a side, centred on both. Every doorway of the kit sits at the middle of a side: a corridor's lanes, a hall's plan, its pillars and its set all keep to it. A wide hall therefore meets another room only in the middle of a side.
- **Stairs and bridges are joined only at their far end.** Their other sides are the drop into the void or the ramp's walls.
- **No link touches a boss's room.** A boss's hall keeps its one doorway and the fog that stands in it.
- **One way per side.** A side that already has a doorway or a window takes no other.
- **Levels must fit the kind:**

  | Kind | Floors where the two rooms meet |
  |---|---|
  | `open`, `shortcut` | Level with each other. |
  | `drop` | `from` stands 1.2–2.4 m above `to`. |
  | `window` | At most 3.2 m apart. |

- **No lurkers in a room with an Elder Sign** (`world/dungeonKit.ts`).

What a link changes elsewhere:

- A window and a link's doorway are kept clear exactly as a tree's doorway is. This covers:
  - the hall sets (`world/hallSet.ts`);
  - the room plans and inlays (`world/roomStyle.ts`);
  - the dressing (`render/dungeonDressing.ts`) and the wall frames (`render/roomWalls.ts`);
  - the corridor lanes (`world/dungeonParts.ts`).
- A room that a link passes through is no dead end, so the Echo caches move (`world/caches.ts`).
- The boss fog and door plan skips shortcuts and drops (`world/gatePlan.ts`): they have their own doors.

## How thick the enemies stand

2026-12-25. The author played the rebalance ([REBALANCE.md](REBALANCE.md)) and said: "in some dungeons or POIs the enemy density is too high and can be frustrating". The crowds had been written for enemies that cost a third to a half of what they cost after it, and nothing counted what stood together: a camp was laid beside a guarded place, a patrol beside the camp, and one fight drew them all in. A test player walked through every place met ten at once at Arkham's ghoul warren, eleven at the Dunwich farmhouse and thirteen at the bayou rite in R'lyeh.

**In a dungeon** the measure is the one the author settled by play for the Stairs of Slumber (rounds 120 and 121: 44 enemies were far too many, six "way too few", "15-25 total" right; they hold nineteen). It holds in every dungeon, for what stands in a room and what lies in wait there together:

| Where | At most |
|---|---|
| A corridor, stair, well, pit or bridge | two, one of them a greater creature |
| A hall | three, two of them greater |
| One room after another | two that hold anyone, whichever way one goes; then a quiet one |
| Two rooms side by side | together, no more than the region's own measure, below |

**On the land and at its places** a crowd is counted by weight: a swarm is half an enemy, a greater creature two, and one that only a sunken mind can see is one.

| Region | Within a call (16 m) | As far as a fight is carried (40 m) |
|---|---|---|
| The university, Arkham | 3 | 6 |
| Dunwich, Innsmouth, Providence, Vermont; the Dreamlands, the pale lattice, the piping dark | 4 | 8 |
| Every other realm | 5 | 10 |

- A creature calls its kind from 16 m (`AI.call`), so all that stand within that come to one fight. Whoever gives ground in it is driven on into the next group: a camp 24 m from Brown Jenkin's Run made its four swarms a fight of seven, and patrols between the Mill at the Falls and the farmhouse 42 m off made one of nine.
- **A place's guard is less than that** (2026-12-27, asked again: "the high density of enemies at points of interest (POIs) results in frustrating combat encounters"; nearly every place had been given all its region allows): **2** at the university and in Arkham, **3** everywhere else (`CROWD.guard`, `guardBeyond`; `guardMost`), so a pair in the first hours, and after them three, or a greater creature and one more. It is written so (`foes`, `data/pois*.ts` and `data/monuments*.ts`), and the land's posts near a place keep to its guard's measure, not to the land's.
- **Nobody stands by a lit door.** Within 14 m of one (`SHUT_IN.peace`, [SIDE_QUESTS.md](SIDE_QUESTS.md)) no foe has a post, of the land or of a place.
- **The land gives way.** Camps, patrols and scatter are laid as they always were, then gone through in that order, and a post that would crowd the ones before it, or a place's guard, is left out (`world/crowds.ts`). Nobody's id changes, and nothing is drawn from the plan's stream, so the rest of the world stands where it stood. (Since 2026-12-29 some of those that stay are then moved, and more are laid: [the open ground](#the-open-ground).)
- **Nothing is emptied.** Three rooms in ten hold someone at the least, and every place that had a guard has one.

The numbers live in `src/data/crowdTuning.ts` (`CROWD`). What it came to:

| | Before | 2026-12-25 | 2026-12-27 | 2026-12-29 |
|---|---|---|---|---|
| The land | 1489 | 1357 | 1347 | 1896 |
| 110 guarded places | 563 | 407 | 287 | 287 |
| 395 rooms of the 28 dungeons | 347 | 268 | 268 | 268 |

The test player, walked twice through every camp and guarded place of the waking world, had six or more on them at once in 31% of them before, eleven at the worst; on 2026-12-25 in 3%, and never more than six. (It has not been walked again since the guards were cut to 287.)

## The open ground

2026-12-29. The author: "While enemy groupings are appropriate for points of interest and occasional encounters, we recommend a more dispersed distribution across regions to increase the challenge while preserving the enjoyment of exploration", and "We urge that the new enemy density and placement be meticulously reasoned". The same day an ordinary enemy's blows were made to count ([AFFLICTIONS.md](AFFLICTIONS.md)), so that one alone is an encounter.

**What was wrong**, measured along every country road and straight across country between neighbouring places (`tools/land.mjs`):

- Those out on the land stood in groups. Only 42 meetings in a hundred were with one alone, and 27 were with three or more. Even out in the open, far from any place, three in ten were with several.
- Between the groups lay nothing: 200 m of the university's lawns, 194 m of the Dreamlands and 170 m of Innsmouth's marsh without anyone in sight, 40 to 50 seconds of walking.

**What it is now.** Groups stay at the places, the camps and the ruins. Between them stands one creature at a time, about its own business, seen from far and possible to go round.

- **One in a while, then a rest.** A walk of 4.2 m/s that meets someone every 45 to 70 m asks for attention every 11 to 17 seconds, and most of those meetings may be walked round. Where everything within `apart` metres of a creature is empty of others, a walk across the ground meets one about every `apart`² / 28 m. The numbers per realm follow from that, from its tale, from how far one sees there, and from where it lies on the journey.
- **Running from one is not running into the next.** Nobody new stands within the realm's least distance (36 to 58 m) of anyone else out of doors; on ground that nobody of the realm would keep to, up to 1.4 times that. Two that belong together may be 5 m apart: ghouls, zoogs, night-gaunts, deep ones, and others whose tales give them company (`pack` in `data/habitats.ts`). Never three.
- **Rests are kept.** Nobody new within 45 m of an Elder Sign or of where a gate sets one down, 30 m of a place's guard, 8 m of a place's edge, 22 m of a dungeon's door, a lit door or a trader, 26 m of the rim of a horror's floor, 16 m of the middle of a town, 20 m of the border, and none in a haven. In the first 140 m about the start, only what is gentle.
- **Each where it would be.** `data/habitats.ts` says for every creature, from its tale, what ground it keeps to (woods, ruins, graves, the water's edge, the wayside, heights, bare ground) and what it does there: it keeps watch and turns about; it feeds, hardly looks up, and can be come upon from behind; or it crosses, up to 12 m from its post and back. One that lies in wait does so 2.5 to 5 m from a road's edge.
- **What one meets changes.** Who stands where is drawn from the realm's own table, weighed by the ground, by who has been met too often already and by who stands next to it. The same kind three times running makes up 5% of Vermont's meetings and 1% of Dunwich's, and is met nowhere else; vermin and packs are not counted.
- **A great one is alone, off the road and in the open.** It keeps 16 m from a road's edge and 70 m from the next great one, where the wood is thin. Sixteen were added in all, seven of them in the pale lattice.

**How it is laid** (`world/openGround.ts`), when everything else of the realm stands:

1. Groups with no place to hold are parted: three heads stay about a camp's fire, two in a ruin, a ring or a graveyard, one of a pair on the road, and a great one leaves the wayside. Whoever goes keeps its number and its kind and is posted elsewhere. That moved 210 of the 1347.
2. The ground is filled by blue noise (no two nearer than the least distance, and no hole left that would take one): the great ones, the roads' verges, the ground some creature would rather keep to, then the rest. That added 549, whose ids are `p:<region>:w<n>`.

It draws on a stream of its own. No road, prop, place, trader or older id is other than it was, and `data/bossStanding.ts` counts none of the new ones.

| Realm | Least distance | Why | Metres to a meeting (seconds at a walk) | One alone, of the meetings | Ground with nobody in sight for longest | Posts of the land |
|---|---|---|---|---|---|---|
| The university | 58 m | the first hours: rats and the dead on the lawns, and the longest rests of the waking world | 86 → **77** (20 → 18 s) | 32% → **51%** | 200 → 200 m | 50 → 56 |
| Arkham | 46 m | the first realm past the university; the heath is shunned, so who is out on it is out alone | 59 → **52** (14 → 12 s) | 28% → **48%** | 150 → 100 m | 63 → 69 |
| Dunwich | 43 m | "lonely and curious country", few farms and wooded glens: a thing in every glen, seldom two | 73 → **57** (17 → 14 s) | 51% → **69%** | 166 → 104 m | 70 → 93 |
| Providence and Kingsport | 43 m | old lanes and burying grounds: what is about keeps to them, now and then a pair of ghouls | 73 → **66** (17 → 16 s) | 37% → **43%** | 152 → 152 m | 57 → 77 |
| Vermont | 40 m | wooded hills one does not see far in, and watchers on the tops of them | 53 → **46** (13 → 11 s) | 38% → **65%** | 140 → 64 m | 83 → 103 |
| Innsmouth | 40 m | the town watches the stranger from its houses and along the reef road; the marsh behind is "desolate and unpeopled", so 1.4 times sparser | 69 → **62** (16 → 15 s) | 35% → **52%** | 170 → 134 m | 66 → 80 |
| The mountains | 54 m | the plateau is sterile, and what lives on it is seen a long way off across the snow | 63 → **61** (15 → 15 s) | 53% → **58%** | 122 → 122 m | 70 → 74 |
| Pnakotus | 48 m | a desert, empty between its stones: it is by the stones that something lies | 53 → **52** (13 → 12 s) | 55% → **56%** | 140 → 128 m | 57 → 68 |
| K'n-yan | 40 m | a peopled land under the earth: its roads are walked and its fields worked | 65 → **61** (16 → 14 s) | 23% → **39%** | 130 → 128 m | 70 → 98 |
| The Dreamlands | 41 m | the widest land with the most kinds: another at every turn, zoogs, ghouls and night-gaunts by twos | 70 → **53** (17 → 13 s) | 41% → **64%** | 194 → 94 m | 276 → 443 |
| R'lyeh | 38 m | risen and coming awake: the thickest ground of the earth, and one sees far over it | 72 → **52** (17 → 12 s) | 24% → **50%** | 112 → 112 m | 66 → 97 |
| Yuggoth | 40 m | the garden of a busy race, which goes about its work | 73 → **66** (17 → 16 s) | 61% → **74%** | 150 → 92 m | 78 → 111 |
| The Beyond | 50 m | past the Gate, where most are great: wide apart | 88 → **71** (21 → 17 s) | 47% → **67%** | 206 → 124 m | 68 → 88 |
| The cloud summit | 48 m | a bare summit above the clouds, and wings over it by twos | 96 → **92** (23 → 22 s) | 18% → **43%** | 144 → 146 m | 51 → 83 |
| The black wood | 36 m | a wood that is a body, worse than Vermont: something runs all through it, and it is mostly vermin | 60 → **57** (14 → 14 s) | 67% → **86%** | 126 → 104 m | 62 → 113 |
| The pale lattice | 58 m | stilled time: a figure far off in the pale and nothing between; nearly all of its kinds are great, so they stand off the road | 181 → **221** (43 → 53 s) | 91% → **100%** | 216 → 170 m | 34 → 41 |
| The piping dark | 48 m | a dark that is a sound, and what comes to it on wings | 77 → **77** (18 → 18 s) | 41% → **41%** | 158 → 102 m | 46 → 69 |
| The spheres | 54 m | open and strange; one at a time | 121 → **105** (29 → 25 s) | 77% → **87%** | 200 → 116 m | 44 → 71 |
| The court's centre | 54 m | the court is Azathoth's, and few are bid to it | 225 → **131** (54 → 31 s) | 17% → **55%** | 224 → 86 m | 36 → 62 |

Taken over all realms, a meeting comes every 64 m where it came every 74, 59 in a hundred of them are with one alone (42 before) and 19 with three or more (27 before). The rest of the threes stand at places, dungeons' doors and courts, where every walk that is measured begins and ends. Out in the open, more than 24 m from any of those, 97 in a hundred are with one (69 before).

Three things in the table need a word. The university is met at much the same pace whatever its least distance is (tried from 58 to 70 m): most of its meetings are the guards and camps it had, and its longest rest, 200 m, is the lawns between the southern gate and the cellars. Providence's 152 m are the road past Orne's floor and a sign. The pale lattice has fewer meetings on its way than before, for its great ones no longer stand by it.

**What a walk costs** (2027-01-02). The learner of the rebalance walked the roads and a sample of the ways across country for real, 156 walks before and 178 now, a hundred metres and more each, fighting what
came at them (`node tools/land.mjs --walk`): before any of this, with the enemies as they stood and the blows they had; and now, with the new places, the new blows, what they leave behind and the answers to
it. A walk cost 0.32 of a bar of health and costs 0.53. The learner died on 4 of the walks before, and on 4 of them now: dearer, and not deadlier. They carried the
doses a person has halfway through a realm's ring, and drank them when they had to. Nine realms were walked, from the first hours to the last earthly one.

| Realm | Bars of health a walk, before | Now | The middle walk, now | Never more than one at once, before | Now |
|---|---|---|---|---|---|
| The university (the first hours) | 0.20 | 0.31 | 0.22 | 21% | 38% |
| Arkham | 0.11 | 0.16 | 0.14 | 27% | 53% |
| Dunwich | 0.38 | 0.72 | 0.73 | 5% | 38% |
| Innsmouth | 0.31 | 0.54 | 0.19 | 13% | 27% |
| Vermont | 0.19 | 0.41 | 0.35 | 33% | 35% |
| Pnakotus | 0.24 | 0.36 | 0.22 | 0% | 0% |
| The mountains | 0.27 | 0.59 | 0.22 | 38% | 36% |
| K'n-yan | 0.57 | 0.61 | 0.75 | 0% | 9% |
| R'lyeh | 0.72 | 0.97 | 0.80 | 12% | 19% |

**How many live at once.** The posts in the 5 × 5 chunks about the investigator now come to 87 at the busiest spot, in old Providence, and `WORLD.maxActive` was 60. It is 96. On the machine this was measured on, a step of the simulation there takes 2.5 ms where it took 2.1, of the 16.7 it has. In a full house one that stands half a chunk nearer than the farthest takes its place (`systems/population.ts`): before, those left behind on the road could keep out those ahead.

## The audits

- **`tests/crowds.test.ts`** holds the measure above over every room, every place and every post of the land, and that none is left empty for it.
- **`tests/openGround.test.ts`** holds the open ground: the least distances, what each new post keeps clear of, how often one meets somebody and how long nobody, and that whoever stood on the land before is on it still.
- **`tests/levelDesign.test.ts`** reads every dungeon as a graph. Tree doorways and open links go both ways; a shortcut goes both ways once opened and not at all before; a drop goes one way, down. It checks that:
  - every dungeon lays out with no fault;
  - every dungeon but the Stairs of Slumber and the Ultimate Void has a shortcut or a drop, and every one with an Elder Sign has a shortcut;
  - every shortcut's far side can be reached from the door with every shortcut shut and no insight, and lies further in than its near side;
  - opening a shortcut brings its far side **two rooms or more** nearer the Elder Sign or the door;
  - no drop leaves anyone where they cannot walk out, and every ledge can be reached without insight;
  - something lies in wait in every dungeon but the Stairs of Slumber, never more than two in a room, never in a sign's room;
  - no window or link opens on a boss's room;
  - every dungeon still has an Echo cache;
  - the story still holds, where the people describe a place:
    - the Witch House's sign on the stair landing, the closet off it to the west (behind the veil), the garret above it (Peaslee);
    - Tsath's temple stair, the span and N'kai beyond, in that order (Zamacona);
    - the Mi-Go cities east of the landing (Akeley);
    - the Ultimate Void's span north of the First Gate (the quest);
    - Pnakotus's reading hall before Peaslee's account (Peaslee).
- **`tests/levelRuntime.test.ts`** plays the vocabulary in a world game:
  - a shortcut rattles from its near side, opens from its far side, and lets a body through only once its seal is off;
  - an opened shortcut is kept through a save and barred again on NG+;
  - a lurker is laid hidden and untouchable, stays hidden beyond its reach, never springs at peace, and springs at a brush;
  - a drop is fallen over several frames, is heard, and cannot be climbed.
- **`tests/dungeonLinks.test.ts`** covers the layout of each kind on a small test house:
  - which links are refused;
  - the boss's doorway;
  - the window's grate;
  - the drop's ledge;
  - the shortcut's seal.

To see a dungeon's plan, print it with `node tools/dungeon_map.mjs [--cells] [id ...]`; one of chambers ([CHAMBERS.md](CHAMBERS.md)) is drawn to scale, storey by storey, with `--out <dir>`.

Each room shows three lines:

1. its id;
2. its kind and floor height: `c` corridor, `h` hall, `s` stair (from height > to height), `p` pit, `b` bridge, `w` well;
3. its foes.

After the floor height, a room may carry these marks:

| Mark | Meaning |
|---|---|
| `*` | An Elder Sign. |
| `!` | A boss. |
| `@` | A realm's gate. |
| `?` | The room is behind the veil (needs insight). |
| `~` | Something lies in wait there. |

Its walls carry these marks:

| Mark | Meaning |
|---|---|
| `IN` | The way in. |
| `??` | A doorway behind the veil. |
| `S` + arrow | A shortcut; the arrow points away from its bar. |
| `D` + arrow | A drop; the arrow points down. |
| `##` | A window. |

On an east or west wall only the first letter of a mark fits.

## The 28 dungeons

Read "door → boss 7 → 3" as: from the door, the boss's room is 7 rooms away with the shortcut barred and 3 once it is open. Every number is measured by `tests/levelDesign.test.ts`'s graph.

**The lairs** have no Elder Sign. The long way goes round, and the straight way, the stair or the hall, is the one barred from beyond.

| Dungeon | The second way | What it saves |
|---|---|---|
| Muñoz's Rooms | shortcut, stairs → hall | door → boss 7 → 3 |
| Cellars of the Castle | shortcut, down → gate | door → boss 7 → 3 |
| The Crypt Below the Castle | shortcut, climb → bones | door → boss 8 → 4 |
| The Old Churchyard | shortcut, grave → lychgate | door → boss 7 → 3 |
| The Deserted House | drop, landing → stair hall (2.4 m) | the way back down |
| The Tomb in the Swamp | shortcut, steps → slab | door → boss 7 → 3 |
| The Shunned House | drop, gable → parlour (2.4 m) | the way back down |
| The Vaults under Red Hook | shortcut, trapdoor → dance hall | door → boss 9 → 3 |
| The Old Captain's House | shortcut, front hall → gate | door → boss 6 → 2 |
| The Whateley Farmhouse | shortcut, loft → kitchen | door → boss 8 → 4 |
| The Waite House | shortcut, stairs → parlour | door → boss 8 → 4 |
| The Sculptor's Tower | shortcut, turret → foot | door → boss 7 → 3 |
| The Rue d'Auseil | shortcut, first flight → street | door → boss 8 → 4 |

**The legacy dungeons** have an Elder Sign. The shortcut folds the far side back to the sign or the door.

| Dungeon | The second way | What it saves |
|---|---|---|
| University Library | shortcut, lift → circulation; the Elder Sign is deep, in the archive | door → archive 8 → 4, both ways |
| The Witch House | shortcut, front stair → parlour; drop, pantry → sump; lurkers in the kitchen and the sump | the parlour, kitchen and pantry each 2 rooms nearer the sign; with the drop, the whole house is one circuit |
| Sentinel Hill | shortcut, the sheer stair → the terrace at the foot | sign → boss 7 → 3 |
| Y'ha-nthlei | shortcut, the sluice → the drowned hall | sign → boss 8 → 4 |
| Curwen's Catacombs | shortcut, passage → crypt; the hidden ossuary leads to Curwen's study | sign → laboratory (the second horror) 7 → 3 |
| Starry Wisdom Church | shortcut, tower → aisle; window, balcony over the aisle | sign → boss 10 → 4 |
| Akeley Farmhouse | shortcut, the Mi-Go lift → the barn | sign → the cylinders 7 → 3 |
| Elder Thing City | shortcut, ramp → plaza | sign → boss 10 → 4 |
| Archives of the Great Race | shortcut, the return stair → the reading hall | sign → boss 8 → 4 |
| Tsath | shortcut, the temple hall → the avenue; window, cloister over the Yoth pit | sign → boss 10 → 4 |
| Ulthar to Kadath | shortcut, the road → Ulthar | sign → boss 7 → 3 |
| Risen R'lyeh | shortcut, passage → vestibule | sign → boss 7 → 3 |
| Mi-Go Cities | shortcut, passage → the fungus garden | sign → boss 9 → 3 |

Two dungeons keep their one way, by design:

- **The Stairs of Slumber.** The tale counts its seventy steps and its seven hundred. It has no shortcut and nothing lying in wait.
- **The Ultimate Void.** 'Umr at-Tawil's hall lies across the span north of the First Gate, in the quest's own words. It has no shortcut, but one thing lies in wait.
