"""
Hypnos's fingers in the solver: three bones each, closed joint by joint, every finger free of the others ("fingers drift one after
another" in his sleep; stiff and starting in his fear). The channels, for a side L or R:

    curl<s> (deg,)      the hand closed, shared out over the fingers and their joints; below nought the relaxed hand is straightened
    fingers<s> (4,)     each finger's own closing over it: index, middle, ring, little
    spread<s> (deg,)    the fingers fanned apart
    thumb<s> (deg,)     the thumb across the palm
"""

from __future__ import annotations

import numpy as np

import biped
import hypnos_hands
from rig import qmul, quat

FOUR = ('in', 'mi', 'ri', 'pi')
CLOSE = {'in': 0.92, 'mi': 1.0, 'ri': 1.04, 'pi': 1.08}  # how much of the hand's closing each takes: the little finger leads
JOINT = (0.5, 0.58, 0.34)  # and each of its joints, from the knuckle out
FAN = {'in': -1.0, 'mi': -0.3, 'ri': 0.4, 'pi': 1.0}
THUMB = (0.45, 0.5, 0.45)
BACK = (-30.0, -34.0, -6.0)  # how far each joint may be straightened past the relaxed hand as made (its last has next to nothing to give)
_HINGES = {}


def bones(s, hand=hypnos_hands):
    return [f'{b}{s}' for f in hand.FINGERS.values() for b in f]


def add(sk, hand=hypnos_hands):
    for s in 'LR':
        for f, names in hand.FINGERS.items():
            pts = hand.line(f)
            for k, name in enumerate(names):
                sk.bone(name + s, 'hand' + s if k == 0 else names[k - 1] + s, biped.side(pts[k], s), biped.side(pts[k + 1], s))


def _hinges(sk, palm_at, hand):
    """Each finger bone's hinge (across the finger and the way the palm faces) and each knuckle's fan (about the palm's own way)."""
    if id(sk) not in _HINGES:
        out = {}
        for s in 'LR':
            palm = np.array(biped.side(palm_at, s))
            palm /= np.linalg.norm(palm)
            mid = np.mean([biped.side(hand.JOINTS[f][0], s) for f in FOUR], 0)
            for f in hand.FINGERS:
                pts = [np.array(biped.side(p, s)) for p in hand.line(f)]
                for k in range(3):
                    along = pts[k + 1] - pts[k]
                    axis = np.cross(along / np.linalg.norm(along), palm)
                    out[f'{f}{k + 1}{s}'] = axis / np.linalg.norm(axis)
                out[f + s] = palm * (1.0 if np.cross(palm, pts[3] - pts[0]) @ (pts[0] - mid) > 0 else -1.0)
        _HINGES[id(sk)] = out
    return _HINGES[id(sk)]


def solve(sk, ch, rot, palm, hand=hypnos_hands):
    h = _hinges(sk, palm, hand)
    for s in 'LR':
        curl, thumb = float(ch.v('curl' + s, (0.0,))[0]), float(ch.v('thumb' + s, (0.0,))[0])
        own = np.asarray(ch.v('fingers' + s, np.zeros(4)), float)
        fan = float(np.asarray(ch.v('spread' + s, (0.0,)), float)[0])
        for i, f in enumerate(FOUR):
            close = curl * CLOSE[f] + own[i]
            for k in range(3):
                q = quat(h[f'{f}{k + 1}{s}'], max(BACK[k], close * JOINT[k]))
                rot[f'{f}{k + 1}{s}'] = qmul(quat(h[f + s], fan * FAN[f]), q) if k == 0 else q
        for k, share in enumerate(THUMB):
            rot[f'th{k + 1}{s}'] = quat(h[f'th{k + 1}{s}'], max(-14.0, thumb * share))
