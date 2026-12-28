"""
What the dressing is told of Simon Orne (tools/creatures/wear.py): his drawn smallsword, blade, shell, bow and grip, is the repository's own
(simon_orne_sword.py), though his fist is closed about it. The eyes are his picture's (mends/simon_orne.py), and catch what light there is under the brim,
they and not the lids about them; the marks his painter laid stood on and beneath them like two pale coins.
"""

from wear_lit import eyeballs

HANDMADE = ('sword',)
DROPPED = {'base': ...}
LIT = {'base': eyeballs([((-0.0352, 1.6395, 0.120), 0.0190), ((0.0318, 1.6421, 0.120), 0.0190)], 0.8, lids=False)}
