"""
The Brother of Light ("Beyond the Wall of Sleep", 1919; roster id `algol_light_being`, an ally): a bodiless form (docs/CREATURE_MODELS.md,
"The formats": `form`; decided 2026-12-06, docs/CREATURE_REVIEWS.md items 11 and 12). The sheet is docs/creature_models/algol_light_being.md.

The tale's words choose it: "my brother of light"; "the luminous one"; "the resplendent aura of my brother of light drew near"; of its
kind, "a being of visible yet ethereal structure", "who did not appear to be of human shape", "a luminous thing"; "flying through space
and burning all that impeded his progress"; "We floated thus". No colour is given it, so it is white, plain light; no orb, no face, no
limbs, nothing thrown. So: no body at all, only light. Strands of light of unequal length stream from one bright place (its `heart`), no
two alike and no side mirroring another, each lit of itself and seen through, fraying to nothing; lights at the heart and along three
strands, so the brightest of it is no round thing; when it flies the strands stream behind it, and when it burns what stands in its way
they are all turned on it. It faces +z; its left is +x; metres. 1.82 m capsule, 0.78 m round (data/bodies.ts: orb, scale 2.6); the game
floats it 1.5 m up (its `hover`).
"""

from __future__ import annotations

import numpy as np

from formkit import Ribbon, path_rows
from rig import IDENT, Skeleton, euler, qmul, quat

ID = 'algol_light_being'
PLAN = 'form'
HEIGHT, RADIUS = 1.82, 0.78
PAGE = 128
SKINS = ['base']

HEART = np.array([0.0, 0.98, 0.0])
START = 0.11  # each strand begins this far from the heart, so no two meet there
# each strand: (the way it leaves the heart, its length, its greatest breadth): none alike, none mirrored
STRANDS = [((0.15, 1.0, 0.1), 0.80, 0.22), ((-0.55, 0.8, -0.15), 0.46, 0.17), ((0.75, 0.55, 0.2), 0.40, 0.21), ((-0.9, 0.15, 0.3), 0.84, 0.18),
           ((0.9, -0.1, -0.35), 0.50, 0.20), ((-0.5, -0.7, -0.2), 0.58, 0.19), ((0.35, -0.85, 0.15), 0.86, 0.21), ((-0.1, 0.3, -0.95), 0.78, 0.19),
           ((0.3, -0.3, -0.9), 0.44, 0.17), ((-0.25, 0.45, 0.85), 0.42, 0.15), ((0.45, -0.2, 0.85), 0.38, 0.13)]
DRIFT = np.array([0.0, -0.22, -0.45])  # every strand bends the same way as it goes out (down and behind), so none crosses another
SPLIT = 0.45  # where along a strand its second bone begins
GLEAMS = {'gleam0': 0, 'gleam1': 4, 'gleam2': 5}  # a light part way along three strands: the brightest of it is no one round place
SWEEP = (0.6, 0.4)  # how a sweep is shared between a strand's two bones
MOST = 0.6  # the most of the way to where they are swept that the strands go: they never close on each other


def way(k):
    d = np.asarray(STRANDS[k][0], float)
    return d / np.linalg.norm(d)


def along(k, t):
    """The point `t` of the way along strand `k`, at rest."""
    length = STRANDS[k][1]
    return HEART + way(k) * (START + length * t) + DRIFT * length * 0.55 * t * t


def skeleton() -> Skeleton:
    sk = Skeleton()
    sk.bone('root', None, (0, 0, 0))
    sk.bone('heart', 'root', tuple(HEART), tuple(HEART + [0, 0.2, 0]))
    for k in range(len(STRANDS)):
        sk.bone(f's{k}a', 'heart', tuple(along(k, 0.0)), tuple(along(k, SPLIT)))
        sk.bone(f's{k}b', f's{k}a', tuple(along(k, SPLIT)), tuple(along(k, 1.0)))
    return sk


ANCHORS = {  # a named point on a bone, in the rest pose
    'heart': ('heart', tuple(HEART)),  # where it is brightest: its burning leaves from it
    **{name: (f's{k}b', tuple(np.round(along(k, 0.62), 4))) for name, k in GLEAMS.items()},
}
STRIKES = {}  # its one blow is a beam: no hit volume to hold a part to
LOOSES = {}  # nothing leaves it (2026-12-06: its thrown bolt is cut)
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}
BONES = [f's{k}{c}' for k in range(len(STRANDS)) for c in 'ab']
PARTS = {'aura': ['heart'] + BONES}  # the whole of it: what burns (data/bossMovesFirst.ts `by`), and what a blade passes through
FORM = {  # the layers beside its ribbons (formbuild.py; src/data/formTuning.ts holds how strong each is): light, white, at its heart and along three strands
    'light': [{'anchor': 'heart', 'colour': '#ffffff', 'size': 9.0}] + [{'anchor': n, 'colour': '#ffffff', 'size': 4.0} for n in GLEAMS],
    'matter': {'kind': 'radiance', 'from': [f'strand{k}' for k in range(len(STRANDS))], 'at': 'tip'},
    'distortion': {'kind': 'shimmer', 'parts': ['aura']},
}
SEVER = {}  # nothing of light is severed
CHAINS = [  # what never rests: each strand's outer half hangs on a spring, so it trails in flight (stiffness, damping, weight, idle sway: degrees, cycles a second)
    {'bones': [f's{k}b'], 'stiff': 34.0, 'damp': 6.5, 'weight': 0.0, 'sway': [4.0, 0.29]} for k in range(len(STRANDS))
]


def capsules(sk):
    """A capsule about each bone (the overlay draws them; a blade's path is found against them): two ends, a radius."""
    out = {'heart': (tuple(HEART - [0, 0.12, 0]), tuple(HEART + [0, 0.12, 0]), 0.2)}
    for k in range(len(STRANDS)):
        out[f's{k}a'] = (tuple(along(k, 0.0)), tuple(along(k, SPLIT)), 0.07)
        out[f's{k}b'] = (tuple(along(k, SPLIT)), tuple(along(k, 1.0)), 0.06)
    return out


def ribbons(sk) -> list[Ribbon]:
    """Its strands: each a strip from near the heart to its tip, narrow where it leaves, broadest a third of the way out, a point at its
    end; all of them light (`light`: their texels lit of themselves)."""
    out = []
    for k, (_, length, breadth) in enumerate(STRANDS):
        ts = np.linspace(0.0, 1.0, 7)
        pts = [along(k, t) for t in ts]
        widths = [breadth * (0.35 + 0.65 * np.sin(np.pi * min(1.0, t / 0.6) * 0.5)) * (1.0 if t < 0.6 else max(0.12, (1 - t) / 0.4)) for t in ts]
        d = way(k)
        across = np.cross(d, [0.35, 0.2, 1.0] if abs(d[2]) < 0.8 else [1.0, 0.3, 0.2])

        def skin(p, k=k, pts=pts, ts=ts):
            t = float(ts[int(np.argmin([np.linalg.norm(np.asarray(p) - q) for q in pts]))])
            u = min(1.0, max(0.0, (t - 0.2) / (SPLIT + 0.15 - 0.2)))
            return {f's{k}a': 1.0 - u, f's{k}b': u} if 0 < u < 1 else {f's{k}{"b" if u >= 1 else "a"}': 1.0}
        out.append(Ribbon(f'strand{k}', 'aura', path_rows(pts, widths, across=across, skin=skin, veil=(0.9, 0.7, 0.0), seed=60 + k), light=True))
    return out


def solve(sk, ch):
    """A clip's channels: `float`, the heart's offset from rest (metres); `sweep`, the way every strand is swept and how far (a vector: its
    length the hundredths of the way each goes toward it, at most MOST); and each bone's own turn (pitch, yaw, roll: degrees)."""
    rot, pos = {}, {}
    if 'float' in ch:
        pos['heart'] = ch.v('float')
    sweep = ch.v('sweep')
    far = float(np.linalg.norm(sweep))
    for k in range(len(STRANDS)):
        d = way(k)
        axis, theta = np.zeros(3), 0.0
        if far > 1e-6:
            g = sweep / far
            axis = np.cross(d, g)
            theta = np.degrees(np.arctan2(np.linalg.norm(axis), float(d @ g))) * min(MOST, far / 100.0)
        for c, share in zip('ab', SWEEP):
            q = quat(axis, theta * share) if np.linalg.norm(axis) > 1e-6 else IDENT
            v = ch.v(f's{k}{c}')
            if np.any(v):
                q = qmul(q, euler(*v))
            if np.abs(q - IDENT).max() > 1e-9:
                rot[f's{k}{c}'] = q
    v = ch.v('heart')
    if np.any(v):
        rot['heart'] = euler(*v)
    return rot, pos, []


def clips(sk):
    import sys
    import algol_light_being_clips
    return algol_light_being_clips.clips(sk, sys.modules[__name__])
