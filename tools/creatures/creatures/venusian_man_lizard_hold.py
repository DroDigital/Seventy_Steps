"""
How the Venusian man-lizard's hands turn (docs/creature_models/venusian_man_lizard.md: "The hands follow what they do"). Each wrist is
keyed as a hand's own three turns, about its own lines and not the world's (`bend<side>`: toward the little finger, twisted about the
forearm, toward the palm; degrees from how it rests), and held to what a wrist can do (LIMITS). Half of a twist is the forearm's own, as
the two bones of a forearm share it, so no wrist is wrung (`hands`). `turned` finds the turn that brings what a hand holds the way it is
asked: a palm onto what it closes on, or toward what it is shown to; the fist lets the blade run on from the forearm as a swordsman's
does (`loose`, degrees about the palm). A whole arm led by what its hand holds is venusian_man_lizard_blade.py's.
"""

from __future__ import annotations

import numpy as np

from biped_blow import pose_of
from rig import qmat, qmul, quat

import venusian_man_lizard_arms as arms

LIMITS = {'dev': (-40.0, 14.0), 'twist': (-86.0, 86.0), 'flex': (-58.0, 60.0), 'loose': (0.0, 38.0)}  # (its hands rest bent some twenty degrees toward the little finger)
SHARED = 0.5  # how much of a twist the forearm makes


def _lines(J, s):
    """A side's lines at rest: the forearm's, and the axes a hand bends about (toward the little finger, toward the palm); and what the
    fist's way, the knuckles' and the palm's are."""
    m = np.array([1.0 if s == 'L' else -1.0, 1.0, 1.0])
    fore = (np.asarray(J['wrist'], float) - np.asarray(J['elbow'], float)) * m
    fore /= np.linalg.norm(fore)
    _, way, h, n = arms.fist(J, s)
    k = 1.0 if s == 'R' else -1.0
    return fore, n * k, way * k, way, h, n


def hands(sk, J, rot, ch):
    """Each wrist's `bend` laid on the solved pose: its own bends on the hand, its twist shared with the forearm."""
    for s in 'LR':
        if 'bend' + s not in ch:
            continue
        dev, twist, flex = (float(v) for v in ch.v('bend' + s))
        fore, little, palm, _, _, _ = _lines(J, s)
        rot['fore' + s] = qmul(rot['fore' + s], quat(fore, twist * SHARED))
        rot['hand' + s] = qmul(quat(fore, twist * (1.0 - SHARED)), qmul(quat(little, dev), quat(palm, flex)))


def loosened(J, deg):
    """The sword's turn in the fist that lets its blade run on from the forearm by `deg` degrees."""
    return quat(arms.fist(J, 'R')[3], deg)


def _spin(axis, degs):
    """Turns about `axis` by each of `degs`: (N, 3, 3)."""
    return np.stack([qmat(quat(axis, d)) for d in degs])


def turned(mod, sk, keys, s, way=None, lead=None, palm=None, near=None, loose=False, cost=0.0012, both=True):
    """The `s` wrist's bend (and, for `loose`, the sword's), within LIMITS, that brings what the hand holds nearest `way`, its knuckles'
    side toward `lead` (either edge of the blade when `both`), its palm toward `palm`; a little favour to a wrist near straight and, given
    `near` (a bend), to one near it, so that a turn never flips the hand over."""
    J = mod.J
    zero = {**keys, 'bend' + s: (0.0, 0.0, 0.0), 'loose': (0.0,)}
    wq, _ = pose_of(mod, sk, zero)
    world = qmat(wq[sk.index('fore' + s)])
    fore, little, inward, w0, h0, n0 = _lines(J, s)
    unit = lambda v: np.asarray(v, float) / np.linalg.norm(v)  # noqa: E731
    centre = np.zeros(4)
    if near is not None:
        centre[:3] = near
    lo = np.array([LIMITS[k][0] for k in ('dev', 'twist', 'flex', 'loose')])
    hi = np.array([LIMITS[k][1] for k in ('dev', 'twist', 'flex', 'loose')])
    if not loose:
        hi[3] = 0.0
    best, span = None, None
    for turn in range(5):
        if turn == 0:
            grid = [np.linspace(lo[i], hi[i], n) if hi[i] > lo[i] else np.array([lo[i]]) for i, n in enumerate((6, 15, 11, 4))]
        else:
            span = (hi - lo) / np.array([6, 15, 11, 4]) / 2.2 ** (turn - 1)
            grid = [np.unique(np.clip(best[i] + span[i] * np.linspace(-1, 1, 5), lo[i], hi[i])) for i in range(4)]
        A = _spin(fore, grid[1])
        B = _spin(little, grid[0])
        C = _spin(inward, grid[2])
        G = _spin(n0, grid[3]) if s == 'R' else np.eye(3)[None]
        BC = np.einsum('aij,bjk->abik', B, C)  # dev, flex
        H = np.einsum('ij,tjk,abkl->tabil', world, A, BC)  # twist, dev, flex: the hand's world turn
        T, D, F, L = np.meshgrid(grid[1], grid[0], grid[2], grid[3], indexing='ij')
        score = -cost * (0.8 * np.abs(D) + 0.35 * np.abs(T) + 0.8 * np.abs(F) + 0.25 * np.abs(L))
        if near is not None:
            score -= 0.004 * (np.abs(D - centre[0]) + np.abs(T - centre[1]) + np.abs(F - centre[2]))
        if way is not None:
            score += np.einsum('tabij,gj,i->tabg', H, G @ w0, unit(way))
        if lead is not None:
            on = np.einsum('tabij,gj,i->tabg', H, G @ h0, unit(lead))
            score += 0.45 * (np.abs(on) if both else on)
        if palm is not None:
            score += 0.7 * np.einsum('tabij,j,i->tab', H, n0, unit(palm))[..., None]
        t, a, b, g = np.unravel_index(int(np.argmax(score)), score.shape)
        best = np.array([grid[0][a], grid[1][t], grid[2][b], grid[3][g]])
    return best[:3], (float(best[3]),)


def show(mod, sk, keys, s, palm, way=None, near=None):
    """`keys` with the `s` hand's palm turned toward `palm` (and its thumb's side toward `way`)."""
    return {**keys, 'bend' + s: turned(mod, sk, keys, s, way=way, palm=palm, near=near)[0]}
