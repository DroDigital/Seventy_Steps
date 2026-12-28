"""
The originals of the High Priest's second body where they lie on it (tools/creatures/wear.py): the hide, of the body made for it, on the trunk and along the
forelimbs that were drawn longer; the first body's own mask on its new head, and his robe slid down about its haunches; the flute and the lamp. What the
generated body had under a veil or in silk of its own wears its hide on, turned over at the edge. The lamp's flame is the repository's own.
"""

import numpy as np

import high_priest_cloth as cloth
import high_priest_eldritch_body as hill
import high_priest_eldritch_slid as slid
import high_priest_eldritch_veil as veil
import high_priest_mask as mask
import high_priest_props as props
from region_skin import smooth
from wear_bodies import Body, whole
from wear_set import Set, as_told, bent, set_by
from wear_source import Source

RIM, VEIL = 0.86, 1.24  # the heights the generated hide darkens toward its own silk under, and goes in under its own veil at: past either the skin takes it as it is before
ROUND, BACK = 0.48, -0.03  # how far from its middle the trunk's hide is about, and how far back that middle


def _raw(p):
    """Where on the generated body each place of the skin is of."""
    _, arm, part = hill.source(p)
    right = p[:, :1] < 0.0
    trunk = np.where(right, p * [-1.0, 1.0, 1.0] + np.asarray(hill.OTHER) * smooth(0.0, 0.10, -p[:, :1]), p)  # (both sides are its left's: hill._trunk)
    cx, cz = hill._middle(p[:, 1])
    x, z = np.abs(p[:, 0] - cx), p[:, 2] - cz
    out = np.stack([x, z], 1) / np.maximum(np.hypot(x, z), 1e-6)[:, None] * ROUND + [0.0, BACK]
    up = smooth(VEIL, VEIL + 0.16, p[:, 1])[:, None]
    trunk[:, [0, 2]] = trunk[:, [0, 2]] * (1.0 - up) + out * up
    high = VEIL - RIM
    trunk[:, 1] = RIM + high - np.abs((trunk[:, 1] - RIM) % (2.0 * high) - high)  # (to and fro between the two)
    return np.where(part[:, None] > 0.5, arm, trunk)


def skin():
    P, T = hill.skin()
    return bent(whole(hill.hide(), hill.WORK), _raw(P), P, T)


def robe():
    """The robe as it lies, each place of it where it was on the robe that hung; what goes in over the rim is the cloth below that, turned back."""
    _, R, _, C = slid._sheet()
    a = slid._turns()[:, None]
    raw = np.stack([R * np.sin(a), C, R * np.cos(a)], -1) + slid.MIDDLE
    raw = np.concatenate([raw, raw[:, -2 : -2 - slid.TUCK : -1]], 1)
    return bent(Source(cloth.BODY, *cloth.piece('robe')), raw.reshape(-1, 3), *slid.mesh())


def held(name, rest):
    """The flute, or the lamp, as it lies in its paw."""
    turn, mid, k = props._frame(name)
    return set_by(name, lambda p: props.placed((p - mid) @ turn.T * k, rest['at'], rest['way'], rest['up']))


def laid(mod, sk):
    silk = Set(Source(cloth.BODY, *cloth.piece('mask')), lambda p: mask.carried(p, hill.SEAT))
    sources = [skin(), silk, robe(), held(props.FLUTE, mod.FLUTE), held(props.LAMP, mod.LAMP)]
    parts = [(hill.skin()[0], 0), (veil.shell()[0], 1), (slid.mesh()[0], 2)]
    parts += [(p, number) for (_, p, _), number in zip(mod._held(), (3, 4, -2))]
    return as_told(Body(sources, mod.HEIGHT), parts)
