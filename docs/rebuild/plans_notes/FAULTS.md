# What the engine's validator finds wrong in the plans themselves

Written by the engine's hand after running `validate.ts` over the plans' own data (`plans/<id>.json`, turned into the engine's plan files by `engine/to_engine.py`, which see below). Where the
engine refused something a designer had drawn for good reason, the engine was mended; what stands here is wrong in the drawing, or is missing from the data. Places are the sheet's: x, z, and heights
over the entrance's floor. Each has the smallest mending I can see; whoever builds the place may know a better.

No faults at all: **black_man, colour_out_of_space, medusa_gorgon, tsath, yhanthlei**. Nothing but a thing of the set standing in a doorway: **akeley, sentinel_hill, swamp_tomb, witch_house**.

## By place and chamber

**akeley**
- porch: `doorway_georgian` stands in the mouth of hall > porch (-28, -24): give it `walk: true`, if it is the doorway's own frame.
- buttery: `shelf_jars_a` stands in the mouth of lift > buttery (-21.7, -40.6): a metre to one side.

**alchemist_cellars**
- brink: the two broken floors at 1.6 and -2.2 cannot be come to, and are only to be looked at: `seen: true`; or open the ledge's edge (`rail: null`) over the upper one, if one is meant to drop on it.

**archives**
- shaft: its roof springs at -10 (floor -46, 36 m high), and its first door, gallery > shaft, has its sill at -9.5 and its head at -4.1. The whole place behind it is cut off by this. Make the shaft 42 m high.
- down: its ramp's foot is at -20 and the floor at -20.5; incline: the foot is at -32 and the floor at -32.5. Each a step of half a metre: bring the foot to the floor.
- sill and vault: 0.88 m of rock between them at (-74.6, 53.8), 0.9 the least: move one 0.1 m.

**curwen_catacombs**
- ossuary: its sloping roof is at -11.5 over the head of the stair, and the door from the cloister (sill -13, 2.2 m high) opens beside that head, where the roof has come down to 1.5 m. `high` is the height
  over the treads in a roof that follows (`roof: { kind: 'follow' }`): 2.3 clears the head's landing.

**edward_hutchinson**
- keep: the lift's cage (3.8 m square, in the middle) stands 4.3 m from every gallery. The planks that swing out to it (the note says so) are not in the data: a slab from the ring to the cage at -16, 0, 8 and
  15, each 1.6 m wide, toward that storey's door. Everything above the cellar hangs on it.

**elder_city**
- span: the bridge ends at x -59.6 and the teacher's stand begins at x -60.18: carry the bridge on to x -60.5.

**hound_churchyard**
- ossuary: the hill of bones, 3.8 m high, is drawn as a floor nobody can come to: a `mass`, or give it a ramp.

**martins_beach_horror**
- tower: the winding stair's last 66 degrees pass under the lantern room's floor, and it comes up at 70 degrees where the hole in that floor is: the hole should lie before its head, not beyond it. Draw the floor's
  sector from 70 clockwise to 364 (-290 to 4), the hole from 4 to 70.

**outsider_crypt**
- shaft: the ladder is at z 23.4 on the north side, the lip it should be got on from begins at z 25.6: the ladder goes to (-39, 25.5), facing south.
- door (the sunk road): the ramp is 3.6 m wide in a cutting 4.6 m wide: whoever steps off its side falls into a slot that cannot be left. Give the ramp 6 m: it is cut to the walls.

**shub_niggurath**
- swamp: the hummock stands 0.8 m out of the wet, and a step is 0.45 m at the most: make it 0.4 m, or give it a slope; or a `mass`, if nobody is to stand on it.

**simon_orne**
- tomb_house: the stair's well is 0.4 m wider than the stair on its east side, a slot to fall into that cannot be left: carry the stair to the wall (its middle at x 19, 2.4 m wide).

**sentinel_hill**
- barrow: `barrow_mouth` stands in the mouth of barrow > scarp (-22, -62): `walk: true`, if it is the doorway's own stones.

**swamp_tomb**
- sunken_door: `gate_iron_a` stands in the mouth of rungs > sunken_door (-33.5, -28.2): `walk: true` if it stands open, else a `gated` way.

**whateley_farm**
- hay_stair: the doorway from the stalls (z -89.7 to -88.3) opens against the flank of the stair's first steps (they begin at z -88). Put the door at z -87.2. All of the farm behind the barn hangs on it.
- goldcellar: `jar_stoneware_a` stands in the mouth of loft > goldcellar (-30.5, -60.5). landing: `gate_barred_cattle` in the mouth of landing > yard (5, -47): the way is a `shortcut`, and has its own bar.
- loft: a ladder's head at 4.7 wants 1.8 m of air: the roof's low side must not be the ladder's (the data does not say which side is low).

**witch_house**
- gulf: `rathole_plaster_gnawed` stands in the mouth of gulf > garret (-26.6, 15): a metre aside, or `walk: true`.

**yig**
- gullet: the door from the beat (z 113.4) opens 3.4 m up the flank of the gullet's stair, whose foot is at z 107.9. Put the door at z 107.2, or start the stair from z 113.
- beat: the serpent_man at (-31, 113.2) is meant for the gallery at -12 and stands 0.1 m past its edge: z 112.

## Plans whose data lacks their stairs

**deserted_house, old_man_house, shunned_cellar, waite_house**: every floor, flight, ramp and ladder within a chamber is said in words only ("a flight that climbs 4.4 m on a run of 5.9"), with no place. Their
walls and doorways lie well (no wall runs into another, every way finds its two walls); whether one can walk them will be known when the stairs are placed.

## For whoever turns the data into plan files

`engine/to_engine.py` (beside the scratch files, `python3 to_engine.py <ids> --to <folder> --types <module>`) is a better copy of `bin/plankit/to_engine.py`: a roof said to slope or follow over a stair becomes `follow`;
garrets become `truss` or `slant` with the low side away from the doors; a pit that lies over another chamber becomes a `hatch` of its own outline; a drop inside two chambers, one over the other, a `hatch`; a gallery's gaps
are measured at the wall.
