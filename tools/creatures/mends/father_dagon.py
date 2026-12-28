"""
Father Dagon's picture (tools/creatures/wear_retouch.py).
"""

from __future__ import annotations

from wear_retouch import ramp

SICKLY = (184, 179, 150)  # his belly's: a pale yellowish grey


def _father_dagon(p):
    """“glassy, bulging eyes” (Dagon): two balls of one pale glass; the one on his right lay in the shade the generator painted into the picture. “Vast,
    Polyphemus-like, and loathsome”: his belly came the yellow of butter on a slate-grey hide, and is brought more than half of the way to the sickly pale grey
    of what lies where no light comes; its own light and dark stand as they were."""
    p.light(1.42, p.ball((-0.0604, 0.8356, 0.452), (0.0125, 0.0165, 0.02), 0.25))
    p.dye(SICKLY, 0.6, p.hue(90, 35) * ramp(0.026, 0.044, p.strength))


MENDED = {'father_dagon': _father_dagon}
