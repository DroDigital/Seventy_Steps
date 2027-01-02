"""
The gug's originals where they lie on it (tools/creatures/wear.py): the ape's trunk, its arms straightened, without its head and what was past the fork; the
one forearm four times, each finger spread about its knuckle; the head; and the ape's own fur on what the code drew where its head came off. The talons are the
middle finger's own, the best of them, on every finger, and the fangs the great one that was measured, as gug_paw.py and gug_face.py made them of it; the eyes
and the stone are the repository's own.
"""

from __future__ import annotations

import numpy as np

import gug_body as gb
import gug_face as face
import gug_field as field
import gug_paw as paw
import last_build
from tripo_shaped import ellipsoid
from wear_bodies import Body
from wear_laid import laid_by, original
from wear_pelt import Pelt
from wear_set import Lacking, but_for
from wear_source import Carried, Source

HANDMADE = ('stone',)  # of the circles they “once reared”: its own grey rock, not to go with what is about it
NEAR = 0.10  # metres past where a piece was cut that it is still laid
ROOT, LONG = np.array([0.056, 0.212, 0.120]), 0.212  # the middle finger's own talon (gug_paw.py, `talon_line`): its root, its length, straight down
STOUT = 1.18  # and how much stouter it was made
OWN = face.GREAT[1]  # the great fang the others are of (gug_face.py)
FEW = 4000  # points of a talon or a fang its place is told by
BARE, NIGH = 0.04, 0.08  # metres off everything generated from which its skin is the code's; and off its own flank within which that is worn, not the other's
OPEN = 65.0  # degrees either side of straight ahead that its throat goes: over it was the ape's face
BACK = ('gug', 180, (-0.16, 0.16, 0.42, 0.72), -90)  # the long fur of the ape's back: the best there is of it (wear_swatch.py), and what its great arms have
THROAT = np.array([0.0, 4.06, 0.62]), gb.unit((0.0, 0.83, -0.56)), 3.30  # its foot, the way it goes up, and from how high on the ape's chest its fur is


def _trunk():
    """The ape less its head and its forearms, and the flank that was joined to the other's mirror image, that of the other."""
    b = gb.body('trunk')
    P = gb.straighten(b.P)
    mid = P[b.T].mean(1)
    head = (mid[:, 1] > 3.70) & (np.abs(mid[:, 0]) < 1.15) & (ellipsoid(mid, field.DOME['at'], field.DOME['half']) > NEAR)
    past = np.zeros(len(mid), bool)
    for s in (1.0, -1.0):
        past |= gb.is_arm(mid, s) & ((mid * [s, 1.0, 1.0] - field.ELBOW['at']) @ gb.LOWER > field.ELBOW['long'] + NEAR)
    keep = ~head & ~past
    low, high = field.HAUNCH['y'][0], field.HAUNCH['y'][-1]
    flank = keep & (np.abs(mid[:, 0]) > field.HAUNCH['x'][0]) & (mid[:, 1] > low) & (mid[:, 1] < high) & (mid[:, 2] > field.HAUNCH['z'][1])
    own, other = Source('gug', P, b.T[keep], b.UV[keep]), Source('gug', P * [-1.0, 1.0, 1.0], b.T[flank][:, ::-1], b.UV[flank][:, ::-1])
    return [own, Lacking(other, lambda q: own.rough(q) < NIGH)]


def _fur(sk, upper, others):
    """What the code drew of its skin where the ape's head came off, its arms were filled out and the forks were closed, in the ape's own fur: the nape, the
    shoulders and the elbows in what grew over them there, the throat in that of its breast. Not where the `others` lie: its paws,
    and its fangs, which the code made too, in the great one's picture."""
    d = last_build.mesh('gug')
    P, T = d['pos0'].astype(float), d['tris0'].astype(int)
    T = T[(d['bi0'][T[:, 0], 0] != sk.index('stone')) & (P[T].mean(1)[:, 1] > 2.6)]
    flat = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
    area, r = np.linalg.norm(flat, axis=1), np.random.default_rng(3)
    who = r.choice(len(T), 80000, p=area / area.sum())
    q, n = np.einsum('nk,nkd->nd', r.dirichlet(np.ones(3), len(who)), P[T[who]]), flat[who] / area[who, None]
    bare = np.min([s.asked(q, n)[0] for s in upper] + [s.rough(q) for s in others], 0) > BARE
    q, n = q[bare], n[bare]
    b = gb.body('trunk')
    ape = Source('gug', gb.straighten(b.P), b.T, b.UV)
    foot, up, breast = THROAT
    ahead = (np.abs(np.degrees(np.arctan2(q[:, 0], q[:, 2] - field.NAPE['at'][2]))) < OPEN) & (np.abs(q[:, 0]) < 0.75)
    ask, way = q.copy(), n.copy()
    ask[ahead] = np.stack([q[ahead, 0], breast + (q[ahead] - foot) @ up, np.full(int(ahead.sum()), 0.75)], 1)
    way[ahead] = [0.0, 0.0, 1.0]
    at, share, _ = ape.near(ask, way)
    return Carried(ape, q, n, np.einsum('nk,nkd->nd', share, ape.tri[at]), ape.N[at])


def _locks(p, _):
    """Which way its fur lies: down it, outward over the neck and the shoulders, and along the great arms to the fork."""
    s = np.where(p[:, :1] < 0.0, [[-1.0, 1.0, 1.0]], [[1.0, 1.0, 1.0]])
    arm = np.clip((np.abs(p[:, :1]) - 1.0) / 0.4, 0.0, 1.0)
    return (1.0 - arm) * s * [0.5, -1.0, -0.2] + arm * s * gb.LOWER


def _finger(name, p):
    """Whether points of the forearm as generated are this finger's."""
    q, w = paw.stout(p), paw.FINGERS[name]
    return (q[:, 0] > w['x'][0]) & (q[:, 0] < w['x'][1]) & (q[:, 1] < (0.80 if name == 'little' else paw.TOP)) & (q[:, 1] > w['end'][1] - 0.012)


def _hand(p):
    """And whether they are of the palm, the thumb or the arm."""
    q = paw.stout(p)
    thumb = (q[:, 0] < -0.25) & (q[:, 1] < 0.85) & ((q - paw.THUMB['end']) @ gb.unit((0.12, 1.0, -0.25)) < -0.01)
    return ((q[:, 1] > np.where(q[:, 0] > 0.255, 0.70, 0.585)) | (q[:, 0] < -0.215)) & ~thumb


def _three(a, b):
    """How far in a round thing goes at the way (a, b) out of its middle when it is made with three sides, one of whose edges is at -b."""
    turn = np.arctan2(a, -b)
    return 0.5 / np.cos(np.mod(turn + np.pi / 3, 2 * np.pi / 3) - np.pi / 3)


def _claw(p, end, way, palm, long):
    """The middle finger's talon turned half round, bent further and set in the end of a finger (gug_paw.py, `talon`)."""
    line, hook = paw.talon_line(), np.radians(paw.HOOK)
    r = (p - ROOT) / LONG
    u, side = -r[:, 1], r[:, 0]
    middle = np.interp(u, [t for t, _ in line['rings']] + [1.0], line['middles'] + [line['tip']]) - line['middles'][0]
    off = -r[:, 2] - line['middles'][0] - middle
    stout = STOUT * _three(side, off)
    palm = gb.unit(palm - (np.asarray(palm) @ way) * way)
    a = hook * u
    along = np.sin(a)[:, None] * way + (1.0 - np.cos(a))[:, None] * palm
    out = np.cos(a)[:, None] * palm - np.sin(a)[:, None] * way
    return end + long * (along / hook + (middle + stout * off)[:, None] * out + (stout * side)[:, None] * np.cross(way, palm))


def _claws():
    """Where each finger's is set, in the paw's own frame: (its root, its way, the way it hooks, its length)."""
    out = []
    for name, f in paw.FINGERS.items():
        way = paw._turn(f['spread']) @ gb.unit((0.0, -0.95, 0.32))
        out.append((paw.spread(name, f['end']) - 0.030 * way, way, (0.0, 0.0, 1.0), f['talon'] + 0.030))
    way = gb.unit(paw.THUMB['way'])
    return out + [(np.asarray(paw.THUMB['end']) - 0.030 * way, way, (0.55, 0.0, 0.83), paw.THUMB['talon'] + 0.030)]


def _paw(which, s):
    """One of the four forearms."""
    arm = original('gug_arm', gb.ARM)
    stand = lambda p: gb.placed(which, s, p)  # noqa: E731
    own = lambda p: (p[:, 0] > -0.005) & (p[:, 0] < 0.112) & (p[:, 1] < 0.215) & (p[:, 2] > 0.04)  # noqa: E731
    out = [laid_by(arm, lambda p: stand(paw.stout(p)), keep=_hand)]
    out += [laid_by(arm, lambda p, n=n: stand(paw.spread(n, paw.stout(p))), 10000, lambda p, n=n: _finger(n, p)) for n in paw.FINGERS]
    return out + [laid_by(arm, lambda p, c=c: stand(_claw(p, *c)), FEW, own) for c in _claws()]


def _frame(way):
    """A fang's own frame (gug_face.py, `fang`): along it, across it, out."""
    way = gb.unit(way)
    out = gb.unit(np.cross(way, (0.0, 0.0, 1.0)))
    return np.stack([way, np.cross(way, out), out])


def _fangs():
    """The great fang in the place of each."""
    (a, b), out = np.asarray(field.FANGS[0]), []
    each = [(root, way, long) for _, root, way, long in face.GREAT]
    for s, row in face.SMALL.items():
        for y, long in row:
            x, z = face.lip(y)
            each.append(((s * (x + 0.015), y, z - 0.045), (-0.50 * s, 0.25 if y < 0.5 else -0.25, 0.80), long + 0.045))
    _, root, way, long = OWN
    for at, to, size in each:
        lay = lambda p, at=at, to=to, size=size: gb.HEAD_AT + at + size / long * (p - root) @ _frame(way).T @ _frame(to)  # noqa: E731
        out.append(laid_by(original('gug_head', gb.HEAD), lay, FEW, lambda p: ((p > a) & (p < b)).all(1)))
    return out


def _head():
    b = gb.body('head')
    mid = b.P[b.T].mean(1)
    bitten = np.any([((mid > a) & (mid < c)).all(1) for a, c in np.asarray(field.FANGS)], 0)
    return Source('gug_head', b.P + gb.HEAD_AT, b.T[~bitten], b.UV[~bitten])


def _eyes(q):
    """Whether places are on one of its eyes."""
    on = np.zeros(len(q), bool)
    for s in (1.0, -1.0):
        d = q - gb.HEAD_AT - np.array(face.EYE['at']) * [s, 1.0, 1.0]
        far = np.linalg.norm(d, axis=1)
        on |= (np.abs(far / face.EYE['round'] - 0.955) < 0.055) & (d @ gb.unit(np.array(face.EYE['look']) * [s, 1.0, 1.0]) > -0.45 * face.EYE['round'])
    return on


def laid(mod, sk):
    paws = [part for s in (1.0, -1.0) for which in 'AB' for part in _paw(which, s)]
    upper = _trunk() + [_head()]
    fangs = _fangs()
    body = but_for(Body(upper + paws + [_fur(sk, upper, paws + fangs)] + fangs, mod.HEIGHT), _eyes)
    body.laid.pelts = [Pelt(BACK, gb.GROWN, _locks, 0.45, of=(0, 1), all_of=(len(upper) + len(paws),), seed=2)]
    return body
