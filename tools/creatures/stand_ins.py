"""
What stands in for a body generated with Tripo AI that is not here (reclip.py): the skin of the model already shipped. A clip is keyed on
bones, so nothing of the skin is in it; but a module reads its body while it lays its bones and its anchors. What it reads there is given
it from the shipped skin's points, a few centimetres coarser; reclip.py then sets the bones exactly where the shipped model has them.
"""

from __future__ import annotations

import os

import numpy as np

TRUNK = {'hips': 'Hip', 'spine': 'Waist', 'chest': 'Spine01', 'neck': 'NeckTwist01', 'head': 'Head'}  # the trunk's bones as Tripo names them


def generated(meta, lod):
    """tripo.Body for a body that is not here: the shipped skin's points, each held by the bone of Tripo's that the bone it rides
    most answers to (its own, or the nearest above it that has one)."""
    import tripo
    real = tripo.Body.__init__
    theirs = {**{ours: t for t, ours in reversed(list(tripo.bone_map().items()))}, **TRUNK}
    names = sorted(tripo.bone_map())

    def answers(i):
        while i >= 0:
            b = meta['bones'][i]
            if b['name'] in theirs:
                return names.index(theirs[b['name']])
            i = b['parent']
        return names.index('Hip')
    held = np.array([answers(i) for i in range(len(meta['bones']))])[_most(lod)]

    def made(self, creature, height):
        if os.path.exists(os.path.join(tripo.HERE, 'build', creature, 'body.npz')):
            return real(self, creature, height)
        self.k, self.P, self.T = 1.0, np.array(lod['pos'], float), np.array(lod['tris'], int)
        self.UV, self.tex = np.zeros((len(self.T), 3, 2)), np.zeros((4, 4, 3), np.uint8)
        self.names = list(names)
        self.head, self.tail = np.zeros((len(names), 3)), np.zeros((len(names), 3))
        self.SI = np.repeat(held[:, None], 4, 1)
        self.SW = np.tile([1.0, 0.0, 0.0, 0.0], (len(self.P), 1))
        self._tree = self._tris = None
    tripo.Body.__init__ = made


def _most(lod):
    """The bone each point rides most."""
    return np.asarray(lod['bi'])[np.arange(len(lod['bi'])), np.asarray(lod['bw']).argmax(1)]


def _strewn(lod, faces, apart):
    """Points strewn over some of the skin's faces no further than about `apart` from each other, and the way out at each."""
    tri = np.asarray(lod['pos'], float)[np.asarray(lod['tris'], int)[faces]]
    out = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0])
    long = np.linalg.norm(tri - np.roll(tri, 1, 1), axis=2).max(1)
    points, ways = [], []
    for n in np.unique(np.ceil(long / apart).astype(int)):
        on = np.ceil(long / apart).astype(int) == n
        for i in range(n + 1):
            for j in range(n + 1 - i):
                a, b = i / max(n, 1), j / max(n, 1)
                points.append(tri[on, 0] * (1 - a - b) + tri[on, 1] * a + tri[on, 2] * b)
                ways.append(out[on])
    way = np.concatenate(ways)
    return np.concatenate(points), way / np.maximum(np.linalg.norm(way, axis=1, keepdims=True), 1e-12)


def _of(meta, lod, *names):
    """The faces of some of a model's parts."""
    want = [i for i, p in enumerate(meta['parts']) if p['name'] in names]
    return np.isin(np.asarray(lod['part'])[np.asarray(lod['tris'], int)[:, 0]], want)


def _bone(meta, name):
    return np.asarray(next(b['at'] for b in meta['bones'] if b['name'] == name), float)


def bokrug(meta, lod):
    """The hide the weed is laid over, and the joined body."""
    import bokrug_body
    others = [i for i, p in enumerate(meta['parts']) if p['name'] in ('fin', 'weed')]
    hide = ~np.isin(np.asarray(lod['part'])[np.asarray(lod['tris'], int)[:, 0]], others)
    bokrug_body._KEPT['dense'] = (_strewn(lod, hide, 0.05)[0], np.zeros((0, 3), int))
    bokrug_body._KEPT['joined'] = (np.array(lod['pos'], float), np.array(lod['tris'], int), np.array(lod['part'], int))


def shoggoth_boss(meta, lod):
    """The mound its eyes, its mouths and its pseudopods' roots are snapped to, and the place of its maw."""
    import shoggoth_kit
    points, ways = _strewn(lod, _of(meta, lod, 'mass', 'maw'), 0.05)
    base, throat = _bone(meta, 'mawBase'), _bone(meta, 'mawThroat')

    def closed(creature, height, **_):
        maw = np.array([base[0], base[1], throat[2] + 0.095 * height])
        return points, np.zeros((0, 3), int), ways, (1.0, 1.0), maw
    shoggoth_kit.closed_tripo = closed
    pods, eyes = shoggoth_kit.snap_pod_specs, shoggoth_kit.snap_eye_specs

    def pods_there(mound, way, raw, height):
        out = pods(mound, way, raw, height)
        for sp in out:
            j = np.array(sp['joints'], float)
            there = np.array([_bone(meta, b) for b in sp['bones']])
            near = np.linalg.norm(points - there[0], axis=1) < 0.25
            if near.any():
                sp['normal'] = ways[near].mean(0) / np.linalg.norm(ways[near].mean(0))
            sp['joints'] = np.concatenate([there, there[-1:] + j[-1:] - j[-2:-1]])
            sp['surface'] = there[0] - 0.008 * height * sp['normal']
        return out

    def eyes_there(*a, **k):
        out = eyes(*a, **k)
        for sp in out:
            by = _bone(meta, sp['name']) - sp['joint']
            for part in ('joint', 'tail', 'surface'):
                sp[part] = np.asarray(sp[part], float) + by
        return out
    shoggoth_kit.snap_pod_specs, shoggoth_kit.snap_eye_specs = pods_there, eyes_there


def flying_polyp_boss(meta, lod):
    """The mass its tentacles come out of."""
    from scipy.spatial import cKDTree

    import flying_polyp_boss_body as bd
    points = _strewn(lod, _of(meta, lod, 'mass'), 0.03)[0]
    tree = cKDTree(points)

    def nearest(p, reach=None):
        d, i = tree.query(p)
        return d, points[i]
    bd.nearest = nearest


def hastur(meta, lod):
    """How far out the mantle's folds stand about him, whence his strips hang (hastur_robe.round_, of the shipped mantle)."""
    import hastur_robe
    import hastur_rig
    points = _strewn(lod, _of(meta, lod, 'mantle', 'hem'), 0.05)[0]
    hastur_robe.sheet = lambda: (points, None)
    crest = hastur_robe.round_()
    hastur_rig._crest = lambda: crest


def curwen_pit_thing(meta, lod):
    """Its limbs' skin, which is kept out of its well's bricks (curwen_pit_thing_well.over_lip): the shipped skin's points, each bone's own."""
    import curwen_pit_thing_well as well
    held, much = _most(lod), np.asarray(lod['bw'], float).max(1)
    much = much / max(float(much.max()), 1e-9)
    points = np.asarray(lod['pos'], float)
    out = {}
    for i, b in enumerate(meta['bones']):
        own = points[(held == i) & (much > 0.5)]
        if b['name'].startswith(('long', 'hand')) and len(own):
            out[b['name']] = own[np.linspace(0, len(own) - 1, min(len(own), 90)).astype(int)] - np.asarray(b['at'], float)
    well._skins = lambda sk: out


KNOWN = {f.__name__: f for f in (bokrug, shoggoth_boss, flying_polyp_boss, hastur, curwen_pit_thing)}


def lay(name, meta, lod):
    """The stand-ins for a creature, laid before its module is read."""
    generated(meta, lod)
    if name in KNOWN:
        KNOWN[name](meta, lod)
