"""
What hangs on the Great One and what the air does with it (docs/creature_models/great_ones.md): the mantle's four columns, the sash's two ends,
the seven locks and the long lobes of the ears, each a chain of bones that no limb moves. Half its life they hang, as heavy as cloth and
hair are, plumb whatever its trunk does; then "I am falling into the sky!", and all of it streams up after the sky while the god hangs in
the air beneath. The game's own springs (CHAINS) then lay the lag of each over this. The channels:

    rise (1,)     how far it is caught up: 0 hangs, 1 streams (a chain comes up from its end: the last bone first)
    wind (3,)     the air against it as the model faces, metres a second in a manner of speaking: 1 lays a hanging end out all but level
    wave (2,)     the wave that runs down each chain: where in its beat it is (radians), and how strong
    bell (2,)     the skirt's eight columns swung out all round: the upper halves, the lower on them (degrees)
    spin (2,)     as it turns about itself: how hard all that hangs is dragged round after it (+ as it turns to its left), and flung out

    bones(sk)         the chains' own bones, the crown's, the halo's and the lights' of the eyes
    skirted(sk, ch, rot, pos)    the skirt's turns
    hung(sk, ch, rot, pos)       the chains'
"""

from __future__ import annotations

import numpy as np

import drape
import great_ones_hair as hair
import great_ones_regalia as regalia
import great_ones_skin as skin
from rig import between, euler, qinv, qmul, qrot, quat, slerp

PARENT = {'mantle': 'chest', 'sash': 'hips', 'lock': 'head'}
LOBES = {s: ((m * 0.1335, 3.838, 0.034), (m * 0.1335, 3.668, 0.032)) for s, m in (('L', 1.0), ('R', -1.0))}
LIGHTS = {s: (m * 0.0785, 3.9862, 0.262) for s, m in (('L', 1.0), ('R', -1.0))}  # the middles of the eyes, a hair before them

FOLLOWS = {'mantle': (0.80, 0.40, 0.12, 0.0), 'sash': (0.55, 0.20, 0.0), 'lock': (0.90, 0.65, 0.30, 0.10)}  # how far each bone lies along what
# carries it, not plumb
# caught up: the bearing each goes out and up by (0 ahead, 90 to its left, 180 behind), and how far round each of its bones has come (180:
# straight up)
STREAMS = {
    'mantleA': (166.0, (100.0, 134.0, 156.0, 170.0)), 'mantleB': (174.0, (116.0, 150.0, 168.0, 176.0)),
    'mantleC': (188.0, (106.0, 142.0, 160.0, 172.0)), 'mantleD': (200.0, (92.0, 126.0, 150.0, 164.0)),
    'sashA': (32.0, (46.0, 78.0, 104.0)), 'sashB': (66.0, (52.0, 86.0, 112.0)),
    'lockA': (104.0, (58.0, 112.0, 146.0, 166.0)), 'lockB': (138.0, (66.0, 120.0, 150.0, 164.0)), 'lockC': (160.0, (72.0, 128.0, 158.0, 172.0)),
    'lockD': (180.0, (76.0, 132.0, 162.0, 176.0)), 'lockE': (200.0, (72.0, 126.0, 156.0, 170.0)), 'lockF': (222.0, (66.0, 122.0, 152.0, 168.0)),
    'lockG': (256.0, (58.0, 110.0, 144.0, 162.0)),
}
WAVES = {'mantle': (5.0, 9.0, 13.0, 17.0), 'sash': (7.0, 12.0, 18.0), 'lock': (4.0, 7.0, 11.0, 15.0)}  # the wave's height at each bone, degrees
TAKES = {'mantle': (0.35, 0.7, 1.0, 1.2), 'sash': (0.6, 1.0, 1.3), 'lock': (0.35, 0.7, 1.0, 1.2)}  # and how much of the wind each takes

SPRINGS = {'mantle': (30.0, 6.5, [1.6, 0.11]), 'sash': (26.0, 5.0, [2.6, 0.17]), 'lock': (30.0, 5.4, [2.2, 0.13])}  # stiff, damp, the idle sway
CHAINS = [
    *({'bones': skin.chain(n), 'stiff': SPRINGS[skin.kind(n)][0], 'damp': SPRINGS[skin.kind(n)][1], 'weight': 0.0,
       'sway': [SPRINGS[skin.kind(n)][2][0], round(SPRINGS[skin.kind(n)][2][1] + 0.009 * ((i * 5) % 7), 3)]} for i, n in enumerate(skin.CHAINS)),
    *({'bones': ['lobe' + s], 'stiff': 60.0, 'damp': 5.0, 'weight': 0.4, 'sway': [2.0, w]} for s, w in (('L', 0.31), ('R', 0.36))),
]
BONES = [b for n in skin.CHAINS for b in skin.chain(n)]
SEEDS = {n: 0.9 * ((i * 4) % 7) for i, n in enumerate(skin.CHAINS)}


def bones(sk):
    for name in skin.CHAINS:
        at, up = skin.line(name), PARENT[skin.kind(name)]
        for k, bone in enumerate(skin.chain(name)):
            sk.bone(bone, up, tuple(at[k]), tuple(at[k + 1]))
            up = bone
    for s in 'LR':
        sk.bone('lobe' + s, 'head', *LOBES[s])
    sk.bone('crown', 'head', tuple(regalia.SITS), tuple(regalia.SITS + [0.0, 0.70, 0.0]))
    middle = regalia.RING[1]
    sk.bone('halo', 'head', tuple(middle), tuple(middle + [0.0, 0.53, 0.0]))
    for s in 'LR':
        sk.bone('light' + s, 'head', LIGHTS[s], tuple(np.array(LIGHTS[s]) + [0.0, 0.0, 0.03]))


def tips():
    """An anchor at the end of each chain, which tells the game the way its last bone points (render/models/modelPose.ts restDir)."""
    out = {n + 'tip': (skin.chain(n)[-1], tuple(float(v) for v in skin.line(n)[-1])) for n in skin.CHAINS}
    out.update({'lobe' + s + 'tip': ('lobe' + s, LOBES[s][1]) for s in 'LR'})
    return out


def _out(bearing):
    """The turn's axis that swings what hangs out by a bearing and on up."""
    a = np.radians(bearing)
    return np.array([-np.cos(a), 0.0, np.sin(a)])


THICK = {'thigh': 0.185, 'shin': 0.150, 'foot': 0.120}  # how far off a leg's middle the cloth over it lies, metres
KNEES = (('thigh', 'shin', (0.45, 0.72, 1.0)), ('shin', 'foot', (0.3, 0.65, 1.0)), ('foot', 'toe', (0.6, 1.0)))  # where along each bone it is felt
GIVEN_BACK = 0.55  # below its fold the cloth hangs again toward plumb by this share of what the thigh pushed it out
FLOOR = 0.05  # no hem or end hangs lower: what is longer lies out along the ground


def _pressed(head, out, points, least, beside=None, arc=False):
    """How far off plumb a length of cloth hung from `head` stands along `out`, degrees: `least`, or as far as the `points` under it push it
    (each a place and how far off it the cloth lies), those that are not further to a side of it than `beside`. What rises level with the
    head, or passes to the side of it, lets it go by degrees. `arc`: one of a ring of columns, which are to go outside what stands between two
    of them, not only ahead of one, and are lifted by a knee that comes up level with the belt."""
    side = np.array([-out[2], 0.0, out[0]])
    most = least
    for at, thick in points:
        to = at - head
        ahead = to @ out
        if arc and ahead > 0.0:
            aside = to @ side
            off = np.degrees(np.arctan2(abs(aside), ahead))
            ahead = max(ahead, 1.09 * np.hypot(ahead, aside) * min(1.0, max(0.0, (67.5 - off) / 45.0)))
        if (to[1] > -0.02 and not arc) or ahead < -thick:
            continue
        angle = np.degrees(np.arctan2(ahead + thick * min(1.0, max(0.0, (ahead + thick) / (thick + 0.10))), -to[1]))
        if angle > least:
            felt = min(1.0, (-to[1] - 0.02) / 0.20) if not arc else min(1.0, max(0.0, ahead / 0.25))
            angle = min(angle, 98.0)
            if beside is not None:
                felt *= min(1.0, max(0.0, 1.6 - abs(to @ side) / beside))
            most = max(most, least + (angle - least) * felt)
    return most


def _grounded(head, long_, angle):
    """The angle again, past which the end of a length `long_` would go into the ground."""
    room = head[1] - FLOOR
    return angle if long_ * np.cos(np.radians(angle)) <= room else np.degrees(np.arccos(np.clip(room / long_, 0.0, 1.0)))


def skirted(sk, ch, rot, pos):
    """The skirt's turns: hung plumb from the belt however the hips lean, thrown out by `bell`, by the wind and by the wave that runs round
    it, and pushed out by whichever leg presses on it from within, on whichever side."""
    wq, wp = sk.world(rot, pos)
    upper, lower = (float(v) for v in np.resize(np.asarray(ch.v('bell', (0.0, 0.0)), float), 2))
    wind = np.asarray(ch.v('wind', np.zeros(3)), float)
    beat, strong = (float(v) for v in np.resize(np.asarray(ch.v('wave', (0.0, 0.0)), float), 2))
    rise = float(np.asarray(ch.v('rise', (0.0,))).ravel()[0])
    dragged, flung = (float(v) for v in np.resize(np.asarray(ch.v('spin', (0.0, 0.0)), float), 2))
    h = sk.index('hips')
    level = _level(wq[h])
    legs = []
    for limb, end, shares in KNEES:
        for s in 'LR':
            i, j = sk.index(limb + s), sk.index(end + s)
            legs += [(wp[i] + (wp[j] - wp[i]) * k, THICK[limb]) for k in shares]
    for k, name in enumerate(drape.NAMES):
        a = np.radians(45.0 * k)
        one, two = sk.index('tail' + name), sk.index('tail' + name + '2')
        out = qrot(level, np.array([np.sin(a), 0.0, np.cos(a)]))
        axis = qrot(level, _out(45.0 * k))
        hangs = sk.head[two] - sk.head[one]
        flare = np.degrees(np.arctan2(np.hypot(hangs[0], hangs[2]), -hangs[1]))
        blown = max(26.0 * float(out @ wind) + 10.0 * max(wind[1], 0.0), -4.0)  # (the side the wind goes to lifts, the other lies against the legs)
        run = beat + 1.9 * k  # (and the wave runs round it, no two of the eight together)
        top = wp[h] + qrot(wq[h], sk.head[one] - sk.head[h])
        first = _pressed(top, out, legs, flare + upper + blown + 15.0 * flung + 3.2 * strong * rise * np.sin(run), arc=True)
        fold = top + (np.sin(np.radians(first)) * out + [0.0, -np.cos(np.radians(first)), 0.0]) * np.linalg.norm(hangs)
        falls = first - GIVEN_BACK * max(first - flare - upper - blown - 15.0 * flung, 0.0)
        second = _pressed(fold, out, legs, falls + lower + 0.45 * blown + 12.0 * flung + 7.0 * strong * rise * np.sin(run - 0.9), arc=True)
        second = _grounded(fold, float(np.linalg.norm(sk.tail['tail' + name + '2'] - sk.head[two])), second)
        q1, q2 = qmul(quat(axis, first - flare), level), qmul(quat(axis, second - flare), level)
        round_ = np.array([np.sin(a), 0.0, np.cos(a)])  # (a column's lean along its way round, + to its left: hypnos_ways.swept)
        swung = [euler(*(ch.v(n, np.zeros(3)) - much * dragged * round_)) for n, much in (('tail' + name, 8.0), ('tail' + name + '2', 13.0))]
        q1 = qmul(q1, swung[0])
        rot['tail' + name] = qmul(qinv(wq[h]), q1)
        rot['tail' + name + '2'] = qmul(qinv(q1), qmul(qmul(q2, swung[0]), swung[1]))


def _level(q):
    """The turn about the plumb alone of a bone turned by `q`: which way it is heading."""
    ahead = qrot(q, np.array([0.0, 0.0, 1.0]))
    if np.hypot(ahead[0], ahead[2]) < 0.2:  # (it lies on its back or its face: by its left side)
        left = qrot(q, np.array([1.0, 0.0, 0.0]))
        ahead = np.array([-left[2], 0.0, left[0]])
    return quat((0.0, 1.0, 0.0), np.degrees(np.arctan2(ahead[0], ahead[2])))


BEHIND = [('chest', (x, y, z), 0.035) for x in (-0.24, 0.0, 0.24) for y, z in ((3.40, -0.225), (3.22, -0.245), (3.04, -0.215), (2.86, -0.150))]
TRUNK = np.array((  # the bodice round, as it was made, measured: height, half its breadth, its front, its back
    (2.50, 0.270, 0.270, -0.130), (2.76, 0.272, 0.285, -0.150), (3.06, 0.302, 0.276, -0.220), (3.18, 0.304, 0.258, -0.260), (3.24, 0.304, 0.236, -0.270),
    (3.30, 0.310, 0.214, -0.270), (3.36, 0.367, 0.176, -0.268), (3.42, 0.393, 0.112, -0.250), (3.48, 0.389, 0.088, -0.226), (3.54, 0.276, 0.064, -0.152),
    (3.61, 0.095, 0.068, -0.100)))
SQUARE = 4.0  # how square it is round: a ring's power (2: an oval)
CLEAR, COAT = 0.026, 0.045  # and how far off it a lock's middle lies: the lock's own half, and the mantle's cloth between them behind
OVER = np.radians(np.arange(0.0, 121.0, 4.0))
SKIRT = {'mantle': ('BL', 'B', 'BR'), 'sash': ('F', 'FL')}  # the columns each of these lies on


def _under(sk, wq, wp, points):
    return [(wp[sk.index(b)] + qrot(wq[sk.index(b)], np.array(at) - sk.head[sk.index(b)]), thick) for b, at, thick in points]


def _on_skirt(sk, wq, wp, columns):
    """The skirt under what hangs over it: down each column, its fold and its hem."""
    out = []
    for name in columns:
        one, two = sk.index('tail' + name), sk.index('tail' + name + '2')
        end = wp[two] + qrot(wq[two], sk.tail['tail' + name + '2'] - sk.head[two])
        out += [(wp[one] + (wp[two] - wp[one]) * k, 0.045) for k in (0.35, 0.7, 1.0)] + [(wp[two] + (end - wp[two]) * k, 0.060) for k in (0.5, 1.0)]
    return out


def _laid(q, along, long_, here, out, axis, lies, much=1.0):
    """A bone's turn again, the length of it off whatever is under it and never into the ground."""
    way = qrot(q, along)
    angle = np.degrees(np.arctan2(way @ out, -way[1]))
    pushed = _grounded(here, long_, _pressed(here, out, lies, angle, 0.30))
    return qmul(quat(axis, (pushed - angle) * much), q) if pushed > angle else q


def _off(at):
    """How far off the trunk places near it stand, metres on the line out from its middle, less what lies between (under nought: within it)."""
    broad, front, back = (np.interp(at[..., 1], TRUNK[:, 0], TRUNK[:, k]) for k in (1, 2, 3))
    x, z = at[..., 0], at[..., 2] - (front + back) / 2.0
    out = ((np.abs(x) / broad) ** SQUARE + (np.abs(z) * 2.0 / (front - back)) ** SQUARE) ** (1.0 / SQUARE)
    far = np.hypot(x, z)
    return far - far / np.maximum(out, 1e-6) - CLEAR - COAT * np.clip(z / back, 0.0, 1.0)


def _over(q, along, long_, here, trunk, facing, much=1.0):
    """The turn of a lock's bone again, swung out until neither its middle nor its end is within the trunk: out by the side of it the
    bone's root is on, so that a head whipped round draws its hair over the shoulder and never through. `trunk`: places in the air brought
    back to where they are on it as it was made; `facing`, the turn of it."""
    root = trunk(here)
    broad, front, back = (float(np.interp(root[1], TRUNK[:, 0], TRUNK[:, k])) for k in (1, 2, 3))
    out = np.array([root[0] / broad ** 2, 0.0, (root[2] - (front + back) / 2.0) / ((front - back) / 2.0) ** 2])
    axis = qrot(facing, np.array([-out[2], 0.0, out[0]]) / max(float(np.hypot(out[0], out[2])), 1e-6))
    way = qrot(q, along) * long_
    c, s = np.cos(OVER)[:, None], np.sin(OVER)[:, None]
    ways = way * c + np.cross(axis, way) * s + axis * (axis @ way) * (1.0 - c)
    room = np.min([_off(trunk(here + ways * k)) for k in (0.5, 1.0)], axis=0)
    i = int(np.argmax(room >= 0.0)) if (room >= 0.0).any() else int(room.argmax())
    if not i:
        return q
    short = np.clip(room[i] / max(room[i] - room[i - 1], 1e-9), 0.0, 1.0) if room[i] >= 0.0 else 0.0
    return qmul(quat(axis, np.degrees(OVER[i] - (OVER[i] - OVER[i - 1]) * short) * much), q)


def hung(sk, ch, rot, pos):
    """The chains' turns written into `rot`, given the rest of the body's."""
    wq, wp = sk.world(rot, pos)
    rise = float(np.asarray(ch.v('rise', (0.0,))).ravel()[0])
    wind = np.asarray(ch.v('wind', np.zeros(3)), float)
    beat, strong = (float(v) for v in np.resize(np.asarray(ch.v('wave', (0.0, 0.0)), float), 2))
    dragged, flung = (float(v) for v in np.resize(np.asarray(ch.v('spin', (0.0, 0.0)), float), 2))
    under = {'mantle': _on_skirt(sk, wq, wp, SKIRT['mantle']) + _under(sk, wq, wp, BEHIND), 'sash': _on_skirt(sk, wq, wp, SKIRT['sash'])}
    c = sk.index('chest')
    trunk = lambda at: sk.head[c] + qrot(qinv(wq[c]), at - wp[c])  # noqa: E731
    for name in skin.CHAINS:
        what = skin.kind(name)
        carrier = wq[sk.index(PARENT[what])]
        level = _level(carrier)
        up, seed = carrier, SEEDS[name]
        bearing, turns = STREAMS[name]
        lies = under.get(what)  # (none for a lock: it lies on the trunk itself, all round it)
        axis = qrot(level, _out({'mantle': 180.0, 'sash': 14.0}.get(what, 0.0)))
        out = np.array([-axis[2], 0.0, axis[0]]) * -1.0
        way_out = qrot(level, np.array([np.sin(np.radians(bearing)), 0.0, np.cos(np.radians(bearing))]))
        thrown = flung * way_out - dragged * np.cross([0.0, 1.0, 0.0], way_out)  # (what the turning of the body does to it)
        names, at = skin.chain(name), skin.line(name)
        i = sk.index(PARENT[what])
        here = wp[i] + qrot(carrier, at[0] - sk.head[i])
        for k, bone in enumerate(names):
            long_ = float(np.linalg.norm(at[k + 1] - at[k]))
            along = (at[k + 1] - at[k]) / long_
            own = float(np.clip(1.5 * rise - 0.5 * (1.0 - (k + 1) / len(names)), 0.0, 1.0)) if rise < 1.0 else 1.0
            q = slerp(level, carrier, FOLLOWS[what][k])
            if own < 1.0:
                q = _over(q, along, long_, here, trunk, wq[c]) if lies is None else _laid(q, along, long_, here, out, axis, lies)
            q = qmul(quat(qrot(level, _out(bearing)), turns[k] * own), q)
            way = qrot(q, along)
            blown = way + (wind * (1.0 - 0.6 * own) + thrown) * TAKES[what][k]
            q = qmul(between(way, blown / np.linalg.norm(blown)), q)
            high = WAVES[what][k] * strong
            if high:
                run = beat - 0.95 * k + seed
                q = qmul(quat(qrot(level, _out(bearing)), high * np.sin(run)), q)
                q = qmul(quat(qrot(level, _out(bearing + 90.0)), 0.7 * high * np.sin(run + 1.7 * seed + 0.6)), q)
            if own < 1.0:  # (and again, where the wind has blown it in on what it hangs over)
                q = _over(q, along, long_, here, trunk, wq[c], 1.0 - own) if lies is None else _laid(q, along, long_, here, out, axis, lies, 1.0 - own)
            rot[bone] = qmul(qinv(up), q)
            here = here + qrot(q, at[k + 1] - at[k])
            up = q
