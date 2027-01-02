"""
What the Innsmouth man's original has of its own (tools/creatures/wear.py): "bulging, watery-blue eyes that seemed never to wink" (The Shadow over Innsmouth).
They are left as the generator made them and catch what light there is, on either skin; the white marks its painter laid over them for a gleam were blots.
"""

from wear_lit import eyeballs

BULGING = [((0.055, 1.657, 0.106), 0.030), ((-0.055, 1.657, 0.106), 0.030)]
DROPPED = {'base': ..., 'eldritch': ...}
LIT = {'base': eyeballs(BULGING, 0.45), 'eldritch': eyeballs(BULGING, 0.45)}
