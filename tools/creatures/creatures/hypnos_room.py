"""
The room Hypnos's arms keep from the rest of him (docs/creature_models/hypnos.md): a hand on a way that would lead through his head, his
breast or his thighs is carried round them, as a man's is, whatever the clip asked for. A touch is let be (ALLOW): he holds his head, he
lays his hands on his breast. The nearer, the sooner it gives way, so that no path has a corner in it.

    cleared(sk, ch, posed)    a frame's channels with each hand's place moved off what its arm would enter; `posed` solves a frame
"""

from __future__ import annotations

import numpy as np

from keykit import Channels
from rig import qrot

ALLOW = 0.010  # metres a part may press in
SOFT = 0.010  # over how much the giving way begins
ROUNDS = 3
MOST = 0.13  # metres a hand is ever moved: past that the clip is wrong, not the way
# what is kept clear of: the bone it rides, its two ends from that bone's joint as made, its radius, the way a point deep within it is sent
# (out to the arm's own side, up, ahead)
BODY = (
    ('head', (0.0, 0.098, 0.004), (0.0, 0.118, 0.004), 0.146, (0.040, 0.0, 0.050)),  # the skull and its locks
    ('head', (0.0, -0.058, 0.088), (0.0, 0.045, 0.076), 0.094, (0.030, 0.0, 0.050)),  # the face and the beard
    ('chest', (-0.050, 0.020, 0.012), (-0.060, 0.230, 0.004), 0.112, (0.0, 0.0, 0.080)),
    ('chest', (0.050, 0.020, 0.012), (0.060, 0.230, 0.004), 0.112, (0.0, 0.0, 0.080)),
)
LEGS = (('thigh', 'shin', 0.098), ('shin', 'foot', 0.076))  # and of his legs: from joint to joint, the coat over them counted in
# where on an arm it is felt: between which two joints, how far along, how thick it is there, how much of the hand's move it makes
ARM = (
    ('arm', 'fore', 0.62, 0.052, 0.36), ('fore', 'hand', 0.0, 0.050, 0.55), ('fore', 'hand', 0.5, 0.042, 0.78),
    ('hand', 'mi1', 0.0, 0.034, 1.0), ('hand', 'mi1', 0.9, 0.036, 1.0), ('mi1', 'mi3', 1.0, 0.014, 1.0), ('in1', 'in3', 1.0, 0.014, 1.0),
    ('pi1', 'pi3', 1.0, 0.014, 1.0), ('th1', 'th3', 1.0, 0.014, 1.0),
)
HAND = 3  # (from here on in ARM it is the hand: only that and the lower arm are kept off his breast and his legs)


def _solids(sk, wq, wp):
    """His body as it stands: (end, end, radius, the way out for his left arm, whether an upper arm is kept off it too)."""
    out = []
    for bone, a, b, r, way in BODY:
        i = sk.index(bone)
        out.append((wp[i] + qrot(wq[i], np.array(a)), wp[i] + qrot(wq[i], np.array(b)), r, qrot(wq[i], np.array(way)),
                    qrot(wq[i], np.array([1.0, 0.0, 0.0])), bone == 'head'))
    for upper, lower, r in LEGS:
        for s in 'LR':
            i = sk.index('hips')
            out.append((wp[sk.index(upper + s)], wp[sk.index(lower + s)], r, qrot(wq[i], np.array([0.045, 0.0, 0.030])),
                        qrot(wq[i], np.array([1.0, 0.0, 0.0])), False))
    return out


def _pushed(sk, wq, wp, solids, s):
    """How far the hand of the side `s` has to be moved for its arm to lie clear."""
    m = 1.0 if s == 'L' else -1.0
    total = np.zeros(3)
    for a, b, r, way, across, whole in solids:
        out = way + across * (way @ across) * (m - 1.0)  # (mirrored for his right)
        moves, much = [], []
        for k, (p, q, t, thick, share) in enumerate(ARM):
            if k < HAND - 1 and not whole:
                continue
            at = wp[sk.index(p + s)] * (1.0 - t) + wp[sk.index(q + s)] * t
            along = b - a
            u = np.clip((at - a) @ along / max(along @ along, 1e-9), 0.0, 1.0)
            off = at - (a + along * u)
            deep = r + thick - ALLOW - np.linalg.norm(off)
            if deep < -4.0 * SOFT:
                continue
            deep = SOFT * np.log1p(np.exp(deep / SOFT))
            aim = off + out * np.clip(deep / 0.05, 0.0, 1.0)
            moves.append(aim / max(np.linalg.norm(aim), 1e-6) * deep / share)
            much.append(deep)
        if much:
            total += (np.array(moves) * np.array(much)[:, None]).sum(0) / np.sum(much)
    return total


def cleared(sk, ch, posed):
    if 'hangL' not in ch or 'hangR' not in ch:
        return ch
    keyed, gone = {s: ch.v('hang' + s).copy() for s in 'LR'}, {s: np.zeros(3) for s in 'LR'}
    for _ in range(ROUNDS):
        rot, pos = posed(Channels(ch))[:2]  # (a frame solved takes his carriage into its channels: a copy)
        wq, wp = sk.world(rot, pos)
        solids = _solids(sk, wq, wp)
        moves = {s: _pushed(sk, wq, wp, solids, s) for s in 'LR'}
        if max(np.linalg.norm(v) for v in moves.values()) < 0.0015:
            break
        ch = Channels(ch)
        for s, move in moves.items():
            gone[s] = gone[s] + 0.9 * move
            far = np.linalg.norm(gone[s])
            ch['hang' + s] = keyed[s] + gone[s] * (MOST * np.tanh(far / MOST) / max(far, 1e-9))
    return ch
