# The towns by the tales' plans, and the land thicker (2026-11-28)

Asked: "Increase the density of all regions across every category (e.g., structures, settlements, and vegetation). Ensure that the villages and
locations encountered throughout the game and across various regions reflect the detailed lore of H.P. Lovecraft's work as closely as possible,
even if this necessitates a complete remodeling of specific world segments."

## What a town is now

A town had a centre, a radius and three to five streets radiating at random, with a house every twenty metres or so; nothing in it had a name, and
the places the stories name (the Gilman House, the Order of Dagon's hall, the Marsh refinery) were ruins scattered over the countryside.

Now every town has a **plan** (`src/data/townPlans.ts`, `townPlansDream.ts`; the format is `townTypes.ts`): its streets as lines, each by the name
Lovecraft gave it, and its named buildings and places, each of a kind the world builds (`src/world/civics.ts`):

| kind | what stands |
|---|---|
| `church` | a nave gable-on to the street, a steeple before the gable (whole, broken off, or with holes where its clock dials were), graves down one side |
| `hall` | a great house behind a portico of four columns, an entablature and a pediment; a lamp either side of the walk |
| `inn` | a tall house of three storeys of windows under a cupola |
| `mill` | a long brick shed with a stack standing well over its ridge, a second shed, a yard |
| `manse` | a great house in a fenced garden, a widow's walk on its ridge |
| `green` | a railed common about a monument, a lamp at each corner, trees |
| `tower` | a steeple alone: thin towers of basalt, or the round ivied tower of Ulthar's temple |
| `wharf` | a harbour (2026-12-23): the way down from the nearest street, a low quay where the coast draws back, and a pier over the water that is walked to its end, its lamp at the head, what is landed on it, a boat beside it (`src/world/harbours.ts`, `piers.ts`, `src/render/pierShapes.ts`) |
| `cots` | three small houses about a yard |

`src/world/townPlan.ts` lays the named buildings first, then a house on each side of every street a lot at a time (a tree, a bush or a stump behind
half of them), ruins among them in a decayed town, and lamps at the kerb. The country's roads come into a town at the ends of its streets
(`regionPlan.ts` `stops`, `roads.ts` `spanningTree`'s groups), not across its blocks to its middle. A town keeps its houses off the court before a
horror's gate (Hutchinson's hedged avenue is the south of Benefit Street; Orne's stones run in through Kingsport). The named places are found and
named like any place of the land (`world/namedPlaces.ts`), but the five a secret of the land stands at, which are told as the secret is.

## The towns

| Town (realm) | Streets | Named places (the tale) |
|---|---|---|
| Miskatonic University (the hub) | College, Church, West, Garrison, Crane | The School of Medicine (*Herbert West—Reanimator*), the Hall of Geology (*At the Mountains of Madness*), the Peaslee house in Crane Street (*The Shadow Out of Time*), Dr. Armitage's house (*The Dunwich Horror*); the library at the quadrangle's head is the dungeon it was |
| Arkham | Main, Church, River, College, Lich, West, Garrison, Parsonage Streets, Peabody Avenue | St. Stanislaus' Church, St. Mary's Hospital, the Common (*The Dreams in the Witch House*), Christchurch (*Reanimator*), the Arkham Sanitarium and the Crowninshield house (*The Thing on the Doorstep*; the secret "The Crowninshield Door" stands at it now) |
| Clark's Corners, Bolton (Arkham) | a road and a lane each | Ammi Pierce's house (*The Colour Out of Space*); the Bolton Worsted Mills and the cottage by the potter's field (*Reanimator*) |
| Dunwich | the Aylesbury Pike, the Hill Road, Cold Spring Road | Osborn's Store in the broken-steepled church, Mamie Bishop's yard (*The Dunwich Horror*); nearly half its houses are fallen, and its houses are old gambrel-roofed ones, not hovels |
| Dean's Corners (Dunwich) | the Aylesbury Pike, the Wrong Fork | the shut meeting house |
| Innsmouth | Federal, Main, Washington, Marsh, South, Eliot, State, Paine, Church | the Town Square, the Gilman House, the Marsh Refinery, the Order of Dagon's Hall on New Church Green, three steeples (one "crumbling down at the top", two with "black gaping holes where clock-dials should have been", the Baptist, the Congregational and the Methodist), the Marsh and Waite mansions in Washington Street (*The Shadow over Innsmouth*). The three secrets of the town stand at the Gilman House, the hall and the refinery now, not at ruins in the country |
| Innsmouth Harbour | Water Street, Fish Street | the fish-packing house, two rotted wharves, by the Devil Reef sign on the east shore |
| Providence | Benefit, Prospect, South Main, College, Meeting, Olney, Power | the First Baptist Meeting House and its steeple, the John Hay Library, the Ward house in Prospect Street, Curwen's house in Olney Court (*The Case of Charles Dexter Ward*), St. John's churchyard, the Golden Ball Inn (*The Shunned House*) |
| Kingsport | Water Street, Green Lane, Back Street, Ship Street, Circle Court | the church on Central Hill, the seventh house in Green Lane, the Market House (*The Festival*), the old wharves (*The Terrible Old Man*) |
| Pawtuxet Village (Providence) | the Pawtuxet Road, Fenner Lane | the Fenner house, the village meeting house (*Charles Dexter Ward*) |
| Townshend, Newfane, Brattleboro (Vermont) | the Brattleboro Road, the West River Road; a road and a lane each | a white meeting house and a common; the county court house; the station and its hotel (*The Whisperer in Darkness*) |
| Ulthar (Dreamlands) | the High Street, Market Street, the Cotters' Lane, Temple Hill, Skai Lane | the Temple of the Elder Ones, a "venerable circular tower of ivied stone" (*The Other Gods*); the market-place, old Kranon's house, the cotter's yard (*The Cats of Ulthar*). No foe is posted in Ulthar. It stands before the door of the Ulthar dungeon, where there was open ground |
| Nir, Hatheg (Dreamlands) | a road and a lane each | the inn at Nir (*The Dream-Quest of Unknown Kadath*); the shrine under Hatheg-Kla (*The Other Gods*) |
| Dylath-Leen (Dreamlands) | the Street of Wharves, the Basalt Way, the Street of Taverns | three thin towers of basalt, a sea-tavern, the wharf of the black galleys and the ruby traders' (*The Dream-Quest*) |
| Ilarnek (Dreamlands; the town by the shore of Ib, which had no name) | the Caravan Road, the Street of the Idol, the Potters' Row, the Lake Road | the high temple where the idol was carried, the caravan yard (*The Doom That Came to Sarnath*) |

## The land thicker

Counted on every region's plan (`tests/towns.test.ts` holds each realm at 18% or more above what it stood, the whole 28% or more):

| | before | after |
|---|---|---|
| props stood on the land, all realms | 33,663 | 44,634 (+33%) |
| houses: the hub, Arkham, Dunwich, Innsmouth, Providence, Vermont, the Dreamlands | 28, 34, 20, 20, 46, 14, 30 | 90, 85, 35, 49, 72, 61, 155 |
| towns and hamlets | 8 | 19 |
| named features (groves, graveyards, rings, ruins, outcrops, camps, landmarks) | 338 | 521 |
| named buildings and places of the towns | 0 | 61 |
| foes posted on the land | 1,712 | 1,747 (+2%) |
| Arkham from 70 m over its south side: draw calls, triangles (the same camera, software renderer's count) | 239, 1.05 M | 285, 1.19 M |

- `data/regionFeatures.ts`: every count of every realm raised by half or more (groves, graveyards, stone rings, ruins, outcrops, landmarks, copses, wayside marks, farmsteads); the foes' camps are as they were.
- `world/planFill.ts`: the ground's fill 5.4 → 7.6 candidates a chunk times the biome's density, the biome's own scatter 0.35 → 0.5, something by a country road every 18 to 32 metres (30 to 50).
- `data/foliage.ts`: a third more undergrowth and a fifth more ground cover in every realm that grows anything (drawn only: nothing collides).
- Foes: a town posts six at most whatever its size, and Ulthar none; a feature other than a camp is held at 0.68 of its old chance (`world/planSpawns.ts` `HELD`), since there are half again as many of them. The land's foes are within 2% of what they were: the first pass let them rise a tenth, and the pace of the levels, which is counted in a ring's foes, went past its bound (`tests/levelPace.test.ts`).

## Not done, and limits

- **No river.** Arkham has no Miskatonic, Innsmouth no Manuxet, Ulthar no Skai, Dunwich no covered bridge: the land has no rivers outside two horrors' places, and adding them is a change to the terrain itself.
- **Innsmouth is not on the sea.** Its square is where it was, in the realm's south-west corner; the shore and Devil Reef are 350 m east. The harbour stands there as a second settlement. Moving the town means moving its Elder Sign, its people and their quests.
- **Kingsport Head and the Strange High House**, Sentinel Hill, the Witch House, the Whateley farm and Akeley's farm are the dungeons and secrets they were; none was rebuilt.
- **The alien realms have no settlements**: K'n-yan, Pnakotus, R'lyeh, Yuggoth and the Outer Dark got more ruins, rings and landmarks of their own kinds, not towns.
- The pictures are of a software renderer; frame times on a GPU were not measured. A town's blocks hold two to four times the houses: over Arkham the frame is a fifth more draw calls and an eighth more triangles than it was (the table above), on a frame that was already past the spec's 150 draw calls before this work.
- The demo keeps the university and Arkham with their plans as in the full game.
