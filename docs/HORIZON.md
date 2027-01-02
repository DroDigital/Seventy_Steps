# The horizon and the sea's sights

Asked (2026-12-31): "Dramatically Improve the visuals of the things seen at the horizon and/in the water, and consider adding more. They have to
be as beautiful and awe-inspiring as possible to really convey the dreamy lovecraftian atmosphere."

And on the way: "I think the rlyeh one here looks too cartoony and not creepy enough also make cthulu way more subtle and maybe not even modeled but rather in the
distant stars as a faintly dithered face"; "identify which new assets could be dramatically improved by adding animation in any way, and do it"; of Tripo: "only retry if
its visibly crude or not lore accurate enough", "dont do more than 50 tripo models total", "but you might edit some in blender and reuse them somewhere else".

## What was wrong
- Every far thing was a flat card: strips of columns in one tone, cut out against the sky. A titan read as a spiky castle, Celephaïs and K'n-yan
  as a modern city at night, Kadath's range and the Mountains of Madness as grey triangles. No form, no light, no shadow, no depth.
- The sea stopped at 132 m: past that it was haze. There was no horizon to it, no moon's path running out to one, and nothing far off stood in
  water or was mirrored in it.
- The water held one thing: a tentacle, a bent cone with no suckers, now and then.
- The tale's own great sights were missing: the statue-mountains before Kadath, Ngranek's face, the Basalt Pillars, the White Ship, the galleys that
  sail into the sky to Serannian, the Strange High House, the creature at the pale monolith, the walls and cubes on the Mountains of Madness.

## The way it is made
1. **The far land is solid** (`render/skyline.ts`, `render/far/`). A far body is a mesh at its true place and size, lit by the moon's light, shadowed by itself and its neighbours (one depth map from the moon over all of a realm's far land, `far/farShadow.ts`), its hollows darkened
   by an occlusion baked into it. It is drawn after the sky with a depth of its own (a projection with no far plane), and that depth is wiped
   before the world is drawn (`far/curtain.ts`): the picture's depth says "open sky" there as it always did, so the mist, the post pass and the
   world's own far plane go on as they were.
   **The light rakes** (`far/farKey.ts`): the moon goes over the north, where most of it stands, and behind a thing it leaves a black shape with no
   form. So each realm says from which side the moon's light falls across its far land (`key` in `data/skylines.ts`), going round with the moon at half its
   pace; the true moon lies only along the edge of what it stands behind.
2. **The air between** is the sky's own light toward it, as before (`shaders/skylineFar.ts` `airAt`, `farAirShare`): never clearer than the near
   land, closing as the mind's fog closes. New: a rolling bank low over the ground that a body rises out of, and banks of lit cloud standing at
   their own distances between one body and the next. The low mist lies thinner over open water (`render/waterMap.ts`, `WATER_MIST`), but its
   formations roll by: at some moments they hide what stands out there, and at others show it.
3. **The sea runs out to the horizon** (`render/sea.ts`, `FAR_SEA`): the same water, the same shader, nine kilometres of it, drawn among the far bodies, so
   they stand in it with a true waterline, are mirrored in it, and the moon's path runs out under them. The near sea's fog thins to
   meet it. The water's own picture of the heavy ones is drawn in few of their faces (`farRough.ts`): it is half the size, and seen through ripples (what is built of flat walls is mirrored whole).
4. **The forms are made offline** (`tools/far/*.py` → `public/far/<id>.s7f`): mountains from uplift and running water (stream-power erosion), cities, towns and
   Thalarion from masonry, the lesser titans from signed distance fields (`tools/far/forms/{ranges,hills,newengland,cities,titans}.py`). **The ships and the great
   figures are Tripo sculpts** (`forms/sculpts.py`; `public/far/CREDITS.md`), each from its tale's words, each in the Studio's own picture (`<id>.webp`), kept only where it stood
   better than the one made in code. A few were made over, most of them cut in Blender, and put to another use (`forms/recuts.py`): the monolith without its figure is R'lyeh's, the dead ship broken in two is
   the wreck on Devil Reef, the galley with her sails struck lies in Celephaïs's harbour, and a seated god broken off over the knees is K'n-yan's fallen Tulu (the god whole stands at no horizon).
   **Nothing finer than a pixel.** A kilometre off a pixel is three metres, a mile off five, and carving, rigging or leaves drawn finer than that come out as grit, bright beside black. So each form's light is averaged over what one pixel sees of it (`mesh.py` `evened`), and the
   ships are drawn without their lines (`studio_sculpt.py` `bare`), on masts that stand without them. A painted body wears its picture or that of the one it was cut from (`wears`).
5. **They live** (`data/farMotion.ts` holds every number):
   - Jointed (`far/farPose.ts`): they breathe and their heads turn, and the kneeling thing's and the wood's come round, slowly, to where one stands; the dancers wind from the foot up and fling their four arms; the wreck works on its reef in two halves; the
     moored galleys ride the swell.
   - Loose (`loose`, and the second matter byte of a painted body, 0 held fast to 255 free: `tools/far/studio_sculpt.py` `loosen`): sails fill, streamers run out, weed, hems and hanging roots sway from the tip, in the vertex shader.
   - Lit by turns: the dead ship's corpse-lights come and go, and so do the eyes in the wood that is a body. Water falls out of R'lyeh's terraces.
   - **Never seen to move**: the carved mountains turn their heads only while out of the picture (`unseen`), and R'lyeh's stones have shifted a few degrees each time one looks back (`shifts`).
6. **The sea's sights** (`data/seaSights.ts`, `render/seaSights.ts`, `render/sights/`): now and then, to one who looks out over open water, by the
   realm: something out where the ships go (`far`), and something before the shore (`near`), each in its own time, never the same twice running where the realm has another that can come, the
   oftener the less sound the mind. None comes where land or a far body stands in its way, in a fight, or indoors.
   - What sails is a far body on a course (`sights/courses.ts`: pure lines over the water, from 150 m out, past the near sea's edge at 140 m, so it stands in
     the far sea by its depth). Its oars are its joints (`data/farMotion.ts` `row`).
   - What is near is of the world: the arms (`sights/armLine.ts`, how one holds itself; `sights/armBody.ts`, its flesh and cups, worn too by the arm
     that takes the investigator in the water, `render/dragTentacle.ts`), and the heads (`sights/watchers.ts`).
   - What is under the water is in the water's own shader (`shaders/seaBelow.ts`): the eye's ray is bent into the sea at the ripple it meets and goes
     down to the light, so it swims, and slides at its own depth as one walks.

## What stands where
The tale's words that each is made from are in `data/skylines.ts`, beside it. The winds here are those of the game's map and compass, which draw +x to the left, as **west** (`windOf`, `ui/mapView.ts`); the code's own `DIRS`, and
the names of the views in `tools/far/views.mjs`, call +x east. None of it may stand on ground one can walk to, but a town (`tests/farLand.test.ts`).
| Realm | At the horizon | On and in the water |
|---|---|---|
| Miskatonic | the towns' lights, Kingsport's under its Head, behind the domes of Providence; round hills; the North Point light; behind it Thalarion, its spires lost in the murk; Vermont's ridges behind the near hills; what walks on the sea, seen by lightning alone | the White Ship and its bridge of moonbeams; a long back; something lit going by under the water; arms |
| Arkham | the kneeling thing beyond the blasted heath, a wood grown on its back | a long back; arms; something lit |
| Dunwich | the near hill, domed and bald, its ring of pillars against the moon's glow, and ring behind ring on the hills past it; fires in them on some nights | arms; something lit (as in any sea) |
| Innsmouth | Devil Reef, its lamp, and the ship it took; the drowned steeples; Kingsport Head; far out in a bank of mist, no more than half seen, the creature at the pale monolith | the heads that rise and watch; the lights of Y'ha-nthlei, under the sea; a long back; something lit; arms |
| Providence | Kingsport Head and the Strange High House, its small window lit | the White Ship; a long back; something lit; arms |
| Vermont | the near ridge, black with firs and old pines, and one gap in it on the next, with the mist lit between; the bald mountain behind, and its standing stones | arms; something lit (as in any sea) |
| Mountains of Madness | the ranges, eroded, snowed; the Old Ones' cubes and ramparts on them; a higher, violet range behind; a city upside down in the air | arms; something lit (as in any sea) |
| Pnakotus | the Great Race's city as a mirage in the dust, arch over colossal arch, tree-ferns on its roofs; on either side of it the older towers, dark and windowless | |
| K'n-yan | Tsath, one mountain of terraces with its spires of gold, black against the blue light it stands in, between the columns that hold the roof up, across the floor of the cavern; a fallen idol of Tulu | |
| Dreamlands | N: Kadath and its onyx castle, and the squatting two-headed mountains with their right hands raised. E: Celephaïs with the galleys at their moorings, Mount Aran, Serannian in the lap of its cloud (a heap of cumulus the game draws, lit by the city in it: `heaped`, `shaders/farVeil.ts`). W: the Basalt Pillars, a light behind them. S: Ngranek's face | the galleys that sail out and up into the sky; the black galley; the White Ship; something lit; arms |
| R'lyeh | the monolith-crowned citadel, rotten with the sea, water still running out of it; drowned shores and a chaos of monoliths, none of it as it was at the last look; in the stars over it, now and then, something like a face | a ring of arms that can only be one thing's; single arms; the derelict, black against the light of what rots in her; a long back; something lit |
| Yuggoth | terraced towers of black stone, flat-topped and without a window, against the glow of the sky there; bridges over the pitch | arms; something lit |
| Beyond | the arch, the carved hand over it, and what light comes through; the seated ones on their pillars | |
| The Outer Dark | from Hatheg-Kla (the Cloud Summit), white-capped Thurai, one sheer height out of a cloud-sea, and lower ones about it; a wood that is a body; the pale lattice, hexagon within hexagon, turned a little each time it is looked at, among sheaves of quartz; the dancers and pipers; the globes, one mass of them, seen through, a film of oil on each and in some another sky | |

## The face in the stars
R'lyeh has no giant any more. `render/skyFace.ts` and `shaders/skyFace.ts` read a small grey picture of a head sculpted in code (`tools/far/star_face.py`) as how thick the faint stars lie in one
part of the sky: where it is light there are more of them, each grain of the sky holding a star or not by chance, and the faint light between them broken up by the picture's own dither; where its eyes are there are fewer. The clouds thin before it. It comes and goes with a
breath of 47 seconds, is least to one who looks straight at it, answers a turn of the head late, and is surer to a failing mind. Its place is `STAR_FACES`, its numbers `STAR_FACE` (`data/skyAir.ts`).

## To make or change one
- A form: its maker in `tools/far/forms/*.py`, then `cd tools/far && python3 build.py <id> --look <dir>` (`docs/TOOLS.md` says what it needs; some seconds each, and a
  picture of it with `--look`). A sculpt needs its export in `tools/far/build` (`tools/far/sources.json`). Its matters are `data/farLooks.ts` `MATTER`, in the same order as `tools/far/mesh.py` `MAT` (a test holds the two together).
- Where it stands: `data/skylines.ts`. How it moves: `data/farMotion.ts`. A lamp that turns on it: a mark `lamp`, and `data/horizonLife.ts` `LAMPS`.
- A sight of the sea: its entry in `data/seaSights.ts` (reach, sounds, weights by realm) and its maker in `render/seaSights.ts` `MAKERS`. Under `?debug`,
  `seaSights.call('white_ship', 60)` in the console brings it up before you, 60 seconds into it.

## How it is checked
`tools/horizon_shots.mjs` (the game), `tools/far_studio.mjs` (the far land alone, in seconds), before and after from the same views; rows of frames
for what moves; `tests/farLand.test.ts`, `tests/skyline.test.ts`, `tests/seaSights.test.ts`, `tests/skyFace.test.ts`.
