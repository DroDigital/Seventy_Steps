"""
The Ancient Ones' pictures (tools/creatures/wear_retouch.py): the Shape's swathings, its mitre and its sceptre, made one by one and each lit from one side.
"""

from __future__ import annotations

import numpy as np
from scipy.spatial import cKDTree

from wear_retouch import ramp

BONE = (188, 179, 160)  # the cloth of the first body, whose foot it sits on
CORNERS = 45.0, 165.0, 285.0  # degrees, from ahead toward its left: between the first two of these corners of the stone lie the sides that were lit
STONE = (62, 82, 74)  # "stone darker, green-black, its signs worn" (docs/creature_models/ancient_ones.md)


def _signs(p):
    """The place of each point on the side of the stone two sides on: the two that are lit are followed by two that are not, and those by the last two. Found on that
    side by its height and how far along it lies: how deep it is cut there is that side's own."""
    q, n = (v[p.laid] for v in p.at)
    turn, lit = np.degrees(np.arctan2(q[:, 0], q[:, 2])) % 360.0, []
    for middle in (75.0, 135.0):
        c, s = np.cos(np.radians(middle)), np.sin(np.radians(middle))
        out, along = np.array([s, 0.0, c], np.float32), np.array([c, 0.0, -s], np.float32)
        on = (np.abs(turn - middle) < 31.0) & (q[:, 1] < 0.19) & (n @ out > 0.35)
        lit.append((out, along, cKDTree(np.stack([q[on] @ along, q[on, 1]], 1)), q[on] @ out, n[on]))

    def place(points, way):
        turn = np.degrees(np.arctan2(points[:, 0], points[:, 2])) % 360.0
        a = np.radians(np.where((turn > CORNERS[1] - 3.0) & (turn < CORNERS[2]), -120.0, 120.0))
        x, z = points[:, 0] * np.cos(a) + points[:, 2] * np.sin(a), points[:, 2] * np.cos(a) - points[:, 0] * np.sin(a)
        first = np.degrees(np.arctan2(x, z)) % 360.0 < 105.0
        to, faced = np.zeros((len(points), 3), np.float32), np.zeros((len(points), 3), np.float32)
        for some, (out, along, tree, deep, ways) in zip((first, ~first), lit):
            u, y = x[some] * along[0] + z[some] * along[2], points[some, 1]
            d, k = tree.query(np.stack([u, y], 1), 4, workers=-1)
            w = 1.0 / (d + 1e-4) ** 2
            w = (w / w.sum(1, keepdims=True)).astype(np.float32)
            to[some] = u[:, None] * along + (w * deep[k]).sum(1)[:, None] * out + y[:, None] * np.array([0.0, 1.0, 0.0], np.float32)
            faced[some] = (w[..., None] * ways[k]).sum(1)
        return to, faced
    return place


def _stone(p):
    """“gigantic hieroglyphed pedestals”: it is cut with signs all round, but was lit from its left: its other four sides came black, with nothing to be seen on them. They
    have the signs of the two that were lit; and the whole of it is let up from black to green-black."""
    q, _ = p.at
    stone = ramp(0.186, 0.174, q[..., 1])
    turn = np.degrees(np.arctan2(q[..., 0], q[..., 2])) % 360.0
    lit = ramp(CORNERS[0] - 2.0, CORNERS[0] + 1.0, turn) * ramp(CORNERS[1] + 2.0, CORNERS[1] - 1.0, turn)
    p.taken(stone * (1.0 - lit), _signs(p))
    p.L = p.L + (0.05 + 0.30 * p.L) * stone
    p.dye(STONE, 0.6, stone)


def _cloth(p):
    """The swathings came as dark as wet slate beside the pale cloth they fall on; and stone where they hide a stone."""
    q, _ = p.at
    cloth = 1.0 - ramp(0.215, 0.185, q[..., 1])
    p.light(1.62, cloth, about=0.62).dye(BONE, 0.45, cloth)


def _fold(p):
    p.light(1.40, about=0.66).dye(BONE, 0.40)


def _mitre(p):
    """“tall, uncertainly coloured mitres”: red, blue and white that run into one another. On the side it shows, all three stood in the dark."""
    shade = ramp(0.62, 0.36, p.L)
    p.light(1.75, shade, about=0.62)
    p.ab = p.ab * (1.0 + 0.35 * shade[..., None])


def _sceptre(p):
    """Carved all round, and black behind."""
    p.evened(0.50, 0.65, ramp(0.45, 0.30, p.L), most=2.4)


MENDED = {'ancient_ones': _stone, 'ancient_ones_a2': _cloth, 'ancient_ones_fold': _fold, 'ancient_ones_mitre2': _mitre, 'ancient_ones_sceptre': _sceptre}
