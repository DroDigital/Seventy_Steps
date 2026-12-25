"""
Hypnos's hands (docs/creature_models/hypnos.md): with his face the only pale things about him, and never still in the first half of the
fight, the fingers drifting one after another. Tripo made them slender and good, but the fingers all but touch, one mitten with grooves
at the scale the coat is drawn at, and their tips run into the skirt. So the left hand is drawn again on a grid of its own from the pale
part of Tripo's body alone, the fingers cut apart down to their web, their tips closed, and a wrist run up from it into the sleeve; the
right is the left's mirror. Each is a shell of its own, set in its cuff as the neck is in the collar.

    drawn()             the left hand: points, quads
    field(g)            how far each point is from the left hand and its wrist (negative within): what the sleeve is hollowed by
    body()              the pale part of Tripo's body, for its colour
    FINGERS             the bones of each finger, on the left; `line(finger)` its joints and its tip
    weights(P)          each point's share of the left hand's bones: {bone: (N,)}
"""

from __future__ import annotations

import hashlib
import os

import numpy as np

import tripo
import tripo_field

HERE = os.path.dirname(os.path.abspath(__file__))
BUILD = os.path.join(os.path.dirname(HERE), 'build', 'hypnos')

SCALE = 2.0  # hypnos_body.COAT
SHIFT = -0.004  # and its body's own shift across
VOXEL = 0.0014
BOX = ((0.158, 0.77, -0.045), (0.29, 1.03, 0.128))
SLIT = 0.0011  # half the gap cut between two fingers
WEB = 0.42  # how far along its first bone each finger is free of the next
JOINTS = {  # the left hand's own joints, metres (Tripo's rig)
    'th': ((0.2047, 0.9599, 0.0421), (0.1958, 0.9277, 0.0690), (0.1869, 0.8920, 0.0886)),
    'in': ((0.2298, 0.8687, 0.0922), (0.2208, 0.8330, 0.0976), (0.2029, 0.8115, 0.0940)),
    'mi': ((0.2405, 0.8634, 0.0690), (0.2244, 0.8258, 0.0725), (0.2047, 0.8044, 0.0618)),
    'ri': ((0.2423, 0.8634, 0.0439), (0.2316, 0.8258, 0.0475), (0.2119, 0.8079, 0.0421)),
    'pi': ((0.2405, 0.8580, 0.0243), (0.2316, 0.8294, 0.0278), (0.2155, 0.8151, 0.0278)),
}
LAST = {'th': 0.038, 'in': 0.0275, 'mi': 0.0285, 'ri': 0.0265, 'pi': 0.022}  # each finger's last bone, to its tip
THICK = {'th': 0.0088, 'in': 0.0072, 'mi': 0.0074, 'ri': 0.0072, 'pi': 0.0064}  # its half thickness at the tip
WRIST = ((0.2335, 0.946, 0.0275), (0.2345, 1.012, -0.003))  # the wrist's axis, from the heel of the hand up into the sleeve
STEM = (0.0265, 0.0355)  # its half thickness, through the hand and across it


def smooth(lo, hi, v):
    t = np.clip((np.asarray(v, float) - lo) / (hi - lo), 0.0, 1.0)
    return t * t * (3 - 2 * t)


_KEPT = {}


def body():
    """Tripo's body with the left hand's pale skin alone (the tips' undersides, that run into the skirt, are the skirt's black on it)."""
    if 'body' not in _KEPT:
        b = tripo.Body('hypnos', SCALE)
        b.P = b.P + [SHIFT, 0.0, 0.0]
        c = b.P[b.T].mean(1)
        near = np.nonzero(np.all((c > np.array(BOX[0]) - 0.01) & (c < np.array(BOX[1]) + 0.01), axis=1))[0]
        c = c[near]
        lum = b.colour(c) @ np.array([0.2126, 0.7152, 0.0722])
        pale = (lum > 0.2) & (c[:, 1] < 0.957 + 0.25 * (c[:, 2] - 0.03).clip(-0.1, 0.02))
        pale &= (c[:, 1] < 0.93) | (_stem_side(c) < 0.012)  # (not the light along the cuff's rim)
        pale &= (c[:, 1] > 0.86) | (np.min([_along(c, k)[1] for k in JOINTS], axis=0) < 0.02)
        b.T, b.UV = b.T[near[pale]], np.asarray(b.UV).reshape(-1, 3, 2)[near[pale]]
        b._tree = b._tris = None
        _KEPT['body'] = b
    return _KEPT['body']


def _skin():
    """The left hand's skin: its triangles' middles and their normals."""
    if 'skin' not in _KEPT:
        b = body()
        tri = b.P[b.T]
        n = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0])
        area = np.linalg.norm(n, axis=1)
        ok = area > 1e-14
        _KEPT['skin'] = (tri[ok].mean(1), n[ok] / area[ok][:, None])
    return _KEPT['skin']


def line(finger):
    """A finger's joints and its tip, on the left hand."""
    js = [np.array(j) for j in JOINTS[finger]]
    d = js[2] - js[1]
    return [*js, js[2] + d / np.linalg.norm(d) * LAST[finger]]


def _along(q, finger):
    """Where each point lies along a finger: (how far from its first joint, in bones: 0 to 3; how far from the finger's middle line)."""
    js = line(finger)
    best, at = np.full(len(q), np.inf), np.zeros(len(q))
    for i in range(3):
        a, d = js[i], js[i + 1] - js[i]
        t = np.clip((q - a) @ d / (d @ d), 0.0, 1.0)
        far = np.linalg.norm(q - a - t[:, None] * d, axis=1)
        nearer = far < best
        best[nearer], at[nearer] = far[nearer], i + t[nearer]
    return at, best


def _tip(g, finger, r):
    """The distance to a finger's end, a rounded rod `r` thick from its second joint to its tip."""
    js = line(finger)
    d = js[3] - js[2]
    js[3] = js[3] - d / np.linalg.norm(d) * r  # (the round end reaches the tip)
    out = np.full(len(g), np.inf)
    for i in (1, 2):
        a, d = js[i], js[i + 1] - js[i]
        t = np.clip((g - a) @ d / (d @ d), 0.0, 1.0)
        out = np.minimum(out, np.linalg.norm(g - a - t[:, None] * d, axis=1) - r)
    return out


def _stem_side(g):
    """How far outside the wrist's flattened column each point is, the column taken as endless both ways."""
    a, b = (np.array(v) for v in WRIST)
    d = b - a
    q = g - a - ((g - a) @ d / (d @ d))[:, None] * d
    return (np.hypot(q[:, 0] / STEM[0], q[:, 2] / STEM[1]) - 1.0) * STEM[0]


def _stem(g):
    """The distance to the wrist, from the heel of the hand up into the sleeve."""
    a, b = (np.array(v) for v in WRIST)
    d = (b - a) / np.linalg.norm(b - a)
    return np.maximum(_stem_side(g), np.maximum((a - g) @ d, (g - b) @ d))


def field(g):
    """The distance to the left hand and its wrist (negative within), the fingers cut apart."""
    c, n = _skin()
    f = tripo_field.signed(c, n, g, far=0.02)
    low = smooth(0.846, 0.826, g[:, 1])  # past the middle joints: only what is about a finger is his; its end closed by a rod
    about = np.min([_tip(g, k, THICK[k] + 0.0035) for k in JOINTS], axis=0)
    f = np.maximum(f, about - 0.3 * (1.0 - low))
    rods = np.min([_tip(g, k, THICK[k]) for k in JOINTS], axis=0)
    h = np.clip(0.5 + 0.5 * (rods - f) / 0.004, 0.0, 1.0)
    f = rods + (f - rods) * h - 0.004 * h * (1.0 - h)
    s = _stem(g)
    f = np.maximum(f, _stem_side(g) - 0.03 * smooth(0.952, 0.918, g[:, 1]))  # (under the cuff Tripo's skin ends: the wrist is the stem's)
    h = np.clip(0.5 + 0.5 * (s - f) / 0.008, 0.0, 1.0)
    f = s + (f - s) * h - 0.008 * h * (1.0 - h)
    four = [_along(g, k) for k in ('in', 'mi', 'ri', 'pi')]
    far = np.stack([v[1] for v in four])
    at = np.stack([v[0] for v in four])
    order = np.argsort(far, axis=0)
    first, second = np.take_along_axis(far, order[:1], 0)[0], np.take_along_axis(far, order[1:2], 0)[0]
    out = np.minimum(np.take_along_axis(at, order[:1], 0)[0], np.take_along_axis(at, order[1:2], 0)[0])
    free = smooth(WEB - 0.08, WEB + 0.08, out)
    slit = SLIT * free - (second - first) / 2.0  # (positive within the gap)
    return np.where(free > 0.01, np.maximum(f, slit), f)


def drawn():
    """The left hand's surface: points, quads."""
    import sdf
    from scipy import ndimage
    key = hashlib.sha1(repr((VOXEL, BOX, SLIT, WEB, JOINTS, WRIST, STEM, LAST, THICK, 9)).encode()).hexdigest()[:12]
    path = os.path.join(BUILD, f'drawn_hand_{key}.npz')
    if os.path.exists(path):
        d = np.load(path)
        return d['P'], d['Q']
    lo, hi = (np.array(v) for v in BOX)
    n = tuple(np.ceil((hi - lo) / VOXEL).astype(int) + 1)
    g = tripo_field.grid(lo, n, VOXEL)
    values = np.empty(len(g), np.float32)
    for i in range(0, len(g), 400000):
        values[i:i + 400000] = field(g[i:i + 400000])
    values = ndimage.gaussian_filter(values.reshape(n), 0.7)
    pts, quads = tripo_field.largest(*sdf.surface_nets(values, lo, VOXEL))
    np.savez(path, P=pts, Q=quads)
    return pts, quads


FINGERS = {k: [f'{k}{i}' for i in (1, 2, 3)] for k in JOINTS}  # the bones of each, its side's letter after them (inL1 is written in1L)


def weights(P):
    """Each point of the left hand: its share of the hand's bones, {'hand', 'fore', 'th1' … 'pi3'}: each finger's by where it lies along it."""
    P = np.asarray(P, float)
    out = {k: np.zeros(len(P)) for k in ('hand', 'fore', *(b for v in FINGERS.values() for b in v))}
    along = {k: _along(P, k) for k in JOINTS}
    nearest = np.array(list(JOINTS))[np.argmin([along[k][1] for k in JOINTS], axis=0)]
    for k in JOINTS:
        at, far = along[k]
        mine = nearest == k
        begin = 0.0 if k == 'th' else 0.12
        free = smooth(begin, begin + (0.55 if k == 'th' else 0.4), at) * mine
        second = smooth(0.8, 1.2, at)
        third = smooth(1.8, 2.2, at)
        out[f'{k}1'] += free * (1.0 - second)
        out[f'{k}2'] += free * second * (1.0 - third)
        out[f'{k}3'] += free * third
        out['hand'] += mine * (1.0 - free)
    a, b = (np.array(v) for v in WRIST)
    d = b - a
    up = smooth(0.1, 0.62, (P - a) @ d / (d @ d))
    for k in out:
        if k != 'fore':
            out[k] *= 1.0 - up
    out['fore'] = up
    return out
