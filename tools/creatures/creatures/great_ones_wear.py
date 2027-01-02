"""
The Great One's originals where they lie on it (tools/creatures/wear.py): the gowned dancer's bodice and arms with the face of Ngranek set on her neck, one
skin; its left ear, which was made hidden in hair, the right one's looking-glass self; the barefoot dancer's legs; the gown, the mantle, the sash's two ends
(cut from the mantle, and dyed as the girdle is) and the seven locks, each as it was laid from what was made; the crown and the halo. The inside of its mouth is the repository's own.
"""

from __future__ import annotations

import numpy as np
from scipy import ndimage

import great_ones_body as body
import great_ones_cloth as cloth
import great_ones_mouth as mouth
import great_ones_paint as paint
import great_ones_regalia as regalia
import great_ones_shells as shells
from wear_bodies import Body, whole
from wear_laid import laid_by, original
from wear_set import Lacking, as_told, bent, but_for, fused
from wear_source import Source

from mends import great_ones as mends  # (after the tools: they read the mends)

FINE = {'skirt': (360, 200), 'mantle': (160, 200), 'sashA': (24, 160), 'sashB': (24, 160)}  # how finely a sheet's places are told, across and down
STRAND = (12, 160)  # and a lock's
TOP, GROUND = 2.70, 0.012  # the heights on the gown as made that the skirt was laid from and to (great_ones_cloth.py `_skirt`)
EDGE = 0.0015  # how far over the roll's lower edge the hem is, that gown one high
OFF = 0.022  # metres off its neighbours
STRANDS = 110.0, 236.0  # between these bearings the fall of hair the locks are strips of is hair from edge to edge (great_ones_hair.py); ahead of them is her neck
SMOOTH = {'mantle': (9, 5)}  # a sheet's places are the middle ones of so many down and across, or a fold's edge is ragged; a lock's:
STRAND_SMOOTH = (15, 3)
AHEAD = 0.098  # metres: how far forward her left cheek is the right one's likeness
LIPS = 0.034  # metres to a side: further out the crease the lips were made with is as dark as what is behind them
MIRROR = np.array([-1.0, 1.0, 1.0])


def _twin(q):
    """Her left ear, as the painter has it, and the cheek before it as far as open skin: no seam runs in the crease behind the jaw."""
    return paint._twin(q * [1.0, 1.0, 0.075 / AHEAD])


def _ear():
    b = body.head()
    P = b.P * MIRROR
    mine = _twin(P[b.T].mean(1))
    return Lacking(Source(b.creature, P, b.T[mine][:, ::-1], b.UV[mine][:, ::-1]), lambda q: ~_twin(q))


def _to_the_rim(u, v):
    """How far down the generator's gown a place of the skirt lies: its hem is the lower edge of the golden roll that gown ends in, all round. (Laid by its
    height alone, the hem was the roll's underside and the feet before it.)"""
    low, _ = mends.rim((body.gowned().P - body.MOVE) / body.K, mends.MIDDLE)
    turn = 2.0 * np.pi * u
    return v * (TOP - body.K * (mends.at_bearing(low, np.sin(turn), np.cos(turn)) + EDGE)) / (TOP - GROUND)


def _evened(raw, closed):
    """The places on what was made, row by row: one that lies off its neighbours' (a lining seen where a fold gapes) is put between them."""
    size = (5, 5, 1)
    wide = np.concatenate([raw[:, -2:], raw, raw[:, :2]], 1) if closed else raw
    among = ndimage.median_filter(wide, size, mode='nearest')
    among = among[:, 2:-2] if closed else among
    return np.where((np.linalg.norm(raw - among, axis=2) > OFF)[..., None], among, raw)


def _strand(name, u, v):
    """The points a lock is cut from, as great_ones_hair.py `lock` has them, but never of her neck beside the hair."""
    hair = shells.hair
    low, high = hair.CURTAIN
    bearing = np.clip(hair.LOCKS[name][0], *STRANDS) + 9.0 * (2.0 * u - 1.0)
    return cloth._cell(hair._curtain(), high - (high - low) * np.clip(v, 0.01, 0.99), bearing, low, high)


def _headed(q):
    """What of the trunk is told by the head: all above the jaw, and the lobes. The neck is the gowned dancer's up to there (it came clean all round, the head's with
    hair down its sides), so that no seam runs over the throat."""
    jaw = np.interp(q[:, 2], (-0.09, 0.0), (3.740, 3.716))
    return q[:, 1] > np.where(np.abs(q[:, 0]) < 0.113, jaw, 3.60)


def _sheet(name, source):
    """A sheet of cloth or of hair as it was laid from the outside of what was made."""
    s = shells.sheet(name)
    across, down = FINE.get(name, STRAND)
    P, T = cloth.Sheet(across, down, s.closed, s.at, s.of, s.source, s.turned).mesh()
    u, v = s.grid(across, down)
    raw = s.source().P[_strand(name, u, v) if name in shells.hair.LOCKS else s.of(u, _to_the_rim(u, v) if name == 'skirt' else v)]
    if name == 'skirt':
        raw = _evened(raw.reshape(down, across, 3), s.closed).reshape(-1, 3)
    elif not name.startswith('sash'):
        wide = SMOOTH.get(name, STRAND_SMOOTH)
        raw = ndimage.median_filter(raw.reshape(down, across, 3), (*wide, 1), mode='nearest').reshape(-1, 3)
    return bent(source, raw, P, T)


def laid(mod, sk):
    gown, head, legs, cloak = whole(body.gowned()), whole(body.head()), whole(body.legs()), original('great_ones_mantle')
    out = [Lacking(gown, _headed), Lacking(head, lambda q: ~_headed(q) | _twin(q)), _ear()]
    P = body.gowned().P
    parts = [(P[body._above_belt(P) > 0.0], 0), (body.head().P, 0)]

    def more(source, points=None):
        parts.append((source.L if points is None else points, len(out)))
        out.append(source)
    for s, m in (('L', 1.0), ('R', -1.0)):
        more(laid_by(legs, lambda p, s=s: body.slimmed(p, s), keep=lambda p, m=m: (p[:, 1] < body.BARE * body.LEG + 0.02) & (m * p[:, 0] > 0.0)))
    more(_sheet('skirt', gown))
    for name in cloth.NAMES[1:]:
        more(_sheet(name, original('great_ones_sash') if name.startswith('sash') else cloak))
    for name in shells.hair.LOCKS:
        more(_sheet(name, head))
    for name in ('crown', 'halo'):
        more(laid_by(original('great_ones_' + name), lambda p, name=name: regalia.placed(name, p)))
    return but_for(fused(as_told(Body(out, mod.HEIGHT, apart=True), parts), (0, 1, 2)), lambda q: (mouth.inside(q) > 0.5) & (np.abs(q[:, 0]) < LIPS))
