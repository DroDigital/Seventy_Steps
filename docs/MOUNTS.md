# Mounts

The plain chariot, one horse drawing a wooden coach, is included in the base game. The **Brassbound Motor Car** is an
optional cosmetic DLC (the Spectral Chariot is currently shelved from menus, the coach-house exhibit, and runtime
entitlement while remaining save-compatible — legacy saves with `mount: 'chariot'` load cleanly and fall back to the
included chariot). No DLC prices are shown inside the resting menu. Traversal, handling and every other gameplay
characteristic match the free chariot: all appearances share one frozen `MOUNT_TRAVERSAL` object. The early-game quest
unlocks mount use; owning optional DLC does not skip the quest, and no paid appearance is faster. The save id of the
included mount is still `grey`, so a journey saved before this change keeps it.

## Play and inspect

The Borrowed Reins is offered at the start of a new or resumed journey. Speak with Peaslee on the Miskatonic Quad,
then discover the Sleeper’s Sign (`hub_dream`); no boss, consumable or payment is required. The quest grants the plain chariot.
At any Elder Sign, the Mounts tab selects an available appearance (`OFFERED_MOUNT_IDS`: `grey` and `automobile`, with no
store prices displayed). B (rebindable) or the pad’s L3 summons/dismisses it on clear,
dry open ground. Hold the dodge/sprint button while moving to gallop. Acting or taking damage dismisses it;
resting, travelling, death, forced movement and entering a boss fight also dismiss it. Riding into a dungeon
or a boss arena dismisses it at the threshold, and it cannot be summoned again until the investigator is outside.
Buildings, water and cliffs still stop the ride where it stands.

Every appearance uses the exact same frozen `MOUNT_TRAVERSAL` object: cruise 7 m/s, gallop 10.5 m/s, shared
acceleration, braking, steering and terrain checks. Only the footprint is each mount's own (below). Galloping uses normal sprint stamina.
The rider keeps the ordinary hurtbox; mounting gives no healing, stamina refill, invulnerability or combat bonus.
Only the preferred appearance is saved. Mount use resets on load. The desktop build checks access again on load.
Removal or failed ownership verification falls back to the included chariot.

The `?mounts` coach house is a standalone visual exhibit (keys 1–2) with orbit, rest/cruise/gallop, pause, a companion aboard and inspection
resolution controls. It never opens a save or grants DLC access.

## The models (2026-12-23)

Asked: "make the models and animations of both mounts dramatically better in every way". Both are baked models now, `public/mounts/horse.s7m`,
`wagon.s7m` and `car.s7m`, in the creatures' container: one skin on its own bones, its pictures whole with a page of their forms beside them ("The surface"
below), three levels of detail. A wheel, a lamp, a hoof or a trace is a bone, so a mount is one draw. What was built in code (`draftHorse.ts`, `mountCarriage.ts`, `mountAutomobile.ts`) stays as the fallback where a file cannot be read, and is
still the shelved Spectral Chariot.

| Model | What it is | Baked by |
| --- | --- | --- |
| horse | a chestnut draft horse with a blaze, four white socks and a flaxen mane and tail, sculpted in Tripo Studio, its harness (collar, hames, bridle, saddle, traces) made in code to its own surface | `tools/mounts/bake_horse.py`, `horse_shape.py`, `horse_tack.py` |
| wagon | an open spring wagon: planks, iron straps and bolts, elliptical springs, a turntable, spoked wheels, a bench on seat springs, lanterns on brackets. Carpentry in code after a Tripo sculpt's design | `tools/mounts/bake_wagon.py` |
| car | the touring car of about 1914: its coachwork a Tripo sculpt, its wheels, axles, springs, steering and lamps forged in code so that they turn | `tools/mounts/bake_car.py` |

`forge.py` is what the bakers build with, `wear.py` what the forged pieces are painted with, `glb.py` reads the sculpts,
`sources.json` holds each sculpt's prompt, settings, Studio ids and SHA-256. Five were generated: three are models, two are worn as paint. To bake again: put the GLB files `sources.json` names into `tools/mounts/build/` (not
committed) and run `python3 -I tools/mounts/bake_<which>.py` (needs `pip install bpy numpy scipy pillow`).

### The surface (2026-12-27)

Asked: "It feels like the wagon and horse of the chariot mount are colored/textured crudely and look flat and out of place." The bones, the ride and the
carpentry are as they were. The motor car had the same faults and had the same done. What changed:

- **The horse wears the Studio's own picture, as it came**, by the author's rule of the same day (no baking; the game's filter does the rest). Its skin is the
  sculpt's own surface collapsed along the cuts of its own unwrap (`horse_shape.py` `skin`), so each texel lies where the Studio laid it. Before, the picture
  was looked up onto a page of 1024 in 256 colours, on a body closed by voxels: the locks of the mane had holes of dark hide in them. That closed body is
  still what the harness is laid on and the bones are weighed by.
- **The car's coachwork wears it too** (`car_coat.py`): black enamel, creased oxblood leather, a hood of dark red canvas, brass. It had been looked up onto a page of 256
  colours and toned toward a palette, which made the enamel navy, the brass one yellow and the edges of every colour ragged. Its wheels, axles, springs and
  steering are forged, so their hickory and rubber are cut from the same picture, their brass is brought to the coachwork's, and their iron is blacked as the frame is.
- **The wagon and the harness wear the Studio's paint.** They are forged in code, so the Studio has no picture of them, and they had been coloured in code. Their
  oak, iron and leather are now cut from its two wagons and its harnessed horse (`swatches.py`) and laid along each board, strap and spoke by its own grain,
  then worn (`wear.py`): arrises rubbed pale, iron bare at its edges and rusted in its corners, brass brown but where it is handled, stitching, dust, and
  mud from the road up.
- **Every colour is kept** (`relief.py` `pages`; `meta.maps`, opened by `src/render/mountPages.ts`): pages of 2048 with no palette, deflated in the file. The horse has
  two side by side, the Studio's picture and the harness's; the car the Studio's and the forged pieces'.
- **A page of forms** beside them: how each texel leans from its skin and how glossy it is, from the grain in the picture and, on the horse, from the finer
  sculpt. It is light alone and colours nothing. `MOUNT_FORM` (`shaders/playerShade.ts`) lights them at every pixel by the investigator's own light, so the
  mount and its driver look like one picture. A lean, not a way in the bind as the investigator has: a wheel and its twin share a place on the page.
- **Brass and enamel give back the land about them** (`mountMirror`; `data/fxTuning.ts` `MOUNT_MIRROR`): brass was as bright on every side as yellow paint. By where the mirror
  of a point looks it shows the dark ground, the pale edge of the sky or the sky above, in its own colour, and enamel a film of the same, most where it is seen aslant.
- **Straps were lit as if from behind.** Every flat strap and bar was wound inside out, so its outside took the light of its inside and its shade was found on the
  wrong side. `sweep` winds by the profile; `tests/mountSurface.test.ts` holds it.

The container tells a triangle's corner in two bytes, or in four where a level of detail has more than 65,535 points (`s7m.py`, `named`; 2026-12-28, for the greatest of the horrors: until then such a level was refused). The files are 13.7 MB
(horse), 9.7 (wagon) and 14.9 (car); they were 2.4, 3.7 and 3.6.

How they move:

- **The horse** (`horsePose.ts`, `draftHorseModel.ts`): each foot is put down at a place and stays there while the body goes over it, the leg solved
  from the shoulder blade or the hip to the hoof, at a walk, trot, canter and gallop that run into one another. The neck, back, haunches, ears, mane and
  tail follow. A stride is shorter than it was (`mountGait.ts`): a horse this size cannot cover what the old one asked without sliding.
- **The rigs** (`rigSprings.ts`): each wheel goes over the land and the road's own unevenness, the hind ones over what the fore ones met a wheelbase before, and
  the body rides above on its springs, late, rocking and settling. Wheels roll by the road gone over, the outer ones farther in a turn.
- **Those aboard** (`mountSeats.ts`, `limbReach.ts`): the driver's fists are on the reins or the rim as it turns, and their boots on the footboard. Each
  seat says how high its cushion is (`Holds.top`), and the hips are set on it (`riderPose.ts` `SITS`), and where a rider's own lantern goes (`Holds.lamp`):
  on the wagon it swings from a hook over the driver's arm rail and stands on the end of the companion's bench, in the car it stands between the two. Their
  coats lie in their laps (docs/PLAYER.md), and a hand with nothing to hold lies open on the thigh. The reins are
  ribbons from the hands to the bit (`reinRibbons.ts`). A companion (local co-op) sits **sideways on the bench along the wagon's bed**, a hand on the rail, or
  **in the passenger's seat of the car**. The driver gets down from how they last sat, not by the holds of a rig already left behind (`mountViews.ts`).
- **The lamps** light the world: the two lanterns that swing on the wagon and the two oil lamps by the car's screen have a flame each behind clear glass
  (`rigLamps.ts`), the car's headlamps throw their light ahead (`flashLights.ts` `carriedLight`), and its tail lamps brighten as it brakes.

`tests/horseMotion.test.ts`, `tests/mountModels.test.ts`, `tests/mountSurface.test.ts`, `tests/riderKit.test.ts`, `tests/rigLamps.test.ts` and `tests/mountWebGL.test.ts` (every mount drawn in a browser) hold this. `node tools/mount_shots.mjs <out> <sheet> ...` photographs it
(views, gaits, rides, the companion).

## What the wheels leave and raise (2026-12-23)

Asked: "the wheels should leave marks on the ground where it makes sense [...] and also throw dust accordingly, and they should disappear after a certain
distance or time". `data/trackTuning.ts` has every number.

- A ribbon is laid under each wheel that is seen and a shoe's print under each hoof (`rolling.ts` tells where they are, `wheelTracks.ts` draws them): snow
  pressed between pale banks, mud cut black with a gleam, sand furrowed, grass laid over, earth, ooze. Rubber leaves its pattern, iron a narrow cut. Stone, slabs
  and cobbles keep none, but wheels fresh from the shallows wet them for six seconds, and rain makes earth into mud.
- They go over after 30 s (gravel) to 110 s (snow), or once the mount is 130 m on, whichever is sooner. 1600 pieces at most, one draw.
- `wheelDust.ts` raises what the ground is made of by the metre rolled: dust, powder, sand, clods, leaves, gravel, spray. More at a pace, more again in a skid,
  and none off dry stone. Rain lays the dust.

A ride is heard as a body of sound (round 50; `data/mountSounds.ts`, `render/audio/mountAudio.ts`, `mountBed.ts`). They are the rider's own
foley (not placed in the world, or the follow camera would swallow them) and presentation only: nothing here is noise the simulation
hears. Every hoofbeat is a foot that comes down in the gait the picture shows (`systems/mountGait.ts`: the simulation counts the cycle
in `MountState.phase`, by metres ridden), panned by the foot, its timbre by the ground (dirt, road, stone, shallows) and by the shoe
(iron, or a skeleton's bone, with an echo); for the included horse a recorded footfall pitched down lies beneath. Beneath the beats, beds
follow the speed and the ground (made anew on 2026-11-28, docs/SOUND.md "Under the realm, and alive"; they were white noise and a drone of
oscillators): the wheels' grit, a loop drawn in code for each ground and read faster as the rig quickens, two wheels never in step; the
body's rumble, those wheels through its low resonance; the air, what riding adds to the realm's own wind (a head wind louder, a gust as it
comes); and the motor car's engine, a loop of firings no two alike, warmed through a saturation, its cast-iron manifold and a throat the
throttle opens, its idle loping (crank start, stumbling shutdown, a gear heard going up, the brakes on a stop, a short burble of pops as
the foot lifts). Over them for the horse: the leather and timber shifting on each second stride, timber creaks, soft wheel thumps, a snort
at the gallop and one now and then at rest (round 52 took out the brass jingle and the chain's rattle: most of their energy lay above 2.5
kHz); a canter's leading fore strikes hardest, two feet landing together are a flam, and a soaked ground splashes. The ear settles into a
long steady ride and hears a change whole. Every one-shot is held between -31 and -19 dBFS rms since 2026-11-28 (the asides to -38; a
landed blow is about -18; round 61 put the whole ride one notch, 6 dB, down, and 2026-11-28 a few dB more, under the realm's ambience) and
below full scale, a walking hoofbeat under a gallop's and above a footfall: `tests/mountAudio.test.ts`, `tests/rideSound.test.ts`. A
recorded set can replace the recipes later without changing when they play.

## How they are heard (2026-12-23)

Asked: "improve the sound design of both mounts dramatically". The horse's hooves, the wagon's wheels, knocks and creaks and the car's crank,
engine, gears, brakes and exhaust are recordings of real ones now, chosen by the ground under them and tied to what is seen: docs/SOUND.md,
"Real wheels, real hooves, a real engine". The demo ships the wagon's sounds and not the car's.

## Turning (round 52)

A horse-drawn rig follows a circle (`systems/mountSteer.ts`, numbers in `MOUNT_TURNING`): the tightest circle
widens with the pace, so a turn takes it down toward a walk and no further and it never stops to turn; a standing horse steps round on the spot, and that
fades out as the pace quickens. The yaw rate takes hold and lets go over a few tenths of a second and never passes the heading the rig is coming round
to. The horse leads the carriage into the turn and bends with it (`bend` in `render/mountViews.ts`). The motor car keeps its arcade steering, with a creep in
place of a stop, steering front wheels, animated tie-rod, and driver hands turning the wheel into curves. In `moveMounted` (`mountMotion.ts`) a rotation the colliders refuse is tried at half and a quarter of its step, a scrape nudges the heading
away from the wall only while the rider is steering, and a jam of six frames backs the rig off the obstacle: a mount no longer holds still against a wall
it is turning on. `tests/mountTurning.test.ts` holds each of these (run against the previous code the stall tests fail).

## Not held up by small things (2026-12-23)

Asked: "make sure the mounts don't get stuck so often anymore on small props in the open world, because it's frustrating". Measured with a rider who holds the
stick straight ahead across the land: about fifty stops a kilometre, a third of the time held. Four causes, each mended:

- **An invisible nose.** Every mount was collided as one slab 2 m by 6.8 m, which reached 2.7 m past the car's bumper. `MOUNT_SHAPES` (`data/mounts.ts`) follows
  each body now: the wagon behind, the narrow horse before it, the car.
- **Any touch was a dead stop.** `shoulder` (`mountGround.ts`) turns a glancing touch along the thing's side.
- **Knee-high things stopped it like a house.** A stump, a log, a small stone is `low` (`world/props.ts` `isLow`): the wheels go over it, with a jolt that takes up to a
  tenth of the pace (`mountJolts.ts`, the event `MountJolt`). On foot nothing has changed.
- **Slopes over 33° were walls.** They slow it instead, up to about 46° (`MOUNT_SENSE.steep`).

And the horse, or the driver, sees a tree coming: `mountSense.ts` steers round what is narrow while there is room, and comes back to the way asked.

| The same rider | Stops a km before | Now | Held before | Now | Mean pace now |
| --- | ---: | ---: | ---: | ---: | ---: |
| Dreamlands, car | about 50 | 6.2 | 30 to 40 % | 3 % | 6.4 m/s |
| Innsmouth, car | about 50 | 9.4 | 30 to 40 % | 6 % | 5.7 m/s |
| Arkham, horse | about 50 | 6.4 | 30 to 40 % | 5 % | 6.3 m/s |
| Black Wood, horse | about 50 | 7.5 | 30 to 40 % | 8 % | 6.0 m/s |
| Vermont, car | about 50 | 5.0 | 30 to 40 % | 5 % | 6.0 m/s |

(Twelve rides of twenty seconds in each, on the land as it is with its new coast. A run is under a kilometre and a half, so a few stops either way are chance.)
What still stops it is the edges of the land, first of all, then houses and ruins. `tests/mountSense.test.ts` holds it.

Peaslee’s spoken lines do not name the mount. The journal, the completion notice, the Mounts tab and `hint.mount`
(English, German, French, Spanish) are what changed. A new voiced line would need a recording in `public/voice`.

The corrected automobile brief is **1890–1940**. The model uses a coherent circa-1914 touring silhouette,
documented in [the historical reference brief](MOUNT_CAR_REFERENCES.md).

## Steam entitlement

The Steam desktop build checks `apps.isSubscribedApp` and `apps.isDlcInstalled` for the car's configured app id on
every `desktop.ownsAutomobileDlc()` call. Both must return true. Refreshing ownership can detect installation or
removal while the game is running. Access falls back to the included chariot if verification fails. The renderer
keeps the shelved Spectral Chariot locked.

The repository does not have live Steam app ids. Store configuration and copy are documented in
[the Brassbound Motor Car DLC upload template](CAR_DLC_UPLOAD_TEMPLATE.md):

1. Create the Brassbound Motor Car as a DLC attached to the real base game in Steamworks.
2. Set the store price in Steamworks (do not display prices inside the game UI).
3. Set `steam.appId` to the base game id and add `steam.automobileDlcAppId` to `package.json`.
   `STEAM_AUTOMOBILE_DLC_APP_ID` overrides that for developer testing. Zero, an omitted id, or the base game id disables access.
4. Configure the DLC so Steam reports it installed when enabled. The cosmetic assets ship in the base game build.
5. In a Steam test branch, verify an owner with the DLC installed, a non-owner, an owner with it disabled, offline
   startup, and refund/removal followed by an ownership refresh. Confirm the early quest grants only the plain chariot, and that
   both offered appearances handle identically once owned.

The game never starts a purchase or changes a Steam subscription. Unit tests use fake read-only Steam clients;
live account entitlement, checkout, regional pricing and refund behavior require the configured Steam test branch.

## itch.io entitlement

In the full itch desktop build, rest at an Elder Sign and open **Mounts → Import DLC**. Select the
`brassbound-motor-car.seventysteps-dlc` file extracted from the buyer ZIP. The desktop shell verifies the file and
stores a copy in the current OS user profile, outside the save files. It checks that copy locally when the game
checks car access. Once The Borrowed Reins is complete, the car can be selected from Mounts. The import works
offline and the personal-use license prohibits redistributing the file.
The same import is offered in any other full desktop build that has no Steam DLC id for the car
(`steam.automobileDlcAppId` unset: a local `npm run desktop` or `npm run package`, or a Steam depot packed before the ids
exist), where Steam could never vouch for it; once the id is set, a Steam build uses Steam's check alone
(`importOffered` in `desktop/itchDlc.js`). Refresh says under its button when Steam does not report the car.
See the [itch release checklist](RELEASE.md#brassbound-motor-car-for-itchio).

## Notes

Journal notes and letters use the burnt-paper screen by default (`documentSkin`: `kind === 'note'` is paper unless
`skin: 'plain'`). A future note gets that screen without a new call site. Tomes stay on the plain page unless
`skin: 'paper'`. Rumours, which are written notes, open on the same burnt paper. The world pickup (`figures.ts`
`note`) is one shared prop: a charred rim and two small embers, so every placed note matches. Bestiary field notes
stay in the journal; they are a catalog, not papers found in the world.

## Verification

- `npm run check` must pass before commit. The violet fire's shader compiled for no one until round 50 (an undeclared uniform): read the
  browser console for `Shader Error` after changing `mountEffects.ts`, in the game and at `?mounts`.
- Live Steam purchase and entitlement were not available here. The coach house at `?mounts` shows each mount at rest, a walk and a gallop.
