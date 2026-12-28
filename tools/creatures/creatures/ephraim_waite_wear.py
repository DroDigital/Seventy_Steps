"""
What Ephraim's original has of its own (tools/creatures/wear.py): "Haven't you seen old Ephraim's soul glaring out of that she-devil's eyes dozens of times"
(The Thing on the Doorstep). The eyes are the generator's, dark and set, and catch what light there is, so that the glare is found in the dark; the pale marks
its painter laid had blotted them out. The other skin, "Asenath's rotting carcass", is her painter's (creatures/ephraim_waite_paint.py), who lays it on the
original as it is.
"""

from wear_lit import eyeballs

EYES_ = [((0.033, 1.460, 0.136), 0.015), ((-0.033, 1.460, 0.136), 0.015)]
DROPPED = {'base': ..., 'eldritch': ...}
LIT = {'base': eyeballs(EYES_, 0.95), 'eldritch': eyeballs(EYES_, 0.95)}
