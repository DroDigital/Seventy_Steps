"""Round 125, a plant's skeleton grown by its species' rules (species.py): a trunk, its limbs, their branches and twigs, each a polyline
with a radius at each point, a level, the share of its parent it leaves from, and the phase its bough sways on in the wind. Game axes
(y up), metres, feet at the origin. Pure (mathutils only, from Blender's own Python): tubes.py makes the bark of it, cards.py the leaves.

2026-12-12: a trunk may part into two or three stems above a head's height (`fork` in its species' trunk: the stems are of level 0, as
thick as a trunk's and still in the wind as it is, and carry the limbs between them), and a crown is no longer even all round (`wild`,
0..1: its limbs longer to one side and shorter to the other, one of them a leader, a sector of it lost, their lengths freer).
"""
import math
import random
from mathutils import Matrix, Quaternion, Vector

UP = Vector((0.0, 1.0, 0.0))


class Branch:
    def __init__(self, level, parent=None, at=0.0):
        self.level = level
        self.parent = parent
        self.at = at  # the share along its parent it leaves from
        self.pts = []  # Vectors, foot to tip
        self.radii = []
        self.children = []
        self.phase = 0.0  # its bough's phase in the wind (0..1)
        self.reach0 = 0.0  # how far its foot is blown already (its parent's reach where it leaves)
        self.tip_len = None  # how far past its end its tip is drawn to a point, in radii (None: its species'); a parted trunk's is short, hidden in the crotch
        self.drawn = False  # it has bark (tubes.py): a tube if it is thick enough, a sprig if it holds leaves
        self.leafed = False  # a leaf card is held on it (cards.py)

    @property
    def length(self):
        return sum((self.pts[k + 1] - self.pts[k]).length for k in range(len(self.pts) - 1))

    def point(self, t):
        """(position, direction, radius) at share t of its length."""
        total = max(self.length, 1e-6)
        want = t * total
        for k in range(len(self.pts) - 1):
            seg = (self.pts[k + 1] - self.pts[k]).length
            if want <= seg or k == len(self.pts) - 2:
                u = 0.0 if seg < 1e-9 else min(1.0, want / seg)
                d = (self.pts[k + 1] - self.pts[k]).normalized() if seg > 1e-9 else UP.copy()
                return self.pts[k].lerp(self.pts[k + 1], u), d, self.radii[k] + (self.radii[k + 1] - self.radii[k]) * u
            want -= seg
        return self.pts[-1].copy(), UP.copy(), self.radii[-1]

    def walk(self):
        yield self
        for c in self.children:
            yield from c.walk()


def perpendicular(d):
    """A unit vector at right angles to d."""
    a = Vector((1.0, 0.0, 0.0)) if abs(d.x) < 0.9 else Vector((0.0, 0.0, 1.0))
    return d.cross(a).normalized()


def turned(d, down, around):
    """d tilted `down` radians from itself, then turned `around` radians about itself (a child leaving its parent)."""
    p = perpendicular(d)
    tilt = Quaternion(p, down) @ d
    return (Quaternion(d, around) @ tilt).normalized()


def shape_of(kind, t):
    """How long a child leaving at share t of its parent is, by the crown's shape (Weber and Penn's)."""
    if kind == 'conical':
        return 0.2 + 0.8 * (1 - t)
    if kind == 'spherical':
        return 0.2 + 0.8 * math.sin(math.pi * t)
    if kind == 'hemispherical':
        return 0.2 + 0.8 * math.sin(0.5 * math.pi * t)
    if kind == 'cylindrical':
        return 1.0
    if kind == 'tapered':
        return 0.5 + 0.5 * t
    if kind == 'flame':
        return t / 0.7 if t <= 0.7 else (1 - t) / 0.3
    if kind == 'inverse':
        return 1 - 0.8 * t
    if kind == 'vase':
        return 0.4 + 0.6 * t
    return 1.0


def bend(d, rng, gnarl, tropism, droop_tip=0.0, t=0.0):
    """The next segment's heading: a wander of `gnarl` radians, drawn up (tropism > 0) or down (< 0) toward the sky."""
    p = perpendicular(d)
    q = Quaternion(d, rng.uniform(0, math.tau)) @ p
    d = (Quaternion(q, rng.gauss(0, gnarl)) @ d).normalized()
    pull = tropism + droop_tip * t * t
    return (d + UP * pull).normalized() if abs(pull) > 1e-6 else d


def grow_branch(b, start, heading, length, r0, r1, segs, rng, gnarl, tropism, droop_tip=0.0, twist=0.0):
    """Lays b's points: from `start` along `heading`, `segs` segments of a wandering, tropic path, tapering r0 to r1."""
    pos, d = start.copy(), heading.normalized()
    b.pts, b.radii = [pos.copy()], [r0]
    step = length / segs
    for k in range(segs):
        t = (k + 1) / segs
        d = bend(d, rng, gnarl, tropism, droop_tip, t)
        if twist:
            d = (Quaternion(UP, twist * step) @ d).normalized()
        pos = pos + d * step
        b.pts.append(pos.copy())
        b.radii.append(r0 + (r1 - r0) * t ** 0.85)


class Wild:
    """How uneven one plant's crown is (its species' `wild`, 0..1): the side it has grown toward, the sector it has lost."""

    def __init__(self, rng, w):
        self.w = w
        a = rng.uniform(0, math.tau)
        self.bias = Vector((math.cos(a), 0.0, math.sin(a)))
        self.side = w * rng.uniform(0.25, 0.5)  # limbs toward `bias` this much longer, those away as much shorter
        g = rng.uniform(0, math.tau)
        self.gap = Vector((math.cos(g), 0.0, math.sin(g))) if rng.random() < w else None  # a sector of the crown lost (a bough fallen, a neighbour's shade)
        self.gap_cos = math.cos(math.radians(rng.uniform(28, 46)))
        self.band = rng.uniform(0.0, 0.6)  # a whorled conifer loses its sector over a band of its height only

    def lost(self, flat, t, whorled, rng):
        if self.gap is None or flat.dot(self.gap) < self.gap_cos:
            return False
        if whorled and not (self.band <= t <= self.band + 0.4):
            return False
        return rng.random() < 0.8


def top_of(trunk):
    """The highest point of a plant's trunk and stems."""
    return max((b.pts[-1] for b in trunk.walk() if b.level == 0), key=lambda p: p.y)


def grow(spec, seed):
    """A species' skeleton (its trunk Branch, the rest hung from it), for variant `seed`."""
    rng = random.Random(seed)
    h = spec['height'] * rng.uniform(0.9, 1.1)
    tr = spec['trunk']
    trunk = Branch(0)
    if tr.get('leeward'):  # bent by the wind toward +x, its limbs all that way (the game turns it to its realm's wind)
        lean = (Quaternion(perpendicular(UP), tr['lean'] * rng.uniform(0.85, 1.15)) @ UP).normalized()
    else:
        lean = Quaternion(perpendicular(UP), rng.gauss(0, tr.get('lean', 0.05))) @ UP
        lean = (Quaternion(UP, rng.uniform(0, math.tau)) @ lean).normalized()
    full = h * tr['length'] + 0.25
    r0, r1 = tr['radius'], tr['radius'] * tr.get('tip', 0.25)
    segs, gnarl, tropism = tr.get('segs', 8), tr.get('gnarl', 0.05), tr.get('tropism', 0.08)
    fk = tr.get('fork')
    share = 1.0
    if fk and rng.random() < fk.get('chance', 0.5):
        share = max(rng.uniform(*fk.get('at', (0.45, 0.7))), 2.6 / full)  # never lower than a head: a stem leaves the trunk's collider as it leans out
        share = share if share <= 0.9 else 1.0  # (too short a trunk to part above one)
    start = Vector((0.0, -0.25, 0.0))
    trunk.phase = 0.0
    trunk.lee = 0.0 if tr.get('leeward') else rng.uniform(0, math.tau)
    stems = []
    if share < 1.0:
        r_fork = r0 + (r1 - r0) * share ** 0.85
        grow_branch(trunk, start, lean, full * share, r0, r_fork, max(2, round(segs * share)), rng, gnarl, tropism, twist=tr.get('twist', 0.0))
        trunk.tip_len = 0.35
        d = (trunk.pts[-1] - trunk.pts[-2]).normalized()
        n = rng.randint(*fk.get('stems', (2, 2)))
        around = rng.uniform(0, math.tau)
        rest = max(full * (1 - share), 0.35 * full)
        for i in range(n):
            out = math.radians(rng.uniform(*fk.get('spread', (18, 34)))) * (0.55 if i == 0 else 1.0)  # one stem leads, nearer the trunk's own line
            stem = Branch(0, trunk, 1.0)
            heading = turned(d, out, around + i * math.tau / n + rng.gauss(0, 0.3))
            thick = r_fork * (0.8 if n == 2 else 0.68) * (1.0 if i == 0 else rng.uniform(0.8, 0.95))
            grow_branch(stem, trunk.pts[-1] - d * r_fork * 0.3, heading, rest * (1.0 if i == 0 else rng.uniform(0.7, 0.95)) * 1.08, thick, max(r1 * 0.75, 0.02),
                        max(3, round(segs * (1 - share)) + 1), rng, gnarl * 1.5, max(tropism, 0.07), tr.get('droopTip', 0.0), twist=tr.get('twist', 0.0))
            stem.lee = trunk.lee
            trunk.children.append(stem)
            stems.append(stem)
    else:
        grow_branch(trunk, start, lean, full, r0, r1, segs, rng, gnarl, tropism, tr.get('droopTip', 0.0), twist=tr.get('twist', 0.0))
    levels = spec['levels']
    wild = Wild(rng, spec['wild']) if spec.get('wild') else None
    if stems:
        total = sum(b.length for b in stems)
        for b in stems:
            _children(b, levels, 0, rng, h, wild, scale=b.length / total * 1.2, start=rng.uniform(0.12, 0.3), plen=full * 0.72)
        low = max(0.6, 2.3 / trunk.length)
        if levels and low < 0.95 and rng.random() < 0.35:  # and now and then one bough from the trunk below where it parts
            _children(trunk, levels, 0, rng, h, None, count=1, start=low, plen=full * 0.6)
    else:
        _children(trunk, levels, 0, rng, h, wild)
    return trunk, h


def _children(parent, levels, depth, rng, h, wild=None, scale=1.0, start=None, plen=None, count=None):
    """parent's children by `levels[depth]`, and theirs. For a trunk's stems: `scale` the share of the limbs this one carries, `start` where
    they begin along it, `plen` the length a limb's own is a share of; `count` that many and no other."""
    if depth >= len(levels):
        return
    lv = levels[depth]
    if start is not None:
        lv = dict(lv, start=start)
    n = lv['count']
    n = count if count is not None else max(0, int(round(n * scale * (1.0 if lv.get('exact') else rng.uniform(0.85, 1.15)))))  # (`exact`: every whorl whole)
    whorl = lv.get('whorl', 0)  # children in whorls of this many (a conifer's), else one at a time in a spiral
    angle = rng.uniform(0, math.tau)
    lee = getattr(parent, 'lee', None) if lv.get('lee') else None  # a wind-bent tree's limbs all to its lee side
    plen = parent.length if plen is None else plen
    leader = rng.randrange(n) if wild and n else -1  # one limb outgrows the rest
    for k in range(n):
        if whorl:
            ring = k // whorl
            rings = max(1, math.ceil(n / whorl))
            t = lv['start'] + (1 - lv['start']) * (ring + rng.uniform(0.0, lv.get('ragged', 0.25))) / rings  # (`ragged`: how far the boughs of one whorl leave the trunk apart, in shares of the way to the next)
            if 'top' in lv:  # its last whorl leaves the trunk there
                t = lv['start'] + (lv['top'] - lv['start']) * (ring + rng.uniform(0.0, lv.get('ragged', 0.25))) / max(1, rings - 1)
            around = angle + (k % whorl) * math.tau / whorl + ring * 0.7 + rng.gauss(0, 0.2)
        else:
            t = lv['start'] + (1 - lv['start']) * (k + rng.uniform(0.2, 0.8)) / max(n, 1)
            angle += math.radians(lv.get('rotate', 137.5)) + rng.gauss(0, 0.3)
            around = angle
        if lee is not None:
            around = lee + rng.uniform(-lv['lee'], lv['lee'])
        t = min(0.98, t)
        at, d, pr = parent.point(t)
        down = math.radians(lv['down'] + rng.gauss(0, lv.get('downVar', 8)))
        if lv.get('downTaper'):  # the higher a conifer's whorl, the more it points up
            down -= math.radians(lv['downTaper']) * t
        heading = turned(d, down, around)
        base = h * lv['absLength'] if 'absLength' in lv else plen * lv['length']  # a bush's stems are as long as it stands, not as its stub of a trunk
        length = base * shape_of(lv.get('shape', 'spherical'), t) * rng.uniform(0.8, 1.2)
        if wild:
            flat = Vector((heading.x, 0.0, heading.z))
            flat = flat.normalized() if flat.length > 1e-6 else wild.bias
            if n >= 5 and wild.lost(flat, t, bool(whorl), rng):
                continue
            length *= (1 + wild.side * flat.dot(wild.bias)) * rng.uniform(1 - 0.25 * wild.w, 1 + 0.25 * wild.w) * (1 + 0.35 * wild.w if k == leader else 1.0)
        if lv.get('maxLength'):
            length = min(length, lv['maxLength'] * h)
        if length < 0.08:
            continue
        b = Branch(depth + 1, parent, t)
        r0 = min(pr * lv.get('ratio', 0.6), pr * 0.92)
        segs = max(2, int(math.ceil(length / lv.get('step', 0.7))))
        grow_branch(b, at, heading, length, r0, max(0.006, r0 * lv.get('tip', 0.2)), segs, rng, lv.get('gnarl', 0.15), lv.get('tropism', 0.0), lv.get('droopTip', 0.0))
        b.phase = (parent.phase + rng.uniform(0.15, 0.85)) % 1.0 if depth == 0 else (parent.phase + rng.uniform(-0.08, 0.08)) % 1.0
        parent.children.append(b)
        _children(b, levels, depth + 1, rng, h)  # (the crown's unevenness is its limbs': what they carry grows as it did)
