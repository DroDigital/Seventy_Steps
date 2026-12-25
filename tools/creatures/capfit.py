"""
Where a creature's capsules come from (2026-12-11): the parts' capsules build.py writes in the model (`capsules`, what is struck and what
strikes), and a capsule for each bone that has none of them (a chain's bones mostly: a tail, ropes, locks made as pieces by hand, with no
clay of their own), fitted to the skin the bone carries or, with no skin at hand, to the module's word for it. capcheck.py and
chainapart.py read them.

A creature whose clay cannot be made here (a Tripo body not downloaded) is read from its last build's meta (build/<id>/meta.json) or its
shipped model; its skin from build/<id>/mesh.npz or the shipped model's first level of detail (s7m.lod).
"""

from __future__ import annotations

import json
import os

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
MODELS = os.path.join(os.path.dirname(os.path.dirname(HERE)), 'public', 'creatures', 'models')
FIT = 70  # the percentile of a bone's skin's distance from its line that is its radius (tripo.clay fits the parts' capsules so)
FEW = 8  # a bone carrying fewer points of the skin than this is not fitted
LENGTH_SHARE = 0.15  # with nothing else to go by, a chain bone's radius is this share of its length, no less than MIN_RADIUS
MIN_RADIUS = 0.01


def capsules(mod, sk, clay):
    """A capsule about each bone's clay (Phase 2 reads them: what is struck, what strikes): bone, two ends, a radius."""
    out = {}
    for p in clay.prims:
        if p.cut:
            continue
        a = p.a
        b = p.b if p.b is not None else p.a
        r = max(p.ra, p.rb) if p.kind == 'cone' else float(np.sort(p.r)[1])
        cur = out.get(p.bone)
        length = float(np.linalg.norm(b - a))
        if cur is None or length + r > cur[0]:
            out[p.bone] = (length + r, [round(float(v), 4) for v in (*a, *b, r)])
    return {bone: v[1] for bone, v in out.items()}


def _shipped(mod):
    path = os.path.join(MODELS, f'{mod.ID}.s7m')
    if not os.path.exists(path):
        return None, None
    import s7m
    return s7m.unpack(open(path, 'rb').read())


def hurt(mod, sk, work=None):
    """The parts' capsules {bone: [ax, ay, az, bx, by, bz, r]} and where they were read: the clay, the last build's meta, the shipped model."""
    try:
        return capsules(mod, sk, mod.clay()), 'clay'
    except (SystemExit, Exception):  # (a Tripo body not here: its clay is fitted to it)
        pass
    meta, where = None, None
    if work and os.path.exists(os.path.join(work, 'meta.json')):
        meta, where = json.load(open(os.path.join(work, 'meta.json'))), 'the last build'
    else:
        meta, _ = _shipped(mod)
        where = 'the shipped model'
    if not meta:
        raise SystemExit(f'{mod.ID}: no clay, no build and no shipped model to read its capsules from')
    names = [b['name'] for b in meta['bones']]
    return {names[c[0]]: list(c[1:]) for p in meta['parts'] for c in p['capsules']}, where


def skin(mod, work=None):
    """The first level of detail to fit bones to: the last build's, or the shipped model's, or None."""
    if work and os.path.exists(os.path.join(work, 'mesh.npz')):
        d = np.load(os.path.join(work, 'mesh.npz'))
        return {k: d[f'{k}0'] for k in ('pos', 'bi', 'bw', 'part', 'tris')}
    meta, blob = _shipped(mod)
    if meta is None:
        return None
    import s7m
    return s7m.lod(meta, blob, 0)


def segment(sk, i):
    """A bone's line at rest: its joint to where it points (its tail, or its first child's joint), or None if it has no length."""
    kids = sk.children(i)
    tip = sk.tail.get(sk.names[i], sk.head[kids[0]] if kids else None)
    if tip is None or np.linalg.norm(tip - sk.head[i]) < 1e-6:
        return None
    return np.asarray(sk.head[i], float), np.asarray(tip, float)


def told(mod, name):
    """The radius a creature's module gives a bone of its chains (`CHAIN_RADIUS`: metres, or {bone: metres}), or None."""
    r = getattr(mod, 'CHAIN_RADIUS', None)
    if isinstance(r, dict):
        return r.get(name)
    return r


def fitted(sk, lod, i, a, b):
    """The radius of the skin bone `i` carries most of, about its line a-b (None if it carries too little)."""
    if lod is None:
        return None
    heavy = np.asarray(lod['bi'])[np.arange(len(lod['bi'])), np.asarray(lod['bw']).argmax(1)]
    pts = np.asarray(lod['pos'], float)[heavy == i]
    if len(pts) < FEW:
        return None
    d = (b - a) / np.linalg.norm(b - a)
    t = np.clip((pts - a) @ d, 0.0, np.linalg.norm(b - a))
    return float(np.percentile(np.linalg.norm(pts - (a + t[:, None] * d), axis=1), FIT))


def chain_bones(mod):
    """The bones of a creature's chains: those that never rest (`CHAINS`) and those it pushes apart (`CHAIN_APART`, chainapart.py)."""
    runs = [c['bones'] for c in getattr(mod, 'CHAINS', [])]
    apart = getattr(mod, 'CHAIN_APART', None)
    if isinstance(apart, (list, tuple)):
        runs += [list(r) for r in apart]
    return {b for r in runs for b in r}


def gather(mod, sk, caps, lod=None):
    """Every bone's capsule (bone index, a, b, r) with where it came from: the parts' capsules `caps` as they are, then each other
    bone with a length its module's `CHAIN_RADIUS` or the skin it carries (`lod`), and, with no skin at hand, a chain's bone a share of
    its length (a bone with no skin and in no chain, the root, has none)."""
    out, said = [], {'parts': 0, 'told': 0, 'skin': 0, 'length': 0}
    for name, c in caps.items():
        if name in sk.names:
            out.append((sk.index(name), np.asarray(c[:3], float), np.asarray(c[3:6], float), float(c[6])))
            said['parts'] += 1
    have, chained = {o[0] for o in out}, chain_bones(mod)
    for i, name in enumerate(sk.names):
        line = None if i in have else segment(sk, i)
        if line is None:
            continue
        a, b = line
        r, why = told(mod, name), 'told'
        if r is None:
            r, why = fitted(sk, lod, i, a, b), 'skin'
        if r is None and (name not in chained or lod is not None):  # (with the skin known, a bone that carries none has no capsule)
            continue
        if r is None:
            r, why = max(MIN_RADIUS, LENGTH_SHARE * float(np.linalg.norm(b - a))), 'length'
        out.append((i, a, b, float(r)))
        said[why] += 1
    out.sort(key=lambda o: o[0])
    return out, said
