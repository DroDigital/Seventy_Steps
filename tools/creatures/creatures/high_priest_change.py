"""
The beats of the High Priest's change of phase (docs/PHASE_CHANGES.md, "A change of body"; docs/creature_models/high_priest.md), in
frames from the change: one unveiling played by two bodies at once. "Then the figured silk slipped a trifle from one of the
greyish-white paws, and Carter knew what the noisome high-priest was": the first body (high_priest_fall.phase) lets its piping break
off, shudders and bulges under the silk, and lets one paw be seen; then the silk goes, and what wore it rears up out of it on its own
haunches (high_priest_eldritch_fall.slip, the game's move `priest_slip`), the mask still on, and comes down on its paws. The tale's
moon-beasts "could expand and contract at will": it swells out of the robe, and nothing in it is torn. Nothing bleeds, and nothing
cries out ("these toad-things had no voices").

The silk is the same on both bodies (high_priest_cloth.py). On SWAP, in the stillness of HOLD, the mask, the flute and the bare left
paw go from the first body to the second, on that frame in the same places: the mask as it hangs on the robed body in its rest pose, the
flute and the paw as FLUTE and BARE have them; what else there is of the second lies inside the robe, drawn small. The robe slides on the
first body, and on ROBE, in the midst of it, the second's stands in its place, the same silk made up slid (HEAP). The first's cape and
its emptied sleeves fall away and stay on the floor. Metres, in his frame: +z ahead, +x his left.
"""

FRAMES = 190  # the whole change (data/entities/named.ts: the phase's `opening`)
HUSH = 6  # the piping breaks off, the flute sinks from the mask
SHUDDER = (8, 46)  # it runs up him from the hem, building
SWELLS = (14, 25, 35)  # what is under the silk thrusts it out: low on his right, in his left flank, behind the shoulders
PAW = (40, 62)  # the left sleeve slips back, and the paw is bare
HOLD = (62, 80)  # nobody moves: the mask bent to the paw, then lifted
SWAP = 78  # mask, flute and bare paw go from the first body to the second
SLIP = (80, 114)  # all the silk goes at once: the robe down round the haunches, the cape off behind, the sleeves empty
ROBE = 112  # the robe goes from the first body, down in its heap, to the second
# under the first height both robes are Tripo's as made, in one place; the slid silk's folds lie between it and the second (lower before, higher
# behind), out to the third from the middle
HEAP = (0.5, 0.68, 0.78)
RISE = (82, 120)  # it swells and rears to its whole height out of it
DOWN = (126, 141)  # it comes forward and down on its forepaws, which strike the floor on the later frame
ADVANCE = (132, 176)  # the move's `advance`: 1.4 m
LOOK = (150, 178)  # the mask comes up and round, and something stirs beneath it
BARE = ((0.56, 0.86, 0.56), (0.1, -0.15, 0.98))  # the bare left paw on SWAP: its middle, and its way from wrist to tip; palm down
PAW_SIZE = 0.62  # how much of its full size it is by then: it swells as it comes out
PAW_FROM = ((0.6, 1.1, 0.33), (0.56, 0.78, 0.52), (0.0, 0.51, 0.86))  # the left paw on Tripo's slipped body 2.28 m high: its wrist, its tip, and the way its back faces; its middle is halfway
FLUTE = ((-0.42, 0.84, 0.6), (-0.5, -0.78, 0.37))  # the flute on SWAP, hanging in the right paw: its middle, and its way from mouthpiece to bell
FLUTE_LONG = 0.8  # its length on either body
CAPE = (SLIP[0], SLIP[0] + 34, (0.05, 0.03, -0.78))  # the frames the cape falls on, and where its middle comes to lie: behind him
SLEEVES = (SLIP[0] + 4, SLIP[0] + 30, ((0.74, 0.03, 0.02), (-0.76, 0.03, -0.1)))  # the sleeves, dropped empty to either side: left, right
