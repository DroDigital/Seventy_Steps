"""
The book Wilbur Whateley carries: his grandfather's defective Dr. Dee *Necronomicon*, which in the tale he brought to Miskatonic to
collate with the library's Latin copy (the sheet's "worn leather-bound folio"). A box on a bone of its own (`book`, on his chest), made
here: tucked under his left arm where it rests, or held in his left hand, as the channel `book` (w: 0 tucked, 1 in the hand) says; the
solver (`place`) sets its bone each frame between the two. Metres, his left +x, ahead +z.
"""

from __future__ import annotations

import numpy as np

from rig import qinv, qmul, qrot, slerp

SIZE = (0.07, 0.40, 0.30)  # thick (across him), tall, deep: a folio in a giant's hand
TUCKED = np.array([0.445, 1.82, -0.14])  # its middle, tucked under his left arm against the side of his coat
HELD_OFF = 0.055  # how far off his palm its middle lies when held (half its thickness, and the hand's)
HELD_ALONG = 0.10  # and how far along his hand from the wrist


def head():
    return TUCKED - np.array([0.0, SIZE[1] / 2, 0.0])


def tail():
    return TUCKED + np.array([0.0, SIZE[1] / 2, 0.0])


def _mat_quat(m):
    """A rotation matrix's quaternion (x, y, z, w)."""
    t = np.trace(m)
    if t > 0.0:
        s = np.sqrt(t + 1.0) * 2.0
        q = [(m[2, 1] - m[1, 2]) / s, (m[0, 2] - m[2, 0]) / s, (m[1, 0] - m[0, 1]) / s, 0.25 * s]
    elif m[0, 0] > m[1, 1] and m[0, 0] > m[2, 2]:
        s = np.sqrt(1.0 + m[0, 0] - m[1, 1] - m[2, 2]) * 2.0
        q = [0.25 * s, (m[0, 1] + m[1, 0]) / s, (m[0, 2] + m[2, 0]) / s, (m[2, 1] - m[1, 2]) / s]
    elif m[1, 1] > m[2, 2]:
        s = np.sqrt(1.0 + m[1, 1] - m[0, 0] - m[2, 2]) * 2.0
        q = [(m[0, 1] + m[1, 0]) / s, 0.25 * s, (m[1, 2] + m[2, 1]) / s, (m[0, 2] - m[2, 0]) / s]
    else:
        s = np.sqrt(1.0 + m[2, 2] - m[0, 0] - m[1, 1]) * 2.0
        q = [(m[0, 2] + m[2, 0]) / s, (m[1, 2] + m[2, 1]) / s, 0.25 * s, (m[1, 0] - m[0, 1]) / s]
    q = np.array(q)
    return q / np.linalg.norm(q)


def held(J):
    """Where its middle lies in his left hand at rest, and the turn from how it rests tucked to how it lies there: its broad face on his
    palm, its spine along his hand."""
    wrist, knuckle = np.asarray(J['wrist'], float), np.asarray(J['knuckle'], float)
    palm = np.asarray(J['palm'], float)
    palm /= np.linalg.norm(palm)
    along = knuckle - wrist
    along /= np.linalg.norm(along)
    up = along - palm * (along @ palm)
    up /= np.linalg.norm(up)
    x = palm
    z = np.cross(x, up)
    m = np.stack([x, up, z], 1)  # (its thickness along the palm's way, its height along the hand)
    at = wrist + along * HELD_ALONG + palm * HELD_OFF
    return at, _mat_quat(m)


def place(sk, ch, rot, pos, J):
    """The book's bone set between tucked and held (`book`, w), from where his chest and left hand are this frame."""
    w = float(np.clip(np.asarray(ch.v('book', (0.0,))).ravel()[0], 0.0, 1.0))
    if w <= 0.0:
        rot['book'] = np.array([0.0, 0.0, 0.0, 1.0])
        return
    wq, wp = sk.world(rot, pos)
    c, h, b = sk.index('chest'), sk.index('handL'), sk.index('book')
    at, turn = held(J)
    hb = sk.head[b]
    tucked_q, tucked_p = wq[c], wp[c] + qrot(wq[c], hb - sk.head[c])
    held_q = qmul(wq[h], turn)
    held_p = wp[h] + qrot(wq[h], qrot(turn, hb - TUCKED) + at - sk.head[h])
    q = slerp(tucked_q, held_q, w)
    p = tucked_p + (held_p - tucked_p) * w
    rot['book'] = qmul(qinv(wq[c]), q)
    pos['book'] = qrot(qinv(wq[c]), p - wp[c]) - sk.offset(b)


def piece():
    """The book: a box, its corners each a point of its own so its faces are flat; on its bone."""
    hx, hy, hz = (s / 2 for s in SIZE)
    corners = np.array([[x, y, z] for x in (-hx, hx) for y in (-hy, hy) for z in (-hz, hz)]) + TUCKED
    faces = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    pts, tris = [], []
    for f in faces:
        base = len(pts)
        pts += [corners[i] for i in f]
        tris += [(base, base + 1, base + 2), (base, base + 2, base + 3)]
    pts, tris = np.array(pts), np.array(tris)
    out = []
    for t in tris:  # outward
        c = pts[t].mean(0)
        nrm = np.cross(pts[t[1]] - pts[t[0]], pts[t[2]] - pts[t[0]])
        out.append(t if nrm @ (c - TUCKED) >= 0.0 else t[::-1])
    return {'points': pts, 'tris': np.array(out), 'bones': ['book'] * len(pts), 'blend': [()] * len(pts)}


TRIS = 12
