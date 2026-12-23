"""How his hands close on what they hold: the turn of each of a glove's sixteen joints (gloves.py `joints`) for a relaxed hand, an open one, a fist, and one closed on each thing
the game puts in it, found by letting each finger curl until it lies on the thing (grip.py says where that is). bake.py writes them for src/render/playerHands.ts, which goes
from one to the next a finger at a time.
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
from model_revolver import STOCK, TRIGGER  # noqa: E402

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
                if gap(at if k else at + (end - at) * 0.3, end, thing.at, thing.along, thing.half) < thing.r + (G.THICK[name][k] + G.THICK[name][k + 1]) / 2 - SOFT:
                    break
        t = about(axis, ang)
        turns.append(rx(spread) @ t if k == 0 else t)
        m = m @ t
        at = at + m @ lengths[k]
    return turns, at


def reaching(name, palm, to, bends=(14, 30, 22), spread=0.0):
    """A finger laid with its last pad on the point `to`, as near these bends as it can be: the one on a trigger."""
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
        return turns, last + (at - last) * 0.62 + inner * (G.THICK[name][3] - SOFT * 0.5)

    def cost(v):
        off = chain(v)[1] - to
        return 1e5 * (off @ off) + 0.004 * sum((v[k] - bends[k]) ** 2 for k in range(3)) + 0.012 * (v[3] - spread) ** 2 + sum(max(0, -v[k]) ** 2 for k in range(3))
    best = minimize(cost, [*bends, spread], method='Nelder-Mead', options={'maxiter': 4000, 'xatol': 1e-3, 'fatol': 1e-7}).x
    return chain(best)


def thumb(palm, thing, over=None, along=0.020, tip=None):
    """The thumb laid over what the fingers hold (`tip`: a point it goes to instead): (its root's turn, its two joints')."""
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
            out += 900 * max(0.0, r - gap(u, v2, thing.at, thing.along, thing.half)) ** 2
        return out
    best = min((minimize(cost, x0, method='Nelder-Mead', options={'maxiter': 2600, 'xatol': 1e-4, 'fatol': 1e-9}) for x0 in ([0, 0, 0.01, 20, 20], [0.3, 0.2, 0.3, 30, 30], [-0.3, 0.3, 0.5, 20, 30])), key=lambda r: r.fun)
    b, t0, t1, *_ = chain(best.x)
    return b, t0, t1


def closed(palm, thing, close=1.0, straight=(), along=0.020, tip=None, share=0.75, spreads=(3, 1, -1, -3)):
    out = [palm]
    fingers = [finger(d, palm, thing, close, s, share, straight)[0] for d, s in zip(G.ORDER, spreads)]
    b, t0, t1 = thumb(palm, thing, along=along, tip=tip)
    return [palm, b, *[t for f in fingers for t in f], t0, t1]


def loose(bends, spread, thumb_at, palm=None):
    """An empty hand: the bends of each finger's joints, degrees."""
    out = [np.eye(3) if palm is None else palm, about((0.4, -0.5, 0.75), thumb_at[0])]
    for d, b, s in zip(G.ORDER, bends, spread):
        out += [rx(s) @ rz(b[0]), rz(b[1]), rz(b[2])]
    return out + [about((0.75, 0.2, 0.6), thumb_at[1]), about((0.75, 0.2, 0.6), thumb_at[2])]


PALM = rx(20) @ rz(-10)  # how the right palm lies back from a handle that crosses it, at the wrist
HANDLES = {'cane': 0.0160, 'axe': 0.0155, 'razor': 0.0135, 'cutlass': 0.0145, 'rapier': 0.0140}


def right():
    out = {f'grip:{w}': closed(PALM, Thing(grip.CENTRE, -grip.of(w)[:3, 1], r), along=0.030 if w in ('rapier', 'razor') else 0.022) for w, r in HANDLES.items()}
    out['fist'] = closed(rz(-8), Thing((0.020, -0.080, 0.0), (0, 0.05, 1), 0.012))
    out['rest'] = loose([(16, 20, 12), (21, 25, 14), (26, 29, 16), (30, 32, 17)], (3, 1, -1, -4), (6, 8, 10))
    out['open'] = loose([(2, 6, 4), (4, 8, 5), (6, 10, 6), (6, 12, 7)], (9, 2, -5, -13), (-8, 0, 2))
    return out


def mirrored(ts):
    m = np.diag([-1.0, 1, 1])
    return [m @ t @ m for t in ts]


def off(item, r, close=1.0, half=9.0, palm=rz(-7), **kw):
    m = grip.off_hand(item)
    at, along = np.asarray(grip.OFF[item]['at'], float) * [-1, 1, 1], m[:3, 1] * [-1, 1, 1]
    return mirrored(closed(palm, Thing(at, along, r, half), close, **kw))


def left():
    r = right()
    out = {k: mirrored(r[k]) for k in ('fist', 'rest', 'open')}
    m, palm = grip.off_hand('gun'), rx(26) @ rz(-10)  # three fingers and the thumb about the revolver's stock, the first on its trigger
    top, low = (m @ np.array([0, y, z, 1]) for y, z in ((STOCK[1][0], STOCK[1][1]), (STOCK[4][0], STOCK[4][1])))
    stock = Thing(((top + low)[:3] / 2) * [-1, 1, 1], (top - low)[:3] * [-1, 1, 1], 0.0160)
    held = closed(palm, stock, along=0.030, share=0.85)
    held[2:5] = reaching('index', palm, (m @ np.array([*TRIGGER, 1.0]))[:3] * [-1, 1, 1])[0]
    out['gun'] = mirrored(held)
    out['laudanum'] = off('laudanum', 0.031)
    out['syringe'] = off('syringe', 0.017, tip=np.array([0.030, -0.052, 0.062]))
    out['flask'] = off('flask', 0.044)
    out['powder'] = off('powder', 0.030)
    out['haft'] = off('haft', 0.0155, palm=rx(16) @ rz(-10))
    out['sheath'] = off('sheath', 0.0172, palm=PALM, along=0.022)
    pinch = np.array([0.034, -0.118, 0.042])
    out['match'] = mirrored([np.eye(3), *closed(np.eye(3), Thing(pinch, (0.1, 0.3, 0.95), 0.006), along=0.0, tip=pinch + [0.004, 0.004, 0.004])[1:]])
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
