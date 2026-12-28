"""
What the zoog's original has of its own (tools/creatures/wear.py): “one sees their weird eyes long before one can discern their small, slippery brown outlines”
(The Dream-Quest of Unknown Kadath). The generator's own amber eyes, with their dark slits, catch what light there is, so that they are what is found of it.
"""

from wear_lit import eyeballs

BALLS = [((0.058, 0.4, 0.231), 0.032), ((-0.058, 0.4, 0.231), 0.032)]
LIT = {'base': eyeballs(BALLS, 0.40)}
