"""
How Ghatanothoa is posed (ghatanothoa.py's solver): one frame's channels to each bone's turn and offset, and the channels of the poses it
is carried in, one a phase of its fight. The heap's masses stand one on another; its lobes are pushed out of its flanks; its eyes are held
on what they look at, their bars level, within their lids; its trunk is laid in a shape (ghatanothoa_trunk.py) from where the face has come
to; and every tentacle is hung from the heap and laid to its own point as one curve of its length (hose.py), which it can be drawn out
past, or goes down through the floor there. Then the seventeen are kept out of one another and off the heap (hose_apart.py), the trunk
lying over what it is let down upon. Its left is +x, it faces +z; metres and degrees.
"""

from __future__ import annotations

from functools import partial
from typing import NamedTuple

import numpy as np

import ghatanothoa_body as made_by
import ghatanothoa_flesh as flesh
import ghatanothoa_limbs as parts
import ghatanothoa_pieces as pieces
import ghatanothoa_source as source
import ghatanothoa_trunk as trunk
import hose
import hose_apart
import one_skin
from keykit import Channels
from rig import IDENT, cross, euler, qinv, qmul, qnorm, qrot, quat, slerp

UPON = {'body': 'root', 'mass0': 'body', 'mass1': 'mass0', 'mass2': 'mass1', 'crown': 'mass2', 'face': 'mass1'}  # what each part of the heap rides on
LOBES = [f'swell{s}{k}' for s in 'LR' for k in made_by.SWELLS]
TRUNK = parts.bones(parts.TRUNK)
EYES = pieces.EYES


# --- as it is carried ---

STAND = (5.95, 0.36, (0.02, 1.16))  # a tentacle on the ground: metres out it comes to it, the share of its length used by then, its curl beyond (radians a metre there and at its tip)
BACK = 30.0  # degrees it lies back from its own bearing there, against its curl: it goes out in an S, in its own place between the two beside it
TAILS = (-0.10, -0.34)  # and the curl of the two last, which only trail
SUNK = (6.45, 0.47, 0.32)  # an arm gone down through the floor: metres out it goes in, the share of its length still above it, and how far outward it goes on below (of its going down)
LIDS, LOWS, GAZE = (0.22, 0.30, 0.22), (0.10, 0.15, 0.10), (-13.0, 0.0)  # its lids heavy, its eyes on the ground before it
HELD = (1.0, 0.35)  # how far the trunk goes with the face's turning: coiled against it, and reared

# What hangs of a tentacle between the heap and where it bears, beside straight: as the heap goes from it more of it is drawn up off the ground
# (`PEELED` of it at most); as the heap comes over it more is let down, and its end is pushed out along the stones: a hose does not fold.
SLACK, LOOSE, PEELED = 1.09, 1.22, 0.94
AHEAD, EASED = 0.70, 0.45  # and the point it bears on is never less than this far (metres) out from its root, and how softly it is pushed there
ARCHED = 2.4  # and of an arm gone down through the floor, which is hauled up out of it in a loop as high as it likes (`_loose`)
DEEP = 6.0  # metres under the floor such an arm may go (`_sink`)


def standing(name):
    """The channels of a tentacle as it is carried: down the flank to the floor, its end curled in its own place round the heap."""
    b, s = parts.bearing(name), parts.side(name)
    out, at, curl = STAND
    k = 1.0 + 0.10 * np.sin(2.9 * parts.number(name) + (0.0 if s > 0 else 1.7))
    turn = b - s * BACK
    if parts.number(name) == 7:
        curl, turn = TAILS, b
    return dict(p=parts.polar(b, out * (0.985 + 0.03 * k), float(parts.girth(name, at))), to=parts.polar(turn, 1.0),
                bow=hose.unit(parts.polar(b, 0.72, 0.70)), at=at, curl=(curl[0] * k, curl[1] * k), up=hose.UP * s, lie=1.0, roll=0.0, loose=LOOSE, sink=0.0)


def sunk(name):
    """And of one of the four in front once they have gone down through the floor: arched up out of the heap and in."""
    b, s = parts.bearing(name), parts.side(name)
    out, at, lean = SUNK
    k = 1.0 + 0.035 * np.sin(2.9 * parts.number(name) + (0.0 if s > 0 else 1.7))
    return dict(p=parts.polar(b, out * k, 0.0), to=hose.unit(parts.polar(b, lean, -1.0)), bow=hose.unit(parts.polar(b, 0.40, 0.92)),
                at=at, curl=(0.0, 0.0), up=hose.UP * s, lie=0.0, roll=0.0, loose=ARCHED, sink=DEEP)


def carried(name, stage=0):
    return sunk(name) if stage and name in parts.ROOTS else standing(name)


def base(stage=0):
    """The pose it is carried in: slumped on its skirt with the trunk coiled over its face; from half its life the trunk reared, and the four
    arms in front down through the floor."""
    ch = {b: (0.0, 0.0, 0.0) for b in UPON}
    ch.update({b + '_rot': (0.0, 0.0, 0.0) for b in UPON})
    ch.update({b: 0.0 for b in LOBES})
    ch.update(gaze=GAZE, gazeL=(0.0, 0.0), gazeM=(0.0, 0.0), gazeR=(0.0, 0.0), lids=LIDS, lows=LOWS, trunk=trunk.SHAPES['rear' if stage else 'coil'], trunk_held=HELD[stage],
              trunk_sway=(0.0, 0.0), trunk_end=(0.0, 0.0), trunk_wave=(0.0, 0.0, 0.0), trunk_low=0.0, trunk_over=0.0 if stage else 1.0, lip_rot=(0.0, 0.0, 0.0))
    for a in parts.NAMES:
        for k, v in carried(a, stage).items():
            ch[a if k == 'p' else f'{a}_{k}'] = np.atleast_1d(np.asarray(v, float))
        ch.update({a + '_free': (0.0,), a + '_yaw': (0.0, 0.0, 0.0), a + '_tilt': (0.0, 0.0, 0.0), a + '_long': (1.0,), a + '_root': (0.0, 0.0, 0.0)})
    return ch


# --- the solver ---

def solve(sk, ch):
    """One frame's channels to each bone's turn (in its parent's frame) and offset, with what could not be reached."""
    ch = Channels(ch)
    head = lambda b: sk.head[sk.index(b)]  # noqa: E731
    rot = {b: euler(*ch.v(b + '_rot')) for b in UPON}
    pos = {b: ch.v(b) for b in UPON}
    where = {'root': (IDENT, np.zeros(3))}
    for b, up in UPON.items():
        q, p = where[up]
        where[b] = (qmul(q, rot[b]), p + qrot(q, head(b) - head(up) + pos[b]))
    for s in 'LR':
        for k in made_by.SWELLS:
            out = made_by.swell(s, k) * [1.0, 0.0, 1.0]
            pos[f'swell{s}{k}'] = out / np.linalg.norm(out) * _one(ch, f'swell{s}{k}')
    _eyes(rot, ch, where['face'][0])
    long = _trunk(ch, *where['face'], head('face'))
    skirt = [_tentacle(a, ch, *where['mass0'], head('mass0')) for a in parts.NAMES]
    _apart(ch, long, skirt, _heap(sk, ch, where, pos), where)
    _lay_trunk(rot, ch, long, where['face'][0])
    said = _lay_skirt(rot, pos, ch, skirt, where['mass0'][0])
    return rot, pos, said


def _one(ch, name, default=0.0):
    return float(np.asarray(ch.get(name, default), float).ravel()[0])


SOCKET = 30.0  # degrees an eye turns in its lids at most
SHUT = {'lid': 49.0, 'low': -36.0}  # degrees each lid goes from as it is made to shut
WITH_EYE = 0.55  # how much of an eye's looking down its lids go with
APART = 0.35  # and how far the outer two look apart, as wide-set eyes do (of how far apart they are set)


def _eyes(rot, ch, turned):
    """Each eye held on the way it looks (`gaze`, and its own `gazeL`, `gazeM`, `gazeR`: degrees up and to its left), its bar kept level, as far as
    its lids let it; the lids (`lids` above, `lows` below: 0 as made, 1 shut, under 0 drawn wide) going a little with it."""
    gaze, lids, lows = ch.v('gaze'), np.asarray(ch.get('lids'), float), np.asarray(ch.get('lows'), float)
    for i, s in enumerate(EYES):
        rest = source.looks(s)
        mine = gaze[:2] + ch.v('gaze' + s, (0.0, 0.0))[:2]
        yaw, pitch = np.radians(mine[1] + APART * np.degrees(np.arctan2(rest[0], rest[2]))), np.radians(mine[0])
        want = np.array([np.sin(yaw) * np.cos(pitch), np.sin(pitch), np.cos(yaw) * np.cos(pitch)])
        here = qrot(turned, rest)
        far = np.degrees(np.arccos(float(np.clip(here @ want, -1.0, 1.0))))
        if far > SOCKET:
            t, a = SOCKET / far, np.radians(far)
            want = here * (np.sin((1 - t) * a) / np.sin(a)) + want * (np.sin(t * a) / np.sin(a))
        world = _turn(_level(rest), _level(want / np.linalg.norm(want)))
        rot['eye' + s] = rot['bar' + s] = qnorm(qmul(qinv(turned), world))
        hinge = cross([0.0, 1.0, 0.0], rest)
        hinge /= np.linalg.norm(hinge)
        down = -WITH_EYE * np.degrees(np.arcsin(np.clip(qrot(rot['eye' + s], rest)[1], -1.0, 1.0)))
        rot['lid' + s] = quat(hinge, float(SHUT['lid'] * lids[i] + down))
        rot['low' + s] = quat(hinge, float(SHUT['low'] * lows[i] + 0.7 * down))


def _level(f):
    """The frame of an eye that looks along `f` and is kept level: across, up, ahead."""
    r = cross([0.0, 1.0, 0.0], f)
    r = r / max(float(np.linalg.norm(r)), 1e-6)
    return np.stack([r, cross(f, r), f], 1)


def _turn(a, b):
    """The turn that brings the frame `a` onto the frame `b` (columns)."""
    m = b @ a.T
    w = np.sqrt(max(0.0, 1.0 + m[0, 0] + m[1, 1] + m[2, 2])) / 2.0
    if w > 0.05:
        return qnorm(np.array([(m[2, 1] - m[1, 2]) / (4 * w), (m[0, 2] - m[2, 0]) / (4 * w), (m[1, 0] - m[0, 1]) / (4 * w), w]))
    i = int(np.argmax(np.diag(m)))
    j, k = (i + 1) % 3, (i + 2) % 3
    r = np.sqrt(max(0.0, 1.0 + m[i, i] - m[j, j] - m[k, k]))
    q = np.zeros(4)
    q[i], q[j], q[k], q[3] = r / 2, (m[i, j] + m[j, i]) / (2 * r), (m[i, k] + m[k, i]) / (2 * r), (m[k, j] - m[j, k]) / (2 * r)
    return qnorm(q)


END = 0.62  # the share of the trunk from which its end moves by itself (`trunk_end`)
_AT_REST = []


class Long(NamedTuple):
    """The trunk as it is laid: where it starts, the way each bone goes and the way its underside faces, the least height of each bone's end."""
    start: np.ndarray
    d: np.ndarray
    u: np.ndarray
    low: np.ndarray


def _trunk(ch, face_q, face_p, face):
    """The trunk's bones for the shape it is in (`trunk`), which goes with the face as far as it is `trunk_held`. Laid over it, in degrees up and to
    its left: a sway of the whole, more toward its mouth (`trunk_sway`), one of its end alone (`trunk_end`), and a wave run down it
    (`trunk_wave`: up, aside, turns). It lies along the ground where it meets it (`trunk_low`: metres it may go under)."""
    n = parts.TRUNK_BONES
    d, u = trunk.read(ch['trunk'])
    q = slerp(IDENT, face_q, float(np.clip(_one(ch, 'trunk_held', 1.0), 0.0, 1.0)))
    sway, end, wave = ch.v('trunk_sway', (0.0, 0.0)), ch.v('trunk_end', (0.0, 0.0)), ch.v('trunk_wave')
    x = (np.arange(n) + 0.5) / n
    whole, last = x ** 1.3, np.clip((x - END) / (1.0 - END), 0.0, 1.0) ** 1.4
    ripple = np.sin(2 * np.pi * (1.35 * x - wave[2])) * _eased(x / 0.35)
    up, aside = (sway[k] * whole + end[k] * last + wave[k] * ripple for k in (0, 1))
    for i in range(n):
        d[i], u[i] = qrot(q, d[i]), qrot(q, u[i])
        level = cross([0.0, 1.0, 0.0], d[i])
        size = np.linalg.norm(level)
        turn = euler(0.0, float(aside[i]), 0.0)
        if size > 1e-3:
            turn = qmul(turn, quat(level / size, float(-up[i] * min(1.0, 2.0 * size))))
        d[i], u[i] = qrot(turn, d[i]), qrot(turn, u[i])
    start = face_p + qrot(face_q, parts.rest(parts.TRUNK)[0] - face)
    low = 0.96 * parts.girth(parts.TRUNK, (np.arange(n) + 1.0) / n) + 0.02 - _one(ch, 'trunk_low')
    return Long(start, hose.floored(d, start, trunk.STEP, low), u, low)


def _lay_trunk(rot, ch, long, face_q):
    """The trunk's bones turned to lie so."""
    if not _AT_REST:
        j = parts.rest(parts.TRUNK)
        for i in range(parts.TRUNK_BONES):
            d = hose.unit(j[i + 1] - j[i])
            _AT_REST.append(_square(d, hose.under(j, i)))
    before = face_q
    for i, b in enumerate(TRUNK):
        world = _turn(_AT_REST[i], _square(long.d[i], long.u[i]))
        rot[b] = qmul(qinv(before), world)
        before = world
    rot['lip'] = euler(*ch.v('lip_rot'))


def _square(d, u):
    """The frame of a link that goes `d` with its underside toward `u`: across, under, along."""
    v = hose.unit(u - d * float(u @ d))
    return np.stack([cross(v, d), v, d], 1)


def _eased(t):
    t = np.clip(t, 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def _hung(name, q, start, turned, whole):
    """The ways of a tentacle's bones where it bears or is held, by its channels `q`, from `start` on a heap that is `turned`: (ways, the share of
    it that hangs, how far it lies, how far short it falls). One that lies on the ground bears ahead of its root: where the heap comes over
    the point it had, that is pushed out before it."""
    n, girth = parts.BONES, partial(parts.girth, name)
    lie = min(1.0, max(0.0, float(q('_lie')[0])))
    away = hose.unit(qrot(turned, parts.polar(parts.bearing(name), 1.0)) * [1.0, 0.0, 1.0])
    over = AHEAD - float((q('') - start) @ away)
    p = q('') + lie * (over if over > EASED else (over + EASED) ** 2 / (4.0 * EASED) if over > -EASED else 0.0) * away
    far = float(np.linalg.norm(p - start)) / whole
    at = min(max(float(q('_at')[0]), min(PEELED, SLACK * far)), float(q('_loose')[0]) * far, max(far, hose.loosest(n * far) / n))
    bow = hose.unit(qrot(turned, hose.unit(q('_bow'))))
    d, short = hose.hangs(n, whole, girth, start, p, hose.unit(q('_to')), at, bow, q('_curl'), hose.unit(q('_up')), lie)
    return d, at, lie, short


def as_thrown(name, place):
    """The throw (degrees to its left and up, at its root, its middle and its end: hose.thrown) that lies nearest to a tentacle's `place` with the
    heap as it is carried: what it is let go of into."""
    d, *_ = _hung(name, lambda k: np.atleast_1d(np.asarray(place['p' if k == '' else k[1:]], float)), parts.root(name), IDENT, parts.length(name))
    yaw, was = [], np.radians(parts.bearing(name))
    for x, _, z in d:
        now = np.arctan2(x, z)
        was = was + np.arctan2(np.sin(now - was), np.cos(now - was)) * min(1.0, 3.0 * np.hypot(x, z))
        yaw.append(was)
    u = (np.arange(len(d)) + 0.5) / len(d)
    by = np.stack([(1 - u) * (1 - 2 * u), 4 * u * (1 - u), u * (2 * u - 1)], 1)
    return tuple(np.degrees(np.linalg.lstsq(by, v, rcond=None)[0]) for v in (np.array(yaw), np.arcsin(np.clip(d[:, 1], -1.0, 1.0))))


class Hung(NamedTuple):
    """A tentacle as it is laid: its name, where it starts, how far its root is out of its place, how long it is, the way each bone goes, the
    share of it that hangs, how far it lies and how far it is thrown (0..1), the least height of each bone's end, how far short it falls."""
    name: str
    start: np.ndarray
    more: np.ndarray
    whole: float
    d: np.ndarray
    at: float
    lie: float
    free: float
    low: np.ndarray
    short: float


def _tentacle(a, ch, mass_q, mass_p, mass):
    """A tentacle hung from where the heap has come to and laid along one curve of its length (`_hung`), drawn out by `_long`; or, `_free` of the
    way, thrown through the air (hose.thrown). It does not go through the floor but by its `_sink`, metres under it, or where its root is."""
    n = parts.BONES
    more = ch.v(a + '_root')
    start = mass_p + qrot(mass_q, parts.rest(a)[0] - mass + more)
    whole = parts.length(a) * _one(ch, a + '_long', 1.0)
    free = min(1.0, max(0.0, _one(ch, a + '_free')))
    d, at, lie, short = _hung(a, lambda k: np.atleast_1d(np.asarray(ch[a + k], float)), start, mass_q, whole)
    if free > 0.0:
        d = d * (1.0 - free) + hose.thrown(n, ch.v(a + '_yaw'), ch.v(a + '_tilt')) * free
        d, lie = d / np.maximum(np.linalg.norm(d, axis=1, keepdims=True), 1e-9), lie * (1.0 - free)
    low = 0.94 * parts.girth(a, (np.arange(n) + 1.0) / n) - 0.03 - _one(ch, a + '_sink')
    if start[1] < 0.0:  # (the heap is under the floor: what hangs from it to the edge comes up from there)
        low = low - _eased(-start[1]) * (3.0 - start[1]) * np.sqrt(np.clip(1.0 - (np.arange(n) + 1.0) / max(at * n, 1e-6), 0.0, 1.0))
    return Hung(a, start, more, whole, hose.floored(d, start, whole / n, low), at, lie, free, low, short)


def _lay_skirt(rot, pos, ch, skirt, mass_q):
    """Every tentacle's bones turned and drawn out to lie so. What could not be reached is said."""
    said = []
    for h in skirt:
        joints = parts.rest(h.name)
        for i, (b, q) in enumerate(zip(parts.bones(h.name), hose.lay(joints, h.d, mass_q, h.lie, _one(ch, h.name + '_roll'), h.at, wide=2.5))):
            rot[b] = q
            pos[b] = h.more if i == 0 else (joints[i] - joints[i - 1]) * (h.whole / parts.length(h.name) - 1.0)
        if h.short > 0.06 and h.lie > 0.5:
            said.append(f'{h.name} is {h.short:.3f} m short of the ground it bears on')
    return said


# --- kept out of one another ---

RING = sorted(range(len(parts.NAMES)), key=lambda i: parts.bearing(parts.NAMES[i]))
GIVES = (0.0, 0.35, 0.8) + (1.0,) * (parts.BONES - 2)  # how freely each joint of a tentacle is pushed: its root not at all
TRUNK_GIVES = (0.0, 0.0, 0.1, 0.3, 0.6) + (1.0,) * (parts.TRUNK_BONES - 4)
HEAP_GAP = 0.06  # metres kept between a limb and the heap (its field is read off a grid that rounds its folds)
GROWS, TRUNK_GROWS = (1.5, 3.0), (3.0, 5.0)  # links from its root at which a tentacle, and the trunk, begins to be kept off the heap, and is wholly
BOX = ((-8.0, -0.6, -8.0), (8.0, 12.4, 8.0))  # what of the heap as made is read off a grid (`_grids`), metres
BENEATH = (3.0, 5.0)  # and by which a tentacle stays under the heap's bulges, which hang over its root, and from which on it may lie over them
CELLS = (0.15, 0.40)  # metres between its points: of the skin's distance, and of its bones' holds on it
REACH = 8.2  # metres from its middle, level, within which a limb may touch it
HEAP = tuple(UPON) + tuple(LOBES)
_GRIDS = []


def grids():
    """How far a point is outside the heap's skin as made, its limbs left out, and how much of it there each of its bones holds (hose_apart.Field)."""
    if not _GRIDS:
        lo, hi = (np.array(v) for v in BOX)

        def points(cell):
            n = np.ceil((hi - lo) / cell).astype(int) + 1
            return tuple(n), np.stack(np.meshgrid(*(lo[k] + cell * np.arange(n[k]) for k in range(3)), indexing='ij'), -1).reshape(-1, 3)

        def make():
            (n, g), (m, h) = points(CELLS[0]), points(CELLS[1])
            held = made_by.heap_shares(h)
            return [flesh.off_body(g, 8.0).reshape(n).astype(np.float32), np.stack([held[b] for b in HEAP], 1).reshape(*m, -1).astype(np.float32)]
        skin = flesh._mound()[0]
        kept = one_skin.kept(source.ID, 'field', (2, len(skin), np.round(skin.sum(0), 2).tolist(), CELLS, BOX, made_by.CHAIN, made_by.FACE, made_by.FRONT, made_by.LOBE, sorted(made_by.SWELLS.items())), make)
        _GRIDS.extend(hose_apart.Field(lo, cell, v) for cell, v in zip(CELLS, kept))
    return _GRIDS


def _heap(sk, ch, where, pos):
    """The heap's skin with its bones where they have come to (hose_apart.Posed)."""
    heads = np.array([sk.head[sk.index(b)] for b in HEAP])
    turns, places = [], []
    for b, at in zip(HEAP, heads):
        if b in UPON:
            q, p = where[b]
        else:
            q, p = where[made_by.SWELLS[int(b[-1])][1]]
            on = sk.head[sk.index(made_by.SWELLS[int(b[-1])][1])]
            p = p + qrot(q, at - on + pos[b])
        turns.append(np.stack([qrot(q, e) for e in np.eye(3)], 1))
        places.append(p)
    swells = [np.broadcast_to(np.asarray(ch.get('scale_' + b, 1.0), float), 3) for b in HEAP]
    return hose_apart.Posed(*grids(), heads, np.array(turns), np.array(places), np.array(swells), where['mass0'][1], REACH)


def _apart(ch, long, skirt, heap, where):
    """The trunk and the skirt as they were laid, brought out of one another and off the heap (hose_apart.py): their ways changed in place. The
    trunk lies over every tentacle (`trunk_over` 1), or over those that lie as they are carried and only touches one that is thrown (0)."""
    n, m = parts.BONES, parts.TRUNK_BONES
    line = lambda h, step: np.concatenate([h.start[None], h.start + step * np.cumsum(h.d, 0)])  # noqa: E731
    low = lambda h: np.concatenate([[-np.inf], h.low])  # noqa: E731
    arms = hose_apart.Limbs([line(h, h.whole / n) for h in skirt], [parts.outline(h.name, np.arange(n + 1) / n) for h in skirt], [h.whole / n for h in skirt], [low(h) for h in skirt], GIVES)
    over = hose_apart.Limbs([line(long, trunk.STEP)], [parts.outline(parts.TRUNK, np.arange(m + 1) / m)], [trunk.STEP], [low(long)], TRUNK_GIVES)
    face_q, face_p = where['face']
    balls = [(face_p + qrot(face_q, source.eye(s) - np.asarray(made_by.FACE)), source.BALL[s] + pieces.LIFT[0]) for s in EYES]
    middle = where['mass0'][1]
    above = _one(ch, 'trunk_over')
    lies = np.array([above + (1.0 - above) * (1.0 - h.free) for h in skirt])
    for _ in range(hose_apart.ROUNDS):
        hose_apart.beside(arms, RING, middle)
        hose_apart.upon(over, arms, lies, middle)
        hose_apart.off(arms, heap, GROWS, HEAP_GAP, balls, BENEATH)
        hose_apart.off(over, heap, TRUNK_GROWS, HEAP_GAP, balls)
        if not (arms.move() | over.move()):
            break
    long.d[:] = over.ways()[0]
    for h, d in zip(skirt, arms.ways()):
        h.d[:] = d
