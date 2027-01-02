"""
The Venusian man-lizard's pictures (tools/creatures/wear_retouch.py): the body, the stump, the snout and the tentacle were made one by one, and each came of a
colour of its own: a green front and a grey back, lime feet, a colourless nose, feelers of brass.
"""

from __future__ import annotations

import numpy as np

from paint import _value_noise
from wear_retouch import ramp

HIDE, BLOTCH = (86, 104, 56), (62, 62, 36)  # the green the generator gave its arms and its thighs, a little fuller: by moon the game lays blue over all of it
PALE = (122, 126, 82)
MUD = (82, 66, 42)
EYES = ((0.0793, 0.946, 0.109), (-0.0793, 0.946, 0.109))
SILT = 0.38  # how light the mud is, on the shin as on the stump that is set under it
STRAP = (0.5625, 0.0125)  # the hide strap about its hips: its middle's height and half its breadth (venusian_man_lizard_arms.py BELT, in the stance it was made in)
LEATHER, STITCH = (92, 56, 36), (168, 148, 108)
POISON = (116, 146, 50)  # the wet green of a dart's head


def _blotched(q, fine, seed):
    """How far each place lies in a blotch of its hide (0..1), so many of them to its height."""
    return ramp(0.53, 0.63, 0.7 * _value_noise(q * fine, seed) + 0.3 * _value_noise(q * fine * 3.1, seed + 1)).astype(np.float32)


def _mud(q, dry, wet):
    """How far each place is muddied: not at all from the height `dry` up, wholly under `wet`, its edge run and splashed."""
    return ramp(dry, wet, q[..., 1] + 0.16 * (_value_noise(q * [14.0, 5.0, 14.0], 3) - 0.5) + 0.10 * (_value_noise(q * 31.0, 4) - 0.5)).astype(np.float32)


def _body(p):
    """“the green, slimy, frog-like skin” (In the Walls of Eryx): its front came a frog's and its back grey stone. Its belly, its scabs and its eyes stay as they were."""
    q, n = p.at
    front = ramp(-0.10, 0.25, n[..., 2]) * (1.0 - ramp(0.085, 0.115, np.abs(q[..., 0]))) * ramp(0.38, 0.44, q[..., 1]) * (1.0 - ramp(0.86, 0.88, q[..., 1]))
    belly = np.maximum(p.hue(84, 34) * ramp(0.030, 0.048, p.strength) * ramp(-0.35, 0.05, n[..., 2]), 0.85 * front * (1.0 - p.hue(122, 34)))
    eyes = np.maximum(*(p.ball(at, 0.040) for at in EYES))
    blue = p.hue(250, 95) * ramp(0.005, 0.013, p.strength)  # the shade the generator laid down its right side
    skin = np.maximum(1.0 - belly, blue) * (1.0 - eyes)
    back = 1.0 - p.hue(122, 40) * ramp(0.030, 0.050, p.strength)
    p.dye(HIDE, 0.45 + 0.50 * back, skin)
    spots = _blotched(q, 21.0, 7) * skin * ramp(0.35, -0.25, n[..., 2])
    p.dye(BLOTCH, 0.70, spots).light(0.78, spots, about=0.50)
    mud = _mud(q, 0.42, 0.22) * (1.0 - eyes)
    p.light(0.86, mud * skin, about=0.50).evened(SILT, 0.90, ramp(0.32, 0.22, q[..., 1]), wide=0.03)
    p.dye(MUD, 0.86, mud * skin).dye(MUD, 0.94, ramp(0.26, 0.18, q[..., 1]))
    _strap(p)


def _strap(p):
    """The strap that the tube and the pouch hang by (docs/creature_models/venusian_man_lizard.md): of the pouch's own hide, a stitch along each edge, and the
    skin dented dark beneath it."""
    height, half = STRAP
    q = p.at[0]
    trunk = np.abs(q[..., 0]) < 0.19
    up = q[..., 1] - height - 0.004 * np.sin(9.0 * q[..., 0] + 1.0) - 0.003 * np.sin(23.0 * q[..., 2])
    strap = ramp(half * 1.08, half * 0.92, np.abs(up)) * trunk
    under = ramp(-half * 2.1, -half, up) * ramp(half * 1.7, half, up) * trunk
    light, colour = p.covered(strap > 0.0, ('eryx_pouch', 0, (-0.30, 0.30, 0.20, 0.60), 90), np.array([0.0, 1.0, 0.0]), wide=0.03, even=0.8)
    p.light(0.62, under)
    p.over(np.clip(0.34 + 0.9 * (light - light[strap > 0.5].mean()), 0.16, 0.62) * (1.0 - 0.30 * ramp(0.55, 1.0, np.abs(up) / half)), colour, strap)
    p.dye(LEATHER, 0.75, strap)
    seam = ramp(half * 0.10, half * 0.05, np.abs(np.abs(up) - half * 0.66)) * (np.sin((q[..., 0] + 0.7 * q[..., 2]) * 620.0) > -0.2) * trunk
    p.light(1.75, seam).dye(STITCH, 0.70, seam)


def _stump(p):
    """“their odd, thick stumps, and their suction-discs made curious noises in the mud”: muddied from the disc to the knee, as the leg is that they stand
    under, and the disc's rim the most: it came as clean as cream."""
    rim = ramp(0.16, 0.05, p.at[0][..., 1])
    p.evened(SILT, 0.85, wide=0.20).light(0.72, rim).dye(MUD, 0.94)


def _sword(p):
    """“swords” (In the Walls of Eryx): a dark, chipped, straight metal. The black of its middle stays; its bare edges and its chips are a third to a half
    lighter, by which a blow with it is seen in a lantern's light."""
    blade = ramp(0.24, 0.27, p.at[0][..., 1])
    edge = np.maximum(ramp(0.28, 0.46, p.L), ramp(0.020, 0.032, np.abs(p.at[0][..., 0])))
    p.light(1.16 + 0.30 * edge, blade).dye((164, 160, 148), 0.5, blade * edge)


def _snout(p):
    """“with a snout like a tapir's”: of its head's green, paler beneath."""
    under = ramp(0.1, 0.8, p.at[1][..., 2])
    p.dye(HIDE, 0.92, 1.0 - 0.45 * under).light(0.86, 1.0 - 0.5 * under, about=0.62)


def _tentacle(p):
    """“four long, ropy pectoral tentacles”: flesh of its breast, not brass."""
    p.dye(PALE, 0.92).light(0.92, about=0.60)


def _pouch(p):
    """“swords and poison darts” (In the Walls of Eryx): the heads of the six darts that stand in its pouch were bare grey points, and the one it blows has a wet green
    head. They are as green, and as they were but for that: the shafts are wood, the pouch its hide."""
    x, y = p.at[0][..., 0], p.at[0][..., 1]
    wood = p.hue(68, 40) * ramp(0.020, 0.040, p.strength)
    starts = np.where(x < -0.02, 0.865, 0.745)  # (the two long ones at its left are blades to half their length)
    head = ramp(starts, starts + 0.02, y) * np.maximum(ramp(0.45, 0.85, 1.0 - wood), ramp(0.945, 0.955, y))
    dipped = np.where(x < -0.02, 0.800, 0.832)  # (and the poison has run down the shafts: the spikes of the shipped body end lower, and wear of each dart what is there)
    head = np.maximum(head, ramp(dipped, dipped + 0.02, y))
    p.light(1.12, head, about=0.62).dye(POISON, 0.88, head, least=0.5)


MENDED = {'venusian_man_lizard': _body, 'eryx_stump': _stump, 'eryx_snout': _snout, 'eryx_tentacle': _tentacle, 'eryx_sword': _sword, 'eryx_pouch': _pouch}
