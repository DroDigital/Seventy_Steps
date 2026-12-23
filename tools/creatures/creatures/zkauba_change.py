"""
The beats of Zkauba's change of phase (docs/PHASE_CHANGES.md, "A change of body"; docs/creature_models/zkauba.md), in frames from the change: one
unmasking played by two bodies at once. The man in the coat (zkauba_fall.phase) stops, and the buzz in him rises; the wax slips on the face, and the
eyes stay where they were; a mitten drops, and what comes out of that sleeve is too long and goes on coming. Then the ribs of the coat bulge, the
seams go, and the wizard (zkauba_eldritch_fall.unmask, the game's move `zkauba_unmask`) comes out of it: his lower arms first, his key out of the
other mitten, his snout from under the mask, and the whole of him forward out of the clothes, which stand a moment on nothing and fall. He sinks
into his own shape with a long rattle, turns the key over, and looks at you. Nothing has wounded him: no blood.

What goes from one body to the other is in one place on both when it goes: the left claw inside its mitten (MITTEN), and the key with the claw that holds
it inside the other (OTHER). What else there is of the second is drawn to nothing till the coat hides it. Metres, in his frame: +z ahead, +x his left.
"""

import numpy as np

from zkauba_kit import path

FRAMES = 190  # the whole change (data/entities/named.ts: the phase's `opening`)
HUSH = 8  # he stops dead
WAX = (10, 30)  # the wax goes sideways on the face
MITTEN = 34  # the left mitten drops; the claw in it is the second body's from here
REACHES = (36, 66)  # it goes on coming out of the sleeve
RIBS = (44, 72)  # the coat bulges at the ribs, one side and then the other
SEAMS = 72  # both seams go: the lower arms come through them
UNFOLD = (72, 106)  # and unfold
OTHER = 84  # the right mitten drops, and the key is in a claw
SNOUT = (84, 98)  # it comes out from under the mask, and pushes
MASK = (95, 122)  # the mask falls, and lies face up
HAT = (101, 133)
OUT = (88, 110)  # he comes forward out of the clothes
FAR = 0.44  # so far ahead of them
STANDS = (96, 106)  # they stand on nothing
FALLS = (106, 134)  # and fall
SINKS = (110, 140)  # he sinks into his own shape
TURNS = (138, 164)  # the key turned over
LOOK = 160  # and he looks at you
ADVANCE = (150, 176)  # the move's `advance`: 0.6 m

KEY_TIP = path((0, (-0.19, 1.25, 0.52)), (24, (-0.17, 1.24, 0.53), 'smooth'), (60, (-0.18, 1.26, 0.55), 'smooth'), (OTHER, (-0.17, 1.27, 0.56), 'smooth'))  # the key's end in the one hand and in the other, till OTHER
KEY_WAY = path((0, (0.10, 0.50, 0.86)), (OTHER, (0.06, 0.46, 0.88), 'smooth'))
SLEEVE = path((12, (0.330, 0.840, 0.200)), (28, (0.300, 1.060, 0.355), 'smooth'), (MITTEN, (0.300, 1.075, 0.365), 'smooth'), (52, (0.305, 1.090, 0.350), 'smooth'), (SEAMS, (0.310, 1.070, 0.345), 'smooth'))  # where the end of the left sleeve is
ALONG = np.array([0.215, -0.34, 0.915]) / np.linalg.norm([0.215, -0.34, 0.915])  # the way it is held out, and what comes out of it
LONG = 0.40  # metres of him that come out behind the claw
HEAP = np.array([0.0, 0.0, 0.0])  # where the clothes lie
