"""How his hands close on what they hold: the turn of each of a glove's sixteen joints (gloves.py `joints`) for a relaxed hand, an open one, a fist, and one closed on each thing
the game puts in it, found by letting each finger curl until it lies on the thing (grip.py says where that is). A weapon lies in his fist at whatever slant his wrist likes best, so
the fingers are closed on it at four (`grip.TILTS`), and once more over the knob under his palm. bake.py writes them for src/render/playerHands.ts, which goes from one to the
next a finger at a time.
"""
import os
import sys

import numpy as np
from scipy.optimize import minimize

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, '..')]
import gloves as G  # noqa: E402
import grip  # noqa: E402
from frame import mat_to_quat  # noqa: E402
from model_revolver import BESIDE, STOCK, TRIGGER  # noqa: E402

DEG = np.pi / 180
MOST = {'index': (88, 104, 62), 'middle': (90, 106, 64), 'ring': (92, 106, 64), 'little': (94, 104, 62)}  # how far a finger's joints bend, degrees
SOFT = 0.0030  # metres leather and palm give


def rx(a):
    return about((1, 0, 0), a)


def rz(a):
    return about((0, 0, 1), a)


def about(axis, a):
    """A turn of `a` degrees about an axis."""
    x, y, z = np.asarray(axis, float) / np.linalg.norm(axis)
    c, s = np.cos(a * DEG), np.sin(a * DEG)
    k = np.array([[0, -z, y], [z, 0, -x], [-y, x, 0]])
    return np.eye(3) + s * k + (1 - c) * k @ k


def gap(a, b, c, d, half=9.0):
    """The least distance between the segment a-b and the line (or the length `half` either way of it) through c along d."""
    t = np.linspace(0, 1, 13)[:, None]
    p = a + (b - a) * t - c
    s = np.clip(p @ d, -half, half)
    return np.linalg.norm(p - s[:, None] * d, axis=1).min()


class Thing:
    """What is held, as a round bar in the right hand's frame (a left hand is solved as its mirror)."""

    def __init__(self, at, along, r, half=9.0):
        self.at, self.along, self.r, self.half = np.asarray(at, float), np.asarray(along, float) / np.linalg.norm(along), r, half
        if self.along[2] < 0:
            self.along = -self.along

    def clear(self, a, b):
        """Metres between the segment a-b and the thing's face."""
        return gap(a, b, self.at, self.along, self.half) - self.r


class Knob:
    """What a palm lies over (the right hand's frame): a round head of radius `r`, its middle `up` metres back into the palm from `at`, and the stick of radius `stem` going down out of
    the hand along `along`."""

    def __init__(self, at, along, r, stem, up=0.0):
        self.along = np.asarray(along, float) / np.linalg.norm(along)
        self.at, self.r, self.stem = np.asarray(at, float) - self.along * up, r, stem

    def clear(self, a, b):
        p = a + (b - a) * np.linspace(0, 1, 13)[:, None] - self.at
        s = p @ self.along
        off = np.linalg.norm(p - s[:, None] * self.along, axis=1)
        return min((np.hypot(off, s) - self.r).min(), np.where(s > 0, off - self.stem, np.hypot(off, s) - self.stem).min())


def finger(name, palm, thing, close=1.0, spread=0.0, share=0.75, straight=()):
    """The three turns of a finger that closes on `thing`; `share`: how far it curls about the bar rather than square to itself."""
    p = [np.array(v) for v in G.DIGITS[name]]
    lengths = [p[k + 1] - p[k] for k in range(3)]
    f = lengths[0] / np.linalg.norm(lengths[0])
    own = np.array([0, 0, 1.0]) - f * f[2]
    axis = own / np.linalg.norm(own)
    if thing is not None:
        a = palm.T @ thing.along
        axis = axis * (1 - share) + a * share
        axis /= np.linalg.norm(axis)
    base = palm @ (p[0] - np.array([0, -0.004, 0])) + np.array([0, -0.004, 0])
    turns, m, at = [], palm @ rx(spread), base
    for k in range(3):
        most = MOST[name][k] * close
        ang = most
        if name in straight:
            ang = (12, 14, 6)[k]
        elif thing is not None:
            for ang in np.arange(0, most + 0.01, 1.0):
                end = at + m @ about(axis, ang) @ lengths[k]
                if thing.clear(at if k else at + (end - at) * 0.3, end) < (G.THICK[name][k] + G.THICK[name][k + 1]) / 2 - SOFT:
                    break
        t = about(axis, ang)
        turns.append(rx(spread) @ t if k == 0 else t)
        m = m @ t
        at = at + m @ lengths[k]
    return turns, at


def reaching(name, palm, to, bends, spread=0.0, pad=0.62):
    """A finger laid on the point `to` with its last joint (so far along it: `pad`), as near these bends as that allows: the one on a trigger."""
    p = [np.array(v) for v in G.DIGITS[name]]
    lengths = [p[k + 1] - p[k] for k in range(3)]
    f = lengths[0] / np.linalg.norm(lengths[0])
    axis = np.array([0, 0, 1.0]) - f * f[2]
    axis /= np.linalg.norm(axis)
    base = palm @ (p[0] - np.array([0, -0.004, 0])) + np.array([0, -0.004, 0])

    def chain(v):
        m, at, turns = palm @ rx(v[3]), base, []
        for k in range(3):
            t = about(axis, v[k])
            turns.append(rx(v[3]) @ t if k == 0 else t)
            m = m @ t
            at, last = at + m @ lengths[k], at
        inner = m @ np.cross(f, axis) * -1.0
        return turns, last + (at - last) * pad + inner * (G.THICK[name][3] - SOFT * 0.5)

    def cost(v):
        off = chain(v)[1] - to
        return 1.5e6 * (off @ off) + 0.004 * sum((v[k] - bends[k]) ** 2 for k in range(3)) + 0.012 * (v[3] - spread) ** 2 + sum(max(0, -v[k] - 8) ** 2 for k in range(3))
    best = minimize(cost, [*bends, spread], method='Nelder-Mead', options={'maxiter': 4000, 'xatol': 1e-3, 'fatol': 1e-7}).x
    return chain(best)


def thumb(palm, thing, along=0.020, tip=None, start=None):
    """The thumb laid over what the fingers hold (`tip`: a point it goes to instead): (its root's turn, its two joints', what it was found at: the `start` for one that is to be near it)."""
    p = [np.array(v) for v in G.DIGITS['thumb']]
    lengths = [p[k + 1] - p[k] for k in range(3)]
    root = palm @ (p[0] - np.array([0, -0.004, 0])) + np.array([0, -0.004, 0])
    bend = np.cross(lengths[1], [1.0, 0.1, -0.35])
    bend /= np.linalg.norm(bend)

    def chain(v):
        b = about(v[:3] + 1e-9, np.linalg.norm(v[:3]) / DEG)
        t0, t1 = about(bend, v[3]), about(bend, v[4])
        m = palm @ b
        a = root + m @ lengths[0]
        c = a + m @ t0 @ lengths[1]
        return b, t0, t1, a, c, c + m @ t0 @ t1 @ lengths[2]

    def cost(v):
        *_, a, c, e = chain(v)
        out = 0.35 * (v[:3] @ v[:3]) * 0.01 + 0.0000012 * (v[3] ** 2 + v[4] ** 2)
        out += 0.0004 * (max(0, v[3] - 55) ** 2 + max(0, v[4] - 60) ** 2 + max(0, -v[3] - 5) ** 2 + max(0, -v[4] - 5) ** 2)
        if tip is not None:
            if isinstance(thing, Knob):
                out += sum(900 * max(0.0, G.THICK['thumb'][2] - SOFT - thing.clear(u, v2)) ** 2 for u, v2 in ((a, c), (c, e)))
            return out + 400 * ((e - tip) @ (e - tip))
        r = thing.r + G.THICK['thumb'][2] - SOFT
        q = e - thing.at
        s = q @ thing.along
        off = q - s * thing.along
        out += 300 * (np.linalg.norm(off) - r - 0.004) ** 2 + 60 * (s - along) ** 2  # its pad on the bar
        want = np.array([1.0, 0, 0]) - thing.along * thing.along[0]
        want /= np.linalg.norm(want)
        side = off / max(np.linalg.norm(off), 1e-6)
        out += 0.02 * (1 - side @ (want * 0.9 + 0.43 * np.cross(thing.along, want)))  # on the far side of it from the palm
        for u, v2 in ((a, c), (c, e)):
            out += 900 * max(0.0, G.THICK['thumb'][2] - SOFT - thing.clear(u, v2)) ** 2
        return out
    starts = ([0, 0, 0.01, 20, 20], [0.3, 0.2, 0.3, 30, 30], [-0.3, 0.3, 0.5, 20, 30]) if start is None else (start,)
    best = min((minimize(cost, x0, method='Nelder-Mead', options={'maxiter': 2600, 'xatol': 1e-4, 'fatol': 1e-9}) for x0 in starts), key=lambda r: r.fun)
    b, t0, t1, *_ = chain(best.x)
    return b, t0, t1, best.x


def closed(palm, thing, close=1.0, straight=(), along=0.020, tip=None, share=0.75, spreads=(3, 1, -1, -3), start=None, found=None):
    """The whole hand closed on a thing. `start`: how the thumb begins to look for its place; `found`: a list it says there where that was."""
    fingers = [finger(d, palm, thing, close, s, share, straight)[0] for d, s in zip(G.ORDER, spreads)]
    b, t0, t1, x = thumb(palm, thing, along=along, tip=tip, start=start)
    if found is not None:
        found.append(x)
    return [palm, b, *[t for f in fingers for t in f], t0, t1]


def loose(bends, spread, thumb_at, palm=None):
    """An empty hand: the bends of each finger's joints, degrees."""
    out = [np.eye(3) if palm is None else palm, about((0.4, -0.5, 0.75), thumb_at[0])]
    for d, b, s in zip(G.ORDER, bends, spread):
        out += [rx(s) @ rz(b[0]), rz(b[1]), rz(b[2])]
    return out + [about((0.75, 0.2, 0.6), thumb_at[1]), about((0.75, 0.2, 0.6), thumb_at[2])]


LAY = rx(grip.LAY[0]) @ rz(grip.LAY[1])  # how a palm lies on what crosses it, at the wrist
HANDLES = {'cane': 0.0160, 'axe': 0.0155, 'razor': 0.0135, 'cutlass': 0.0145, 'rapier': 0.0140}
HEADS = {'cane': (0.0300, 0.0190, 0.0), 'cutlass': (0.0190, 0.0170, 0.012), 'axe': (0.0240, 0.0170, 0.004)}  # what is under his palm where he leans on one: its head's radius, the stem's, and how far the head's middle is above grip.KNOBS (model_arms.py)


def slanted(name, at, r, along=0.022):
    """{`name:0..3`}: a hand closed on a round grip lying in it at each of grip.TILTS, the thumb going from the one to the next and not by another way about."""
    out, found = {}, []
    order = sorted(range(len(grip.TILTS)), key=lambda i: abs(grip.TILTS[i] - 35))  # (found first where a grip mostly lies, then outward from there)
    seen = {}
    for i in order:
        near = min(seen, key=lambda j: abs(j - i)) if seen else None
        out[f'{name}:{i}'] = closed(LAY, Thing(at, -grip.fist(grip.TILTS[i])[:, 1], r), along=along, start=None if near is None else seen[near], found=found)
        seen[i] = found[-1]
    return {f'{name}:{i}': out[f'{name}:{i}'] for i in range(len(grip.TILTS))}


def draped(name, palm, thing, want, spread=0.0):
    """A finger let down over the round head of a stick: bent at all its joints alike, as near to `want` as leaves its two last bones lying on the thing and none of it in it."""
    p = [np.array(v) for v in G.DIGITS[name]]
    lengths = [p[k + 1] - p[k] for k in range(3)]
    f = lengths[0] / np.linalg.norm(lengths[0])
    axis = np.array([0, 0, 1.0]) - f * f[2]
    axis /= np.linalg.norm(axis)
    base = palm @ (p[0] - np.array([0, -0.004, 0])) + np.array([0, -0.004, 0])
    half = [(G.THICK[name][k] + G.THICK[name][k + 1]) / 2 - SOFT for k in range(3)]

    def chain(v):
        m, at, turns, gaps = palm @ rx(v[3]), base, [], []
        for k in range(3):
            t = about(axis, v[k])
            turns.append(rx(v[3]) @ t if k == 0 else t)
            m = m @ t
            end = at + m @ lengths[k]
            gaps.append(thing.clear(at + (end - at) * (0.3 if k == 0 else 0.0), end) - half[k])
            at = end
        return turns, gaps

    def cost(v):
        gaps = chain(v)[1]
        out = sum((min(0.0, g) / 0.0012) ** 2 for g in gaps) + (max(0.0, gaps[2]) / 0.003) ** 2 + (max(0.0, gaps[1]) / 0.012) ** 2
        return out + sum(((v[k] - want[k]) / (22, 18, 14)[k]) ** 2 for k in range(3)) + ((v[3] - spread) / 5) ** 2 + sum((max(0, v[k] - MOST[name][k]) / 2) ** 2 + (min(0, v[k]) / 2) ** 2 for k in range(3))
    starts = ([*want, spread], [want[0] + 20, want[1] - 15, want[2] - 10, spread], [want[0] - 20, want[1] + 15, want[2] + 10, spread])
    return chain(min((minimize(cost, x, method='Nelder-Mead', options={'maxiter': 3000, 'xatol': 1e-3, 'fatol': 1e-6}) for x in starts), key=lambda r: r.fun).x)[0]


def leaning(w):
    """A palm over the head of a stick, the fingers let down over the front of it and the thumb along its side."""
    r, stem, up = HEADS[w]
    down = -grip.palm()[:, 1]
    knob = Knob(grip.PALM, down, r, stem, up)
    side = np.array([0.42, -0.30, 0.86])
    side = side - down * (side @ down) * 0.5
    out = closed(LAY, knob, share=0.0, tip=knob.at + side / np.linalg.norm(side) * (r + G.THICK['thumb'][2] - SOFT), spreads=(5, 1, -3, -7))
    for i, (d, spread, want) in enumerate(zip(G.ORDER, (4, 1, -2, -8), ((62, 42, 22), (50, 50, 28), (58, 48, 26), (84, 14, 8)))):
        out[2 + 3 * i:5 + 3 * i] = draped(d, LAY, knob, want, spread)
    return out


def pinching():
    """A small round thing held between the thumb and the first finger, the others going loosely by."""
    two = closed(np.eye(3), Thing(grip.PINCH, grip.PINCHED, 0.006), along=0.0, tip=grip.PINCH + [0.004, 0.004, 0.004])
    others = loose([(0, 0, 0), (36, 44, 24), (44, 48, 26), (50, 48, 28)], (0, 1, -1, -4), (0, 0, 0))
    return [np.eye(3), *two[1:5], *others[5:14], *two[14:]]


def right():
    out = {}
    for w, r in HANDLES.items():
        out.update(slanted(f'grip:{w}', grip.CENTRE, r, along=0.030 if w in ('rapier', 'razor') else 0.022))
    out.update({f'palm:{w}': leaning(w) for w in HEADS})
    out['fist'] = closed(rz(-8), Thing((0.020, -0.080, 0.0), (0, 0.05, 1), 0.012))
    out['rest'] = loose([(16, 20, 12), (21, 25, 14), (26, 29, 16), (30, 32, 17)], (3, 1, -1, -4), (6, 8, 10))
    out['open'] = loose([(2, 6, 4), (4, 8, 5), (6, 10, 6), (6, 12, 7)], (9, 2, -5, -13), (-8, 0, 2))
    out['pinch'] = pinching()  # a cartridge on its way to the revolver
    return out


def mirrored(ts):
    m = np.diag([-1.0, 1, 1])
    return [m @ t @ m for t in ts]


def off(item, r, close=1.0, half=9.0, palm=rz(-7), **kw):
    m = grip.off_hand(item)
    at, along = np.asarray(grip.OFF[item]['at'], float) * [-1, 1, 1], m[:3, 1] * [-1, 1, 1]
    return mirrored(closed(palm, Thing(at, along, r, half), close, **kw))


def darted(item, r):
    """A thin thing held as a dart is, along the fingers: three of them round it, the first laid on it farther up and the thumb against it across from them."""
    m, palm = grip.off_hand(item), rz(-7)
    at, ahead = np.asarray(grip.OFF[item]['at'], float) * [-1, 1, 1], -m[:3, 1] * [-1, 1, 1]

    def face(s, side, more=0.0):
        """The point of its face `s` metres on from where it is held, on the side `side` of it, and `more` off it."""
        n = np.asarray(side, float)
        n = n - ahead * (n @ ahead)
        return at + ahead * s + n / np.linalg.norm(n) * (r + more)
    held = closed(palm, Thing(at, ahead, r), tip=face(0.004, (0.62, 0, 0.78), G.THICK['thumb'][3] - SOFT * 0.5))
    held[2:5] = reaching('index', palm, face(0.058, (-0.5, 0, 0.85)), (34, 44, 26), 2)[0]
    return mirrored(held)


def left():
    r = right()
    out = {k: mirrored(r[k]) for k in ('fist', 'rest', 'open')}
    m, palm = grip.off_hand('gun'), rx(26) @ rz(-10)  # three fingers and the thumb about the revolver's stock, the first on its trigger
    top, low = (m @ np.array([0, y, z, 1]) for y, z in ((STOCK[1][0], STOCK[1][1]), (STOCK[4][0], STOCK[4][1])))
    stock = Thing(((top + low)[:3] / 2) * [-1, 1, 1], (top - low)[:3] * [-1, 1, 1], 0.0160)
    held = closed(palm, stock, along=0.030, share=0.85)
    first = lambda to, *a, **kw: reaching('index', palm, (m @ np.array([*to, 1.0]))[:3] * [-1, 1, 1], *a, **kw)[0]
    out['gun'] = mirrored([*held[:2], *first(TRIGGER, (4, 82, 14), -22, pad=0.45), *held[5:]])  # (a finger is longer than the way to a trigger: it stands off the frame and comes in across it)
    out['gun:clear'] = mirrored([*held[:2], *first(BESIDE, (6, 8, 5), -28), *held[5:]])  # laid along the frame: as he draws, and as he loads
    out['laudanum'] = off('laudanum', 0.031)
    out['vial'] = off('vial', 0.036)
    out['syringe'] = darted('syringe', 0.0165)
    out['flask'] = off('flask', 0.044)
    out['powder'] = off('powder', 0.030)
    out['oilcloth'] = off('oilcloth', 0.021)
    for item, thick in (('haft', 0.0155), ('sheath', 0.0172)):  # what he takes hold of with both hands, or beats aside with: as slanted in this one as in the other
        out.update({k: mirrored(v) for k, v in slanted(item, np.asarray(grip.OFF[item]['at'], float) * [-1, 1, 1], thick).items()})
    out['match'] = mirrored(r['pinch'])
    out['book'] = mirrored(loose([(14, 14, 8), (12, 14, 8), (13, 15, 8), (16, 16, 9)], (10, 2, -5, -13), (-10, 2, 4)))
    return out


def quats():
    """{'R' or 'L': {name: (16, 4) x, y, z, w}}"""
    q = lambda ts: np.array([np.roll(mat_to_quat(t), -1) for t in ts])
    return {s: {k: q(v) for k, v in t().items()} for s, t in (('R', right), ('L', left))}


if __name__ == '__main__':
    for s, t in quats().items():
        for k, v in t.items():
            print(s, k, np.round(2 * np.degrees(np.arccos(np.clip(np.abs(v[:, 3]), 0, 1)))).astype(int))
