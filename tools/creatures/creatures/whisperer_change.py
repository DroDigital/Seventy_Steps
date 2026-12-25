"""
The beats of the Whisperer's change of phase (docs/PHASE_CHANGES.md; docs/creature_models/whisperer.md, "Rework 3"), in frames from the
change: one transformation played by two bodies at once. The first (whisperer_fall.phase) strains and is torn open where it sits and
is left sagged in the chair; the second (whisperer_eldritch_fall.unfold, the game's move `whisperer_unfold`) swells under the gown
unseen, comes out through the tear head first, a pair of limbs at a time, opens its wings over the chair's back and rises off it. Both
clips are keyed to these, so what tears is where the thing comes through on the same frame.
"""

FRAMES = 200  # the whole change (data/entities/named.ts: the phase's `opening`)
STRAIN = 6  # the gown begins to heave
TEAR = 34  # the gown's breast and the hood split, the waxen face goes
HEAD = (36, 48)  # the ellipsoid pushed up through the hood
LIMBS = (58, 72, 86)  # the great nipper-limbs burst out at the gown's sides, then each lesser pair
WINGS = (98, 124)  # the wings drawn up from behind its back and snapped open over the chair
RISE = (128, 178)  # it lifts out of the gown and off the chair, and comes forward (the move's `advance`)
CRY = 184  # hung before the chair, it buzzes
SEAT = (0.0, -0.9, -0.27)  # where its thorax's root sits while it is under the gown, in its own frame (it is drawn 0.4 m up): its neck at the man's
STOOD = (0.0, 0.5, 0.24)  # how far it has reared up out of the seat by the time its wings open (from SEAT): their roots over the chair's top
MASK = (TEAR, TEAR + 28, (-0.2, -0.08, 0.62))  # the waxen face: the frames it falls on, and where its bone comes to lie (the first body's frame: whisperer_shed.py)
HANDS = (LIMBS[0] + 3, LIMBS[0] + 28, ((0.33, -0.01, 0.44), (-0.36, -0.01, 0.38)))  # the hands, flung from the sleeves by the nippers: left, right
SAG = (WINGS[0] + 10, RISE[0] + 14)  # the gown dragged up as it rears and let fall emptied into the seat

