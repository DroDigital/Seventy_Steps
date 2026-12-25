"""
Poses for the bhole's clips (docs/creature_models/dhole.md, Phase 16b): a pose written as the ways its line points (`pose`), one found
from where a part of the length has to be (`reach`: the least bend from a pose given that brings it there, nowhere folded tighter than so
thick a body can), and a pose keyed so that it runs up the length from its foot to its end (`flow`), never all at once.
"""

from __future__ import annotations

import hashlib
import json
import os

import numpy as np
from scipy.optimize import least_squares

import dhole_rig as rig

FOUND = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'build', 'dhole', 'reach.json')  # (what has been found
# once is not looked for again: half a second a pose)

QUICK = 0.55  # how deep the swelling runs in it as it is carried
PURSED = 0.2  # and how far its mouth is drawn in
TIGHT = 1.22  # the tightest the middle line is bent, turns of a radian a metre (0.82 m round)


def rest():
    """Every channel its clips key, as it is carried."""
    out = rig.channels()
    out.update({f'morph_wave{k}': np.zeros(1) for k in range(4)})
    out.update({f'morph_lump{i}': np.zeros(1) for i in range(6)})
    out.update({f'morph_lobe{i}': np.zeros(1) for i in range(3)})
    out.update(morph_wave0=np.array([QUICK]), morph_gape=np.zeros(1), morph_purse=np.array([PURSED]))
    return out


def pose(of=None, t=None, by=None, w=None, lumps=None, lobes=None, **more):
    """`of` (the carried pose) with the length's ways set (`t`: six (left, ahead) degrees, None to leave one) or moved (`by`), the coil's
    places turned and lifted (`w`: {place: (degrees, degrees)}), its lumps ({place: weight}), its lobes (three weights); the rest by name:
    base, nuzzle, coil, sink, plunge, under, gape, purse, slump."""
    out = {k: np.array(v, float) for k, v in (of or rest()).items()}
    for k, v in enumerate(t or ()):
        if v is not None:
            out[f't{k}'] = np.array(v, float)
    for k, v in enumerate(by or ()):
        if v is not None:
            out[f't{k}'] = out[f't{k}'] + np.array(v, float)
    for k, v in (w or {}).items():
        out[f'w{k}'] = np.array(v, float)
    for i, v in (lumps or {}).items():
        out[f'morph_lump{i}'] = np.array([float(v)])
    for i, v in enumerate(lobes or ()):
        out[f'morph_lobe{i}'] = np.array([float(v)])
    for name, v in more.items():
        key = 'morph_' + name if name in ('gape', 'purse', 'slump') else name
        out[key] = np.atleast_1d(np.array(v, float))
    return out


def along(up, metres):
    """The place on the length's middle line so many metres up from the parting."""
    at = np.concatenate([[0.0], np.cumsum(rig.L_UP)])
    return np.array([np.interp(metres, at, up[:, k]) for k in range(3)])


def bends(up, down):
    """How tight each bend of the line is, from the coil's fourth bone to the mouth: radians a metre."""
    ways = np.concatenate([(-np.diff(down, axis=0) / rig.L_DOWN[:, None])[3::-1], np.diff(up, axis=0) / rig.L_UP[:, None]])
    long = np.concatenate([rig.L_DOWN[3::-1], rig.L_UP])
    turn = np.arccos(np.clip(np.einsum('ij,ij->i', ways[1:], ways[:-1]), -1.0, 1.0))
    return turn / (0.5 * (long[1:] + long[:-1])), ways


def _known(asked, find):
    """What `find` gave for this question before, or gives now."""
    mark = hashlib.sha1(json.dumps([asked, TIGHT, rig.J_UP[0].round(4).tolist(), rig.AZ_REST.round(2).tolist()], default=float).encode()).hexdigest()[:16]
    known = json.load(open(FOUND)) if os.path.exists(FOUND) else {}
    if mark not in known:
        known[mark] = np.asarray(find(), float).tolist()
        with open(f'{FOUND}.{os.getpid()}', 'w') as out:
            json.dump(known, out)
        os.replace(f'{FOUND}.{os.getpid()}', FOUND)
    return np.array(known[mark])


def _plain(ch):
    return {k: np.round(v, 5).tolist() for k, v in ch.items() if not k.startswith(('morph_lobe', 'morph_gape', 'morph_purse'))}


def held(p, still=6, slides=0.35):
    """The pose with the coil let lie though the foot of the length has moved: the bend is taken up between the foot and the coil's joint
    `still`, and what is beyond it slides by a share of the way only."""
    p = {k: np.array(v, float) for k, v in p.items()}
    lay = rig.shape({**p, 'base': np.zeros(3)})[1][still:, [0, 2]] + slides * p['base'][[0, 2]]

    def turned(x):
        return {**p, **{f'w{k}': p[f'w{k}'] + [20.0 * x[k], 0.0] for k in range(4)}}

    def miss(x):
        up, down, _ = rig.shape(turned(x))
        return np.concatenate([4.0 * (down[still:, [0, 2]] - lay).ravel(), 0.35 * x, 2.0 * np.maximum(bends(up, down)[0] - 1.6, 0.0)])
    return turned(_known(['held', _plain(p), still, slides], lambda: least_squares(miss, np.zeros(4), max_nfev=40).x))


def reach(of, wants, aim=None, foot=0.0, near=0.25, still=6, slides=0.35):
    """The pose `of` bent so that the middle line passes where it is wanted: `wants` [(metres up the length, (x, y, z), weight)], `aim`
    ((left, ahead), weight) the way the end points, `foot` how freely the length's foot moves (metres at no more cost than a bend of
    twenty degrees; 0 none: the coil beyond its joint `still` lies on where it lay), `near` how much it is held to `of`."""
    start = {k: np.array(v, float) for k, v in of.items()}

    def made(x):
        ch = dict(start)
        for k in range(rig.PLACES):
            ch[f't{k}'] = start[f't{k}'] + 20.0 * x[2 * k:2 * k + 2]
        ch['base'] = start['base'] + foot * x[12:15]
        return ch

    def miss(x):
        ch = made(x)
        up, down, _ = rig.shape(ch)
        tight, ways = bends(up, down)
        out = [near * x, 5.0 * np.maximum(tight - TIGHT, 0.0), 0.35 * np.diff(tight)]
        for metres, place, weight in wants:
            out.append(weight * 12.0 * (along(up, metres) - np.asarray(place, float)))
        if aim is not None:
            out.append(aim[1] * 2.5 * (ways[-2:].mean(0) - rig.made.direction(np.array(aim[0], float))))
        return np.concatenate([np.ravel(v) for v in out])

    found = made(_known(['reach', _plain(start), wants, aim, foot, near], lambda: least_squares(miss, np.zeros(15), max_nfev=60, xtol=1e-5, ftol=1e-6).x))
    return held(found, still, slides) if foot and still else found


def flow(clip, frame, keys, ease='smooth', lag=0.0, most=None, only=None):
    """`keys` keyed at `frame`, each place up the length `lag` frames later than the one under it (the mouth with the last; none later
    than `most`), and each place out along the coil half as late."""
    for name, value in keys.items():
        if only is not None and not name.startswith(only):
            continue
        late = 0.0
        if name[0] == 't' and name[1:].isdigit():
            late = lag * int(name[1:])
        elif name[0] == 'w' and name[1:].isdigit():
            late = 0.5 * lag * int(name[1:])
        elif name == 'nuzzle' or name.startswith(('morph_gape', 'morph_purse', 'morph_lobe')):
            late = lag * (rig.PLACES - 1)
        at = frame + late
        clip.key(at if most is None else min(at, most), ease=ease, **{name: value})
    return clip


def swell(clip, beats, deep=QUICK, runs=None):
    """The swelling and pinching run along the whole of it, toward the mouth, `beats` times over the clip; `deep` how deep, a number or a
    function of the frame (the carried pose's at both ends); `runs` the share of its way it has run by a share of the clip."""
    def run(f, ch):
        u = f / clip.frames
        at = 2.0 * np.pi * beats * (runs(u) if runs else u)
        d = deep(f) if callable(deep) else deep
        for k in range(4):
            ch[f'morph_wave{k}'] = np.array([d * max(0.0, float(np.cos(at - k * np.pi / 2)))])
    clip.layer(run)
    return clip


def lump_at(ch, place, big):
    """A lump `big` at `place` up the length (0 its foot .. 5 behind the mouth), set over whatever is keyed."""
    for i in range(6):
        d = abs(place - i)
        if d < 1.0:
            ch.add(f'morph_lump{i}', [big * 0.5 * (1.0 + np.cos(np.pi * d))])


def hump(f, start, top, end):
    """0 before `start`, up to 1 at `top`, 0 again after `end`, eased."""
    if f <= start or f >= end:
        return 0.0
    u = (f - start) / (top - start) if f < top else (end - f) / (end - top)
    return u * u * (3 - 2 * u)
