"""
How the Great One's shells (great_ones_shells.py) are bound to its bones (great_ones.py), each by a rule of its own:

    the trunk     Tripo's own rig, carried onto the kit's bones, each finger on its three; the neck, the skull, the jaw below the line between
                  the lips, and the lobes of the ears by where they lie
    the legs      Tripo's rig of the barefoot dancer below the knee, the thigh over it
    the skirt     at the belt as the trunk under it goes, then on the garment's eight columns (drape.py), folding halfway
    the mantle    on the shoulders as they go, then on four columns of four bones; each lock on a chain of four, each end of the sash of three

    weights(names, points, faces)    (N, bones)
"""

from __future__ import annotations

import numpy as np
from scipy.spatial import cKDTree

import drape
import great_ones_body as made
import great_ones_cloth as cloth
import great_ones_hair as hair
import great_ones_hands as hands
import great_ones_mouth as mouth
import great_ones_shells as shells
import tripo
from hypnos_skin import _softened, spread

smooth = made.smooth

HINGE = (3.905, 0.055)  # the jaw's: height, ahead
FOLD = 0.5  # the skirt folds halfway from its columns' heads to the hem
TOP, HEM = 2.60, 0.40  # its columns, from under the belt
COLUMNS = 'ABCD'  # the mantle's, from its left side to its right
ACROSS = (0.86, 0.62, 0.38, 0.14)  # and where on it each hangs
DOWN = {'mantle': (0.10, 0.32, 0.54, 0.77, 1.0), 'sash': (0.05, 0.34, 0.66, 1.0), 'lock': (0.10, 0.27, 0.50, 0.75, 1.0)}  # where each chain's joints lie down it, and its end
_KEPT = {}


def chain(name):
    """The bones of a chain, from its root: a mantle's column (`mantleA`), a sash's end, a lock."""
    return [name + k for k in ('', '2', '3', '4')[:len(DOWN[kind(name)]) - 1]]


def kind(name):
    return next(k for k in DOWN if name.startswith(k))


CHAINS = [*('mantle' + c for c in COLUMNS), 'sashA', 'sashB', *hair.LOCKS]


def line(name):
    """A chain's joints and its end, on the sheet it carries."""
    k = kind(name)
    u = ACROSS[COLUMNS.index(name[-1])] if k == 'mantle' else 0.5
    v = np.array(DOWN[k])
    return shells.sheet('mantle' if k == 'mantle' else name).at(np.full(len(v), u), v)


def _tripo(names, P, body, key, ours):
    """The weights Tripo's rig gives a body, at points on it or near: each of its bones as `ours` or the kit's own of it."""
    if key not in _KEPT:
        _KEPT[key] = cKDTree(body.P)
    near = _KEPT[key].query(P, k=3)[1]
    kit = {**tripo.bone_map(), **hands.THEIRS}
    col = np.array([names.index(ours.get(kit[t], kit[t])) for t in body.names])
    w = np.zeros((len(P), len(names)))
    rows = np.repeat(np.arange(len(P)), near.shape[1] * body.SI.shape[1])
    np.add.at(w, (rows, col[body.SI[near]].reshape(-1)), body.SW[near].reshape(-1))
    return w / w.sum(1, keepdims=True)


def _give(w, names, bone, share):
    """`share` of every point's weight taken from all its bones and given to one."""
    w *= 1.0 - share[:, None]
    w[:, names.index(bone)] += share


def _trunk(names, P, faces):
    w = _softened(_tripo(names, P, made.gowned(), 'gown', {'neck': 'chest', 'head': 'chest'}), faces, 2)
    x, y, z = np.abs(P[:, 0]), P[:, 1], P[:, 2]
    off = np.hypot(P[:, 0], z - made._axis(y))  # (from the neck's own middle)
    neck = smooth(3.44, 3.61, y) * np.maximum(smooth(0.215, 0.105, off), smooth(3.56, 3.64, y))
    beyond = smooth(0.084, 0.112, off) * smooth(3.655, 3.70, y)  # (the jaw, the ears and the hair, out past the column)
    skull = np.maximum(smooth(3.735, 3.835, y), beyond)
    head = np.stack([neck, skull], 1)
    head = _softened(head, faces, 2)
    _give(w, names, 'neck', head[:, 0])
    _give(w, names, 'head', head[:, 1])
    jaw = _jaw(P, faces) * head[:, 1]
    _give(w, names, 'jaw', jaw)
    u = made.own(P)
    for s, m in (('L', 1.0), ('R', -1.0)):
        lobe = (u[:, 0] * m > 0.086) * smooth(-0.074, -0.062, u[:, 2]) * smooth(0.012, 0.0, u[:, 2]) * smooth(0.728, 0.690, u[:, 1]) * (u[:, 1] > 0.54)
        _give(w, names, 'lobe' + s, lobe)
    return w


def _jaw(P, faces):
    """How much of each point of the head the jaw carries: all below the line from its hinge past the mouth's corners, eased over the cheek;
    between the corners by which lip it is of."""
    x, y, z = np.abs(P[:, 0]), P[:, 1], P[:, 2]
    a = np.degrees(np.arctan2(y - HINGE[0], z - HINGE[1]))
    soft = smooth(-19.0, -43.0, a) * smooth(0.055, 0.115, z)
    ly, corner = mouth.LINE, mouth.CORNER
    known = ~((x < corner * 1.02) & (np.abs(y - ly) < 0.013) & (z > 0.17))
    low = smooth(0.35, 0.65, spread(faces, smooth(-0.007, 0.007, ly - y), known))  # (a point of the pocket: the lip it hangs from)
    arch = np.sqrt(np.clip(1.0 - (x / corner) ** 2, 0.0, 1.0))
    under, over = smooth(0.008, 0.055, ly - y), smooth(0.007, 0.040, y - ly)
    lower = 0.45 + 0.55 * arch
    lower += (1.0 - lower) * under
    upper = 0.45 * (1.0 - arch) * (1.0 - over)
    lips = smooth(1.45 * corner, corner, x) * smooth(0.15, 0.19, z)
    return soft + (upper + (lower - upper) * low - soft) * lips


def _leg(names, P, s):
    others = {b: 'shin' + s for b in names}
    others.update({b + s: b + s for b in ('shin', 'foot', 'toe')})
    w = _tripo(names, P, made.legs(), 'legs', others)
    w[:, names.index('thigh' + s)] = 0.0
    _give(w, names, 'thigh' + s, smooth(1.16, 1.46, P[:, 1]))
    return w


def _borne(names, P, arms):
    """How the body goes under cloth that lies on it: the gown's own weights there, its arms' share given to `arms`."""
    ours = {'neck': 'chest', 'head': 'chest'}
    for s in 'LR':
        ours.update({b + s: arms.replace('?', s) for b in ('arm', 'fore', 'hand', 'thigh', 'shin', 'foot', 'toe')})
        ours.update({b: arms.replace('?', s) for b in hands.THEIRS.values() if b.endswith(s)})
    return _tripo(names, P, made.gowned(), 'gown', ours)


def _skirt(names, P):
    u, v = shells.laid('skirt', P)
    a = 360.0 * u % 360.0
    w = _borne(names, P, 'hips')
    share = smooth(0.02, 0.17, v)
    w *= 1.0 - share[:, None]
    fold = TOP + (HEM - TOP) * FOLD
    low = smooth(fold + 0.14, fold - 0.14, P[:, 1])
    j, k = (a // 45.0).astype(int) % 8, (a % 45.0) / 45.0
    for c, by in ((j, 1.0 - k), ((j + 1) % 8, k)):
        for tail, part in (('', 1.0 - low), ('2', low)):
            idx = np.array([names.index(f'tail{n}{tail}') for n in drape.NAMES])[c]
            np.add.at(w, (np.arange(len(P)), idx), share * by * part)
    return w


def _down(w, names, name, v, by):
    """Points at `v` down a chain given to its bones, `by` how much of each is this chain's: each joint eased over its neighbours."""
    joints = DOWN[kind(name)]
    ease = 0.35 * (joints[-1] - joints[0]) / (len(joints) - 1)
    held = np.ones(len(v))
    for i, bone in enumerate(chain(name)):
        past = smooth(joints[i] - ease, joints[i] + ease, v)
        if i:
            w[:, names.index(chain(name)[i - 1])] += by * held * (1.0 - past)
            held = held * past
        else:
            held = past
    w[:, names.index(chain(name)[-1])] += by * held


def _mantle(names, P):
    u, v = shells.laid('mantle', P)
    first, ease = DOWN['mantle'][0], 0.35 * 0.225
    share = smooth(first - ease, first + ease, v)
    w = _borne(names, P, 'clav?') * (1.0 - share)[:, None]
    at = np.array(ACROSS)
    order = np.interp(u, at[::-1], np.arange(4)[::-1].astype(float))
    for i, c in enumerate(COLUMNS):
        _down(w, names, 'mantle' + c, v, np.clip(1.0 - np.abs(order - i), 0.0, 1.0))
    return w


def _strip(names, P, name):
    _, v = shells.laid(name, P)
    joints = DOWN[kind(name)]
    ease = 0.35 * (joints[-1] - joints[0]) / 3.0
    share = smooth(joints[0] - ease, joints[0] + ease, v)
    if name in hair.LOCKS:
        w = np.zeros((len(P), len(names)))
        w[:, names.index('head')] = 1.0 - share
    else:
        w = _borne(names, P, 'hips') * (1.0 - share)[:, None]
    _down(w, names, name, v, np.ones(len(P)))
    return w


def weights(names, points, faces=None):
    """Every point's share of every bone (N, bones), its rows summing to one."""
    P = np.asarray(points, float).reshape(-1, 3)
    of = shells.of(P, faces)
    out = np.zeros((len(P), len(names)))
    for i, name in enumerate(shells.PARTS):
        mine = np.nonzero(of == i)[0]
        if not len(mine):
            continue
        if name == 'trunk':
            part = None
            if faces is not None:
                back = np.full(len(P), -1)
                back[mine] = np.arange(len(mine))
                part = back[faces[(of[faces] == i).all(1)]]
            out[mine] = _trunk(names, P[mine], part)
        elif name.startswith('leg'):
            out[mine] = _leg(names, P[mine], name[-1])
        else:
            out[mine] = _skirt(names, P[mine]) if name == 'skirt' else _mantle(names, P[mine]) if name == 'mantle' else _strip(names, P[mine], name)
    return out / np.maximum(out.sum(1, keepdims=True), 1e-9)
