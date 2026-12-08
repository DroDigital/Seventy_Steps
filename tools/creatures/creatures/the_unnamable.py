"""
The Unnamable ("The Unnamable"): a soft body, and the stalker unseen but for its strike (docs/CREATURE_MODELS.md §8; its sheet,
docs/creature_models/the_unnamable.md; its table and what was decided, docs/CREATURE_REVIEWS.md §8 and "Decided (2026-12-06)" 6-7).
The tale: "It was everywhere—a gelatin—a slime—yet it had shapes, a thousand shapes of horror beyond all memory. There were eyes—and a
blemish." So a gelatinous mass heaped on the ground, six eyes in it (one blemished), and only the shapes its wounds name, each put out
of it: the horns, the split hoof, the clawed hands. No tentacles, whatever its painted frames have. It is never seen whole: the mass is
a shimmer in the air, the shapes are not drawn at all, and a part shows only as it strikes (`unseen`, below; render/models/modelShows.ts).
A few bones carry its lumps and its shapes; its surface's change is its morphs (`MORPHS`). Its left is +x; it faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import the_unnamable_clay as body
from rig import Skeleton, euler, qrot
from sdf import dist

ID = 'the_unnamable'
PLAN = 'soft'
KIND = 'horror'
HEIGHT, RADIUS = 2.24, 1.152  # data/bodies.ts: blob, scale 3.2
STEP = 0.016  # the clay's grid
TRIS = (12000, 6000, 2800)
PAGE = 1024
SKINS = ['base']
VIEW = (4.2, (0.0, 1.05, 0.0))
SHAPES = ('horns', 'hoof', 'handL', 'handR')
DENSITY = {**{f'eye{i}': 1.6 for i in range(6)}, 'handL': 1.4, 'handR': 1.4, 'hoof': 1.3, 'horns': 1.3}

CORE = tuple(body.CORE)
MASS = ('bulk', 'base', 'foreL', 'foreR', 'lip', 'back', 'sideL', 'sideR', 'top')
FORE = ('foreL', 'foreR', 'lip')
FOLLOWS = {shape + 'Root': shape for shape in SHAPES}  # a shape's root of jelly moves as the shape does


def skeleton() -> Skeleton:
    sk = Skeleton()
    sk.bone('root', None, (0, 0, 0))
    sk.bone('bulk', 'root', CORE)
    for name in MASS[1:]:
        sk.bone(name, 'bulk', body.LOBES[name][0])
    for i, (lobe, at, _, _) in enumerate(body.EYES):  # each eye rides the lump it is set in
        sk.bone(f'eye{i}', lobe, at, kin=[b for b in SET_IN[i] if b != lobe])  # (its lids are skin shared with each lump it is set in)
    for shape in SHAPES:  # the hoof and the hands turn about the mass's middle (they are swept round it); the horns about a point behind them
        at = body.HORN_PIVOT if shape == 'horns' else body.PIVOT
        sk.bone(shape, 'bulk', at)
        sk.bone(shape + 'Root', 'bulk', at)
    return sk


def clay():
    return body.clay()


def spare(sk, points, owner):
    """What the collapse keeps more of (mesh_ops.decimate): the shapes and the eyes, before the smooth jelly."""
    names = np.array(sk.names)[owner]
    return 0.03 * (np.isin(names, SHAPES) | np.char.startswith(names, 'eye'))


def _on(bone):
    return np.array(body.LOBES[bone][0]) + [0.0, 0.0, body.LOBES[bone][1][2]]


ANCHORS = {
    'crown': ('top', (-0.05, 2.12, -0.02)),  # (where rain breaks on it: render/models/modelWeather.ts)
    'core': ('bulk', CORE),  # the middle of the unseen mass: it has no mouth, and the tale gives its shriek and its wind no organ
    'mawL': ('foreL', tuple(_on('foreL'))),  # the fore of the mass, which closes over what it smothers
    'mawR': ('foreR', tuple(_on('foreR'))),
    'hornL': ('horns', tuple(body.horn_points(1)[3])),
    'hornR': ('horns', tuple(body.horn_points(-1)[3])),
    'hoof': ('hoof', tuple(body.hoof_tip())),
    'clawL': ('handL', tuple(body.claw_tip('handL'))),
    'clawR': ('handR', tuple(body.claw_tip('handR'))),
}

STRIKES = {'unnamable_engulf': ('mawL', 'mawR'), 'unnamable_rush': ('mawL', 'mawR'), 'unnamable_lash': ('hoof', 'clawL', 'clawR'),
           'unnamable_maw_shut': ('hornL', 'hornR')}
LOOSES = {}
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}

PARTS = {  # a part hangs from its parent by the joint at its first bone. The mass is two: its fore, which smothers, and the rest of it
    'bulk': ['bulk', 'base', 'back', 'sideL', 'sideR', 'top'],
    'mass': list(FORE),
    'eyes': [f'eye{i}' for i, e in enumerate(body.EYES) if e[0] not in FORE],  # the eyes in the rest of it
    'eyesFore': [f'eye{i}' for i, e in enumerate(body.EYES) if e[0] in FORE],  # the eyes in its fore, seen with it as it smothers
    'horns': ['horns'], 'hoof': ['hoof'], 'handL': ['handL'], 'handR': ['handR'],
    'roots': [shape + 'Root' for shape in SHAPES],
}
SEVER = {}  # its death is its own (data/bossDeathsWaking.ts, no `gore`): no blade parts it
CHAINS = []  # nothing hangs from it


def unseen():
    """What the game is told of a body never seen whole (build.py, the meta's `unseen`): the parts not drawn at all but when a clip
    shows them, and each clip's showings (part, in from, in by, out from, out by, how opaque)."""
    import the_unnamable_blows as blows
    import the_unnamable_clips as carried
    return {'hidden': ['eyes', 'eyesFore', *SHAPES], 'shows': {**carried.SHOWS, **blows.shows()}}


def _mass(bones, w):
    """How much of each vertex is the mass and its eyes (a shape keeps its own form)."""
    return (w * (np.isin(bones, MASS) | np.char.startswith(bones, 'eye'))).sum(1)


def _quiver(p, n, bones, w):
    """The jelly's shudder: a standing ripple of its skin, keyed through -1..1."""
    wave = np.sin(p[:, 1] * 9.0 + p[:, 0] * 5.0) * np.cos(p[:, 2] * 8.0 - p[:, 1] * 4.0)
    return n * (0.05 * wave * _mass(bones, w))[:, None]


def _gather(p, n, bones, w):
    """Drawn in about its middle and heaped up: it gathers itself, and is the pit its wind draws toward."""
    d = p - np.array(CORE)
    return _mass(bones, w)[:, None] * np.stack([-0.24 * d[:, 0], 0.15 * np.clip(d[:, 1] + 0.5, 0.0, 1.2), -0.24 * d[:, 2]], 1)


def _spread(p, n, bones, w):
    """Its fore thrown wide and over: the mass opening on what it closes over."""
    d = p - np.array(CORE)
    ahead = np.clip(d[:, 2] - 0.1, 0.0, None)
    return _mass(bones, w)[:, None] * np.stack([0.5 * d[:, 0] * ahead, 0.35 * ahead * (0.6 - d[:, 1]), 0.3 * ahead * ahead], 1)


def _sag(p, n, bones, w):
    """It slumps to a slime: flatter and wider, all of it sinking to the ground."""
    d = p - np.array(CORE)
    return _mass(bones, w)[:, None] * np.stack([0.34 * d[:, 0], -0.55 * np.clip(p[:, 1] - 0.08, 0.0, None), 0.34 * d[:, 2]], 1)


MORPHS = {'quiver': _quiver, 'gather': _gather, 'spread': _spread, 'sag': _sag}


def _set_in():
    """How much of each lump each eye is set in: an eye lies in the skin where lumps meet, and the skin there goes with each of them."""
    lobes = [p for p in body.mass().prims if p.bone != 'bulk']
    out = []
    for _, at, r, _ in body.EYES:
        near = np.array([float(dist(p, at[None])[0]) for p in lobes])
        w = np.exp(-((np.maximum(near - near.min(), 0.0) / (1.3 * r + 0.035)) ** 2))  # (its lids reach 1.3 of its radius)
        out.append({p.bone: float(x) for p, x in zip(lobes, w / w.sum()) if x > 0.02})
    return out


SET_IN = _set_in()


def solve(sk, ch):
    """Each bone's turn from its channel (degrees of pitch, yaw, roll) and its move from `<bone>_at` (metres, in the mass's frame);
    a shape's root takes its shape's; an eye goes with the skin it is set in, which is each lump about it in its share (`SET_IN`)."""
    rot, pos = {}, {}
    for name in sk.names:
        src = FOLLOWS.get(name, name)
        if src in ch:
            rot[name] = euler(*ch.v(src))
        if src + '_at' in ch:
            pos[name] = ch.v(src + '_at')

    def carried(lobe, at):  # how far a lump's own move and turn carry a point of it
        return np.asarray(pos.get(lobe, (0.0, 0.0, 0.0)), float) + (qrot(rot[lobe], at - body.LOBES[lobe][0]) - (at - body.LOBES[lobe][0]) if lobe in rot else 0.0)
    for i, (lobe, at, _, _) in enumerate(body.EYES):
        share = SET_IN[i]
        if len(share) > 1:
            total = sum(w for w in share.values())
            pos[f'eye{i}'] = sum(w / total * carried(b, at) for b, w in share.items()) - carried(lobe, at)
    return rot, pos, []


def clips(sk):
    import sys
    import the_unnamable_blows as blows
    import the_unnamable_clips as carried
    mod = sys.modules[__name__]
    return carried.clips(sk, mod) + blows.clips(sk, mod)
