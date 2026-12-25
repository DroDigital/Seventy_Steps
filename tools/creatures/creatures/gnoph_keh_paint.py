"""
The Gnoph-keh's page (docs/creature_models/gnoph_keh.md): the texture Tripo AI painted on the body it made from the sheet's words, worn as it was made
(tripo_page.py; the author, 2026-12-24): the thick matted hoar-grey fur, the dark frost-cracked skin of the hands, the feet and the open breast, the
stained muzzle. The light painted into it is evened and its highlights are held (white fur burns by moon and lantern). The parts made in code wear Tripo's
own as well: the middle pair of limbs the fur and the dark hands of the long arms above them, place for place down the limb; the one horn the ivory of the
horn Tripo grew at the wrong place, pressed back into the skull (gnoph_keh_body.py), from its root to its point. Put right by the sheet's words: Tripo's fur
is a clean blue-white, and goes part of the way to a "hoar-grey and dirty off-white". No glow anywhere.
"""

from __future__ import annotations

import numpy as np
from scipy.spatial import cKDTree

import gnoph_keh_body as made_by
import tripo
import tripo_page as page
import tripo_paint as tp

MIDDLE = 0.29  # the fur's middle brightness
DIRTY = np.array([0.52, 0.49, 0.44])  # a dirty off-white
OFF = 0.45  # how far the fur goes to it
HORN = 0.34
SPECK = 0.011  # how far about each place its colour is read, metres (a texel is wider than the paint's own tufts)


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


def paint(surf, kit, skin_name, mod, sk):
    body = made_by.made()
    m, p = surf.mask, surf.pos
    bone = np.array(sk.names)[surf.bone]
    horn = m & (bone == 'horn')
    mid = m & np.char.startswith(bone, 'mid')

    def find(q, n):
        at = q.copy()
        on = mid[m & ~horn]
        at[on] = _arm(q[on], mod.J)
        return _read(body, at, n)
    col, raw = page.worn(surf, find, MIDDLE, share=0.6, knee=1.25, top=1.55, where=m & ~horn)
    col = page.toward(col, DIRTY, OFF * (1.0 - tp.reds(raw)))
    if horn.any():
        t, ivory = _ivory()
        root, tip = (np.asarray(mod.J[k], float) for k in ('horn', 'hornTip'))
        u = np.clip((p[horn] - root) @ (tip - root) / ((tip - root) @ (tip - root)), 0.0, 1.0)
        c = ivory[cKDTree(t[:, None]).query(u[:, None], k=12)[1]].mean(1)
        col[horn] = c * (HORN / max(float(np.median(tp.luma(c))), 1e-3)) * (0.7 + 0.45 * u)[:, None]
    col *= page.shade(surf)
    return np.clip(col, 0, 1) * m[..., None], np.zeros(m.shape)
