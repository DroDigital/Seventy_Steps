"""
The book Wilbur Whateley carries: his grandfather's defective Dr. Dee *Necronomicon*, which in the tale he brought to Miskatonic to
collate with the library's Latin copy (the sheet's "worn leather-bound folio"). A box on a bone of its own (`book`, on his chest), made
here: tucked under his left arm where it rests, or held in his left hand, as the channel `book` (w: 0 tucked, 1 in the hand) says; the
solver (`place`) sets its bone each frame between the two (and `gripped` closes his left hand on it). Metres, his left +x, ahead +z.
"""

from __future__ import annotations

import numpy as np

from rig import qinv, qmul, qrot, slerp

SIZE = (0.10, 0.40, 0.30)  # thick (across him), tall, deep: a fat folio in a giant's hand (thick as the gap his claw closes on)
TUCKED = np.array([0.445, 1.82, -0.14])  # its middle as it is made (and painted): under his left arm, as it lies at rest
# held (2026-12-13; it lay through his palm, its top in his sleeve): clasped in his three-fingered claw, its top edge under the knuckles
# that hook over it, its front cover on his gnarled fingers, its back cover under his thumb. Fitted to the mesh of his posed hand (no
# point of it inside the book, both covers touched), in the frame his finger and thumb bones give (`_grip`)
GRIP = {'curlL': 6.0, 'thumbL': 10.0}  # his left fingers' and thumb's bend (degrees) while they hold it: the fingers near straight down its cover
HELD_TILT = -9.0  # degrees its face leans from the line of his fingers, its foot toward them
HELD_ROLL = -18.0  # and turns about that line, so it lies on both his fingers
HELD_OFF = 0.013  # its front cover this far off his fingers' line, toward his thumb
HELD_TOP = 0.08  # its top edge this far down his fingers from where they start
HELD_ACROSS = -0.10  # its middle this far across his fingers
TURNED = np.diag([-1.0, -1.0, 1.0])  # held, turned end for end about its depth: the same box (its covers alike, its ends alike, its spine
# where it was), 48 degrees from how it lies tucked where he tucks it, not 179 (which way to turn it between the two flipped)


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


def gripped(ch):
    """The frame's channels with his left fingers and thumb closed on the book as far as it is in his hand (`book`, w), whatever the
    clip bends them to: the grip `place` was fitted to (GRIP)."""
    w = float(np.clip(np.asarray(ch.v('book', (0.0,))).ravel()[0], 0.0, 1.0))
    if w <= 0.0:
        return ch
    out = type(ch)(ch)
    for name, held in GRIP.items():
        out[name] = np.asarray(ch.v(name, (held,)), float) * (1.0 - w) + held * w
    return out


def _grip(sk, wq, wp):
    """His left hand's grip as it is posed this frame: where his two fingers start, and the axes (off his fingers toward his thumb,
    down his fingers, across them), from the lines of his finger and thumb bones."""
    def line(name):
        i = sk.index(name)
        return wp[i], wp[i] + qrot(wq[i], sk.tail[name] - sk.head[i])
    (r1, t1), (r2, t2), (rt, tt) = line('f1L'), line('f2L'), line('thL')
    root, tip = (r1 + r2) / 2, (t1 + t2) / 2
    down = (tip - root) / np.linalg.norm(tip - root)
    off = (rt + tt) / 2 - root
    off = off - down * (down @ off)
    off /= np.linalg.norm(off)
    return root, np.stack([off, down, np.cross(off, down)], 1)


def _lean():
    """The turn from the grip's axes to the book's: tilted, then rolled (HELD_TILT, HELD_ROLL)."""
    t, r = np.radians(HELD_TILT), np.radians(HELD_ROLL)
    tilt = np.array([[np.cos(t), -np.sin(t), 0.0], [np.sin(t), np.cos(t), 0.0], [0.0, 0.0, 1.0]])
    roll = np.array([[np.cos(r), 0.0, np.sin(r)], [0.0, 1.0, 0.0], [-np.sin(r), 0.0, np.cos(r)]])
    return roll @ tilt


def place(sk, ch, rot, pos):
    """The book's bone set between tucked and held (`book`, w), from where his chest and left fingers are this frame: tucked, under his
    arm where it is made (TUCKED); held, one cover on his fingers, the other under his thumb, its top edge in the crook of his
    fingers."""
    w = float(np.clip(np.asarray(ch.v('book', (0.0,))).ravel()[0], 0.0, 1.0))
    c, b = sk.index('chest'), sk.index('book')
    if w <= 0.0:
        rot['book'] = np.array([0.0, 0.0, 0.0, 1.0])
        return
    wq, wp = sk.world(rot, pos)
    hb = sk.head[b]
    tucked_q, tucked_p = wq[c], wp[c] + qrot(wq[c], hb - sk.head[c])
    root, m = _grip(sk, wq, wp)
    m = m @ _lean()
    at = root + m @ np.array([HELD_OFF + SIZE[0] / 2, HELD_TOP + SIZE[1] / 2, HELD_ACROSS])
    m = m @ TURNED
    q = slerp(tucked_q, _mat_quat(m), w)
    p = tucked_p + (at + m @ (hb - TUCKED) - tucked_p) * w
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
