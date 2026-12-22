"""
How what hangs from the robed High Priest's neck lies on what is under it (docs/creature_models/high_priest.md; Phase 16c, 2026-12-22):
the mask, before, behind and at its sides, and the cape's corners and its point. Each is carried by the bone it hangs from and turned as
a clip has it; the mask's sides and its back keep their ends where they lie on his shoulders and his back (AIMED). Then it is let down
on to what stands under it as cloth would be, swung from its own way out until it touches: the robe's own line below it, the floor, for
the cape's corners the sleeve under each, so that a raised arm lifts the cape, and for the mask's fall the whole breadth of the breast,
the arms and the flute too, so that its fringe lies over his sleeves and the flute comes out from beneath it. At rest nothing is moved: how near each lies there is taken for how near it may lie (`_near`).

With nothing in them they lie down (`bedded`): each piece one soft thing, its bones close together as they were and all of it pressed
flat alike, only what hung from it let out along what is under it, so that no fold of it is torn open.

All in the frame of `root`, metres; `ride` (0..1) is how far any of the hanging is done, `flat_mask` and `flat_cape` how far each lies.
"""

from __future__ import annotations

import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..'))
import high_priest_body as built  # noqa: E402
import high_priest_mask as mask  # noqa: E402
import high_priest_robed_ring as ring  # noqa: E402
from region_skin import smooth  # noqa: E402
from rig import between, euler, qmul, qrot, quat, slerp  # noqa: E402

UP = np.array([0.0, 1.0, 0.0])
STILL = np.array([0.0, 0.0, 0.0, 1.0])
HUNG = [(n, up, np.asarray(a, float), np.asarray(b, float)) for n, up, a, b in mask.bones()] + [(n, up, np.asarray(a, float), np.asarray(b, float)) for n, up,
        a, b in built.CAPE]
HEAD = {n: a for n, _, a, _ in HUNG}
OUT = {  # which way each lies out from him, degrees from straight ahead toward his left; what is not here is only carried
    'maskF1': 0.0, 'maskF2': 0.0, 'maskF3': 0.0, 'maskF4': 0.0, 'maskB1': 180.0, 'maskB2': 180.0, 'maskB3': 180.0, 'maskL': 108.0, 'maskR': -108.0,
    'capeFL': 42.0, 'capeFR': -42.0, 'capeSL': 95.0, 'capeSR': -95.0, 'capeBL': 142.0, 'capeBR': -142.0, 'capeB1': 180.0, 'capeB2': 180.0,
}
OVER = ('maskF2', 'maskF3', 'maskF4')  # what goes over the arms and the flute
WIDE = 0.11  # half the breadth of the mask's fall: what stands farther to the side does not lift it
SILK = 0.035  # metres of robe about its own line
SHOULDERS = {'capeFL': 'L', 'capeSL': 'L', 'capeBL': 'L', 'capeFR': 'R', 'capeSR': 'R', 'capeBR': 'R'}  # what of the cape lies over which sleeve,
UPPER = (0.13, 0.14)  # how thick a sleeve is about the upper arm there, and half the breadth of a corner
GIVES = 0.45  # how much of that lift shows: the silk gives, and lies half over the shoulder, half about it (all of it, and the corners stood up like a roof's)
NOTHING = (np.zeros((0, 3)), np.zeros(0), np.zeros(0))
SOFT = 0.05  # metres before it touches that it begins to give
MOST = np.radians(112.0)  # it is never lifted past this from hanging straight down
HEAVY = {'maskF1': 0.62, 'maskF2': 0.55, 'maskF3': 0.55, 'maskF4': 0.6}  # a head laid back holds out so much of each length of the fall; the rest of it hangs
GROUND = 0.03
BED = {  # lying: how each is drawn in along the rest pose's axes (a sheet's thickness most), how high over what is under it
    'mask': ((1.12, 0.30, 1.12), 0.075), 'maskL': ((1.12, 0.30, 1.12), 0.045), 'maskR': ((1.12, 0.30, 1.12), 0.045),
    'maskB1': ((1.10, 0.34, 1.12), 0.045), 'maskB2': ((1.08, 0.34, 1.12), 0.04), 'maskB3': ((1.05, 0.34, 1.10), 0.035),
    'maskF1': ((1.10, 0.50, 0.30), 0.045), 'maskF2': ((1.08, 0.62, 0.30), 0.045), 'maskF3': ((1.04, 0.74, 0.35), 0.04), 'maskF4': ((1.0, 0.86, 0.45), 0.035),
    'stir1': ((1.12, 0.30, 1.12), 0.06), 'stir2': ((1.10, 0.50, 0.30), 0.045), 'stir3': ((1.10, 0.50, 0.30), 0.045),
    'cape': ((1.04, 0.36, 1.04), 0.085), 'capeFL': ((1.0, 0.85, 0.9), 0.04), 'capeFR': ((1.0, 0.85, 0.9), 0.075), 'capeSL': ((0.95, 0.55, 0.95), 0.08),
    'capeSR': ((0.95, 0.55, 0.95), 0.04), 'capeBL': ((0.92, 0.80, 0.92), 0.04), 'capeBR': ((0.92, 0.80, 0.92), 0.08), 'capeB1': ((1.0, 0.88, 0.8), 0.075),
    'capeB2': ((1.0, 0.92, 0.8), 0.045),
}
CAPE_HIGH = 0.13  # metres of the fallen cape under the fallen mask
PUSHED = {'capeB1': 0.9, 'capeBL': 0.35, 'capeBR': 0.35}  # how much of a thrust between his shoulders each of these goes out with
# what stays lying on his shoulders and his back when the head turns or bows
AIMED = {'maskL': 0.92, 'maskR': 0.92, 'maskB1': 0.85, 'maskB2': 0.75, 'maskB3': 0.65}
ACROSS = (-0.46, -0.24, 0.0, 0.24, 0.46)  # radians: the fall is as broad as this over his breast, and lies on all of it
LET_OUT = ('maskF1', 'maskF2', 'maskF3', 'maskF4', 'capeFL', 'capeFR', 'capeSL', 'capeSR', 'capeBL', 'capeBR', 'capeB1', 'capeB2')
FOLD = {  # and how a few of them do not lie quite as they would: a turn, degrees
    'mask': (4.0, 0.0, -5.0), 'maskF2': (0.0, 9.0, 0.0), 'maskF3': (0.0, -7.0, 0.0), 'maskF4': (0.0, -12.0, 0.0), 'cape': (-4.0, 0.0, 6.0), 'capeFL': (-10.0,
             12.0, 0.0),
    'capeFR': (9.0, 8.0, 0.0), 'capeSL': (0.0, -10.0, 9.0), 'capeSR': (0.0, 9.0, 6.0), 'capeBL': (8.0, 8.0, 0.0), 'capeBR': (-12.0, 0.0,
               -8.0), 'capeB1': (8.0, 14.0, 0.0), 'capeB2': (-10.0, 20.0, 0.0),
}


def unit(v):
    return v / max(float(np.linalg.norm(v)), 1e-9)


def line_of(j, a):
    """The robe's own line from its shoulder to its hem at an angle round him (radians): points a few centimetres apart."""
    c = (a / (2.0 * np.pi) * ring.N) % ring.N
    k, f = int(c) % ring.N, c - int(c)
    col = j[:, k] * (1.0 - f) + j[:, (k + 1) % ring.N] * f
    t = np.linspace(0.0, 5.0, 31)
    i = np.minimum(t.astype(int), 4)
    return col[i] + (col[i + 1] - col[i]) * (t - i)[:, None]


def ground_of(ch, j):
    """How high what an empty garment falls on is, as a function of the place: the let-down robe, or the bare floor (`floor` 1)."""
    r = np.hypot(j[..., 0] - ring.AXIS[0], j[..., 2] - ring.AXIS[2]).mean(1)
    y = j[..., 1].mean(1)
    order = np.argsort(r)
    far, high = r[order], np.maximum.accumulate(y[order][::-1])[::-1] + 0.025
    share = 1.0 - float(np.clip(ch.v('floor', 0.0), 0.0, 1.0))

    def ground(p):
        d = float(np.hypot(p[0] - ring.AXIS[0], p[2] - ring.AXIS[2]))
        return share * float(np.interp(d, [*far, far[-1] + 0.06], [*high, 0.0]))
    return ground


def _touch(at, long, out, balls, size, wide):
    """The angles from straight down toward `out` at which a strip hung at `at` comes to lie on each ball, and how much each is felt."""
    side = np.cross(UP, out)
    d = balls - at
    s, u, off = d @ out, -d[:, 1], np.abs(d @ side)
    left = size ** 2 - np.maximum(off - wide, 0.0) ** 2
    r = np.sqrt(np.maximum(left, 0.0))
    far = np.maximum(np.hypot(s, u), 1e-6)
    whole = np.where(far <= r, np.pi / 2, np.arcsin(np.clip(r / far, 0.0, 1.0)))
    tip = np.arccos(np.clip((long ** 2 + far ** 2 - r ** 2) / (2.0 * long * far), -1.0, 1.0))
    angle = np.arctan2(s, u) + np.where(far ** 2 - r ** 2 <= long ** 2, whole, tip)
    felt = smooth(-SOFT, 0.0, long - (far - r)) * smooth(-0.03, 0.08, u) * smooth(0.0, 0.4, left / np.maximum(size ** 2, 1e-9))
    return angle, felt


def _wants(name, q, at, way, j, balls, yaw):
    """How far a hanging piece must be swung out to lie on what is under it (radians): on each line of the robe behind it (for the mask's
    fall: how far each stands from it, before it or behind), then on the floor and on the arms; how far it hangs out now; and about which axis it swings."""
    a = np.radians(OUT[name]) + yaw
    out = np.array([np.sin(a), 0.0, np.cos(a)])
    d = qrot(q, way)
    long = float(np.linalg.norm(d))
    now = float(np.arctan2(d @ out, -d[1]))
    fall = name.startswith('maskF')
    robe = []
    for beside in ACROSS if fall else (0.0,):
        line = line_of(j, a + beside)
        angle, felt = _touch(at, long, out, line, np.full(len(line), SILK), 1.0)
        robe.append(float(np.max(felt * (angle - now + 1.0))) - 1.0 if fall else float(np.max(felt * (angle - now))))
    rest = [float(np.arccos(np.clip((at[1] - GROUND) / long, -0.3, 1.0))) - now]
    if name in OVER and len(balls[0]):
        angle, felt = _touch(at, long, out, balls[0], balls[1], WIDE)
        rest.append(float(np.max(felt * balls[2] * (angle - now + 1.0))) - 1.0)
    return np.array(robe), max(rest), now, np.cross(-UP, out)


def _over(name, at, long, now, yaw, upper):
    """How far a corner of the cape must be swung out to lie on the sleeve under it (radians): on the upper arm, shoulder to elbow."""
    a = np.radians(OUT[name]) + yaw
    out = np.array([np.sin(a), 0.0, np.cos(a)])
    shoulder, elbow = upper[SHOULDERS[name]]
    line = shoulder + (elbow - shoulder) * np.linspace(0.0, 1.0, 9)[:, None]
    angle, felt = _touch(at, long, out, line, np.full(len(line), UPPER[0]), UPPER[1])
    return max(float(np.max(felt * (angle - now))), 0.0)


def _lift(name, q, at, way, j, balls, yaw, upper=None):
    """How far it is swung (radians), and about which axis: out to what is under it, but for how near each line lay at rest; what
    is held out farther than it hung at rest falls back by its own weight, until it touches."""
    robe, rest, now, axis = _wants(name, q, at, way, j, balls, yaw)
    near = _near.get(name, np.zeros(len(robe)))
    lift = max(float((robe - near).max()), rest - max(float(near.max()), 0.0))
    if upper and name in SHOULDERS:
        lift = max(lift, GIVES * (_over(name, at, float(np.linalg.norm(way)), now, yaw, upper) - _under.get(name, 0.0)))
    still = _still.get(name, now)
    limp = (1.0 - HEAVY[name]) * (still - now) if name in HEAVY and now > still else 0.0
    return min(max(lift, limp), max(MOST - now, 0.0)), axis


def _yaw(q):
    ahead = qrot(q, np.array([0.0, 0.0, 1.0]))
    return float(np.arctan2(ahead[0], ahead[2]))


def balls_of(ch, arms, flute):
    """What the mask's fall goes over: the forearms and the paws, and the flute from its mouthpiece on: places, sizes, and how much each
    is felt (`behind<S>`: 1 for an arm the fall hangs behind)."""
    at, size, felt = [], [], []
    for s, bones in arms.items():
        elbow, wrist, middle = bones['fore' + s][1], bones['paw' + s][1], bones['tip' + s][1]
        tip = middle + qrot(bones['tip' + s][0], np.subtract(built.ARM[s][4], built.ARM[s][3]) * 0.75)
        for a, b, ra, rb, n in ((elbow, wrist, 0.105, 0.095, 5), (wrist, middle, 0.095, 0.095, 3), (middle, tip, 0.09, 0.075, 3)):
            for t in np.linspace(0.0, 1.0, n):
                at.append(a + (b - a) * t)
                size.append(ra + (rb - ra) * t)
                felt.append(1.0 - float(ch.v('behind' + s, 0.0)))
    middle, way = flute
    for t in np.linspace(-0.38, 0.38, 16):
        at.append(middle + way * t)
        size.append(0.035)
        felt.append(1.0)
    return np.array(at), np.array(size), np.array(felt)


def lying(ch):
    """How far the mask and the cape lie flat: {part: nought to one}; `late_mask` keeps the mask from it a little when he goes down."""
    down = ring.let_down(float(ch.v('sink', 0.0)))[1]
    return {part: max(down * (1.0 - float(ch.v('late_' + part, 0.0))), float(np.clip(ch.v('flat_' + part, 0.0), 0.0, 1.0))) for part in ('mask', 'cape')}


def drawn(ch):
    """How each piece is drawn in along the rest pose's axes: {bone: (3,)}, for those that are. (On the heap the cape lies thinner than on
    the floor: the mask comes down on it.)"""
    flat = lying(ch)
    thin = 0.68 + 0.32 * float(np.clip(ch.v('floor', 0.0), 0.0, 1.0))
    size = {n: np.asarray(BED[n][0]) * ([1.0, thin, 1.0] if n in ('cape', 'capeSL', 'capeSR') else 1.0) for n in BED}
    return {n: 1.0 + (size[n] - 1.0) * flat[_part(n)] for n, _, _, _ in HUNG if flat[_part(n)] > 0.0}


def _part(name):
    return 'cape' if name.startswith('cape') else 'mask'


def _capped(ground, ch):
    """The same where the cape lies on it too: what the mask comes down on."""
    x, z, _ = ch.v('bed_cape', BEDS['cape'])

    def over(p):
        return ground(p) + CAPE_HIGH * float(smooth(0.66, 0.36, np.hypot(p[0] - x, p[2] - z)))
    return over


def bedded(part, centre, ground):
    """A piece with nothing in it, lying: its middle at `centre` (left, ahead, degrees round), pressed flat, what hung from it let out
    along what is under it: {bone: (turn, place)}."""
    round_ = quat(UP, centre[2])
    world = {}
    for name, up, head, tail in HUNG:
        if _part(name) != part:
            continue
        size, high = BED[name]
        fold = euler(*FOLD.get(name, (0.0, 0.0, 0.0)))
        if up not in world:
            at = np.array([centre[0], 0.0, centre[1]])
            at[1] = ground(at) + high
            world[name] = (qmul(round_, fold), at)
            continue
        uq, up_at = world[up]
        at = up_at + qrot(uq, (head - HEAD[up]) * BED[up][0])
        at[1] = max(at[1], ground(at) + 0.6 * high)
        q = uq
        if name in LET_OUT:
            a = np.radians(OUT[name] + centre[2] + FOLD.get(name, (0.0, 0.0))[1])
            out = np.array([np.sin(a), 0.0, np.cos(a)])
            d = qrot(round_, (tail - head) * size)
            far = at + out * np.linalg.norm(d)
            far[1] = ground(far) + high
            to = far - at
            q = qmul(quat(np.cross(-UP, out), np.degrees(np.arctan2(to @ out, -to[1]) - np.arctan2(d @ out, -d[1]))), round_)
        world[name] = (qmul(q, fold), at)
    return world


def hung(ch, trunk, j, arms, flute, ground=None):
    """Every bone of the mask and the cape: {bone: (turn, place)}."""
    ride = float(ch.v('ride', 1.0))
    flat = lying(ch)
    sizes_ = drawn(ch)
    under = {'cape': ground, 'mask': _capped(ground, ch) if ground and flat['cape'] > 0.0 else ground}
    beds = {part: bedded(part, ch.v('bed_' + part, BEDS[part]), under[part]) for part in flat if flat[part] > 0.0}
    world = {}
    balls = balls_of(ch, arms, flute) if arms else NOTHING
    upper = {s: (arms[s]['arm' + s][1], arms[s]['fore' + s][1]) for s in arms} if arms else None
    stir = ch.v('stir')
    off = float(np.clip(ch.v('cape_off', 0.0), 0.0, 1.0))
    stands = ride * float(smooth(0.35, 0.0, ring.let_down(float(ch.v('sink', 0.0)))[1]))  # (a heap has no shoulders to lie on)
    for name, up, head, tail in HUNG:
        uq, up_at = world[up] if up in world else trunk[up]
        from_ = HEAD[up] if up in HEAD else REST[up]
        at = up_at + qrot(uq, (head - from_) * sizes_.get(up, 1.0) + ch.v(name + '_at'))
        if name.startswith('stir'):
            at = at + qrot(uq, np.array([0.0, 0.0, stir[int(name[-1]) - 1]]))
        if name in PUSHED:
            at = at + qrot(uq, np.array([0.0, 0.0, -PUSHED[name] * float(ch.v('swB', 0.0))]))
        q = qmul(uq, euler(*ch.v(name)))
        if name == 'cape' and off > 0.0:  # slipping from him, out and down behind to where it comes to lie
            x, z, _ = ch.v('bed_cape', BEDS['cape'])
            at = at + (np.array([x, BED['cape'][1], z]) - at) * off + np.array([0.0, 0.10, -0.24]) * np.sin(np.pi * off)
        if stands > 0.0 and name in AIMED:
            cq, cp = trunk['chest']
            lay_at = cp + qrot(cq, tail - REST['chest'])
            q = qmul(slerp(STILL, between(unit(qrot(q, tail - head)), unit(lay_at - at)), stands * AIMED[name]), q)
        if ride > 0.0 and name in OUT:
            yaw = _yaw(world['mask' if name.startswith('mask') else 'cape'][0])
            lift, axis = _lift(name, q, at, (tail - head) * sizes_.get(name, 1.0), j, balls, yaw, upper)
            if abs(lift * ride) > 1e-5:
                q = qmul(quat(axis, np.degrees(lift * ride)), q)
        t = flat[_part(name)]
        if t > 0.0:
            q1, at1 = beds[_part(name)][name]
            q, at = slerp(q, q1, t), at + (at1 - at) * t
        world[name] = (q, at)
    return world


BEDS = {'mask': (0.03, -0.02, 16.0), 'cape': (0.0, -0.06, -6.0)}  # where each lies on the heap
REST = {n: np.asarray(h, float) for n, _, h, _ in built.TRUNK}
_near = {}
_under = {}  # how far out the sleeve under each corner of the cape would hold it at rest
_still = {}  # how far out each length of the fall hangs at rest, radians from straight down


def _rested():
    """How far each line of the robe stands from each of them, or would lift it, as he stands at rest: so near it may lie."""
    from keykit import Channels
    still = {n: (np.array([0.0, 0.0, 0.0, 1.0]), h) for n, h in REST.items()}
    found = {}
    world = hung(Channels(ride=np.array(0.0)), still, ring.REST, None, None)
    for name, _, head, tail in HUNG:
        if name in OUT:
            q, at = world[name]
            near, _, now, _ = _wants(name, q, at, tail - head, ring.REST, NOTHING, 0.0)
            if name in HEAVY:
                _still[name] = now
            if name in SHOULDERS:
                upper = {s: (np.asarray(a[0], float), np.asarray(a[1], float)) for s, a in built.ARM.items()}
                _under[name] = _over(name, at, float(np.linalg.norm(tail - head)), now, 0.0, upper)
            found[name] = near if name.startswith('maskF') else np.maximum(near, 0.0)
    return found


_near.update(_rested())
