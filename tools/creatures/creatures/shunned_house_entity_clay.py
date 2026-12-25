"""
The Shunned House entity's flesh (its sheet, docs/creature_models/shunned_house_entity.md), as clay: what of it is matter, under the
vapour (shunned_house_entity_vapour.py) and its decal and eyes (shunned_house_entity_bits.py).

- The head: "the rugose insect-like head dissolved at the top to a thin stream of mist". A long skull thrust forward and down from the
  stooped shoulders, its brow ridged across in wrinkled folds, a face jutting under it, mouthparts like a beetle's, the bulges where an
  insect's eyes would be; its crown is where the mist leaves it.
- The elbow: "a kind of semi-putrid congealed jelly with suggestions of translucency"; "like a mammoth soft blue-white stovepipe doubled
  in two, its largest part some two feet in diameter"; "titan elbow". A tube bent back on itself, its bend the thickest, sagging and
  swollen, built standing ahead of the vapour and carried under the floor in every clip (`SUNK`, shunned_house_entity.py) until it
  heaves up.
- The fungi: "the white fungous growths which occasionally sprang up ... from the hard earth floor": eight lumpy clumps about it, each
  on a bone of its own, so they can spring up.

Its left is +x; it faces +z; metres.
"""

from __future__ import annotations

import numpy as np

from sdf import Clay

HEAD = (0.0, 2.6, 0.12)  # the head's bone
SKULL = ((0.0, 2.78, 0.1), (0.165, 0.155, 0.21))
RIDGES = [(0.27, 2.86, 0.19), (0.36, 2.91, 0.11), (0.45, 2.93, 0.02), (0.55, 2.9, -0.06), (0.64, 2.84, -0.12)]  # (its sweep, then where on the skull's top: y, z)
# The elbow: the base it is carried by, its near leg, its bend (a half round about BEND of BEND_R) and its far leg.
ELBOW = (0.0, 0.0, 1.32)
LEG_A = ((0.02, 0.28, 0.95), (0.0, 1.0, 0.99), 0.25, 0.28)
BEND, BEND_R, TUBE = np.array([0.0, 1.0, 1.32]), 0.33, 0.3
LEG_B = ((0.0, 1.0, 1.65), (-0.03, 0.27, 1.75), 0.28, 0.24)
SAGS = [('elbowK', (0.16, 1.18, 1.18), 0.17), ('elbowK', (-0.14, 1.3, 1.44), 0.16), ('elbowA', (0.13, 0.62, 0.88), 0.15),
        ('elbowB', (-0.12, 0.55, 1.86), 0.15), ('elbowB', (0.12, 0.8, 1.68), 0.13), ('elbowK', (0.02, 1.4, 1.3), 0.15)]  # its sagging swellings
# The fungi: the angle from ahead toward its left, how far out, how tall, and seed (each one's own clump).
FUNGI = [(32, 1.28, 0.24, 1), (78, 1.02, 0.15, 2), (112, 1.48, 0.28, 3), (152, 0.98, 0.12, 4), (204, 1.32, 0.21, 5),
         (238, 1.0, 0.17, 6), (276, 1.42, 0.26, 7), (322, 1.16, 0.14, 8)]


def fungus_at(k):
    deg, r, _, _ = FUNGI[k]
    a = np.radians(deg)
    return np.array([np.sin(a) * r, 0.0, np.cos(a) * r])


def _head(c):
    pitch = np.radians(22)  # thrust forward and down
    rot = np.array([[1, 0, 0], [0, np.cos(pitch), np.sin(pitch)], [0, -np.sin(pitch), np.cos(pitch)]])
    c.ball('head', SKULL[0], SKULL[1], rot=rot, k=0.04)
    c.ball('head', (0.0, 2.68, 0.29), (0.115, 0.13, 0.11), k=0.05)  # the face jutting under the brow
    c.cone('head', (0.0, 2.61, 0.36), (0.0, 2.52, 0.43), 0.065, 0.03, k=0.03)  # the plate over its mouth
    for s in (1, -1):
        c.cone('head', (0.07 * s, 2.6, 0.35), (0.035 * s, 2.47, 0.46), 0.035, 0.014, k=0.015)  # mouthparts like a beetle's
        c.ball('head', (0.14 * s, 2.75, 0.22), (0.065, 0.085, 0.075), k=0.03)  # where an insect's eyes would bulge
        c.cone('head', (0.1 * s, 2.82, -0.05), (0.06 * s, 2.7, -0.13), 0.05, 0.03, k=0.03)  # the skull's back, drawn into the vapour
    for sweep, y, z in RIDGES:  # rugose: wrinkled folds across its brow and crown
        c.cone('head', (-sweep * 0.5, y - 0.07, z - 0.02), (0.0, y, z), 0.022, 0.026, k=0.02)
        c.cone('head', (0.0, y, z), (sweep * 0.5, y - 0.07, z - 0.02), 0.026, 0.022, k=0.02)


def _elbow(c):
    (a0, a1, ra, rb) = LEG_A
    c.cone('elbowA', a0, a1, ra, rb, k=0.08)
    pts = [BEND + BEND_R * np.array([0.0, np.sin(t), -np.cos(t)]) for t in np.linspace(0.0, np.pi, 7)]
    for p, q in zip(pts, pts[1:]):
        mid = 0.5 * (p[2] + q[2]) - BEND[2]
        c.cone('elbowK', p, q, TUBE * (1.0 - 0.06 * abs(mid) / BEND_R), TUBE, k=0.06)  # (thickest at its bend)
    (b0, b1, ra, rb) = LEG_B
    c.cone('elbowB', b0, b1, ra, rb, k=0.08)
    for bone, at, r in SAGS:
        c.ball(bone, at, (r, r * 0.85, r), k=0.08)


def _fungi(c):
    for k, (_, _, h, seed) in enumerate(FUNGI):
        rng = np.random.default_rng(1937 + seed)
        base = fungus_at(k)
        name = f'fungus{k}'
        for j in range(1 + seed % 3):  # one to three growths a clump, leaning apart
            off = np.array([rng.uniform(-0.06, 0.06), 0.0, rng.uniform(-0.06, 0.06)]) * (j > 0)
            tall = h * (1.0 - 0.3 * j)
            foot, top = base + off + (0.0, 0.035, 0.0), base + off * 1.8 + (0.0, tall, 0.0)
            c.cone(name, foot, top, 0.04, 0.035, k=0.02)
            cap = (0.06 + 0.035 * rng.random()) * (1.0 - 0.25 * j)
            c.ball(name, top + (0.0, cap * 0.2, 0.0), (cap, cap * 0.55, cap * (0.8 + 0.3 * rng.random())), k=0.025)
            c.ball(name, top + (cap * 0.4, cap * 0.35, -cap * 0.2), (cap * 0.45, cap * 0.35, cap * 0.45), k=0.02)  # a lumpy cap


def clay() -> Clay:
    c = Clay()
    _head(c)
    _elbow(c)
    _fungi(c)
    return c
