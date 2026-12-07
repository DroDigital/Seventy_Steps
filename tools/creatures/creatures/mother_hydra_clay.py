"""
Mother Hydra's clay (docs/creature_models/mother_hydra.md): the Deep Ones' body ("The Shadow over Innsmouth"), written at a man's measure
and made K times as great. "Their forms vaguely suggested the anthropoid, while their heads were the heads of fish, with prodigious
bulging eyes that never closed. At the sides of their necks were palpitating gills, and their long paws were webbed"; "the ridges of
their backs were scaly"; "half ichthyic and half batrachian in suggestion". A heavy trunk carried crouched, the white belly full; a
fish's head set low and forward with no neck to speak of, the mouth wide, the eyes standing out at its sides; long arms to webbed
paws; a frog's thighs and long webbed feet. Hers beside her kind's (the sheet's "Invented, fitting"): the build heavier and broader,
the gills grown to frills, the ridge of the back tall, and lumps of sea growth on the shoulders and the back.
"""

from __future__ import annotations

import numpy as np

import biped
import biped_clay as anatomy
from sdf import Clay

import mother_hydra as made

J = made.J


def _paw(c, s):
    """A long webbed paw: a broad palm, four long fingers in two bones with the web between them, a thumb webbed to the palm."""
    along, across, palm = anatomy.frame_of(J, s)
    f = lambda p: np.array(p, float) * biped.SIDES[s]  # noqa: E731
    w, k = f(J['wrist']), f(J['knuckle'])
    rot = anatomy.axes(along, across, palm)
    c.ball('hand' + s, w + (k - w) * 0.55, (0.075, 0.1, 0.026), rot=rot, k=0.016)
    c.ball('hand' + s, w + (k - w) * 0.15, (0.05, 0.05, 0.03), rot=rot, k=0.016)  # the heel of the hand
    for d, offsets in (('f1', (0.82, 0.3)), ('f2', (-0.24, -0.8))):
        a, b = f(J[d][0]), f(J[d][1])
        tips = []
        for o, length in zip(offsets, (0.96, 1.0) if d == 'f1' else (0.98, 0.84)):
            base = k + across * 0.07 * o
            tip = base + (b - a) * length + across * 0.03 * o  # the fingers fanned a little
            c.cone(d + s, base, tip, 0.021, 0.015, k=0.006)
            c.ball(d + s, base, 0.025, k=0.006)  # a knuckle
            tips.append((base, tip))
        (b0, t0), (b1, t1) = tips
        mid = (b0 + t0 + b1 + t1) / 4
        c.ball(d + s, mid, (0.036, 0.085, 0.0125), rot=rot, k=0.006)  # the web between the two
    a, b = f(J['th'][0]), f(J['th'][1])
    c.cone('th' + s, a, b, 0.023, 0.016, k=0.008)
    c.ball('th' + s, a + (b - a) * 0.35 - across * 0.012 + along * 0.02, (0.03, 0.05, 0.0125), rot=rot, k=0.006)  # its web


def _arm(c, s):
    f = lambda p: np.array(p, float) * biped.SIDES[s]  # noqa: E731
    sh, el, wr = f(J['shoulder']), f(J['elbow']), f(J['wrist'])
    c.cone('clav' + s, f((0.08, 1.36, -0.03)), f((0.26, 1.33, -0.03)), 0.085, 0.09, k=0.04)
    c.ball('arm' + s, sh + f((0.012, -0.02, 0.0)), 0.098, k=0.035)
    anatomy.limb(c, 'arm' + s, sh, el, 0.084, 0.066, bulge=(0.4, 1.06, f((0.004, 0.0, 0.012))), k=0.03)
    c.ball('fore' + s, el, 0.066, k=0.02)
    anatomy.limb(c, 'fore' + s, el, wr, 0.064, 0.046, bulge=(0.3, 1.08, f((0.004, 0.0, 0.0))), k=0.02)
    _paw(c, s)


def _leg(c, s):
    """A frog's leg: the thigh heavy, the shin long and lean, a long flat foot, its toes webbed."""
    f = lambda p: np.array(p, float) * biped.SIDES[s]  # noqa: E731
    hip, kn, an, ball, toe = f(J['thigh']), f(J['knee']), f(J['ankle']), f(J['ball']), f(J['toe'])
    c.ball('thigh' + s, hip + f((0.01, -0.03, -0.01)), (0.125, 0.125, 0.13), k=0.04)  # the haunch
    anatomy.limb(c, 'thigh' + s, hip, kn, 0.12, 0.084, bulge=(0.4, 1.08, f((0.0, 0.0, -0.016))), k=0.035)
    c.ball('shin' + s, kn, 0.082, k=0.025)
    anatomy.limb(c, 'shin' + s, kn, an + [0.0, 0.03, 0.0], 0.074, 0.05, bulge=(0.3, 1.1, f((0.0, 0.0, -0.016))), k=0.02)
    c.ball('foot' + s, an, (0.055, 0.052, 0.058), k=0.014)
    heel = np.array([an[0], 0.044, J['heel'] + 0.045])
    c.ball('foot' + s, heel, (0.05, 0.044, 0.056), k=0.016)
    c.cone('foot' + s, [heel[0], 0.042, heel[2] + 0.02], [ball[0], 0.046, ball[2] - 0.01], 0.062, 0.078, k=0.016, squash=(1.0, 0.5), across=(1, 0, 0))
    sign = biped.SIDES[s][0]
    for o in (-0.085, 0.0, 0.085):  # three long toes, fanned, the web between them
        tip = toe + [o * sign * 1.5, 0.0, -abs(o) * 0.3]
        c.cone('toe' + s, ball + [o * sign * 0.7, 0.0, 0.0], tip, 0.026, 0.018, k=0.008)
    c.cone('toe' + s, ball + [0.0, -0.006, 0.01], toe + [0.0, 0.004, -0.045], 0.085, 0.125, k=0.008, squash=(1.0, 0.14), across=(1, 0, 0))


def _head(c):
    """A fish's head: deep and blunt, the mouth a wide slit round its fore end, the eyes standing out at its sides, unlidded."""
    c.ball('head', (0.0, 1.615, 0.12), (0.15, 0.12, 0.21), k=0.03)  # the skull
    c.ball('head', (0.0, 1.608, 0.3), (0.122, 0.074, 0.135), k=0.03)  # the snout, blunt (above the mouth's line)
    c.ball('head', (0.0, 1.68, 0.04), (0.1, 0.06, 0.13), k=0.03)  # the nape's hump
    c.cone('head', (0.0, 1.71, 0.2), (0.0, 1.735, 0.0), 0.03, 0.05, k=0.012, squash=(0.3, 1.0), across=(1, 0, 0))  # a fish's crest along the skull
    for sx in (1, -1):
        c.ball('head', (0.128 * sx, 1.668, 0.2), 0.066, k=0.008)  # "prodigious bulging eyes that never closed"
        c.ball('head', (0.112 * sx, 1.672, 0.19), (0.056, 0.07, 0.07), k=0.016)  # the socket's rim
        c.ball('head', (0.04 * sx, 1.655, 0.4), 0.012, k=0.004, cut=True)  # a nostril's pit
    # the lower jaw: a broad shovel, hinged far back
    c.ball('jaw', (0.0, 1.515, 0.25), (0.132, 0.04, 0.165), k=0.02)
    c.cone('jaw', (0.0, 1.51, 0.14), (0.0, 1.5, 0.36), 0.05, 0.034, k=0.02, squash=(2.3, 1.0), across=(1, 0, 0))
    c.ball('throat', (0.0, 1.455, 0.2), (0.105, 0.05, 0.1), k=0.02)  # the pouch under it


def _gills(c):
    """The gills at the sides of the neck, grown to frills: three leaves a side, each longer than the one before it."""
    for s, (root, end) in made.GILLS.items():
        root, end = np.array(root), np.array(end)
        sx = 1.0 if s == 'L' else -1.0
        for i, (lift, long_) in enumerate(((0.035, 0.7), (0.0, 0.9), (-0.035, 1.1))):
            a = root + [0.0, lift, -0.012 * i]
            b = a + (end - root) * long_ + [0.0, lift * 0.6, 0.0]
            c.cone('gill' + s, a, b, 0.046, 0.022, k=0.006, squash=(1.0, 0.42), across=(sx * 0.5, 0.0, -1.0))


def _trunk(c):
    c.cone('hips', (0.0, 0.8, -0.055), (0.0, 0.92, -0.065), 0.215, 0.235, k=0.05, squash=(1.0, 0.86), across=(1, 0, 0))
    c.cone('spine', (0.0, 0.92, -0.065), (0.0, 1.08, -0.06), 0.245, 0.255, k=0.05, squash=(1.0, 0.86), across=(1, 0, 0))
    c.ball('spine', (0.0, 0.99, 0.06), (0.2, 0.16, 0.15), k=0.05)  # the belly, full
    c.cone('chest', (0.0, 1.1, -0.06), (0.0, 1.27, -0.05), 0.255, 0.225, k=0.05, squash=(1.0, 0.84), across=(1, 0, 0))
    c.ball('chest', (0.0, 1.27, -0.12), (0.22, 0.11, 0.12), k=0.05)  # the back, hunched
    c.cone('neck', (0.0, 1.33, -0.03), (0.0, 1.5, 0.04), 0.17, 0.15, k=0.04)  # no neck to speak of: the head's own breadth
    # the ridge of the back, scaled and tall: a row of blunt plates from the nape to the hips
    ridge = [('neck', 1.49, -0.165, 0.9), ('chest', 1.4, -0.215, 1.15), ('chest', 1.3, -0.26, 1.3), ('chest', 1.19, -0.285, 1.25),
             ('spine', 1.08, -0.29, 1.1), ('spine', 0.98, -0.285, 0.95), ('hips', 0.88, -0.265, 0.75)]
    for bone, y, z, big in ridge:
        c.cone(bone, (0.0, y - 0.01, z + 0.05), (0.0, y + 0.02, z - 0.03 * big), 0.056 * big, 0.03 * big, k=0.01, squash=(0.4, 1.0), across=(1, 0, 0))
    # sea growth: lumps of barnacle and shell on the shoulders and down the back, unlike on her two sides
    for bone, at, r in (('chest', (0.17, 1.37, -0.14), 0.034), ('chest', (0.21, 1.3, -0.17), 0.026), ('chest', (-0.15, 1.34, -0.17), 0.03),
                        ('chest', (-0.2, 1.22, -0.19), 0.036), ('spine', (0.16, 1.05, -0.24), 0.03), ('spine', (-0.12, 0.98, -0.26), 0.024),
                        ('chest', (-0.08, 1.42, -0.14), 0.022), ('hips', (0.15, 0.86, -0.22), 0.026)):
        c.ball(bone, at, (r, r * 0.8, r), k=0.008)


def unit() -> Clay:
    c = Clay()
    _trunk(c)
    _head(c)
    _gills(c)
    for s in 'LR':
        _arm(c, s)
        _leg(c, s)
    return c


def clay(k) -> Clay:
    """Her clay at her size: every place, radius and blend of the man's-measure clay, `k` times as great."""
    c = unit()
    for p in c.prims:
        p.a = p.a * k
        p.b = None if p.b is None else p.b * k
        p.ra, p.rb, p.k = p.ra * k, p.rb * k, p.k * k
        p.r = None if p.r is None else p.r * k
    return c
