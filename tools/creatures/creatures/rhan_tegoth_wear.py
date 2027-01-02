"""
Rhan-Tegoth's originals where they lie on him (tools/creatures/wear.py): the globe of the first body made and its underside again, turned over, where that
one's head stood; the head with its eyes and its own two folds; the four folds behind; six shafts and six claws, eight locks, the hide; and the fur, whose
hundreds of filaments are two of the tuft's, bent near him and straight in the farther levels.
"""

from __future__ import annotations

import numpy as np

import rhan_tegoth_arc as arc
import rhan_tegoth_fur as fur
import rhan_tegoth_limbs as limbs
import rhan_tegoth_pieces as pieces
import rhan_tegoth_rig as rig_
from wear_bodies import Body
from wear_laid import MANY, laid_by, original, spots
from wear_set import Globed
from wear_source import Carried

STRAND = 260  # points of a filament its place is told by


def _globe():
    """The globe's own hide, and over it its underside's."""
    def near(p):
        return np.abs(np.linalg.norm((p - pieces.ORB) / pieces.ORB_HALF, axis=1) - 0.98) < 0.12

    source, over = original('rhan_tegoth'), np.array([1.0, -1.0, 1.0])
    P, N = spots(source, keep=lambda p: near(p) & (p[:, 1] < pieces.TURNED[1]))
    Q, M = spots(source, keep=lambda p: near(p) & (p[:, 1] < 2.0 * pieces.ORB[1] - pieces.TURNED[0]))
    laid, ways = pieces.globe_place(np.concatenate([P, Q * over + [0.0, 2.0 * pieces.ORB[1], 0.0]]), np.concatenate([N, M * over]))
    return Carried(source, laid, ways, np.concatenate([P, Q]), np.concatenate([N, M]))


def _drawn(tube, lay, every=None):
    """A long piece drawn along its line (rhan_tegoth_tubes.Tube): `lay(which)` gives its points and the ways they face."""
    P, N = pieces.piece(tube.name)[:2]
    which = np.arange(len(tube.on)) if len(tube.on) <= MANY else np.sort(np.random.default_rng(3).permutation(len(tube.on))[:MANY])
    laid, ways = lay(which)
    return Carried(original(tube.name), laid, ways, P[tube.on][which], N[tube.on][which])


def _fur(bent):
    """Every filament as one: each is one of the tuft's two."""
    laid, ways, raw, faced = [], [], [], []
    for joints, own, skin, k, _, m in fur.strands():
        tube = fur.tube(skin % 2)
        P, N = pieces.piece(tube.name)[:2]
        which = np.random.default_rng(k).integers(0, len(tube.on), STRAND)
        line = joints if bent and own else joints[[0, 2]]
        p, n = tube.lay(line, fur._girth(k), which, twist=72.0 * skin, normals=True, up=arc.square(m, arc.unit(line[-1] - line[0])))
        laid.append(p)
        ways.append(n)
        raw.append(P[tube.on][which])
        faced.append(N[tube.on][which])
    return Carried(original('rhan_tuft'), *(np.concatenate(v) for v in (laid, ways, raw, faced)))


LOOKS = (0.0, 0.0, 1.0)  # the way his topmost eye does: black splinters of its lid stood in the white of it


def laid(mod, sk):
    eyes = [(pieces.head_place(np.asarray(at)[None])[0], half * rig_.HEAD_K) for at, half in pieces.EYES]
    out = [_globe(), Globed(laid_by(original('rhan_head'), pieces.head_place), eyes, {0: LOOKS})]
    out += [laid_by(original('rhan_head'), lambda p, i=i, s=s: pieces.gill_place(i, s, p), keep=lambda p: (p[:, 0] > pieces.FOLD_X) & (p[:, 1] < pieces.FOLD_TOP)) for i in (1, 2) for s in 'LR']
    for s in rig_.LIMBS:
        out.append(_drawn(limbs.tube('shaft'), lambda which, s=s: limbs.lay_shaft(s, which, normals=True)))
        out.append(laid_by(original('rhan_claw'), lambda p, s=s: limbs.lay_claw(s, p), keep=lambda p: p[:, 1] < 0.790 - 0.25 * (p[:, 2] + 0.095)))
    out += [_drawn(limbs.tube('lock'), lambda which, k=k: limbs.lay_lock(k, which, normals=True)) for k in range(rig_.LOCKS)]
    return Body(out + [laid_by(original('rhan_hide'), limbs.lay_hide), _fur(True), _fur(False)], mod.HEIGHT, apart=True)
