"""
What is painted of the Gnoph-keh (docs/creature_models/gnoph_keh.md). Its body wears the generator's own picture: "the hairy myth-thing of the Greenland ice",
thick matted hoar-grey fur, the dark frost-cracked skin of the hands, the feet and the open breast, the stained muzzle. Made in code are the middle pair of
limbs, for it "walked sometimes on two legs, sometimes on four, and sometimes on six", and "the sharp horn of Gnoph-keh" (The Horror in the Museum); they
wear what the generator made of the same beast: the limbs the colours of the long arms above them, place for place down the limb, in tufts of the fur off
its own back (wear_swatch.py, 2026-12-28); the horn the ivory of the one that grew at the wrong place and was pressed back into the skull
(gnoph_keh_body.py), from its root to its point. No glow anywhere.
"""

from __future__ import annotations

import numpy as np
from scipy.spatial import cKDTree

import gnoph_keh_body as made_by
import tripo
import wear_swatch as swatch

FUR = ('gnoph_keh', 180, (-0.13, 0.13, 0.60, 0.84), -90)  # the tufts of its back, that hang down
SKIN = ('gnoph_keh', 0, (-0.44, -0.35, 0.18, 0.33), -90)  # its right hand, dark and cracked
TALL = 1.9  # metres it would stand, as large as what is taken from it is laid on the middle limbs: as it is on its own back
SPECK = 0.026  # how far about each place its colour is read, metres (what is finer is the tufts')


def _along(p, chain):
    """How far down a chain of joints each point lies, in joints (its nearest place on it), and which way it stands off it."""
    chain = np.asarray(chain, float)
    best, t, off = np.full(len(p), np.inf), np.zeros(len(p)), np.zeros(p.shape)
    for k, (a, b) in enumerate(zip(chain[:-1], chain[1:])):
        d = b - a
        u = np.clip((p - a) @ d / (d @ d), 0.0, 1.0)
        away = p - (a + u[:, None] * d)
        far = np.linalg.norm(away, axis=1)
        on = far < best
        best[on], t[on], off[on] = far[on], k + u[on], away[on]
    return t, off


def _arm(p, J):
    """The place on the long arms that each place of the middle limbs answers to: as far down the limb, and standing off it the same way."""
    side = np.where(p[:, :1] > 0, 1.0, -1.0) * [1.0, 0.0, 0.0] + [0.0, 1.0, 1.0]
    t, off = _along(p * side, J['mid'])
    arm = np.asarray(J['arm'][1:], float)  # (its shoulder, elbow, wrist, hand and claw: as many as the middle limb's joints)
    k = np.minimum(t.astype(int), len(arm) - 2)
    at = arm[k] + (arm[k + 1] - arm[k]) * (t - k)[:, None]
    return (at + off / np.maximum(np.linalg.norm(off, axis=1, keepdims=True), 1e-6) * 0.09) * side


def _read(body, P, N):
    """The body's own colour at each place: the mean of nine about it on the skin."""
    across = np.cross(N, np.where(np.abs(N[:, 1:2]) < 0.8, [[0.0, 1.0, 0.0]], [[1.0, 0.0, 0.0]]))
    across /= np.maximum(np.linalg.norm(across, axis=1, keepdims=True), 1e-9)
    up = np.cross(N, across)
    ring = [np.pi * k / 4 for k in range(8)]
    return (body.colour(P) + sum(body.colour(P + SPECK * (np.cos(a) * across + np.sin(a) * up)) for a in ring)) / 9.0


def _ivory():
    """Tripo's own horn before it was pressed back: how far from its root to its point each of its places lies, 0..1, and its colour."""
    body = tripo.Body('gnoph_keh', made_by.GROWN)
    was = made_by._turn(body.P, made_by.YAW) - [made_by.DX, 0.0, made_by.DZ]
    gone = np.linalg.norm(was - made_by._trim_brow_horns(was), axis=1)
    at = np.flatnonzero(gone > 0.1)[::3]
    col = body.colour(body.P[at])
    horn = col[:, 0] - col[:, 2] > 0.08
    return gone[at][horn] / gone[at][horn].max(), col[horn]


def _limbs(surf, mod, sk, body, mid):
    """The middle limbs' colours: the long arms', in the tufts of its fur down to the wrist, and below it in the skin of its hands."""
    p, bone = surf.pos, np.array(sk.names)[surf.bone]
    q, n = p[mid], surf.nrm[mid]
    side = np.where(q[:, :1] > 0, 1.0, -1.0) * [1.0, 0.0, 0.0] + [0.0, 1.0, 1.0]
    t, _ = _along(q * side, mod.J['mid'])
    chain = np.asarray(mod.J['mid'], float)
    way = np.zeros(p.shape, np.float32)
    k = np.minimum(t.astype(int), len(chain) - 2)
    way[mid] = (chain[k + 1] - chain[k]) * side
    tree = cKDTree(q)
    lying = lambda at, _: way[mid][tree.query(at)[1]]  # noqa: E731  (down the limb)
    hand = np.zeros(mid.shape)
    hand[mid] = np.isin(bone[mid], [b for b in np.unique(bone[mid]) if 'Hand' in b or 'Claw' in b])
    fur, skin = (swatch.laid(surf, kind, TALL, lying, seed=s, on=mid, wide=0.075, even=0.95, crisp=0.8).mean(-1)[mid] for kind, s in ((FUR, 2), (SKIN, 3)))
    grain = np.where(hand[mid] > 0, skin / max(float(skin.mean()), 1e-6), fur / max(float(fur.mean()), 1e-6))
    return _read(body, _arm(q, mod.J), n) * (1.0 + 0.55 * np.clip(grain - 1.0, -0.8, 0.8))[:, None]


def paint(surf, kit, skin_name, mod, sk):
    body = made_by.made()
    m, p = surf.mask, surf.pos
    bone = np.array(sk.names)[surf.bone]
    horn = m & (bone == 'horn')
    mid = m & np.char.startswith(bone, 'mid')
    own = m & ~horn & ~mid
    col = np.zeros(p.shape)
    col[own] = body.colour(p[own])
    if mid.any():
        col[mid] = _limbs(surf, mod, sk, body, mid)
    if horn.any():
        t, ivory = _ivory()
        root, tip = (np.asarray(mod.J[k], float) for k in ('horn', 'hornTip'))
        u = np.clip((p[horn] - root) @ (tip - root) / ((tip - root) @ (tip - root)), 0.0, 1.0)
        c = ivory[cKDTree(t[:, None]).query(u[:, None], k=12)[1]].mean(1)
        rings = 1.0 + 0.10 * np.sin(u * 70.0) + 0.16 * (kit.noise(55.0, seed=3)[horn] - 0.5)  # (it grew ring on ring, and is weathered)
        col[horn] = c * (rings * (0.80 + 0.30 * u))[:, None]
    made = mid | horn
    col[made] *= (0.55 + 0.5 * surf.ao[made])[:, None]
    return np.clip(col, 0, 1) * m[..., None], np.zeros(m.shape)
