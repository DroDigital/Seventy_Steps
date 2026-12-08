"""
The anatomy an upright biped's clay is built from (docs/CREATURE_MODELS.md, "The machinery": round cones and ellipsoids, each owned by
a bone): a hand of four fingers in two bones and a thumb, a bare foot, a limb with its muscle, a man's head with a jaw that opens.
Each helper adds the left side's (+x) shapes to a Clay from the creature's joint frame J (biped.py); a creature mirrors them and
then makes its sides unlike (§3), and dresses the body in what it wears. Sizes are the creature's own: nothing here is anyone's body.
"""

from __future__ import annotations

import numpy as np


def frame_of(J, side='L'):
    """A hand's own axes at rest: along it (wrist to knuckles), across it (toward the thumb), and the way its palm faces."""
    sign = 1.0 if side == 'L' else -1.0
    along = (np.array(J['knuckle']) - np.array(J['wrist'])) * [sign, 1, 1]
    along /= np.linalg.norm(along)
    palm = np.array(J['palm'], float) * [sign, 1, 1]
    palm -= along * (palm @ along)
    palm /= np.linalg.norm(palm)
    across = np.cross(palm, along) * sign
    return along, across, palm


def digits(J, length=0.088, thumb=0.07, breadth=0.044):
    """The three digits' bones in J (each its knuckle and its tip, the left hand's), from the wrist, the knuckles and the way the palm
    faces: the first two fingers before the last two along the knuckles, the thumb from the heel of the hand, forward and down."""
    along, across, palm = frame_of(J)
    k, w = np.array(J['knuckle'], float), np.array(J['wrist'], float)
    out = dict(J)
    for d, o, more in (('f1', 0.41, 1.0), ('f2', -0.41, 0.92)):
        base = k + across * breadth * o
        out[d] = (tuple(base), tuple(base + along * length * more + palm * 0.006))
    base = w + (k - w) * 0.3 + across * breadth * 0.75 + palm * 0.012
    out['th'] = (tuple(base), tuple(base + (along * 0.62 + across * 0.7 + palm * 0.35) / np.linalg.norm(along * 0.62 + across * 0.7 + palm * 0.35) * thumb))
    return out


def axes(along, across, palm):
    """An ellipsoid's turn: its radii given as (across, along, through the palm)."""
    return np.stack([across, along, palm], 1)


def hand(c, J, s='L', breadth=0.044, thick=0.019, finger=0.0105, knuckles=1.0, nails=False):
    """A broad hand: the palm and its heel (the hand's bone), four fingers in two bones (the first two, the last two) and a thumb."""
    along, across, palm = frame_of(J, s)
    sign = 1.0 if s == 'L' else -1.0
    f = lambda p: np.array(p, float) * [sign, 1, 1]  # noqa: E731
    w, k = f(J['wrist']), f(J['knuckle'])
    rot = axes(along, across, palm)
    c.ball('hand' + s, w + (k - w) * 0.52, (breadth, (np.linalg.norm(k - w)) * 0.56, thick), rot=rot, k=0.012)
    c.ball('hand' + s, w + (k - w) * 0.2 + palm * 0.006, (breadth * 0.8, 0.032, thick * 1.05), rot=rot, k=0.012)  # the heel of the hand
    c.ball('hand' + s, w + (k - w) * 0.42 + across * breadth * 0.62 + palm * 0.01, (0.018, 0.03, 0.016), rot=rot, k=0.01)  # the thumb's ball
    for d, offsets in (('f1', (0.62, 0.2)), ('f2', (-0.2, -0.62))):
        a, b = f(J[d][0]), f(J[d][1])
        for o, length in zip(offsets, (1.0, 0.97) if d == 'f1' else (0.94, 0.8)):
            base = k + across * breadth * o
            tip = base + (b - a) * length
            mid = base + (tip - base) * 0.5
            c.cone(d + s, base, mid, finger * 1.05, finger, k=0.004)
            c.cone(d + s, mid, tip, finger, finger * 0.82, k=0.004)
            c.ball(d + s, base, finger * 1.25 * knuckles, k=0.004)  # a knuckle
    a, b = f(J['th'][0]), f(J['th'][1])
    c.cone('th' + s, a, a + (b - a) * 0.5, finger * 1.3, finger * 1.15, k=0.006)
    c.cone('th' + s, a + (b - a) * 0.5, b, finger * 1.15, finger * 0.9, k=0.005)
    return c


def foot(c, J, s='L', breadth=0.048, high=0.04, toes=0.042):
    """A bare foot: the ankle's knobs, the heel, the sole's arch and the ball (the foot's bone), the toes (the toes' bone)."""
    sign = 1.0 if s == 'L' else -1.0
    f = lambda p: np.array(p, float) * [sign, 1, 1]  # noqa: E731
    ankle, ball, toe = f(J['ankle']), f(J['ball']), f(J['toe'])
    heel = np.array([ankle[0], 0.034, J['heel'] + 0.03])
    c.ball('foot' + s, ankle, (0.036, 0.034, 0.036), k=0.01)
    c.ball('foot' + s, ankle + [0.024 * sign, -0.004, 0.0], 0.019, k=0.008)  # the outer knob
    c.ball('foot' + s, ankle + [-0.02 * sign, 0.004, 0.004], 0.017, k=0.008)  # the inner
    c.ball('foot' + s, heel, (0.034, 0.034, 0.042), k=0.012)
    mid = np.array([(ankle[0] + ball[0]) / 2, 0.03, (heel[2] + ball[2]) / 2 + 0.02])
    sole = high / breadth  # (a squashed cone's depth is its radius times this: each end's axis is set that high, so the sole lies on the ground)
    c.cone('foot' + s, [heel[0], 0.82 * high, heel[2] + 0.02], [ball[0], high, ball[2] - 0.005], breadth * 0.82, breadth, k=0.014, squash=(1.0, sole), across=(1, 0, 0))
    c.ball('foot' + s, mid + [0, 0.01, 0], (breadth * 0.85, 0.032, 0.07), k=0.014)  # the instep
    c.cone('toe' + s, ball + [0, -0.006, 0.0], toe + [0, 0.0, 0.0], breadth * 1.02, toes * 0.8, k=0.008, squash=(1.0, 0.46), across=(1, 0, 0))
    c.ball('toe' + s, toe + [-0.016 * sign, 0.004, -0.006], (0.016, 0.014, 0.02), k=0.006)  # the great toe
    return c


def limb(c, bone, a, b, ra, rb, bulge=None, k=0.03, squash=(1.0, 1.0), across=None):
    """A limb's segment from joint a to joint b, with its muscle's belly: `bulge` (where along it, how much more, how far toward which
    side) a swelling over the plain cone."""
    a, b = np.asarray(a, float), np.asarray(b, float)
    c.cone(bone, a, b, ra, rb, k=k, squash=squash, across=across)
    if bulge:
        at, more, toward = bulge
        p = a + (b - a) * at + np.asarray(toward, float)
        r = (ra + (rb - ra) * at) * more
        length = np.linalg.norm(b - a) * 0.36
        d = (b - a) / np.linalg.norm(b - a)
        c.cone(bone, p - d * length, p + d * length, r * 0.86, r * 0.8, k=k)
    return c


def head(c, J, width=0.078, high=0.1, deep=0.1, brow=1.0, nose=1.0, jaw=1.0, ears=1.0, full=1.0, lip=1.0, cheek=1.0):
    """A man's head: the skull, the brow, cheekbones, a nose, ears, and a jaw of its own bone that opens; its eye sockets are cut."""
    hd, crown, hinge, chin = (np.array(J[n], float) for n in ('head', 'crown', 'jaw', 'chin'))
    skull = np.array([0.0, crown[1] - high, hd[2] - 0.012])
    c.ball('head', skull, (width, high, deep), k=0.02)
    c.ball('head', skull + [0, -0.02, -0.045], (width * 0.92, high * 0.8, deep * 0.7), k=0.02)  # the back of the skull, down to the nape
    face = skull + [0.0, -0.045, deep * 0.62]
    c.ball('head', face + [0, -0.018, -0.012], (width * 0.84 * full, 0.05, 0.05 * full), k=0.02)  # the face's fullness: the cheeks, the upper jaw
    c.ball('head', face + [0, 0.045, 0.01], (width * 0.86, 0.022 * brow, 0.03), k=0.012)  # the brow's ridge
    for sx in (1, -1):
        c.ball('head', face + [0.045 * sx, -0.01, -0.005], (0.022 * cheek, 0.018 * cheek, 0.024 * cheek), k=0.012)  # a cheekbone
        c.ball('head', skull + [0.074 * sx * ears, -0.035, -0.002], (0.012, 0.03 * ears, 0.02 * ears), k=0.008)  # an ear
    c.cone('head', face + [0, 0.035, 0.012], face + [0, -0.012, 0.042 * nose], 0.012, 0.016 * nose, k=0.008)  # the nose
    c.ball('head', face + [0, -0.03, 0.022], (0.03 * lip, 0.016, 0.018 * lip), k=0.01)  # the upper lip
    # the jaw: its two branches from the hinges to the chin, a jaw that can hang open
    for sx in (1, -1):
        c.cone('jaw', hinge + [0.052 * sx * jaw, 0.0, -0.035], chin + [0.022 * sx * jaw, 0.012, -0.012], 0.022 * jaw, 0.019 * jaw, k=0.012)
    c.ball('jaw', chin + [0, 0.006, -0.004], (0.026 * jaw, 0.022 * jaw, 0.02), k=0.012)  # the chin
    c.ball('jaw', (hinge + chin) / 2 + [0, -0.002, 0.012], (0.04 * jaw, 0.02, 0.04), k=0.014)  # the floor of the mouth
    for sx in (1, -1):  # the eyes' sockets
        c.ball('head', face + [0.033 * sx, 0.022, 0.012], (0.015, 0.01, 0.012), k=0.006, cut=True)
    return c
