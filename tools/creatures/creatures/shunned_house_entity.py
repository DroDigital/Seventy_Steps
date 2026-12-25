"""
The Shunned House entity ("The Shunned House"; its sheet, docs/creature_models/shunned_house_entity.md; docs/CREATURE_REVIEWS.md §20
and "Decided (2026-12-07, Phase 10)" 17-18). Two things, one body: what is seen above the cellar floor, "a vaporous corpse-light,
yellow and diseased, which bubbled and lapped to a gigantic height in vague outlines half-human and half-monstrous ... It was all
eyes—wolfish and mocking—and the rugose insect-like head dissolved at the top to a thin stream of mist"; and what lies under it, "a
mammoth soft blue-white stovepipe doubled in two", its "titan elbow". So a `soft` body with veils over it (formveil.py): the vapour
is ribbons, lit of themselves and seen through, as the Colour's (shunned_house_entity_vapour.py); the head, the elbow and the white
fungi are clay (shunned_house_entity_clay.py), the eyes and the nitre's doubled-up figure on the floor made by hand
(shunned_house_entity_bits.py). The elbow is carried under the floor (`SUNK`) and drawn only while a clip shows it, as the Unnamable's
parts are (`unseen`: render/models/modelShows.ts); so are the eyes each wind-up opens, and those its phase opens. Its capsule is kept
(data/bodies.ts: blob, scale 3); the head stands 1.3 m over it (`OVER`, its entity's `model.over`) and the vapour laps on past it to
about 4 m. Its left is +x; it faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import shunned_house_entity_bits as bits
import shunned_house_entity_clay as shape
import shunned_house_entity_vapour as vapour
from rig import Skeleton, euler

ID = 'shunned_house_entity'
PLAN = 'soft'
KIND = 'horror'
HEIGHT, RADIUS = 1.6875, 0.84  # data/bodies.ts: blob, scale 3 (its width the fight's, docs/DECISIONS.md round 56)
OVER = 1.3  # the head over its capsule (its entity's `model.over`); the veils lap on past it
STEP = 0.02
TRIS = (12000, 6000, 3000)
EXTRA_TRIS = 1300  # the eyes and the nitre, made by hand (shunned_house_entity_bits.py)
PAGE = 1024
VEIL_PAGE = 256  # the veils' own page (formveil.py)
SKINS = ['base']
VIEW = (4.6, (0.0, 1.6, 0.6))
OWN_MATTER = True
SUNK = np.array([0.0, -1.95, 0.0])  # where the elbow is carried, under the floor, in every clip but where it heaves up
DENSITY = {'head': 1.3}

ELBOW = ('elbow', 'elbowA', 'elbowK', 'elbowB')
FUNGI = tuple(f'fungus{k}' for k in range(len(shape.FUNGI)))
EYE_BONES = tuple(b for b, _, _ in bits.eye_bones())


def skeleton() -> Skeleton:
    sk = Skeleton()
    sk.bone('root', None, (0, 0, 0))
    vapour.build(sk)
    for name, parent, at in bits.eye_bones():
        sk.bone(name, parent, at)
    sk.bone('elbow', 'root', shape.ELBOW)
    sk.bone('elbowA', 'elbow', shape.LEG_A[0])
    sk.bone('elbowK', 'elbowA', shape.LEG_A[1])
    sk.bone('elbowB', 'elbowK', shape.LEG_B[0])
    sk.bone('nitre', 'root', (0.0, bits.NITRE_Y, 0.0))
    for k, name in enumerate(FUNGI):
        sk.bone(name, 'root', shape.fungus_at(k))
    return sk


def clay():
    return shape.clay()


def extras(sk, body_p, body_t):
    return bits.meshes()


def ribbons(sk):
    return vapour.ribbons(sk)


def veil_capsules(sk):
    return vapour.capsules(sk)


_TOP = shape.BEND + (0.0, shape.BEND_R + shape.TUBE, 0.0)
ANCHORS = {
    'heart': ('v2', (0.0, 1.55, 0.05)),  # where its corpse-light is brightest
    'crown': ('head', tuple(vapour.CROWN)),  # (where rain breaks on it: render/models/modelWeather.ts)
    'mistTip': ('fume3', tuple(np.round(vapour.MIST[-1], 4))),
    'figure': ('nitre', (0.0, bits.NITRE_Y, -0.2)),  # the middle of the nitre's figure: what spreads, and where the exhalation rises
    'lapTip': ('creep0c', tuple(np.round(vapour.way(0) * 1.75 + (0.0, 0.08, 0.0), 4))),  # the lapping current's end and its middle
    'lapMid': ('creep0b', tuple(np.round(vapour.way(0) * 1.2 + (0.0, 0.12, 0.0), 4))),
    'knee': ('elbowK', tuple(np.round(_TOP, 4))),  # the outside of the elbow's bend, and its two sides
    'kneeL': ('elbowK', tuple(np.round(shape.BEND + (shape.TUBE, 0.12, 0.0), 4))),
    'kneeR': ('elbowK', tuple(np.round(shape.BEND + (-shape.TUBE, 0.12, 0.0), 4))),
    **{f'fungus{k}': (f'fungus{k}', tuple(np.round(shape.fungus_at(k) + (0.0, f[2], 0.0), 4))) for k, f in enumerate(shape.FUNGI)},
    **{f'eye{i + 1}': (b, tuple(np.round(c, 4))) for i, (b, part, c, *_) in enumerate(e for e in bits.placed() if e[1] == 'eyes')},  # (only the eyes always open are haloed)
}

STRIKES = {'shunned_mould': ('lapTip', 'lapMid'), 'shunned_elbow': ('knee', 'kneeL', 'kneeR')}
LOOSES = {}
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}

PARTS = {  # a part hangs from its parent by the joint at its first bone
    'vapour': ['root', 'reek'] + [n for n, _ in vapour.SPINE] + [s[0] + c for s in vapour.SHEETS for c in 'abc'],
    'head': ['head'],
    'mist': [n for n, _ in vapour.FUMES],
    'creep': ['lap'] + [c[0] + k for c in vapour.CREEP for k in 'abc'],
    **{part: [b for b in EYE_BONES if b.startswith(name)] for part, name in bits.SETS.items()},
    'elbow': list(ELBOW),
    'nitre': ['nitre'],
    'fungi': list(FUNGI),
}
SEVER = {}  # nothing is cut away: its own death is its own (data/bossDeathsWaking.ts)
CHAINS = []  # what never rests is keyed in every clip, each sheet in its own plane (formhit.py)
FORM = {  # its veils' layers (formveil.py; data/formTuning.ts): its corpse-light about its heart, and the mist curling off the thread's end
    'light': [{'anchor': 'heart', 'colour': '#8c7a32', 'size': 8}],
    'matter': {'kind': 'reek', 'from': ['mist'], 'at': 'tip'},
    'distortion': {'kind': 'shimmer', 'parts': ['vapour', 'creep', 'mist']},
}


def unseen():
    """Never seen whole (build.py, the meta's `unseen`): the body drawn whole (`body`); the elbow, the eyes a wind-up opens and those
    its phase opens are drawn only while a clip shows them; the head is always shown, a little seen through (shunned_house_entity_kit.py)."""
    import shunned_house_entity_kit as kit
    return {'hidden': ['elbow', 'eyes2', 'eyes3', 'head', 'eyes', 'vapour', 'creep', 'mist'], 'body': 1.0, 'shows': kit.shows(clips(skeleton()))}


def _of(bones, names):
    return np.isin(bones[:, 0], list(names)).astype(float)


def _quiver(p, n, bones, w):
    """The jelly's flabby quiver, a ripple over it (the shader runs it on); the fungi tremble with it."""
    wave = np.sin(p[:, 1] * 9.0 + p[:, 2] * 5.0) * np.cos(p[:, 0] * 7.0 - p[:, 1] * 4.0)
    return n * (0.045 * wave * _of(bones, ELBOW) + 0.008 * wave * _of(bones, FUNGI))[:, None]


def _swell(p, n, bones, w):
    """The elbow swollen, heaving: thicker, most at its bend."""
    near = np.exp(-np.sum((p - shape.BEND) ** 2, 1) / 0.5)
    return n * ((0.06 + 0.06 * near) * _of(bones, ELBOW))[:, None]


def _spread(p, n, bones, w):
    """The nitre's figure spread wide over the floor."""
    out = p * [1.0, 0.0, 1.0]
    out[:, 2] += 0.2 * p[:, 2] / (np.abs(p[:, 2]) + 0.3)
    return 0.75 * out * _of(bones, ['nitre'])[:, None]


def _burst(p, n, bones, w):
    """The fungi swollen to bursting, their caps thrown wide (weighed below nothing, withered to powder)."""
    base = np.zeros_like(p)
    for k, name in enumerate(FUNGI):
        mine = bones[:, 0] == name
        base[mine] = shape.fungus_at(k)
    d = p - base
    return (d * [0.7, 0.45, 0.7] + n * 0.02) * _of(bones, FUNGI)[:, None]


MORPHS = {'quiver': _quiver, 'swell': _swell, 'spread': _spread, 'burst': _burst}


def solve(sk, ch):
    """The vapour's channels (vapour.solve); `elbow_at` (metres from where it is carried, under the floor) and the elbow's bones' own
    turns (pitch, yaw, roll: degrees); `fungi_at` (metres they spring up, each by its own share) and `fungi` (how they lean)."""
    rot, pos = {}, {}
    vapour.solve(sk, ch, rot, pos)
    for name in ELBOW:
        v = ch.v(name)
        if np.any(v):
            rot[name] = euler(*v)
    pos['elbow'] = SUNK + ch.v('elbow_at')
    up = float(np.asarray(ch.get('fungi_at', 0.0)).ravel()[0])
    lean = ch.v('fungi')
    for k, name in enumerate(FUNGI):
        if up:
            pos[name] = np.array([0.0, up * (0.6 + 0.2 * (k % 3)), 0.0])
        if np.any(lean):
            rot[name] = euler(*(lean * (1.0 if k % 2 else -0.8)))
    return rot, pos, []


def clips(sk):
    import sys
    import shunned_house_entity_blows as blows
    import shunned_house_entity_clips as carried
    mod = sys.modules[__name__]
    return carried.clips(sk, mod) + blows.clips(sk, mod)
