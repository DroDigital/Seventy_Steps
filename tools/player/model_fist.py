"""The investigator's right hand closed on a weapon (2026-12-09, grip.py): the gloved fingers curled round the channel across the palm, each round its own
part of it, the index nearest the blade and the little finger nearest the heel of the hand; the thumb laid over the index; the back of the hand square to the
wrist, its knuckles in a line. In the hand's frame: the wrist at the origin, the fingers down -y, the palm toward +x (toward him, the arm hanging), the thumb +z.
The left hand keeps model_body.hand(): what it holds (the revolver, a flask) is modelled for that fist.
"""
import numpy as np
from kit import bevel, hull_points, shade
from kit_forms import tube
from palette import LEATHER
import grip as G

R_GRIP = 0.0165  # the channel's radius: a stick's, a haft's, a hilt's
FINGERS = ((0.029, -0.0835, 0.03, 0.0098), (0.0095, -0.085, 0.0105, 0.0098), (-0.0095, -0.0825, -0.0085, 0.0093), (-0.0275, -0.0775, -0.027, 0.0085))  # along the channel, the knuckle's y and z, the finger's radius: index to little finger
U = np.cross(G.ALONG, np.array([1.0, 0.0, 0.0]))  # in the plane square to the channel: +x is the palm's side, U toward the wrist


def _ring_point(centre, radius, deg):
    a = np.radians(deg)
    return centre + radius * (np.cos(a) * np.array([1.0, 0.0, 0.0]) + np.sin(a) * U)


def finger(s, ky, kz, r, c):
    """A finger from its knuckle on the back of the hand, down past the channel's far side and up its palm side, its tip against the heel of the thumb."""
    centre = G.CENTRE + s * G.ALONG
    rad = R_GRIP + r * 0.95
    knuckle = np.array([-0.017, ky, kz])
    path = [knuckle] + [_ring_point(centre, rad, d) for d in (205, 240, 275, 310, 345, 20, 50)]
    radii = [r * 1.05] + [r] * 5 + [r * 0.92, r * 0.85]
    return tube(np.array(path), radii, c, n=6)


def fist(c=LEATHER):
    lighter = lambda k: shade(c, k)
    knuckles = [(f[1], f[2]) for f in FINGERS]
    back = [(-0.033, -0.012, z) for z in (-0.041, 0.041)] + [(0.006, -0.012, z) for z in (-0.04, 0.04)]
    for ky, kz in knuckles:
        back += [(-0.029, ky + 0.004, kz + d) for d in (-0.009, 0.009)] + [(-0.004, ky + 0.009, kz + d) for d in (-0.009, 0.009)]
    parts = [bevel(0.1, 0.05, 0.108, 0, 0.0, 0.0, lighter(0.92), 0.01),  # the glove's cuff over the sleeve
             hull_points(np.array(back), c)]  # the back of the hand down to the knuckles
    parts += [bevel(0.022, 0.016, 0.019, -0.026, ky + 0.002, kz, lighter(1.08), 0.005) for ky, kz in knuckles]  # the knuckles, standing out of the glove
    parts += [finger(s, ky, kz, r, lighter(0.97 - 0.03 * i)) for i, (s, ky, kz, r) in enumerate(FINGERS)]
    parts.append(hull_points(np.array([(0.0, -0.02, -0.038), (0.0, -0.02, -0.005), (0.02, -0.026, -0.036), (0.02, -0.03, -0.008),  # the heel of the hand, round the channel's end
                                       (0.0, -0.05, -0.04), (0.016, -0.046, -0.034), (0.0, -0.052, -0.012)]), lighter(0.95)))
    parts.append(hull_points(np.array([(0.0, -0.014, 0.008), (0.0, -0.014, 0.036), (0.02, -0.022, 0.012), (0.022, -0.026, 0.038),  # the ball of the thumb
                                       (0.0, -0.05, 0.03), (0.02, -0.048, 0.044), (0.008, -0.056, 0.042)]), lighter(1.02)))
    thumb = np.array([(0.012, -0.03, 0.03), (0.026, -0.05, 0.046), (0.038, -0.068, 0.047), (0.046, -0.08, 0.04)])
    parts.append(tube(thumb, [0.0115, 0.011, 0.0102, 0.0095], lighter(1.05), n=6))  # the thumb, laid over the index
    return parts
