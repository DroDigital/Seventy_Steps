"""
An eye's lids let down or drawn back, on a head made in one skin: its ball and its lids are one mesh, and a lid is no row of points there but
an edge that runs through triangles. So a lid's fall is a stretching of the whole socket, evenly, from the brow's bone to the cheek (first
made for Hypnos, creatures/hypnos_face.py; the Great One's eyes are done so too, creatures/great_ones_face.py).

    Eye(across, lower, upper, ball, middle, above, below, front, thick, rim, back)
        an eye measured on a drawn head: the heights of its two edges (`lower`, `upper`) by how far across (`across`); its ball by a square
        fit (`ball`: 1, x, y, xx, yy, xy about `middle`); the socket's bounds (`above`, `below`); `front(x, y)`, how far ahead the face's
        foremost skin stands; `thick`, how far a lid stands over the ball; `rim` (under the upper edge, over it, over the lower edge, under
        it: where a point goes over from ball to lid) and `back` (the same, where the moved lid goes over into the face again)
    eye.lidded(a, y, z, low, high)
        points (across, up, ahead) moved so that the edges stand at low(lower, upper) and high(lower, upper): their new heights, and how
        far ahead they stand
"""

from __future__ import annotations

import numpy as np


def smooth(lo, hi, v):
    t = np.clip((v - lo) / (hi - lo), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


class Eye:
    def __init__(self, across, lower, upper, ball, middle, above, below, front, thick, rim, back):
        self.across, self.lower, self.upper = across, lower, upper
        self.fit, self.middle = ball, middle
        self.above, self.below = above, below
        self.front, self.thick, self.rim, self.back = front, thick, rim, back

    def ball(self, x, y):
        a, b = x - self.middle[0], y - self.middle[1]
        k = self.fit
        return k[0] + k[1] * a + k[2] * b + k[3] * a * a + k[4] * b * b + k[5] * a * b

    def lidded(self, a, y, z, low, high):
        yl, yu = np.interp(a, self.across, self.lower), np.interp(a, self.across, self.upper)
        to_l, to_u = low(yl, yu), high(yl, yu)
        over = to_u + (y - yu) * (self.above - to_u) / (self.above - yu)
        between = to_l + (y - yl) * (to_u - to_l) / (yu - yl)
        under = self.below + (y - self.below) * (to_l - self.below) / (yl - self.below)
        new = np.where(y > yu, over, np.where(y > yl, between, under))
        r, b = self.rim, self.back
        lid = np.maximum(smooth(yu - r[0], yu + r[1], y), smooth(yl + r[2], yl - r[3], y))  # (0 the ball, 1 the skin about it)
        ball = self.ball(a, new)
        kept = self.front(a, new) + np.minimum(z - self.front(a, y), 0.0)
        rejoin = np.maximum(smooth(yu - b[0], yu + b[1], new), smooth(yl + b[2], yl - b[3], new))
        skin = np.maximum(ball + self.thick, kept) * rejoin + (ball + self.thick) * (1.0 - rejoin)
        return new, ball + (skin - ball) * lid
